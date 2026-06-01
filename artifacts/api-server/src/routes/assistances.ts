import { Router } from "express";
import { db, assistancesTable, assistanceTypesTable, beneficiariesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  ListAssistancesQueryParams,
  CreateAssistanceBody,
  DeleteAssistanceParams,
  CreateAssistanceTypeBody,
  DeleteAssistanceTypeParams,
} from "@workspace/api-zod";

const router = Router();

// Assistance Types
router.get("/assistance-types", async (req, res): Promise<void> => {
  const types = await db.select().from(assistanceTypesTable).orderBy(assistanceTypesTable.name);
  res.json(types.map((t) => ({ id: t.id, name: t.name, createdAt: t.createdAt.toISOString() })));
});

router.post("/assistance-types", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateAssistanceTypeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [type] = await db.insert(assistanceTypesTable).values(parsed.data).returning();
  res.status(201).json({ id: type.id, name: type.name, createdAt: type.createdAt.toISOString() });
});

router.delete("/assistance-types/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteAssistanceTypeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(assistanceTypesTable).where(eq(assistanceTypesTable.id, params.data.id));
  res.sendStatus(204);
});

// Assistances
router.get("/assistances", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListAssistancesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select({
      id: assistancesTable.id,
      beneficiaryId: assistancesTable.beneficiaryId,
      typeId: assistancesTable.typeId,
      value: assistancesTable.value,
      donorOrg: assistancesTable.donorOrg,
      notes: assistancesTable.notes,
      date: assistancesTable.date,
      createdAt: assistancesTable.createdAt,
      typeName: assistanceTypesTable.name,
      beneficiaryName: beneficiariesTable.fullName,
    })
    .from(assistancesTable)
    .innerJoin(assistanceTypesTable, eq(assistancesTable.typeId, assistanceTypesTable.id))
    .innerJoin(beneficiariesTable, eq(assistancesTable.beneficiaryId, beneficiariesTable.id))
    .where(parsed.data.beneficiaryId ? eq(assistancesTable.beneficiaryId, parsed.data.beneficiaryId) : undefined);

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      beneficiaryName: r.beneficiaryName,
      typeId: r.typeId,
      typeName: r.typeName,
      value: r.value,
      donorOrg: r.donorOrg,
      notes: r.notes,
      date: r.date,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/assistances", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateAssistanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [assistance] = await db.insert(assistancesTable).values(parsed.data).returning();

  const types = await db.select().from(assistanceTypesTable).where(eq(assistanceTypesTable.id, assistance.typeId)).limit(1);
  const bens = await db.select().from(beneficiariesTable).where(eq(beneficiariesTable.id, assistance.beneficiaryId)).limit(1);

  res.status(201).json({
    id: assistance.id,
    beneficiaryId: assistance.beneficiaryId,
    beneficiaryName: bens[0]?.fullName ?? null,
    typeId: assistance.typeId,
    typeName: types[0]?.name ?? "",
    value: assistance.value,
    donorOrg: assistance.donorOrg,
    notes: assistance.notes,
    date: assistance.date,
    createdAt: assistance.createdAt.toISOString(),
  });
});

router.delete("/assistances/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteAssistanceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(assistancesTable).where(eq(assistancesTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
