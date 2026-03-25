# FleetPro V3 — Apps Script Web API (Multi-tenant)

## Base contract

- Web App URL: `WEBAPP_URL`.
- `GET` = reads, `POST` = mutations/admin.
- Tenant routing required for business data: pass `tenant_id` (domain or tenant key).
- Response envelope for mutation/admin: `{ status: 'ok'|'error', message?, ... }`.

## Tenant resolver + fallback

- `GET WEBAPP_URL?action=tenant-config&tenant_id=<domain-or-tenant>`
  - Returns tenant branding/runtime config when matched.
  - Returns `status=error + fallback=not-found` when tenant does not exist.
  - Returns `status=error + fallback=error` for runtime/config failures.

## Read endpoints (GET)

- Canonical list:
  - `GET WEBAPP_URL?action=list&resource=trips&tenant_id=<tenant>`
- Canonical get-by-key:
  - `GET WEBAPP_URL?action=get&resource=trips&tenant_id=<tenant>&keyColumn=Mã chuyến&keyValue=CD26010001`
- Resource-level filtering:
  - `GET WEBAPP_URL?action=list&resource=expenses&tenant_id=<tenant>&Chuyến=CD26010001`

### Legacy compatibility aliases

- `getTrips`, `getVehicles`, `getDrivers`, `getCustomers`, `getRoutes`, `getExpenses` remain accepted.
- Canonical format remains `action=list&resource=...`.

## Mutation endpoints (POST)

- `type=upsert`
  - Payload: `{ type, token, tenant_id, resource, keyColumn, rows[] }`
  - Upsert is idempotent by `keyColumn` within tenant scope.
- `type=delete`
  - Payload: `{ type, token, tenant_id, resource, keyColumn, keyValue }`
- `type=importCsv`
  - Same shape as `upsert`, optimized for batch import.
- Trip flow:
  - `createTrip`, `updateTrip`, `confirmTrip`, `closeTrip`.
  - `closeTrip` enforces cost guard (expense/revenue > 120% requires `forceOverride=true`).

## Enum contract parity

Normalization policy (shared across docs): persistence may contain runtime VN labels, but integrations and reporting must normalize to canonical values.

- Canonical contract values:
  - Tenant status: `active|trial|pilot`
  - Trip status: `draft|confirmed|closed`
  - Expense type: `FUEL|TOLL|LOADING|OTHER`
- Runtime compatibility aliases (accepted/returned depending on flow):
  - `Mới` -> `draft`
  - `Đã xác nhận` -> `confirmed`
  - `Đã đóng` -> `closed`
  - `completed` -> `closed`
- Current runtime trip mutation labels in Apps Script remain VN status strings (`Mới`, `Đã xác nhận`, `Đã đóng`) while canonical mapping is documented in data contract.
- Clients should normalize trip status to canonical set when aggregating/reporting across tenants.

## Admin endpoint

- `type=setSpreadsheetId`
  - Payload: `{ type: 'setSpreadsheetId', adminToken, spreadsheetId|spreadsheetUrl }`
  - Updates Script Property `SPREADSHEET_ID`.

## Role + scope model

- Token format in Script Properties `API_KEYS`:
  - `token:role:tenant_scope:subject`
- Supported roles:
  - `admin_global`
  - `admin_tenant`
  - `editor_tenant`
  - `user_tenant`
- Legacy role aliases accepted:
  - `admin -> admin_global`, `editor -> editor_tenant`, `user -> user_tenant`.
- Mutation actions require write roles (`admin_global|admin_tenant|editor_tenant`).
- Tenant-scoped roles are rejected on cross-tenant access.

## Bridge/silo routing

- Bridge tables: `Tenants`, `FeatureFlags`, `PlanLimits`, `AuditLog`.
- Row-isolated shared tables: `vehicles`, `drivers`, `customers`, `routes` (`tenant_id` enforced).
- Silo tables: `trips`, `expenses`, `maintenance` (targeted by `Tenants.spreadsheet_id`).

## Frontend mapping

- `getTrips/getVehicles/getDrivers/getCustomers/getRoutes/getExpenses` -> canonical `list`.
- `createTrip/updateTrip/confirmTrip/closeTrip` -> matching POST types.
- `fetchTenantConfig(domain?)` -> `action=tenant-config`.

## Non-negotiable boundary

- Online runtime is isolated to `d:/AI-KILLS/V3-quanlyxe/1-ONLINE`.
- Offline source tree is reference-only, not imported into online runtime.
