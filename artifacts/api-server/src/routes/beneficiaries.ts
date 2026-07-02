import { Router } from "express";
import { db, beneficiariesTable, branchesTable, assistancesTable, childrenTable, patientsTable, injuredTable, paymentAccountsTable, complaintsTable, notesTable, transferRequestsTable, spousesTable } from "@workspace/db";
import { eq, ne, ilike, or, count, desc, and, sql, inArray, exists, notExists, gte, lte, isNull, isNotNull, type SQL } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import {
  ListBeneficiariesQueryParams,
  CreateBeneficiaryBody,
  GetBeneficiaryParams,
  UpdateBeneficiaryParams,
  UpdateBeneficiaryBody,
  DeleteBeneficiaryParams,
  TransferBeneficiaryParams,
  TransferBeneficiaryBody,
  ExportBeneficiariesQueryParams,
  ExportChildrenQueryParams,
  ExportPatientsQueryParams,
  ExportInjuredQueryParams,
  ImportBeneficiariesBody,
} from "@workspace/api-zod";

const router = Router();

function generateFileNumber(): string {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
  return `BEN-${ts}-${rand}`;
}

const MAX_IMPORT_ROWS = 2000;

function cleanStr(v: string | null | undefined): string | null {
  if (v == null) return null;
  const t = String(v).trim();
  return t === "" ? null : t;
}

// Allowed values for the enum-like beneficiary fields. These mirror the options
// offered by the registration form so imported data stays consistent with the
// rest of the system (filters, reports, dropdowns).
const ALLOWED_GENDER = ["ذكر", "أنثى"];
const ALLOWED_SOCIAL_STATUS = ["متزوج", "متعدد الزوجات", "أعزب فوق 40 عام", "مطلق", "أرملة"];
const ALLOWED_RESIDENCY = ["نازح", "مقيم"];
const ALLOWED_HOUSING = ["ملك", "إيجار"];
const ALLOWED_DAMAGE = ["ضرر كلي", "ضرر جزئي", "لا يوجد"];
const MAX_FAMILY_MEMBERS = 100;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(s);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// Builds inclusive createdAt range conditions from optional YYYY-MM-DD strings.
// Returns "invalid" if either supplied value is malformed, otherwise an array
// of SQL conditions (empty when neither bound is set).
function buildCreatedAtRange(
  dateFrom: string | null | undefined,
  dateTo: string | null | undefined
): SQL[] | "invalid" {
  const range: SQL[] = [];
  if (dateFrom) {
    if (!isValidDate(dateFrom)) return "invalid";
    range.push(gte(beneficiariesTable.createdAt, new Date(`${dateFrom}T00:00:00.000Z`)));
  }
  if (dateTo) {
    if (!isValidDate(dateTo)) return "invalid";
    range.push(lte(beneficiariesTable.createdAt, new Date(`${dateTo}T23:59:59.999Z`)));
  }
  return range;
}

// Validates the optional enum/date/number fields of an import row. Required-field
// and dedup checks are handled separately. Returns an Arabic error message, or
// null when the row's optional fields are acceptable.
function validateImportRowFields(r: {
  dateOfBirth?: string | null;
  spouseDateOfBirth?: string | null;
  gender?: string | null;
  socialStatus?: string | null;
  residencyStatus?: string | null;
  housingType?: string | null;
  propertyDamage?: string | null;
  familyMembersCount?: number | null;
}): string | null {
  const gender = cleanStr(r.gender);
  if (gender && !ALLOWED_GENDER.includes(gender)) {
    return `قيمة الجنس غير صحيحة (المسموح: ${ALLOWED_GENDER.join("، ")})`;
  }
  const social = cleanStr(r.socialStatus);
  if (social && !ALLOWED_SOCIAL_STATUS.includes(social)) {
    return `الحالة الاجتماعية غير صحيحة (المسموح: ${ALLOWED_SOCIAL_STATUS.join("، ")})`;
  }
  const residency = cleanStr(r.residencyStatus);
  if (residency && !ALLOWED_RESIDENCY.includes(residency)) {
    return `حالة النزوح غير صحيحة (المسموح: ${ALLOWED_RESIDENCY.join("، ")})`;
  }
  const housing = cleanStr(r.housingType);
  if (housing && !ALLOWED_HOUSING.includes(housing)) {
    return `نوع السكن غير صحيح (المسموح: ${ALLOWED_HOUSING.join("، ")})`;
  }
  const damage = cleanStr(r.propertyDamage);
  if (damage && !ALLOWED_DAMAGE.includes(damage)) {
    return `قيمة الأضرار غير صحيحة (المسموح: ${ALLOWED_DAMAGE.join("، ")})`;
  }
  if (r.familyMembersCount != null) {
    const n = r.familyMembersCount;
    if (!Number.isInteger(n) || n < 0 || n > MAX_FAMILY_MEMBERS) {
      return `عدد أفراد الأسرة يجب أن يكون رقماً صحيحاً بين 0 و ${MAX_FAMILY_MEMBERS}`;
    }
  }
  const dob = cleanStr(r.dateOfBirth);
  if (dob && !isValidDate(dob)) {
    return "تاريخ الميلاد غير صحيح (الصيغة المطلوبة YYYY-MM-DD)";
  }
  const sdob = cleanStr(r.spouseDateOfBirth);
  if (sdob && !isValidDate(sdob)) {
    return "تاريخ ميلاد الزوج/الزوجة غير صحيح (الصيغة المطلوبة YYYY-MM-DD)";
  }
  return null;
}

