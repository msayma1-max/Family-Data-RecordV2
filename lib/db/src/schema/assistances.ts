import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { beneficiariesTable } from "./beneficiaries";
import { assistanceTypesTable } from "./assistance_types";

export const assistancesTable = pgTable("assistances", {
  id: serial("id").primaryKey(),
  beneficiaryId: integer("beneficiary_id").notNull().references(() => beneficiariesTable.id),
  typeId: integer("type_id").notNull().references(() => assistanceTypesTable.id),
  value: text("value"),
  donorOrg: text("donor_org"),
  notes: text("notes"),
  date: text("date").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAssistanceSchema = createInsertSchema(assistancesTable).omit({ id: true, createdAt: true });
export type InsertAssistance = z.infer<typeof insertAssistanceSchema>;
export type Assistance = typeof assistancesTable.$inferSelect;
