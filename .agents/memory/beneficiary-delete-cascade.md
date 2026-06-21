---
name: Beneficiary delete cascade
description: Deleting a beneficiary must remove all dependent rows first — no ON DELETE CASCADE exists on the FKs.
---

# Beneficiary delete must cascade manually

All child tables referencing `beneficiaries.id` (assistances, children, patients, injured, payment_accounts, complaints, notes, transfer_requests) declare the FK with **no `onDelete: "cascade"`**. A plain `DELETE FROM beneficiaries` therefore throws a Postgres FK violation → 500 whenever the beneficiary has any related rows.

**Rule:** the DELETE /beneficiaries/:id handler deletes every dependent table by `beneficiaryId` inside a single `db.transaction`, then deletes the beneficiary row last.

**Why:** branch managers reported a 500 (perceived as an error) when deleting a case that had assistances/children/transfer requests. Chosen the in-transaction manual delete over adding `ON DELETE CASCADE` because it needs no schema migration and works against the already-published production DB immediately.

**How to apply:** whenever a NEW table is added that references `beneficiaries.id`, add a matching `tx.delete(...)` line to the beneficiary DELETE handler (or it will silently start 500ing deletes again). Same pattern applies if other parent entities (e.g. branches) ever gain a delete endpoint.
