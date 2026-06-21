import { Router } from "express";
import {
  db,
  transferRequestsTable,
  beneficiariesTable,
  branchesTable,
  usersTable,
} from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import {
  ListTransferRequestsQueryParams,
  CreateTransferRequestBody,
  UpdateTransferRequestParams,
  UpdateTransferRequestBody,
} from "@workspace/api-zod";

const router = Router();

const fromBranch = branchesTable;

async function formatRequest(id: number) {
  const rows = await db
    .select({
      id: transferRequestsTable.id,
      beneficiaryId: transferRequestsTable.beneficiaryId,
      beneficiaryName: beneficiariesTable.fullName,
      fileNumber: beneficiariesTable.fileNumber,
      fromBranchId: transferRequestsTable.fromBranchId,
      toBranchId: transferRequestsTable.toBranchId,
      toBranchName: branchesTable.name,
      requestedBy: transferRequestsTable.requestedBy,
      requestedByName: usersTable.name,
      reason: transferRequestsTable.reason,
      status: transferRequestsTable.status,
      createdAt: transferRequestsTable.createdAt,
      resolvedAt: transferRequestsTable.resolvedAt,
    })
    .from(transferRequestsTable)
    .innerJoin(beneficiariesTable, eq(transferRequestsTable.beneficiaryId, beneficiariesTable.id))
    .leftJoin(branchesTable, eq(transferRequestsTable.toBranchId, branchesTable.id))
    .leftJoin(usersTable, eq(transferRequestsTable.requestedBy, usersTable.id))
    .where(eq(transferRequestsTable.id, id))
    .limit(1);

  if (rows.length === 0) return null;
  const r = rows[0];

  let fromBranchName: string | null = null;
  if (r.fromBranchId != null) {
    const fb = await db
      .select({ name: fromBranch.name })
      .from(fromBranch)
      .where(eq(fromBranch.id, r.fromBranchId))
      .limit(1);
    fromBranchName = fb[0]?.name ?? null;
  }

  return {
    id: r.id,
    beneficiaryId: r.beneficiaryId,
    beneficiaryName: r.beneficiaryName,
    fileNumber: r.fileNumber,
    fromBranchId: r.fromBranchId,
    fromBranchName,
    toBranchId: r.toBranchId,
    toBranchName: r.toBranchName,
    requestedBy: r.requestedBy,
    requestedByName: r.requestedByName,
    reason: r.reason,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
  };
}

// List transfer requests
router.get("/transfer-requests", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListTransferRequestsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as any).user;

  // Non-admin users must be scoped to a branch; otherwise deny to avoid
  // exposing all branches' transfer requests.
  if (user.role !== "admin" && user.branchId == null) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  const conditions = [];
  if (parsed.data.status) conditions.push(eq(transferRequestsTable.status, parsed.data.status));
  // Branch managers only see requests originating from their branch
  if (user.role !== "admin") {
    conditions.push(eq(transferRequestsTable.fromBranchId, user.branchId));
  }

  const rows = await db
    .select({ id: transferRequestsTable.id })
    .from(transferRequestsTable)
    .where(conditions.length > 0 ? (conditions.length === 1 ? conditions[0] : and(...conditions)) : undefined)
    .orderBy(desc(transferRequestsTable.createdAt));

  const result = [];
  for (const row of rows) {
    const formatted = await formatRequest(row.id);
    if (formatted) result.push(formatted);
  }
  res.json(result);
});

// Create a transfer request (branch manager for own branch, or admin)
router.post("/transfer-requests", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateTransferRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as any).user;

  const benRows = await db
    .select({ branchId: beneficiariesTable.branchId })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, parsed.data.beneficiaryId))
    .limit(1);

  if (benRows.length === 0) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  const currentBranchId = benRows[0].branchId;

  // Branch managers can only request transfers for their own branch
  if (user.role !== "admin" && (user.branchId == null || user.branchId !== currentBranchId)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  if (currentBranchId != null && currentBranchId === parsed.data.toBranchId) {
    res.status(400).json({ error: "المستفيد موجود بالفعل في هذه الشعبة" });
    return;
  }

  // Prevent duplicate pending requests for the same beneficiary
  const existing = await db
    .select({ id: transferRequestsTable.id })
    .from(transferRequestsTable)
    .where(
      and(
        eq(transferRequestsTable.beneficiaryId, parsed.data.beneficiaryId),
        eq(transferRequestsTable.status, "pending")
      )
    )
    .limit(1);

  if (existing.length > 0) {
    res.status(400).json({ error: "يوجد طلب نقل قيد المراجعة لهذا المستفيد" });
    return;
  }

  const [created] = await db
    .insert(transferRequestsTable)
    .values({
      beneficiaryId: parsed.data.beneficiaryId,
      fromBranchId: currentBranchId,
      toBranchId: parsed.data.toBranchId,
      requestedBy: user.id,
      reason: parsed.data.reason ?? null,
      status: "pending",
    })
    .returning();

  const formatted = await formatRequest(created.id);
  res.status(201).json(formatted);
});

// Approve or reject a transfer request (admin only)
router.patch("/transfer-requests/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateTransferRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateTransferRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as any).user;

  const existingRows = await db
    .select()
    .from(transferRequestsTable)
    .where(eq(transferRequestsTable.id, params.data.id))
    .limit(1);

  if (existingRows.length === 0) {
    res.status(404).json({ error: "طلب النقل غير موجود" });
    return;
  }

  const request = existingRows[0];

  if (request.status !== "pending") {
    res.status(400).json({ error: "تمت معالجة هذا الطلب مسبقاً" });
    return;
  }

  if (parsed.data.status === "approved") {
    const benRows = await db
      .select({ id: beneficiariesTable.id })
      .from(beneficiariesTable)
      .where(eq(beneficiariesTable.id, request.beneficiaryId))
      .limit(1);
    if (benRows.length === 0) {
      res.status(409).json({ error: "الملف لم يعد موجوداً، تعذرت الموافقة على الطلب" });
      return;
    }
  }

  await db.transaction(async (tx) => {
    if (parsed.data.status === "approved") {
      await tx
        .update(beneficiariesTable)
        .set({ branchId: request.toBranchId })
        .where(eq(beneficiariesTable.id, request.beneficiaryId));
    }
    await tx
      .update(transferRequestsTable)
      .set({
        status: parsed.data.status,
        resolvedBy: user.id,
        resolvedAt: new Date(),
      })
      .where(eq(transferRequestsTable.id, params.data.id));
  });

  const formatted = await formatRequest(params.data.id);
  res.json(formatted);
});

export default router;
