# FleetPro V3 — Data Model (Bridge/Silo Multi-tenant)

## 1) Model overview

- **Tier 1 — Bridge (shared metadata):** `Tenants`, `FeatureFlags`, `PlanLimits`, `AuditLog`
- **Tier 2 — Row-isolated (shared sheets + tenant guard):** `vehicles`, `drivers`, `customers`, `routes`
- **Tier 3 — Silo (tenant-targeted sheets):** `trips`, `expenses`, `maintenance`
- Resource mapping and key columns are defined in `RESOURCE_MAP` (`backend-gas.js`).

## 2) Global conventions

### 2.1 Required meta columns

All mutable resources must include:

- `tenant_id` (string, required)
- `record_id` (string, required)
- `created_at` (datetime ISO-8601 UTC, required)
- `updated_at` (datetime ISO-8601 UTC, required)
- `updated_by` (string, required)

Runtime behavior:

- `updated_at` and `updated_by` are set on every mutation.
- `created_at` is set if missing.
- `tenant_id` is injected from tenant context if missing.

### 2.2 Keys and idempotency

- Natural key per resource:
	- `vehicles.Mã xe`
	- `drivers.Mã tài xế`
	- `customers.Mã KH`
	- `routes.Mã tuyến`
	- `trips.Mã chuyến`
	- `expenses.Mã chi phí`
	- `maintenance.Mã lệnh`
- Upsert uniqueness scope: `(tenant_id, keyColumn)`.
- Deterministic ID rule: `record_id = tenant_id + '_' + resource + '_' + suffix`.

### 2.3 Tenant fallback policy

- Unknown domain/tenant: `fallback=not-found`.
- Runtime/config error: `fallback=error`.
- Root/default fallback can resolve through `DEFAULT_TENANT_ID`, `DEFAULT_TENANT_DOMAIN`, or `Tenants.is_default=true`.

## 3) Canonical enum registry (synchronized)

This registry is the normalization target for docs/API/QA.

Normalization policy (shared across docs): persistence may contain runtime VN labels, but integrations and reporting must normalize to canonical values.

### 3.1 Tenant status

- Canonical values: `active`, `trial`, `pilot`
- Enforced in runtime: **Yes** (`filterActiveTenants`)

### 3.2 Trip status

- Canonical values: `draft`, `confirmed`, `closed`
- Compatibility aliases (accepted/read):
	- `Mới` -> `draft`
	- `Đã xác nhận` -> `confirmed`
	- `Đã đóng` -> `closed`
	- `completed` -> `closed`
- Enforced in runtime: create default is `Mới`, transitions set VN labels.
- Documentation policy: show both canonical and runtime labels until migration completes.

### 3.3 Generic row status (operational resources)

- Canonical values: `active`, `inactive`, `scheduled`, `completed`, `maintenance`, `on_leave`, `draft`, `confirmed`
- Compatibility aliases:
	- `done` -> `completed`
	- `new` -> `draft`
- Enforced in runtime: **Partially** (mainly by business flow, not strict enum validator).

### 3.4 Expense type

- Canonical values: `FUEL`, `TOLL`, `LOADING`, `OTHER`
- Enforced in runtime: **No strict validator** (documented contract only)

### 3.5 Feature flags (canonical starter set)

- Canonical `flag_key` set:
	- `billing_enabled`
	- `multi_silo_enabled`
	- `trip_close_guard_enabled`
	- `tenant_branding_enabled`
- `default_value`: boolean-like (`true`/`false`)
- `status`: `active|inactive`
- Source-of-truth owner: platform/backend maintainer.

### 3.6 Plan limits (canonical starter set)

- Canonical `plan_code`: `default`, `standard`, `premium`, `enterprise`
- Canonical `metric` set:
	- `max_vehicles`
	- `max_drivers`
	- `max_trips_per_month`
	- `max_storage_mb`
- `limit_value`: non-negative number
- `status`: `active|inactive`
- Source-of-truth owner: product/billing owner.

## 4) Tier 1 — Bridge tables

### 4.1 `Tenants`

Primary key: `tenant_id`

Columns:

