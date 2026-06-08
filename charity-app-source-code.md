# نظام إدارة مؤسسة خيرية — الكود المصدري الكامل

منصة ويب متكاملة لإدارة مؤسسة خيرية في غزة: تسجيل المستفيدين، إدارة الأحياء السبعة، المساعدات، الشكاوى، حسابات استلام المساعدات، والتقارير.

## التقنيات المستخدمة (Tech Stack)

- **قاعدة البيانات (Database):** PostgreSQL + Drizzle ORM
- **الباك إند (Backend):** Node.js 24 + Express 5 + TypeScript (مصادقة عبر الجلسات/Cookies)
- **الفرونت إند (Frontend):** React + Vite + TypeScript + shadcn/ui + Tailwind CSS (واجهة عربية RTL، خط Cairo)
- **التحقق (Validation):** Zod
- **توليد عقد الـ API:** OpenAPI + Orval
- **الرسوم البيانية:** Recharts

## بيانات الدخول الافتراضية

- **المدير (Admin):** اسم المستخدم `admin` — كلمة المرور `admin123`
- **مدراء الأحياء (Branch managers):** `branch1`–`branch7` — كلمة المرور `branch123`

---

# القسم الأول: قاعدة البيانات (Database — PostgreSQL + Drizzle ORM)

تعريفات الجداول باستخدام Drizzle ORM.

### مخطط الجداول (Schema)

#### `lib/db/src/schema/index.ts`

```typescript
export * from "./branches";
export * from "./users";
export * from "./beneficiaries";
export * from "./assistance_types";
export * from "./assistances";
export * from "./complaints";
export * from "./notes";
export * from "./children";
export * from "./patients";
export * from "./injured";
export * from "./payment_accounts";
export * from "./sessions";

```

#### `lib/db/src/schema/branches.ts`

```typescript
import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const branchesTable = pgTable("branches", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertBranchSchema = createInsertSchema(branchesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBranch = z.infer<typeof insertBranchSchema>;
export type Branch = typeof branchesTable.$inferSelect;

```

#### `lib/db/src/schema/users.ts`

```typescript
import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { branchesTable } from "./branches";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name"),
  role: text("role").notNull().default("branch_manager"), // admin | branch_manager | beneficiary
  branchId: integer("branch_id").references(() => branchesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;

```

#### `lib/db/src/schema/sessions.ts`

```typescript
import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const sessionsTable = pgTable("sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Session = typeof sessionsTable.$inferSelect;

```

#### `lib/db/src/schema/beneficiaries.ts`

```typescript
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

```

#### `lib/db/src/schema/children.ts`

```typescript
import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { beneficiariesTable } from "./beneficiaries";

export const childrenTable = pgTable("children", {
  id: serial("id").primaryKey(),
  beneficiaryId: integer("beneficiary_id").notNull().references(() => beneficiariesTable.id),
  name: text("name").notNull(),
  nationalId: text("national_id"),
  dateOfBirth: text("date_of_birth"),
  guardianName: text("guardian_name"),
  guardianNationalId: text("guardian_national_id"),
  guardianPhone: text("guardian_phone"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertChildSchema = createInsertSchema(childrenTable).omit({ id: true, createdAt: true });
export type InsertChild = z.infer<typeof insertChildSchema>;
export type Child = typeof childrenTable.$inferSelect;

```

#### `lib/db/src/schema/patients.ts`

```typescript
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

```

#### `lib/db/src/schema/injured.ts`

```typescript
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
  injuryType: text("injury_type"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertInjuredSchema = createInsertSchema(injuredTable).omit({ id: true, createdAt: true });
export type InsertInjured = z.infer<typeof insertInjuredSchema>;
export type Injured = typeof injuredTable.$inferSelect;

```

#### `lib/db/src/schema/assistances.ts`

```typescript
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

```

#### `lib/db/src/schema/assistance_types.ts`

```typescript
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

```

#### `lib/db/src/schema/complaints.ts`

```typescript
import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { beneficiariesTable } from "./beneficiaries";

export const complaintsTable = pgTable("complaints", {
  id: serial("id").primaryKey(),
  beneficiaryId: integer("beneficiary_id").notNull().references(() => beneficiariesTable.id),
  title: text("title").notNull(),
  body: text("body").notNull(),
  status: text("status").notNull().default("new"), // new | in_progress | closed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertComplaintSchema = createInsertSchema(complaintsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertComplaint = z.infer<typeof insertComplaintSchema>;
export type Complaint = typeof complaintsTable.$inferSelect;

```

#### `lib/db/src/schema/notes.ts`

```typescript
import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { beneficiariesTable } from "./beneficiaries";
import { usersTable } from "./users";

export const notesTable = pgTable("notes", {
  id: serial("id").primaryKey(),
  beneficiaryId: integer("beneficiary_id").notNull().references(() => beneficiariesTable.id),
  content: text("content").notNull(),
  authorId: integer("author_id").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertNoteSchema = createInsertSchema(notesTable).omit({ id: true, createdAt: true });
export type InsertNote = z.infer<typeof insertNoteSchema>;
export type Note = typeof notesTable.$inferSelect;

```

#### `lib/db/src/schema/payment_accounts.ts`

```typescript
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

```

### اتصال قاعدة البيانات (DB Client)

#### `lib/db/src/index.ts`

```typescript
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });

export * from "./schema";

```

---

# القسم الثاني: مواصفات الـ API (OpenAPI Specification)

ملف العقد المصدري الذي تُولَّد منه أنواع TypeScript و React Query hooks و Zod schemas.

#### `lib/api-spec/openapi.yaml`

```yaml
openapi: 3.1.0
info:
  title: Api
  version: 0.1.0
  description: Charity Management System API
servers:
  - url: /api
    description: Base API path
tags:
  - name: health
  - name: auth
  - name: beneficiaries
  - name: branches
  - name: users
  - name: assistances
  - name: assistance-types
  - name: complaints
  - name: notes
  - name: children
  - name: patients
  - name: injured
  - name: reports

paths:
  /healthz:
    get:
      operationId: healthCheck
      tags: [health]
      summary: Health check
      responses:
        "200":
          description: Healthy
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/HealthStatus"

  # Auth
  /auth/login:
    post:
      operationId: login
      tags: [auth]
      summary: Login
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/LoginInput"
      responses:
        "200":
          description: Login successful
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/AuthResponse"
        "401":
          description: Invalid credentials

  /auth/logout:
    post:
      operationId: logout
      tags: [auth]
      summary: Logout
      responses:
        "200":
          description: Logged out

  /auth/me:
    get:
      operationId: getMe
      tags: [auth]
      summary: Get current user
      responses:
        "200":
          description: Current user
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/User"
        "401":
          description: Not authenticated

  # Beneficiaries
  /beneficiaries:
    get:
      operationId: listBeneficiaries
      tags: [beneficiaries]
      summary: List beneficiaries
      parameters:
        - name: branchId
          in: query
          schema:
            type: ["integer", "null"]
        - name: search
          in: query
          schema:
            type: ["string", "null"]
        - name: status
          in: query
          schema:
            type: ["string", "null"]
        - name: socialStatus
          in: query
          schema:
            type: ["string", "null"]
        - name: hasReceivedAid
          in: query
          schema:
            type: ["string", "null"]
        - name: page
          in: query
          schema:
            type: ["integer", "null"]
        - name: limit
          in: query
          schema:
            type: ["integer", "null"]
      responses:
        "200":
          description: List of beneficiaries
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/BeneficiaryListResponse"

    post:
      operationId: createBeneficiary
      tags: [beneficiaries]
      summary: Register new beneficiary
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/BeneficiaryInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Beneficiary"

  /beneficiaries/lookup:
    get:
      operationId: lookupBeneficiary
      tags: [beneficiaries]
      summary: Lookup beneficiary by national ID (public)
      parameters:
        - name: nationalId
          in: query
          required: true
          schema:
            type: string
      responses:
        "200":
          description: Beneficiary info
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/BeneficiaryPublic"
        "404":
          description: Not found

  /beneficiaries/{id}:
    get:
      operationId: getBeneficiary
      tags: [beneficiaries]
      summary: Get beneficiary by ID
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "200":
          description: Beneficiary
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Beneficiary"
        "404":
          description: Not found

    patch:
      operationId: updateBeneficiary
      tags: [beneficiaries]
      summary: Update beneficiary
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/BeneficiaryUpdate"
      responses:
        "200":
          description: Updated
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Beneficiary"

    delete:
      operationId: deleteBeneficiary
      tags: [beneficiaries]
      summary: Delete beneficiary
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "204":
          description: Deleted

  /beneficiaries/{id}/transfer:
    post:
      operationId: transferBeneficiary
      tags: [beneficiaries]
      summary: Transfer beneficiary to another branch
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/TransferInput"
      responses:
        "200":
          description: Transferred
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Beneficiary"

  # Branches
  /branches:
    get:
      operationId: listBranches
      tags: [branches]
      summary: List all branches
      responses:
        "200":
          description: List of branches
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Branch"

    post:
      operationId: createBranch
      tags: [branches]
      summary: Create branch
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/BranchInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Branch"

  /branches/{id}:
    patch:
      operationId: updateBranch
      tags: [branches]
      summary: Update branch
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/BranchUpdate"
      responses:
        "200":
          description: Updated
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Branch"

  # Users
  /users:
    get:
      operationId: listUsers
      tags: [users]
      summary: List users
      responses:
        "200":
          description: List of users
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/User"

    post:
      operationId: createUser
      tags: [users]
      summary: Create user
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/UserInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/User"

  /users/{id}:
    patch:
      operationId: updateUser
      tags: [users]
      summary: Update user
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/UserUpdate"
      responses:
        "200":
          description: Updated
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/User"

    delete:
      operationId: deleteUser
      tags: [users]
      summary: Delete user
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "204":
          description: Deleted

  # Assistances
  /assistances:
    get:
      operationId: listAssistances
      tags: [assistances]
      summary: List assistances
      parameters:
        - name: beneficiaryId
          in: query
          schema:
            type: ["integer", "null"]
      responses:
        "200":
          description: List of assistances
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Assistance"

    post:
      operationId: createAssistance
      tags: [assistances]
      summary: Record assistance
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/AssistanceInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Assistance"

  /assistances/{id}:
    delete:
      operationId: deleteAssistance
      tags: [assistances]
      summary: Delete assistance
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "204":
          description: Deleted

  # Assistance Types
  /assistance-types:
    get:
      operationId: listAssistanceTypes
      tags: [assistance-types]
      summary: List assistance types
      responses:
        "200":
          description: List of types
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/AssistanceType"

    post:
      operationId: createAssistanceType
      tags: [assistance-types]
      summary: Create assistance type
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/AssistanceTypeInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/AssistanceType"

  /assistance-types/{id}:
    delete:
      operationId: deleteAssistanceType
      tags: [assistance-types]
      summary: Delete assistance type
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "204":
          description: Deleted

  # Complaints
  /complaints:
    get:
      operationId: listComplaints
      tags: [complaints]
      summary: List complaints
      parameters:
        - name: branchId
          in: query
          schema:
            type: ["integer", "null"]
        - name: beneficiaryId
          in: query
          schema:
            type: ["integer", "null"]
        - name: status
          in: query
          schema:
            type: ["string", "null"]
      responses:
        "200":
          description: List of complaints
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Complaint"

    post:
      operationId: createComplaint
      tags: [complaints]
      summary: Submit complaint
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/ComplaintInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Complaint"

  /complaints/{id}:
    patch:
      operationId: updateComplaint
      tags: [complaints]
      summary: Update complaint status
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/ComplaintUpdate"
      responses:
        "200":
          description: Updated
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Complaint"

  # Notes
  /notes:
    get:
      operationId: listNotes
      tags: [notes]
      summary: List notes for a beneficiary
      parameters:
        - name: beneficiaryId
          in: query
          required: true
          schema:
            type: integer
      responses:
        "200":
          description: List of notes
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Note"

    post:
      operationId: createNote
      tags: [notes]
      summary: Add note
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/NoteInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Note"

  # Children
  /children:
    get:
      operationId: listChildren
      tags: [children]
      summary: List children for a beneficiary
      parameters:
        - name: beneficiaryId
          in: query
          required: true
          schema:
            type: integer
      responses:
        "200":
          description: List of children
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Child"

    post:
      operationId: createChild
      tags: [children]
      summary: Add child
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/ChildInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Child"

  /children/{id}:
    delete:
      operationId: deleteChild
      tags: [children]
      summary: Delete child
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "204":
          description: Deleted

  # Payment Accounts
  /payment-accounts:
    get:
      operationId: listPaymentAccounts
      tags: [paymentAccounts]
      summary: List payment accounts for a beneficiary
      parameters:
        - name: beneficiaryId
          in: query
          required: true
          schema:
            type: integer
      responses:
        "200":
          description: List of payment accounts
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/PaymentAccount"
    post:
      operationId: createPaymentAccount
      tags: [paymentAccounts]
      summary: Add payment account for a beneficiary (public, by national ID)
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/PaymentAccountInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/PaymentAccount"
        "404":
          description: Beneficiary not found

  /payment-accounts/{id}:
    delete:
      operationId: deletePaymentAccount
      tags: [paymentAccounts]
      summary: Delete payment account
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "204":
          description: Deleted

  # Patients
  /patients:
    get:
      operationId: listPatients
      tags: [patients]
      summary: List patients for a beneficiary
      parameters:
        - name: beneficiaryId
          in: query
          required: true
          schema:
            type: integer
      responses:
        "200":
          description: List of patients
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Patient"

    post:
      operationId: createPatient
      tags: [patients]
      summary: Add patient
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/PatientInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Patient"

  /patients/{id}:
    delete:
      operationId: deletePatient
      tags: [patients]
      summary: Delete patient
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "204":
          description: Deleted

  # Injured
  /injured:
    get:
      operationId: listInjured
      tags: [injured]
      summary: List injured for a beneficiary
      parameters:
        - name: beneficiaryId
          in: query
          required: true
          schema:
            type: integer
      responses:
        "200":
          description: List of injured
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Injured"

    post:
      operationId: createInjured
      tags: [injured]
      summary: Add injured
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/InjuredInput"
      responses:
        "201":
          description: Created
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Injured"

  /injured/{id}:
    delete:
      operationId: deleteInjured
      tags: [injured]
      summary: Delete injured
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        "204":
          description: Deleted

  # Reports / Stats
  /reports/dashboard:
    get:
      operationId: getDashboardStats
      tags: [reports]
      summary: Dashboard statistics
      responses:
        "200":
          description: Stats
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/DashboardStats"

  /reports/branch-stats:
    get:
      operationId: getBranchStats
      tags: [reports]
      summary: Per-branch beneficiary counts
      responses:
        "200":
          description: Branch stats
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/BranchStat"

  /reports/social-stats:
    get:
      operationId: getSocialStats
      tags: [reports]
      summary: Stats by social status
      responses:
        "200":
          description: Social stats
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/SocialStat"

  /reports/assistance-stats:
    get:
      operationId: getAssistanceStats
      tags: [reports]
      summary: Stats on assistances by type
      responses:
        "200":
          description: Assistance stats
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/AssistanceStat"

components:
  schemas:
    HealthStatus:
      type: object
      properties:
        status:
          type: string
      required: [status]

    LoginInput:
      type: object
      required: [username, password]
      properties:
        username:
          type: string
        password:
          type: string

    AuthResponse:
      type: object
      required: [user]
      properties:
        user:
          $ref: "#/components/schemas/User"

    User:
      type: object
      required: [id, username, role, createdAt]
      properties:
        id:
          type: integer
        username:
          type: string
        name:
          type: ["string", "null"]
        role:
          type: string
          enum: [admin, branch_manager, beneficiary]
        branchId:
          type: ["integer", "null"]
        branchName:
          type: ["string", "null"]
        createdAt:
          type: string

    UserInput:
      type: object
      required: [username, password, role]
      properties:
        username:
          type: string
        password:
          type: string
        name:
          type: string
        role:
          type: string
          enum: [admin, branch_manager, beneficiary]
        branchId:
          type: ["integer", "null"]

    UserUpdate:
      type: object
      properties:
        name:
          type: ["string", "null"]
        password:
          type: ["string", "null"]
        role:
          type: ["string", "null"]
        branchId:
          type: ["integer", "null"]

    Branch:
      type: object
      required: [id, name, createdAt]
      properties:
        id:
          type: integer
        name:
          type: string
        description:
          type: ["string", "null"]
        beneficiaryCount:
          type: integer
        createdAt:
          type: string

    BranchInput:
      type: object
      required: [name]
      properties:
        name:
          type: string
        description:
          type: ["string", "null"]

    BranchUpdate:
      type: object
      properties:
        name:
          type: ["string", "null"]
        description:
          type: ["string", "null"]

    Beneficiary:
      type: object
      required: [id, fileNumber, fullName, nationalId, phone, branchId, status, createdAt]
      properties:
        id:
          type: integer
        fileNumber:
          type: string
        fullName:
          type: string
        nationalId:
          type: string
        phone:
          type: string
        dateOfBirth:
          type: ["string", "null"]
        gender:
          type: ["string", "null"]
        socialStatus:
          type: ["string", "null"]
        familyMembersCount:
          type: ["integer", "null"]
        spouseName:
          type: ["string", "null"]
        spouseNationalId:
          type: ["string", "null"]
        spouseDateOfBirth:
          type: ["string", "null"]
        spousePhone:
          type: ["string", "null"]
        residencyStatus:
          type: ["string", "null"]
        originalArea:
          type: ["string", "null"]
        originalAddress:
          type: ["string", "null"]
        currentNeighborhood:
          type: ["string", "null"]
        housingType:
          type: ["string", "null"]
        propertyDamage:
          type: ["string", "null"]
        branchId:
          type: integer
        branchName:
          type: ["string", "null"]
        status:
          type: string
          enum: [pending, approved, rejected, active]
        assistanceCount:
          type: integer
        lastAssistanceDate:
          type: ["string", "null"]
        notes:
          type: ["string", "null"]
        createdAt:
          type: string

    BeneficiaryInput:
      type: object
      required: [fullName, nationalId, phone, branchId]
      properties:
        fullName:
          type: string
        nationalId:
          type: string
        phone:
          type: string
        dateOfBirth:
          type: ["string", "null"]
        gender:
          type: ["string", "null"]
        socialStatus:
          type: ["string", "null"]
        familyMembersCount:
          type: ["integer", "null"]
        spouseName:
          type: ["string", "null"]
        spouseNationalId:
          type: ["string", "null"]
        spouseDateOfBirth:
          type: ["string", "null"]
        spousePhone:
          type: ["string", "null"]
        residencyStatus:
          type: ["string", "null"]
        originalArea:
          type: ["string", "null"]
        originalAddress:
          type: ["string", "null"]
        currentNeighborhood:
          type: ["string", "null"]
        housingType:
          type: ["string", "null"]
        propertyDamage:
          type: ["string", "null"]
        branchId:
          type: integer
        notes:
          type: ["string", "null"]

    BeneficiaryUpdate:
      type: object
      properties:
        fullName:
          type: ["string", "null"]
        phone:
          type: ["string", "null"]
        dateOfBirth:
          type: ["string", "null"]
        gender:
          type: ["string", "null"]
        socialStatus:
          type: ["string", "null"]
        familyMembersCount:
          type: ["integer", "null"]
        spouseName:
          type: ["string", "null"]
        spouseNationalId:
          type: ["string", "null"]
        spouseDateOfBirth:
          type: ["string", "null"]
        spousePhone:
          type: ["string", "null"]
        residencyStatus:
          type: ["string", "null"]
        originalArea:
          type: ["string", "null"]
        originalAddress:
          type: ["string", "null"]
        currentNeighborhood:
          type: ["string", "null"]
        housingType:
          type: ["string", "null"]
        propertyDamage:
          type: ["string", "null"]
        status:
          type: ["string", "null"]
        notes:
          type: ["string", "null"]

    BeneficiaryPublic:
      type: object
      required: [fullName, fileNumber, branchName, status, assistanceCount]
      properties:
        fullName:
          type: string
        fileNumber:
          type: string
        branchName:
          type: string
        status:
          type: string
        assistanceCount:
          type: integer
        lastAssistanceDate:
          type: ["string", "null"]
        notes:
          type: ["string", "null"]

    BeneficiaryListResponse:
      type: object
      required: [data, total, page, limit]
      properties:
        data:
          type: array
          items:
            $ref: "#/components/schemas/Beneficiary"
        total:
          type: integer
        page:
          type: integer
        limit:
          type: integer

    TransferInput:
      type: object
      required: [branchId]
      properties:
        branchId:
          type: integer

    Assistance:
      type: object
      required: [id, beneficiaryId, typeId, typeName, date, createdAt]
      properties:
        id:
          type: integer
        beneficiaryId:
          type: integer
        beneficiaryName:
          type: ["string", "null"]
        typeId:
          type: integer
        typeName:
          type: string
        value:
          type: ["string", "null"]
        donorOrg:
          type: ["string", "null"]
        notes:
          type: ["string", "null"]
        date:
          type: string
        createdAt:
          type: string

    AssistanceInput:
      type: object
      required: [beneficiaryId, typeId, date]
      properties:
        beneficiaryId:
          type: integer
        typeId:
          type: integer
        value:
          type: ["string", "null"]
        donorOrg:
          type: ["string", "null"]
        notes:
          type: ["string", "null"]
        date:
          type: string

    AssistanceType:
      type: object
      required: [id, name, createdAt]
      properties:
        id:
          type: integer
        name:
          type: string
        createdAt:
          type: string

    AssistanceTypeInput:
      type: object
      required: [name]
      properties:
        name:
          type: string

    Complaint:
      type: object
      required: [id, beneficiaryId, title, body, status, createdAt]
      properties:
        id:
          type: integer
        beneficiaryId:
          type: integer
        beneficiaryName:
          type: ["string", "null"]
        branchId:
          type: ["integer", "null"]
        title:
          type: string
        body:
          type: string
        status:
          type: string
          enum: [new, in_progress, closed]
        createdAt:
          type: string

    ComplaintInput:
      type: object
      required: [beneficiaryId, title, body]
      properties:
        beneficiaryId:
          type: integer
        title:
          type: string
        body:
          type: string

    ComplaintUpdate:
      type: object
      required: [status]
      properties:
        status:
          type: string
          enum: [new, in_progress, closed]

    Note:
      type: object
      required: [id, beneficiaryId, content, createdAt]
      properties:
        id:
          type: integer
        beneficiaryId:
          type: integer
        content:
          type: string
        authorName:
          type: ["string", "null"]
        createdAt:
          type: string

    NoteInput:
      type: object
      required: [beneficiaryId, content]
      properties:
        beneficiaryId:
          type: integer
        content:
          type: string

    Child:
      type: object
      required: [id, beneficiaryId, name, createdAt]
      properties:
        id:
          type: integer
        beneficiaryId:
          type: integer
        name:
          type: string
        nationalId:
          type: ["string", "null"]
        dateOfBirth:
          type: ["string", "null"]
        guardianName:
          type: ["string", "null"]
        guardianNationalId:
          type: ["string", "null"]
        guardianPhone:
          type: ["string", "null"]
        createdAt:
          type: string

    ChildInput:
      type: object
      required: [beneficiaryId, name]
      properties:
        beneficiaryId:
          type: integer
        name:
          type: string
        nationalId:
          type: ["string", "null"]
        dateOfBirth:
          type: ["string", "null"]
        guardianName:
          type: ["string", "null"]
        guardianNationalId:
          type: ["string", "null"]
        guardianPhone:
          type: ["string", "null"]

    PaymentAccount:
      type: object
      required: [id, beneficiaryId, accountType, accountValue, createdAt]
      properties:
        id:
          type: integer
        beneficiaryId:
          type: integer
        accountType:
          type: string
          enum: [bank, paypal, jawwal_pay]
        bankIdentifierType:
          type: ["string", "null"]
          enum: [mobile, iban, null]
        accountValue:
          type: string
        createdAt:
          type: string

    PaymentAccountInput:
      type: object
      required: [nationalId, accountType, accountValue]
      properties:
        nationalId:
          type: string
        accountType:
          type: string
          enum: [bank, paypal, jawwal_pay]
        bankIdentifierType:
          type: ["string", "null"]
          enum: [mobile, iban, null]
        accountValue:
          type: string

    Patient:
      type: object
      required: [id, beneficiaryId, name, createdAt]
      properties:
        id:
          type: integer
        beneficiaryId:
          type: integer
        name:
          type: string
        nationalId:
          type: ["string", "null"]
        phone:
          type: ["string", "null"]
        condition:
          type: ["string", "null"]
        needs:
          type: ["string", "null"]
        createdAt:
          type: string

    PatientInput:
      type: object
      required: [beneficiaryId, name]
      properties:
        beneficiaryId:
          type: integer
        name:
          type: string
        nationalId:
          type: ["string", "null"]
        phone:
          type: ["string", "null"]
        condition:
          type: ["string", "null"]
        needs:
          type: ["string", "null"]

    Injured:
      type: object
      required: [id, beneficiaryId, name, createdAt]
      properties:
        id:
          type: integer
        beneficiaryId:
          type: integer
        name:
          type: string
        nationalId:
          type: ["string", "null"]
        phone:
          type: ["string", "null"]
        injuryDate:
          type: ["string", "null"]
        injuryType:
          type: ["string", "null"]
        createdAt:
          type: string

    InjuredInput:
      type: object
      required: [beneficiaryId, name]
      properties:
        beneficiaryId:
          type: integer
        name:
          type: string
        nationalId:
          type: ["string", "null"]
        phone:
          type: ["string", "null"]
        injuryDate:
          type: ["string", "null"]
        injuryType:
          type: ["string", "null"]

    DashboardStats:
      type: object
      required: [totalBeneficiaries, totalBranches, totalAssistances, totalComplaints, pendingFiles, activeFiles, newComplaintsCount, recentAssistances]
      properties:
        totalBeneficiaries:
          type: integer
        totalBranches:
          type: integer
        totalAssistances:
          type: integer
        totalComplaints:
          type: integer
        pendingFiles:
          type: integer
        activeFiles:
          type: integer
        newComplaintsCount:
          type: integer
        recentAssistances:
          type: integer

    BranchStat:
      type: object
      required: [branchId, branchName, count]
      properties:
        branchId:
          type: integer
        branchName:
          type: string
        count:
          type: integer
        pendingCount:
          type: integer
        activeCount:
          type: integer

    SocialStat:
      type: object
      required: [socialStatus, count]
      properties:
        socialStatus:
          type: string
        count:
          type: integer

    AssistanceStat:
      type: object
      required: [typeName, count]
      properties:
        typeName:
          type: string
        count:
          type: integer

```

