# DATA DICTIONARY - SAVACO LOGISTICS
> Schema Version: 1 | SQLite | Updated: 2026-02-11

---

## 1. `users` — Tài Khoản Người Dùng

| Column | Type | NOT NULL | Default | Unique | Index | FK |
|--------|------|----------|---------|--------|-------|-----|
| id | TEXT | PK | hex(randomblob(16)) | ✅ | — | — |
| email | TEXT | ✅ | — | ✅ | idx_users_email | — |
| password_hash | TEXT | ✅ | — | — | — | — |
| full_name | TEXT | ✅ | — | — | — | — |
| role | TEXT | ✅ | 'admin' | — | — | — |
| status | TEXT | ✅ | 'active' | — | idx_users_status | — |
| created_at | TEXT | ✅ | datetime('now') | — | — | — |
| updated_at | TEXT | ✅ | datetime('now') | — | — | — |

**CHECK**: role IN ('admin','manager','dispatcher','accountant','driver','viewer')
**CHECK**: status IN ('active','inactive','locked')

---

## 2. `vehicles` — Danh Mục Xe

| Column | Type | NOT NULL | Default | Unique | Index | FK |
|--------|------|----------|---------|--------|-------|-----|
| id | TEXT | PK | hex(randomblob(16)) | ✅ | — | — |
| vehicle_code | TEXT | ✅ | — | ✅ | — | — |
| license_plate | TEXT | ✅ | — | ✅ | idx_vehicles_license_plate (partial) | — |
| vehicle_type | TEXT | ✅ | — | — | — | — |
| brand | TEXT | — | — | — | — | — |
| model | TEXT | — | — | — | — | — |
| year_manufactured | INTEGER | — | — | — | — | — |
| capacity_tons | REAL | — | — | — | — | — |
| capacity_cbm | REAL | — | — | — | — | — |
| fuel_type | TEXT | — | 'diesel' | — | — | — |
| fuel_consumption_per_100km | REAL | — | — | — | — | — |
| current_odometer | INTEGER | — | 0 | — | — | — |
| status | TEXT | ✅ | 'active' | — | idx_vehicles_status (partial) | — |
| status_label | TEXT | — | — | — | — | — |
| purchase_date | TEXT | — | — | — | — | — |
| purchase_price | REAL | — | — | — | — | — |
| engine_number | TEXT | — | — | — | — | — |
| chassis_number | TEXT | — | — | — | — | — |
| usage_limit_years | TEXT | — | — | — | — | — |
| insurance_purchase_date | TEXT | — | — | — | — | — |
| insurance_expiry_date | TEXT | — | — | — | — | — |
| insurance_civil_expiry | TEXT | — | — | — | — | — |
| insurance_body_expiry | TEXT | — | — | — | — | — |
| insurance_cost | REAL | — | — | — | — | — |
| registration_cycle | TEXT | — | — | — | — | — |
| registration_date | TEXT | — | — | — | — | — |
| registration_expiry_date | TEXT | — | — | — | — | — |
| registration_cost | REAL | — | — | — | — | — |
| current_location | TEXT | — | — | — | — | — |
| notes | TEXT | — | — | — | — | — |
| is_deleted | INTEGER | ✅ | 0 | — | idx_vehicles_deleted | — |
| created_at | TEXT | ✅ | datetime('now') | — | — | — |
| updated_at | TEXT | ✅ | datetime('now') | — | — | — |

**CHECK**: year_manufactured >= 1900 AND <= 2100; capacity_tons >= 0; capacity_cbm >= 0; fuel_consumption_per_100km >= 0; current_odometer >= 0; purchase_price >= 0; insurance_cost >= 0; registration_cost >= 0; status IN ('active','maintenance','inactive')

---

## 3. `drivers` — Danh Mục Tài Xế