- `tenant_id` string, required, unique
- `domain` string, required, unique (normalized lowercase)
- `app_name` string, required
- `status` enum `active|trial|pilot`, required, default `active`
- `spreadsheet_id` string, required
- `support_email` string, optional
- `primary_color` string, optional
- `plan_code` string, optional, default `default`
- `feature_flags_json` string(JSON), optional, default `{}`
- `payment_webhook_url` string, optional
- `is_default` boolean-like string, optional, default `false`

### 4.2 `FeatureFlags`

Primary key: `flag_key`

Columns:

- `flag_key` string, required, unique
- `description` string, optional
- `default_value` boolean-like string, required
- `status` enum `active|inactive`, required

### 4.3 `PlanLimits`

Primary key: `plan_code`

Columns:

- `plan_code` string, required
- `metric` string, required
- `limit_value` number, required, `>= 0`
- `status` enum `active|inactive`, required

Recommended uniqueness: `(plan_code, metric)`.

### 4.4 `AuditLog`

Primary key: `record_id`

Columns:

- `timestamp` datetime, required
- `tenant_id` string, required
- `actor` string, required
- `action` string, required
- `resource` string, required
- `key_value` string, optional
- `before_json` string(JSON), optional
- `after_json` string(JSON), optional
- `result` string, required (`ok|error`)
- plus required meta columns

Snapshot payload currently uses slim keys (`tenant_id`, `record_id`, key fields, `Trạng thái`, `updated_at`, `updated_by`).

## 5) Tier 2 — Row-isolated shared tables

### 5.1 `vehicles`

Primary key: `Mã xe`

- `Mã xe` string, required, unique per tenant
- `Biển số` string, required
- `Loại xe` string, optional
- `Hãng xe` string, optional
- `Model` string, optional
- `Năm SX` number, optional
- `Tải trọng (tấn)` number, optional
- `Dung tích (m³)` number, optional
- `Loại nhiên liệu` string, optional
- `Trạng thái` enum (generic row status), required, default `active`
- `Ghi chú` string, optional
- plus required meta columns

### 5.2 `drivers`

Primary key: `Mã tài xế`

- `Mã tài xế` string, required, unique per tenant
- `Họ tên` string, required
- `Email` string, optional
- `Điện thoại` string, optional
- `CMND/CCCD` string, optional
- `Số GPLX` string, optional
- `Hạng GPLX` string, optional
- `Ngày hết hạn GPLX` date, optional
- `Địa chỉ` string, optional
- `Trạng thái` enum (generic row status), required, default `active`
- `Ghi chú` string, optional
- plus required meta columns

### 5.3 `customers`

Primary key: `Mã KH`

- `Mã KH` string, required, unique per tenant
- `Tên khách hàng` string, required
- `Mã số thuế` string, optional
- `Địa chỉ` string, optional
- `Điện thoại` string, optional
- `Email` string, optional
- `Người liên hệ` string, optional
- `Hạn thanh toán` number(days), optional
- `Hạn mức tín dụng` number, optional
- `Ghi chú` string, optional
- plus required meta columns

### 5.4 `routes`

Primary key: `Mã tuyến`

- `Mã tuyến` string, required, unique per tenant
- `Tên tuyến` string, required
- `Điểm đi` string, required
- `Điểm đến` string, required
- `Khoảng cách (km)` number, optional
- `Thời gian (giờ)` number, optional
- `Phí cầu đường` number, optional
- `Cước chuẩn` number, optional
- `Ghi chú` string, optional
- plus required meta columns

## 6) Tier 3 — Silo tables

### 6.1 `trips`

Primary key: `Mã chuyến`

- `Mã chuyến` string, required, unique per tenant
- `Xe` string, required (references `vehicles.Biển số`)
- `Tài xế` string, required (references `drivers.Mã tài xế`)
- `Tuyến` string, required (references `routes.Mã tuyến`)
- `Khách hàng` string, required (references `customers.Mã KH`)
- `Ngày đi` date, required
- `Cước vận chuyển` number, required, `>= 0`
- `Trạng thái` enum trip status, required, default runtime `Mới`
- `Ngày đóng` datetime, optional (set when closed)
- `Ghi chú` string, optional
- plus required meta columns

### 6.2 `expenses`

Primary key: `Mã chi phí`

