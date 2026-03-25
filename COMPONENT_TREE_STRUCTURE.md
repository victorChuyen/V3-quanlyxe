# 🌳 FleetPro V3 - Component Tree & Module Overview

## 📦 APPLICATION MODULE STRUCTURE

```
V3-quanlyxe/
├─ index.html                 (Electron entry point)
├─ src/
│  ├─ main.tsx               (React app entry - creates root + error boundary)
│  ├─ App.tsx                (Router + Auth provider + Query client)
│  ├─ vite-env.d.ts
│  │
│  ├─ pages/                 (18 page components)
│  │  ├─ Dashboard.tsx       ✅ (default dashboard)
│  │  ├─ Vehicles.tsx        ✅
│  │  ├─ Drivers.tsx         ✅
│  │  ├─ Routes.tsx          ✅
│  │  ├─ Customers.tsx       ✅
│  │  ├─ Trips.tsx           ✅ (main operational page)
│  │  ├─ TripsRevenue.tsx    🔴 (hidden - advanced revenue)
│  │  ├─ Expenses.tsx        ✅
│  │  ├─ TransportOrders.tsx ✅
│  │  ├─ Dispatch.tsx        ✅
│  │  ├─ Maintenance.tsx     ✅
│  │  ├─ Reports.tsx         ✅
│  │  ├─ Alerts.tsx          ✅
│  │  ├─ Settings.tsx        ✅
│  │  ├─ UserProfilePage.tsx ✅
│  │  ├─ Auth.tsx            ✅ (login page)
│  │  ├─ NotFound.tsx        ✅ (404)
│  │  ├─ Index.tsx           🔴 (template, unused)
│  │  │
│  │  ├─ dashboard/          (sub-components)
│  │  │  ├─ Dashboard.tsx
│  │  │  ├─ DashboardContainer.tsx
│  │  │  ├─ DashboardFilterBar.tsx
│  │  │  ├─ DashboardOverview.tsx
│  │  │  ├─ DashboardSimple.tsx        🟡 (variant 1)
│  │  │  ├─ DashboardBalanced.tsx      🟡 (variant 2 - default)
│  │  │  ├─ DashboardProfessional.tsx  🟡 (variant 3)
│  │  │  └─ types.ts
│  │  │
│  │  └─ inventory/
│  │     ├─ TireInventory.tsx
│  │     └─ tabs/...
│  │
│  ├─ components/             (100+ reusable components)
│  │  ├─ layout/              (3 components)
│  │  │  ├─ AppLayout.tsx          (main container)
│  │  │  ├─ AppSidebar.tsx         (navigation + role check)
│  │  │  └─ AppHeader.tsx          (top bar)
│  │  │
│  │  ├─ auth/                (1 component)
│  │  │  └─ ProtectedRoute.tsx     (auth middleware)
│  │  │
│  │  ├─ chat/                (1 component)
│  │  │  └─ GeminiChat.tsx         (AI assistant side panel)
│  │  │
│  │  ├─ dashboard/           (6 components)
│  │  │  ├─ DashboardContainer.tsx
│  │  │  ├─ DashboardOverview.tsx  (stats cards)
│  │  │  ├─ DashboardFilterBar.tsx
│  │  │  ├─ DashboardSimple.tsx
│  │  │  ├─ DashboardBalanced.tsx
│  │  │  └─ DashboardProfessional.tsx
│  │  │
│  │  ├─ dispatch/            (3 components)
│  │  │  ├─ DayViewTimeline.tsx           (calendar)
│  │  │  ├─ DispatchOrderPrintTemplate.tsx (print layout)
│  │  │  └─ DispatchTripDrawer.tsx        (drawer modal)
│  │  │
│  │  ├─ vehicles/            (3 components)
│  │  │  ├─ ColumnChooser.tsx    (dynamic column selection)
│  │  │  ├─ ExcelFilter.tsx      (filter controls)
│  │  │  └─ VehicleMapView.tsx   (GPS map visualization)
│  │  │
│  │  ├─ drivers/             (2 components)
│  │  │  ├─ DriverFilter.tsx       (advanced filter)
│  │  │  └─ DriverImportDialog.tsx (bulk import)
│  │  │
│  │  ├─ settings/            (4 components)
│  │  │  ├─ AISettingsForm.tsx         (Gemini config)
│  │  │  ├─ ChangePasswordForm.tsx     (security)
│  │  │  ├─ GDriveSettingsForm.tsx     (Google Drive config)
│  │  │  └─ LanSettingsForm.tsx        (LAN server config)
│  │  │
│  │  ├─ customers/           (N components)
│  │  │  └─ Customer CRUD forms & lists
│  │  │
│  │  ├─ routes/              (N components)
│  │  │  └─ Route CRUD form & list
│  │  │
│  │  ├─ trips/               (N components)
│  │  │  └─ Trip CRUD + workflow forms
│  │  │
│  │  ├─ reports/             (N components)
│  │  │  └─ Report generation & charts
│  │  │
│  │  ├─ shared/              (N components)
│  │  │  ├─ DataTable.tsx             (advanced table)
│  │  │  ├─ PageHeader.tsx            (page title bar)
│  │  │  ├─ PageSkeleton.tsx          (loading state)
│  │  │  ├─ StatusBadge.tsx           (status colors)
│  │  │  ├─ ExcelImportDialog.tsx     (import tool)
│  │  │  ├─ DateFilter.tsx            (date range picker)
│  │  │  ├─ ErrorBoundary.tsx         (error handler)
│  │  │  └─ ... (10+ more)
│  │  │
│  │  ├─ common/              (utility components)
│  │  │  ├─ ErrorBoundary.tsx
│  │  │  └─ ... (other shared utilities)
│  │  │
│  │  └─ ui/                  (shadcn/ui components)
│  │     ├─ button.tsx
│  │     ├─ dialog.tsx
│  │     ├─ input.tsx
│  │     ├─ select.tsx
│  │     ├─ table.tsx
│  │     ├─ form.tsx
│  │     ├─ date-picker.tsx
│  │     ├─ toaster.tsx
│  │     ├─ sonner.tsx
│  │     ├─ tooltip.tsx
│  │     └─ ... (20+ more UI components)
│  │
│  ├─ contexts/               (state management)
│  │  └─ AuthContext.tsx      (auth state + user role)
│  │
│  ├─ hooks/                  (26 custom hooks)
│  │  ├─ use-auth.ts              (auth context)
│  │  ├─ use-toast.ts             (toast notifications)
│  │  ├─ use-mobile.tsx           (responsive design)
│  │  ├─ useVehicles.ts           (vehicle CRUD)
│  │  ├─ useDrivers.ts            (driver CRUD)
│  │  ├─ useRoutes.ts             (route CRUD)
│  │  ├─ useCustomers.ts          (customer CRUD)
│  │  ├─ useTrips.ts              (trip CRUD)
│  │  ├─ useExpenses.ts           (expense CRUD)
│  │  ├─ useTransportOrders.ts    (order CRUD)
│  │  ├─ useMaintenance.ts        (maintenance CRUD)
│  │  ├─ useTires.ts              (tire CRUD)
│  │  ├─ useInventory.ts          (inventory management)
│  │  ├─ useAlerts.ts             (alert system)
│  │  ├─ useUsers.ts              (user management)
│  │  ├─ useDashboard.ts          (dashboard data)
│  │  ├─ useReportData.ts         (report generation)
│  │  ├─ useCompanySettings.ts    (company config)
│  │  ├─ useSecuritySettings.ts   (security config)
│  │  ├─ useNotificationSettings.ts (notification config)
│  │  ├─ useDataManagement.ts     (import/export)
│  │  ├─ useAccountingPeriods.ts  (accounting config)
│  │  ├─ usePermissions.ts        (permission checking)
│  │  ├─ useTripWorkflow.ts       (trip status machine)
│  │  └─ useBulkDelete.ts         (batch operations)
│  │
│  ├─ services/               (API & backend services)
│  │  ├─ api.ts              (REST client)
│  │  ├─ auth.service.ts     (login/logout/auth)
│  │  ├─ vehicle.service.ts
│  │  ├─ driver.service.ts
│  │  ├─ ... (service per entity)
│  │  └─ indexedDB.service.ts (offline storage)
│  │
│  ├─ domain/                (business logic)
│  │  ├─ entity/             (data models)
│  │  ├─ validator/          (validation rules)
│  │  ├─ calculator/         (business computations)
│  │  └─ ... (domain logic)
│  │
│  ├─ integrations/          (external API integrations)
│  │  ├─ gemini.ts           (Google Gemini AI)
│  │  ├─ gdrive.ts           (Google Drive sync)
│  │  └─ sheets.ts           (Google Sheets API)
│  │
│  ├─ lib/                   (utilities)
│  │  ├─ utils.ts            (general helpers)
│  │  ├─ formatters.ts       (number/date/currency formatting)
│  │  ├─ export.ts           (Excel/CSV export)
│  │  ├─ validators.ts       (input validation)
│  │  └─ constants.ts        (app constants)
│  │
│  ├─ types/                 (TypeScript definitions)
│  │  ├─ auth.ts
│  │  ├─ vehicle.ts
│  │  ├─ driver.ts
│  │  ├─ ... (type per entity)
│  │  └─ common.ts
│  │
│  ├─ offline-db/            (IndexedDB/SQLite for offline)
│  │  ├─ schema.ts           (database schema)
│  │  ├─ migrations/         (version migrations)
│  │  └─ ... (local storage handlers)
│  │
│  ├─ App.css
│  ├─ index.css              (global styles)
│  └─ App.test.tsx           (App component tests)
│
├─ electron/                 (Electron main process)
│  ├─ main.ts
│  ├─ preload.ts
│  └─ ... (Electron-specific code)
│
├─ public/                   (static assets)
│
├─ dist-electron/            (built Electron app)
├─ release/                  (release builds)
├─ e2e/                      (end-to-end tests)
│  └─ (Playwright test files)
│
├─ vitest.config.ts          (unit test config)
├─ playwright.config.ts      (e2e test config)
├─ tsconfig.json             (TypeScript config)
├─ vite.config.ts            (Vite build config)
├─ package.json              (dependencies)
└─ README.md
```