| Column | Type | NOT NULL | Default | Unique | Index | FK |
|--------|------|----------|---------|--------|-------|-----|
| id | TEXT | PK | hex(randomblob(16)) | ✅ | — | — |
| driver_code | TEXT | ✅ | — | ✅ | — | — |
| full_name | TEXT | ✅ | — | — | — | — |
| email | TEXT | — | — | — | — | — |
| tax_code | TEXT | — | — | — | — | — |
| phone | TEXT | — | — | ✅ | idx_drivers_phone (partial) | — |
| id_card | TEXT | — | — | ✅ | — | — |
| license_number | TEXT | — | — | ✅ | — | — |
| license_class | TEXT | — | — | — | — | — |
| license_expiry | TEXT | — | — | — | — | — |
| address | TEXT | — | — | — | — | — |
| date_of_birth | TEXT | — | — | — | — | — |
| hire_date | TEXT | — | — | — | — | — |
| base_salary | REAL | — | 0 | — | — | — |
| health_check_expiry | TEXT | — | — | — | — | — |
| status | TEXT | ✅ | 'active' | — | idx_drivers_status (partial) | — |
| status_label | TEXT | — | — | — | — | — |
| assigned_vehicle_id | TEXT | — | — | — | — | vehicles(id) |
| notes | TEXT | — | — | — | — | — |
| is_deleted | INTEGER | ✅ | 0 | — | idx_drivers_deleted | — |
| created_at | TEXT | ✅ | datetime('now') | — | — | — |
| updated_at | TEXT | ✅ | datetime('now') | — | — | — |

**CHECK**: status IN ('active','on_leave','inactive')

---

## 4. `routes` — Tuyến Đường

| Column | Type | NOT NULL | Default | Unique | Index | FK |
|--------|------|----------|---------|--------|-------|-----|
| id | TEXT | PK | — | ✅ | — | — |
| route_code | TEXT | ✅ | — | ✅ | idx_routes_code | — |
| route_name | TEXT | ✅ | — | — | — | — |
| origin | TEXT | — | — | — | — | — |
| destination | TEXT | — | — | — | — | — |
| distance_km | REAL | — | — | — | — | — |
| estimated_duration_hours | REAL | — | — | — | — | — |
| toll_cost | REAL | — | 0 | — | — | — |
| standard_freight_rate | REAL | — | 0 | — | — | — |
| notes | TEXT | — | — | — | — | — |
| is_deleted | INTEGER | ✅ | 0 | — | idx_routes_deleted | — |
| created_at | TEXT | ✅ | datetime('now') | — | — | — |
| updated_at | TEXT | ✅ | datetime('now') | — | — | — |

**CHECK**: distance_km >= 0

---

## 5. `customers` — Khách Hàng

| Column | Type | NOT NULL | Default | Unique | Index | FK |
|--------|------|----------|---------|--------|-------|-----|
| id | TEXT | PK | — | ✅ | — | — |
| customer_code | TEXT | ✅ | — | ✅ | idx_customers_code | — |
| customer_name | TEXT | ✅ | — | — | — | — |
| short_name | TEXT | — | — | — | — | — |
| tax_code | TEXT | — | — | — | — | — |
| address | TEXT | — | — | — | — | — |
| phone | TEXT | — | — | — | idx_customers_phone (partial) | — |
| email | TEXT | — | — | — | — | — |
| contact_person | TEXT | — | — | — | — | — |
| contact_phone | TEXT | — | — | — | — | — |
| payment_terms | INTEGER | — | 30 | — | — | — |
| credit_limit | REAL | — | 0 | — | — | — |
| status_label | TEXT | — | — | — | — | — |
| customer_type | TEXT | — | 'business' | — | — | — |
| notes | TEXT | — | — | — | — | — |
| is_deleted | INTEGER | ✅ | 0 | — | idx_customers_deleted | — |
| created_at | TEXT | ✅ | datetime('now') | — | — | — |
| updated_at | TEXT | ✅ | datetime('now') | — | — | — |

---

## 6. `expense_categories` — Danh Mục Chi Phí

