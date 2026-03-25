# 📋 FleetPro V3 - Frontend Structure Analysis

## 🎯 Tổng Quan

**Project Path:** `src/`  
**Framework:** React + React Router (Lazy Loading)  
**Cơ chế Routing:** HashRouter (Electron) / BrowserRouter (Web)  

---

## ✅ ROUTES & PAGES HIỂN THỊ TRÊN UI (15 mục)

### Navigation Menu Items (AppSidebar)

| # | Path | Tiêu đề (Vi) | Component | Icon | Roles Allowed |
|---|------|-------------|-----------|------|---|
| 1 | `/` | Bảng Điều Khiển | Dashboard.tsx | LayoutDashboard | admin, manager, dispatcher, accountant, driver, viewer |
| 2 | `/vehicles` | Danh Mục Xe | Vehicles.tsx | Truck | admin, manager, dispatcher |
| 3 | `/drivers` | Danh Mục Tài Xế | Drivers.tsx | Users | admin, manager, dispatcher |
| 4 | `/routes` | Danh Mục Tuyến Đường | Routes.tsx | Route | admin, manager, dispatcher |
| 5 | `/customers` | Danh Mục Khách Hàng | Customers.tsx | Building2 | admin, manager, dispatcher, accountant |
| 6 | `/trips` | Nhập Liệu Doanh Thu | Trips.tsx | Package | admin, manager, dispatcher, accountant |
| 7 | `/expenses` | Nhập Liệu Chi Phí | Expenses.tsx | Wallet | admin, manager, dispatcher, accountant |
| 8 | `/transport-orders` | Đơn Hàng Vận Chuyển | TransportOrders.tsx | ClipboardList | admin, manager, dispatcher, accountant |
| 9 | `/dispatch` | Điều Phối Vận Tải | Dispatch.tsx | Calendar | admin, manager, dispatcher |
| 10 | `/maintenance` | Bảo Trì – Sửa Chữa | Maintenance.tsx | Wrench | admin, manager |
| 11 | `/inventory/tires` | Kho Vật Tư & Lốp | TireInventory.tsx | Package | admin, manager, accountant |
| 12 | `/reports` | Báo Cáo Tổng Hợp | Reports.tsx | BarChart3 | admin, manager, accountant |
| 13 | `/alerts` | Cài Đặt Cảnh Báo | Alerts.tsx | Bell | admin, manager, dispatcher |
| 14 | `/profile` | Hồ Sơ Cá Nhân | UserProfilePage.tsx | UserCircle | All users |
| 15 | `/settings` | Cài Đặt Hệ Thống | Settings.tsx | Settings | admin only |

**Không hiển thị trên menu nhưng có route:**
- `/auth` - Authentication Page (Auth.tsx) - Public route

---

## 🔒 ACCESS CONTROL & RBAC (Role-Based)

**Roles che độ:**
- `admin` - Toàn quyền
- `manager` - Quản lý đầy đủ (trừ Settings)
- `dispatcher` - Điều phối/vận tải
- `accountant` - Kế toán/báo cáo
- `driver` - Tài xế (chỉ Dashboard + Profile)
- `viewer` - Chỉ xem (Dashboard + Profile)

**Master Data Dependencies:**  
Các trang vận hành (Trips, Expenses, Dispatch, TransportOrders, Reports) bị khóa nếu thiếu:
- Danh Mục Xe ≥ 1
- Danh Mục Tài Xế ≥ 1
- Danh Mục Tuyến Đường ≥ 1
- Danh Mục Khách Hàng ≥ 1

---

## ❌ PAGES/FILES TỒN TẠI NHƯNG KHÔNG HIỂN THỊ TRÊN MENU

### 1. **Index.tsx** (Chưa sử dụng)
```
Location: src/pages/Index.tsx
Status: ⚠️ Placeholder template
Mục đích: Fallback blank page
Ghi chú: Không có route trong App.tsx
```

### 2. **TripsRevenue.tsx** (Feature riêng)
```
Location: src/pages/TripsRevenue.tsx
Status: 🔴 Code nhưng không expose
Mục đích: Báo cáo doanh thu chuyên biệt (advanced analytics?)
Ghi chú: 
  - Có form handling phức tạp
  - Date range filtering (Month, Week, Quarter)
  - Excel import/export support
  - Column chooser feature
  - Có thể được integrate vào Reports hoặc Trips
Route: Chưa có (có thể thêm /trips/revenue hoặc /reports/revenue)
```

### 3. **Không Có Route**
```
- Employees? (có useUsers hook nhưng không staff management page)
- Finance/Accounting? (có useAccountingPeriods hook nhưng không page riêng)
```

---

## 🎨 DASHBOARD VARIANTS (Chưa sử dụng đầy đủ)

Có **3 dashboard implementations** nhưng chỉ `Dashboard.tsx` được load:

