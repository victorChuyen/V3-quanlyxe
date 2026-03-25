# Authentication & Roles — 1-ONLINE Multi-tenant

## Configuration keys (Script Properties)

- `ADMIN_TOKEN`: required for admin endpoint (`setSpreadsheetId`).
- `API_KEYS`: comma-separated entries with format:
  - `token:role:tenant_scope:subject`
  - Example: `g_admin:admin_global::ops,tenantA_editor:editor_tenant:tenant-a:alice`

## Role model

- `admin_global`
  - Full write access across tenants.
- `admin_tenant`
  - Full write access inside one tenant scope.
- `editor_tenant`
  - CRUD/import/trip mutation inside one tenant.
- `user_tenant`
  - Read-only in one tenant.

Legacy aliases are normalized automatically:

- `admin -> admin_global`
- `editor -> editor_tenant`
- `user -> user_tenant`

## Enforcement

- Tenant-scoped roles are rejected on cross-tenant request.
- Mutation actions (`upsert/delete/importCsv/createTrip/updateTrip/confirmTrip/closeTrip`) require:
  - `admin_global` or `admin_tenant` or `editor_tenant`.
- Reads require valid tenant context; token optional for public-read mode.

## Enum compatibility note

Normalization policy (shared across docs): persistence may contain runtime VN labels, but integrations and reporting must normalize to canonical values.

- For trip workflow authorization and audit review, treat runtime VN status labels as compatibility aliases:
  - `Mới` -> `draft`
  - `Đã xác nhận` -> `confirmed`
  - `Đã đóng`/`completed` -> `closed`
- Canonical status set for cross-doc parity remains `draft|confirmed|closed`.

## Audit behavior

- Every mutation logs to `AuditLog` with:
  - `tenant_id`, `actor`, `action`, `resource`, key, before/after snapshot.

## Operational notes

- Keep `ADMIN_TOKEN` and `API_KEYS` outside source code.
- Rotate tokens periodically and when role members change.
- Authentication runtime for online remains isolated in `d:/AI-KILLS/V3-quanlyxe/1-ONLINE`.