// Inserts a beneficiary, retrying with a fresh file number on the rare chance of
// a generated file-number collision. Other unique violations (e.g. national ID)
// surface after the retries are exhausted.
async function insertBeneficiaryWithFileNumber(
  values: Omit<typeof beneficiariesTable.$inferInsert, "fileNumber">,
): Promise<void> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await db.insert(beneficiariesTable).values({ ...values, fileNumber: generateFileNumber() });
      return;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

async function formatBeneficiary(b: typeof beneficiariesTable.$inferSelect) {
  const branches = await db.select().from(branchesTable).where(eq(branchesTable.id, b.branchId)).limit(1);
  const assistanceCounts = await db
    .select({ cnt: count() })
    .from(assistancesTable)
    .where(eq(assistancesTable.beneficiaryId, b.id));
  const lastAid = await db
    .select({ date: assistancesTable.date })
    .from(assistancesTable)
    .where(eq(assistancesTable.beneficiaryId, b.id))
    .orderBy(desc(assistancesTable.date))
    .limit(1);

  return {
    id: b.id,
    fileNumber: b.fileNumber,
    fullName: b.fullName,
    nationalId: b.nationalId,
    phone: b.phone,
    dateOfBirth: b.dateOfBirth,
    gender: b.gender,
    socialStatus: b.socialStatus,
    familyMembersCount: b.familyMembersCount,
    spouseName: b.spouseName,
    spouseNationalId: b.spouseNationalId,
    spouseDateOfBirth: b.spouseDateOfBirth,
    spousePhone: b.spousePhone,
    residencyStatus: b.residencyStatus,
    originalArea: b.originalArea,
    originalAddress: b.originalAddress,
    currentNeighborhood: b.currentNeighborhood,
    shelterName: b.shelterName,
    housingType: b.housingType,
    propertyDamage: b.propertyDamage,
    branchId: b.branchId,
    branchName: branches[0]?.name ?? null,
    status: b.status,
    assistanceCount: Number(assistanceCounts[0]?.cnt ?? 0),
    lastAssistanceDate: lastAid[0]?.date ?? null,
    notes: b.notes,
    createdAt: b.createdAt.toISOString(),
  };
}

// Enriches a batch of beneficiary rows with branch name, assistance count and
// last assistance date using bulk queries (avoids N+1). Used by list + export.
async function enrichBeneficiaries(rows: (typeof beneficiariesTable.$inferSelect)[]) {
  if (rows.length === 0) return [];

  const branchIds = [...new Set(rows.map((r) => r.branchId))];
  const validBranchIds = branchIds.filter((id): id is number => id != null);
  const branches = validBranchIds.length > 0
    ? await db.select().from(branchesTable).where(inArray(branchesTable.id, validBranchIds))
    : [];
  const branchMap = new Map(branches.map((b) => [b.id, b.name]));

  const beneficiaryIds = rows.map((r) => r.id);
  const assistanceCounts = await db
    .select({ beneficiaryId: assistancesTable.beneficiaryId, cnt: count() })
    .from(assistancesTable)
    .where(inArray(assistancesTable.beneficiaryId, beneficiaryIds))
    .groupBy(assistancesTable.beneficiaryId);
  const countMap = new Map(assistanceCounts.map((c) => [c.beneficiaryId, Number(c.cnt)]));

  const lastAids = await db
    .selectDistinctOn([assistancesTable.beneficiaryId], {
      beneficiaryId: assistancesTable.beneficiaryId,
      date: assistancesTable.date,
    })
    .from(assistancesTable)
    .where(inArray(assistancesTable.beneficiaryId, beneficiaryIds))
    .orderBy(assistancesTable.beneficiaryId, desc(assistancesTable.date));
  const lastAidMap = new Map(lastAids.map((a) => [a.beneficiaryId, a.date]));

  return rows.map((b) => ({
    id: b.id,
    fileNumber: b.fileNumber,
    fullName: b.fullName,
    nationalId: b.nationalId,
    phone: b.phone,
    dateOfBirth: b.dateOfBirth,
    gender: b.gender,
    socialStatus: b.socialStatus,
    familyMembersCount: b.familyMembersCount,
    spouseName: b.spouseName,
    spouseNationalId: b.spouseNationalId,
    spouseDateOfBirth: b.spouseDateOfBirth,
    spousePhone: b.spousePhone,
    residencyStatus: b.residencyStatus,
    originalArea: b.originalArea,
    originalAddress: b.originalAddress,
    currentNeighborhood: b.currentNeighborhood,
    shelterName: b.shelterName,
    housingType: b.housingType,
    propertyDamage: b.propertyDamage,
    branchId: b.branchId,
    branchName: branchMap.get(b.branchId) ?? null,
    status: b.status,
    assistanceCount: countMap.get(b.id) ?? 0,
    lastAssistanceDate: lastAidMap.get(b.id) ?? null,
    notes: b.notes,
    createdAt: b.createdAt.toISOString(),
  }));
}