| Column | Type | NOT NULL | Default | Unique | FK |
|--------|------|----------|---------|--------|-----|
| id | TEXT | PK | — | ✅ | — |
| category_code | TEXT | ✅ | — | ✅ | — |
| category_name | TEXT | ✅ | — | — | — |
| category_type | TEXT | ✅ | — | — | — |
| description | TEXT | — | — | — | — |
| is_deleted | INTEGER | ✅ | 0 | — | — |
| created_at | TEXT | ✅ | datetime('now') | — | — |
| updated_at | TEXT | ✅ | datetime('now') | — | — |

**Seed data**: 7 categories (fuel, toll, loading, salary, maintenance, insurance, other) + 5 custom added

---

## 7. `trips` — Chuyến Đi

| Column | Type | NOT NULL | Default | Unique | Index | FK |
|--------|------|----------|---------|--------|-------|-----|
| id | TEXT | PK | — | ✅ | — | — |
| trip_code | TEXT | ✅ | — | ✅ | — | — |
| vehicle_id | TEXT | ✅ | — | — | idx_trips_vehicle | vehicles(id) |
| driver_id | TEXT | ✅ | — | — | idx_trips_driver | drivers(id) |
| route_id | TEXT | — | — | — | idx_trips_route | routes(id) |
| customer_id | TEXT | — | — | — | idx_trips_customer | customers(id) |
| departure_date | TEXT | ✅ | — | — | idx_trips_date | — |
| planned_arrival_date | TEXT | — | — | — | — | — |
| actual_departure_time | TEXT | — | — | — | — | — |
| actual_arrival_time | TEXT | — | — | — | — | — |
| start_odometer | INTEGER | — | — | — | — | — |
| end_odometer | INTEGER | — | — | — | — | — |
| actual_distance_km | REAL | — | — | — | — | — |
| cargo_description | TEXT | — | — | — | — | — |
| cargo_weight_tons | REAL | — | — | — | — | — |
| cargo_cbm | REAL | — | — | — | — | — |
| freight_revenue | REAL | — | 0 | — | — | — |
| additional_charges | REAL | — | 0 | — | — | — |
| total_revenue | REAL | — | 0 | — | — | — |
| status | TEXT | ✅ | 'draft' | — | idx_trips_status | — |
| confirmed_at | TEXT | — | — | — | — | — |
| confirmed_by | TEXT | — | — | — | — | — |
| closed_at | TEXT | — | — | — | — | — |
| closed_by | TEXT | — | — | — | — | — |
| cancelled_at | TEXT | — | — | — | — | — |
| dispatched_at | TEXT | — | — | — | — | — |
| dispatched_by | TEXT | — | — | — | — | — |
| notes | TEXT | — | — | — | — | — |
| is_deleted | INTEGER | ✅ | 0 | — | idx_trips_deleted | — |
| created_at | TEXT | ✅ | datetime('now') | — | — | — |
| updated_at | TEXT | ✅ | datetime('now') | — | — | — |

**CHECK**: status IN ('draft','confirmed','dispatched','in_progress','completed','closed','cancelled'); cargo_weight_tons >= 0; freight_revenue >= 0; additional_charges >= 0; total_revenue >= 0; actual_arrival_time >= actual_departure_time; end_odometer >= start_odometer

**Composite Index**: idx_trips_composite_report(vehicle_id, status, departure_date)

---

## 8. `expenses` — Chi Phí