- `Mã chi phí` string, required, unique per tenant
- `Ngày chi` date, required
- `Loại chi phí` enum expense type, required
- `Chuyến` string, required (references `trips.Mã chuyến`)
- `Xe` string, optional (references `vehicles.Biển số`)
- `Mô tả` string, optional
- `Số tiền` number, required, `>= 0`
- `Trạng thái` enum generic row status, required, default `draft`
- `Ghi chú` string, optional
- plus required meta columns

### 6.3 `maintenance`

Primary key: `Mã lệnh`

- `Mã lệnh` string, required, unique per tenant
- `Xe` string, required (references `vehicles.Biển số`)
- `Loại bảo trì` string, required
- `Ngày dự kiến` date, required
- `Chi phí công` number, optional, `>= 0`
- `Chi phí phụ tùng` number, optional, `>= 0`
- `Trạng thái` enum generic row status, required, default `scheduled`
- `Ghi chú` string, optional
- plus required meta columns

## 7) Relationship and integrity matrix

### 7.1 Currently enforced (runtime)

- Tenant ownership guard on read/write (`tenant_id` scope checks).
- Uniqueness by tenant + keyColumn through upsert behavior.
- Expense-to-trip aggregation for close guard (`expenses.Chuyến` filtered by `tripId`).
- Silo routing by `Tenants.spreadsheet_id`.

### 7.2 Target enforcement (documented contract)

- `trips.Xe` must exist in `vehicles.Biển số` same tenant.
- `trips.Tài xế` must exist in `drivers.Mã tài xế` same tenant.
- `trips.Tuyến` must exist in `routes.Mã tuyến` same tenant.
- `trips.Khách hàng` must exist in `customers.Mã KH` same tenant.
- `expenses.Chuyến` must exist in `trips.Mã chuyến` same tenant.
- `expenses.Xe` (if present) must exist in `vehicles.Biển số` same tenant.
- `maintenance.Xe` must exist in `vehicles.Biển số` same tenant.

Deletion policy target:

- Prefer soft-delete/status-inactive patterns for master data.
- Reject hard delete if dependent trips/expenses/maintenance still exist.

## 8) Business rules

### 8.1 Trip lifecycle

- Create: default `Trạng thái = Mới` (canonical `draft`).
- Confirm: set `Trạng thái = Đã xác nhận` (canonical `confirmed`).
- Close: set `Trạng thái = Đã đóng` and `Ngày đóng = now` (canonical `closed`).

### 8.2 Close-trip guard

- Compute `totalExpense = sum(expenses.Số tiền where Chuyến = tripId)`.
- Compute `ratio = totalExpense / trips.Cước vận chuyển`.
- If `ratio > 1.2` and `forceOverride != true` -> reject with `trip_close_guard`.

### 8.3 Audit behavior

- All mutations (`upsert`, `delete`, `createTrip`, `updateTrip`, `confirmTrip`, `closeTrip`) write `AuditLog`.
- Snapshot is slim, not full-row archive.

## 9) Indexing and performance strategy

Google Sheets has no native SQL indexes; use logical index discipline:

- Primary lookup keys in each sheet must stay unique per tenant.
- Query pattern priority:
	- `(tenant_id, keyColumn)` for get/upsert
	- `(tenant_id, Chuyến)` for expense rollups
	- `(tenant_id, Trạng thái)` for operational filtering
- Keep key columns stable, immutable after creation.
- For large tenants, prefer silo split and avoid bridge sheet scans.

## 10) Migration and versioning notes

- Migration tooling references:
	- `1-ONLINE/scripts/migrate-tenant-data.js`
	- `1-ONLINE/scripts/migration-mapping.json`
- Backward compatibility:
	- Keep legacy list aliases (`getTrips`, `getVehicles`, ...).
	- Preserve VN trip status labels while canonical enum migration is in progress.
- Rollback model:
	- Tenant-level rollback via `Tenants.spreadsheet_id` switch.
	- Backend-level rollback via Apps Script deployment version.

## 11) Cross-doc parity checklist

- API contract aligned with `API.md` for action/type names and guard errors.
- Isolation model aligned with `ARCHITECTURE.md` (`bridge/row/silo`).
- Role enforcement aligned with `AUTH_ROLES.md`.
- Rollout/rollback aligned with `DEPLOY.md`.
