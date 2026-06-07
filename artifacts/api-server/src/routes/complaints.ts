import { Router } from "express";
import { db, complaintsTable, beneficiariesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  ListComplaintsQueryParams,
  CreateComplaintBody,
  UpdateComplaintParams,
  UpdateComplaintBody,
} from "@workspace/api-zod";

const router = Router();

router.get("/complaints", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListComplaintsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const conditions = [];
  if (parsed.data.status) conditions.push(eq(complaintsTable.status, parsed.data.status));
  if (parsed.data.beneficiaryId) conditions.push(eq(complaintsTable.beneficiaryId, parsed.data.beneficiaryId));

  const rows = await db
    .select({
      id: complaintsTable.id,
      beneficiaryId: complaintsTable.beneficiaryId,
      title: complaintsTable.title,
      body: complaintsTable.body,
      status: complaintsTable.status,
      createdAt: complaintsTable.createdAt,
      beneficiaryName: beneficiariesTable.fullName,
      branchId: beneficiariesTable.branchId,
    })
    .from(complaintsTable)
    .innerJoin(beneficiariesTable, eq(complaintsTable.beneficiaryId, beneficiariesTable.id))
    .where(
      conditions.length > 0
        ? conditions.length === 1
          ? conditions[0]
          : and(...conditions)
        : undefined
    );

  // Filter by branchId if provided (post-join filter)
  const filteredRows = parsed.data.branchId
    ? rows.filter((r) => r.branchId === parsed.data.branchId)
    : rows;

  res.json(
    filteredRows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      beneficiaryName: r.beneficiaryName,
      branchId: r.branchId,
      title: r.title,
      body: r.body,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/complaints", async (req, res): Promise<void> => {
  const parsed = CreateComplaintBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [complaint] = await db.insert(complaintsTable).values(parsed.data).returning();
  const bens = await db.select().from(beneficiariesTable).where(eq(beneficiariesTable.id, complaint.beneficiaryId)).limit(1);

  res.status(201).json({
    id: complaint.id,
    beneficiaryId: complaint.beneficiaryId,
    beneficiaryName: bens[0]?.fullName ?? null,
    branchId: bens[0]?.branchId ?? null,
    title: complaint.title,
    body: complaint.body,
    status: complaint.status,
    createdAt: complaint.createdAt.toISOString(),
  });
});

router.patch("/complaints/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateComplaintParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateComplaintBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [complaint] = await db
    .update(complaintsTable)
    .set({ status: parsed.data.status })
    .where(eq(complaintsTable.id, params.data.id))
    .returning();

  if (!complaint) {
    res.status(404).json({ error: "الشكوى غير موجودة" });
    return;
  }

  const bens = await db.select().from(beneficiariesTable).where(eq(beneficiariesTable.id, complaint.beneficiaryId)).limit(1);

  res.json({
    id: complaint.id,
    beneficiaryId: complaint.beneficiaryId,
    beneficiaryName: bens[0]?.fullName ?? null,
    branchId: bens[0]?.branchId ?? null,
    title: complaint.title,
    body: complaint.body,
    status: complaint.status,
    createdAt: complaint.createdAt.toISOString(),
  });
});

export default router;
