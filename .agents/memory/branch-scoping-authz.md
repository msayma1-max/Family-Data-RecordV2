---
name: Branch-scoping authorization rule
description: Any staff-facing endpoint that returns or mutates beneficiary-linked data must enforce branch ownership for branch managers.
---

Every authenticated (staff) endpoint that reads or mutates data tied to a beneficiary must enforce branch scoping, not just `requireAuth`.

**Rule:** admins (`role === "admin"`) may act on any branch; a branch manager may only act when `user.branchId === beneficiary.branchId`. Otherwise return 403. Resolve the beneficiary's branch first (by id, or by joining the sub-resource → beneficiary), then check. For list-by-beneficiaryId endpoints, look up the beneficiary's branch before returning rows.

**Why:** without this check, a branch manager can read/modify/delete another branch's data by guessing IDs (IDOR/broken access control). This has been flagged twice by code review — once on `GET/PATCH/DELETE /beneficiaries/:id` + transfer, and again on the payment-account routes. The app's whole model is that branch managers are scoped to their own branch.

**How to apply:** when adding any new staff route under a beneficiary (notes, assistances, children, patients, injured, payment-accounts, etc.), copy the `canAccessBranch(user, branchId)` helper pattern and gate every read/write. The `req.user` object carries `{ role, branchId }`. Public endpoints (lookup, register, complaint submit, add payment account by national ID) are intentionally unauthenticated and exempt.
