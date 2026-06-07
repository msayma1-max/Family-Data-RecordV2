---
name: Drizzle array IN clause
description: Why raw `sql` ANY() with a JS array silently breaks, and what to use instead
---

Never build an IN/ANY filter as raw SQL with a JS array bound as a single param,
e.g. `where(sql\`${col} = ANY(${jsArray})\`)`. Drizzle binds the whole array as
one positional param, producing `ANY(($1))`, and node-postgres throws a runtime
"Failed query" 500 — there is no compile-time error, so typecheck passes and the
break only shows up at request time.

**Use** `inArray(col, jsArray)` from `drizzle-orm` instead. Guard empty arrays
(`arr.length > 0 ? ... : []`) because an empty `IN ()` is also invalid, and filter
out nulls when the column is nullable.

**Why:** A branch-manager dashboard showed zero beneficiaries because the list
endpoint 500'd on the branch-name hydration query. The frontend rendered the
error as an empty "no data" table, which looked like an auth/scoping bug but was a
DB bind failure.

**How to apply:** Any time you map row ids into a follow-up bulk query
(branch names, counts, last-aid lookups, etc.), reach for `inArray`, not `ANY`.