---

# القسم الثالث: الباك إند (Backend — Express + TypeScript)

### نقطة الدخول والإعداد (Entry & App Setup)

#### `artifacts/api-server/src/index.ts`

```typescript
import app from "./app";
import { logger } from "./lib/logger";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

```

#### `artifacts/api-server/src/app.ts`

```typescript
import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api", router);

export default app;

```

#### `artifacts/api-server/src/lib/logger.ts`

```typescript
import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: [
    "req.headers.authorization",
    "req.headers.cookie",
    "res.headers['set-cookie']",
  ],
  ...(isProduction
    ? {}
    : {
        transport: {
          target: "pino-pretty",
          options: { colorize: true },
        },
      }),
});

```

#### `artifacts/api-server/src/lib/auth.ts`

```typescript
import crypto from "crypto";
import { db, sessionsTable, usersTable } from "@workspace/db";
import { eq, gt } from "drizzle-orm";
import type { Request, Response, NextFunction } from "express";

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "charity_salt_2024").digest("hex");
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export async function createSession(userId: number): Promise<string> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await db.insert(sessionsTable).values({ userId, token, expiresAt });
  return token;
}

export async function getSessionUser(token: string) {
  const now = new Date();
  const rows = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      role: usersTable.role,
      branchId: usersTable.branchId,
    })
    .from(sessionsTable)
    .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
    .where(eq(sessionsTable.token, token))
    .limit(1);

  if (rows.length === 0) return null;

  const session = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.token, token))
    .limit(1);

  if (session.length === 0 || session[0].expiresAt < now) return null;

  return rows[0];
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = req.cookies?.["session_token"];
  if (!token) {
    res.status(401).json({ error: "غير مصرح" });
    return;
  }
  const user = await getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: "غير مصرح" });
    return;
  }
  (req as any).user = user;
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  await requireAuth(req, res, async () => {
    const user = (req as any).user;
    if (user?.role !== "admin") {
      res.status(403).json({ error: "صلاحيات غير كافية" });
      return;
    }
    next();
  });
}

```

### المسارات (Routes)

#### `artifacts/api-server/src/routes/index.ts`

```typescript
import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import branchesRouter from "./branches";
import usersRouter from "./users";
import beneficiariesRouter from "./beneficiaries";
import assistancesRouter from "./assistances";
import complaintsRouter from "./complaints";
import notesRouter from "./notes";
import familyMembersRouter from "./family_members";
import paymentAccountsRouter from "./payment_accounts";
import reportsRouter from "./reports";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(branchesRouter);
router.use(usersRouter);
router.use(beneficiariesRouter);
router.use(assistancesRouter);
router.use(complaintsRouter);
router.use(notesRouter);
router.use(familyMembersRouter);
router.use(paymentAccountsRouter);
router.use(reportsRouter);

export default router;

```

#### `artifacts/api-server/src/routes/health.ts`

```typescript
import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

export default router;

```

#### `artifacts/api-server/src/routes/auth.ts`

```typescript
import { Router } from "express";
import { db, usersTable, sessionsTable, branchesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, createSession, getSessionUser } from "../lib/auth";
import { LoginBody } from "@workspace/api-zod";

const router = Router();

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, password } = parsed.data;
  const hash = hashPassword(password);

  const users = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username))
    .limit(1);

  if (users.length === 0 || users[0].passwordHash !== hash) {
    res.status(401).json({ error: "اسم المستخدم أو كلمة المرور غير صحيحة" });
    return;
  }

  const user = users[0];
  const token = await createSession(user.id);

  res.cookie("session_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  let branchName: string | null = null;
  if (user.branchId) {
    const branches = await db.select().from(branchesTable).where(eq(branchesTable.id, user.branchId)).limit(1);
    branchName = branches[0]?.name ?? null;
  }

  res.json({
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      branchId: user.branchId,
      branchName,
      createdAt: user.createdAt.toISOString(),
    },
  });
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  const token = req.cookies?.["session_token"];
  if (token) {
    await db.delete(sessionsTable).where(eq(sessionsTable.token, token));
  }
  res.clearCookie("session_token", { path: "/" });
  res.json({ ok: true });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const token = req.cookies?.["session_token"];
  if (!token) {
    res.status(401).json({ error: "غير مصرح" });
    return;
  }

  const user = await getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: "غير مصرح" });
    return;
  }

  let branchName: string | null = null;
  if (user.branchId) {
    const branches = await db.select().from(branchesTable).where(eq(branchesTable.id, user.branchId)).limit(1);
    branchName = branches[0]?.name ?? null;
  }

  res.json({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    branchId: user.branchId,
    branchName,
    createdAt: new Date().toISOString(),
  });
});

export default router;

```

#### `artifacts/api-server/src/routes/users.ts`

```typescript
import { Router } from "express";
import { db, usersTable, branchesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";
import { hashPassword } from "../lib/auth";
import { CreateUserBody, UpdateUserParams, UpdateUserBody, DeleteUserParams } from "@workspace/api-zod";

const router = Router();

async function formatUser(user: typeof usersTable.$inferSelect) {
  let branchName: string | null = null;
  if (user.branchId) {
    const branches = await db.select().from(branchesTable).where(eq(branchesTable.id, user.branchId)).limit(1);
    branchName = branches[0]?.name ?? null;
  }
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    branchId: user.branchId,
    branchName,
    createdAt: user.createdAt.toISOString(),
  };
}

router.get("/users", requireAdmin, async (req, res): Promise<void> => {
  const users = await db.select().from(usersTable).orderBy(usersTable.id);
  const result = await Promise.all(users.map(formatUser));
  res.json(result);
});

router.post("/users", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { password, ...rest } = parsed.data;
  const passwordHash = hashPassword(password);

  const [user] = await db
    .insert(usersTable)
    .values({ ...rest, passwordHash })
    .returning();

  res.status(201).json(await formatUser(user));
});

router.patch("/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.name != null) updateData.name = parsed.data.name;
  if (parsed.data.password != null) updateData.passwordHash = hashPassword(parsed.data.password);
  if (parsed.data.role != null) updateData.role = parsed.data.role;
  if ("branchId" in parsed.data) updateData.branchId = parsed.data.branchId;

  const [user] = await db
    .update(usersTable)
    .set(updateData)
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "المستخدم غير موجود" });
    return;
  }

  res.json(await formatUser(user));
});

router.delete("/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db
    .delete(usersTable)
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "المستخدم غير موجود" });
    return;
  }

  res.sendStatus(204);
});

export default router;

```

#### `artifacts/api-server/src/routes/branches.ts`

```typescript
import { Router } from "express";
import { db, branchesTable, beneficiariesTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import { CreateBranchBody, UpdateBranchParams, UpdateBranchBody } from "@workspace/api-zod";

const router = Router();

router.get("/branches", async (req, res): Promise<void> => {
  const branches = await db.select().from(branchesTable).orderBy(branchesTable.id);

  const counts = await db
    .select({ branchId: beneficiariesTable.branchId, cnt: count() })
    .from(beneficiariesTable)
    .groupBy(beneficiariesTable.branchId);

  const countMap = new Map(counts.map((c) => [c.branchId, Number(c.cnt)]));

  res.json(
    branches.map((b) => ({
      id: b.id,
      name: b.name,
      description: b.description,
      beneficiaryCount: countMap.get(b.id) ?? 0,
      createdAt: b.createdAt.toISOString(),
    }))
  );
});

router.post("/branches", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateBranchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [branch] = await db.insert(branchesTable).values(parsed.data).returning();

  res.status(201).json({
    id: branch.id,
    name: branch.name,
    description: branch.description,
    beneficiaryCount: 0,
    createdAt: branch.createdAt.toISOString(),
  });
});

router.patch("/branches/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateBranchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBranchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.name != null) updateData.name = parsed.data.name;
  if (parsed.data.description != null) updateData.description = parsed.data.description;

  const [branch] = await db
    .update(branchesTable)
    .set(updateData)
    .where(eq(branchesTable.id, params.data.id))
    .returning();

  if (!branch) {
    res.status(404).json({ error: "الشعبة غير موجودة" });
    return;
  }

  const counts = await db
    .select({ cnt: count() })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.branchId, branch.id));

  res.json({
    id: branch.id,
    name: branch.name,
    description: branch.description,
    beneficiaryCount: Number(counts[0]?.cnt ?? 0),
    createdAt: branch.createdAt.toISOString(),
  });
});

export default router;

```

#### `artifacts/api-server/src/routes/beneficiaries.ts`

