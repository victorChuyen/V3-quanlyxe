# FleetPro V3 Online — Critical Path (Execution-First)

Last updated: 2026-03-25

## Objective
Bring Online V3 to production-safe readiness with zero critical tenant leak, zero auth bypass, and full pass on trip close guard flow.

## Current status snapshot

- Docs parity for data/API/architecture/auth: **DONE**
- Canonical enum + alias policy: **DONE**
- Full QA command wiring in workspace: **DONE** (`npm run test:full` now mapped)
- Actual rollout readiness (infra + tenant ops + live smoke): **IN PROGRESS**

## P0 — Must complete before any production wave

### P0.1 Stabilize full QA gate
- Status: **IN PROGRESS**
- Why critical: release task existed but script was missing; this blocked evidence collection.
- Completed in this pass:
  - Added `qa:full` and `test:full` scripts in root `package.json`.
- Next required check:
  - Run `npm run test:full` and archive output log for sign-off.

### P0.2 Configure real Web App endpoint
- Status: **PENDING (manual ops)**
- Why critical: no real endpoint = no online smoke test possible.
- Required actions:
  1. Copy `1-ONLINE/.env.example` -> local `.env`
  2. Set `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL` to deployed GAS `/exec` URL
  3. Set `VITE_GOOGLE_SHEET_EDIT_URL` to target sheet

### P0.3 Provision bridge + tenant metadata
- Status: **PENDING (manual ops)**
- Why critical: tenant resolver/fallback/isolation depend on bridge tabs.
- Required bridge tabs:
  - `Tenants`, `FeatureFlags`, `PlanLimits`, `AuditLog`
- Minimum tenant row required:
  - `tenant_id`, `domain`, `status=active`, `spreadsheet_id`

### P0.4 Run mandatory multi-tenant release gate
- Status: **PENDING**
- Must pass:
  - `tenant-config` ok for active tenant
  - unknown tenant -> `fallback=not-found`
  - runtime failures surface `fallback=error`
  - cross-tenant read/write blocked
  - role guard blocks unauthorized mutations
  - close-trip guard enforces >120% rule unless override
  - audit row written for each mutation
- Primary execution command:
  - `node 1-ONLINE/scripts/online-release-gate.js --webapp WEBAPP_URL --tenant-a TENANT_A --tenant-b TENANT_B --user-token TENANT_A_USER_TOKEN --editor-token TENANT_A_EDITOR_TOKEN`

## P1 — Strongly recommended before Wave 2+

### P1.1 Migration rehearsal (idempotency)
- Run dry-run and real import once on pilot tenant:
  - `node 1-ONLINE/scripts/migrate-tenant-data.js --webhook WEBAPP_URL --tenant tenant-a --dry-run true`
  - `node 1-ONLINE/scripts/migrate-tenant-data.js --webhook WEBAPP_URL --tenant tenant-a --token TENANT_EDITOR_TOKEN`
- Re-run same dataset and verify no duplicate by `(tenant_id + keyColumn)`.

### P1.2 Rollback drill
- Tenant-level rollback:
  - swap `Tenants.spreadsheet_id` to last-known-good
- Backend rollback:
  - deploy previous Apps Script version
- Validate post-rollback smoke for `tenant-config`, list APIs, and `createTrip/closeTrip`.

### P1.3 Hypercare metrics wiring
- Track for 7–14 days by tenant:
  - error rate
  - latency
  - quota/retry count
  - mutation failure reasons (`tenant_scope_violation`, `trip_close_guard`, ...)

## Source-of-truth map

- Data/enum/integrity: `1-ONLINE/DATA_MODEL.md`
- API contracts/errors/fallback: `1-ONLINE/API.md`
- Isolation runtime design: `1-ONLINE/ARCHITECTURE.md`
- Auth and role guard: `1-ONLINE/AUTH_ROLES.md`
- Deployment and rollback: `1-ONLINE/DEPLOY.md`

If conflicts appear, resolve in order: runtime behavior in `backend-gas.js` -> topic owner doc -> update remaining docs for parity in same change.

## Definition of ready for Wave 1

All below must be true:
- `npm run test:full` exits 0 and evidence archived
- Multi-tenant release gate checks all pass
- Real Web App URL configured and validated
- Rollback path tested at least once