// List
router.get("/beneficiaries", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListBeneficiariesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { branchId, search, status, socialStatus, hasReceivedAid, residenceType, page = 1, limit = 20 } = parsed.data;
  const user = (req as any).user;

  // Branch managers can only see their branch
  const effectiveBranchId = user.role === "branch_manager" ? user.branchId : branchId;

  const conditions = [];
  if (effectiveBranchId) conditions.push(eq(beneficiariesTable.branchId, effectiveBranchId));
  if (status) conditions.push(eq(beneficiariesTable.status, status));
  if (socialStatus) conditions.push(eq(beneficiariesTable.socialStatus, socialStatus));
  if (residenceType === "shelter") {
    conditions.push(and(isNotNull(beneficiariesTable.shelterName), ne(beneficiariesTable.shelterName, ""))!);
  } else if (residenceType === "neighborhood") {
    conditions.push(or(isNull(beneficiariesTable.shelterName), eq(beneficiariesTable.shelterName, ""))!);
  }
  if (search) {
    conditions.push(
      or(
        ilike(beneficiariesTable.fullName, `%${search}%`),
        ilike(beneficiariesTable.nationalId, `%${search}%`),
        ilike(beneficiariesTable.phone, `%${search}%`),
        ilike(beneficiariesTable.fileNumber, `%${search}%`)
      )!
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const totalRows = await db
    .select({ cnt: count() })
    .from(beneficiariesTable)
    .where(whereClause);
  const total = Number(totalRows[0]?.cnt ?? 0);

  const pageNum = Number(page) || 1;
  const limitNum = Number(limit) || 20;
  const offset = (pageNum - 1) * limitNum;

  let query = db
    .select()
    .from(beneficiariesTable)
    .where(whereClause)
    .orderBy(desc(beneficiariesTable.createdAt))
    .limit(limitNum)
    .offset(offset);

  const rows = await query;
  const data = await enrichBeneficiaries(rows);

  res.json({ data, total, page: pageNum, limit: limitNum });
});

// Create (public)
router.post("/beneficiaries", async (req, res): Promise<void> => {
  const parsed = CreateBeneficiaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { children, patients, injured, paymentAccounts, spouses, ...beneficiaryData } = parsed.data;

  // Bound nested arrays to prevent unauthenticated bulk-row amplification.
  const MAX_NESTED = 50;
  if (
    (children?.length ?? 0) > MAX_NESTED ||
    (patients?.length ?? 0) > MAX_NESTED ||
    (injured?.length ?? 0) > MAX_NESTED ||
    (paymentAccounts?.length ?? 0) > MAX_NESTED
  ) {
    res.status(400).json({ error: "عدد السجلات المرفقة كبير جداً" });
    return;
  }

  // A person may have at most 4 wives.
  const MAX_SPOUSES = 4;
  if ((spouses ?? []).filter((s) => s.name?.trim()).length > MAX_SPOUSES) {
    res.status(400).json({ error: "لا يمكن تسجيل أكثر من أربع زوجات" });
    return;
  }

  // Enforce the bank invariant for any caller (the UI already does this).
  const hasInvalidBankAccount = (paymentAccounts ?? []).some(
    (a) =>
      a.accountValue?.trim() &&
      a.accountType === "bank" &&
      a.bankIdentifierType !== "mobile" &&
      a.bankIdentifierType !== "iban"
  );
  if (hasInvalidBankAccount) {
    res.status(400).json({ error: "يجب اختيار طريقة الإدخال للبنك: رقم الجوال أو رقم الآيبان" });
    return;
  }

  // Normalize the national ID so whitespace variants don't bypass uniqueness.
  beneficiaryData.nationalId = beneficiaryData.nationalId.trim();

  // Check for duplicate national ID
  const existing = await db
    .select({ id: beneficiariesTable.id })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.nationalId, beneficiaryData.nationalId))
    .limit(1);

  if (existing.length > 0) {
    res.status(400).json({ error: "رقم الهوية مسجل مسبقاً في النظام" });
    return;
  }

  const fileNumber = generateFileNumber();

  // Create the beneficiary and any nested sub-resources atomically so a public
  // registration either persists in full or not at all.
  let beneficiary;
  try {
    beneficiary = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(beneficiariesTable)
        .values({ ...beneficiaryData, fileNumber })
        .returning();

      const childRows = (children ?? []).filter((c) => c.name?.trim());
      if (childRows.length > 0) {
        await tx.insert(childrenTable).values(
          childRows.map((c) => ({ ...c, beneficiaryId: created.id }))
        );
      }

      const patientRows = (patients ?? []).filter((p) => p.name?.trim());
      if (patientRows.length > 0) {
        await tx.insert(patientsTable).values(
          patientRows.map((p) => ({ ...p, beneficiaryId: created.id }))
        );
      }

      const injuredRows = (injured ?? []).filter((inj) => inj.name?.trim());
      if (injuredRows.length > 0) {
        await tx.insert(injuredTable).values(
          injuredRows.map((inj) => ({
            ...inj,
            injuryDetailOther: inj.injuryDetail === "أخرى" ? (inj.injuryDetailOther ?? "") : "",
            beneficiaryId: created.id,
          }))
        );
      }

      const accountRows = (paymentAccounts ?? []).filter((a) => a.accountValue?.trim());
      if (accountRows.length > 0) {
        await tx.insert(paymentAccountsTable).values(
          accountRows.map((a) => ({
            accountType: a.accountType,
            bankIdentifierType: a.accountType === "bank" ? (a.bankIdentifierType ?? null) : null,
            accountValue: a.accountValue,
            beneficiaryId: created.id,
          }))
        );
      }

      const spouseRows = (spouses ?? []).filter((s) => s.name?.trim());
      if (spouseRows.length > 0) {
        await tx.insert(spousesTable).values(
          spouseRows.map((s) => ({ ...s, beneficiaryId: created.id }))
        );
      }

      return created;
    });
  } catch (err) {
    // The DB enforces unique national_id and file_number. Map a duplicate
    // national_id (incl. select-then-insert races) to a clear 400, and a rare
    // file_number generation collision to a retryable 409 — never a raw 500.
    const code = err && typeof err === "object" ? (err as { code?: string }).code : undefined;
    const constraint =
      err && typeof err === "object" ? (err as { constraint?: string }).constraint ?? "" : "";
    if (code === "23505" && constraint.includes("national_id")) {
      res.status(400).json({ error: "رقم الهوية مسجل مسبقاً في النظام" });
      return;
    }
    if (code === "23505" && constraint.includes("file_number")) {
      res.status(409).json({ error: "تعذّر إنشاء الملف، يرجى المحاولة مرة أخرى" });
      return;
    }
    throw err;
  }

  res.status(201).json(await formatBeneficiary(beneficiary));
});

