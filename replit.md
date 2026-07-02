# نظام إدارة مؤسسة خيرية

منصة ويب متكاملة لإدارة مؤسسة خيرية تشمل تسجيل المستفيدين وإدارة الشعب والمساعدات والشكاوى والتقارير.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/charity-app run dev` — run the frontend (port 22665)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + cookie-parser (session auth)
- DB: PostgreSQL + Drizzle ORM
- Frontend: React + Vite + shadcn/ui + Tailwind CSS (RTL Arabic, Cairo font)
- Charts: Recharts
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth)
- `lib/db/src/schema/` — Drizzle table definitions (branches, users, beneficiaries, assistances, complaints, notes, children, patients, injured, sessions)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/auth.ts` — Session auth (SHA-256 password hash, cookie-based sessions)
- `artifacts/charity-app/src/` — React frontend

## Default Credentials

- **Admin**: username `admin`, password `admin123`
- **Branch managers**: `branch1`–`branch7`, password `branch123` (each assigned to their respective neighborhood branch)

## Architecture decisions

- Session-based auth using `session_token` cookie (7-day expiry)
- Password hashed with SHA-256 + fixed salt (simple; upgrade to bcrypt for production)
- Branch managers are scoped to their branch — cannot see other branches' data
- Public endpoints: beneficiary registration (two portals: neighborhood residents + shelter/camp residents), complaints submission
- File numbers auto-generated as `BEN-{timestamp}-{random}`
- Pagination on beneficiary list (default 20 per page)
- Public beneficiary registration (`POST /beneficiaries`) accepts nested `children`/`patients`/`injured`/`paymentAccounts` arrays and persists them transactionally; the granular `/children`, `/patients`, `/injured`, `/payment-accounts` POSTs stay staff-only (auth)
- Beneficiaries have an optional `shelterName` (set by the shelter/camp registration portal)
- Injured: `injuryType` holds severity (طفيفة/متوسطة/خطيرة), `injuryDetail` holds the type (بتر/شلل/فقد أطراف/فقد العين/كلاهما/أخرى), and `injuryDetailOther` is free-text used only when detail = أخرى
- Export filters: beneficiaries export supports `dateField` (registration|assistance — assistance uses EXISTS on `assistances.date`); children export supports `ageFrom`/`ageTo` (full years, filtered in JS since `dateOfBirth` is free-text; unparseable DOBs excluded when the filter is active); injured export supports `injuryType` severity filter
- All 4 exports (beneficiaries/children/patients/injured) support `residence` (neighborhood = no shelterName, shelter = has shelterName), `aidCondition` (never_received|received|last_before + `lastAidBefore`), and `assistanceTypeMode`/`assistanceTypeId` — for sub-entities these are applied on the linked beneficiary via correlated EXISTS in `buildSubEntityWhere`
- Export UI: "حالة النزوح" filter (الاثنان معاً / سكان الأحياء / مراكز الإيواء والمخيمات) is the first filter and maps to `residence`; the old نازح/مقيم export filter was removed from the UI per user request (the `residencyStatus` API param still exists)

## Product

- **Beneficiaries** can register (as neighborhood residents via "تسجيل سكان الأحياء" or shelter/camp residents via "تسجيل مراكز الإيواء والمخيمات") and submit complaints
- **Branch Managers** (7 branches for 7 Gaza neighborhoods) manage their branch's beneficiaries, record assistance, add notes, and handle complaints
- **Admins** have full access: all branches, all data, user management, reports, Excel export

## User preferences

- Full Arabic RTL interface (Cairo font)
- No emojis in the UI
- 7 branches correspond to Gaza neighborhoods: حي الزهور، النصر والفاروق، النور والإيمان، أبو بكر، شهداء الشاطئ، أحمد ياسين، الساحل

## Gotchas

- Always run codegen after modifying `lib/api-spec/openapi.yaml`
- `pnpm --filter @workspace/db run push` needed after schema changes
- CORS is configured with `credentials: true` — required for cookie-based auth

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
