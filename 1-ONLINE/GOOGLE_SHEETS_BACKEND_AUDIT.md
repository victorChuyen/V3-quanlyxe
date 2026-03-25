# Google Sheets Backend & Apps Script Audit

**Date**: March 25, 2026  
**Project**: FleetPro V3 Online  
**Scope**: Google Apps Script Web App + Google Sheets Integration  

---

## 1. GOOGLE APPS SCRIPT FILES INVENTORY

### Primary Files

#### [backend-gas.js](backend-gas.js) - Main Web App Handler
**Lines**: ~1,400  
**Purpose**: Central Google Apps Script Web App entry point  

**Main Functions**:
- `doGet(e)` - Handles GET requests (HTTP GET)
- `doPost(e)` - Handles POST requests (HTTP POST)
- `onOpen()` - Spreadsheet menu initialization

**Key Handlers**:
- `handleTransportConfig()` - Returns app configuration
- `handleTenantConfig()` - Returns tenant-specific settings
- `handleSetSpreadsheetId()` - Admin action to set spreadsheet ID
- `handleList()` - List records from a sheet/resource
- `handleGet()` - Fetch single record by key
- `handleUpsert()` - Create/update records
- `handleDelete()` - Delete/soft-delete records
- `handleImportCsv()` - Batch import CSV data
- `handleTripMutation()` - Trip-specific operations (create, update, confirm, close)
- `handleTenantConfig()` - Admin-only tenant configuration

#### [setup_sheets.gs](setup_sheets.gs) - Sheet Initialization Script
**Lines**: ~100  
**Purpose**: Initialize Google Sheets structure with headers

**Key Functions**:
- `getSpreadsheetId()` - Retrieve configured spreadsheet ID from Script Properties
- `setupSheets()` - Create/reset all sheets with proper headers
- `setSpreadsheetId(id)` - Store spreadsheet ID in Script Properties
- `setSpreadsheetIdFromUrl(url)` - Parse and store spreadsheet ID from Google Sheets URL
- `parseSpreadsheetIdFromUrl(url)` - Extract ID from full URL

**Default Sheets Created**:
```
- vehicles (Mã xe, Biển số, Loại xe, ...)
- drivers (Mã tài xế, Họ tên, Email, ...)
- trips (Mã chuyến, Xe, Tài xế, ...)
- routes (Mã tuyến, Tên tuyến, ...)
- maintenance (Mã lệnh, Xe, Loại bảo trì, ...)
- expenses (Mã chi phí, Ngày chi, Loại chi phí, ...)
- customers (Mã KH, Tên khách hàng, ...)
```

#### [gs-scripts/Code.gs](gs-scripts/Code.gs) - Legacy/Alternative Backend
**Lines**: ~100  
**Purpose**: Backup or alternative Apps Script handler (referenced in backend-gas.js)

**Note**: Similar structure to backend-gas.js, may be deprecated or used for specific setup tasks.

#### [gs-scripts/FleetProV3Setup.gs](gs-scripts/FleetProV3Setup.gs) - Interactive Setup Menu
**Lines**: ~200+  
**Purpose**: Google Sheets Add-on menu for one-click setup

**Key Functions**:
- `onOpen(e)` - Display setup menu when sheet opens
- `buildFleetProV3SetupMenu_()` - Create sidebar menu with setup steps
- `openFleetProV3SetupPanel()` - Show setup sidebar HTML interface
- `uiGetSetupSnapshot()` - Get current setup state
- `uiSetSpreadsheetId(inputValue)` - UI handler for spreadsheet ID input
- `uiSeedSampleData()` - Trigger sample data seeding
- `uiClearSampleData()` - Clear all sample data
- `uiRunAllInOne()` - Execute complete setup in one click
- `uiExplainMvpMap()` - Display project scope/goals

#### [gs-scripts/DataLoader.gs](gs-scripts/DataLoader.gs) - Batch Data Import
**Lines**: ~200+  
**Purpose**: Load master data from Google Sheets for frontend consumption

**Data Export Functions** (GET handlers):
- `getRoutes()` - Fetch all routes with full details
- `getCustomers()` - Fetch all customers
- `getVehicles()` - Fetch all vehicles with specifications
- `getDrivers()` - Fetch all drivers with credentials
- `doGet(e)` - Main entry point, supports actions: health, routes, customers, vehicles, drivers, all

**Exported Data Structure**:
```javascript
{
  success: true,
  count: number,
  data: Array<{
    id: string        // Generated ID
    [field]: mixed    // Domain-specific fields
    is_deleted: boolean
    created_at: ISO8601
    updated_at: ISO8601
  }>
}
```

#### [gs-scripts/SetupSidebar.gs](gs-scripts/SetupSidebar.gs) - DEPRECATED
**Status**: ⚠️ **DEPRECATED** - File is marked for deletion  
**Note**: Functionality moved to FleetProV3Setup.gs. Delete immediately.

