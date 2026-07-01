import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { beneficiariesTable } from "./beneficiaries";

export const spousesTable = pgTable("spouses", {
  id: serial("id").primaryKey(),
  beneficiaryId: integer("beneficiary_id").notNull().references(() => beneficiariesTable.id),
  name: text("name").notNull(),
  nationalId: text("national_id"),
  dateOfBirth: text("date_of_birth"),
  phone: text("phone"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSpouseSchema = createInsertSchema(spousesTable).omit({ id: true, createdAt: true });
export type InsertSpouse = z.infer<typeof insertSpouseSchema>;
export type Spouse = typeof spousesTable.$inferSelect;
