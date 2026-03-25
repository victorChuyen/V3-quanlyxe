# FleetPro V3 — 1-ONLINE Setup

This folder contains Google Apps Script helpers and Web App backend for FleetPro V3 (online). Use these scripts to provision the Google Spreadsheet schema (tabs + headers) and seed sample data.

Files included

- `setup_sheets.gs` — Helpers to create sheets, store `SPREADSHEET_ID` in Script Properties, seed sample data.
- `backend-gas.js` — Apps Script Web App (doGet/doPost) acting as the Sheets-backed API. Reads `SPREADSHEET_ID` from Script Properties and exposes an admin action to set the ID.

Quick steps

1. Create a new Google Spreadsheet (or reuse existing). Copy its edit URL.
2. Open Google Apps Script (https://script.google.com) and create a new project.
3. Add the two files (`setup_sheets.gs` and `backend-gas.js`) into the Apps Script project (copy contents from this repo).
4. Set a secure admin token in Script Properties:
   - In Apps Script: `Project Settings` -> `Script Properties` -> add key `ADMIN_TOKEN` with a strong value.

Set the Spreadsheet ID

- Option A (recommended): Run `setSpreadsheetIdFromUrl(url)` in the Apps Script editor, passing the spreadsheet edit URL.
- Option B (via web): Deploy the Web App (execute as yourself) and call `doPost` with `type: 'setSpreadsheetId'` and `adminToken` matching `ADMIN_TOKEN`.

Provision sheets and seed data

- In Apps Script editor run `setupSheets()` — this creates/clears tabs and writes headers from `import-templates` mapping.
- Run `seedSampleData()` to append example rows. Use `seedSampleData(limitPerSheet, overwrite)` options.

Web App details

- `backend-gas.js` is the API bridge used by the renderer via `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL`.
- After deploying the Web App, set `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL` in your app environment to the Web App URL.
- Current template in `1-ONLINE/.env.example` contains placeholder values, so copy to local `.env` and replace with real deployed GAS Web App URL before runtime API smoke tests.

Multi-tenant setup (Phase 2+)

- Create and maintain bridge tabs in the bridge spreadsheet:
   - `Tenants`, `FeatureFlags`, `PlanLimits`, `AuditLog`
- Add at least one active tenant row in `Tenants` with fields:
   - `tenant_id`, `domain`, `status=active`, `spreadsheet_id` (optional; fallback uses bridge sheet)
- Optional defaults via Script Properties:
   - `DEFAULT_TENANT_ID`, `DEFAULT_TENANT_DOMAIN`

Tenant-aware migration (Phase 5)

- Script: `1-ONLINE/scripts/migrate-tenant-data.js`
- Mapping: `1-ONLINE/scripts/migration-mapping.json`
- Dry run:
   - `node 1-ONLINE/scripts/migrate-tenant-data.js --webhook WEBAPP_URL --tenant tenant-a --dry-run true`
- Real import (idempotent by tenant + keyColumn):
   - `node 1-ONLINE/scripts/migrate-tenant-data.js --webhook WEBAPP_URL --tenant tenant-a --token TENANT_EDITOR_TOKEN`

Notes and security

- Keep `ADMIN_TOKEN` secret. Anyone with it can set `SPREADSHEET_ID` for the script.
- For production, restrict who can deploy the Web App and monitor script permissions.

Phase 1 known contract baseline

- Frontend service methods are mapped to canonical list endpoints (`action=list&resource=...`).
- Backend still accepts legacy aliases (`getTrips/getVehicles/getDrivers/getCustomers/getRoutes/getExpenses`) for compatibility.
- Trip mutation flow currently supports `createTrip/updateTrip/confirmTrip/closeTrip`.

Enum canonical + compatibility (Phase 6 parity)

Normalization policy (shared across docs): persistence may contain runtime VN labels, but integrations and reporting must normalize to canonical values.

- Canonical values for cross-doc/reporting consistency:
   - Tenant status: `active|trial|pilot`
   - Trip status: `draft|confirmed|closed`
   - Expense type: `FUEL|TOLL|LOADING|OTHER`
- Runtime-compatible aliases currently seen in data/API:
   - `Mới` -> `draft`
   - `Đã xác nhận` -> `confirmed`
   - `Đã đóng` -> `closed`
   - `completed` -> `closed`
- Integration/frontend should normalize trip status to canonical values before analytics/reporting.

Doc parity matrix (source of truth)

- Data schema, constraints, enum registry, integrity rules:
   - `1-ONLINE/DATA_MODEL.md`
- API actions, payload contracts, fallback/error envelope:
   - `1-ONLINE/API.md`
- Isolation topology and runtime flow (`bridge/row/silo`):
   - `1-ONLINE/ARCHITECTURE.md`
- Role model, write permissions, token scope policy:
   - `1-ONLINE/AUTH_ROLES.md`
- Deployment, rollout, rollback, hypercare runbook:
   - `1-ONLINE/DEPLOY.md`

When docs conflict, resolve in this order:

1. Runtime behavior in `backend-gas.js`.
2. Topic owner document in matrix above.
3. Update remaining docs for parity in the same change set.

Online-only runtime rule (mandatory)

- All online runtime code must remain under `d:/AI-KILLS/V3-quanlyxe/1-ONLINE`.
- Offline code from `d:/AI-KILLS/V3-quanlyxe` is reference-only and must not be imported into online runtime.

Blog main menu optimization (SEO)

- Blog menu taxonomy config:
   - `1-ONLINE/src/config/blogMainMenu.ts`
- Blog menu guideline (structure + SEO rules):
   - `1-ONLINE/docs/BLOG_MENU_GUIDE.md`

Phase 1 runtime smoke gate (run after real Web App URL is set)

- Read contract checks
   - `GET ?action=list&resource=trips&tenant_id=...`
   - `GET ?action=list&resource=vehicles&tenant_id=...`
   - `GET ?action=list&resource=expenses&tenant_id=...&Chuyến=<tripId>`
- Legacy compatibility checks
   - `GET ?action=getTrips&tenant_id=...`
   - `GET ?action=getExpenses&tenant_id=...&tripId=<tripId>`
- Mutation checks
   - `POST { type: 'updateTrip', id, updates, tenant_id }`
   - `POST { type: 'confirmTrip', id, tenant_id }`
- Gate criteria
   - No contract mismatch between frontend service and backend action handling.
   - No runtime import dependency from offline source tree.

Phase 6 QA release gate (multi-tenant)

- Tenant isolation: no cross-tenant read/write leakage for Tenant A/B.
- Authorization: tenant-scoped token cannot read/write other tenant.
- Business integrity: `createTrip -> update/expense -> closeTrip` passes with close guard semantics.
- Fallback: `tenant-config` must distinguish `not-found` vs `error`.

Automated release-gate runner

- Quick run:
   - `node 1-ONLINE/scripts/online-release-gate.js --webapp WEBAPP_URL --tenant-a TENANT_A`
- Full run (recommended):
   - `node 1-ONLINE/scripts/online-release-gate.js --webapp WEBAPP_URL --tenant-a TENANT_A --tenant-b TENANT_B --user-token TENANT_A_USER_TOKEN --editor-token TENANT_A_EDITOR_TOKEN`
- Detailed guide:
   - `1-ONLINE/tests/ONLINE_RELEASE_GATE.md`

If you want, I can also add a small deployment script or example curl/fetch commands to call the admin endpoint.
