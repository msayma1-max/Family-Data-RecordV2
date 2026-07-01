import { Router } from "express";
import { db, childrenTable, patientsTable, injuredTable, spousesTable, beneficiariesTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  ListChildrenQueryParams,
  CreateChildBody,
  DeleteChildParams,
  ListPatientsQueryParams,
  CreatePatientBody,
  DeletePatientParams,
  ListInjuredQueryParams,
  CreateInjuredBody,
  DeleteInjuredParams,
  ListSpousesQueryParams,
  CreateSpouseBody,
  DeleteSpouseParams,
} from "@workspace/api-zod";

const router = Router();

// Children
router.get("/children", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListChildrenQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(childrenTable)
    .where(eq(childrenTable.beneficiaryId, parsed.data.beneficiaryId));

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      name: r.name,
      nationalId: r.nationalId,
      dateOfBirth: r.dateOfBirth,
      guardianName: r.guardianName,
      guardianNationalId: r.guardianNationalId,
      guardianPhone: r.guardianPhone,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/children", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateChildBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [child] = await db.insert(childrenTable).values(parsed.data).returning();
  res.status(201).json({
    id: child.id,
    beneficiaryId: child.beneficiaryId,
    name: child.name,
    nationalId: child.nationalId,
    dateOfBirth: child.dateOfBirth,
    guardianName: child.guardianName,
    guardianNationalId: child.guardianNationalId,
    guardianPhone: child.guardianPhone,
    createdAt: child.createdAt.toISOString(),
  });
});

router.delete("/children/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteChildParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(childrenTable).where(eq(childrenTable.id, params.data.id));
  res.sendStatus(204);
});

// Patients
router.get("/patients", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListPatientsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.beneficiaryId, parsed.data.beneficiaryId));

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      name: r.name,
      nationalId: r.nationalId,
      phone: r.phone,
      condition: r.condition,
      needs: r.needs,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/patients", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [patient] = await db.insert(patientsTable).values(parsed.data).returning();
  res.status(201).json({
    id: patient.id,
    beneficiaryId: patient.beneficiaryId,
    name: patient.name,
    nationalId: patient.nationalId,
    phone: patient.phone,
    condition: patient.condition,
    needs: patient.needs,
    createdAt: patient.createdAt.toISOString(),
  });
});

router.delete("/patients/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeletePatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(patientsTable).where(eq(patientsTable.id, params.data.id));
  res.sendStatus(204);
});

// Injured
router.get("/injured", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListInjuredQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(injuredTable)
    .where(eq(injuredTable.beneficiaryId, parsed.data.beneficiaryId));

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      name: r.name,
      nationalId: r.nationalId,
      phone: r.phone,
      injuryDate: r.injuryDate,
      injuryType: r.injuryType,
      injuryDetail: r.injuryDetail,
      injuryDetailOther: r.injuryDetailOther,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/injured", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateInjuredBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [injured] = await db.insert(injuredTable).values(parsed.data).returning();
  res.status(201).json({
    id: injured.id,
    beneficiaryId: injured.beneficiaryId,
    name: injured.name,
    nationalId: injured.nationalId,
    phone: injured.phone,
    injuryDate: injured.injuryDate,
    injuryType: injured.injuryType,
    injuryDetail: injured.injuryDetail,
    injuryDetailOther: injured.injuryDetailOther,
    createdAt: injured.createdAt.toISOString(),
  });
});

router.delete("/injured/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteInjuredParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(injuredTable).where(eq(injuredTable.id, params.data.id));
  res.sendStatus(204);
});

// Spouses (wives) — max 4 per beneficiary
const MAX_SPOUSES = 4;

// Returns true if the user may access the given beneficiary (admin => any,
// branch manager => only their own branch). Returns false when the beneficiary
// does not exist or is out of the manager's scope.
async function canAccessBeneficiary(user: any, beneficiaryId: number): Promise<boolean> {
  const [beneficiary] = await db
    .select({ branchId: beneficiariesTable.branchId })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, beneficiaryId))
    .limit(1);
  if (!beneficiary) return false;
  if (user?.role === "admin") return true;
  return beneficiary.branchId != null && beneficiary.branchId === user?.branchId;
}

router.get("/spouses", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListSpousesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as any).user;
  if (!(await canAccessBeneficiary(user, parsed.data.beneficiaryId))) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  const rows = await db
    .select()
    .from(spousesTable)
    .where(eq(spousesTable.beneficiaryId, parsed.data.beneficiaryId));

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      name: r.name,
      nationalId: r.nationalId,
      dateOfBirth: r.dateOfBirth,
      phone: r.phone,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/spouses", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateSpouseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as any).user;
  if (!(await canAccessBeneficiary(user, parsed.data.beneficiaryId))) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  const [{ value: existing }] = await db
    .select({ value: count() })
    .from(spousesTable)
    .where(eq(spousesTable.beneficiaryId, parsed.data.beneficiaryId));

  if (existing >= MAX_SPOUSES) {
    res.status(400).json({ error: "لا يمكن تسجيل أكثر من أربع زوجات" });
    return;
  }

  const [spouse] = await db.insert(spousesTable).values(parsed.data).returning();
  res.status(201).json({
    id: spouse.id,
    beneficiaryId: spouse.beneficiaryId,
    name: spouse.name,
    nationalId: spouse.nationalId,
    dateOfBirth: spouse.dateOfBirth,
    phone: spouse.phone,
    createdAt: spouse.createdAt.toISOString(),
  });
});

router.delete("/spouses/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteSpouseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const user = (req as any).user;
  const [spouse] = await db
    .select({ beneficiaryId: spousesTable.beneficiaryId })
    .from(spousesTable)
    .where(eq(spousesTable.id, params.data.id))
    .limit(1);
  if (!spouse) {
    res.sendStatus(204);
    return;
  }
  if (!(await canAccessBeneficiary(user, spouse.beneficiaryId))) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  await db.delete(spousesTable).where(eq(spousesTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
