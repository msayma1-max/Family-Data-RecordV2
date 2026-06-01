import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const assistanceTypesTable = pgTable("assistance_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAssistanceTypeSchema = createInsertSchema(assistanceTypesTable).omit({ id: true, createdAt: true });
export type InsertAssistanceType = z.infer<typeof insertAssistanceTypeSchema>;
export type AssistanceType = typeof assistanceTypesTable.$inferSelect;