// Export filtered beneficiaries (full list, no pagination).
// Registered before "/beneficiaries/:id" so "export" is not parsed as an id.
router.get("/beneficiaries/export", requireAuth, async (req, res): Promise<void> => {
  const parsed = ExportBeneficiariesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const {
    branchIds,
    status,
    socialStatus,
    residencyStatus,
    aidCondition,
    lastAidBefore,
    assistanceTypeMode,
    assistanceTypeId,
    residence,
    dateField,
    dateFrom,
    dateTo,
  } = parsed.data;
  const user = (req as any).user;

  const conditions: SQL[] = [];

  // Branch scoping: branch managers are locked to their own branch regardless
  // of any client-supplied branchIds. Admins may pass a CSV of branch IDs
  // (empty/absent means all branches).
  let branchFilterIds: number[] | null;
  if (user.role === "branch_manager") {
    branchFilterIds = user.branchId != null ? [user.branchId] : [];
  } else if (branchIds != null && branchIds.trim() !== "") {
    branchFilterIds = branchIds
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isInteger(n));
  } else {
    branchFilterIds = null;
  }

  if (branchFilterIds !== null) {
    if (branchFilterIds.length === 0) {
      res.json([]);
      return;
    }
    conditions.push(inArray(beneficiariesTable.branchId, branchFilterIds));
  }

  if (status) conditions.push(eq(beneficiariesTable.status, status));
  if (socialStatus) conditions.push(eq(beneficiariesTable.socialStatus, socialStatus));
  if (residencyStatus) conditions.push(eq(beneficiariesTable.residencyStatus, residencyStatus));

  // Residence source: neighborhood residents have no shelterName; shelter/camp
  // residents were registered through the shelter portal and carry one.
  if (residence === "neighborhood") {
    conditions.push(or(isNull(beneficiariesTable.shelterName), eq(beneficiariesTable.shelterName, ""))!);
  } else if (residence === "shelter") {
    conditions.push(and(isNotNull(beneficiariesTable.shelterName), ne(beneficiariesTable.shelterName, ""))!);
  }

  // Correlated subquery over assistances for the current beneficiary row.
  const correlated = (extra?: SQL) =>
    db
      .select({ x: sql`1` })
      .from(assistancesTable)
      .where(
        extra
          ? and(eq(assistancesTable.beneficiaryId, beneficiariesTable.id), extra)
          : eq(assistancesTable.beneficiaryId, beneficiariesTable.id)
      );

  // Date range: filter by registration date (createdAt) or by assistance
  // received date (at least one assistance within the range), per dateField.
  if (dateField === "assistance") {
    if ((dateFrom && !isValidDate(dateFrom)) || (dateTo && !isValidDate(dateTo))) {
      res.status(400).json({ error: "يجب تحديد تاريخ صحيح بصيغة YYYY-MM-DD" });
      return;
    }
    const assistDateConds: SQL[] = [];
    if (dateFrom) assistDateConds.push(gte(assistancesTable.date, dateFrom));
    if (dateTo) assistDateConds.push(lte(assistancesTable.date, dateTo));
    if (assistDateConds.length > 0) {
      conditions.push(exists(correlated(and(...assistDateConds))));
    }
  } else {
    const dateRange = buildCreatedAtRange(dateFrom, dateTo);
    if (dateRange === "invalid") {
      res.status(400).json({ error: "يجب تحديد تاريخ صحيح بصيغة YYYY-MM-DD" });
      return;
    }
    conditions.push(...dateRange);
  }

  if (aidCondition === "never_received") {
    conditions.push(notExists(correlated()));
  } else if (aidCondition === "received") {
    conditions.push(exists(correlated()));
  } else if (aidCondition === "last_before") {
    if (!lastAidBefore || !/^\d{4}-\d{2}-\d{2}$/.test(lastAidBefore)) {
      res.status(400).json({ error: "يجب تحديد تاريخ صحيح بصيغة YYYY-MM-DD" });
      return;
    }
    // Has at least one assistance, but none on/after the given date.
    conditions.push(exists(correlated()));
    conditions.push(notExists(correlated(gte(assistancesTable.date, lastAidBefore))));
  }

  if (assistanceTypeMode === "received_type" || assistanceTypeMode === "not_received_type") {
    if (assistanceTypeId == null) {
      res.status(400).json({ error: "يجب اختيار نوع المساعدة" });
      return;
    }
    const typeCond = correlated(eq(assistancesTable.typeId, assistanceTypeId));
    conditions.push(assistanceTypeMode === "received_type" ? exists(typeCond) : notExists(typeCond));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const rows = await db
    .select()
    .from(beneficiariesTable)
    .where(whereClause)
    .orderBy(desc(beneficiariesTable.createdAt));

  const data = await enrichBeneficiaries(rows);
  res.json(data);
});

