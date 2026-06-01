import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { beneficiariesTable } from "./beneficiaries";

export const patientsTable = pgTable("patients", {
  id: serial("id").primaryKey(),
  beneficiaryId: integer("beneficiary_id").notNull().references(() => beneficiariesTable.id),
  name: text("name").notNull(),
  nationalId: text("national_id"),
  phone: text("phone"),
  condition: text("condition"),
  needs: text("needs"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPatientSchema = createInsertSchema(patientsTable).omit({ id: true, createdAt: true });
export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type Patient = typeof patientsTable.$inferSelect;
