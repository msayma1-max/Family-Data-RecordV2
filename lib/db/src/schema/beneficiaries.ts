import { pgTable, text, serial, timestamp, integer, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { branchesTable } from "./branches";

export const beneficiariesTable = pgTable("beneficiaries", {
  id: serial("id").primaryKey(),
  fileNumber: text("file_number").notNull().unique(),
  fullName: text("full_name").notNull(),
  nationalId: text("national_id").notNull().unique(),
  phone: text("phone").notNull(),
  dateOfBirth: text("date_of_birth"),
  gender: text("gender"), // ذكر | أنثى
  socialStatus: text("social_status"), // متزوج | أعزب فوق 40 عام | مطلق | أرملة
  familyMembersCount: integer("family_members_count"),
  spouseName: text("spouse_name"),
  spouseNationalId: text("spouse_national_id"),
  spouseDateOfBirth: text("spouse_date_of_birth"),
  spousePhone: text("spouse_phone"),
  residencyStatus: text("residency_status"), // نازح | مقيم
  originalArea: text("original_area"), // غرب غزة | شمال غزة | شرق غزة | جنوب غزة | جنوب القطاع
  originalAddress: text("original_address"),
  currentNeighborhood: text("current_neighborhood"), // حي الزهور | ...
  shelterName: text("shelter_name"), // اسم مركز الإيواء/المخيم (لمسجلي بوابة مراكز الإيواء)
  housingType: text("housing_type"), // ملك | إيجار
  propertyDamage: text("property_damage"), // ضرر كلي | ضرر جزئي | لا يوجد
  branchId: integer("branch_id").notNull().references(() => branchesTable.id),
  status: text("status").notNull().default("pending"), // pending | approved | rejected | active
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("beneficiaries_national_id_idx").on(table.nationalId),
  index("beneficiaries_phone_idx").on(table.phone),
  index("beneficiaries_branch_id_idx").on(table.branchId),
  index("beneficiaries_file_number_idx").on(table.fileNumber),
  index("beneficiaries_status_idx").on(table.status),
]);

export const insertBeneficiarySchema = createInsertSchema(beneficiariesTable).omit({ id: true, fileNumber: true, createdAt: true, updatedAt: true });
export type InsertBeneficiary = z.infer<typeof insertBeneficiarySchema>;
export type Beneficiary = typeof beneficiariesTable.$inferSelect;