// Resolves the effective branch filter for a sub-entity export. Branch managers
// are locked to their own branch; admins may pass a CSV (empty/absent = all).
// Returns null for "all branches", or a (possibly empty) list of branch IDs.
function resolveExportBranchIds(user: any, branchIds: string | null | undefined): number[] | null {
  if (user.role === "branch_manager") {
    return user.branchId != null ? [user.branchId] : [];
  }
  if (branchIds != null && branchIds.trim() !== "") {
    return branchIds
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isInteger(n));
  }
  return null;
}

// Shared where-clause builder for sub-entity exports (children/patients/injured).
// Applies branch scoping, the beneficiary registration date range, residence
// source, and beneficiary-level assistance filters (aidCondition/assistanceType).
function buildSubEntityWhere(
  user: any,
  opts: {
    branchIds?: string | null;
    dateFrom?: string | null;
    dateTo?: string | null;
    residence?: string | null;
    aidCondition?: string | null;
    lastAidBefore?: string | null;
    assistanceTypeMode?: string | null;
    assistanceTypeId?: number | null;
  }
): { clause: SQL | undefined; empty: boolean } | { error: string } {
  const conditions: SQL[] = [];
  const branchFilterIds = resolveExportBranchIds(user, opts.branchIds);
  if (branchFilterIds !== null) {
    if (branchFilterIds.length === 0) return { clause: undefined, empty: true };
    conditions.push(inArray(beneficiariesTable.branchId, branchFilterIds));
  }
  const dateRange = buildCreatedAtRange(opts.dateFrom, opts.dateTo);
  if (dateRange === "invalid") return { error: "يجب تحديد تاريخ صحيح بصيغة YYYY-MM-DD" };
  conditions.push(...dateRange);

  if (opts.residence === "neighborhood") {
    conditions.push(or(isNull(beneficiariesTable.shelterName), eq(beneficiariesTable.shelterName, ""))!);
  } else if (opts.residence === "shelter") {
    conditions.push(and(isNotNull(beneficiariesTable.shelterName), ne(beneficiariesTable.shelterName, ""))!);
  }

  // Correlated subquery over assistances for the joined beneficiary row.
  const correlated = (extra?: SQL) =>
    db
      .select({ x: sql`1` })
      .from(assistancesTable)
      .where(
        extra
          ? and(eq(assistancesTable.beneficiaryId, beneficiariesTable.id), extra)
          : eq(assistancesTable.beneficiaryId, beneficiariesTable.id)
      );

  if (opts.aidCondition === "never_received") {
    conditions.push(notExists(correlated()));
  } else if (opts.aidCondition === "received") {
    conditions.push(exists(correlated()));
  } else if (opts.aidCondition === "last_before") {
    if (!opts.lastAidBefore || !isValidDate(opts.lastAidBefore)) {
      return { error: "يجب تحديد تاريخ صحيح بصيغة YYYY-MM-DD" };
    }
    conditions.push(exists(correlated()));
    conditions.push(notExists(correlated(gte(assistancesTable.date, opts.lastAidBefore))));
  }

  if (opts.assistanceTypeMode === "received_type" || opts.assistanceTypeMode === "not_received_type") {
    if (opts.assistanceTypeId == null) {
      return { error: "يجب اختيار نوع المساعدة" };
    }
    const typeCond = correlated(eq(assistancesTable.typeId, opts.assistanceTypeId));
    conditions.push(opts.assistanceTypeMode === "received_type" ? exists(typeCond) : notExists(typeCond));
  }

  return { clause: conditions.length > 0 ? and(...conditions) : undefined, empty: false };
}

