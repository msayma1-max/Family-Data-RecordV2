---
name: Public registration sub-resource persistence
description: Why injured/children/patients/payment entered on the public charity-app registration forms can silently fail to save.
---

The public registration forms (`/register` and `/register-shelter` in charity-app) create the beneficiary via the PUBLIC `POST /beneficiaries`, but create children/patients/injured/payment-accounts via the SEPARATE `POST /children|/patients|/injured` (+ payment-accounts) routes, which are all `requireAuth`. Unauthenticated public registrants therefore get 401 on those sub-resource calls.

The frontend wraps those sub-resource creates in `Promise.allSettled`, so the 401s are swallowed and the form still shows success — silent data loss for public registrations. The staff beneficiary-profile path works because it is authenticated.

**Why:** matters whenever adding/relying on fields in the injured/children/patients/payment sections of the public registration form — the UI can capture data that never persists.
**How to apply:** to make public sub-resources persist, either accept nested arrays in the public `POST /beneficiaries` handler (preferred; keeps granular routes auth-protected) or expose public variants. Don't assume the public form saves these today.