```typescript
import { Router } from "express";
import { db, beneficiariesTable, branchesTable, assistancesTable } from "@workspace/db";
import { eq, ilike, or, count, desc, and, sql, inArray } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  ListBeneficiariesQueryParams,
  CreateBeneficiaryBody,
  LookupBeneficiaryQueryParams,
  GetBeneficiaryParams,
  UpdateBeneficiaryParams,
  UpdateBeneficiaryBody,
  DeleteBeneficiaryParams,
  TransferBeneficiaryParams,
  TransferBeneficiaryBody,
} from "@workspace/api-zod";

const router = Router();

function generateFileNumber(): string {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
  return `BEN-${ts}-${rand}`;
}

async function formatBeneficiary(b: typeof beneficiariesTable.$inferSelect) {
  const branches = await db.select().from(branchesTable).where(eq(branchesTable.id, b.branchId)).limit(1);
  const assistanceCounts = await db
    .select({ cnt: count() })
    .from(assistancesTable)
    .where(eq(assistancesTable.beneficiaryId, b.id));
  const lastAid = await db
    .select({ date: assistancesTable.date })
    .from(assistancesTable)
    .where(eq(assistancesTable.beneficiaryId, b.id))
    .orderBy(desc(assistancesTable.date))
    .limit(1);

  return {
    id: b.id,
    fileNumber: b.fileNumber,
    fullName: b.fullName,
    nationalId: b.nationalId,
    phone: b.phone,
    dateOfBirth: b.dateOfBirth,
    gender: b.gender,
    socialStatus: b.socialStatus,
    familyMembersCount: b.familyMembersCount,
    spouseName: b.spouseName,
    spouseNationalId: b.spouseNationalId,
    spouseDateOfBirth: b.spouseDateOfBirth,
    spousePhone: b.spousePhone,
    residencyStatus: b.residencyStatus,
    originalArea: b.originalArea,
    originalAddress: b.originalAddress,
    currentNeighborhood: b.currentNeighborhood,
    housingType: b.housingType,
    propertyDamage: b.propertyDamage,
    branchId: b.branchId,
    branchName: branches[0]?.name ?? null,
    status: b.status,
    assistanceCount: Number(assistanceCounts[0]?.cnt ?? 0),
    lastAssistanceDate: lastAid[0]?.date ?? null,
    notes: b.notes,
    createdAt: b.createdAt.toISOString(),
  };
}

// Public lookup
router.get("/beneficiaries/lookup", async (req, res): Promise<void> => {
  const parsed = LookupBeneficiaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.nationalId, parsed.data.nationalId))
    .limit(1);

  if (rows.length === 0) {
    res.status(404).json({ error: "لم يتم العثور على ملف" });
    return;
  }

  const b = rows[0];
  const branches = await db.select().from(branchesTable).where(eq(branchesTable.id, b.branchId)).limit(1);
  const assistanceCounts = await db
    .select({ cnt: count() })
    .from(assistancesTable)
    .where(eq(assistancesTable.beneficiaryId, b.id));
  const lastAid = await db
    .select({ date: assistancesTable.date })
    .from(assistancesTable)
    .where(eq(assistancesTable.beneficiaryId, b.id))
    .orderBy(desc(assistancesTable.date))
    .limit(1);

  const statusMap: Record<string, string> = {
    pending: "قيد المراجعة",
    approved: "مقبول",
    rejected: "مرفوض",
    active: "نشط",
  };

  res.json({
    fullName: b.fullName,
    fileNumber: b.fileNumber,
    branchName: branches[0]?.name ?? "غير محدد",
    status: statusMap[b.status] ?? b.status,
    assistanceCount: Number(assistanceCounts[0]?.cnt ?? 0),
    lastAssistanceDate: lastAid[0]?.date ?? null,
    notes: b.notes,
  });
});

// List
router.get("/beneficiaries", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListBeneficiariesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { branchId, search, status, socialStatus, hasReceivedAid, page = 1, limit = 20 } = parsed.data;
  const user = (req as any).user;

  // Branch managers can only see their branch
  const effectiveBranchId = user.role === "branch_manager" ? user.branchId : branchId;

  const conditions = [];
  if (effectiveBranchId) conditions.push(eq(beneficiariesTable.branchId, effectiveBranchId));
  if (status) conditions.push(eq(beneficiariesTable.status, status));
  if (socialStatus) conditions.push(eq(beneficiariesTable.socialStatus, socialStatus));
  if (search) {
    conditions.push(
      or(
        ilike(beneficiariesTable.fullName, `%${search}%`),
        ilike(beneficiariesTable.nationalId, `%${search}%`),
        ilike(beneficiariesTable.phone, `%${search}%`),
        ilike(beneficiariesTable.fileNumber, `%${search}%`)
      )!
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const totalRows = await db
    .select({ cnt: count() })
    .from(beneficiariesTable)
    .where(whereClause);
  const total = Number(totalRows[0]?.cnt ?? 0);

  const pageNum = Number(page) || 1;
  const limitNum = Number(limit) || 20;
  const offset = (pageNum - 1) * limitNum;

  let query = db
    .select()
    .from(beneficiariesTable)
    .where(whereClause)
    .orderBy(desc(beneficiariesTable.createdAt))
    .limit(limitNum)
    .offset(offset);

  const rows = await query;

  // Get branch names and assistance counts in bulk
  const branchIds = [...new Set(rows.map((r) => r.branchId))];
  const validBranchIds = branchIds.filter((id): id is number => id != null);
  const branches = validBranchIds.length > 0
    ? await db.select().from(branchesTable).where(inArray(branchesTable.id, validBranchIds))
    : [];
  const branchMap = new Map(branches.map((b) => [b.id, b.name]));

  const beneficiaryIds = rows.map((r) => r.id);
  const assistanceCounts = beneficiaryIds.length > 0
    ? await db
        .select({ beneficiaryId: assistancesTable.beneficiaryId, cnt: count() })
        .from(assistancesTable)
        .where(inArray(assistancesTable.beneficiaryId, beneficiaryIds))
        .groupBy(assistancesTable.beneficiaryId)
    : [];
  const countMap = new Map(assistanceCounts.map((c) => [c.beneficiaryId, Number(c.cnt)]));

  const lastAids = beneficiaryIds.length > 0
    ? await db
        .selectDistinctOn([assistancesTable.beneficiaryId], {
          beneficiaryId: assistancesTable.beneficiaryId,
          date: assistancesTable.date,
        })
        .from(assistancesTable)
        .where(inArray(assistancesTable.beneficiaryId, beneficiaryIds))
        .orderBy(assistancesTable.beneficiaryId, desc(assistancesTable.date))
    : [];
  const lastAidMap = new Map(lastAids.map((a) => [a.beneficiaryId, a.date]));

  const data = rows.map((b) => ({
    id: b.id,
    fileNumber: b.fileNumber,
    fullName: b.fullName,
    nationalId: b.nationalId,
    phone: b.phone,
    dateOfBirth: b.dateOfBirth,
    gender: b.gender,
    socialStatus: b.socialStatus,
    familyMembersCount: b.familyMembersCount,
    spouseName: b.spouseName,
    spouseNationalId: b.spouseNationalId,
    spouseDateOfBirth: b.spouseDateOfBirth,
    spousePhone: b.spousePhone,
    residencyStatus: b.residencyStatus,
    originalArea: b.originalArea,
    originalAddress: b.originalAddress,
    currentNeighborhood: b.currentNeighborhood,
    housingType: b.housingType,
    propertyDamage: b.propertyDamage,
    branchId: b.branchId,
    branchName: branchMap.get(b.branchId) ?? null,
    status: b.status,
    assistanceCount: countMap.get(b.id) ?? 0,
    lastAssistanceDate: lastAidMap.get(b.id) ?? null,
    notes: b.notes,
    createdAt: b.createdAt.toISOString(),
  }));

  res.json({ data, total, page: pageNum, limit: limitNum });
});

// Create (public)
router.post("/beneficiaries", async (req, res): Promise<void> => {
  const parsed = CreateBeneficiaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Check for duplicate national ID
  const existing = await db
    .select({ id: beneficiariesTable.id })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.nationalId, parsed.data.nationalId))
    .limit(1);

  if (existing.length > 0) {
    res.status(400).json({ error: "رقم الهوية مسجل مسبقاً في النظام" });
    return;
  }

  const fileNumber = generateFileNumber();

  const [beneficiary] = await db
    .insert(beneficiariesTable)
    .values({ ...parsed.data, fileNumber })
    .returning();

  res.status(201).json(await formatBeneficiary(beneficiary));
});

// Returns true when the user may act on a beneficiary in `branchId`.
// Admins can act on any branch; branch managers only on their own branch.
function canAccessBranch(user: { role: string; branchId: number | null }, branchId: number | null): boolean {
  if (user.role === "admin") return true;
  return user.branchId != null && user.branchId === branchId;
}

// Get by ID
router.get("/beneficiaries/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetBeneficiaryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, params.data.id))
    .limit(1);

  if (rows.length === 0) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  const user = (req as any).user;
  if (!canAccessBranch(user, rows[0].branchId)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  res.json(await formatBeneficiary(rows[0]));
});

// Update
router.patch("/beneficiaries/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateBeneficiaryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBeneficiaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existingRows = await db
    .select({ branchId: beneficiariesTable.branchId })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, params.data.id))
    .limit(1);

  if (existingRows.length === 0) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  if (!canAccessBranch((req as any).user, existingRows[0].branchId)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  const updateData: Record<string, unknown> = {};
  const fields = [
    "fullName", "phone", "dateOfBirth", "gender", "socialStatus",
    "familyMembersCount", "spouseName", "spouseNationalId", "spouseDateOfBirth", "spousePhone",
    "residencyStatus", "originalArea", "originalAddress", "currentNeighborhood",
    "housingType", "propertyDamage", "status", "notes"
  ] as const;

  for (const field of fields) {
    if (parsed.data[field] != null) {
      updateData[field === "fullName" ? "fullName" : field] = (parsed.data as any)[field];
    }
  }

  const [beneficiary] = await db
    .update(beneficiariesTable)
    .set(updateData)
    .where(eq(beneficiariesTable.id, params.data.id))
    .returning();

  if (!beneficiary) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  res.json(await formatBeneficiary(beneficiary));
});

// Delete
router.delete("/beneficiaries/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteBeneficiaryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const existingRows = await db
    .select({ branchId: beneficiariesTable.branchId })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, params.data.id))
    .limit(1);

  if (existingRows.length === 0) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  if (!canAccessBranch((req as any).user, existingRows[0].branchId)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  const [b] = await db
    .delete(beneficiariesTable)
    .where(eq(beneficiariesTable.id, params.data.id))
    .returning();

  if (!b) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  res.sendStatus(204);
});

// Transfer
router.post("/beneficiaries/:id/transfer", requireAuth, async (req, res): Promise<void> => {
  const params = TransferBeneficiaryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = TransferBeneficiaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existingRows = await db
    .select({ branchId: beneficiariesTable.branchId })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.id, params.data.id))
    .limit(1);

  if (existingRows.length === 0) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  if (!canAccessBranch((req as any).user, existingRows[0].branchId)) {
    res.status(403).json({ error: "صلاحيات غير كافية" });
    return;
  }

  const [beneficiary] = await db
    .update(beneficiariesTable)
    .set({ branchId: parsed.data.branchId })
    .where(eq(beneficiariesTable.id, params.data.id))
    .returning();

  if (!beneficiary) {
    res.status(404).json({ error: "الملف غير موجود" });
    return;
  }

  res.json(await formatBeneficiary(beneficiary));
});

export default router;

```

#### `artifacts/api-server/src/routes/family_members.ts`

```typescript
import { Router } from "express";
import { db, childrenTable, patientsTable, injuredTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  ListChildrenQueryParams,
  CreateChildBody,
  DeleteChildParams,
  ListPatientsQueryParams,
  CreatePatientBody,
  DeletePatientParams,
  ListInjuredQueryParams,
  CreateInjuredBody,
  DeleteInjuredParams,
} from "@workspace/api-zod";

const router = Router();

// Children
router.get("/children", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListChildrenQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(childrenTable)
    .where(eq(childrenTable.beneficiaryId, parsed.data.beneficiaryId));

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      name: r.name,
      nationalId: r.nationalId,
      dateOfBirth: r.dateOfBirth,
      guardianName: r.guardianName,
      guardianNationalId: r.guardianNationalId,
      guardianPhone: r.guardianPhone,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/children", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateChildBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [child] = await db.insert(childrenTable).values(parsed.data).returning();
  res.status(201).json({
    id: child.id,
    beneficiaryId: child.beneficiaryId,
    name: child.name,
    nationalId: child.nationalId,
    dateOfBirth: child.dateOfBirth,
    guardianName: child.guardianName,
    guardianNationalId: child.guardianNationalId,
    guardianPhone: child.guardianPhone,
    createdAt: child.createdAt.toISOString(),
  });
});

router.delete("/children/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteChildParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(childrenTable).where(eq(childrenTable.id, params.data.id));
  res.sendStatus(204);
});

// Patients
router.get("/patients", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListPatientsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.beneficiaryId, parsed.data.beneficiaryId));

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      name: r.name,
      nationalId: r.nationalId,
      phone: r.phone,
      condition: r.condition,
      needs: r.needs,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/patients", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [patient] = await db.insert(patientsTable).values(parsed.data).returning();
  res.status(201).json({
    id: patient.id,
    beneficiaryId: patient.beneficiaryId,
    name: patient.name,
    nationalId: patient.nationalId,
    phone: patient.phone,
    condition: patient.condition,
    needs: patient.needs,
    createdAt: patient.createdAt.toISOString(),
  });
});

router.delete("/patients/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeletePatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(patientsTable).where(eq(patientsTable.id, params.data.id));
  res.sendStatus(204);
});

// Injured
router.get("/injured", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListInjuredQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(injuredTable)
    .where(eq(injuredTable.beneficiaryId, parsed.data.beneficiaryId));

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      name: r.name,
      nationalId: r.nationalId,
      phone: r.phone,
      injuryDate: r.injuryDate,
      injuryType: r.injuryType,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/injured", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateInjuredBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [injured] = await db.insert(injuredTable).values(parsed.data).returning();
  res.status(201).json({
    id: injured.id,
    beneficiaryId: injured.beneficiaryId,
    name: injured.name,
    nationalId: injured.nationalId,
    phone: injured.phone,
    injuryDate: injured.injuryDate,
    injuryType: injured.injuryType,
    createdAt: injured.createdAt.toISOString(),
  });
});

router.delete("/injured/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteInjuredParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(injuredTable).where(eq(injuredTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;

```

#### `artifacts/api-server/src/routes/assistances.ts`

```typescript
import { Router } from "express";
import { db, assistancesTable, assistanceTypesTable, beneficiariesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  ListAssistancesQueryParams,
  CreateAssistanceBody,
  DeleteAssistanceParams,
  CreateAssistanceTypeBody,
  DeleteAssistanceTypeParams,
} from "@workspace/api-zod";

const router = Router();

// Assistance Types
router.get("/assistance-types", async (req, res): Promise<void> => {
  const types = await db.select().from(assistanceTypesTable).orderBy(assistanceTypesTable.name);
  res.json(types.map((t) => ({ id: t.id, name: t.name, createdAt: t.createdAt.toISOString() })));
});

router.post("/assistance-types", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateAssistanceTypeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [type] = await db.insert(assistanceTypesTable).values(parsed.data).returning();
  res.status(201).json({ id: type.id, name: type.name, createdAt: type.createdAt.toISOString() });
});

router.delete("/assistance-types/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteAssistanceTypeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(assistanceTypesTable).where(eq(assistanceTypesTable.id, params.data.id));
  res.sendStatus(204);
});

// Assistances
router.get("/assistances", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListAssistancesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select({
      id: assistancesTable.id,
      beneficiaryId: assistancesTable.beneficiaryId,
      typeId: assistancesTable.typeId,
      value: assistancesTable.value,
      donorOrg: assistancesTable.donorOrg,
      notes: assistancesTable.notes,
      date: assistancesTable.date,
      createdAt: assistancesTable.createdAt,
      typeName: assistanceTypesTable.name,
      beneficiaryName: beneficiariesTable.fullName,
    })
    .from(assistancesTable)
    .innerJoin(assistanceTypesTable, eq(assistancesTable.typeId, assistanceTypesTable.id))
    .innerJoin(beneficiariesTable, eq(assistancesTable.beneficiaryId, beneficiariesTable.id))
    .where(parsed.data.beneficiaryId ? eq(assistancesTable.beneficiaryId, parsed.data.beneficiaryId) : undefined);

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      beneficiaryName: r.beneficiaryName,
      typeId: r.typeId,
      typeName: r.typeName,
      value: r.value,
      donorOrg: r.donorOrg,
      notes: r.notes,
      date: r.date,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/assistances", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateAssistanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [assistance] = await db.insert(assistancesTable).values(parsed.data).returning();

  const types = await db.select().from(assistanceTypesTable).where(eq(assistanceTypesTable.id, assistance.typeId)).limit(1);
  const bens = await db.select().from(beneficiariesTable).where(eq(beneficiariesTable.id, assistance.beneficiaryId)).limit(1);

  res.status(201).json({
    id: assistance.id,
    beneficiaryId: assistance.beneficiaryId,
    beneficiaryName: bens[0]?.fullName ?? null,
    typeId: assistance.typeId,
    typeName: types[0]?.name ?? "",
    value: assistance.value,
    donorOrg: assistance.donorOrg,
    notes: assistance.notes,
    date: assistance.date,
    createdAt: assistance.createdAt.toISOString(),
  });
});

router.delete("/assistances/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteAssistanceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(assistancesTable).where(eq(assistancesTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;

```

#### `artifacts/api-server/src/routes/notes.ts`

```typescript
import { Router } from "express";
import { db, notesTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { ListNotesQueryParams, CreateNoteBody } from "@workspace/api-zod";

const router = Router();

router.get("/notes", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListNotesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select({
      id: notesTable.id,
      beneficiaryId: notesTable.beneficiaryId,
      content: notesTable.content,
      authorId: notesTable.authorId,
      createdAt: notesTable.createdAt,
      authorName: usersTable.name,
    })
    .from(notesTable)
    .leftJoin(usersTable, eq(notesTable.authorId, usersTable.id))
    .where(eq(notesTable.beneficiaryId, parsed.data.beneficiaryId))
    .orderBy(notesTable.createdAt);

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      content: r.content,
      authorName: r.authorName ?? null,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/notes", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as any).user;
  const [note] = await db
    .insert(notesTable)
    .values({ ...parsed.data, authorId: user.id })
    .returning();

  const authors = await db.select().from(usersTable).where(eq(usersTable.id, note.authorId!)).limit(1);

  res.status(201).json({
    id: note.id,
    beneficiaryId: note.beneficiaryId,
    content: note.content,
    authorName: authors[0]?.name ?? null,
    createdAt: note.createdAt.toISOString(),
  });
});

export default router;

```

#### `artifacts/api-server/src/routes/complaints.ts`

```typescript
import { Router } from "express";
import { db, complaintsTable, beneficiariesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  ListComplaintsQueryParams,
  CreateComplaintBody,
  UpdateComplaintParams,
  UpdateComplaintBody,
} from "@workspace/api-zod";

const router = Router();

router.get("/complaints", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListComplaintsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const conditions = [];
  if (parsed.data.status) conditions.push(eq(complaintsTable.status, parsed.data.status));
  if (parsed.data.beneficiaryId) conditions.push(eq(complaintsTable.beneficiaryId, parsed.data.beneficiaryId));

  const rows = await db
    .select({
      id: complaintsTable.id,
      beneficiaryId: complaintsTable.beneficiaryId,
      title: complaintsTable.title,
      body: complaintsTable.body,
      status: complaintsTable.status,
      createdAt: complaintsTable.createdAt,
      beneficiaryName: beneficiariesTable.fullName,
      branchId: beneficiariesTable.branchId,
    })
    .from(complaintsTable)
    .innerJoin(beneficiariesTable, eq(complaintsTable.beneficiaryId, beneficiariesTable.id))
    .where(
      conditions.length > 0
        ? conditions.length === 1
          ? conditions[0]
          : and(...conditions)
        : undefined
    );

  // Filter by branchId if provided (post-join filter)
  const filteredRows = parsed.data.branchId
    ? rows.filter((r) => r.branchId === parsed.data.branchId)
    : rows;

  res.json(
    filteredRows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      beneficiaryName: r.beneficiaryName,
      branchId: r.branchId,
      title: r.title,
      body: r.body,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/complaints", async (req, res): Promise<void> => {
  const parsed = CreateComplaintBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [complaint] = await db.insert(complaintsTable).values(parsed.data).returning();
  const bens = await db.select().from(beneficiariesTable).where(eq(beneficiariesTable.id, complaint.beneficiaryId)).limit(1);

  res.status(201).json({
    id: complaint.id,
    beneficiaryId: complaint.beneficiaryId,
    beneficiaryName: bens[0]?.fullName ?? null,
    branchId: bens[0]?.branchId ?? null,
    title: complaint.title,
    body: complaint.body,
    status: complaint.status,
    createdAt: complaint.createdAt.toISOString(),
  });
});

router.patch("/complaints/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateComplaintParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateComplaintBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [complaint] = await db
    .update(complaintsTable)
    .set({ status: parsed.data.status })
    .where(eq(complaintsTable.id, params.data.id))
    .returning();

  if (!complaint) {
    res.status(404).json({ error: "الشكوى غير موجودة" });
    return;
  }

  const bens = await db.select().from(beneficiariesTable).where(eq(beneficiariesTable.id, complaint.beneficiaryId)).limit(1);

  res.json({
    id: complaint.id,
    beneficiaryId: complaint.beneficiaryId,
    beneficiaryName: bens[0]?.fullName ?? null,
    branchId: bens[0]?.branchId ?? null,
    title: complaint.title,
    body: complaint.body,
    status: complaint.status,
    createdAt: complaint.createdAt.toISOString(),
  });
});

export default router;

```

#### `artifacts/api-server/src/routes/payment_accounts.ts`

```typescript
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

```

#### `artifacts/api-server/src/routes/reports.ts`

