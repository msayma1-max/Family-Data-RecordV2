---
name: Logout mutation
description: useLogout mutateAsync takes no arguments.
---

`logoutMutation.mutateAsync()` — call with no arguments.

Do NOT pass `{}` — it causes TS2345 error.

**Why:** The logout endpoint has no request body, so the generated mutation type signature is `() => Promise<void>`.
