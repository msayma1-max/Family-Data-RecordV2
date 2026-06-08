import { Router } from "express";
import { db, paymentAccountsTable, beneficiariesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  ListPaymentAccountsQueryParams,
  CreatePaymentAccountBody,
  DeletePaymentAccountParams,
} from "@workspace/api-zod";

const router = Router();

// Admins can act on any branch; branch managers only on their own branch.
function canAccessBranch(user: { role: string; branchId: number | null }, branchId: number | null): boolean {
  if (user.role === "admin") return true;
  return user.branchId != null && user.branchId === branchId;
}

function formatPaymentAccount(a: typeof paymentAccountsTable.$inferSelect) {
  return {
    id: a.id,
    beneficiaryId: a.beneficiaryId,
    accountType: a.accountType,
    bankIdentifierType: a.bankIdentifierType,
    accountValue: a.accountValue,
    createdAt: a.createdAt.toISOString(),
  };
}

// List payment accounts for a beneficiary (staff only)
router.get("/payment-accounts", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListPaymentAccountsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const beneficiaryRows = await db
    .select({ branchId: beneficiariesTable.branchId })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, parsed.data.beneficiaryId))
    .limit(1);

  if (beneficiaryRows.length === 0) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  if (!canAccessBranch((req as any).user, beneficiaryRows[0].branchId)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  const rows = await db
    .select()
    .from(paymentAccountsTable)
    .where(eq(paymentAccountsTable.beneficiaryId, parsed.data.beneficiaryId));

  res.json(rows.map(formatPaymentAccount));
});

// Add a payment account (public, identified by national ID)
router.post("/payment-accounts", async (req, res): Promise<void> => {
  const parsed = CreatePaymentAccountBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { nationalId, accountType, bankIdentifierType, accountValue } = parsed.data;

  if (accountType === "bank" && bankIdentifierType !== "mobile" && bankIdentifierType !== "iban") {
    res.status(400).json({ error: "يجب اختيار طريقة الإدخال للبنك: رقم الجوال أو رقم الآيبان" });
    return;
  }

  const rows = await db
    .select()
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.nationalId, nationalId))
    .limit(1);

  if (rows.length === 0) {
    res.status(404).json({ error: "لم يتم العثور على ملف بهذا الرقم" });
    return;
  }

  const [account] = await db
    .insert(paymentAccountsTable)
    .values({
      beneficiaryId: rows[0].id,
      accountType,
      bankIdentifierType: accountType === "bank" ? bankIdentifierType ?? null : null,
      accountValue,
    })
    .returning();

  res.status(201).json(formatPaymentAccount(account));
});

// Delete a payment account (staff only)
router.delete("/payment-accounts/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeletePaymentAccountParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const accountRows = await db
    .select({ beneficiaryId: paymentAccountsTable.beneficiaryId })
    .from(paymentAccountsTable)
    .where(eq(paymentAccountsTable.id, params.data.id))
    .limit(1);

  if (accountRows.length === 0) {
    res.status(404).json({ error: "الحساب غير موجود" });
    return;
  }

  const beneficiaryRows = await db
    .select({ branchId: beneficiariesTable.branchId })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, accountRows[0].beneficiaryId))
    .limit(1);

  if (!canAccessBranch((req as any).user, beneficiaryRows[0]?.branchId ?? null)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  await db.delete(paymentAccountsTable).where(eq(paymentAccountsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
