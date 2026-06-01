import { Router } from "express";
import { db, branchesTable, beneficiariesTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import { CreateBranchBody, UpdateBranchParams, UpdateBranchBody } from "@workspace/api-zod";

const router = Router();

router.get("/branches", async (req, res): Promise<void> => {
  const branches = await db.select().from(branchesTable).orderBy(branchesTable.id);

  const counts = await db
    .select({ branchId: beneficiariesTable.branchId, cnt: count() })
    .from(beneficiariesTable)
    .groupBy(beneficiariesTable.branchId);

  const countMap = new Map(counts.map((c) => [c.branchId, Number(c.cnt)]));

  res.json(
    branches.map((b) => ({
      id: b.id,
      name: b.name,
      description: b.description,
      beneficiaryCount: countMap.get(b.id) ?? 0,
      createdAt: b.createdAt.toISOString(),
    }))
  );
});

router.post("/branches", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateBranchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [branch] = await db.insert(branchesTable).values(parsed.data).returning();

  res.status(201).json({
    id: branch.id,
    name: branch.name,
    description: branch.description,
    beneficiaryCount: 0,
    createdAt: branch.createdAt.toISOString(),
  });
});

router.patch("/branches/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateBranchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBranchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.name != null) updateData.name = parsed.data.name;
  if (parsed.data.description != null) updateData.description = parsed.data.description;

  const [branch] = await db
    .update(branchesTable)
    .set(updateData)
    .where(eq(branchesTable.id, params.data.id))
    .returning();

  if (!branch) {
    res.status(404).json({ error: "الشعبة غير موجودة" });
    return;
  }

  const counts = await db
    .select({ cnt: count() })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.branchId, branch.id));

  res.json({
    id: branch.id,
    name: branch.name,
    description: branch.description,
    beneficiaryCount: Number(counts[0]?.cnt ?? 0),
    createdAt: branch.createdAt.toISOString(),
  });
});

export default router;