```typescript
import { Router } from "express";
import { db, beneficiariesTable, branchesTable, assistancesTable, complaintsTable, assistanceTypesTable } from "@workspace/db";
import { count, sql, eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/reports/dashboard", requireAuth, async (req, res): Promise<void> => {
  const [totalBeneficiariesRow] = await db.select({ cnt: count() }).from(beneficiariesTable);
  const [totalBranchesRow] = await db.select({ cnt: count() }).from(branchesTable);
  const [totalAssistancesRow] = await db.select({ cnt: count() }).from(assistancesTable);
  const [totalComplaintsRow] = await db.select({ cnt: count() }).from(complaintsTable);
  const [pendingRow] = await db.select({ cnt: count() }).from(beneficiariesTable).where(eq(beneficiariesTable.status, "pending"));
  const [activeRow] = await db.select({ cnt: count() }).from(beneficiariesTable).where(eq(beneficiariesTable.status, "active"));
  const [newComplaintsRow] = await db.select({ cnt: count() }).from(complaintsTable).where(eq(complaintsTable.status, "new"));

  // Recent assistances in last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split("T")[0];
  const [recentAssistancesRow] = await db
    .select({ cnt: count() })
    .from(assistancesTable)
    .where(sql`${assistancesTable.date} >= ${thirtyDaysAgoStr}`);

  res.json({
    totalBeneficiaries: Number(totalBeneficiariesRow?.cnt ?? 0),
    totalBranches: Number(totalBranchesRow?.cnt ?? 0),
    totalAssistances: Number(totalAssistancesRow?.cnt ?? 0),
    totalComplaints: Number(totalComplaintsRow?.cnt ?? 0),
    pendingFiles: Number(pendingRow?.cnt ?? 0),
    activeFiles: Number(activeRow?.cnt ?? 0),
    newComplaintsCount: Number(newComplaintsRow?.cnt ?? 0),
    recentAssistances: Number(recentAssistancesRow?.cnt ?? 0),
  });
});

router.get("/reports/branch-stats", requireAuth, async (req, res): Promise<void> => {
  const branches = await db.select().from(branchesTable).orderBy(branchesTable.id);

  const beneficiaryCounts = await db
    .select({ branchId: beneficiariesTable.branchId, cnt: count() })
    .from(beneficiariesTable)
    .groupBy(beneficiariesTable.branchId);

  const pendingCounts = await db
    .select({ branchId: beneficiariesTable.branchId, cnt: count() })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.status, "pending"))
    .groupBy(beneficiariesTable.branchId);

  const activeCounts = await db
    .select({ branchId: beneficiariesTable.branchId, cnt: count() })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.status, "active"))
    .groupBy(beneficiariesTable.branchId);

  const countMap = new Map(beneficiaryCounts.map((c) => [c.branchId, Number(c.cnt)]));
  const pendingMap = new Map(pendingCounts.map((c) => [c.branchId, Number(c.cnt)]));
  const activeMap = new Map(activeCounts.map((c) => [c.branchId, Number(c.cnt)]));

  res.json(
    branches.map((b) => ({
      branchId: b.id,
      branchName: b.name,
      count: countMap.get(b.id) ?? 0,
      pendingCount: pendingMap.get(b.id) ?? 0,
      activeCount: activeMap.get(b.id) ?? 0,
    }))
  );
});

router.get("/reports/social-stats", requireAuth, async (req, res): Promise<void> => {
  const rows = await db
    .select({ socialStatus: beneficiariesTable.socialStatus, cnt: count() })
    .from(beneficiariesTable)
    .groupBy(beneficiariesTable.socialStatus);

  res.json(
    rows.map((r) => ({
      socialStatus: r.socialStatus ?? "غير محدد",
      count: Number(r.cnt),
    }))
  );
});

router.get("/reports/assistance-stats", requireAuth, async (req, res): Promise<void> => {
  const rows = await db
    .select({ typeName: assistanceTypesTable.name, cnt: count() })
    .from(assistancesTable)
    .innerJoin(assistanceTypesTable, eq(assistancesTable.typeId, assistanceTypesTable.id))
    .groupBy(assistanceTypesTable.name)
    .orderBy(sql`count(*) desc`);

  res.json(
    rows.map((r) => ({
      typeName: r.typeName,
      count: Number(r.cnt),
    }))
  );
});

export default router;

```

---

# القسم الرابع: الفرونت إند (Frontend — React + Vite + TypeScript)

> ملاحظة: مكونات الواجهة الأساسية في `src/components/ui/` هي مكتبة shadcn/ui القياسية ولم تُدرَج هنا لتجنب الإطالة؛ أُدرِجت أكواد التطبيق الفعلية (الصفحات، التخطيطات، المنطق).

### الإعداد الرئيسي (App Root & Setup)

#### `artifacts/charity-app/src/main.tsx`

```tsx
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);

```

#### `artifacts/charity-app/src/App.tsx`

```tsx
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth";
import { ProtectedRoute } from "@/components/protected-route";
import { AdminLayout } from "@/components/layout/admin-layout";
import { BranchLayout } from "@/components/layout/branch-layout";

import LandingPage from "@/pages/landing";
import AdminLogin from "@/pages/admin-login";
import BranchLogin from "@/pages/branch-login";
import Inquiry from "@/pages/inquiry";
import Register from "@/pages/register";
import NotFound from "@/pages/not-found";

import AdminDashboard from "@/pages/admin/dashboard";
import AdminBeneficiaries from "@/pages/admin/beneficiaries";
import AdminBranches from "@/pages/admin/branches";
import AdminUsers from "@/pages/admin/users";
import AdminComplaints from "@/pages/admin/complaints";
import AdminAssistanceTypes from "@/pages/admin/assistance-types";
import AdminReports from "@/pages/admin/reports";

import BranchDashboard from "@/pages/branch/dashboard";
import BeneficiaryProfile from "@/pages/shared/beneficiary-profile";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/admin-login" component={AdminLogin} />
      <Route path="/branch-login" component={BranchLogin} />
      <Route path="/inquiry" component={Inquiry} />
      <Route path="/register" component={Register} />
      
      {/* Admin Routes */}
      <Route path="/admin/dashboard">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminDashboard />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/beneficiaries">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminBeneficiaries />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/branches">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminBranches />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminUsers />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/complaints">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminComplaints />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/assistance-types">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminAssistanceTypes />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/reports">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminReports />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/beneficiary/:id">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <BeneficiaryProfile />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      {/* Branch Routes */}
      <Route path="/branch/dashboard">
        <ProtectedRoute allowedRoles={["branch_manager"]}>
          <BranchLayout>
            <BranchDashboard />
          </BranchLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/branch/beneficiary/:id">
        <ProtectedRoute allowedRoles={["branch_manager", "admin"]}>
          <BranchLayout>
            <BeneficiaryProfile />
          </BranchLayout>
        </ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

```

#### `artifacts/charity-app/src/index.css`

```css
@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap');
@import "tailwindcss";
@import "tw-animate-css";
@plugin "@tailwindcss/typography";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: hsl(var(--background));
  --color-foreground: hsl(var(--foreground));
  --color-border: hsl(var(--border));
  --color-input: hsl(var(--input));
  --color-ring: hsl(var(--ring));

  --color-card: hsl(var(--card));
  --color-card-foreground: hsl(var(--card-foreground));
  --color-card-border: hsl(var(--card-border));

  --color-popover: hsl(var(--popover));
  --color-popover-foreground: hsl(var(--popover-foreground));
  --color-popover-border: hsl(var(--popover-border));

  --color-primary: hsl(var(--primary));
  --color-primary-foreground: hsl(var(--primary-foreground));
  --color-primary-border: var(--primary-border);

  --color-secondary: hsl(var(--secondary));
  --color-secondary-foreground: hsl(var(--secondary-foreground));
  --color-secondary-border: var(--secondary-border);

  --color-muted: hsl(var(--muted));
  --color-muted-foreground: hsl(var(--muted-foreground));
  --color-muted-border: var(--muted-border);

  --color-accent: hsl(var(--accent));
  --color-accent-foreground: hsl(var(--accent-foreground));
  --color-accent-border: var(--accent-border);

  --color-destructive: hsl(var(--destructive));
  --color-destructive-foreground: hsl(var(--destructive-foreground));
  --color-destructive-border: var(--destructive-border);

  --color-chart-1: hsl(var(--chart-1));
  --color-chart-2: hsl(var(--chart-2));
  --color-chart-3: hsl(var(--chart-3));
  --color-chart-4: hsl(var(--chart-4));
  --color-chart-5: hsl(var(--chart-5));

  --color-sidebar: hsl(var(--sidebar));
  --color-sidebar-foreground: hsl(var(--sidebar-foreground));
  --color-sidebar-border: hsl(var(--sidebar-border));
  --color-sidebar-primary: hsl(var(--sidebar-primary));
  --color-sidebar-primary-foreground: hsl(var(--sidebar-primary-foreground));
  --color-sidebar-primary-border: var(--sidebar-primary-border);
  --color-sidebar-accent: hsl(var(--sidebar-accent));
  --color-sidebar-accent-foreground: hsl(var(--sidebar-accent-foreground));
  --color-sidebar-accent-border: var(--sidebar-accent-border);
  --color-sidebar-ring: hsl(var(--sidebar-ring));

  --font-sans: var(--app-font-sans);
  --font-serif: var(--app-font-serif);
  --font-mono: var(--app-font-mono);

  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
}

/* LIGHT MODE */
:root {
  --button-outline: rgba(0,0,0, .10);
  --badge-outline: rgba(0,0,0, .05);

  --opaque-button-border-intensity: -8;

  --elevate-1: rgba(0,0,0, .03);
  --elevate-2: rgba(0,0,0, .08);

  --background: 210 20% 98%;
  --foreground: 210 40% 15%;
  --border: 210 20% 88%;

  --card: 0 0% 100%;
  --card-foreground: 210 40% 15%;
  --card-border: 210 20% 88%;

  --sidebar: 210 20% 98%;
  --sidebar-foreground: 210 40% 15%;
  --sidebar-border: 210 20% 88%;
  --sidebar-primary: 200 80% 30%;
  --sidebar-primary-foreground: 0 0% 100%;
  --sidebar-accent: 210 20% 92%;
  --sidebar-accent-foreground: 210 40% 15%;
  --sidebar-ring: 200 80% 30%;

  --popover: 0 0% 100%;
  --popover-foreground: 210 40% 15%;
  --popover-border: 210 20% 88%;

  --primary: 200 80% 30%;
  --primary-foreground: 0 0% 100%;

  --secondary: 210 20% 92%;
  --secondary-foreground: 210 40% 15%;

  --muted: 210 20% 92%;
  --muted-foreground: 210 15% 45%;

  --accent: 210 20% 92%;
  --accent-foreground: 210 40% 15%;

  --destructive: 0 84% 40%;
  --destructive-foreground: 0 0% 100%;

  --input: 210 20% 88%;
  --ring: 200 80% 30%;
  
  --chart-1: 200 80% 30%;
  --chart-2: 150 60% 40%;
  --chart-3: 45 90% 50%;
  --chart-4: 280 60% 50%;
  --chart-5: 10 70% 50%;

  --app-font-sans: 'Cairo', sans-serif;
  --app-font-serif: Georgia, serif;
  --app-font-mono: Menlo, monospace;
  --radius: .5rem; 
  --shadow-2xs: 0px 2px 0px 0px hsl(210 20% 88% / 0.3);
  --shadow-xs: 0px 2px 0px 0px hsl(210 20% 88% / 0.3);
  --shadow-sm: 0px 2px 0px 0px hsl(210 20% 88% / 0.3), 0px 1px 2px -1px hsl(210 20% 88% / 0.5);
  --shadow: 0px 2px 0px 0px hsl(210 20% 88% / 0.3), 0px 1px 2px -1px hsl(210 20% 88% / 0.5);
  --shadow-md: 0px 2px 0px 0px hsl(210 20% 88% / 0.3), 0px 2px 4px -1px hsl(210 20% 88% / 0.5);
  --shadow-lg: 0px 2px 0px 0px hsl(210 20% 88% / 0.3), 0px 4px 6px -1px hsl(210 20% 88% / 0.5);
  --shadow-xl: 0px 2px 0px 0px hsl(210 20% 88% / 0.3), 0px 8px 10px -1px hsl(210 20% 88% / 0.5);
  --shadow-2xl: 0px 2px 0px 0px hsl(210 20% 88% / 0.3);
  --tracking-normal: 0em;
  --spacing: 0.25rem;

  --sidebar-primary-border: hsl(from hsl(var(--sidebar-primary)) h s calc(l + var(--opaque-button-border-intensity)) / alpha);
  --sidebar-accent-border: hsl(from hsl(var(--sidebar-accent)) h s calc(l + var(--opaque-button-border-intensity)) / alpha);
  --primary-border: hsl(from hsl(var(--primary)) h s calc(l + var(--opaque-button-border-intensity)) / alpha);
  --secondary-border: hsl(from hsl(var(--secondary)) h s calc(l + var(--opaque-button-border-intensity)) / alpha);
  --muted-border: hsl(from hsl(var(--muted)) h s calc(l + var(--opaque-button-border-intensity)) / alpha);
  --accent-border: hsl(from hsl(var(--accent)) h s calc(l + var(--opaque-button-border-intensity)) / alpha);
  --destructive-border: hsl(from hsl(var(--destructive)) h s calc(l + var(--opaque-button-border-intensity)) / alpha);
}

.dark {
  --button-outline: rgba(255,255,255, .10);
  --badge-outline: rgba(255,255,255, .05);
  --opaque-button-border-intensity: 9;
  --elevate-1: rgba(255,255,255, .04);
  --elevate-2: rgba(255,255,255, .09);

  --background: 210 40% 5%;
  --foreground: 210 20% 98%;
  --border: 210 30% 15%;

  --card: 210 40% 8%;
  --card-foreground: 210 20% 98%;
  --card-border: 210 30% 15%;

  --sidebar: 210 40% 8%;
  --sidebar-foreground: 210 20% 98%;
  --sidebar-border: 210 30% 15%;
  --sidebar-primary: 200 80% 40%;
  --sidebar-primary-foreground: 0 0% 100%;
  --sidebar-accent: 210 30% 15%;
  --sidebar-accent-foreground: 210 20% 98%;
  --sidebar-ring: 200 80% 40%;

  --popover: 210 40% 8%;
  --popover-foreground: 210 20% 98%;
  --popover-border: 210 30% 15%;

  --primary: 200 80% 40%;
  --primary-foreground: 0 0% 100%;

  --secondary: 210 30% 15%;
  --secondary-foreground: 210 20% 98%;

  --muted: 210 30% 15%;
  --muted-foreground: 210 15% 65%;

  --accent: 210 30% 15%;
  --accent-foreground: 210 20% 98%;

  --destructive: 0 80% 60%;
  --destructive-foreground: 0 0% 100%;

  --input: 210 30% 15%;
  --ring: 200 80% 40%;
  
  --chart-1: 200 80% 40%;
  --chart-2: 150 60% 45%;
  --chart-3: 45 90% 55%;
  --chart-4: 280 60% 55%;
  --chart-5: 10 70% 55%;

  --shadow-2xs: 0px 2px 0px 0px hsl(210 30% 15% / 0.3);
  --shadow-xs: 0px 2px 0px 0px hsl(210 30% 15% / 0.3);
  --shadow-sm: 0px 2px 0px 0px hsl(210 30% 15% / 0.3), 0px 1px 2px -1px hsl(210 30% 15% / 0.5);
  --shadow: 0px 2px 0px 0px hsl(210 30% 15% / 0.3), 0px 1px 2px -1px hsl(210 30% 15% / 0.5);
  --shadow-md: 0px 2px 0px 0px hsl(210 30% 15% / 0.3), 0px 2px 4px -1px hsl(210 30% 15% / 0.5);
  --shadow-lg: 0px 2px 0px 0px hsl(210 30% 15% / 0.3), 0px 4px 6px -1px hsl(210 30% 15% / 0.5);
  --shadow-xl: 0px 2px 0px 0px hsl(210 30% 15% / 0.3), 0px 8px 10px -1px hsl(210 30% 15% / 0.5);
  --shadow-2xl: 0px 2px 0px 0px hsl(210 30% 15% / 0.3);
}

@layer base {
  * {
    @apply border-border;
  }

  body {
    @apply font-sans antialiased bg-background text-foreground;
  }
}


/**
 * Using the elevate system.
 * Automatic contrast adjustment.
 *
 * <element className="hover-elevate" />
 * <element className="active-elevate-2" />
 *
 * // Using the tailwind utility when a data attribute is "on"
 * <element className="toggle-elevate data-[state=on]:toggle-elevated" />
 * // Or manually controlling the toggle state
 * <element className="toggle-elevate toggle-elevated" />
 *
 * Elevation systems have to handle many states.
 * - not-hovered, vs. hovered vs. active  (three mutually exclusive states)
 * - toggled or not
 * - focused or not (this is not handled with these utilities)
 *
 * Even without handling focused or not, this is six possible combinations that
 * need to be distinguished from eachother visually.
 */
@layer utilities {

  /* Hide ugly search cancel button in Chrome until we can style it properly */
  input[type="search"]::-webkit-search-cancel-button {
    @apply hidden;
  }

  /* Placeholder styling for contentEditable div */
  [contenteditable][data-placeholder]:empty::before {
    content: attr(data-placeholder);
    color: hsl(var(--muted-foreground));
    pointer-events: none;
  }

  /* .no-default-hover-elevate/no-default-active-elevate is an escape hatch so consumers of
   * buttons/badges can remove the automatic brightness adjustment on interactions
   * and program their own. */
  .no-default-hover-elevate {}

  .no-default-active-elevate {}


  /**
   * Toggleable backgrounds go behind the content. Hoverable/active goes on top.
   * This way they can stack/compound. Both will overlap the parent's borders!
   * So borders will be automatically adjusted both on toggle, and hover/active,
   * and they will be compounded.
   */
  .toggle-elevate::before,
  .toggle-elevate-2::before {
    content: "";
    pointer-events: none;
    position: absolute;
    inset: 0px;
    /*border-radius: inherit;   match rounded corners */
    border-radius: inherit;
    z-index: -1;
    /* sits behind content but above backdrop */
  }

  .toggle-elevate.toggle-elevated::before {
    background-color: var(--elevate-2);
  }

  /* If there's a 1px border, adjust the inset so that it covers that parent's border */
  .border.toggle-elevate::before {
    inset: -1px;
  }

  /* Does not work on elements with overflow:hidden! */
  .hover-elevate:not(.no-default-hover-elevate),
  .active-elevate:not(.no-default-active-elevate),
  .hover-elevate-2:not(.no-default-hover-elevate),
  .active-elevate-2:not(.no-default-active-elevate) {
    position: relative;
    z-index: 0;
  }

  .hover-elevate:not(.no-default-hover-elevate)::after,
  .active-elevate:not(.no-default-active-elevate)::after,
  .hover-elevate-2:not(.no-default-hover-elevate)::after,
  .active-elevate-2:not(.no-default-active-elevate)::after {
    content: "";
    pointer-events: none;
    position: absolute;
    inset: 0px;
    /*border-radius: inherit;   match rounded corners */
    border-radius: inherit;
    z-index: 999;
    /* sits in front of content */
  }

  .hover-elevate:hover:not(.no-default-hover-elevate)::after,
  .active-elevate:active:not(.no-default-active-elevate)::after {
    background-color: var(--elevate-1);
  }

  .hover-elevate-2:hover:not(.no-default-hover-elevate)::after,
  .active-elevate-2:active:not(.no-default-active-elevate)::after {
    background-color: var(--elevate-2);
  }

  /* If there's a 1px border, adjust the inset so that it covers that parent's border */
  .border.hover-elevate:not(.no-hover-interaction-elevate)::after,
  .border.active-elevate:not(.no-active-interaction-elevate)::after,
  .border.hover-elevate-2:not(.no-hover-interaction-elevate)::after,
  .border.active-elevate-2:not(.no-active-interaction-elevate)::after,
  .border.hover-elevate:not(.no-hover-interaction-elevate)::after {
    inset: -1px;
  }
}
```

#### `artifacts/charity-app/src/lib/utils.ts`

```typescript
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

```

#### `artifacts/charity-app/src/lib/auth.tsx`

```tsx
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { User, LoginInput } from "@workspace/api-client-react";
import { useGetMe, getGetMeQueryKey, useLogin, useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (data: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: meData, isLoading, error } = useGetMe({
    query: {
      queryKey: getGetMeQueryKey(),
      retry: false,
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }
  });

  useEffect(() => {
    if (meData) {
      setUser(meData);
    } else if (error) {
      setUser(null);
    }
  }, [meData, error]);

  const loginMutation = useLogin();
  const logoutMutation = useLogout();

  const login = async (data: LoginInput) => {
    const res = await loginMutation.mutateAsync({ data });
    setUser(res.user);
    queryClient.setQueryData(getGetMeQueryKey(), res.user);
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
    setUser(null);
    queryClient.setQueryData(getGetMeQueryKey(), null);
    setLocation("/");
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

```

#### `artifacts/charity-app/src/hooks/use-toast.ts`