| Column | Type | NOT NULL | Default | Unique | Index | FK |
|--------|------|----------|---------|--------|-------|-----|
| id | TEXT | PK | — | ✅ | — | — |
| expense_code | TEXT | ✅ | — | ✅ | — | — |
| expense_date | TEXT | ✅ | — | — | idx_expenses_date | — |
| category_id | TEXT | ✅ | — | — | idx_expenses_category | expense_categories(id) |
| trip_id | TEXT | — | — | — | idx_expenses_trip | trips(id) |
| vehicle_id | TEXT | — | — | — | composite only | vehicles(id) |
| driver_id | TEXT | — | — | — | — | drivers(id) |
| description | TEXT | ✅ | — | — | — | — |
| amount | REAL | ✅ | — | — | — | — |
| quantity | REAL | — | 1 | — | — | — |
| unit_price | REAL | — | — | — | — | — |
| document_number | TEXT | — | — | — | — | — |
| document_date | TEXT | — | — | — | — | — |
| vendor_name | TEXT | — | — | — | — | — |
| status | TEXT | ✅ | 'draft' | — | — | — |
| confirmed_at | TEXT | — | — | — | — | — |
| confirmed_by | TEXT | — | — | — | — | — |
| notes | TEXT | — | — | — | — | — |
| custom_category_name | TEXT | — | — | — | — | — |
| is_deleted | INTEGER | ✅ | 0 | — | idx_expenses_deleted | — |
| created_at | TEXT | ✅ | datetime('now') | — | — | — |
| updated_at | TEXT | ✅ | datetime('now') | — | — | — |

**CHECK**: amount >= 0; status IN ('draft','confirmed','cancelled')

---

## 9. `expense_allocations` — Phân Bổ Chi Phí

| Column | Type | NOT NULL | Default | Unique | FK |
|--------|------|----------|---------|--------|-----|
| id | TEXT | PK | — | ✅ | — |
| expense_id | TEXT | ✅ | — | UNIQUE(expense_id,trip_id) | expenses(id) CASCADE |
| trip_id | TEXT | ✅ | — | UNIQUE(expense_id,trip_id) | trips(id) CASCADE |
| allocated_amount | REAL | ✅ | — | — | — |
| allocation_percentage | REAL | — | — | — | — |
| notes | TEXT | — | — | — | — |
| created_at | TEXT | ✅ | datetime('now') | — | — |
| created_by | TEXT | — | — | — | — |

**CHECK**: allocated_amount > 0; allocation_percentage >= 0 AND <= 100

---

## 10. `maintenance_orders` — Lệnh Bảo Dưỡng

| Column | Type | NOT NULL | Default | Unique | FK |
|--------|------|----------|---------|--------|-----|
| id | TEXT | PK | — | ✅ | — |
| order_code | TEXT | ✅ | — | ✅ | — |
| vehicle_id | TEXT | ✅ | — | — | vehicles(id) |
| maintenance_type | TEXT | ✅ | — | — | — |
| description | TEXT | — | — | — | — |
| scheduled_date | TEXT | — | — | — | — |
| started_at | TEXT | — | — | — | — |
| completed_at | TEXT | — | — | — | — |
| odometer_at_service | INTEGER | — | — | — | — |
| next_service_km | INTEGER | — | — | — | — |
| next_service_date | TEXT | — | — | — | — |
| labor_cost | REAL | — | 0 | — | — |
| parts_cost | REAL | — | 0 | — | — |
| total_cost | REAL | — | 0 | — | — |
| vendor_name | TEXT | — | — | — | — |
| status | TEXT | ✅ | 'scheduled' | — | — |
| notes | TEXT | — | — | — | — |
| is_deleted | INTEGER | ✅ | 0 | — | — |
| created_at | TEXT | ✅ | datetime('now') | — | — |
| updated_at | TEXT | ✅ | datetime('now') | — | — |

**CHECK**: status IN ('scheduled','in_progress','completed','cancelled')

---

## 11-15. Remaining Tables

### `company_settings` — 1 row
id, company_name, tax_code, address, phone, email, website, metadata (JSON), created_at, updated_at

### `accounting_periods` — Kỳ Kế Toán
period_code (UNIQUE), period_name, start_date, end_date, is_closed, closed_at, closed_by, notes. CHECK(end_date >= start_date)

### `audit_logs` — Logs Kiểm Toán
user_id, table_name, record_id, action, old_data (JSON), new_data (JSON), created_at

### `trip_audit_log` — Logs Chuyến Đi
trip_id (FK→trips), trip_code, action, old_values (JSON), new_values (JSON), blocked, block_reason, user_id, created_at

### `schema_version`
version (INTEGER PK), applied_at
