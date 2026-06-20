import { Router } from "express";
import { db, childrenTable, patientsTable, injuredTable } from "@workspace/db";
import { eq } from "drizzle-orm";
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

export default router;
