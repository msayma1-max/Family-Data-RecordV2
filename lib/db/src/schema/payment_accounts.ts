import { pgTable, text, serial, timestamp, integer, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { beneficiariesTable } from "./beneficiaries";

export const paymentAccountsTable = pgTable("payment_accounts", {
  id: serial("id").primaryKey(),
  beneficiaryId: integer("beneficiary_id").notNull().references(() => beneficiariesTable.id),
  accountType: text("account_type").notNull(), // bank | paypal | jawwal_pay
  bankIdentifierType: text("bank_identifier_type"), // mobile | iban (only for bank)
  accountValue: text("account_value").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("payment_accounts_beneficiary_id_idx").on(table.beneficiaryId),
]);

export const insertPaymentAccountSchema = createInsertSchema(paymentAccountsTable).omit({ id: true, createdAt: true });
export type InsertPaymentAccount = z.infer<typeof insertPaymentAccountSchema>;
export type PaymentAccount = typeof paymentAccountsTable.$inferSelect;
