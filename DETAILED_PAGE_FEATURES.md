# 📑 FleetPro V3 - Detailed Page & Feature Breakdown

## 1️⃣ DASHBOARD (Bảng Điều Khiển)

**Path:** `/` | **File:** `src/pages/Dashboard.tsx`  
**Access:** All roles

### Components Used
- `DashboardContainer` - Main layout
- `DashboardFilterBar` - Filter controls
- `DashboardOverview` - Statistics cards
- Multiple dashboard variants (Simple/Balanced/Professional)

### Features
- 📊 Fleet overview statistics
- 📈 Revenue charts
- 🚗 Vehicle status breakdown
- 👥 Driver performance metrics
- 📅 Upcoming events/trips
- Role-specific data filtering

### Data Hooks
- `useDashboard()` - Main dashboard data
- `useVehicles()` - Fleet status
- `useTrips()` - Revenue data

---

## 2️⃣ VEHICLES MANAGEMENT (Danh Mục Xe)

**Path:** `/vehicles` | **File:** `src/pages/Vehicles.tsx`  
**Access:** admin, manager, dispatcher

### Features
✅ CRUD operations (Create, Read, Update, Delete)  
✅ Column selection/customization  
✅ Excel import/export  
✅ Data filtering & search  
✅ Map view showing vehicle locations  
✅ Vehicle status tracking

### Components
- `ColumnChooser` - Dynamic column selection
- `VehicleMapView` - GPS map visualization
- `ExcelFilter` - Filter controls
- DataTable - Main table view

### Sub-features
- Vehicle registration number
- Vehicle type (Xe tải, xe khách, etc.)
- Capacity tracking
- GPS/location tracking
- Maintenance history
- Insurance status
- Driver assignment

### Data Hook
`useVehicles()` - Full CRUD + filtering

---

## 3️⃣ DRIVERS MANAGEMENT (Danh Mục Tài Xế)

**Path:** `/drivers` | **File:** `src/pages/Drivers.tsx`  
**Access:** admin, manager, dispatcher

### Features
✅ Driver CRUD  
✅ Driver details & documents  
✅ License management  
✅ Contact information  
✅ Performance tracking  
✅ Bulk import (CSV/Excel)  
✅ Filter by status

### Components
- `DriverFilter` - Advanced filtering
- `DriverImportDialog` - Bulk import
- DataTable - Master list

### Data Managed
- Full name/phone
- License number & expiry
- Address/Province
- Next of kin
- Salary grade
- Assignment status
- Document tracking

### Data Hook
`useDrivers()` - Full CRUD + import

---

## 4️⃣ ROUTES MANAGEMENT (Danh Mục Tuyến Đường)

**Path:** `/routes` | **File:** `src/pages/Routes.tsx`  
**Access:** admin, manager, dispatcher

### Features
✅ Route CRUD  
✅ Define pickup/delivery points  
✅ Distance/time estimation  
✅ Cost calculation  
✅ Route templates  
✅ Frequency management

### Data Managed
- Route code
- Origin/Destination
- Waypoints
- Distance (km)
- Standard trip frequency
- Cost per trip
- Vehicle type compatibility

### Data Hook
`useRoutes()` - Full CRUD

---

## 5️⃣ CUSTOMERS MANAGEMENT (Danh Mục Khách Hàng)

**Path:** `/customers` | **File:** `src/pages/Customers.tsx`  
**Access:** admin, manager, dispatcher, accountant

### Features
✅ Customer CRUD  
✅ Contact details  
✅ Service history  
✅ Payment terms  
✅ Discount codes  
✅ Invoice management

### Data Managed
- Company name
- Contact person
- Phone/Email
- Address
- Tax ID
- Payment method
- Credit limit

### Data Hook
`useCustomers()` - Full CRUD

---

## 6️⃣ TRIPS MANAGEMENT (Nhập Liệu Doanh Thu)

**Path:** `/trips` | **File:** `src/pages/Trips.tsx`  
**Access:** admin, manager, dispatcher, accountant

