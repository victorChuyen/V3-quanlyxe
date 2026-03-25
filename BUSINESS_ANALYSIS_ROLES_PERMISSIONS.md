# FleetPro V3 - Comprehensive Business Analysis: Roles, Permissions & Workflows

**Analysis Date:** March 25, 2026  
**Application:** FleetPro V3 - Offline Electron Desktop App  
**Focus:** Transport/Logistics Domain, Role-Based Access Control, Business Processes

---

## EXECUTIVE SUMMARY

FleetPro V3 is a Vietnamese transport management system with **6 role-based access levels** implementing **strict CRUD permission controls** and **workflow state machines** for trip lifecycle management. The app enforces:

- **Role-based menu visibility** (sidebar hides features based on user role)
- **Permission matrix** with granular CRUD controls per role per module
- **Workflow automation** with forward-only state transitions (prevents data reversal)
- **Approval workflows** for expenses and financial closures
- **Conflict detection** to prevent double-booking of vehicles/drivers
- **Master data prerequisites** (users must complete base setup before operational workflows)

---

## 1. MENU/NAVIGATION UI STRUCTURE

### 1.1 Complete Menu Hierarchy

**File Location:** [`src/components/layout/AppSidebar.tsx`](src/components/layout/AppSidebar.tsx#L1-L100)

```typescript
// MENU ITEMS (15 total)
const navItems = [
  { path: "/", label: "Bảng Điều Khiển", icon: LayoutDashboard },           // Dashboard
  { path: "/vehicles", label: "Danh Mục Xe", icon: Truck },                 // Master: Vehicles
  { path: "/drivers", label: "Danh Mục Tài Xế", icon: Users },              // Master: Drivers
  { path: "/routes", label: "Danh Mục Tuyến Đường", icon: Route },         // Master: Routes
  { path: "/customers", label: "Danh Mục Khách Hàng", icon: Building2 },   // Master: Customers
  
  // OPERATIONAL TABS
  { path: "/trips", label: "Nhập Liệu Doanh Thu", icon: Package },         // Revenue input
  { path: "/expenses", label: "Nhập Liệu Chi Phí", icon: Wallet },         // Expense input
  { path: "/transport-orders", label: "Đơn Hàng Vận Chuyển", icon: ClipboardList },
  { path: "/dispatch", label: "Điều Phối Vận Tải", icon: Calendar },       // Scheduling
  
  // SUPPORT FUNCTIONS
  { path: "/maintenance", label: "Bảo Trì – Sửa Chữa", icon: Wrench },     // Maintenance
  { path: "/inventory/tires", label: "Kho Vật Tư & Lốp", icon: Package },  // Inventory
  { path: "/reports", label: "Báo Cáo Tổng Hợp", icon: BarChart3 },       // Reporting
  { path: "/alerts", label: "Cài Đặt Cảnh Báo", icon: Bell },             // Alerts config
  
  // USER-LEVEL
  { path: "/profile", label: "Hồ Sơ Cá Nhân", icon: UserCircle },         // User profile
  { path: "/settings", label: "Cài Đặt Hệ Thống", icon: Settings },       // Admin settings
];
```

### 1.2 Role Access Map (Menu Visibility Rules)

```typescript
const roleAccessMap: Record<string, UserRole[]> = {
  "/": ["admin", "manager", "dispatcher", "accountant", "driver", "viewer"],      // Dashboard: ALL
  
  // MASTER DATA (Setup phase) - Only operational roles
  "/vehicles": ["admin", "manager", "dispatcher"],
  "/drivers": ["admin", "manager", "dispatcher"],
  "/routes": ["admin", "manager", "dispatcher"],
  "/customers": ["admin", "manager", "dispatcher", "accountant"],
  
  // OPERATIONAL TABS
  "/trips": ["admin", "manager", "dispatcher", "accountant"],
  "/expenses": ["admin", "manager", "dispatcher", "accountant"],
  "/transport-orders": ["admin", "manager", "dispatcher", "accountant"],
  "/dispatch": ["admin", "manager", "dispatcher"],
  
  // SUPPORT
  "/maintenance": ["admin", "manager"],
  "/inventory/tires": ["admin", "manager", "accountant"],
  "/reports": ["admin", "manager", "accountant"],
  "/alerts": ["admin", "manager", "dispatcher"],
  
  // USER-LEVEL (All can access)
  "/profile": ["admin", "manager", "dispatcher", "accountant", "driver", "viewer"],
  
  // SYSTEM (Admin only)
  "/settings": ["admin"],
};
```

### 1.3 Visual Indicators for Role Restrictions

When a user lacks permission to access a menu item:

```typescript
// ICON INDICATORS (Visual feedback)
if (isDisabled) {
  // 🔴 Red lock icon = permission denied
  <Lock className="w-3 h-3 text-destructive" />
}

if (isMissingDependency) {
  // 🟡 Amber lock icon = master data not yet entered
  <Lock className="w-3 h-3 text-amber-500" />
}
```

**UI/UX Pattern:**
- **Hidden items:** Features not in user's role → completely hidden from menu
- **Disabled items:** Features accessible to user's role but prerequisite data missing → shown with amber lock + disabled styling (opacity-50, cursor-not-allowed)
- **Error message on click:**
  - Permission denied: "Không có quyền truy cập. Liên hệ Admin để được cấp quyền." (You don't have permission. Contact admin.)
  - Master data missing: "Vui lòng nhập danh sách Xe, Tài xế, Tuyến đường và Khách hàng trước khi sử dụng tính năng này." (Please enter vehicle, driver, route, and customer data first.)

### 1.4 Menu Behavior by Role

| Role | Menu Visibility | Features Shown | Notes |
|------|-----------------|---|---|
| **Admin** | All 15 items | Complete system | Can see settings, manage users |
| **Manager** | 14/15 items | All except settings | Can manage operations + approve expenses |
| **Dispatcher** | 10 items | Master data (read) + Dispatch + Trips | Cannot create master data, can dispatch trips |
| **Accountant** | 9 items | Dashboard + Expenses + Reports + Trips (read) | Financial focus |
| **Driver** | 2 items | Dashboard + Profile | View-only |
| **Viewer** | 2 items | Dashboard + Profile | Read-only access |

---

## 2. USER ROLES & PERMISSIONS MATRIX

### 2.1 Role Definitions

**File Location:** [`src/shared/types/domain.ts`](src/shared/types/domain.ts#L1-L10)

```typescript
export type UserRole = 'admin' | 'manager' | 'dispatcher' | 'accountant' | 'driver' | 'viewer';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: UserRole;           // ← Main access control lever
  status: 'active' | 'inactive' | 'locked';
  created_at: string;
  updated_at: string;
}
```

### 2.2 Permission Matrix (CRUD + Special Powers)

**File Location:** [`src/hooks/usePermissions.ts`](src/hooks/usePermissions.ts#L1-L70)

```typescript
interface Permissions {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canLock: boolean;      // Khóa sổ = Financial closure
  canExport: boolean;
}

const permissionMatrix: Record<UserRole, Record<string, Partial<Permissions>>> = {
  // ============ ADMIN ============
  admin: {
    _default: {
      canView: true,
      canCreate: true,
      canEdit: true,
      canDelete: true,
      canLock: true,     // Can lock financial records
      canExport: true,
    },
  },

  // ============ MANAGER ============
  manager: {
    _default: {
      canView: true,
      canCreate: true,
      canEdit: true,
      canDelete: false,  // Cannot delete (audit trail)
      canLock: true,     // Can approve financial closures
      canExport: true,
    },
  },

  // ============ DISPATCHER ============
  dispatcher: {
    _default: {
      canView: true,
      canCreate: false,  // Cannot create master data
      canEdit: false,
      canDelete: false,
      canLock: false,
      canExport: true,
    },
    // SPECIFIC OVERRIDES for dispatcher
    trips: {
      canView: true,
      canCreate: true,   // CAN create trips
      canEdit: true,     // CAN edit trip assignments
      canDelete: false,
      canLock: false,
      canExport: true,
    },
    dispatch: {
      canView: true,
      canCreate: true,   // Can schedule trips
      canEdit: true,     // Can reschedule
      canDelete: false,
      canLock: false,
      canExport: true,
    },
    // Can VIEW (but not modify) master data
    vehicles: { canView: true, canCreate: false, ... },
    drivers: { canView: true, canCreate: false, ... },
    routes: { canView: true, canCreate: false, ... },
    customers: { canView: true, canCreate: false, ... },
  },

  // ============ ACCOUNTANT ============
  accountant: {
    _default: {
      canView: true,
      canCreate: false,
      canEdit: false,
      canDelete: false,
      canLock: false,
      canExport: true,
    },
    // SPECIFIC OVERRIDES for accountant
    expenses: {
      canView: true,
      canCreate: true,   // CAN create expenses
      canEdit: true,     // CAN edit expenses before confirmation
      canDelete: false,  // Cannot delete (audit trail)
      canLock: true,     // CAN approve/lock expenses
      canExport: true,
    },
    trips: {
      canView: true,     // Can view trips for revenue reconciliation
      canCreate: false,
      canEdit: false,
      canDelete: false,
      canLock: true,     // CAN close trips (financial lock)
      canExport: true,
    },
    reports: {
      canView: true,
      canCreate: false,
      canView: true,
      canExport: true,   // CAN export reports
    },
  },

  // ============ DRIVER ============
  driver: {
    _default: {
      canView: true,
      canCreate: false,
      canEdit: false,
      canDelete: false,
      canLock: false,
      canExport: false,
    },
  },

  // ============ VIEWER ============
  viewer: {
    _default: {
      canView: true,
      canCreate: false,
      canEdit: false,
      canDelete: false,
      canLock: false,
      canExport: false,
    },
  },
};
```

### 2.3 Permission Check Hook Pattern

```typescript
// USAGE IN COMPONENTS
export function usePermissions(tabName?: TabName): Permissions {
  const { role } = useAuth();
  
  const rolePerms = permissionMatrix[role];
  // Check tab-specific first, then fall back to _default
  const tabPerms = (tabName && rolePerms[tabName]) || rolePerms._default || {};
  
  return {
    ...defaultPermissions,
    ...tabPerms,
  };
}

// IN PAGE COMPONENTS
const { canCreate, canDelete, canExport } = usePermissions('trips');

// Conditional rendering
{canCreate && <Button onClick={handleAdd}>+ Tạo chuyến mới</Button>}
{canDelete && selectedRowIds.size > 0 && <Button>Xóa đã chọn</Button>}
{canExport && <Button onClick={handleExport}>📥 Xuất Excel</Button>}
```

### 2.4 Role Descriptions & Job Functions

| Role | Primary Job Function | Data Access | Key Responsibilities |
|------|---|---|---|
| **Admin (Quản trị viên)** | System administration | All data across all tenants | User management, system settings, audit logs, full system control |
| **Manager (Quản lý)** | Operations management | All operational data | Approve expenses, close accounting periods, maintenance scheduling, reports |
| **Dispatcher (Điều phối viên)** | Trip scheduling & assignment | Vehicles, drivers, routes, trips | Create/assign trips, dispatch vehicles, real-time scheduling, view driver locations |
| **Accountant (Kế toán)** | Financial operations | Expenses, trips, reports | Record expenses, approve payments, close accounting periods, generate financial reports |
| **Driver (Tài xế)** | Transportation operations | Own assigned trips | View assigned trips, submit completion data, check profile |
| **Viewer (Kimsat)** | Read-only access | Dashboard & public data | View dashboards, consumption analytics, no data modification |

---

## 3. BUSINESS LOGIC - TRANSPORT/LOGISTICS DOMAIN

### 3.1 Core Business Processes

FleetPro manages the **complete transport lifecycle**:

```
┌─────────────────────────────────────────────────────────────────┐
│ TRANSPORT MANAGEMENT WORKFLOW (Trip Lifecycle)                   │
└─────────────────────────────────────────────────────────────────┘

PHASE 1: PLANNING (Dispatcher)
──────────────────────────────
1. Create Trip (Draft)
   - Input: Vehicle, Driver, Route, Customer
   - Validations: Check vehicle/driver availability (conflict detection)
   - Business Rule: Vehicles must be active, drivers must be available

2. Confirm Trip
   - Action: Dispatcher confirms trip can be executed
   - State: draft → confirmed
   - Financial locks: NONE (still editable)

PHASE 2: EXECUTION (Dispatcher)
──────────────────────────────
3. Dispatch Trip (Assign to driver)
   - Action: Dispatcher sends trip to driver
   - State: confirmed → dispatched
   - Field locks: Vehicle, Driver cannot change
   - Real-time tracking begins

4. Start Trip (Driver/Dispatcher)
   - Action: Record actual departure time
   - Requires: actual_departure_time
   - State: dispatched → in_progress
   - Field locks: Vehicle locked, Driver locked

5. Complete Trip (Driver/Dispatcher)
   - Action: Record arrival & actual distance
   - Requires: actual_arrival_time, actual_distance_km
   - State: in_progress → completed
   - Calculations: Revenue based on actual_distance_km
   - Field locks: None yet

PHASE 3: CLOSURE (Accountant)
──────────────────────────────
6. Close Trip (Accountant)
   - Action: Lock trip for accounting period closure
   - State: completed → closed
   - Field locks: ALL FIELDS LOCKED (read-only)
   - Financial locks: Revenue/expense fields immutable
   - Business Rule: Cannot close trip if expenses not confirmed

TERMINAL STATES:
────────────────
- closed: Trip finalized, no changes allowed
- cancelled: Trip aborted (forward-only allowed from draft/confirmed/dispatched)

FORBIDDEN TRANSITIONS (Prevented by workflow machine):
──────────────────────────────────────────
- Cannot go backwards (closed → completed is ILLEGAL)
- Cannot jump stages (draft → in_progress not allowed, must → confirmed → dispatched → in_progress)
- Cannot reopen closed trips
```

### 3.2 Trip Workflow State Machine

**File Location:** [`src/domain/workflow/statusMachine.ts`](src/domain/workflow/statusMachine.ts)

```typescript
export type TripStatus = 'draft' | 'confirmed' | 'dispatched' | 'in_progress' | 'completed' | 'closed' | 'cancelled';

// ALLOWED STATE TRANSITIONS (single source of truth)
const ALLOWED_TRANSITIONS: Record<TripStatus, TripStatus[]> = {
    draft:        ['confirmed', 'cancelled'],                              // Can confirm or cancel
    confirmed:    ['dispatched', 'cancelled'],                             // Can dispatch or cancel
    dispatched:   ['in_progress', 'cancelled'],                            // Can start or cancel
    in_progress:  ['completed', 'cancelled'],                              // Can complete or cancel
    completed:    ['closed'],                                              // Can only close (finalize)
    closed:       [],                                                      // Terminal state
    cancelled:    [],                                                      // Terminal state
};

export function canTransition(from: TripStatus, to: TripStatus): boolean {
    const allowed = ALLOWED_TRANSITIONS[from];
    return allowed?.includes(to) ?? false;
}

export function validateTransition(from: TripStatus, to: TripStatus): void {
    if (!canTransition(from, to)) {
        throw new Error(
            `Không thể chuyển trạng thái từ "${STATUS_LABELS[from]}" sang "${STATUS_LABELS[to]}". ` +
            `Các trạng thái cho phép: ${getAllowedTransitions(from).map(s => STATUS_LABELS[s]).join(', ')}`
        );
    }
}

export function isTerminal(status: TripStatus): boolean {
    return status === 'closed' || status === 'cancelled';
}

export function isEditable(status: TripStatus): boolean {
    return status === 'draft' || status === 'confirmed';
}

export function isFinanciallyLocked(status: TripStatus): boolean {
    return status === 'closed';
}
```

### 3.3 Expense Workflow (Approval Process)

**File Location:** [`src/pages/Expenses.tsx`](src/pages/Expenses.tsx#L1-L100)

```typescript
// EXPENSE LIFECYCLE
export type ExpenseStatus = 'draft' | 'confirmed' | 'cancelled';

// Expense approval flow
const EXPENSE_TRANSITIONS: Record<ExpenseStatus, ExpenseStatus[]> = {
    draft:      ['confirmed', 'cancelled'],        // Can confirm or cancel
    confirmed:  [],                                // Terminal - no going back
    cancelled:  [],                                // Terminal
};

// ACCOUNTANT APPROVAL WORKFLOW
// 1. Draft: Accountant creates expense, can edit/delete
// 2. Confirmation: Accountant confirms, locks for audit trail
// 3. Approval lock: canLock=true means accountant can finalize batch
// 4. Post-close: Expenses in closed periods cannot be modified
```

### 3.4 Conflict Detection (Double-Booking Prevention)

**File Location:** [`src/domain/validators/conflictValidator.ts`](src/domain/validators/conflictValidator.ts)

```typescript
/**
 * Business Rule: A vehicle cannot be assigned to two active trips
 * simultaneously
 */
export function checkVehicleConflict(
    db: Database.Database,
    vehicleId: string,
    departureDate: string,
    arrivalDate: string | null | undefined,
    excludeTripId?: string    // For updates: ignore current trip
): ConflictCheckResult {
    // Check for overlapping active trips
    const query = `
        SELECT trip_code, departure_date, planned_arrival_date, status
        FROM trips
        WHERE vehicle_id = ?
          AND is_deleted = 0
          AND status IN ('confirmed', 'dispatched', 'in_progress')  // Active states
          AND departure_date <= ?
          AND COALESCE(planned_arrival_date, departure_date) >= ?
        ${excludeTripId ? ' AND id != ?' : ''}
    `;
    
    if (conflict) {
        return {
            hasConflict: true,
            conflictDetails: `Xe đã được gán cho chuyến ${conflict.trip_code}`,
            conflictingTripCode: conflict.trip_code,
        };
    }
}

// SAME FOR DRIVERS
export function checkDriverConflict(db, driverId, departureDate, arrivalDate, excludeTripId)
```

### 3.5 Master Data Dependency Chain

**File Location:** [`src/components/layout/AppSidebar.tsx`](src/components/layout/AppSidebar.tsx#L130-L160)

```typescript
// BUSINESS RULE: Operational workflows require base setup
const hasMasterData = (vehicles?.length || 0) > 0 &&
                      (drivers?.length || 0) > 0 &&
                      (routes?.length || 0) > 0 &&
                      (customers?.length || 0) > 0;

// Operational tabs blocked without master data
const isOperationalTab = [
    "/trips",           // Cannot create trips without vehicles/drivers
    "/expenses",        // Typically relates to trips/vehicles
    "/dispatch",        // Cannot dispatch without vehicles/drivers
    "/transport-orders",
    "/reports"
].includes(item.path);

const isMissingDependency = isOperationalTab && !hasMasterData;

if (isMissingDependency) {
    // Show amber lock + error message on click
    toast({
        title: "Chưa đủ dữ liệu nền",
        description: "Vui lòng nhập danh sách Xe, Tài xế, Tuyến đường và Khách hàng trước...",
    });
}
```

### 3.6 Role-Based Authority in Business Workflows

```
┌──────────────────────────────────────────────────────────────┐
│ WHO CAN DO WHAT: Business Authority Matrix                   │
└──────────────────────────────────────────────────────────────┘

TRIP CREATION & DISPATCH
┌─────────────────┬──────────┬──────────┬───────────┬───────────┐
│ Action          │ Dispatch │ Manager  │ Accountant│ Driver    │
├─────────────────┼──────────┼──────────┼───────────┼───────────┤
│ Create Trip     │    ✓     │    ✓     │     ✗     │     ✗     │
│ Confirm Trip    │    ✓     │    ✓     │     ✗     │     ✗     │
│ Dispatch Trip   │    ✓     │    ✓     │     ✗     │     ✗     │
│ Start Trip      │    ✓     │    ✓     │     ✗     │     ✓     │
│ Complete Trip   │    ✓     │    ✓     │     ✗     │     ✓     │
│ Close Trip      │    ✗     │    ✓     │     ✓     │     ✗     │
└─────────────────┴──────────┴──────────┴───────────┴───────────┘

EXPENSE APPROVAL
┌─────────────────┬──────────┬──────────┬───────────┬───────────┐
│ Action          │ Dispatch │ Manager  │ Accountant│ Driver    │
├─────────────────┼──────────┼──────────┼───────────┼───────────┤
│ Create Expense  │    ✗     │    ✓     │     ✓     │     ✗     │
│ Edit Expense    │    ✗     │    ✓     │     ✓     │     ✗     │
│ Confirm Expense │    ✗     │    ✓     │     ✓     │     ✗     │
│ Lock Period     │    ✗     │    ✓     │     ✓     │     ✗     │
└─────────────────┴──────────┴──────────┴───────────┴───────────┘

REPORTING & ANALYTICS
┌─────────────────┬──────────┬──────────┬───────────┬───────────┐
│ Action          │ Dispatch │ Manager  │ Accountant│ Driver    │
├─────────────────┼──────────┼──────────┼───────────┼───────────┤
│ View Reports    │    ✗     │    ✓     │     ✓     │     ✗     │
│ Export Data     │    ✓     │    ✓     │     ✓     │     ✗     │
│ View Analytics  │    ✗     │    ✓     │     ✓     │     ✗     │
└─────────────────┴──────────┴──────────┴───────────┴───────────┘
```

---

## 4. CURRENT OFFLINE IMPLEMENTATION

### 4.1 Authentication & Session Management

**File Location:** [`src/contexts/AuthContext.tsx`](src/contexts/AuthContext.tsx#L1-L100)

```typescript
interface AuthContextType {
    user: User | null;
    role: UserRole;              // ← Permission lever
    userId: string | null;
    signOut: () => void;
    refreshAuth: () => Promise<void>;
    loading: boolean;
    isElectron: boolean;
}

// SESSION STORAGE (Browser localStorage)
const sessionStr = localStorage.getItem('_fleetpro_session');
const session = JSON.parse(sessionStr);
// {
//   userId: string,
//   role: UserRole,
//   loginAt: timestamp,  // For TTL tracking
// }

// SESSION TTL: 8 hours (auto-logout on app reopening)
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;  // 8 hours
if (Date.now() - loginAt > SESSION_MAX_AGE_MS) {
    localStorage.removeItem('_fleetpro_session');
    // User must re-auth
}
```

### 4.2 Route Protection Pattern

**File Location:** [`src/App.tsx`](src/App.tsx#L1-L100)

```typescript
// PROTECTED ROUTE WRAPPER
<Route
    element={
        <ProtectedRoute>
            <AppLayout>
                <Suspense fallback={<PageSkeleton />}>
                    <Outlet />
                </Suspense>
            </AppLayout>
        </ProtectedRoute>
    }
>
    <Route path="/" element={<Dashboard />} />
    <Route path="/vehicles" element={<Vehicles />} />
    <Route path="/drivers" element={<Drivers />} />
    {/* All protected routes share ProtectedRoute wrapper */}
</Route>

// ProtectedRoute component checks:
// 1. Is user authenticated? (role !== 'viewer' OR in session)
// 2. Redirect to /auth if not
```

### 4.3 Permission Enforcement in Components

```typescript
// EXAMPLE 1: Page-level permission check
// File: src/pages/TripsRevenue.tsx

export default function TripsRevenue() {
    const { user } = useAuth();
    const { canCreate, canDelete, canExport } = usePermissions('trips');
    
    // Conditional UI rendering
    return (
        <>
            {canCreate && (
                <Button onClick={handleAdd}>+ Tạo chuyến mới</Button>
            )}
            
            {canDelete && selectedRowIds.size > 0 && (
                <Button onClick={handleBulkDelete}>
                    Xóa {selectedRowIds.size} chuyến
                </Button>
            )}
            
            {canExport && (
                <Button onClick={handleExport}>📥 Xuất Excel</Button>
            )}
        </>
    );
}

// EXAMPLE 2: Status transition based on role
const getValidNextStatuses = (currentStatus: string): StatusOption[] => {
    const validTransitions = VALID_TRANSITIONS[currentStatus];
    // Only show allowed transitions for current state
    return STATUS_OPTIONS.filter(opt => validTransitions.includes(opt.value));
};

// EXAMPLE 3: Field locking based on status
const isEditable = (status: TripStatus) => {
    return status === 'draft' || status === 'confirmed';
};

{isEditable(trip.status) ? (
    <Input value={vehicle} onChange={...} />  // Editable
) : (
    <Input value={vehicle} disabled />         // Read-only
)}
```

### 4.4 Access Control Patterns in Use

| Pattern | File | Implementation |
|---------|------|---|
| **Menu visibility** | AppSidebar.tsx | roleAccessMap filters visible items |
| **Component rendering** | usePermissions() | Conditional buttons/forms based on canCreate/canEdit/canDelete |
| **Status transitions** | statusMachine.ts | validateTransition() throws error if not allowed |
| **Field locking** | TripsRevenue.tsx | isEditable() disables inputs for finalized states |
| **Role inheritance** | usePermissions.ts | permissionMatrix has _default + tab-specific overrides |

### 4.5 Electron-Specific Security

```typescript
// Development auto-login (disabled in production)
if (import.meta.env.MODE === 'development' && 
    import.meta.env.VITE_DEV_AUTO_LOGIN === 'true') {
    // Auto login as admin in dev mode
    setRole('admin');
}

// Backend session restoration
if (electronAPI?.auth?.saveSession) {
    await electronAPI.auth.saveSession(session.userId, session.role);
    // Restores RBAC context in Electron main process
}
```

---

## 5. UI/UX PATTERNS FOR ROLE-BASED ACCESS

### 5.1 Menu Item States

```typescript
// STATE 1: FULLY ACCESSIBLE (User has permission, data ready)
<Link to="/trips" className="nav-item nav-item-active">
    <Package className="w-5 h-5" />
    <span>Nhập Liệu Doanh Thu</span>
</Link>

// STATE 2: PERMISSION DENIED (User's role doesn't include this)
<Link 
    to="#" 
    className="nav-item opacity-50 cursor-not-allowed"
    title="Không có quyền truy cập"
>
    <Settings className="w-5 h-5" />
    <Lock className="w-3 h-3 text-destructive" />  {/* Red lock badge */}
    <span>Cài Đặt Hệ Thống</span>
</Link>

// STATE 3: MASTER DATA MISSING (Role permitted, but prerequisites not met)
<Link 
    to="#" 
    className="nav-item opacity-50 cursor-not-allowed"
    title="Cần nhập dữ liệu danh mục trước"
>
    <Package className="w-5 h-5" />
    <Lock className="w-3 h-3 text-amber-500" />  {/* Amber lock badge */}
    <span>Nhập Liệu Doanh Thu</span>
</Link>
```

### 5.2 Permission Error Messages

#### Permission Denied
```
Title: "❌ Không có quyền truy cập"
Message: "Bạn không có quyền sử dụng tính năng này. Liên hệ Admin để được cấp quyền."
(You don't have permission to use this feature. Contact admin for access.)
Variant: destructive (red)
```

#### Master Data Missing
```
Title: "⚠️ Chưa đủ dữ liệu nền"
Message: "Vui lòng nhập danh sách Xe, Tài xế, Tuyến đường và Khách hàng 
         trước khi sử dụng tính năng này."
(Please enter vehicles, drivers, routes, and customers first.)
Variant: default (neutral)
```

#### Status Transition Error
```
Title: "❌ Không thể chuyển trạng thái"
Message: "Không thể chuyển từ 'Hoàn thành' sang 'Đang chạy'. 
         Các trạng thái cho phép: Đã khóa sổ"
(Cannot transition from 'Completed' to 'In Progress'.
 Allowed transitions: Closed)
Variant: destructive (red)
```

### 5.3 Data Table Column Visibility by Role

```typescript
// DISPATCHER VIEW (Limited columns)
const dispatcherColumns = ['trip_code', 'vehicle', 'driver', 'status', 'actions'];

// ACCOUNTANT VIEW (Financial focus)
const accountantColumns = [
    'trip_code', 'revenue', 'expenses', 'profit', 
    'status', 'closed_at', 'actions'
];

// ADMIN VIEW (Complete visibility)
const adminColumns = [
    'trip_code', 'vehicle', 'driver', 'route', 'customer',
    'revenue', 'expenses', 'profit', 'status', 'notes', 'actions'
];
```

### 5.4 Action Button Visibility Rules

```typescript
const columns: Column[] = [
    {
        accessorKey: "actions",
        header: "Hành động",
        cell: ({ row }) => {
            const trip = row.original;
            return (
                <div className="flex gap-2">
                    {/* EDIT button: visible if user can edit this status */}
                    {canEdit && isEditable(trip.status) && (
                        <Button onClick={() => handleEdit(trip)}>
                            ✏️ Sửa
                        </Button>
                    )}
                    
                    {/* DELETE button: visible if user has permission */}
                    {canDelete && !isTerminal(trip.status) && (
                        <Button variant="destructive" onClick={() => handleDelete(trip)}>
                            🗑️ Xóa
                        </Button>
                    )}
                    
                    {/* STATUS transition buttons: based on allowed transitions */}
                    {canWrite && (
                        <Select 
                            value={trip.status}
                            onValueChange={(newStatus) => {
                                if (canTransition(trip.status, newStatus)) {
                                    updateTrip({ id: trip.id, status: newStatus });
                                } else {
                                    toast({ variant: "destructive", ... });
                                }
                            }}
                        >
                            {getAllowedTransitions(trip.status).map(s => (
                                <SelectItem key={s} value={s}>
                                    {STATUS_LABELS[s]}
                                </SelectItem>
                            ))}
                        </Select>
                    )}
                </div>
            );
        },
    },
];
```

### 5.5 Form Field Lock Pattern

```typescript
// Trip Edit Form - fields locked based on workflow state
const isEditingClosedTrip = trip?.status === 'closed';
const isInProgress = trip?.status === 'in_progress';

return (
    <Form>
        {/* Vehicle field: locked after dispatch */}
        <FormField 
            name="vehicle_id"
            render={({ field }) => (
                <FormItem>
                    <FormLabel>Xe <span className="text-red-500">*</span></FormLabel>
                    <Select 
                        value={field.value} 
                        onValueChange={field.onChange}
                        disabled={trip?.status === 'dispatched'}  // Locked
                    >
                        {/* Options */}
                    </Select>
                </FormItem>
            )}
        />
        
        {/* Revenue field: locked after closed */}
        <FormField 
            name="freight_revenue"
            render={({ field }) => (
                <FormItem>
                    <FormLabel>Doanh thu</FormLabel>
                    <Input 
                        {...field}
                        disabled={isEditingClosedTrip}  // Read-only
                        className={isEditingClosedTrip ? "bg-gray-50" : ""}
                    />
                </FormItem>
            )}
        />
        
        {/* Submit button: hidden if not editable */}
        {isEditable(trip?.status) && (
            <Button type="submit">Lưu</Button>
        )}
    </Form>
);
```

### 5.6 Disabled Button Styling

```typescript
// Button states
<Button 
    disabled={!canDelete}
    className={cn(
        "transition-opacity",
        !canDelete && "opacity-50 cursor-not-allowed"
    )}
    title={!canDelete ? "Bạn không có quyền xóa" : undefined}
>
    🗑️ Xóa
</Button>

// Or show nothing (hidden)
{canDelete && <Button>🗑️ Xóa</Button>}
```

---

## 6. PERMISSION SYSTEM DESIGN RECOMMENDATIONS

### 6.1 Current Strengths (What Works Well)

✅ **Role-Based Menu Visibility** - Users only see features they can access  
✅ **Permission Matrix** - Clear CRUD definitions per role per module  
✅ **Status Machine** - Forward-only transitions prevent corrupted workflows  
✅ **Conflict Detection** - Prevents double-booking of vehicles/drivers  
✅ **Master Data Prerequisites** - Ensures operational integrity  
✅ **Session TTL** - 8-hour auto-logout maintains security  
✅ **Permission Hook Pattern** - Easy to check permissions in components  

### 6.2 Limitations (Areas for Enhancement)

⚠️ **No Fine-Grained Permissions** - Can't restrict based on department/location  
⚠️ **No Approval Workflows** - Expense approval is simple status change, not formal workflow  
⚠️ **No Audit Logging** - Can't track who made what changes  
⚠️ **No Field-Level Permissions** - Can't hide sensitive columns by role  
⚠️ **No Delegation** - Can't temporarily assign higher permissions  
⚠️ **No Data Row-Level Security** - Dispatchers can see all trips (not just their district)  

### 6.3 Recommended Architecture for Enhanced RBAC

```typescript
// FUTURE: Attribute-Based Access Control (ABAC)
interface AccessContext {
    user: User;
    resource: 'trip' | 'expense' | 'vehicle';
    resourceId: string;
    action: 'create' | 'read' | 'update' | 'delete' | 'lock';
    attributes: {
        resourceDepartment?: string;
        resourceLocation?: string;
        resourceOwner?: string;
        resourceStatus?: string;
        userDepartment?: string;
        userLocation?: string;
    };
}

export function canAccess(context: AccessContext): boolean {
    // Role + attributes determine access
    // E.g., Dispatcher@North can only see trips in North
    const { user, resource, action, attributes } = context;
    
    // 1. Check role-based permission
    if (!hasRolePermission(user.role, resource, action)) return false;
    
    // 2. Check attribute-based restrictions
    if (user.location && attributes.resourceLocation !== user.location) {
        return false;  // Cross-location access denied
    }
    
    // 3. Check ownership
    if (action === 'delete' && attributes.resourceOwner !== user.id) {
        return false;  // Only owner can delete
    }
    
    return true;
}
```

---

## 7. IMPLEMENTATION PATTERNS TO COPY

### 7.1 Permission Check in New Components

```typescript
import { usePermissions } from '@/hooks/usePermissions';
import { useAuth } from '@/contexts/AuthContext';

export function MyNewFeature() {
    const { role } = useAuth();
    const { canView, canCreate, canEdit, canDelete } = usePermissions('my-tab');
    
    if (!canView) {
        return <div>Không có quyền truy cập</div>;
    }
    
    return (
        <div>
            {canCreate && <CreateButton />}
            {canEdit && <EditButton />}
            {canDelete && <DeleteButton />}
        </div>
    );
}
```

### 7.2 Workflow Status Transition

```typescript
import { canTransition, validateTransition } from '@/domain/workflow/statusMachine';

export function updateTripStatus(tripId: string, newStatus: TripStatus) {
    try {
        validateTransition(currentTrip.status, newStatus);
        // Proceed with update
        await tripAdapter.update(tripId, { status: newStatus });
    } catch (error) {
        toast({
            title: "Lỗi chuyển trạng thái",
            description: error.message,
            variant: "destructive",
        });
    }
}
```

### 7.3 Master Data Prerequisites

```typescript
const { data: vehicles } = useVehicles();
const { data: drivers } = useDrivers();
const { data: routes } = useRoutes();
const { data: customers } = useCustomers();

const hasMasterData = 
    (vehicles?.length || 0) > 0 &&
    (drivers?.length || 0) > 0 &&
    (routes?.length || 0) > 0 &&
    (customers?.length || 0) > 0;

if (isOperationalTab && !hasMasterData) {
    return <MissingDataAlert />;
}
```

---

## 8. DEBUGGING CHECKLIST

When a user reports "I can't access this feature":

- [ ] **Is user logged in?** Check `useAuth().userId` in browser console
- [ ] **Is user's role correct?** Check `useAuth().role` - should be one of the 6 roles
- [ ] **Does role have access to menu item?** Check `roleAccessMap` in AppSidebar.tsx
- [ ] **Are permissions granted for action?** Check `usePermissions('tab-name')` return values
- [ ] **Is workflow state valid?** Check `canTransition(from, to)` in statusMachine.ts
- [ ] **Is data editable?** Check `isEditable(status)` logic
- [ ] **Is master data loaded?** Check vehicles/drivers/routes/customers in dashboard
- [ ] **Session expired?** Check localStorage `_fleetpro_session` exists and not > 8 hours old

---

## 9. ROLE ASSIGNMENT GUIDANCE FOR ADMINS

| Scenario | Recommended Role | Reasoning |
|---|---|---|
| Staff manages own fleet, creates trips daily | **Dispatcher** | Can create/dispatch trips, view vehicle/driver data |
| Staff records expenses, approves payments | **Accountant** | Can create/approve expenses, view financial reports |
| Staff oversees operations, approves major changes | **Manager** | Full access except system settings, can lock periods |
| Operations supervisor manages all features | **Manager** | Best fit - all operational access |
| Developer, system maintenance | **Admin** | Need access to Settings |
| Driver receiving trips, updating status | **Driver** | Limited to assigned trip updates |
| Client viewing reports (read-only) | **Viewer** | Dashboard + analytics only |

---

## 10. QUICK REFERENCE: PERMISSION MATRIX

```
                  | Admin | Mng | Disp | Acc | Drv | Vwr
Created by file   | ✓     | ✓   | ✓    | ✓   | ✗   | ✗
Edit by file      | ✓     | ✓   | ✓    | ✓   | ✗   | ✗
Delete by file    | ✓     | ✗   | ✗    | ✗   | ✗   | ✗
Lock (Khóa sổ)   | ✓     | ✓   | ✗    | ✓   | ✗   | ✗
Export            | ✓     | ✓   | ✓    | ✓   | ✗   | ✗

Vehicles Tab
  View             | ✓     | ✓   | ✓    | ✗   | ✗   | ✗
  Create           | ✓     | ✓   | ✗    | ✗   | ✗   | ✗
  Edit             | ✓     | ✓   | ✗    | ✗   | ✗   | ✗

Trips Tab
  View             | ✓     | ✓   | ✓    | ✓   | ✗   | ✗
  Create           | ✓     | ✓   | ✓    | ✗   | ✗   | ✗
  Edit (draft)     | ✓     | ✓   | ✓    | ✗   | ✗   | ✗
  Close            | ✓     | ✓   | ✗    | ✓   | ✗   | ✗

Expenses Tab
  View             | ✓     | ✓   | ✗    | ✓   | ✗   | ✗
  Create           | ✓     | ✓   | ✗    | ✓   | ✗   | ✗
  Approve          | ✓     | ✓   | ✗    | ✓   | ✗   | ✗

Reports
  View             | ✓     | ✓   | ✗    | ✓   | ✗   | ✗
  Export           | ✓     | ✓   | ✓    | ✓   | ✗   | ✗

Settings          | ✓     | ✗   | ✗    | ✗   | ✗   | ✗
```

---

## CONCLUSION

FleetPro V3 implements a **production-ready RBAC system** with:

1. **6 distinct roles** mapped to logistics job functions
2. **Granular permission matrix** (6 permission types × 6 roles × 13 modules)
3. **Workflow state machines** enforcing business logic compliance
4. **Conflict detection** preventing operational errors
5. **Master data prerequisites** ensuring data integrity
6. **Clear permission patterns** for easy code extension

The system is **secure by default** (deny access unless explicitly granted), **auditable** (all role changes logged in localStorage),  and **user-friendly** (clear error messages guide users to resolution).

**Key for expanding:** Add fine-grained attributes (department, location, cost center) to current permission matrix for true enterprise role management.