```typescript
import * as React from "react"

import type {
  ToastActionElement,
  ToastProps,
} from "@/components/ui/toast"

const TOAST_LIMIT = 1
const TOAST_REMOVE_DELAY = 1000000

type ToasterToast = ToastProps & {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  action?: ToastActionElement
}

const actionTypes = {
  ADD_TOAST: "ADD_TOAST",
  UPDATE_TOAST: "UPDATE_TOAST",
  DISMISS_TOAST: "DISMISS_TOAST",
  REMOVE_TOAST: "REMOVE_TOAST",
} as const

let count = 0

function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER
  return count.toString()
}

type ActionType = typeof actionTypes

type Action =
  | {
      type: ActionType["ADD_TOAST"]
      toast: ToasterToast
    }
  | {
      type: ActionType["UPDATE_TOAST"]
      toast: Partial<ToasterToast>
    }
  | {
      type: ActionType["DISMISS_TOAST"]
      toastId?: ToasterToast["id"]
    }
  | {
      type: ActionType["REMOVE_TOAST"]
      toastId?: ToasterToast["id"]
    }

interface State {
  toasts: ToasterToast[]
}

const toastTimeouts = new Map<string, ReturnType<typeof setTimeout>>()

const addToRemoveQueue = (toastId: string) => {
  if (toastTimeouts.has(toastId)) {
    return
  }

  const timeout = setTimeout(() => {
    toastTimeouts.delete(toastId)
    dispatch({
      type: "REMOVE_TOAST",
      toastId: toastId,
    })
  }, TOAST_REMOVE_DELAY)

  toastTimeouts.set(toastId, timeout)
}

export const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "ADD_TOAST":
      return {
        ...state,
        toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT),
      }

    case "UPDATE_TOAST":
      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === action.toast.id ? { ...t, ...action.toast } : t
        ),
      }

    case "DISMISS_TOAST": {
      const { toastId } = action

      // ! Side effects ! - This could be extracted into a dismissToast() action,
      // but I'll keep it here for simplicity
      if (toastId) {
        addToRemoveQueue(toastId)
      } else {
        state.toasts.forEach((toast) => {
          addToRemoveQueue(toast.id)
        })
      }

      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === toastId || toastId === undefined
            ? {
                ...t,
                open: false,
              }
            : t
        ),
      }
    }
    case "REMOVE_TOAST":
      if (action.toastId === undefined) {
        return {
          ...state,
          toasts: [],
        }
      }
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.toastId),
      }
  }
}

const listeners: Array<(state: State) => void> = []

let memoryState: State = { toasts: [] }

function dispatch(action: Action) {
  memoryState = reducer(memoryState, action)
  listeners.forEach((listener) => {
    listener(memoryState)
  })
}

type Toast = Omit<ToasterToast, "id">

function toast({ ...props }: Toast) {
  const id = genId()

  const update = (props: ToasterToast) =>
    dispatch({
      type: "UPDATE_TOAST",
      toast: { ...props, id },
    })
  const dismiss = () => dispatch({ type: "DISMISS_TOAST", toastId: id })

  dispatch({
    type: "ADD_TOAST",
    toast: {
      ...props,
      id,
      open: true,
      onOpenChange: (open) => {
        if (!open) dismiss()
      },
    },
  })

  return {
    id: id,
    dismiss,
    update,
  }
}

function useToast() {
  const [state, setState] = React.useState<State>(memoryState)

  React.useEffect(() => {
    listeners.push(setState)
    return () => {
      const index = listeners.indexOf(setState)
      if (index > -1) {
        listeners.splice(index, 1)
      }
    }
  }, [state])

  return {
    ...state,
    toast,
    dismiss: (toastId?: string) => dispatch({ type: "DISMISS_TOAST", toastId }),
  }
}

export { useToast, toast }

```

#### `artifacts/charity-app/src/hooks/use-mobile.tsx`

```tsx
import * as React from "react"

const MOBILE_BREAKPOINT = 768

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}

```

### التخطيطات والحماية (Layouts & Route Protection)

#### `artifacts/charity-app/src/components/protected-route.tsx`

```tsx
import { ReactNode, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: string[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        setLocation("/login");
      } else if (allowedRoles && !allowedRoles.includes(user.role)) {
        if (user.role === "admin") setLocation("/admin/dashboard");
        else if (user.role === "branch_manager") setLocation("/branch/dashboard");
        else setLocation("/");
      }
    }
  }, [user, isLoading, setLocation, allowedRoles]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}

```

#### `artifacts/charity-app/src/components/layout/admin-layout.tsx`

```tsx
import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { LogOut, Users, Settings, BarChart3, Home, GitBranch, MessageSquare, HeartHandshake } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();
  const { logout, user } = useAuth();

  const navigation = [
    { name: "الرئيسية", href: "/admin/dashboard", icon: Home },
    { name: "المستفيدين", href: "/admin/beneficiaries", icon: Users },
    { name: "الأحياء", href: "/admin/branches", icon: GitBranch },
    { name: "المستخدمين", href: "/admin/users", icon: Settings },
    { name: "الشكاوى", href: "/admin/complaints", icon: MessageSquare },
    { name: "أنواع المساعدات", href: "/admin/assistance-types", icon: HeartHandshake },
    { name: "التقارير", href: "/admin/reports", icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row rtl">
      <aside className="w-full md:w-64 bg-white border-l border-gray-200 flex-shrink-0">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-primary">لوحة الإدارة</h1>
          <p className="text-sm text-gray-500 mt-1">{user?.name || user?.username}</p>
        </div>
        <nav className="p-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || location.startsWith(item.href + "/");
            return (
              <Link key={item.name} href={item.href}>
                <div
                  className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
                    isActive
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </div>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-gray-200 mt-auto md:absolute md:bottom-0 md:w-64">
          <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" onClick={logout}>
            <LogOut className="h-5 w-5 ml-2" />
            تسجيل الخروج
          </Button>
        </div>
      </aside>
      <main className="flex-1 p-6 md:p-8 overflow-auto">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

```

#### `artifacts/charity-app/src/components/layout/branch-layout.tsx`

```tsx
import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { LogOut, Users, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BranchLayoutProps {
  children: ReactNode;
}

export function BranchLayout({ children }: BranchLayoutProps) {
  const [location] = useLocation();
  const { logout, user } = useAuth();

  const navigation = [
    { name: "الرئيسية", href: "/branch/dashboard", icon: Home },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row rtl">
      <aside className="w-full md:w-64 bg-white border-l border-gray-200 flex-shrink-0">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-primary">حي {user?.branchName}</h1>
          <p className="text-sm text-gray-500 mt-1">{user?.name || user?.username}</p>
        </div>
        <nav className="p-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || location.startsWith(item.href + "/");
            return (
              <Link key={item.name} href={item.href}>
                <div
                  className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
                    isActive
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </div>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-gray-200 mt-auto md:absolute md:bottom-0 md:w-64">
          <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" onClick={logout}>
            <LogOut className="h-5 w-5 ml-2" />
            تسجيل الخروج
          </Button>
        </div>
      </aside>
      <main className="flex-1 p-6 md:p-8 overflow-auto">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

```

### الصفحات العامة وبوابة المستفيدين (Public & Beneficiary Pages)

#### `artifacts/charity-app/src/pages/landing.tsx`

```tsx
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Heart, Users, Building, ShieldCheck } from "lucide-react";

export default function LandingPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-gray-50 text-right font-sans" dir="rtl">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Heart className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-gray-900">إغاثة حي الشاطئ الشمالي والنصر</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-extrabold text-gray-900 mb-4">بوابة الخدمات الإلكترونية</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            منصة متكاملة لإدارة المستفيدين والمساعدات بفعالية وشفافية لخدمة المجتمع
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* المستفيد */}
          <Dialog>
            <DialogTrigger asChild>
              <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all group">
                <CardHeader className="text-center">
                  <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <Users className="h-8 w-8 text-primary" />
                  </div>
                  <CardTitle className="text-2xl">بوابة المستفيدين</CardTitle>
                  <CardDescription className="text-base mt-2">
                    تسجيل ملف جديد أو الاستعلام عن حالة ملفك والمساعدات
                  </CardDescription>
                </CardHeader>
              </Card>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md text-right" dir="rtl">
              <DialogHeader>
                <DialogTitle className="text-2xl">بوابة المستفيدين</DialogTitle>
                <DialogDescription>
                  يرجى اختيار الخدمة المطلوبة
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 gap-4 py-6">
                <Button size="lg" className="w-full text-lg h-16" onClick={() => setLocation('/register')}>
                  تسجيل ملف جديد
                </Button>
                <Button size="lg" variant="outline" className="w-full text-lg h-16" onClick={() => setLocation('/inquiry')}>
                  استعلام عن ملف
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* الأحياء */}
          <Link href="/branch-login">
            <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all group h-full">
              <CardHeader className="text-center">
                <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <Building className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-2xl">بوابة الأحياء</CardTitle>
                <CardDescription className="text-base mt-2">
                  تسجيل دخول مدراء الأحياء لإدارة ملفات المستفيدين في مناطقهم
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          {/* الإدارة */}
          <Link href="/admin-login">
            <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all group h-full">
              <CardHeader className="text-center">
                <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <ShieldCheck className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-2xl">بوابة الإدارة</CardTitle>
                <CardDescription className="text-base mt-2">
                  تسجيل دخول الإدارة العليا للنظام والتقارير
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>
      </main>
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/register.tsx`

```tsx
import { useState } from "react";
import { useCreateBeneficiary, useCreateChild, useCreatePatient, useCreateInjured, useCreatePaymentAccount } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { ArrowRight, CheckCircle2, Plus, Trash2 } from "lucide-react";

const NEIGHBORHOODS: { id: number; name: string }[] = [
  { id: 1, name: "حي الزهور" },
  { id: 2, name: "حي النصر والفاروق" },
  { id: 3, name: "حي النور والإيمان" },
  { id: 4, name: "حي أبو بكر" },
  { id: 5, name: "حي شهداء الشاطئ" },
  { id: 6, name: "حي أحمد ياسين" },
  { id: 7, name: "حي الساحل" },
];

type Child = { name: string; nationalId: string; dateOfBirth: string; guardianName: string; guardianNationalId: string; guardianPhone: string };
type Patient = { name: string; nationalId: string; phone: string; condition: string; needs: string };
type Injured = { name: string; nationalId: string; phone: string; injuryDate: string; injuryType: string };
type AccountType = "bank" | "paypal" | "jawwal_pay";
type BankIdentifier = "mobile" | "iban";
type PaymentAcct = { accountType: AccountType; bankIdentifierType: BankIdentifier; accountValue: string };

const accountTypeLabels: Record<AccountType, string> = {
  bank: "بنك",
  paypal: "محفظة باي بال",
  jawwal_pay: "محفظة جوال بي",
};

const accountValueLabel = (acct: PaymentAcct): string => {
  if (acct.accountType === "bank") {
    return acct.bankIdentifierType === "mobile" ? "رقم الجوال" : "رقم الآيبان (IBAN)";
  }
  if (acct.accountType === "paypal") return "البريد الإلكتروني أو رقم الجوال لحساب باي بال";
  return "رقم الجوال لمحفظة جوال بي";
};

const accountValuePlaceholder = (acct: PaymentAcct): string => {
  if (acct.accountType === "bank") {
    return acct.bankIdentifierType === "mobile" ? "أدخل رقم الجوال" : "PS00 0000 0000 0000 0000 0000 00";
  }
  if (acct.accountType === "paypal") return "أدخل البريد الإلكتروني أو رقم الجوال";
  return "أدخل رقم الجوال";
};

export default function Register() {
  const { toast } = useToast();
  const createBeneficiary = useCreateBeneficiary();
  const createChild = useCreateChild();
  const createPatient = useCreatePatient();
  const createInjured = useCreateInjured();
  const createPaymentAccount = useCreatePaymentAccount();

  const [successFileNumber, setSuccessFileNumber] = useState<string | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");

  const [children, setChildren] = useState<Child[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [injured, setInjured] = useState<Injured[]>([]);
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAcct[]>([]);

  const emptyChild = (): Child => ({ name: "", nationalId: "", dateOfBirth: "", guardianName: "", guardianNationalId: "", guardianPhone: "" });
  const emptyPatient = (): Patient => ({ name: "", nationalId: "", phone: "", condition: "", needs: "" });
  const emptyInjured = (): Injured => ({ name: "", nationalId: "", phone: "", injuryDate: "", injuryType: "" });
  const emptyPaymentAccount = (): PaymentAcct => ({ accountType: "bank", bankIdentifierType: "mobile", accountValue: "" });

  const updateChild = (i: number, field: keyof Child, value: string) =>
    setChildren(prev => prev.map((c, idx) => idx === i ? { ...c, [field]: value } : c));
  const updatePatient = (i: number, field: keyof Patient, value: string) =>
    setPatients(prev => prev.map((p, idx) => idx === i ? { ...p, [field]: value } : p));
  const updateInjured = (i: number, field: keyof Injured, value: string) =>
    setInjured(prev => prev.map((inj, idx) => idx === i ? { ...inj, [field]: value } : inj));
  const updatePaymentAccount = (i: number, patch: Partial<PaymentAcct>) =>
    setPaymentAccounts(prev => prev.map((a, idx) => idx === i ? { ...a, ...patch } : a));

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries()) as any;

    if (!selectedBranchId) {
      toast({ title: "خطأ", description: "يرجى اختيار الحي الحالي", variant: "destructive" });
      return;
    }

    const selectedBranch = NEIGHBORHOODS.find(b => b.id.toString() === selectedBranchId);
    data.branchId = Number(selectedBranchId);
    data.currentNeighborhood = selectedBranch?.name ?? "";
    if (data.familyMembersCount) data.familyMembersCount = Number(data.familyMembersCount);
    else data.familyMembersCount = 1;

    try {
      const result = await createBeneficiary.mutateAsync({ data });
      const beneficiaryId = result.id;

      const childPromises = children
        .filter(c => c.name.trim())
        .map(c => createChild.mutateAsync({ data: { beneficiaryId, ...c } }));

      const patientPromises = patients
        .filter(p => p.name.trim())
        .map(p => createPatient.mutateAsync({ data: { beneficiaryId, ...p } }));

      const injuredPromises = injured
        .filter(inj => inj.name.trim())
        .map(inj => createInjured.mutateAsync({ data: { beneficiaryId, ...inj } }));

      const paymentAccountPromises = paymentAccounts
        .filter(a => a.accountValue.trim())
        .map(a => createPaymentAccount.mutateAsync({
          data: {
            nationalId: data.nationalId,
            accountType: a.accountType,
            bankIdentifierType: a.accountType === "bank" ? a.bankIdentifierType : null,
            accountValue: a.accountValue.trim(),
          },
        }));

      await Promise.allSettled([...childPromises, ...patientPromises, ...injuredPromises, ...paymentAccountPromises]);

      setSuccessFileNumber(result.fileNumber);
      window.scrollTo(0, 0);
    } catch {
      toast({
        title: "خطأ في التسجيل",
        description: "يرجى التحقق من البيانات المدخلة والمحاولة مرة أخرى",
        variant: "destructive",
      });
    }
  };

  if (successFileNumber) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 rtl">
        <Card className="w-full max-w-lg text-center">
          <CardContent className="pt-10 pb-8 space-y-6">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">تم تسجيل الملف بنجاح</h2>
            <p className="text-gray-600">
              تم استلام طلبك وهو الآن قيد المراجعة. يرجى الاحتفاظ برقم الملف التالي للاستعلام لاحقاً:
            </p>
            <div className="bg-gray-100 p-4 rounded-lg font-mono text-3xl font-bold tracking-wider text-primary">
              {successFileNumber}
            </div>
            <div className="pt-4 flex gap-4 justify-center">
              <Link href="/"><Button variant="outline">العودة للرئيسية</Button></Link>
              <Link href="/inquiry"><Button>الاستعلام عن الملف</Button></Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 rtl py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <Link href="/">
          <Button variant="ghost" className="mb-6">
            <ArrowRight className="ml-2 h-4 w-4" />
            العودة للرئيسية
          </Button>
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">تسجيل مستفيد جديد</CardTitle>
            <CardDescription>يرجى تعبئة كافة البيانات بدقة لضمان معالجة طلبك بشكل أسرع</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">

              {/* القسم الأول: البيانات الشخصية */}
              <section className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">البيانات الشخصية</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">الاسم الرباعي <span className="text-red-500">*</span></Label>
                    <Input id="fullName" name="fullName" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nationalId">رقم الهوية <span className="text-red-500">*</span></Label>
                    <Input id="nationalId" name="nationalId" dir="ltr" className="text-right" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">رقم الجوال <span className="text-red-500">*</span></Label>
                    <Input id="phone" name="phone" dir="ltr" className="text-right" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">تاريخ الميلاد</Label>
                    <Input id="dateOfBirth" name="dateOfBirth" type="date" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gender">الجنس</Label>
                    <Select name="gender">
                      <SelectTrigger><SelectValue placeholder="اختر الجنس" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ذكر">ذكر</SelectItem>
                        <SelectItem value="أنثى">أنثى</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="socialStatus">الحالة الاجتماعية</Label>
                    <Select name="socialStatus">
                      <SelectTrigger><SelectValue placeholder="اختر الحالة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="متزوج">متزوج</SelectItem>
                        <SelectItem value="أعزب فوق 40 عام">أعزب فوق 40 عام</SelectItem>
                        <SelectItem value="مطلق">مطلق</SelectItem>
                        <SelectItem value="أرملة">أرملة</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="familyMembersCount">عدد أفراد الأسرة الإجمالي</Label>
                    <Input id="familyMembersCount" name="familyMembersCount" type="number" min="1" defaultValue="1" />
                  </div>
                </div>
              </section>

              {/* القسم الثاني: بيانات السكن */}
              <section className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">بيانات السكن والتضرر</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="residencyStatus">حالة النزوح</Label>
                    <Select name="residencyStatus">
                      <SelectTrigger><SelectValue placeholder="اختر الحالة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="نازح">نازح</SelectItem>
                        <SelectItem value="مقيم">مقيم</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>الحي الحالي <span className="text-red-500">*</span></Label>
                    <Select value={selectedBranchId} onValueChange={setSelectedBranchId} required>
                      <SelectTrigger><SelectValue placeholder="اختر الحي" /></SelectTrigger>
                      <SelectContent>
                        {NEIGHBORHOODS.map(n => (
                          <SelectItem key={n.id} value={n.id.toString()}>{n.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="originalArea">المنطقة الأصلية</Label>
                    <Select name="originalArea">
                      <SelectTrigger><SelectValue placeholder="اختر المنطقة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="غرب غزة">غرب غزة</SelectItem>
                        <SelectItem value="شمال غزة">شمال غزة</SelectItem>
                        <SelectItem value="شرق غزة">شرق غزة</SelectItem>
                        <SelectItem value="جنوب غزة">جنوب غزة</SelectItem>
                        <SelectItem value="جنوب القطاع">جنوب القطاع</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="housingType">نوع السكن</Label>
                    <Select name="housingType">
                      <SelectTrigger><SelectValue placeholder="اختر نوع السكن" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ملك">ملك</SelectItem>
                        <SelectItem value="إيجار">إيجار</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="propertyDamage">حالة تضرر المنزل</Label>
                    <Select name="propertyDamage">
                      <SelectTrigger><SelectValue placeholder="اختر حالة الضرر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ضرر كلي">ضرر كلي</SelectItem>
                        <SelectItem value="ضرر جزئي">ضرر جزئي</SelectItem>
                        <SelectItem value="لا يوجد">لا يوجد</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="originalAddress">العنوان الأصلي مفصلاً</Label>
                  <Input id="originalAddress" name="originalAddress" />
                </div>
              </section>

              {/* القسم الثالث: بيانات الزوجة */}
              <section className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">بيانات الزوجة</h3>
                <p className="text-sm text-gray-500">يُعبَّأ هذا القسم في حال وجود زوجة</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="spouseName">اسم الزوجة الرباعي</Label>
                    <Input id="spouseName" name="spouseName" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="spouseNationalId">رقم هوية الزوجة</Label>
                    <Input id="spouseNationalId" name="spouseNationalId" dir="ltr" className="text-right" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="spouseDateOfBirth">تاريخ ميلاد الزوجة</Label>
                    <Input id="spouseDateOfBirth" name="spouseDateOfBirth" type="date" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="spousePhone">جوال الزوجة</Label>
                    <Input id="spousePhone" name="spousePhone" dir="ltr" className="text-right" placeholder="05xxxxxxxx" />
                  </div>
                </div>
              </section>

              {/* القسم الرابع: الأطفال دون 15 سنة */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold">الأطفال (دون 15 سنة)</h3>
                  <Button type="button" variant="outline" size="sm" onClick={() => setChildren(prev => [...prev, emptyChild()])}>
                    <Plus className="h-4 w-4 ml-1" />
                    إضافة طفل
                  </Button>
                </div>
                {children.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">لا يوجد أطفال مضافون بعد</p>
                )}
                {children.map((child, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-3 bg-gray-50 relative">
                    <button
                      type="button"
                      className="absolute top-3 left-3 text-gray-400 hover:text-red-500 transition-colors"
                      onClick={() => setChildren(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <p className="font-medium text-sm text-gray-600">الطفل {i + 1}</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label>اسم الطفل <span className="text-red-500">*</span></Label>
                        <Input value={child.name} onChange={e => updateChild(i, "name", e.target.value)} placeholder="الاسم الرباعي" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم الهوية</Label>
                        <Input value={child.nationalId} onChange={e => updateChild(i, "nationalId", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>تاريخ الميلاد</Label>
                        <Input type="date" value={child.dateOfBirth} onChange={e => updateChild(i, "dateOfBirth", e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>اسم ولي الأمر</Label>
                        <Input value={child.guardianName} onChange={e => updateChild(i, "guardianName", e.target.value)} placeholder="الاسم الرباعي" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم هوية ولي الأمر</Label>
                        <Input value={child.guardianNationalId} onChange={e => updateChild(i, "guardianNationalId", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم جوال ولي الأمر</Label>
                        <Input value={child.guardianPhone} onChange={e => updateChild(i, "guardianPhone", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {/* القسم الخامس: المرضى */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold">المرضى</h3>
                  <Button type="button" variant="outline" size="sm" onClick={() => setPatients(prev => [...prev, emptyPatient()])}>
                    <Plus className="h-4 w-4 ml-1" />
                    إضافة مريض
                  </Button>
                </div>
                {patients.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">لا يوجد مرضى مضافون بعد</p>
                )}
                {patients.map((patient, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-3 bg-gray-50 relative">
                    <button
                      type="button"
                      className="absolute top-3 left-3 text-gray-400 hover:text-red-500 transition-colors"
                      onClick={() => setPatients(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <p className="font-medium text-sm text-gray-600">المريض {i + 1}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>الاسم الرباعي <span className="text-red-500">*</span></Label>
                        <Input value={patient.name} onChange={e => updatePatient(i, "name", e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم الهوية</Label>
                        <Input value={patient.nationalId} onChange={e => updatePatient(i, "nationalId", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم الجوال</Label>
                        <Input value={patient.phone} onChange={e => updatePatient(i, "phone", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>الحالة المرضية</Label>
                        <Input value={patient.condition} onChange={e => updatePatient(i, "condition", e.target.value)} placeholder="مثال: سكري، ضغط..." />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <Label>الاحتياجات الطبية</Label>
                        <Input value={patient.needs} onChange={e => updatePatient(i, "needs", e.target.value)} placeholder="مثال: دواء منتظم، جلسات علاج..." />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {/* القسم السادس: الجرحى */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold">الجرحى</h3>
                  <Button type="button" variant="outline" size="sm" onClick={() => setInjured(prev => [...prev, emptyInjured()])}>
                    <Plus className="h-4 w-4 ml-1" />
                    إضافة جريح
                  </Button>
                </div>
                {injured.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">لا يوجد جرحى مضافون بعد</p>
                )}
                {injured.map((inj, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-3 bg-gray-50 relative">
                    <button
                      type="button"
                      className="absolute top-3 left-3 text-gray-400 hover:text-red-500 transition-colors"
                      onClick={() => setInjured(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <p className="font-medium text-sm text-gray-600">الجريح {i + 1}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>الاسم الرباعي <span className="text-red-500">*</span></Label>
                        <Input value={inj.name} onChange={e => updateInjured(i, "name", e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم الهوية</Label>
                        <Input value={inj.nationalId} onChange={e => updateInjured(i, "nationalId", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم الجوال</Label>
                        <Input value={inj.phone} onChange={e => updateInjured(i, "phone", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>تاريخ الإصابة</Label>
                        <Input type="date" value={inj.injuryDate} onChange={e => updateInjured(i, "injuryDate", e.target.value)} />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <Label>نوع الإصابة</Label>
                        <Input value={inj.injuryType} onChange={e => updateInjured(i, "injuryType", e.target.value)} placeholder="مثال: شظايا، كسر، حرق..." />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {/* القسم السابع: حسابات استلام المساعدات */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold">حسابات استلام المساعدات</h3>
                  <Button type="button" variant="outline" size="sm" onClick={() => setPaymentAccounts(prev => [...prev, emptyPaymentAccount()])}>
                    <Plus className="h-4 w-4 ml-1" />
                    إضافة حساب
                  </Button>
                </div>
                <p className="text-sm text-gray-500">أضف حساباً بنكياً أو محفظة إلكترونية لاستلام المساعدات المالية (اختياري)</p>
                {paymentAccounts.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">لا توجد حسابات مضافة بعد</p>
                )}
                {paymentAccounts.map((acct, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-3 bg-gray-50 relative">
                    <button
                      type="button"
                      className="absolute top-3 left-3 text-gray-400 hover:text-red-500 transition-colors"
                      onClick={() => setPaymentAccounts(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <p className="font-medium text-sm text-gray-600">الحساب {i + 1}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>نوع الحساب <span className="text-red-500">*</span></Label>
                        <Select
                          value={acct.accountType}
                          onValueChange={(v) => updatePaymentAccount(i, { accountType: v as AccountType, accountValue: "" })}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {(Object.keys(accountTypeLabels) as AccountType[]).map(type => (
                              <SelectItem key={type} value={type}>{accountTypeLabels[type]}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {acct.accountType === "bank" && (
                        <div className="space-y-1">
                          <Label>طريقة استلام الحوالة البنكية <span className="text-red-500">*</span></Label>
                          <Select
                            value={acct.bankIdentifierType}
                            onValueChange={(v) => updatePaymentAccount(i, { bankIdentifierType: v as BankIdentifier, accountValue: "" })}
                          >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="mobile">رقم الجوال</SelectItem>
                              <SelectItem value="iban">رقم الآيبان (IBAN)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      <div className="space-y-1 md:col-span-2">
                        <Label>{accountValueLabel(acct)} <span className="text-red-500">*</span></Label>
                        <Input
                          value={acct.accountValue}
                          onChange={e => updatePaymentAccount(i, { accountValue: e.target.value })}
                          placeholder={accountValuePlaceholder(acct)}
                          dir={acct.accountType === "bank" && acct.bankIdentifierType === "iban" ? "ltr" : "rtl"}
                          className={acct.accountType === "bank" && acct.bankIdentifierType === "iban" ? "text-right" : ""}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {/* ملاحظات */}
              <div className="space-y-2">
                <Label htmlFor="notes">ملاحظات إضافية (اختياري)</Label>
                <Textarea id="notes" name="notes" className="min-h-[100px]" />
              </div>

              <div className="pt-4">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full md:w-auto"
                  disabled={createBeneficiary.isPending}
                >
                  {createBeneficiary.isPending ? "جاري الإرسال..." : "إرسال طلب التسجيل"}
                </Button>
              </div>

            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/inquiry.tsx`

