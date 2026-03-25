# AUDIT BASELINE - SAVACO LOGISTICS
> Chụp hiện trạng hệ thống - 2026-02-11

---

## 1. Danh Sách 14 Tab Menu (Tiếng Việt)

| # | Path | Label VN | Icon |
|---|------|----------|------|
| 1 | `/` | Bảng Điều Khiển | LayoutDashboard |
| 2 | `/vehicles` | Danh Mục Xe | Truck |
| 3 | `/drivers` | Danh Mục Tài Xế | Users |
| 4 | `/routes` | Tuyến Đường | Route |
| 5 | `/customers` | Khách Hàng | Building2 |
| 6 | `/transport-orders` | Đơn Vận Chuyển | Package |
| 7 | `/dispatch` | Điều Phối | ClipboardList |
| 8 | `/trips-revenue` | Chuyến Đi & Doanh Thu | Calendar |
| 9 | `/expenses` | Chi Phí | Wallet |
| 10 | `/maintenance` | Bảo Dưỡng | Wrench |
| 11 | `/reports` | Báo Cáo | BarChart3 |
| 12 | `/alerts` | Cài Đặt Cảnh Báo | Bell |
| 13 | `/profile` | Hồ Sơ Cá Nhân | UserCircle |
| 14 | `/settings` | Cài Đặt Hệ Thống | Settings |

---

## 2. Sơ Đồ Dữ Liệu

```mermaid
erDiagram
    vehicles ||--o{ trips : "vehicle_id"
    vehicles ||--o{ expenses : "vehicle_id"
    vehicles ||--o{ maintenance_orders : "vehicle_id"
    drivers ||--o{ trips : "driver_id"
    drivers ||--o{ expenses : "driver_id"
    drivers }o--|| vehicles : "assigned_vehicle_id"
    routes ||--o{ trips : "route_id"
    customers ||--o{ trips : "customer_id"
    trips ||--o{ expenses : "trip_id"
    trips ||--o{ expense_allocations : "trip_id"
    expenses ||--o{ expense_allocations : "expense_id"
    expense_categories ||--o{ expenses : "category_id"
```

### Bảng Chính (13 tables)

| # | Table | Mô tả | Record Count* |
|---|-------|--------|---------------|
| 1 | `users` | Tài khoản đăng nhập | 6 |
| 2 | `vehicles` | Danh mục xe | 20 |
| 3 | `drivers` | Danh mục tài xế | 25 |
| 4 | `routes` | Tuyến đường | 15 |
| 5 | `customers` | Khách hàng | 10 |
| 6 | `expense_categories` | Danh mục chi phí | 12 |
| 7 | `trips` | Chuyến đi | 200 |
| 8 | `expenses` | Chi phí | 416 |
| 9 | `expense_allocations` | Phân bổ chi phí | ~0 |
| 10 | `maintenance_orders` | Lệnh bảo dưỡng | 30 |
| 11 | `company_settings` | Cài đặt công ty | 1 |
| 12 | `accounting_periods` | Kỳ kế toán | 0 |
| 13 | `audit_logs` | Logs kiểm toán | ~0 |
| 14 | `trip_audit_log` | Logs chuyến đi | ~0 |
| 15 | `schema_version` | Phiên bản schema | 1 |

*Số liệu từ QA session gần nhất (2026-02-10).

### Views (3)
- `trip_financials` — Tổng hợp tài chính chuyến đi
- `vehicle_performance` — Hiệu suất xe
- `driver_performance` — Hiệu suất tài xế

---

## 3. Mapping: TAB → Tables → Service/Repo → IPC Channels