### Features
✅ Trip CRUD (Create, Read, Update)  
✅ Trip assignment to vehicles & drivers  
✅ Status workflow (Pending → Completed)  
✅ Revenue tracking per trip  
✅ Excel import (bulk entries)  
✅ Date range filtering  
✅ Customer-wise breakdown  
✅ Expense deduction  
✅ Profit calculation

### Components
- DataTable with advanced filtering
- Trip form with vehicle/driver/route selection
- Status badges
- Number formatting (currency)
- Date pickers

### Data Managed
- Trip code (auto-generated)
- Vehicle & Driver assignment
- Route selected
- Pickup & delivery dates/times
- Revenue amount
- Passenger/cargo details
- Status (Pending, In Progress, Completed, Cancelled)

### Workflow
1. Select route (pre-filled distance & rate)
2. Assign vehicle & driver
3. Enter revenue amount
4. System auto-calculates profit
5. Change status as trip progresses

### Data Hook
`useTrips()` - CRUD + filtering  
`useTripWorkflow()` - Workflow state management

---

## 7️⃣ EXPENSES MANAGEMENT (Nhập Liệu Chi Phí)

**Path:** `/expenses` | **File:** `src/pages/Expenses.tsx`  
**Access:** admin, manager, dispatcher, accountant

### Features
✅ Expense CRUD  
✅ Categorized expenses (Fuel, Maintenance, etc.)  
✅ Receipt scanning/upload  
✅ Excel import  
✅ Multi-currency support  
✅ Approval workflow (for accountants)  
✅ Cost center allocation

### Data Managed
- Expense date
- Category (Fuel, Toll, Repair, etc.)
- Amount
- Vehicle/Driver reference
- Description
- Receipt image
- Status (Draft, Submitted, Approved)
- Approval remarks

### Data Hook
`useExpenses()` - CRUD + approval

---

## 8️⃣ TRANSPORT ORDERS (Đơn Hàng Vận Chuyển)

**Path:** `/transport-orders` | **File:** `src/pages/TransportOrders.tsx`  
**Access:** admin, manager, dispatcher, accountant

### Features
✅ Order CRUD  
✅ Order-to-trip linking  
✅ Invoice generation  
✅ Tracking status  
✅ Shipment details  
✅ Customer notification

### Data Managed
- Order reference
- Customer & destination
- Item description & quantity
- Pickup/delivery date
- Assigned vehicle
- Tracking number
- Status (Pending, In Transit, Delivered)

---

## 9️⃣ DISPATCH (Điều Phối Vận Tải)

**Path:** `/dispatch` | **File:** `src/pages/Dispatch.tsx`  
**Access:** admin, manager, dispatcher

### Features
✅ Day/Week/Month calendar view  
✅ Drag-drop trip assignment  
✅ Vehicle availability check  
✅ Driver schedule conflict detection  
✅ Route optimization suggestions  
✅ Print dispatch orders  
✅ Real-time updates

### Components
- `DayViewTimeline` - Calendar timeline view
- `DispatchTripDrawer` - Trip details drawer
- `DispatchOrderPrintTemplate` - Print layout

### Workflow
1. Select date/week/month
2. View available vehicles & drivers
3. Drag trips to vehicle/driver
4. System validates conflicts
5. Print order or send notification

### Data Hook
`useTrips()` - Trip data

---

## 🔟 MAINTENANCE (Bảo Trì – Sửa Chữa)

**Path:** `/maintenance` | **File:** `src/pages/Maintenance.tsx`  
**Access:** admin, manager

### Features
✅ Maintenance schedule  
✅ Service record tracking  
✅ Cost estimation  
✅ Downtime tracking  
✅ Vendor management  
✅ Service reminders  
✅ Garage assignment

### Data Managed
- Service type (Oil change, Tire rotation, etc.)
- Scheduled vs actual dates
- Vehicle & garage assigned
- Technician info
- Parts used
- Cost breakdown
- Downtime days
- Next service due

### Data Hook
`useMaintenance()` - Full CRUD

---

## 1️⃣1️⃣ TIRE INVENTORY (Kho Vật Tư & Lốp)