---

## 🔌 HOOK USAGE MAP

### Data CRUD Hooks (Query-based)

```
useVehicles()           → src/services/vehicle.service.ts
useDrivers()            → src/services/driver.service.ts
useRoutes()             → src/services/route.service.ts
useCustomers()          → src/services/customer.service.ts
useTrips()              → src/services/trip.service.ts
useExpenses()           → src/services/expense.service.ts
useTransportOrders()    → src/services/order.service.ts
useMaintenance()        → src/services/maintenance.service.ts
useTires()              → src/services/tire.service.ts
useInventory()          → src/services/inventory.service.ts
useUsers()              → src/services/user.service.ts
```

### Configuration Hooks

```
useCompanySettings()    → GET /api/settings/company
useSecuritySettings()   → GET /api/settings/security
useNotificationSettings() → GET /api/settings/notifications
useAccountingPeriods()  → GET /api/accounting/periods
```

### Feature Hooks

```
useDashboard()         → useVehicles + useTrips + useExpenses (aggregated)
useAlerts()            → GET /api/alerts/config
useReportData()        → Query multiple entities + aggregate
useTripWorkflow()      → Trip status state machine
useBulkDelete()        → DELETE /api/{entity}/bulk?ids=[]
usePermissions()       → Check role capabilities
useDataManagement()    → Import/export operations
```