const beneficiaryContextColumns = {
  fileNumber: beneficiariesTable.fileNumber,
  beneficiaryName: beneficiariesTable.fullName,
  beneficiaryNationalId: beneficiariesTable.nationalId,
  beneficiaryPhone: beneficiariesTable.phone,
  branchName: branchesTable.name,
  currentNeighborhood: beneficiariesTable.currentNeighborhood,
  registeredAt: beneficiariesTable.createdAt,
} as const;

// Export children with beneficiary context. Registered before "/beneficiaries/:id".
router.get("/beneficiaries/export/children", requireAuth, async (req, res): Promise<void> => {
  const parsed = ExportChildrenQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { branchIds, dateFrom, dateTo, ageFrom, ageTo, ...aidOpts } = parsed.data;
  if (ageFrom != null && ageTo != null && ageFrom > ageTo) {
    res.status(400).json({ error: "نطاق العمر غير صحيح: العمر الأدنى يجب أن يكون أقل من أو يساوي العمر الأقصى" });
    return;
  }
  const where = buildSubEntityWhere((req as any).user, { branchIds, dateFrom, dateTo, ...aidOpts });
  if ("error" in where) {
    res.status(400).json({ error: where.error });
    return;
  }
  if (where.empty) {
    res.json([]);
    return;
  }
  const rows = await db
    .select({
      ...beneficiaryContextColumns,
      name: childrenTable.name,
      nationalId: childrenTable.nationalId,
      dateOfBirth: childrenTable.dateOfBirth,
      guardianName: childrenTable.guardianName,
      guardianNationalId: childrenTable.guardianNationalId,
      guardianPhone: childrenTable.guardianPhone,
    })
    .from(childrenTable)
    .innerJoin(beneficiariesTable, eq(childrenTable.beneficiaryId, beneficiariesTable.id))
    .leftJoin(branchesTable, eq(beneficiariesTable.branchId, branchesTable.id))
    .where(where.clause)
    .orderBy(desc(beneficiariesTable.createdAt));

  // Age filter is applied in JS: dateOfBirth is a free-text column, so parsing
  // and computing full years here is safer than SQL casts on dirty data.
  // When an age filter is active, rows without a valid birth date are excluded.
  const filtered =
    ageFrom == null && ageTo == null
      ? rows
      : rows.filter((r) => {
          const age = ageInFullYears(r.dateOfBirth);
          if (age == null) return false;
          if (ageFrom != null && age < ageFrom) return false;
          if (ageTo != null && age > ageTo) return false;
          return true;
        });
  res.json(filtered.map((r) => ({ ...r, registeredAt: r.registeredAt?.toISOString() ?? null })));
});

// Computes age in completed years from a YYYY-MM-DD-ish date string.
// Returns null when the value is missing or unparseable.
function ageInFullYears(dateOfBirth: string | null): number | null {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) age--;
  return age < 0 ? null : age;
}

// Export patients with beneficiary context. Registered before "/beneficiaries/:id".
router.get("/beneficiaries/export/patients", requireAuth, async (req, res): Promise<void> => {
  const parsed = ExportPatientsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { branchIds, dateFrom, dateTo, ...aidOpts } = parsed.data;
  const where = buildSubEntityWhere((req as any).user, { branchIds, dateFrom, dateTo, ...aidOpts });
  if ("error" in where) {
    res.status(400).json({ error: where.error });
    return;
  }
  if (where.empty) {
    res.json([]);
    return;
  }
  const rows = await db
    .select({
      ...beneficiaryContextColumns,
      name: patientsTable.name,
      nationalId: patientsTable.nationalId,
      phone: patientsTable.phone,
      condition: patientsTable.condition,
      needs: patientsTable.needs,
    })
    .from(patientsTable)
    .innerJoin(beneficiariesTable, eq(patientsTable.beneficiaryId, beneficiariesTable.id))
    .leftJoin(branchesTable, eq(beneficiariesTable.branchId, branchesTable.id))
    .where(where.clause)
    .orderBy(desc(beneficiariesTable.createdAt));
  res.json(rows.map((r) => ({ ...r, registeredAt: r.registeredAt?.toISOString() ?? null })));
});

