---
name: API hooks return shape
description: Codegen hooks for list endpoints return arrays directly, not { data: [...] } wrapper objects.
---

Orval codegen generates list hooks that return the raw array, not a paginated wrapper object.

Examples: `useListChildren`, `useListPatients`, `useListInjured`, `useListAssistances`, `useListComplaints`, `useListNotes`, `useListAssistanceTypes`, `useListBranches`, `useListUsers` — all return `T[]` directly.

Exception: `useListBeneficiaries` returns `BeneficiaryListResponse` (has `.data`, `.total`, `.page`, `.limit`).

**Why:** The OpenAPI spec defines beneficiary list with pagination schema `BeneficiaryListResponse`, while all other list endpoints return plain arrays.

**How to apply:** Use `(data || []).map(...)` pattern, not `data?.data?.map(...)`. Also check empty with `(data || []).length === 0`.