---

## 2. GOOGLE SHEETS DATA STRUCTURE

### Configuration Spreadsheet

**Primary Spreadsheet ID**: `1SFXH7xwlMAGxjh-Y5PCglkadgxVVe5xRaEZZeewJv_o` (in SETUP_CONFIG)  
**Stored Property**: Script Properties [`SPREADSHEET_ID`]

### Sheet Definitions

#### 2.1 Bridge Sheets (Tenant-Independent)

##### **Tenants** Sheet
```
Columns: [
  'tenant_id',              # Primary key: tenant identifier
  'domain',                 # Tenant domain (e.g., "internal.fleetpro.vn")
  'app_name',              # Display name (e.g., "FleetPro V3")
  'primary_color',         # UI theme color (e.g., "#2563eb")
  'support_email',         # Support contact email
  'status',                # 'active' | 'inactive'
  'spreadsheet_id',        # Optional: tenant-specific spreadsheet
  'feature_flags_json',    # JSON encoded features: {"trip_close_guard_ratio": "1.2"}
  'plan_code'              # Pricing plan: 'default' | 'premium'
]

Tier: bridge
Requires Tenant: false
Key Column: tenant_id
```

##### **FeatureFlags** Sheet
```
Columns: [
  'flag_key',              # Unique flag identifier
  'flag_value',            # Flag value (string)
  'description'            # Human-readable description
]

Default Rows:
- trip_close_guard_ratio   | 1.2     | Prevent trip close if expenses > 120% revenue
- enable_maintenance_alert | true    | Enable maintenance notifications

Tier: bridge
Key Column: flag_key
```

##### **PlanLimits** Sheet
```
Columns: [
  'plan_code',             # Plan identifier: 'default'
  'metric_key',            # Metric name: 'max_vehicles', 'max_drivers'
  'metric_value'           # Numeric limit
]

Default Rows:
- default | max_vehicles  | 500
- default | max_drivers   | 1000

Tier: bridge
Key Column: plan_code
```

##### **AuditLog** Sheet
```
Columns: [
  'timestamp',             # ISO8601 timestamp
  'tenant_id',             # Tenant reference
  'actor',                 # User ID who made change
  'action',                # Operation: create, update, delete
  'resource',              # Resource type: 'trips', 'vehicles', etc
  'key_value',             # Record ID affected
  'before_json',           # Previous state (JSON)
  'after_json',            # New state (JSON)
  'result'                 # 'ok' | 'failed'
]

Tier: bridge
Purpose: Complete audit trail
```

#### 2.2 Tenant Data Sheets (Multi-Tenant)

##### **Danh Muc Xe** (Vehicles)
```
Columns: [
  'tenant_id',                        # Required: tenant filter
  'Mã xe',                           # PK: vehicle code (VN: "XE001")
  'Biển số',                         # License plate
  'Loại xe',                         # Vehicle type
  'Hãng xe',                         # Brand
  'Model',                           # Model name
  'Năm SX',                          # Manufacturing year
  'Tải trọng (tấn)',                 # Load capacity (tons)
  'Dung tích (m³)',                  # Volume capacity (m³)
  'Loại nhiên liệu',                # Fuel type
  'Trạng thái',                      # Status: 'active' | 'inactive'
  'Ghi chú'                          # Notes
  + REQUIRED_META_COLUMNS: [tenant_id, record_id, created_at, updated_at, updated_by]
]

Tier: row (per-tenant access)
Key Column: Mã xe
Sample Data:
- XE001 | 79C-123.45 | Tải 8 tấn | active
- XE002 | 79H-456.78 | Container | active
- XE003 | 79C-888.99 | Tải 5 tấn | inactive
```

##### **Tai Xe** (Drivers)
```
Columns: [
  'tenant_id',
  'Mã tài xế',                       # PK: driver code (VN: "TX001")
  'Họ tên',                          # Full name
  'Email',                           # Email address
  'Điện thoại',                      # Phone number
  'CMND/CCCD',                       # ID card number
  'Số GPLX',                         # License number
  'Hạng GPLX',                       # License class
  'Ngày hết hạn GPLX',              # License expiry date
  'Địa chỉ',                        # Address
  'Trạng thái',                      # Status: 'active' | 'inactive'
  'Ghi chú'                          # Notes
  + REQUIRED_META_COLUMNS
]

Tier: row
Key Column: Mã tài xế
Sample Data:
- TX001 | Nguyễn Văn A | 0909000001 | active
- TX002 | Trần Văn B | 0909000002 | active
- TX003 | Lê Văn C | 0909000003 | inactive
```