// Export injured with beneficiary context. Registered before "/beneficiaries/:id".
router.get("/beneficiaries/export/injured", requireAuth, async (req, res): Promise<void> => {
  const parsed = ExportInjuredQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { branchIds, dateFrom, dateTo, injuryType, ...aidOpts } = parsed.data;
  const where = buildSubEntityWhere((req as any).user, { branchIds, dateFrom, dateTo, ...aidOpts });
  if ("error" in where) {
    res.status(400).json({ error: where.error });
    return;
  }
  if (where.empty) {
    res.json([]);
    return;
  }
  const severityCond = injuryType ? eq(injuredTable.injuryType, injuryType) : undefined;
  const whereClause = severityCond
    ? where.clause
      ? and(where.clause, severityCond)
      : severityCond
    : where.clause;
  const rows = await db
    .select({
      ...beneficiaryContextColumns,
      name: injuredTable.name,
      nationalId: injuredTable.nationalId,
      phone: injuredTable.phone,
      injuryDate: injuredTable.injuryDate,
      injuryType: injuredTable.injuryType,
      injuryDetail: injuredTable.injuryDetail,
      injuryDetailOther: injuredTable.injuryDetailOther,
    })
    .from(injuredTable)
    .innerJoin(beneficiariesTable, eq(injuredTable.beneficiaryId, beneficiariesTable.id))
    .leftJoin(branchesTable, eq(beneficiariesTable.branchId, branchesTable.id))
    .where(whereClause)
    .orderBy(desc(beneficiariesTable.createdAt));
  res.json(rows.map((r) => ({ ...r, registeredAt: r.registeredAt?.toISOString() ?? null })));
});

// Bulk import beneficiaries from an uploaded file (parsed client-side to JSON).
// Registered before "/beneficiaries/:id".
router.post("/beneficiaries/import", requireAuth, async (req, res): Promise<void> => {
  const parsed = ImportBeneficiariesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as any).user;
  const { rows } = parsed.data;

  if (rows.length === 0) {
    res.status(400).json({ error: "لا توجد بيانات للاستيراد" });
    return;
  }
  if (rows.length > MAX_IMPORT_ROWS) {
    res.status(400).json({ error: `الحد الأقصى للاستيراد ${MAX_IMPORT_ROWS} صف في المرة الواحدة` });
    return;
  }

  // Determine the target branch. Branch managers can never import into another
  // branch — their client-supplied targetBranchId is ignored.
  let targetBranchId: number;
  if (user.role === "branch_manager") {
    if (user.branchId == null) {
      res.status(403).json({ error: "لا يوجد حي مخصص لحسابك" });
      return;
    }
    targetBranchId = user.branchId;
  } else {
    if (parsed.data.targetBranchId == null) {
      res.status(400).json({ error: "يجب اختيار الحي المستهدف" });
      return;
    }
    targetBranchId = parsed.data.targetBranchId;
  }

  const branchRows = await db
    .select({ id: branchesTable.id })
    .from(branchesTable)
    .where(eq(branchesTable.id, targetBranchId))
    .limit(1);
  if (branchRows.length === 0) {
    res.status(400).json({ error: "الحي المستهدف غير موجود" });
    return;
  }

  type InsertValues = Omit<typeof beneficiariesTable.$inferInsert, "fileNumber">;
  const errors: { row: number; nationalId: string | null; message: string }[] = [];
  const candidates: { rowNum: number; nationalId: string; values: InsertValues }[] = [];
  const seenInBatch = new Set<string>();
  let created = 0;

  rows.forEach((r, idx) => {
    const rowNum = idx + 2; // +1 for 0-index, +1 for the header row in the sheet
    const fullName = cleanStr(r.fullName);
    const nationalId = cleanStr(r.nationalId);
    const phone = cleanStr(r.phone);

    if (!fullName || !nationalId || !phone) {
      errors.push({ row: rowNum, nationalId, message: "الاسم ورقم الهوية ورقم الجوال حقول مطلوبة" });
      return;
    }
    if (seenInBatch.has(nationalId)) {
      errors.push({ row: rowNum, nationalId, message: "رقم الهوية مكرر داخل الملف" });
      return;
    }

    const fieldError = validateImportRowFields(r);
    if (fieldError) {
      errors.push({ row: rowNum, nationalId, message: fieldError });
      return;
    }
    seenInBatch.add(nationalId);

    candidates.push({
      rowNum,
      nationalId,
      values: {
        fullName,
        nationalId,
        phone,
        dateOfBirth: cleanStr(r.dateOfBirth),
        gender: cleanStr(r.gender),
        socialStatus: cleanStr(r.socialStatus),
        familyMembersCount: r.familyMembersCount ?? null,
        spouseName: cleanStr(r.spouseName),
        spouseNationalId: cleanStr(r.spouseNationalId),
        spouseDateOfBirth: cleanStr(r.spouseDateOfBirth),
        spousePhone: cleanStr(r.spousePhone),
        residencyStatus: cleanStr(r.residencyStatus),
        originalArea: cleanStr(r.originalArea),
        originalAddress: cleanStr(r.originalAddress),
        currentNeighborhood: cleanStr(r.currentNeighborhood),
        housingType: cleanStr(r.housingType),
        propertyDamage: cleanStr(r.propertyDamage),
        notes: cleanStr(r.notes),
        branchId: targetBranchId,
        status: "approved",
      },
    });
  });

  // Skip national IDs that already exist in the system.
  const candidateIds = candidates.map((c) => c.nationalId);
  const existingRows = candidateIds.length > 0
    ? await db
        .select({ nationalId: beneficiariesTable.nationalId })
        .from(beneficiariesTable)
        .where(inArray(beneficiariesTable.nationalId, candidateIds))
    : [];
  const existingSet = new Set(existingRows.map((e) => e.nationalId));

  for (const c of candidates) {
    if (existingSet.has(c.nationalId)) {
      errors.push({ row: c.rowNum, nationalId: c.nationalId, message: "رقم الهوية مسجل مسبقاً في النظام" });
      continue;
    }
    try {
      await insertBeneficiaryWithFileNumber(c.values);
      created++;
    } catch {
      // Likely a unique-violation race; report without leaking record details.
      errors.push({ row: c.rowNum, nationalId: c.nationalId, message: "تعذر حفظ السجل" });
    }
  }

  res.json({ created, skipped: errors.length, errors });
});