### UI Hooks

```
use-auth()             → AuthContext
use-toast()            → sonner/toast library
use-mobile()           → Media query hook
```

---

## 🎯 REACT QUERY CONFIGURATION

**Location:** `src/App.tsx`

```javascript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,              // 30s freshness
      gcTime: 5 * 60_000,             // 5min cache retention
      retry: 1,                       // Single retry on failure
      refetchOnWindowFocus: false,    // Don't refetch on tab switch
    },
  },
});
```

---

## 🔐 AUTH CONTEXT STRUCTURE

```typescript
interface AuthContextType {
  user: User | null;
  role: UserRole;  // 'admin' | 'manager' | 'dispatcher' | 'accountant' | 'driver' | 'viewer'
  isAuthenticated: boolean;
  login: (email, password) => Promise<void>;
  logout: () => void;
  checkPermission: (action: string) => boolean;
}
```

---

## 📊 STATE MANAGEMENT LAYERS

```
1. React Query (Server State)
   ├─ Data fetching & caching
   ├─ Auto-sync from backend
   └─ Stale-time based refetch

2. React Context (Auth State)
   └─ User role & permissions

3. Local State (Component State)
   ├─ Form inputs (react-hook-form)
   ├─ UI toggles
   └─ Modal/drawer visibility

4. Offline Storage (IndexedDB/LocalStorage)
   └─ Fallback for Electron mode
```