##### **Khach Hang** (Customers)
```
Columns: [
  'tenant_id',
  'Mã KH',                           # PK: customer code (VN: "KH001")
  'Tên khách hàng',                  # Full name
  'Mã số thuế',                      # Tax ID
  'Địa chỉ',                        # Address
  'Điện thoại',                      # Phone
  'Email',                           # Email
  'Người liên hệ',                   # Contact person
  'Hạn thanh toán',                 # Payment terms (days)
  'Hạn mức tín dụng',               # Credit limit
  'Ghi chú'                          # Notes
  + REQUIRED_META_COLUMNS
]

Tier: row
Key Column: Mã KH
Sample Data:
- KH001 | Công ty Xây Dựng Bình Minh | 02583888888 | active
- KH002 | CTY TM An Phát | 02583777777 | active
- KH003 | Nhà máy Gạch ABC | 02583666666 | active
```

##### **Tuyen Duong** (Routes)
```
Columns: [
  'tenant_id',
  'Mã tuyến',                        # PK: route code (VN: "TD001")
  'Tên tuyến',                       # Route name
  'Điểm đi',                         # Origin
  'Điểm đến',                        # Destination
  'Khoảng cách (km)',                # Distance
  'Thời gian (giờ)',                # Estimated duration
  'Phí cầu đường',                   # Toll cost
  'Cước chuẩn',                      # Standard freight rate
  'Ghi chú'                          # Notes
  + REQUIRED_META_COLUMNS
]

Tier: row
Key Column: Mã tuyến
Sample Data:
- TD001 | Nha Trang - TP.HCM | Nha Trang | TP.HCM
- TD002 | Nha Trang - Đà Nẵng | Nha Trang | Đà Nẵng
- TD003 | Nha Trang - Buôn Ma Thuột | Nha Trang | Buôn Ma Thuột
```

##### **Chuyen Van Chuyen** (Trips) - CORE ENTITY
```
Columns: [
  'tenant_id',
  'Mã chuyến',                       # PK: trip code (VN: "CD26030001")
  'Xe',                              # FK: vehicle code
  'Tài xế',                          # FK: driver code
  'Tuyến',                           # FK: route code
  'Khách hàng',                      # FK: customer code
  'Ngày đi',                         # Trip date
  'Cước vận chuyển',                 # Revenue amount (VND)
  'Trạng thái',                      # Status: 'Mới' | 'Đã xác nhận' | 'Đã đóng'
  'Ghi chú'                          # Notes
  + REQUIRED_META_COLUMNS
]

Tier: silo (per-tenant, per-trip isolation)
Key Column: Mã chuyến
Sample Data:
- CD26030001 | XE001 | TX001 | TD001 | KH001 | 2026-03-20 | 18000000 | Đã xác nhận
- CD26030002 | XE002 | TX002 | TD002 | KH002 | 2026-03-21 | 26000000 | Mới
- CD26030003 | XE001 | TX001 | TD003 | KH003 | 2026-03-22 | 12000000 | Đã đóng

Guard Rules:
- Cannot close trip if total expenses > 120% of revenue (overridable by admin)
```

##### **Chi Phi** (Expenses)
```
Columns: [
  'tenant_id',
  'Mã chi phí',                      # PK: expense code (VN: "CP26030001")
  'Ngày chi',                        # Expense date
  'Loại chi phí',                    # Type: 'FUEL', 'TOLL', 'LOADING', etc
  'Chuyến',                          # FK: trip code
  'Xe',                              # FK: vehicle code
  'Mô tả',                           # Description
  'Số tiền',                         # Amount (VND)
  'Trạng thái',                      # Status: 'confirmed' | 'pending'
  'Ghi chú'                          # Notes
  + REQUIRED_META_COLUMNS
]

Tier: silo (per-trip expense tracking)
Key Column: Mã chi phí
Sample Data:
- CP26030001 | 2026-03-20 | FUEL | CD26030001 | XE001 | Xăng dầu | 3500000 | confirmed
- CP26030002 | 2026-03-20 | TOLL | CD26030001 | XE001 | Cầu Thạch Hãn | 1200000 | confirmed
- CP26030003 | 2026-03-22 | LOADING | CD26030003 | XE001 | Bốc xếp | 900000 | confirmed

Guard Rules:
- Cannot modify if status = 'confirmed'
- Cannot delete if status = 'confirmed'
```

##### **Bao Tri** (Maintenance)
```
Columns: [
  'tenant_id',
  'Mã lệnh',                         # PK: maintenance order code
  'Xe',                              # FK: vehicle code
  'Loại bảo trì',                    # Type: 'Bảo dưỡng định kỳ', 'Thay lốp', etc
  'Ngày dự kiến',                    # Scheduled date
  'Chi phí công',                    # Labor cost
  'Chi phí phụ tùng',               # Parts cost
  'Trạng thái',                      # Status: 'planned' | 'in-progress' | 'completed'
  'Ghi chú'                          # Notes
  + REQUIRED_META_COLUMNS
]

Tier: row (vehicle maintenance tracking)
Key Column: Mã lệnh
Sample Data:
- BT26030001 | XE001 | Bảo dưỡng định kỳ | 2026-03-28 | planned
- BT26030002 | XE002 | Thay lốp | 2026-03-30 | planned
```