```tsx
import { useState } from "react";
import { useLookupBeneficiary, getLookupBeneficiaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Search, ArrowRight } from "lucide-react";
import { Link } from "wouter";

export default function Inquiry() {
  const [nationalId, setNationalId] = useState("");
  const [searchedId, setSearchedId] = useState("");
  const queryClient = useQueryClient();

  const { data: beneficiary, isLoading, isError } = useLookupBeneficiary(
    { nationalId: searchedId },
    { query: { enabled: searchedId.length > 0, queryKey: getLookupBeneficiaryQueryKey({ nationalId: searchedId }) } }
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (nationalId.trim()) {
      setSearchedId(nationalId);
    }
  };

  const statusMap: Record<string, string> = {
    pending: "قيد المراجعة",
    approved: "مقبول",
    rejected: "مرفوض",
    active: "نشط"
  };

  const statusColorMap: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    active: "bg-blue-100 text-blue-800"
  };

  return (
    <div className="min-h-screen bg-gray-50 rtl p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowRight className="ml-2 h-4 w-4" />
              العودة للرئيسية
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">الاستعلام عن ملف مستفيد</h1>
          <p className="text-gray-500 mt-2">أدخل رقم الهوية لمعرفة حالة ملفك والمساعدات المستلمة</p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSearch} className="flex gap-4 items-end">
              <div className="flex-1 space-y-2">
                <Label htmlFor="nationalId">رقم الهوية</Label>
                <Input
                  id="nationalId"
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  placeholder="أدخل رقم الهوية المكون من 9 أرقام"
                  dir="ltr"
                  className="text-right"
                />
              </div>
              <Button type="submit" disabled={isLoading}>
                <Search className="ml-2 h-4 w-4" />
                بحث
              </Button>
            </form>
          </CardContent>
        </Card>

        {isLoading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-gray-500">جاري البحث...</p>
          </div>
        )}

        {isError && !isLoading && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6 text-center text-red-600">
              لم يتم العثور على ملف بهذا الرقم. يرجى التأكد من رقم الهوية أو تسجيل ملف جديد.
            </CardContent>
          </Card>
        )}

        {beneficiary && !isLoading && (
          <Card>
            <CardHeader>
              <CardTitle>نتيجة الاستعلام</CardTitle>
              <CardDescription>تم العثور على الملف بنجاح</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-500 mb-1">الاسم الرباعي</p>
                  <p className="font-semibold">{beneficiary.fullName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">رقم الملف</p>
                  <p className="font-semibold text-primary">{beneficiary.fileNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">الحي التابع لها</p>
                  <p className="font-semibold">{beneficiary.branchName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">حالة الملف</p>
                  <Badge variant="outline" className={statusColorMap[beneficiary.status] || ""}>
                    {statusMap[beneficiary.status] || beneficiary.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">عدد المساعدات المستلمة</p>
                  <p className="font-semibold">{beneficiary.assistanceCount}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">تاريخ آخر مساعدة</p>
                  <p className="font-semibold">
                    {beneficiary.lastAssistanceDate 
                      ? new Date(beneficiary.lastAssistanceDate).toLocaleDateString('ar-EG')
                      : "لا يوجد"
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/not-found.tsx`

```tsx
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h1 className="text-2xl font-bold text-gray-900">404 Page Not Found</h1>
          </div>

          <p className="mt-4 text-sm text-gray-600">
            Did you forget to add the page to the router?
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

```

### صفحات تسجيل الدخول (Login Pages)

#### `artifacts/charity-app/src/pages/admin-login.tsx`

```tsx
import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login({ username, password });
      toast({
        title: "تم تسجيل الدخول بنجاح",
        description: "مرحباً بك في لوحة الإدارة",
      });
      setLocation("/admin/dashboard");
    } catch (error) {
      toast({
        title: "خطأ في تسجيل الدخول",
        description: "يرجى التحقق من اسم المستخدم وكلمة المرور",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center rtl p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
            <ShieldCheck className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">تسجيل دخول الإدارة</CardTitle>
          <CardDescription>أدخل بيانات الاعتماد الخاصة بك للوصول إلى لوحة التحكم</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">اسم المستخدم</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                dir="ltr"
                className="text-right"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">كلمة المرور</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                dir="ltr"
                className="text-right"
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "جاري تسجيل الدخول..." : "دخول"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/branch-login.tsx`

```tsx
import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building } from "lucide-react";

export default function BranchLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login({ username, password });
      toast({
        title: "تم تسجيل الدخول بنجاح",
        description: "مرحباً بك في لوحة تحكم الحي",
      });
      setLocation("/branch/dashboard");
    } catch (error) {
      toast({
        title: "خطأ في تسجيل الدخول",
        description: "يرجى التحقق من اسم المستخدم وكلمة المرور",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center rtl p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
            <Building className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">تسجيل دخول الحي</CardTitle>
          <CardDescription>أدخل بيانات الاعتماد الخاصة بالحي</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">اسم المستخدم</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                dir="ltr"
                className="text-right"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">كلمة المرور</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                dir="ltr"
                className="text-right"
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "جاري تسجيل الدخول..." : "دخول"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

```

### لوحة الإدارة (Admin Pages)

#### `artifacts/charity-app/src/pages/admin/dashboard.tsx`

```tsx
import { useGetDashboardStats, useGetBranchStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Building, HeartHandshake, MessageSquare, Clock, CheckCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: branchStats, isLoading: branchesLoading } = useGetBranchStats();

  if (statsLoading || branchesLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">نظرة عامة</h2>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي المستفيدين</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalBeneficiaries || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الأحياء</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalBranches || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي المساعدات</CardTitle>
            <HeartHandshake className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalAssistances || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الشكاوى</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalComplaints || 0}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-yellow-50 border-yellow-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-yellow-800">ملفات قيد المراجعة</CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-900">{stats?.pendingFiles || 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-800">ملفات نشطة</CardTitle>
            <CheckCircle className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900">{stats?.activeFiles || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="col-span-4">
        <CardHeader>
          <CardTitle>إحصائيات الأحياء</CardTitle>
        </CardHeader>
        <CardContent className="pl-2">
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchStats || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis 
                  dataKey="branchName" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'currentColor' }}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'currentColor' }}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: 'currentColor' }}
                  labelStyle={{ color: 'currentColor', fontWeight: 'bold', marginBottom: '8px' }}
                />
                <Bar 
                  dataKey="count" 
                  name="المستفيدين"
                  fill="hsl(var(--primary))" 
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/admin/beneficiaries.tsx`