// Returns true when the user may act on a beneficiary in `branchId`.
// Admins can act on any branch; branch managers only on their own branch.
function canAccessBranch(user: { role: string; branchId: number | null }, branchId: number | null): boolean {
  if (user.role === "admin") return true;
  return user.branchId != null && user.branchId === branchId;
}

// Get by ID
router.get("/beneficiaries/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetBeneficiaryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, params.data.id))
    .limit(1);

  if (rows.length === 0) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  const user = (req as any).user;
  if (!canAccessBranch(user, rows[0].branchId)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  res.json(await formatBeneficiary(rows[0]));
});

// Update
router.patch("/beneficiaries/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateBeneficiaryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBeneficiaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existingRows = await db
    .select({ branchId: beneficiariesTable.branchId })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, params.data.id))
    .limit(1);

  if (existingRows.length === 0) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  if (!canAccessBranch((req as any).user, existingRows[0].branchId)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  const updateData: Record<string, unknown> = {};
  const fields = [
    "fullName", "phone", "dateOfBirth", "gender", "socialStatus",
    "familyMembersCount", "spouseName", "spouseNationalId", "spouseDateOfBirth", "spousePhone",
    "residencyStatus", "originalArea", "originalAddress", "currentNeighborhood",
    "shelterName", "housingType", "propertyDamage", "status", "notes"
  ] as const;

  for (const field of fields) {
    if (parsed.data[field] != null) {
      updateData[field === "fullName" ? "fullName" : field] = (parsed.data as any)[field];
    }
  }

  const [beneficiary] = await db
    .update(beneficiariesTable)
    .set(updateData)
    .where(eq(beneficiariesTable.id, params.data.id))
    .returning();

  if (!beneficiary) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  res.json(await formatBeneficiary(beneficiary));
});

// Delete
router.delete("/beneficiaries/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteBeneficiaryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const existingRows = await db
    .select({ branchId: beneficiariesTable.branchId })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, params.data.id))
    .limit(1);

  if (existingRows.length === 0) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  if (!canAccessBranch((req as any).user, existingRows[0].branchId)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  const id = params.data.id;

  // Remove all dependent records first (no ON DELETE CASCADE on the FKs),
  // then delete the beneficiary — all in a single transaction.
  await db.transaction(async (tx) => {
    await tx.delete(transferRequestsTable).where(eq(transferRequestsTable.beneficiaryId, id));
    await tx.delete(assistancesTable).where(eq(assistancesTable.beneficiaryId, id));
    await tx.delete(complaintsTable).where(eq(complaintsTable.beneficiaryId, id));
    await tx.delete(notesTable).where(eq(notesTable.beneficiaryId, id));
    await tx.delete(childrenTable).where(eq(childrenTable.beneficiaryId, id));
    await tx.delete(patientsTable).where(eq(patientsTable.beneficiaryId, id));
    await tx.delete(injuredTable).where(eq(injuredTable.beneficiaryId, id));
    await tx.delete(paymentAccountsTable).where(eq(paymentAccountsTable.beneficiaryId, id));
    await tx.delete(spousesTable).where(eq(spousesTable.beneficiaryId, id));
    await tx.delete(beneficiariesTable).where(eq(beneficiariesTable.id, id));
  });

  res.sendStatus(204);
});

// Transfer (direct move — admin only; branch managers must use /transfer-requests)
router.post("/beneficiaries/:id/transfer", requireAdmin, async (req, res): Promise<void> => {
  const params = TransferBeneficiaryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = TransferBeneficiaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existingRows = await db
    .select({ branchId: beneficiariesTable.branchId })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, params.data.id))
    .limit(1);

  if (existingRows.length === 0) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  if (!canAccessBranch((req as any).user, existingRows[0].branchId)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  const [beneficiary] = await db
    .update(beneficiariesTable)
    .set({ branchId: parsed.data.branchId })
    .where(eq(beneficiariesTable.id, params.data.id))
    .returning();

  if (!beneficiary) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  res.json(await formatBeneficiary(beneficiary));
});

export default router;