**Path:** `/inventory/tires` | **File:** `src/pages/inventory/TireInventory.tsx`  
**Access:** admin, manager, accountant

### Features
✅ Tire stock tracking  
✅ Stock levels alerts  
✅ Procurement orders  
✅ Usage history  
✅ Supplier management  
✅ Cost per unit  
✅ Depreciation tracking

### Components
- `TireInventory` - Main table
- `TireActionModal` - Add/Edit modal
- Tabs for different views

### Data Managed
- Tire size/brand
- Current stock
- Min stock level
- Reorder point
- Cost per unit
- Supplier contact
- Last purchase date
- Usage per month

### Data Hook
`useTires()` - Inventory CRUD  
`useInventory()` - Stock management

---

## 1️⃣2️⃣ REPORTS (Báo Cáo Tổng Hợp)

**Path:** `/reports` | **File:** `src/pages/Reports.tsx`  
**Access:** admin, manager, accountant

### Features
✅ Multiple report types:
  - Revenue summary
  - Expense breakdown
  - Vehicle utilization
  - Driver performance
  - Route profitability
  - Customer analysis
✅ Date range filtering  
✅ Export to Excel/PDF  
✅ Chart visualizations  
✅ Drill-down capabilities  
✅ Scheduled reports (email)

### Report Types Available
1. Daily Revenue Report
2. Monthly P&L Summary
3. Vehicle Utilization (%)
4. Driver Performance Scorecard
5. Route Profitability Analysis
6. Customer Revenue Ranking
7. Expense Category Breakdown
8. Cash Flow Projection

### Data Hook
`useReportData()` - Report generation

---

## 1️⃣3️⃣ ALERTS & NOTIFICATIONS (Cài Đặt Cảnh Báo)

**Path:** `/alerts` | **File:** `src/pages/Alerts.tsx`  
**Access:** admin, manager, dispatcher

### Features
✅ Alert configuration  
✅ Alert types (low stock, vehicle breakdown, etc.)  
✅ Notification channels (SMS, Email, In-app)  
✅ Alert frequency/thresholds  
✅ Alert history/log  
✅ Escalation rules

### Alert Types
- Low tire inventory
- Vehicle maintenance due
- Driver license expiring
- Pending expense approvals
- Overdue trips
- Vehicle breakdown
- Fuel consumption anomaly
- Route efficiency deviation

### Data Hook
`useAlerts()` - Configuration & history

---

## 1️⃣4️⃣ SETTINGS (Cài Đặt Hệ Thống)

**Path:** `/settings` | **File:** `src/pages/Settings.tsx`  
**Access:** admin only

### Features
✅ Company profile management  
✅ User management  
✅ Role & permissions  
✅ API integrations  
✅ Backup & export  
✅ Email configuration

### Sub-sections
1. **AI Settings** (`AISettingsForm`)
   - Gemini API key
   - AI chat preferences
   - Response language

2. **Security Settings**
   - Change password
   - Password policy
   - 2FA options

3. **Google Drive Settings** (`GDriveSettingsForm`)
   - Google Drive auth
   - Sync frequency
   - Backup location

4. **LAN Settings** (`LanSettingsForm`)
   - LAN server address
   - Offline sync
   - Network config

5. **Data Management**
   - Import/export tools
   - Data Management hooks
   - Backup schedule

### Data Hooks
`useCompanySettings()` - Company config  
`useUsers()` - User management  
`useSecuritySettings()` - Security config

---

## 1️⃣5️⃣ USER PROFILE (Hồ Sơ Cá Nhân)

**Path:** `/profile` | **File:** `src/pages/UserProfilePage.tsx`  
**Access:** All users

### Features
✅ User info display  
✅ Profile avatar  
✅ Contact details  
✅ Role & permissions view  
✅ Change password  
✅ Activity log  
✅ Preference settings

### User Information
- Full name & avatar
- Email & phone
- Department/role
- Assigned vehicles
- Assigned routes
- Last login
- Activity summary

---

## 🔴 HIDDEN FEATURES (Not in Menu)

### A. TRIPS REVENUE (Nhập Liệu Doanh Thu - Advanced)