```
Location: src/pages/dashboard/
Files:
  ├─ Dashboard.tsx             (Entry point - imports DashboardContainer)
  ├─ DashboardContainer.tsx    (Main layout container)
  ├─ DashboardSimple.tsx       📌 Minimal view
  ├─ DashboardBalanced.tsx     📌 Default balanced view  
  ├─ DashboardProfessional.tsx 📌 Advanced analytics view
  ├─ DashboardOverview.tsx     (Stats widgets)
  ├─ DashboardFilterBar.tsx    (Filter controls)
  └─ types.ts                  (TypeScript definitions)
```

**Status:** Chỉ một variant được activate tại một thời điểm. Có thể thêm user preference toggle.

---

## 🧩 COMPONENT DIRECTORY STRUCTURE

```
src/components/
├── auth/                 (1 file)
│   └─ ProtectedRoute.tsx        - Route protection middleware
│
├── chat/                 (1 file)
│   └─ GeminiChat.tsx            - AI Chat integration (Gemini API)
│
├── dashboard/            (6 files)
│   ├─ DashboardContainer.tsx
│   ├─ DashboardOverview.tsx
│   ├─ DashboardFilterBar.tsx
│   ├─ DashboardSimple.tsx
│   ├─ DashboardBalanced.tsx
│   └─ DashboardProfessional.tsx
│
├── dispatch/             (3 files)
│   ├─ DayViewTimeline.tsx       - Calendar day view
│   ├─ DispatchOrderPrintTemplate.tsx - Print template
│   └─ DispatchTripDrawer.tsx    - Trip drawer modal
│
├── drivers/              (2 files)
│   ├─ DriverFilter.tsx
│   └─ DriverImportDialog.tsx
│
├── vehicles/             (3 files)
│   ├─ ColumnChooser.tsx         - Dynamic column selection
│   ├─ ExcelFilter.tsx
│   └─ VehicleMapView.tsx        - Map visualization
│
├── settings/             (4 files)
│   ├─ AISettingsForm.tsx        - Gemini AI config
│   ├─ ChangePasswordForm.tsx
│   ├─ GDriveSettingsForm.tsx    - Google Drive integration
│   └─ LanSettingsForm.tsx       - LAN server config
│
├── layout/               (3 files)
│   ├─ AppLayout.tsx      ✨ Main layout wrapper
│   ├─ AppSidebar.tsx     ✨ Navigation sidebar
│   └─ AppHeader.tsx      ✨ Top header bar
│
├── customers/            (N files) - Customer management components
├── routes/               (N files) - Route management components
├── trips/                (N files) - Trip/revenue components
├── reports/              (N files) - Report components
├── common/               (N files) - Reusable utilities
├── shared/               (N files) - Shared components (DataTable, PageHeader, etc.)
└── ui/                   (N files) - shadcn/ui components
```

---

## 🔗 CUSTOM HOOKS (26 total)

| Hook | Purpose | Used In |
|------|---------|---------|
| `useAuth()` | Role-based auth context | AppSidebar, ProtectedRoute |
| `useDashboard()` | Dashboard data & stats | Dashboard pages |
| `useVehicles()` | Vehicle CRUD & list | Vehicles page, dependency check |
| `useDrivers()` | Driver CRUD & list | Drivers page, dependency check |
| `useRoutes()` | Route CRUD & list | Routes page, dependency check |
| `useCustomers()` | Customer CRUD | Customers page, dependency check |
| `useTrips()` | Trip entry & analytics | Trips, Reports |
| `useExpenses()` | Expense tracking | Expenses |
| `useTransportOrders()` | Order management | TransportOrders |
| `useMaintenance()` | Maintenance scheduling | Maintenance |
| `useTires()` | Tire inventory | TireInventory |
| `useInventory()` | Inventory system | TireInventory |
| `useAlerts()` | Alert settings | Alerts |
| `useUsers()` | User management | Settings |
| `useReportData()` | Report generation | Reports |
| `useCompanySettings()` | Company config | Settings |
| `useDataManagement()` | Data import/export | Multiple pages |
| `useAccountingPeriods()` | Accounting periods | (Unused page?) |
| `useNotificationSettings()` | Notifications | Settings |
| `useSecuritySettings()` | Security config | Settings |
| `useTripWorkflow()` | Trip workflow states | Trips |
| `useBulkDelete()` | Batch delete operation | Data tables |
| `usePermissions()` | Permission checking | (Utility) |
| `use-toast()` | Toast notifications | UI feedback |
| `use-mobile()` | Mobile detection | Responsive design |
| `use-auth.ts` | Auth context hook | Auth system |

---

## 📱 LAYOUT STRUCTURE