---

## 🚀 LAZY LOADING STRATEGY

All pages are lazy-loaded for performance:

```typescript
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Vehicles = lazy(() => import("./pages/Vehicles"));
// ... all 18 pages
```

**Fallback:** `<PageSkeleton />` component during load

---

## 🌐 API LAYER

Base endpoint likely: `API_URL` environment variable

```
GET  /api/vehicles              - List all vehicles
POST /api/vehicles              - Create vehicle
GET  /api/vehicles/{id}         - Get vehicle detail
PUT  /api/vehicles/{id}         - Update vehicle
DELETE /api/vehicles/{id}       - Delete vehicle

[Similar CRUD pattern for all entities]

GET  /api/dashboard/stats       - Dashboard aggregated data
POST /api/auth/login            - User login
GET  /api/users/me              - Current user
GET  /api/reports/{type}        - Generate report
```

---

## 👥 ROLE PERMISSION MATRIX

| Feature | admin | manager | dispatcher | accountant | driver | viewer |
|---------|:-----:|:-------:|:----------:|:----------:|:------:|:------:|
| Dashboard | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Vehicles | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Drivers | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Routes | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Customers | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ |
| Trips | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ |
| Expenses | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ |
| Orders | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ |
| Dispatch | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Maintenance | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ |
| Tires | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ |
| Reports | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ |
| Alerts | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Settings | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Profile | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

---

## 📁 FILE COUNT SUMMARY

```
Pages:              18 files
  - 15 active routes
  - 1 auth page
  - 1 not found
  - 1 unused template
  - 1 hidden feature

Components:         100+ files
  - Dashboard variants: 6
  - Dispatch tools: 3
  - Vehicle tools: 3
  - Driver tools: 2
  - Settings forms: 4
  - Layout: 3
  - Auth: 1
  - Chat: 1
  - Shared/UI: 70+

Hooks:              26 custom hooks
Services:           15+ service files per entity
Types:              20+ type definition files
```

---

## 🎨 STYLING APPROACH

- **Framework:** Tailwind CSS
- **Component Library:** shadcn/ui
- **Icons:** lucide-react
- **Form Library:** react-hook-form + zod validation

---

## 🧪 TESTING SETUP

- **Unit Tests:** vitest
- **E2E Tests:** Playwright
- **Test Files:** 
  - `src/App.test.tsx`
  - `src/verify-rbac.test.ts`
  - `e2e/` folder (Playwright scenarios)

---

Generated: 2026-03-25  
Framework: React 18 + Vite + React Router v6  
State: React Query + React Context  
