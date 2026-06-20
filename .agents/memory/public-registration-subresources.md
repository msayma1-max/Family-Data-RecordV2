---
name: Public registration sub-resource persistence
description: How injured/children/patients/payment from the public charity-app registration forms are persisted.
---

The public registration forms (`/register` and `/register-shelter` in charity-app) submit ONE payload to the public `POST /beneficiaries`. That handler accepts optional nested arrays — `children`, `patients`, `injured`, `paymentAccounts` (defined as `*Registration` schemas in openapi.yaml, with no beneficiaryId/nationalId) — and inserts them in the SAME `db.transaction` as the beneficiary, so a public registration persists in full or rolls back together.

The granular `POST /children|/patients|/injured|/payment-accounts` routes remain `requireAuth` (staff editing an existing file). Do NOT make them public.

**Why:** earlier the public form created the beneficiary publicly but posted sub-resources to those auth-gated routes via `Promise.allSettled`, so they silently 401'd (data loss) while the form still showed success.
**How to apply:** to add a new sub-resource field to the public registration, add it to the relevant `*Registration` schema + the nested insert in the POST /beneficiaries transaction, and send it inside the single createBeneficiary payload (never a separate mutateAsync). The server bounds each nested array (`MAX_NESTED`) and enforces the bank→bankIdentifierType invariant.
