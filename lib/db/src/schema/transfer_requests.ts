import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { beneficiariesTable } from "./beneficiaries";
import { branchesTable } from "./branches";
import { usersTable } from "./users";

export const transferRequestsTable = pgTable("transfer_requests", {
  id: serial("id").primaryKey(),
  beneficiaryId: integer("beneficiary_id").notNull().references(() => beneficiariesTable.id),
  fromBranchId: integer("from_branch_id").references(() => branchesTable.id),
  toBranchId: integer("to_branch_id").notNull().references(() => branchesTable.id),
  requestedBy: integer("requested_by").references(() => usersTable.id),
  reason: text("reason"),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  resolvedBy: integer("resolved_by").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

export const insertTransferRequestSchema = createInsertSchema(transferRequestsTable).omit({
  id: true,
  createdAt: true,
  resolvedAt: true,
});
export type InsertTransferRequest = z.infer<typeof insertTransferRequestSchema>;
export type TransferRequest = typeof transferRequestsTable.$inferSelect;
