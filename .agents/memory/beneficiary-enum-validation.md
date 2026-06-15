---
name: Beneficiary enum-like fields have no DB/Zod enforcement
description: Bulk-write paths (e.g. Excel import) must validate enum/date/number fields explicitly; nothing else does.
---

The beneficiary "enum-like" fields (gender, socialStatus, residencyStatus, housingType, propertyDamage, originalArea) are plain `text` columns, and dateOfBirth/spouseDateOfBirth are `text` too. familyMembersCount is a bare `integer`. There is **no** DB constraint and **no** Zod enum: the manual create path uses `createInsertSchema`, which accepts any string/number.

**Why:** The allowed values exist only as (a) comments in `lib/db/src/schema/beneficiaries.ts` and (b) the `<Select>` options in the registration form. The normal UI can't produce bad values because it uses dropdowns/date inputs, so the looseness is invisible until a non-UI write path appears.

**How to apply:** Any bulk or programmatic write path (Excel import, scripts, public endpoints) MUST validate these fields against the allowed sets / date format / numeric range itself, or it will silently persist inconsistent data that breaks the filters, reports, and dropdowns that assume those exact values. Prefer per-row validation that returns row-level errors (partial success) over a blanket Zod enum that rejects the whole batch. The import route in `artifacts/api-server/src/routes/beneficiaries.ts` is the reference implementation (`validateImportRowFields`).