| Tab | Tables | Service File | IPC Handlers (services.ts) |
|-----|--------|--------------|---------------------------|
| Bảng Điều Khiển | trips, vehicles, drivers, expenses | TripService, VehicleService | `vehicleHandlers.getDashboardStats`, `tripHandlers.getDashboardStats`, `driverHandlers.getDashboardStats` |
| Danh Mục Xe | vehicles | VehicleService.ts | `vehicleHandlers.*` (list/getById/search/create/update/delete/getNextCode) |
| Danh Mục Tài Xế | drivers | DriverService.ts | `driverHandlers.*` (list/getById/search/create/update/delete/assignVehicle/getNextCode) |
| Tuyến Đường | routes | RouteService.ts | `routeHandlers.*` (list/getById/search/create/update/delete/getNextCode) |
| Khách Hàng | customers | CustomerService.ts | `customerHandlers.*` (list/getById/search/create/update/delete/getNextCode) |
| Đơn Vận Chuyển | transport_orders* | TransportOrderService.ts | `transportOrderHandlers.*` |
| Điều Phối | trips | TripService.ts | `tripHandlers.dispatched/start/complete/cancel` |
| Chuyến Đi & Doanh Thu | trips, expenses | TripService.ts | `tripHandlers.*`, `tripExpenseHandlers.*` |
| Chi Phí | expenses, expense_categories, expense_allocations | ExpenseService.ts, ExpenseCategoryService.ts | `expenseHandlers.*`, `expenseCategoryHandlers.*` |
| Bảo Dưỡng | maintenance_orders | MaintenanceService.ts | `maintenanceHandlers.*` |
| Báo Cáo | trip_financials view, vehicle_performance view | TripService.ts | `tripHandlers.getStats`, `reportHandlers.*` |
| Cài Đặt | company_settings, users | CompanySettingsService.ts, AuthService.ts | `settingsHandlers.*`, `authHandlers.*` |
| Cảnh Báo | vehicles, drivers | VehicleService.ts, DriverService.ts | Dashboard stats queries |

*transport_orders: dùng view từ trips table (không có bảng riêng trong schema hiện tại).

---

## 4. Schema Hiện Tại

### Triggers Đang Hoạt Động (7)
| Trigger | Table | Chức năng |
|---------|-------|-----------|
| `users_updated_at` | users | Auto-update `updated_at` |
| `vehicles_updated_at` | vehicles | Auto-update `updated_at` |
| `drivers_updated_at` | drivers | Auto-update `updated_at` |
| `routes_updated_at` | routes | Auto-update `updated_at` |
| `customers_updated_at` | customers | Auto-update `updated_at` |
| `trips_updated_at` | trips | Auto-update `updated_at` |
| `expenses_updated_at` | expenses | Auto-update `updated_at` |
| `maintenance_orders_updated_at` | maintenance_orders | Auto-update `updated_at` |

### Safety Triggers (COMMENTED OUT — ĐÃ TẮT)
- `prevent_closed_trip_update` — Chặn sửa trip đã closed → **ĐANG BỊ COMMENT**
- `prevent_confirmed_expense_update` — Chặn sửa expense đã confirmed → **ĐANG BỊ COMMENT**

> [!CAUTION]
> Cả 2 trigger financial lock đều bị commented out! Đây là lỗ hổng nghiêm trọng.

### Indexes Hiện Có
| Table | Index | Columns | Partial |
|-------|-------|---------|---------|
| users | `idx_users_email` | email | No |
| users | `idx_users_status` | status | No |
| vehicles | `idx_vehicles_status` | status | WHERE is_deleted=0 |
| vehicles | `idx_vehicles_deleted` | is_deleted | No |
| vehicles | `idx_vehicles_license_plate` | license_plate | WHERE is_deleted=0 |
| drivers | `idx_drivers_status` | status | WHERE is_deleted=0 |
| drivers | `idx_drivers_deleted` | is_deleted | No |
| drivers | `idx_drivers_phone` | phone | WHERE is_deleted=0 |
| routes | `idx_routes_code` | route_code | No |
| routes | `idx_routes_deleted` | is_deleted | No |
| customers | `idx_customers_code` | customer_code | No |
| customers | `idx_customers_deleted` | is_deleted | No |
| customers | `idx_customers_phone` | phone | WHERE is_deleted=0 |
| trips | `idx_trips_status` | status | WHERE is_deleted=0 |
| trips | `idx_trips_date` | departure_date | WHERE is_deleted=0 |
| trips | `idx_trips_vehicle` | vehicle_id | WHERE is_deleted=0 |
| trips | `idx_trips_driver` | driver_id | WHERE is_deleted=0 |
| trips | `idx_trips_deleted` | is_deleted | No |
| trips | `idx_trips_customer` | customer_id | WHERE is_deleted=0 |
| trips | `idx_trips_route` | route_id | WHERE is_deleted=0 |
| trips | `idx_trips_composite_report` | vehicle_id, status, departure_date | WHERE is_deleted=0 |
| expenses | `idx_expenses_trip` | trip_id | WHERE is_deleted=0 |
| expenses | `idx_expenses_date` | expense_date | WHERE is_deleted=0 |
| expenses | `idx_expenses_deleted` | is_deleted | No |
| expenses | `idx_expenses_category` | category_id | WHERE is_deleted=0 |
| expenses | `idx_expenses_composite_vehicle_date` | vehicle_id, expense_date | WHERE is_deleted=0 |
| expense_categories | `idx_expense_categories_code` | category_code | No |
| expense_allocations | `idx_expense_allocations_expense` | expense_id | No |
| expense_allocations | `idx_expense_allocations_trip` | trip_id | No |
| maintenance_orders | `idx_maintenance_vehicle` | vehicle_id | WHERE is_deleted=0 |
| maintenance_orders | `idx_maintenance_status` | status | WHERE is_deleted=0 |
| maintenance_orders | `idx_maintenance_deleted` | is_deleted | No |
| accounting_periods | `idx_accounting_periods_dates` | start_date, end_date | No |
| accounting_periods | `idx_accounting_periods_unique_dates` | start_date, end_date | UNIQUE |
| audit_logs | `idx_audit_logs_table` | table_name | No |
| audit_logs | `idx_audit_logs_record` | record_id | No |
| trip_audit_log | `idx_trip_audit_trip` | trip_id | No |