**Path:** None (orphaned) | **File:** `src/pages/TripsRevenue.tsx`

### Features
✅ Advanced revenue analytics  
✅ Date range filtering (Month/Week/Quarter)  
✅ Excel import/export  
✅ Revenue breakdown by:
  - Customer
  - Route
  - Vehicle
  - Time period  
✅ Profitability analysis  
✅ Column customization

### Why Hidden?
- May be duplicate of Trips page
- Or planned as separate advanced feature
- Needs route integration

### Recommendation
- Add route `/trips/revenue` for advanced analytics
- Or merge into Reports module

---

### B. DASHBOARD VARIANTS (Not Exposed as Choice)

**Files:** 
- `DashboardSimple.tsx` - Minimal dashboard
- `DashboardBalanced.tsx` - Default balanced view
- `DashboardProfessional.tsx` - Advanced/detailed view

### Status
Currently only one variant (Balanced) is active.

### Recommendation
- Add user setting to choose variant
- Or auto-select based on role:
  - Driver → Simple
  - Manager → Balanced
  - Admin → Professional

---

## 📊 AUTH FLOW

```
Entry Point
    ↓
/auth page (Auth.tsx)
    ↓
Login form
    ↓
Token validation
    ↓
ProtectedRoute check
    ↓
Role-based access
    ↓
Sidebar shows filtered menu
    ↓
Data dependency check
    ↓
Page loads with permissions
```

---

## 🔗 COMPONENT DEPENDENCY MAP

```
App.tsx
  ├─ AuthProvider
  │   └─ useAuth hook (role, permissions)
  │
  ├─ AppLayout
  │   ├─ AppSidebar
  │   │   ├─ useVehicles
  │   │   ├─ useDrivers
  │   │   ├─ useRoutes
  │   │   ├─ useCustomers
  │   │   └─ Role-based menu filtering
  │   │
  │   ├─ AppHeader
  │   │   └─ User profile + logout
  │   │
  │   ├─ Main Content
  │   │   └─ Routed Page Component
  │   │       └─ Page-specific hooks
  │   │
  │   └─ GeminiChat
  │       └─ AI integration
  │
  └─ Error Boundary
      └─ Error fallback UI
```

---

## 📋 DATA DEPENDENCIES MATRIX

| Feature | Depends On | Notes |
|---------|-----------|-------|
| Dashboard | - | Standalone |
| Vehicles | - | Master data (required for Trips) |
| Drivers | - | Master data (required for Trips) |
| Routes | - | Master data (required for Trips) |
| Customers | - | Master data (required for Orders) |
| Trips | Vehicles, Drivers, Routes, Customers | Operational |
| Expenses | Vehicles, Drivers | Operational |
| Orders | Vehicles, Drivers, Customers | Operational |
| Dispatch | Vehicles, Drivers, Routes, Trips | Operational |
| Maintenance | Vehicles | Operational |
| Reports | Trips, Expenses, Orders | Analytical |
| TireInventory | - | Standalone |
| Alerts | - | Configuration |
| Settings | - | Admin only |
| Profile | - | User only |

---

## ✨ SPECIAL FEATURES

### 1. Master Data Sequential Entry 🚫
- User CANNOT enter Trips until they have:
  - ≥1 Vehicle
  - ≥1 Driver
  - ≥1 Route
  - ≥1 Customer
- Enforced by `useVehicles()`, `useDrivers()`, `useRoutes()`, `useCustomers()` dependency check in AppSidebar
- Shows warning toast if missing

### 2. Role-Based UI 🔐
- Menu items hidden for unauthorized roles
- Lock icon 🔒 shown for disabled items
- Amber lock 🔒 for missing master data
- Permissions checked on page load

### 3. Advanced Data Tables
- Multi-column filtering
- Sorting (asc/desc)
- Pagination
- Column customization
- Bulk operations
- Excel export

### 4. Form Workflows
- Smart defaults (routes pre-fill distance/rate)
- Validation on submit
- Toast error messages
- Loading states
- Success confirmations

---

Generated: 2026-03-25  
Frontend Version: React 18 + React Router v6  
Last Updated: 2026-03-25