```
AppLayout (Main Container)
├── AppSidebar (Navigation)
│   ├── Logo ("FleetPro")
│   ├── Nav Items (15 routes)
│   │   ├── Role-based filtering
│   │   ├── Master data dependency checks
│   │   └── Access locks (🔒 for disabled items)
│   └── Collapse button
│
├── AppHeader (Top bar)
│   └── (Notifications, User menu, etc.)
│
├── Main Content Area
│   └── <children> (Page content)
│       └── Suspense fallback: PageSkeleton
│
└── GeminiChat (Side panel)
    └── AI Chat assistant
```

---

## ⭐ BUILT-IN FEATURES (Code Level)

### ✅ Fully Implemented
- ✨ **Role-Based Access Control (RBAC)** - 6 roles with granular permissions
- 📊 **Data Tables with Advanced Filtering** - Column filters, sorting, pagination
- 📁 **Excel Import/Export** - Multiple data types support
- 🗺️ **Map Visualization** - VehicleMapView for tracking
- 🎛️ **Settings Panel** - AI (Gemini), GDrive, LAN, Password management
- 📅 **Date Range Filtering** - Month/Week/Quarter views
- 🔐 **JWT/Token Authentication** - Protected routes
- 📞 **Notifications/Alerts** - Toast system + alert settings
- 🎤 **AI Chat Integration** - Gemini chat sidebar
- 🖨️ **Print Templates** - Dispatch order printing
- 🔄 **Data Synchronization** - Google Drive integration
- 📊 **Multiple Dashboard Views** - Simple, Balanced, Professional

### ⚠️ Partially Implemented / Hidden
- 📈 **Trip Revenue Analytics** (TripsRevenue.tsx - not exposed)
- 👥 **User Management** (useUsers hook - no dedicated page?)
- 📊 **Accounting Periods** (useAccountingPeriods - orphaned hook)
- 📋 **Master Data Dependency** (Implicit validation, not UI-friendly)

### ❌ Not Visible
- Employees/Staff module
- Finance/GL module
- Advanced reporting with parameterized queries

---

## 🚀 PERFORMANCE OPTIMIZATIONS

```
✅ Lazy Loading     - All pages use React.lazy()
✅ Query Caching    - React Query with 30s staleTime, 5min gcTime
✅ No Refetch Focus - refetchOnWindowFocus: false (mobile-friendly)
✅ Single Retry     - Network requests retry once only
✅ Electron Support - HashRouter for file:// protocol compatibility
```

---

## 📦 DEPENDENCY FLOW DIAGRAM

```
Public Access
      ↓
   /auth (Auth.tsx)
      ↓
ProtectedRoute
      ↓
┌─────────────────────────────────────────────┐
│ Requires MASTER DATA:                       │
│ ┌─ Xe ✅                                    │
│ ┌─ Tài xế ✅                                │
│ ┌─ Tuyến đường ✅                           │
│ ┌─ Khách hàng ✅                            │
└─────────────────────────────────────────────┘
      ↓
   Dashboard (All roles)
      ↓
┌──────────┬──────────┬──────────┬──────────┐
│ Vehicles │ Drivers  │ Routes   │ Customer │
│ (Master) │ (Master) │ (Master) │ (Master) │
└──────────┴──────────┴──────────┴──────────┘
      ↓
┌──────────┬──────────┬──────────┬──────────┐
│ Trips    │ Expenses │ Dispatch │ Orders   │
│ (Apps)   │ (Apps)   │ (Apps)   │ (Apps)   │
└──────────┴──────────┴──────────┴──────────┘
```

---

## 🎯 RECOMMENDATIONS

### Immediate Actions (Available Features Not Exposed)
- [ ] **Add `/trips/revenue` route** - Integrate TripsRevenue.tsx
- [ ] **Add Dashboard Variant Selector** - Let users switch between Simple/Balanced/Professional
- [ ] **Create Staff/Employees page** - Leverage useUsers hook
- [ ] **Review Accounting Periods** - Why is hook orphaned?

### Future Enhancements
- [ ] **Advanced Reporting Module** - Parameterized queries, custom exports
- [ ] **Predictive Analytics** - AI-powered forecasting
- [ ] **Mobile App** - React Native version
- [ ] **Real-time Collaboration** - WebSocket notifications
- [ ] **Geo-fencing** - Advanced dispatch optimization
- [ ] **Driver Performance Dashboard** - Individual metrics
- [ ] **Cost Analysis** - Route optimization suggestions

---

## 📝 File Summary

**Total Pages:** 18 files  
- 15 routes (visible)
- 1 auth page
- 1 not found page
- 1 unused template (Index.tsx)
- **Hidden: 1** (TripsRevenue.tsx)

**Total Components:** 100+ across subdirectories  
**Total Hooks:** 26 custom hooks

**Codebase Status:** ✅ Well-structured, mostly complete, some features not exposed

Generated: 2026-03-25