---

## 3. API ENDPOINTS REFERENCE

### Base URL
```
https://script.google.com/macros/s/{DEPLOYED_WEBAPP_ID}/exec
```

### GET Endpoints

#### `?action=config&tenant_id={tenant_id}`
**Handler**: `handleTransportConfig(params)`  
**Returns**: App-level configuration
```json
{
  "status": "ok",
  "app": {
    "name": "FleetPro V3 Online",
    "domain": "internal.fleetpro.vn",
    "tenant_id": "internal-tenant-1",
    "primary_color": "#2563eb"
  },
  "mvp_map": {
    "goal": "Số hoá vận tải...",
    "target_users": ["Chủ doanh nghiệp vận tải", ...],
    "mvp_modules": ["tenants", "vehicles", "drivers", ...]
  },
  "resources": ["vehicles", "drivers", "trips", ...],
  "endpoints": {...}
}
```
**Authentication**: None required (anonymous)  
**Fallback**: `error` if config unavailable

---

#### `?action=tenant-config&tenant_id={tenant_id}`
**Handler**: `handleTenantConfig(params)`  
**Returns**: Tenant-specific configuration
```json
{
  "status": "ok",
  "tenant_id": "internal-tenant-1",
  "domain": "internal.fleetpro.vn",
  "app_name": "FleetPro V3",
  "support_email": "support@fleetpro.vn",
  "primary_color": "#2563eb",
  "spreadsheet_id": "1SFXH7xwlMAGxjh-Y5PCglkadgxVVe5xRaEZZeewJv_o",
  "feature_flags": {
    "trip_close_guard_ratio": "1.2",
    "enable_maintenance_alert": true
  },
  "plan_code": "default"
}
```
**Authentication**: None required  
**Fallback**: `not-found` if tenant not found

---

#### `?action=list&resource={resource}&tenant_id={tenant_id}&[filters...]`
**Handler**: `handleList(params, context)`  
**QueryString Parameters**:
- `resource` (required): 'vehicles', 'drivers', 'trips', 'routes', 'customers', 'expenses', 'maintenance'
- `tenant_id` (required): Tenant filter
- `[field]=[value]` (optional): Additional field filters

**Returns**: Array of records
```json
[
  {
    "tenant_id": "internal-tenant-1",
    "Mã xe": "XE001",
    "Biển số": "79C-123.45",
    "Loại xe": "Tải 8 tấn",
    "Trạng thái": "active",
    "record_id": "veh_internal-tenant-1_xe001",
    "created_at": "2026-03-20T10:30:00Z",
    "updated_at": "2026-03-20T10:30:00Z",
    "updated_by": "admin@system"
  }
]
```
**Authentication**: Optional token for role-based filtering  
**Tenant Filtering**: Automatic (tenant_id filter applied server-side)

---