### UNIQUE Constraints Hiện Có
| Table | Column | Status |
|-------|--------|--------|
| vehicles | vehicle_code | ✅ UNIQUE |
| vehicles | license_plate | ✅ UNIQUE |
| drivers | driver_code | ✅ UNIQUE |
| drivers | phone | ✅ UNIQUE |
| drivers | id_card | ✅ UNIQUE |
| drivers | license_number | ✅ UNIQUE |
| routes | route_code | ✅ UNIQUE |
| customers | customer_code | ✅ UNIQUE |
| trips | trip_code | ✅ UNIQUE |
| expenses | expense_code | ✅ UNIQUE |
| maintenance_orders | order_code | ✅ UNIQUE |
| expense_categories | category_code | ✅ UNIQUE |
| expense_allocations | (expense_id, trip_id) | ✅ UNIQUE |
| accounting_periods | period_code | ✅ UNIQUE |

---

## 5. Code Formats Hiện Tại (Cần Chuyển VN)

| Entity | Current Prefix | Current Format | Target VN | Target Format |
|--------|---------------|----------------|-----------|---------------|
| Vehicle | VEH | VEH00001 | XE | XE00001 |
| Driver | DRV | DRV00001 | TX | TX00001 |
| Customer | CUS | CUS00001 | KH | KH00001 |
| Route | RTE | RTE00001 | TD | TD00001 |
| Trip | TRP | TRPYYMM0001 | CD | CD26020001 |
| Expense | EXP | EXPYYMM0001 | CP | CP26020001 |
| Maintenance | MNT | MNT00001 | BT | BT26020001 |
| Revenue | REV | REVYYMM0001 | DT | DT26020001 |

---

## 6. Discovered Gaps

| # | Gap | Severity | Phase |
|---|-----|----------|-------|
| G1 | Financial safety triggers COMMENTED OUT | 🔴 CRITICAL | Phase 2 |
| G2 | No status machine enforcement (any status→any) | 🔴 CRITICAL | Phase 1 |
| G3 | No vehicle/driver conflict check | 🟡 HIGH | Phase 1 |
| G4 | No audit trail logging active | 🟡 HIGH | Phase 2 |
| G5 | Code prefixes in English (VEH/DRV/etc) | 🟡 HIGH | Phase 4 |
| G6 | No backup automation | 🟡 HIGH | Phase 5 |
| G7 | No DR plan documented | 🟡 HIGH | Phase 5 |
| G8 | Allocation ≤100% not enforced in triggers | 🟠 MEDIUM | Phase 2 |
| G9 | expenses.vehicle_id no index (existing: composite only) | 🟠 MEDIUM | Phase 3 |
| G10 | SQLite busy_timeout not configured | 🟠 MEDIUM | Phase 5 |
