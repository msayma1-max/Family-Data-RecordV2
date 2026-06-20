import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { beneficiariesTable } from "./beneficiaries";

export const injuredTable = pgTable("injured", {
  id: serial("id").primaryKey(),
  beneficiaryId: integer("beneficiary_id").notNull().references(() => beneficiariesTable.id),
  name: text("name").notNull(),
  nationalId: text("national_id"),
  phone: text("phone"),
  injuryDate: text("injury_date"),
  injuryType: text("injury_type"), // نوع الإصابة: طفيفة | متوسطة | خطيرة
  injuryDetail: text("injury_detail"), // تفصيل الإصابة: بتر | شلل | فقد أطراف | فقد العين | كلاهما | أخرى
  injuryDetailOther: text("injury_detail_other"), // نص حر عند اختيار "أخرى"
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertInjuredSchema = createInsertSchema(injuredTable).omit({ id: true, createdAt: true });
export type InsertInjured = z.infer<typeof insertInjuredSchema>;
export type Injured = typeof injuredTable.$inferSelect;
