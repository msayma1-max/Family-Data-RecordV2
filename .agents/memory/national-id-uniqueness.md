---
name: National ID uniqueness (one beneficiary per ID)
description: How "one national ID = one beneficiary across all portals and branches" is enforced in charity-app.
---

A national ID may have only ONE beneficiary record on the whole site — it cannot be registered in both the neighborhood portal (`/register`) and the shelter/camp portal (`/register-shelter`), nor in two branches.

**Why:** product requirement — a person registers once; dual/branch-split registration is not allowed.

**How it is enforced (all layers):**
- Both public portals POST to the SAME public `POST /beneficiaries`. Do NOT add a separate shelter beneficiary table/endpoint — that would break the single-record guarantee.
- `beneficiaries.national_id` is `NOT NULL UNIQUE` (constraint `beneficiaries_national_id_unique`) — the real guarantee, race-proof.
- The handler pre-checks for an existing national_id (400 "رقم الهوية مسجل مسبقاً في النظام") AND wraps the insert transaction in try/catch mapping Postgres unique violations (`code 23505`) **by constraint name**: `national_id` → 400 duplicate message; `file_number` → 409 retryable ("تعذّر إنشاء الملف، يرجى المحاولة مرة أخرى"). Never let a unique violation surface as a raw 500, and never map ALL 23505s to the duplicate-ID message.
- `national_id` is `.trim()`-ed server-side before the lookup/insert so whitespace variants ("  123  ") don't bypass uniqueness.
- Frontend `register.tsx` surfaces `ApiError.data?.error` in the toast so the user sees the real reason, not a generic message.
