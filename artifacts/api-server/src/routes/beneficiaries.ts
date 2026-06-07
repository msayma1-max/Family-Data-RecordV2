import { Router } from "express";
import { db, beneficiariesTable, branchesTable, assistancesTable } from "@workspace/db";
import { eq, ilike, or, count, desc, and, sql, inArray } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  ListBeneficiariesQueryParams,
  CreateBeneficiaryBody,
  LookupBeneficiaryQueryParams,
  GetBeneficiaryParams,
  UpdateBeneficiaryParams,
  UpdateBeneficiaryBody,
  DeleteBeneficiaryParams,
  TransferBeneficiaryParams,
  TransferBeneficiaryBody,
} from "@workspace/api-zod";

const router = Router();

function generateFileNumber(): string {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
  return `BEN-${ts}-${rand}`;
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

// Public lookup
router.get("/beneficiaries/lookup", async (req, res): Promise<void> => {
  const parsed = LookupBeneficiaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.nationalId, parsed.data.nationalId))
    .limit(1);

  if (rows.length === 0) {
    res.status(404).json({ error: "لم يتم العثور على ملف" });
    return;
  }

  const b = rows[0];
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

  const statusMap: Record<string, string> = {
    pending: "قيد المراجعة",
    approved: "مقبول",
    rejected: "مرفوض",
    active: "نشط",
  };

  res.json({
    fullName: b.fullName,
    fileNumber: b.fileNumber,
    branchName: branches[0]?.name ?? "غير محدد",
    status: statusMap[b.status] ?? b.status,
    assistanceCount: Number(assistanceCounts[0]?.cnt ?? 0),
    lastAssistanceDate: lastAid[0]?.date ?? null,
    notes: b.notes,
  });
});

// List
router.get("/beneficiaries", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListBeneficiariesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { branchId, search, status, socialStatus, hasReceivedAid, page = 1, limit = 20 } = parsed.data;
  const user = (req as any).user;

  // Branch managers can only see their branch
  const effectiveBranchId = user.role === "branch_manager" ? user.branchId : branchId;

  const conditions = [];
  if (effectiveBranchId) conditions.push(eq(beneficiariesTable.branchId, effectiveBranchId));
  if (status) conditions.push(eq(beneficiariesTable.status, status));
  if (socialStatus) conditions.push(eq(beneficiariesTable.socialStatus, socialStatus));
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

  // Get branch names and assistance counts in bulk
  const branchIds = [...new Set(rows.map((r) => r.branchId))];
  const validBranchIds = branchIds.filter((id): id is number => id != null);
  const branches = validBranchIds.length > 0
    ? await db.select().from(branchesTable).where(inArray(branchesTable.id, validBranchIds))
    : [];
  const branchMap = new Map(branches.map((b) => [b.id, b.name]));

  const beneficiaryIds = rows.map((r) => r.id);
  const assistanceCounts = beneficiaryIds.length > 0
    ? await db
        .select({ beneficiaryId: assistancesTable.beneficiaryId, cnt: count() })
        .from(assistancesTable)
        .where(inArray(assistancesTable.beneficiaryId, beneficiaryIds))
        .groupBy(assistancesTable.beneficiaryId)
    : [];
  const countMap = new Map(assistanceCounts.map((c) => [c.beneficiaryId, Number(c.cnt)]));

  const lastAids = beneficiaryIds.length > 0
    ? await db
        .selectDistinctOn([assistancesTable.beneficiaryId], {
          beneficiaryId: assistancesTable.beneficiaryId,
          date: assistancesTable.date,
        })
        .from(assistancesTable)
        .where(inArray(assistancesTable.beneficiaryId, beneficiaryIds))
        .orderBy(assistancesTable.beneficiaryId, desc(assistancesTable.date))
    : [];
  const lastAidMap = new Map(lastAids.map((a) => [a.beneficiaryId, a.date]));

  const data = rows.map((b) => ({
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

  res.json({ data, total, page: pageNum, limit: limitNum });
});

// Create (public)
router.post("/beneficiaries", async (req, res): Promise<void> => {
  const parsed = CreateBeneficiaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Check for duplicate national ID
  const existing = await db
    .select({ id: beneficiariesTable.id })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.nationalId, parsed.data.nationalId))
    .limit(1);

  if (existing.length > 0) {
    res.status(400).json({ error: "رقم الهوية مسجل مسبقاً في النظام" });
    return;
  }

  const fileNumber = generateFileNumber();

  const [beneficiary] = await db
    .insert(beneficiariesTable)
    .values({ ...parsed.data, fileNumber })
    .returning();

  res.status(201).json(await formatBeneficiary(beneficiary));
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
    "housingType", "propertyDamage", "status", "notes"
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

  const [b] = await db
    .delete(beneficiariesTable)
    .where(eq(beneficiariesTable.id, params.data.id))
    .returning();

  if (!b) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  res.sendStatus(204);
});

// Transfer
router.post("/beneficiaries/:id/transfer", requireAuth, async (req, res): Promise<void> => {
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