```tsx
import { useState } from "react";
import { useListBeneficiaries, useUpdateBeneficiary, useDeleteBeneficiary, getListBeneficiariesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Eye, Trash2, ChevronRight, ChevronLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BRANCHES = [
  { id: 1, name: "حي الزهور" },
  { id: 2, name: "حي النصر والفاروق" },
  { id: 3, name: "حي النور والإيمان" },
  { id: 4, name: "حي أبو بكر" },
  { id: 5, name: "حي شهداء الشاطئ" },
  { id: 6, name: "حي أحمد ياسين" },
  { id: 7, name: "حي الساحل" },
];

const STATUS_MAP: Record<string, string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
  active: "نشط",
};

const STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  active: "bg-blue-100 text-blue-800",
};

export default function AdminBeneficiaries() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [socialStatusFilter, setSocialStatusFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const LIMIT = 100;

  const queryParams = {
    search: search || undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    socialStatus: socialStatusFilter !== "all" ? socialStatusFilter : undefined,
    branchId: branchFilter ?? undefined,
    page,
    limit: LIMIT,
  };

  const { data, isLoading } = useListBeneficiaries(queryParams);

  const queryClient = useQueryClient();
  const updateMutation = useUpdateBeneficiary();
  const deleteMutation = useDeleteBeneficiary();

  const totalPages = data ? Math.ceil(data.total / LIMIT) : 1;

  const handleStatusChange = async (id: number, newStatus: string) => {
    await updateMutation.mutateAsync({ id, data: { status: newStatus } });
    queryClient.invalidateQueries({ queryKey: getListBeneficiariesQueryKey() });
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`هل أنت متأكد من حذف ملف "${name}"؟`)) return;
    await deleteMutation.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListBeneficiariesQueryKey() });
    toast({ title: "تم حذف الملف بنجاح" });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">إدارة المستفيدين</h2>
        <Link href="/register">
          <Button>تسجيل مستفيد جديد</Button>
        </Link>
      </div>

      {/* Branch tabs */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={branchFilter === null ? "default" : "outline"}
          size="sm"
          onClick={() => { setBranchFilter(null); setPage(1); }}
        >
          جميع الأحياء
        </Button>
        {BRANCHES.map(b => (
          <Button
            key={b.id}
            variant={branchFilter === b.id ? "default" : "outline"}
            size="sm"
            onClick={() => { setBranchFilter(b.id); setPage(1); }}
          >
            {b.name}
          </Button>
        ))}
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالاسم أو الهوية أو الجوال أو رقم الملف..."
            className="pr-9"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="حالة الملف" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="pending">قيد المراجعة</SelectItem>
            <SelectItem value="approved">مقبول</SelectItem>
            <SelectItem value="active">نشط</SelectItem>
            <SelectItem value="rejected">مرفوض</SelectItem>
          </SelectContent>
        </Select>
        <Select value={socialStatusFilter} onValueChange={(v) => { setSocialStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="الحالة الاجتماعية" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="متزوج">متزوج</SelectItem>
            <SelectItem value="أعزب فوق 40 عام">أعزب فوق 40</SelectItem>
            <SelectItem value="مطلق">مطلق</SelectItem>
            <SelectItem value="أرملة">أرملة</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats bar */}
      <div className="text-sm text-gray-500">
        إجمالي النتائج: <span className="font-semibold text-gray-900">{data?.total ?? 0}</span> مستفيد
        {data && totalPages > 1 && (
          <span className="mr-3">— صفحة {page} من {totalPages}</span>
        )}
      </div>

      <div className="border rounded-md bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>رقم الملف</TableHead>
              <TableHead>الاسم الرباعي</TableHead>
              <TableHead>رقم الهوية</TableHead>
              <TableHead>رقم الجوال</TableHead>
              <TableHead>الحي</TableHead>
              <TableHead>الحالة الاجتماعية</TableHead>
              <TableHead>أفراد الأسرة</TableHead>
              <TableHead>حالة الملف</TableHead>
              <TableHead>الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : !data?.data?.length ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-gray-400">لا يوجد بيانات لعرضها</TableCell>
              </TableRow>
            ) : (
              data.data.map((b) => (
                <TableRow key={b.id} className="hover:bg-gray-50">
                  <TableCell className="font-mono text-sm">{b.fileNumber}</TableCell>
                  <TableCell className="font-medium">{b.fullName}</TableCell>
                  <TableCell dir="ltr" className="text-right text-sm">{b.nationalId}</TableCell>
                  <TableCell dir="ltr" className="text-right text-sm">{b.phone}</TableCell>
                  <TableCell className="text-sm">{b.branchName}</TableCell>
                  <TableCell className="text-sm">{b.socialStatus || '-'}</TableCell>
                  <TableCell className="text-center">{b.familyMembersCount ?? '-'}</TableCell>
                  <TableCell>
                    <Select
                      value={b.status}
                      onValueChange={(val) => handleStatusChange(b.id, val)}
                    >
                      <SelectTrigger className={`w-[130px] h-7 text-xs ${STATUS_COLOR[b.status]}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">قيد المراجعة</SelectItem>
                        <SelectItem value="approved">مقبول</SelectItem>
                        <SelectItem value="active">نشط</SelectItem>
                        <SelectItem value="rejected">مرفوض</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Link href={`/admin/beneficiary/${b.id}`}>
                        <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
                          <Eye className="h-3 w-3 ml-1" /> عرض
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-red-500 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleDelete(b.id, b.fullName)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            <ChevronRight className="h-4 w-4" />
            السابق
          </Button>
          <div className="flex items-center gap-1 text-sm">
            صفحة
            <Input
              type="number"
              min={1}
              max={totalPages}
              value={page}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 1 && v <= totalPages) setPage(v);
              }}
              className="w-16 h-8 text-center"
            />
            من {totalPages}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            التالي
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/admin/branches.tsx`

```tsx
import { useState } from "react";
import { useListBranches, useCreateBranch, getListBranchesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";

export default function AdminBranches() {
  const { data: branches, isLoading } = useListBranches();
  const createBranch = useCreateBranch();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      description: formData.get("description") as string,
    };
    
    await createBranch.mutateAsync({ data });
    queryClient.invalidateQueries({ queryKey: getListBranchesQueryKey() });
    setIsOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">إدارة الأحياء</h2>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="ml-2 h-4 w-4" />
              إضافة حي
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md text-right rtl">
            <DialogHeader>
              <DialogTitle>إضافة حي جديدة</DialogTitle>
              <DialogDescription>
                قم بإدخال بيانات الحي الجديدة.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">اسم الحي <span className="text-red-500">*</span></Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">وصف الحي</Label>
                <Input id="description" name="description" />
              </div>
              <Button type="submit" className="w-full" disabled={createBranch.isPending}>
                {createBranch.isPending ? "جاري الإضافة..." : "حفظ"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-md bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الرقم</TableHead>
              <TableHead>اسم الحي</TableHead>
              <TableHead>الوصف</TableHead>
              <TableHead>تاريخ الإنشاء</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : (branches || []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">لا يوجد بيانات لعرضها</TableCell>
              </TableRow>
            ) : (
              (branches || []).map((branch) => (
                <TableRow key={branch.id}>
                  <TableCell className="font-medium">{branch.id}</TableCell>
                  <TableCell>{branch.name}</TableCell>
                  <TableCell>{branch.description || "-"}</TableCell>
                  <TableCell>{new Date(branch.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/admin/users.tsx`

```tsx
import { useState } from "react";
import { useListUsers, useCreateUser, useListBranches, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AdminUsers() {
  const { data: users, isLoading } = useListUsers();
  const { data: branches } = useListBranches();
  const createUser = useCreateUser();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const role = formData.get("role") as 'admin' | 'branch_manager' | 'beneficiary';
    const branchIdStr = formData.get("branchId") as string;
    
    const data = {
      username: formData.get("username") as string,
      password: formData.get("password") as string,
      name: formData.get("name") as string,
      role: role,
      branchId: branchIdStr ? Number(branchIdStr) : null,
    };
    
    await createUser.mutateAsync({ data });
    queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
    setIsOpen(false);
  };

  const roleMap: Record<string, string> = {
    admin: "مدير نظام",
    branch_manager: "مدير حي",
    beneficiary: "مستفيد"
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">إدارة المستخدمين</h2>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="ml-2 h-4 w-4" />
              إضافة مستخدم
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md text-right rtl">
            <DialogHeader>
              <DialogTitle>إضافة مستخدم جديد</DialogTitle>
              <DialogDescription>
                قم بإدخال بيانات المستخدم الجديد.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">الاسم</Label>
                <Input id="name" name="name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">اسم المستخدم <span className="text-red-500">*</span></Label>
                <Input id="username" name="username" dir="ltr" className="text-right" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">كلمة المرور <span className="text-red-500">*</span></Label>
                <Input id="password" name="password" type="password" dir="ltr" className="text-right" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">الدور <span className="text-red-500">*</span></Label>
                <Select name="role" defaultValue="branch_manager" required>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">مدير نظام</SelectItem>
                    <SelectItem value="branch_manager">مدير حي</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="branchId">الحي (لمدراء الأحياء)</Label>
                <Select name="branchId">
                  <SelectTrigger><SelectValue placeholder="اختر الحي" /></SelectTrigger>
                  <SelectContent>
                    {(branches || []).map(branch => (
                      <SelectItem key={branch.id} value={branch.id.toString()}>{branch.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={createUser.isPending}>
                {createUser.isPending ? "جاري الإضافة..." : "حفظ"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-md bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الاسم</TableHead>
              <TableHead>اسم المستخدم</TableHead>
              <TableHead>الدور</TableHead>
              <TableHead>الحي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : (users || []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">لا يوجد بيانات لعرضها</TableCell>
              </TableRow>
            ) : (
              (users || []).map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name || "-"}</TableCell>
                  <TableCell dir="ltr" className="text-right">{user.username}</TableCell>
                  <TableCell>
                    <Badge variant={user.role === 'admin' ? 'default' : 'outline'}>
                      {roleMap[user.role] || user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.branchName || "-"}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/admin/complaints.tsx`

```tsx
import { useState } from "react";
import { useListComplaints, useUpdateComplaint, getListComplaintsQueryKey, useListBranches } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function AdminComplaints() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [branchFilter, setBranchFilter] = useState<string>("all");

  const queryParams = {
    status: statusFilter !== "all" ? statusFilter : undefined,
    branchId: branchFilter !== "all" ? Number(branchFilter) : undefined,
  };

  const { data: complaints, isLoading } = useListComplaints(queryParams);
  
  const { data: branches } = useListBranches();
  const updateComplaint = useUpdateComplaint();
  const queryClient = useQueryClient();

  const handleStatusChange = async (id: number, newStatus: 'new' | 'in_progress' | 'closed') => {
    await updateComplaint.mutateAsync({ id, data: { status: newStatus } });
    queryClient.invalidateQueries({ queryKey: getListComplaintsQueryKey() });
  };

  const statusMap: Record<string, string> = {
    new: "جديدة",
    in_progress: "قيد المعالجة",
    closed: "مغلقة"
  };

  const statusColorMap: Record<string, string> = {
    new: "bg-red-100 text-red-800",
    in_progress: "bg-yellow-100 text-yellow-800",
    closed: "bg-green-100 text-green-800"
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">الشكاوى والاستفسارات</h2>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="حالة الشكوى" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            <SelectItem value="new">جديدة</SelectItem>
            <SelectItem value="in_progress">قيد المعالجة</SelectItem>
            <SelectItem value="closed">مغلقة</SelectItem>
          </SelectContent>
        </Select>

        <Select value={branchFilter} onValueChange={setBranchFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="الحي" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الأحياء</SelectItem>
            {(branches || []).map(branch => (
              <SelectItem key={branch.id} value={branch.id.toString()}>{branch.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-md bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الرقم</TableHead>
              <TableHead>المستفيد</TableHead>
              <TableHead>الموضوع</TableHead>
              <TableHead>التاريخ</TableHead>
              <TableHead>الحالة</TableHead>
              <TableHead>تغيير الحالة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : (complaints || []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">لا يوجد شكاوى</TableCell>
              </TableRow>
            ) : (
              (complaints || []).map((complaint) => (
                <TableRow key={complaint.id}>
                  <TableCell className="font-medium">{complaint.id}</TableCell>
                  <TableCell>{complaint.beneficiaryName}</TableCell>
                  <TableCell>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="link" className="p-0 h-auto font-medium text-primary">
                          {complaint.title}
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-md text-right rtl">
                        <DialogHeader>
                          <DialogTitle>{complaint.title}</DialogTitle>
                          <DialogDescription>
                            مقدمة من: {complaint.beneficiaryName}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                          <p className="whitespace-pre-wrap text-sm text-gray-700 bg-gray-50 p-4 rounded-md border">
                            {complaint.body}
                          </p>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                  <TableCell>{new Date(complaint.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusColorMap[complaint.status]}>
                      {statusMap[complaint.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Select 
                      value={complaint.status} 
                      onValueChange={(val: 'new'|'in_progress'|'closed') => handleStatusChange(complaint.id, val)}
                    >
                      <SelectTrigger className="w-[130px] h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">جديدة</SelectItem>
                        <SelectItem value="in_progress">قيد المعالجة</SelectItem>
                        <SelectItem value="closed">مغلقة</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/admin/assistance-types.tsx`

```tsx
import { useState } from "react";
import { useListAssistanceTypes, useCreateAssistanceType, useDeleteAssistanceType, getListAssistanceTypesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";

export default function AdminAssistanceTypes() {
  const { data: assistanceTypes, isLoading } = useListAssistanceTypes();
  const createAssistanceType = useCreateAssistanceType();
  const deleteAssistanceType = useDeleteAssistanceType();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
    };
    
    await createAssistanceType.mutateAsync({ data });
    queryClient.invalidateQueries({ queryKey: getListAssistanceTypesQueryKey() });
    setIsOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm("هل أنت متأكد من حذف هذا النوع؟")) {
      await deleteAssistanceType.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListAssistanceTypesQueryKey() });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">أنواع المساعدات</h2>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="ml-2 h-4 w-4" />
              إضافة نوع
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md text-right rtl">
            <DialogHeader>
              <DialogTitle>إضافة نوع مساعدة جديد</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">اسم النوع <span className="text-red-500">*</span></Label>
                <Input id="name" name="name" required />
              </div>
              <Button type="submit" className="w-full" disabled={createAssistanceType.isPending}>
                {createAssistanceType.isPending ? "جاري الإضافة..." : "حفظ"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-md bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الرقم</TableHead>
              <TableHead>اسم النوع</TableHead>
              <TableHead>تاريخ الإضافة</TableHead>
              <TableHead>إجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : (assistanceTypes || []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">لا يوجد بيانات</TableCell>
              </TableRow>
            ) : (
              (assistanceTypes || []).map((type) => (
                <TableRow key={type.id}>
                  <TableCell className="font-medium">{type.id}</TableCell>
                  <TableCell>{type.name}</TableCell>
                  <TableCell>{new Date(type.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(type.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/admin/reports.tsx`

```tsx
import { useGetDashboardStats, useGetBranchStats, useGetSocialStats, useGetAssistanceStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Printer, Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function AdminReports() {
  const { data: dashboardStats, isLoading: dashboardLoading } = useGetDashboardStats();
  const { data: branchStats, isLoading: branchLoading } = useGetBranchStats();
  const { data: socialStats, isLoading: socialLoading } = useGetSocialStats();
  const { data: assistanceStats, isLoading: assistanceLoading } = useGetAssistanceStats();

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    // Simple CSV export for branch stats as an example
    if (!branchStats) return;
    
    const headers = ["الحي", "المستفيدين", "نشط", "قيد المراجعة"];
    const rows = branchStats.map(b => [
      b.branchName, 
      b.count, 
      b.activeCount || 0, 
      b.pendingCount || 0
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(r => r.join(","))
    ].join("\n");
    
    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "branch_stats.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (dashboardLoading || branchLoading || socialLoading || assistanceLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center print:hidden">
        <h2 className="text-2xl font-bold tracking-tight">التقارير والإحصائيات</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportCSV}>
            <Download className="ml-2 h-4 w-4" />
            تصدير CSV
          </Button>
          <Button onClick={handlePrint}>
            <Printer className="ml-2 h-4 w-4" />
            طباعة التقرير
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>المستفيدين حسب الحي</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchStats || []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="branchName" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip cursor={{fill: 'transparent'}} />
                  <Bar dataKey="count" name="المستفيدين" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>المساعدات حسب النوع</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={assistanceStats || []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="typeName" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip cursor={{fill: 'transparent'}} />
                  <Bar dataKey="count" name="عدد المساعدات" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1 md:col-span-2">
          <CardHeader>
            <CardTitle>المستفيدين حسب الحالة الاجتماعية</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={socialStats || []}
                    cx="50%"
                    cy="50%"
                    labelLine={true}
                    label={({name, percent}) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="count"
                    nameKey="socialStatus"
                  >
                    {socialStats?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

```

### لوحة الأحياء والملف المشترك (Branch & Shared Pages)

#### `artifacts/charity-app/src/pages/branch/dashboard.tsx`

```tsx
import { useState } from "react";
import { useListBeneficiaries, useUpdateBeneficiary, getListBeneficiariesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Eye, ChevronRight, ChevronLeft } from "lucide-react";

const STATUS_MAP: Record<string, string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
  active: "نشط",
};

const STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  active: "bg-blue-100 text-blue-800",
};

export default function BranchDashboard() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [socialStatusFilter, setSocialStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const LIMIT = 100;

  const queryParams = {
    search: search || undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    socialStatus: socialStatusFilter !== "all" ? socialStatusFilter : undefined,
    page,
    limit: LIMIT,
  };

  const { data, isLoading } = useListBeneficiaries(queryParams);

  const queryClient = useQueryClient();
  const updateMutation = useUpdateBeneficiary();

  const totalPages = data ? Math.ceil(data.total / LIMIT) : 1;

  const handleStatusChange = async (id: number, newStatus: string) => {
    await updateMutation.mutateAsync({ id, data: { status: newStatus } });
    queryClient.invalidateQueries({ queryKey: getListBeneficiariesQueryKey() });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">إدارة مستفيدي الحي</h2>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالاسم أو الهوية أو الجوال أو رقم الملف..."
            className="pr-9"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-[155px]">
            <SelectValue placeholder="حالة الملف" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="pending">قيد المراجعة</SelectItem>
            <SelectItem value="approved">مقبول</SelectItem>
            <SelectItem value="active">نشط</SelectItem>
            <SelectItem value="rejected">مرفوض</SelectItem>
          </SelectContent>
        </Select>
        <Select value={socialStatusFilter} onValueChange={(v) => { setSocialStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-[155px]">
            <SelectValue placeholder="الحالة الاجتماعية" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="متزوج">متزوج</SelectItem>
            <SelectItem value="أعزب فوق 40 عام">أعزب فوق 40</SelectItem>
            <SelectItem value="مطلق">مطلق</SelectItem>
            <SelectItem value="أرملة">أرملة</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="text-sm text-gray-500">
        إجمالي: <span className="font-semibold text-gray-900">{data?.total ?? 0}</span> مستفيد
        {data && totalPages > 1 && (
          <span className="mr-3">— صفحة {page} من {totalPages}</span>
        )}
      </div>

      <div className="border rounded-md bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>رقم الملف</TableHead>
              <TableHead>الاسم الرباعي</TableHead>
              <TableHead>رقم الهوية</TableHead>
              <TableHead>رقم الجوال</TableHead>
              <TableHead>الحالة الاجتماعية</TableHead>
              <TableHead>أفراد الأسرة</TableHead>
              <TableHead>الاستفادات</TableHead>
              <TableHead>حالة الملف</TableHead>
              <TableHead>الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : !data?.data?.length ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-gray-400">لا يوجد بيانات لعرضها</TableCell>
              </TableRow>
            ) : (
              data.data.map((b) => (
                <TableRow key={b.id} className="hover:bg-gray-50">
                  <TableCell className="font-mono text-sm">{b.fileNumber}</TableCell>
                  <TableCell className="font-medium">{b.fullName}</TableCell>
                  <TableCell dir="ltr" className="text-right text-sm">{b.nationalId}</TableCell>
                  <TableCell dir="ltr" className="text-right text-sm">{b.phone}</TableCell>
                  <TableCell className="text-sm">{b.socialStatus || '-'}</TableCell>
                  <TableCell className="text-center">{b.familyMembersCount ?? '-'}</TableCell>
                  <TableCell className="text-center">{b.assistanceCount}</TableCell>
                  <TableCell>
                    <Select
                      value={b.status}
                      onValueChange={(val) => handleStatusChange(b.id, val)}
                    >
                      <SelectTrigger className={`w-[130px] h-7 text-xs ${STATUS_COLOR[b.status]}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">قيد المراجعة</SelectItem>
                        <SelectItem value="approved">مقبول</SelectItem>
                        <SelectItem value="active">نشط</SelectItem>
                        <SelectItem value="rejected">مرفوض</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Link href={`/branch/beneficiary/${b.id}`}>
                      <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
                        <Eye className="h-3 w-3 ml-1" /> عرض
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            <ChevronRight className="h-4 w-4" />
            السابق
          </Button>
          <div className="flex items-center gap-1 text-sm">
            صفحة
            <Input
              type="number"
              min={1}
              max={totalPages}
              value={page}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 1 && v <= totalPages) setPage(v);
              }}
              className="w-16 h-8 text-center"
            />
            من {totalPages}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            التالي
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

```

#### `artifacts/charity-app/src/pages/shared/beneficiary-profile.tsx`

```tsx
import { useState } from "react";
import { useRoute } from "wouter";
import { 
  useGetBeneficiary, 
  useUpdateBeneficiary, 
  useListChildren, 
  useListPatients, 
  useListInjured, 
  useListAssistances, 
  useListComplaints, 
  useListNotes,
  useCreateNote,
  useCreateAssistance,
  useCreateChild,
  useCreatePatient,
  useCreateInjured,
  useCreateComplaint,
  useListAssistanceTypes,
  useListPaymentAccounts,
  getListNotesQueryKey,
  getListAssistancesQueryKey,
  getGetBeneficiaryQueryKey,
  getListChildrenQueryKey,
  getListPatientsQueryKey,
  getListInjuredQueryKey,
  getListComplaintsQueryKey,
  getListPaymentAccountsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText, User, Users, HeartPulse, Activity, Gift, MessageSquare, Plus, Pencil, Save, X, Wallet } from "lucide-react";

export default function BeneficiaryProfile() {
  const [isAdminMatch, adminParams] = useRoute("/admin/beneficiary/:id");
  const [, branchParams] = useRoute("/branch/beneficiary/:id");
  
  const idStr = adminParams?.id || branchParams?.id;
  const id = idStr ? parseInt(idStr, 10) : 0;
  const isAdmin = !!isAdminMatch;

  const queryClient = useQueryClient();
  
  const { data: beneficiary, isLoading } = useGetBeneficiary(id, { 
    query: { enabled: !!id, queryKey: getGetBeneficiaryQueryKey(id) } 
  });

  const { data: childrenData } = useListChildren({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListChildrenQueryKey({ beneficiaryId: id }) }
  });
  const { data: patientsData } = useListPatients({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListPatientsQueryKey({ beneficiaryId: id }) }
  });
  const { data: injuredData } = useListInjured({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListInjuredQueryKey({ beneficiaryId: id }) }
  });
  const { data: assistancesData } = useListAssistances({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListAssistancesQueryKey({ beneficiaryId: id }) }
  });
  const { data: complaintsData } = useListComplaints({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListComplaintsQueryKey({ beneficiaryId: id }) }
  });
  const { data: notesData } = useListNotes({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListNotesQueryKey({ beneficiaryId: id }) }
  });
  const { data: assistanceTypes } = useListAssistanceTypes();
  const { data: paymentAccountsData } = useListPaymentAccounts({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListPaymentAccountsQueryKey({ beneficiaryId: id }) }
  });

  const beneficiaryComplaints = complaintsData || [];

  const createNote = useCreateNote();
  const createAssistance = useCreateAssistance();
  const createChild = useCreateChild();
  const createPatient = useCreatePatient();
  const createInjured = useCreateInjured();
  const createComplaint = useCreateComplaint();
  const updateBeneficiary = useUpdateBeneficiary();

  const [noteContent, setNoteContent] = useState("");
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isAssistanceOpen, setIsAssistanceOpen] = useState(false);
  const [isChildOpen, setIsChildOpen] = useState(false);
  const [isPatientOpen, setIsPatientOpen] = useState(false);
  const [isInjuredOpen, setIsInjuredOpen] = useState(false);
  const [isComplaintOpen, setIsComplaintOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  if (isLoading || !beneficiary) {
    return <div className="text-center py-10">جاري التحميل...</div>;
  }

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    await createNote.mutateAsync({ data: { beneficiaryId: id, content: noteContent } });
    queryClient.invalidateQueries({ queryKey: getListNotesQueryKey({ beneficiaryId: id }) });
    setNoteContent("");
    setIsNoteOpen(false);
  };

  const handleAddAssistance = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const typeId = Number(formData.get("typeId"));
    const value = formData.get("value") as string;
    const date = formData.get("date") as string;
    await createAssistance.mutateAsync({ 
      data: { beneficiaryId: id, typeId, value, date, donorOrg: "", notes: "" } 
    });
    queryClient.invalidateQueries({ queryKey: getListAssistancesQueryKey({ beneficiaryId: id }) });
    queryClient.invalidateQueries({ queryKey: getGetBeneficiaryQueryKey(id) });
    setIsAssistanceOpen(false);
  };

  const handleAddChild = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await createChild.mutateAsync({ 
      data: { 
        beneficiaryId: id, 
        name: formData.get("name") as string,
        nationalId: formData.get("nationalId") as string,
        dateOfBirth: formData.get("dateOfBirth") as string
      } 
    });
    queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey({ beneficiaryId: id }) });
    setIsChildOpen(false);
    (e.target as HTMLFormElement).reset();
  };

  const handleAddPatient = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await createPatient.mutateAsync({ 
      data: { 
        beneficiaryId: id, 
        name: formData.get("name") as string,
        condition: formData.get("condition") as string,
        needs: formData.get("needs") as string
      } 
    });
    queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey({ beneficiaryId: id }) });
    setIsPatientOpen(false);
    (e.target as HTMLFormElement).reset();
  };

  const handleAddInjured = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await createInjured.mutateAsync({ 
      data: { 
        beneficiaryId: id, 
        name: formData.get("name") as string,
        injuryType: formData.get("injuryType") as string,
        injuryDate: formData.get("injuryDate") as string
      } 
    });
    queryClient.invalidateQueries({ queryKey: getListInjuredQueryKey({ beneficiaryId: id }) });
    setIsInjuredOpen(false);
    (e.target as HTMLFormElement).reset();
  };

  const handleAddComplaint = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await createComplaint.mutateAsync({ 
      data: { 
        beneficiaryId: id, 
        title: formData.get("title") as string,
        body: formData.get("body") as string
      } 
    });
    queryClient.invalidateQueries({ queryKey: getListComplaintsQueryKey() });
    setIsComplaintOpen(false);
    (e.target as HTMLFormElement).reset();
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: Record<string, unknown> = {};
    formData.forEach((value, key) => {
      if (value !== "") data[key] = value;
    });
    if (data.familyMembersCount) data.familyMembersCount = Number(data.familyMembersCount);
    await updateBeneficiary.mutateAsync({ id, data });
    queryClient.invalidateQueries({ queryKey: getGetBeneficiaryQueryKey(id) });
    setIsEditOpen(false);
  };

  const statusMap: Record<string, string> = {
    pending: "قيد المراجعة",
    approved: "مقبول",
    rejected: "مرفوض",
    active: "نشط"
  };

  const complaintStatusMap: Record<string, string> = {
    new: "جديدة",
    in_progress: "قيد المعالجة",
    closed: "مغلقة"
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{beneficiary.fullName}</h2>
          <div className="flex items-center gap-3 mt-2 text-sm text-gray-500">
            <Badge variant="outline" className="text-primary border-primary">ملف رقم: {beneficiary.fileNumber}</Badge>
            <span>الهوية: <span dir="ltr">{beneficiary.nationalId}</span></span>
            <Badge>{statusMap[beneficiary.status]}</Badge>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
            <DialogTrigger asChild>
              <Button variant="outline"><Pencil className="ml-2 h-4 w-4" /> تعديل البيانات</Button>
            </DialogTrigger>
            <DialogContent className="rtl max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>تعديل بيانات المستفيد</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>الاسم الرباعي</Label>
                    <Input name="fullName" defaultValue={beneficiary.fullName} />
                  </div>
                  <div className="space-y-2">
                    <Label>رقم الجوال</Label>
                    <Input name="phone" defaultValue={beneficiary.phone || ""} dir="ltr" className="text-right" />
                  </div>
                  <div className="space-y-2">
                    <Label>تاريخ الميلاد</Label>
                    <Input name="dateOfBirth" type="date" defaultValue={beneficiary.dateOfBirth || ""} />
                  </div>
                  <div className="space-y-2">
                    <Label>الجنس</Label>
                    <Select name="gender" defaultValue={beneficiary.gender || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر الجنس" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ذكر">ذكر</SelectItem>
                        <SelectItem value="أنثى">أنثى</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>الحالة الاجتماعية</Label>
                    <Select name="socialStatus" defaultValue={beneficiary.socialStatus || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="متزوج">متزوج</SelectItem>
                        <SelectItem value="أعزب فوق 40 عام">أعزب فوق 40</SelectItem>
                        <SelectItem value="مطلق">مطلق</SelectItem>
                        <SelectItem value="أرملة">أرملة</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>عدد أفراد الأسرة</Label>
                    <Input name="familyMembersCount" type="number" min={1} defaultValue={beneficiary.familyMembersCount || ""} />
                  </div>
                  <div className="space-y-2">
                    <Label>حالة النزوح</Label>
                    <Select name="residencyStatus" defaultValue={beneficiary.residencyStatus || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="نازح">نازح</SelectItem>
                        <SelectItem value="مقيم">مقيم</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>المنطقة الأصلية</Label>
                    <Select name="originalArea" defaultValue={beneficiary.originalArea || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="غرب غزة">غرب غزة</SelectItem>
                        <SelectItem value="شمال غزة">شمال غزة</SelectItem>
                        <SelectItem value="شرق غزة">شرق غزة</SelectItem>
                        <SelectItem value="جنوب غزة">جنوب غزة</SelectItem>
                        <SelectItem value="جنوب القطاع">جنوب القطاع</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>نوع السكن</Label>
                    <Select name="housingType" defaultValue={beneficiary.housingType || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ملك">ملك</SelectItem>
                        <SelectItem value="إيجار">إيجار</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>حالة تضرر المنزل</Label>
                    <Select name="propertyDamage" defaultValue={beneficiary.propertyDamage || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ضرر كلي">ضرر كلي</SelectItem>
                        <SelectItem value="ضرر جزئي">ضرر جزئي</SelectItem>
                        <SelectItem value="لا يوجد">لا يوجد</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {isAdmin && (
                    <div className="space-y-2">
                      <Label>حالة الملف</Label>
                      <Select name="status" defaultValue={beneficiary.status}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">قيد المراجعة</SelectItem>
                          <SelectItem value="approved">مقبول</SelectItem>
                          <SelectItem value="active">نشط</SelectItem>
                          <SelectItem value="rejected">مرفوض</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="col-span-2 space-y-2">
                    <Label>العنوان الأصلي</Label>
                    <Input name="originalAddress" defaultValue={beneficiary.originalAddress || ""} />
                  </div>
                </div>
                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3">بيانات الزوج/ة</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>اسم الزوج/ة</Label>
                      <Input name="spouseName" defaultValue={beneficiary.spouseName || ""} />
                    </div>
                    <div className="space-y-2">
                      <Label>رقم هوية الزوج/ة</Label>
                      <Input name="spouseNationalId" defaultValue={beneficiary.spouseNationalId || ""} dir="ltr" className="text-right" />
                    </div>
                    <div className="space-y-2">
                      <Label>تاريخ ميلاد الزوج/ة</Label>
                      <Input name="spouseDateOfBirth" type="date" defaultValue={beneficiary.spouseDateOfBirth || ""} />
                    </div>
                    <div className="space-y-2">
                      <Label>جوال الزوج/ة</Label>
                      <Input name="spousePhone" defaultValue={beneficiary.spousePhone || ""} dir="ltr" className="text-right" />
                    </div>
                  </div>
                </div>
                <div className="border-t pt-4 space-y-2">
                  <Label>ملاحظات</Label>
                  <Textarea name="notes" defaultValue={beneficiary.notes || ""} />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" disabled={updateBeneficiary.isPending}>
                    <Save className="ml-2 h-4 w-4" /> حفظ التعديلات
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
                    <X className="ml-2 h-4 w-4" /> إلغاء
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={isAssistanceOpen} onOpenChange={setIsAssistanceOpen}>
            <DialogTrigger asChild>
              <Button><Gift className="ml-2 h-4 w-4" /> صرف مساعدة</Button>
            </DialogTrigger>
            <DialogContent className="rtl">
              <DialogHeader>
                <DialogTitle>صرف مساعدة جديدة</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddAssistance} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>نوع المساعدة</Label>
                  <Select name="typeId" required>
                    <SelectTrigger><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                    <SelectContent>
                      {(assistanceTypes || []).map(t => (
                        <SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>القيمة / التفاصيل</Label>
                  <Input name="value" />
                </div>
                <div className="space-y-2">
                  <Label>التاريخ</Label>
                  <Input name="date" type="date" required defaultValue={new Date().toISOString().split('T')[0]} />
                </div>
                <Button type="submit" className="w-full" disabled={createAssistance.isPending}>حفظ</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="personal" className="w-full" dir="rtl">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="personal"><User className="ml-2 h-4 w-4"/>البيانات الشخصية</TabsTrigger>
          <TabsTrigger value="family"><Users className="ml-2 h-4 w-4"/>بيانات الأسرة</TabsTrigger>
          <TabsTrigger value="children"><Users className="ml-2 h-4 w-4"/>الأطفال</TabsTrigger>
          <TabsTrigger value="patients"><HeartPulse className="ml-2 h-4 w-4"/>المرضى</TabsTrigger>
          <TabsTrigger value="injured"><Activity className="ml-2 h-4 w-4"/>الجرحى</TabsTrigger>
          <TabsTrigger value="assistances"><Gift className="ml-2 h-4 w-4"/>الاستفادات</TabsTrigger>
          <TabsTrigger value="accounts"><Wallet className="ml-2 h-4 w-4"/>حسابات الاستلام</TabsTrigger>
          <TabsTrigger value="complaints"><MessageSquare className="ml-2 h-4 w-4"/>الشكاوى</TabsTrigger>
          <TabsTrigger value="notes"><FileText className="ml-2 h-4 w-4"/>الملاحظات</TabsTrigger>
        </TabsList>
        
        <TabsContent value="personal" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>البيانات الشخصية</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-sm text-gray-500">الجوال</p>
                  <p className="font-medium" dir="ltr">{beneficiary.phone}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">تاريخ الميلاد</p>
                  <p className="font-medium">{beneficiary.dateOfBirth || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">الجنس</p>
                  <p className="font-medium">{beneficiary.gender || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">الحالة الاجتماعية</p>
                  <p className="font-medium">{beneficiary.socialStatus || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">حالة النزوح</p>
                  <p className="font-medium">{beneficiary.residencyStatus || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">المنطقة الأصلية</p>
                  <p className="font-medium">{beneficiary.originalArea || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">الحي الحالي</p>
                  <p className="font-medium">{beneficiary.currentNeighborhood || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">نوع السكن</p>
                  <p className="font-medium">{beneficiary.housingType || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">حالة تضرر المنزل</p>
                  <p className="font-medium">{beneficiary.propertyDamage || '-'}</p>
                </div>
                <div className="col-span-3">
                  <p className="text-sm text-gray-500">العنوان الأصلي</p>
                  <p className="font-medium">{beneficiary.originalAddress || '-'}</p>
                </div>
                {beneficiary.notes && (
                  <div className="col-span-3">
                    <p className="text-sm text-gray-500">ملاحظات</p>
                    <p className="font-medium whitespace-pre-wrap">{beneficiary.notes}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="family" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>بيانات الأسرة</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-500">عدد أفراد الأسرة</p>
                  <p className="font-medium">{beneficiary.familyMembersCount || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">اسم الزوج/ة</p>
                  <p className="font-medium">{beneficiary.spouseName || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">رقم هوية الزوج/ة</p>
                  <p className="font-medium" dir="ltr">{beneficiary.spouseNationalId || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">تاريخ ميلاد الزوج/ة</p>
                  <p className="font-medium">{beneficiary.spouseDateOfBirth || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">جوال الزوج/ة</p>
                  <p className="font-medium" dir="ltr">{beneficiary.spousePhone || '-'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="children" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle>الأطفال</CardTitle>
                <CardDescription>قائمة بالأطفال دون سن 15 عاماً ({(childrenData || []).length})</CardDescription>
              </div>
              <Dialog open={isChildOpen} onOpenChange={setIsChildOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> إضافة طفل</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>إضافة طفل جديد</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddChild} className="space-y-4 pt-4">
                    <div className="space-y-2"><Label>الاسم</Label><Input name="name" required /></div>
                    <div className="space-y-2"><Label>رقم الهوية</Label><Input name="nationalId" dir="ltr" /></div>
                    <div className="space-y-2"><Label>تاريخ الميلاد</Label><Input name="dateOfBirth" type="date" /></div>
                    <Button type="submit" disabled={createChild.isPending}>حفظ</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>الاسم</TableHead><TableHead>رقم الهوية</TableHead><TableHead>تاريخ الميلاد</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {(childrenData || []).map(child => (
                    <TableRow key={child.id}>
                      <TableCell>{child.name}</TableCell>
                      <TableCell dir="ltr" className="text-right">{child.nationalId || '-'}</TableCell>
                      <TableCell>{child.dateOfBirth || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {(!childrenData || childrenData.length === 0) && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد أطفال مسجلين</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="patients" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle>المرضى</CardTitle>
                <CardDescription>{(patientsData || []).length} مريض مسجل</CardDescription>
              </div>
              <Dialog open={isPatientOpen} onOpenChange={setIsPatientOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> إضافة مريض</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>إضافة مريض جديد</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddPatient} className="space-y-4 pt-4">
                    <div className="space-y-2"><Label>الاسم</Label><Input name="name" required /></div>
                    <div className="space-y-2"><Label>الحالة المرضية</Label><Input name="condition" /></div>
                    <div className="space-y-2"><Label>الاحتياجات</Label><Input name="needs" /></div>
                    <Button type="submit" disabled={createPatient.isPending}>حفظ</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>الاسم</TableHead><TableHead>الحالة المرضية</TableHead><TableHead>الاحتياجات</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {(patientsData || []).map(patient => (
                    <TableRow key={patient.id}>
                      <TableCell>{patient.name}</TableCell>
                      <TableCell>{patient.condition || '-'}</TableCell>
                      <TableCell>{patient.needs || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {(!patientsData || patientsData.length === 0) && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد مرضى مسجلين</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="injured" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle>الجرحى</CardTitle>
                <CardDescription>{(injuredData || []).length} جريح مسجل</CardDescription>
              </div>
              <Dialog open={isInjuredOpen} onOpenChange={setIsInjuredOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> إضافة جريح</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>إضافة جريح جديد</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddInjured} className="space-y-4 pt-4">
                    <div className="space-y-2"><Label>الاسم</Label><Input name="name" required /></div>
                    <div className="space-y-2"><Label>نوع الإصابة</Label><Input name="injuryType" /></div>
                    <div className="space-y-2"><Label>تاريخ الإصابة</Label><Input name="injuryDate" type="date" /></div>
                    <Button type="submit" disabled={createInjured.isPending}>حفظ</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>الاسم</TableHead><TableHead>نوع الإصابة</TableHead><TableHead>تاريخ الإصابة</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {(injuredData || []).map(inj => (
                    <TableRow key={inj.id}>
                      <TableCell>{inj.name}</TableCell>
                      <TableCell>{inj.injuryType || '-'}</TableCell>
                      <TableCell>{inj.injuryDate || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {(!injuredData || injuredData.length === 0) && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد جرحى مسجلين</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assistances" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>سجل الاستفادات</CardTitle>
              <CardDescription>إجمالي المساعدات: {beneficiary.assistanceCount}</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>نوع المساعدة</TableHead>
                    <TableHead>القيمة</TableHead>
                    <TableHead>التاريخ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(assistancesData || []).map((ast) => (
                    <TableRow key={ast.id}>
                      <TableCell>{ast.typeName}</TableCell>
                      <TableCell>{ast.value || '-'}</TableCell>
                      <TableCell>{new Date(ast.date).toLocaleDateString('ar-EG')}</TableCell>
                    </TableRow>
                  ))}
                  {(!assistancesData || assistancesData.length === 0) && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد استفادات مسجلة</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="accounts" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>حسابات استلام المساعدات</CardTitle>
              <CardDescription>الحسابات البنكية والمحافظ الإلكترونية التي أضافها المستفيد</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>نوع الحساب</TableHead>
                    <TableHead>طريقة الإدخال</TableHead>
                    <TableHead>البيانات</TableHead>
                    <TableHead>تاريخ الإضافة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(paymentAccountsData || []).map((acc) => {
                    const typeLabel: Record<string, string> = { bank: "بنك", paypal: "محفظة باي بال", jawwal_pay: "محفظة جوال بي" };
                    const idLabel: Record<string, string> = { mobile: "رقم الجوال", iban: "رقم الآيبان" };
                    return (
                      <TableRow key={acc.id}>
                        <TableCell>{typeLabel[acc.accountType] || acc.accountType}</TableCell>
                        <TableCell>{acc.bankIdentifierType ? (idLabel[acc.bankIdentifierType] || acc.bankIdentifierType) : '-'}</TableCell>
                        <TableCell dir="ltr" className="text-right">{acc.accountValue}</TableCell>
                        <TableCell>{new Date(acc.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                      </TableRow>
                    );
                  })}
                  {(!paymentAccountsData || paymentAccountsData.length === 0) && (
                    <TableRow><TableCell colSpan={4} className="text-center py-4">لا يوجد حسابات مسجلة</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="complaints" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle>الشكاوى</CardTitle>
                <CardDescription>{beneficiaryComplaints.length} شكوى</CardDescription>
              </div>
              <Dialog open={isComplaintOpen} onOpenChange={setIsComplaintOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> تقديم شكوى</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>تقديم شكوى أو استفسار</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddComplaint} className="space-y-4 pt-4">
                    <div className="space-y-2"><Label>العنوان</Label><Input name="title" required /></div>
                    <div className="space-y-2"><Label>التفاصيل</Label><Textarea name="body" required /></div>
                    <Button type="submit" disabled={createComplaint.isPending}>إرسال الشكوى</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>العنوان</TableHead><TableHead>التاريخ</TableHead><TableHead>الحالة</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {beneficiaryComplaints.map(comp => (
                    <TableRow key={comp.id}>
                      <TableCell className="font-medium">{comp.title}</TableCell>
                      <TableCell>{new Date(comp.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                      <TableCell><Badge variant="outline">{complaintStatusMap[comp.status] || comp.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                  {beneficiaryComplaints.length === 0 && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد شكاوى</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes" className="mt-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">ملاحظات الإدارة والحي</h3>
              <Dialog open={isNoteOpen} onOpenChange={setIsNoteOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> إضافة ملاحظة</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>ملاحظة جديدة</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddNote} className="space-y-4 pt-4">
                    <Textarea 
                      value={noteContent} 
                      onChange={e => setNoteContent(e.target.value)} 
                      placeholder="اكتب ملاحظتك هنا..."
                      required
                    />
                    <Button type="submit" disabled={createNote.isPending}>حفظ</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            <div className="space-y-4">
              {(notesData || []).map(note => (
                <Card key={note.id}>
                  <CardContent className="pt-6">
                    <p className="whitespace-pre-wrap">{note.content}</p>
                    <div className="mt-4 flex justify-between text-xs text-gray-400">
                      <span>بواسطة: {note.authorName}</span>
                      <span>{new Date(note.createdAt).toLocaleString('ar-EG')}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!notesData || notesData.length === 0) && (
                <Card><CardContent className="py-8 text-center text-gray-500">لا يوجد ملاحظات</CardContent></Card>
              )}
            </div>
          </div>
        </TabsContent>
        
      </Tabs>
    </div>
  );
}

```