#### `?action=get&resource={resource}&tenant_id={tenant_id}&keyValue={value}&[keyColumn={col}]`
**Handler**: `handleGet(params, context)`  
**QueryString Parameters**:
- `resource` (required): Target resource
- `tenant_id` (required): Tenant context
- `keyValue` (required): Value to search for
- `keyColumn` (optional): Column to search in (defaults to resource's keyColumn)

**Returns**: Single record object (or error)
```json
{
  "Mã xe": "XE001",
  "Biển số": "79C-123.45",
  ...
}
```
**Error Response**:
```json
{
  "status": "error",
  "message": "Record not found",
  "resource": "vehicles",
  "keyColumn": "Mã xe",
  "keyValue": "XE001"
}
```

---

#### Legacy GET Aliases (backward compatibility)
These are mapped to `list` action:
- `?action=getTrips` → `?action=list&resource=trips`
- `?action=getVehicles` → `?action=list&resource=vehicles`
- `?action=getDrivers` → `?action=list&resource=drivers`
- `?action=getCustomers` → `?action=list&resource=customers`
- `?action=getRoutes` → `?action=list&resource=routes`
- `?action=getExpenses` → `?action=list&resource=expenses`

---

### POST Endpoints

#### `POST: ?action=setSpreadsheetId`
**Handler**: `handleSetSpreadsheetId(payload)`  
**Payload**:
```json
{
  "adminToken": "change_me_admin_token",
  "spreadsheetId": "1SFXH7xwlMAGxjh-Y5PCglkadgxVVe5xRaEZZeewJv_o"
}
```
or
```json
{
  "adminToken": "change_me_admin_token",
  "spreadsheetUrl": "https://docs.google.com/spreadsheets/d/1SFXH7xwl.../edit"
}
```
**Returns**:
```json
{
  "status": "ok",
  "message": "SPREADSHEET_ID updated",
  "spreadsheetId": "1SFXH7xwlMAGxjh-Y5PCglkadgxVVe5xRaEZZeewJv_o"
}
```
**Authentication**: Admin token required  
**Security**: Stored in Script Properties, validated on every admin call

---

#### `POST: ?action=upsert`
**Handler**: `handleUpsert(payload, context, auth)`  
**Payload**:
```json
{
  "action": "upsert",
  "resource": "vehicles",
  "tenant_id": "internal-tenant-1",
  "token": "TENANT_EDITOR_TOKEN",
  "Mã xe": "XE004",
  "Biển số": "79A-555.66",
  "Loại xe": "Tải 10 tấn",
  "Trạng thái": "active"
}
```
**Returns**:
```json
{
  "status": "ok",
  "id": "veh_internal-tenant-1_xe004",
  "action": "inserted"
}
```
**Authorization Required**: `admin_global`, `admin_tenant`, or `editor_tenant`  
**Auto-Fields Added**:
- `tenant_id` (from context)
- `record_id` (auto-generated)
- `created_at` / `updated_at` (ISO8601)
- `updated_by` (from auth context)

---

#### `POST: ?action=delete`
**Handler**: `handleDelete(payload, context, auth)`  
**Payload**:
```json
{
  "action": "delete",
  "resource": "vehicles",
  "tenant_id": "internal-tenant-1",
  "token": "TENANT_EDITOR_TOKEN",
  "keyValue": "XE004",
  "keyColumn": "Mã xe"
}
```
**Returns**:
```json
{
  "status": "ok",
  "message": "Record soft-deleted",
  "resource": "vehicles"
}
```
**Note**: Soft delete (sets `is_deleted=true`, does not remove row)  
**Authorization Required**: `admin_global`, `admin_tenant`, `editor_tenant`

---

#### `POST: ?action=importCsv`
**Handler**: `handleImportCsv(payload, context, auth)`  
**Payload**:
```json
{
  "action": "importCsv",
  "resource": "vehicles",
  "tenant_id": "internal-tenant-1",
  "token": "TENANT_EDITOR_TOKEN",
  "csvData": "Mã xe,Biển số,Loại xe\nXE005,79A-777.88,Container\nXE006,79B-999.00,Tải 5 tấn"
}
```
**Returns**:
```json
{
  "status": "ok",
  "inserted": 2,
  "updated": 0,
  "failed": 0
}
```
**Authorization Required**: `admin_global`, `admin_tenant`, `editor_tenant`

---

#### `POST: ?action=createTrip`
**Handler**: `handleTripMutation('createTrip', payload, context, auth)`  
**Payload**:
```json
{
  "action": "createTrip",
  "tenant_id": "internal-tenant-1",
  "token": "TENANT_EDITOR_TOKEN",
  "Mã chuyến": "CD26030004",
  "Xe": "XE001",
  "Tài xế": "TX001",
  "Tuyến": "TD001",
  "Khách hàng": "KH001",
  "Ngày đi": "2026-03-25",
  "Cước vận chuyển": 25000000,
  "Trạng thái": "Mới"
}
```
**Returns**:
```json
{
  "status": "ok",
  "id": "trip_internal-tenant-1_cd26030004",
  "status": "Mới"
}
```

---

#### `POST: ?action=updateTrip`
**Handler**: `handleTripMutation('updateTrip', payload, context, auth)`  
**Payload**:
```json
{
  "action": "updateTrip",
  "tenant_id": "internal-tenant-1",
  "token": "TENANT_EDITOR_TOKEN",
  "id": "CD26030001",
  "updates": {
    "Trạng thái": "Đã xác nhận",
    "Cước vận chuyển": 18500000
  }
}
```

---

#### `POST: ?action=confirmTrip`
**Handler**: `handleTripMutation('confirmTrip', payload, context, auth)`  
**Payload**:
```json
{
  "action": "confirmTrip",
  "tenant_id": "internal-tenant-1",
  "token": "TENANT_EDITOR_TOKEN",
  "id": "CD26030001"
}
```
**Effect**: Sets trip status to 'Đã xác nhận', locks for modification

---

#### `POST: ?action=closeTrip`
**Handler**: `handleTripMutation('closeTrip', payload, context, auth)`  
**Payload**:
```json
{
  "action": "closeTrip",
  "tenant_id": "internal-tenant-1",
  "token": "TENANT_EDITOR_TOKEN",
  "id": "CD26030001",
  "forceOverride": false
}
```
**Validation**: 
- Trip revenue must be tracked
- Validates guard rule: `total_expenses <= revenue * 1.2`
- If violated and `forceOverride=false`, returns error
- If `forceOverride=true` (admin only), skips validation

**Guard Rule Implementation**:
```javascript
function validateTripCloseGuard(context, tripId, forceOverride) {
  var trip = getTripById(context, tripId);
  var revenue = parseNumber(trip['Cước vận chuyển']);
  var expenses = listExpensesByTrip(context, tripId);
  var totalExpense = expenses.reduce((sum, e) => sum + parseNumber(e['Số tiền']), 0);
  var ratio = totalExpense / revenue;
  
  if (ratio > 1.2 && !forceOverride) {
    return { ok: false, message: 'Expenses exceed 120% revenue' };
  }
  return { ok: true };
}
```

---

## 4. AUTHENTICATION & AUTHORIZATION

### Role-Based Access Control (RBAC)

**Available Roles**:
```javascript
MUTATION_ROLES = {
  upsert: ['admin_global', 'admin_tenant', 'editor_tenant'],
  delete: ['admin_global', 'admin_tenant', 'editor_tenant'],
  importCsv: ['admin_global', 'admin_tenant', 'editor_tenant'],
  createTrip: ['admin_global', 'admin_tenant', 'editor_tenant'],
  updateTrip: ['admin_global', 'admin_tenant', 'editor_tenant'],
  confirmTrip: ['admin_global', 'admin_tenant', 'editor_tenant'],
  closeTrip: ['admin_global', 'admin_tenant', 'editor_tenant']
}
```

### Token Format

**Query String**:
```
?action=list&resource=trips&tenant_id=internal-tenant-1&token=TENANT_EDITOR_TOKEN
```

**POST Payload**:
```json
{
  "action": "upsert",
  "token": "TENANT_EDITOR_TOKEN",
  "tenant_id": "internal-tenant-1",
  ...
}
```

### Environment Configuration

**.env.example**:
```
VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL=https://script.google.com/macros/s/REPLACE_WITH_DEPLOYED_WEBAPP_ID/exec
VITE_GOOGLE_SHEET_EDIT_URL=https://docs.google.com/spreadsheets/d/REPLACE_SPREADSHEET_ID/edit?usp=sharing

TENANT_A=tenant-a
TENANT_B=tenant-b
TENANT_USER_TOKEN=REPLACE_TENANT_USER_TOKEN
TENANT_EDITOR_TOKEN=REPLACE_TENANT_EDITOR_TOKEN

ADMIN_TOKEN=REPLACE_ADMIN_TOKEN
WEBAPP_URL=https://script.google.com/macros/s/REPLACE_WITH_DEPLOYED_WEBAPP_ID/exec
```

---

## 5. DATA SERVICE INTEGRATION (Frontend)

### File: [src/services/googleSheetsService.ts](src/services/googleSheetsService.ts)

**Service Methods**:

#### Configuration
```typescript
async fetchTenantConfig(domain?: string): Promise<TenantConfigResponse>
```
Fetch tenant-specific configuration

#### Data Retrieval
```typescript
async fetch(action: string, params: Record<string, string> = {}): Promise<any[]>
async getTrips(): Promise<any[]>
async getVehicles(): Promise<any[]>
async getDrivers(): Promise<any[]>
async getCustomers(): Promise<any[]>
async getRoutes(): Promise<any[]>
async getExpenses(tripId?: string): Promise<any[]>
```

#### Data Mutations
```typescript
async submit(data: any): Promise<boolean>
async createTrip(data: any): Promise<boolean>
async updateTrip(id: string, updates: any): Promise<boolean>
async confirmTrip(id: string): Promise<boolean>
async closeTrip(id: string, forceOverride?: boolean): Promise<boolean>
```

**Tenant ID Detection**:
```typescript
const getTenantId = () => {
  const override = new URLSearchParams(window.location.search).get('test_domain');
  if (override) return override;
  
  const host = window.location.hostname;
  return (host === 'localhost' || host === '127.0.0.1') ? 'v3-quanlyxe.local' : host;
};
```

---

## 6. METADATA & AUDIT TRACKING

### Required Meta Columns
```javascript
REQUIRED_META_COLUMNS = ['tenant_id', 'record_id', 'created_at', 'updated_at', 'updated_by']
```

**Applied to every record**:
- `tenant_id`: Tenant ownership (auto-filled from context)
- `record_id`: Unique identifier (format: `{type}_{tenant_id}_{code}`)
- `created_at`: ISO8601 timestamp
- `updated_at`: ISO8601 timestamp (updated on every change)
- `updated_by`: User/actor who made the change

### Audit Log Entries
```json
{
  "timestamp": "2026-03-25T10:30:00Z",
  "tenant_id": "internal-tenant-1",
  "actor": "editor@tenant.vn",
  "action": "update",
  "resource": "trips",
  "key_value": "CD26030001",
  "before_json": "{...previous state...}",
  "after_json": "{...new state...}",
  "result": "ok|failed"
}
```

---

## 7. TIER CLASSIFICATION SYSTEM

### Tier 1: Bridge (Shared Infrastructure)
**Sheets**: Tenants, FeatureFlags, PlanLimits, AuditLog  
**Scope**: Global, tenant-independent  
**Access**: Limited to root/admin  
**requiresTenant**: false  

### Tier 2: Row (Per-Tenant, Multi-Tenant Shared)
**Sheets**: Vehicles, Drivers, Customers, Routes, Maintenance  
**Scope**: Per-tenant, row-level filtering  
**Access**: By tenant_id  
**Filtering**: Automatic server-side filter by `tenant_id`  
**requiresTenant**: true  

### Tier 3: Silo (Per-Tenant, Isolated)
**Sheets**: Trips, Expenses  
**Scope**: Most restrictive; strong tenant isolation  
**Filtering**: Tenant isolation + additional business logic  
**Guard Rules**: Business rules (e.g., trip close guard)  
**requiresTenant**: true  

---

## 8. RESOURCE MAP CONFIGURATION

```javascript
RESOURCE_MAP = {
  tenants: { sheet: 'Tenants', keyColumn: 'tenant_id', tier: 'bridge', requiresTenant: false },
  featureflags: { sheet: 'FeatureFlags', keyColumn: 'flag_key', tier: 'bridge', requiresTenant: false },
  planlimits: { sheet: 'PlanLimits', keyColumn: 'plan_code', tier: 'bridge', requiresTenant: false },
  auditlog: { sheet: 'AuditLog', keyColumn: 'record_id', tier: 'bridge', requiresTenant: false },
  
  vehicles: { sheet: 'vehicles', keyColumn: 'Mã xe', tier: 'row', requiresTenant: true },
  drivers: { sheet: 'drivers', keyColumn: 'Mã tài xế', tier: 'row', requiresTenant: true },
  customers: { sheet: 'customers', keyColumn: 'Mã KH', tier: 'row', requiresTenant: true },
  routes: { sheet: 'routes', keyColumn: 'Mã tuyến', tier: 'row', requiresTenant: true },
  
  trips: { sheet: 'trips', keyColumn: 'Mã chuyến', tier: 'silo', requiresTenant: true },
  expenses: { sheet: 'expenses', keyColumn: 'Mã chi phí', tier: 'silo', requiresTenant: true },
  maintenance: { sheet: 'maintenance', keyColumn: 'Mã lệnh', tier: 'silo', requiresTenant: true }
}
```

---

## 9. HELPER FUNCTIONS REFERENCE

### Sheet Operations
- `getSheetForResource(cfg, context)` - Fetch sheet for resource
- `getOrCreateSheetForResource(cfg, context, seedHeaders)` - Auto-create if missing
- `sheetToObjects(sheet)` - Convert sheet rows to JS objects
- `objectToRow(headers, obj)` - Convert object to sheet row array
- `toObject(headers, row)` - Convert array row to object

### Data Filtering
- `applyTenantFilter(rows, cfg, context)` - Filter by tenant_id
- `applyParamFilters(rows, params)` - Apply query parameter filters
- `allowRowForTenant(row, cfg, context)` - Check tenant ownership
- `assertTenantOwnership(row, cfg, context)` - Verify ownership or throw
- `filterActiveTenants(rows)` - Filter to active tenants only

### Authorization
- `resolveRoleContext(token, context)` - Validate token and get role
- `assertWriteRole(action, auth)` - Check write permission for action
- `getActor(auth, payload)` - Extract user identity from auth

### Trip-Specific
- `getTripById(context, tripId)` - Fetch trip by code
- `listExpensesByTrip(context, tripId)` - Get all expenses for trip
- `validateTripCloseGuard(context, tripId, forceOverride)` - Validate close business rule

### Utilities
- `parseNumber(value)` - Safe number parsing
- `parseJsonSafe(value, fallback)` - Safe JSON parsing
- `extractSpreadsheetId(url)` - Parse spreadsheet ID from URL
- `buildRecordId(tenantId, resource, suffix)` - Generate record_id
- `buildHumanCode(prefix, context)` - Generate human-readable code
- `normalizeResource(resource)` - Normalize resource name
- `isoNow()` - Current timestamp in ISO8601
- `jsonOutput(data)` - Format response as JSON

### Audit & Meta
- `applyMeta(record, context, actor, now)` - Add meta columns to record
- `ensureMetaColumns(sheet)` - Ensure all meta columns exist
- `writeAuditLog(context, actor, action, resource, keyValue, before, after, result)` - Log action

---

## 10. SETUP & INITIALIZATION

### One-Click Setup (From Google Sheets Menu)

**Step 1**: Run `STEP_1_Nhap_ID_SHEET()`
- Prompts for Spreadsheet ID or URL
- Stores in Script Properties: `SPREADSHEET_ID`

**Step 2**: Run `STEP_2_Seed_Data_Mau()` (or `STEP_4_ALL_IN_ONE()`)
- Creates all required sheets with headers
- Seeds configuration data (Tenants, FeatureFlags, PlanLimits, AuditLog)
- Seeds sample data (vehicles, drivers, customers, routes, trips, expenses, maintenance)
- Backfills tenant_id column on existing sheets

**Step 3**: Deploy as Web App
```
Google Apps Script Editor → Deploy → New Deployment
Type: Web App
Execute as: Me
Access: Anyone
```

### Sample Initialization Code

```javascript
// Set Spreadsheet ID
POST ?action=setSpreadsheetId&adminToken=xxx&spreadsheetId=1SFXH7xwl...

// Seed data
POST ?action=&type=upsert&resource=vehicles&data={...}
```

---

## 11. MIGRATION & SCHEMA

### Database Migrations

**File**: [../../migrations/002_financial_controls_indexes.sql](../../migrations/002_financial_controls_indexes.sql)

**Purpose**: Financial safety triggers  
**Scope**: Prevents modification of closed trips and confirmed expenses

**Triggers**:
- `prevent_closed_trip_update` - Block updates to closed trips
- `prevent_confirmed_expense_update` - Block updates to confirmed expenses
- `prevent_confirmed_expense_delete` - Prevent deletion of confirmed expenses
- `prevent_closed_trip_delete` - Prevent deletion of closed trips

**Note**: These are SQL triggers for different backend; Google Sheets uses application-level validation in `handleTripMutation()`

---

## 12. PROJECT CONFIGURATION

### Environment Variables

**VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL**
- URI of deployed Google Apps Script Web App
- Example: `https://script.google.com/macros/s/AKfycbzxU.../exec`
- Required for all backend communication

**VITE_GOOGLE_SHEET_EDIT_URL**
- URL to edit the backend Google Sheet (for admins)
- Example: `https://docs.google.com/spreadsheets/d/1SFXH7xwl.../edit`

**TENANT_A, TENANT_B**
- Tenant identifiers for testing/multi-tenancy

**Tokens**:
- `TENANT_USER_TOKEN` - Read-only user token
- `TENANT_EDITOR_TOKEN` - Editor/write token
- `ADMIN_TOKEN` - Admin/super token

---

## 13. KNOWN LIMITATIONS & NOTES

1. **Sheet Size Limits**: Google Sheets has row limits (~2M rows)
2. **API Rate Limits**: Apps Script execution time limits (6 min/call)
3. **No Real-Time Sync**: Updates require explicit polling
4. **Vietnamese-Only Schema**: All column names are in Vietnamese (intentional - localized for VN market)
5. **Sequential ID Generation**: Human-readable codes like "XE001", "CD26030001" are generated sequentially (not UUID)
6. **Soft Deletes Only**: No hard deletes; uses `is_deleted` flag

---

## 14. DEPLOYMENT CHECKLIST

- [ ] Create Google Sheet with ID
- [ ] Create Google Apps Script project bound to Sheet
- [ ] Upload backend-gas.js and .gs files
- [ ] Configure SPREADSHEET_ID in Script Properties
- [ ] Set ADMIN_TOKEN and other tokens
- [ ] Deploy as Web App (Execute as: Me, Access: Anyone)
- [ ] Copy deployed Web App URL
- [ ] Update .env with VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL
- [ ] Run STEP_1_Nhap_ID_SHEET → STEP_2_Seed_Data_Mau → STEP_4_ALL_IN_ONE
- [ ] Create tenant row in Tenants sheet
- [ ] Test frontend connectivity

---

## 15. TROUBLESHOOTING

### Issue: "SPREADSHEET_ID is not configured"
**Solution**: Run STEP_1_Nhap_ID_SHEET from Google Sheet menu

### Issue: Sheets not created
**Solution**: Run STEP_4_ALL_IN_ONE to auto-create all sheets

### Issue: 403 Unauthorized
**Solution**: Check token validity and roles in Script Properties

### Issue: Frontend cannot fetch data
**Solution**: Verify VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL in .env matches deployed Web App URL

---

## Summary

| Component | Type | Location | Purpose |
|-----------|------|----------|---------|
| **backend-gas.js** | Main Handler | 1-ONLINE/ | Central API endpoint (GET/POST) |
| **frontend Service** | TypeScript | 1-ONLINE/src/services/googleSheetsService.ts | Client-side data fetching |
| **Sheets Structure** | 11 sheets | Google Sheets | Data storage backend |
| **Auth** | Token-based | Script Properties | RBAC + tenant isolation |
| **API** | REST-like | Web App URL | Query parameter driven |

**Total API Endpoints**: 15+ (GET config, tenant-config, list, get, legacy aliases; POST upsert, delete, import, trip mutations)  
**Total Sheets**: 11 (4 bridge, 4 row-tier, 3 silo-tier)  
**Total Resources**: 9 (vehicles, drivers, trips, routes, customers, expenses, maintenance + 2 system)  
**Tenant Isolation**: Full (tenant_id filtering + RBAC)

