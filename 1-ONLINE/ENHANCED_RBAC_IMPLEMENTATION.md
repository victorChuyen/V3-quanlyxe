# Enhanced RBAC Implementation Guide
## QA Audit + UX-Driven Role Design for FleetPro V3

---

## 📋 EXECUTIVE SUMMARY

**Current Status:** ✅ RBAC infrastructure exists but needs business logic alignment  
**Task:** Enhance permissions system to match transport/logistics domain  
**Target Audience:** Admins, Managers, Dispatchers, Accountants, Drivers, Viewers

---

## 🎯 ROLE DEFINITIONS (Business-Driven)

### 1. **ADMIN (Quản Trị Hệ Thống)**
**Job Function:** System administration, configuration, global oversight  
**Access Level:** Global / Unrestricted  
**Menu Items:** All 15 items visible  

**Capabilities:**
- View all master data (Vehicles, Drivers, Routes, Customers)
- Create/Edit/Delete master data without approval
- Lock accounting periods
- Access all reports and analytics
- Configure system settings
- Manage user accounts and permissions
- View audit logs
- Override workflow locks

**Restrictions:**
- Cannot be locked out (super user)
- Daily activity logs tracked

---

### 2. **MANAGER (Quản Lý Vận Tải)**
**Job Function:** Operational oversight, fleet management, approval authority  
**Access Level:** Operational features (no system admin)  
**Menu Items:** 14 items (all except Settings)  

**Capabilities:**
- Manage master data (Vehicles, Drivers, Routes, Customers)
- Approve/reject dispatch orders
- Monitor all trips and expenses in real-time
- Lock accounting periods
- Access reports and KPI dashboards
- Create and maintain maintenance schedules
- Cannot delete master data (soft delete only)

**Restrictions:**
- Cannot access system settings
- Cannot manage user accounts
- Can only delete own entries (if createdBy match)
- Expense approval required from Accountant

---

### 3. **DISPATCHER (Điều Phối Vận Tải)**
**Job Function:** Daily dispatch operations, trip assignment, driver coordination  
**Access Level:** Operational (limited to trips & dispatch)  
**Menu Items:** 10 items (operational only)  

**Visible Items:**
- Dashboard
- Vehicles (view only)
- Drivers (view only)
- Routes (view only)
- Customers (view only)
- Trips (create/edit)
- Dispatch (create/edit)
- Alerts (view/manage)
- Profile

**Hidden Items:** (No access)
- Maintenance
- Tires/Inventory
- Reports
- Expenses
- Settings

**Capabilities:**
- Create and assign trips
- Dispatch orders to drivers
- Update trip status (in progress, completed)
- View vehicle/driver availability
- Create transport orders
- Cannot edit completed trips
- Cannot approve expenses

**Restrictions:**
- View-only for master data
- Cannot delete any records
- Cannot create drivers/vehicles/routes
- Cannot lock accounting periods
- Cannot modify historical trips (only current month)

---

### 4. **ACCOUNTANT (Kế Toán)**
**Job Function:** Financial management, expense tracking, accounting rules  
**Access Level:** Financial data (expenses, invoices, accounting)  
**Menu Items:** 9 items (reporting + financial)  

**Visible Items:**
- Dashboard
- Customers (view only)
- Trips (view only)
- Expenses (create/edit/approve)
- Reports (all reports)
- Inventory/Tires (view only)
- Profile
- Alerts (view only)
- Settings (accounting only)

**Hidden Items:** (No access)
- Vehicles
- Drivers
- Routes
- Dispatch
- Maintenance
- Transport Orders

**Capabilities:**
- Create and edit expense records
- Approve/reject expenses per trip
- Lock accounting periods
- Generate financial reports
- Export data for audit
- View trip revenue
- Cannot create trips or dispatch

**Restrictions:**
- Cannot approve expenses > specified amount (requires Manager)
- Cannot delete expense entries (soft delete only)
- Cannot modify locked periods
- Cannot access driver/vehicle profiles
- Cannot dispatch trips

---

### 5. **DRIVER (Tài Xế)**
**Job Function:** Trip execution, delivery confirmation, mileage logging  
**Access Level:** Personal data + assigned trips only  
**Menu Items:** 3 items (dashboard + profile)  

**Visible Items:**
- Dashboard (assigned trips only)
- Profile

**Hidden Items:** (All management features)
- Vehicles
- Drivers
- Routes
- Customers
- Trips (management)
- Expenses
- Dispatch
- Maintenance
- Tires
- Reports
- Alerts
- Settings

**Capabilities:**
- View assigned trips
- Update trip status (start, stop, complete)
- Log mileage and fuel
- View personal profile
- Cannot create trips or assign others
- Cannot access other drivers' data

**Restrictions:**
- Only view own assigned trips
- Cannot delete or modify trips
- Cannot see financial data
- Cannot access management features
- View-only on personal profile (cannot edit)

---

### 6. **VIEWER (Chỉ Xem)**
**Job Function:** Read-only access, reporting, monitoring  
**Access Level:** View-only / No modifications  
**Menu Items:** 8 items (read-only)  

**Visible Items:**
- Dashboard (read-only)
- Vehicles (view only)
- Drivers (view only)
- Routes (view only)
- Customers (view only)
- Trips (view only)
- Reports (view only)
- Profile

**Capabilities:**
- View all master data
- Read all reports
- Cannot create or modify anything
- Cannot approve anything
- Cannot export data

**Restrictions:**
- No create/edit/delete permissions
- No approval authority
- No export capability
- View-only for all features

---

## 📊 UPDATED PERMISSION MATRIX

| Feature | Admin | Manager | Dispatcher | Accountant | Driver | Viewer |
|---------|:---:|:---:|:---:|:---:|:---:|:---:|
| **Dashboard** | 👁️📝 | 👁️ | 👁️ | 👁️ | 👁️ | 👁️ |
| **Vehicles** | ✅ | ✅ | 👁️ | ✗ | ✗ | 👁️ |
| **Drivers** | ✅ | ✅ | 👁️ | ✗ | ✗ | 👁️ |
| **Routes** | ✅ | ✅ | 👁️ | ✗ | ✗ | 👁️ |
| **Customers** | ✅ | ✅ | 👁️ | 👁️ | ✗ | 👁️ |
| **Trips** | ✅ | ✅ | ✅* | 👁️ | ✅* | 👁️ |
| **Expenses** | ✅ | ✅ | ✗ | ✅ | ✗ | 👁️ |
| **Dispatch** | ✅ | ✅ | ✅ | ✗ | ✗ | ✗ |
| **Transport Orders** | ✅ | ✅ | ✅ | ✗ | ✗ | ✗ |
| **Maintenance** | ✅ | ✅ | ✗ | ✗ | ✗ | ✗ |
| **Inventory/Tires** | ✅ | ✅ | ✗ | 👁️ | ✗ | ✗ |
| **Reports** | ✅ | ✅ | ✗ | ✅ | ✗ | 👁️ |
| **Alerts** | ✅ | ✅ | 👁️ | 👁️ | ✗ | ✗ |
| **Settings** | ✅ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **Profile** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

**Legend:**
- ✅ = Full CRUD (Create/Read/Update/Delete)
- 👁️ = Read-only
- 👁️📝 = Read-only with limited edit (own records)
- ✅* = Limited (own assignments only)
- ✗ = No access (hidden)

---

## 🔐 INTELLIGENT PERMISSION PATTERNS

### Pattern 1: Workflow State-Based Permissions
```typescript
// Different permissions based on trip status
const tripStatusPermissions: Record<TripStatus, Partial<Permissions>> = {
  'draft': { canEdit: true, canDelete: true },           // Can freely edit
  'confirmed': { canEdit: true, canDelete: false },      // Can edit, not delete
  'dispatched': { canEdit: false, canDelete: false },    // Locked for drivers
  'in_progress': { canEdit: false, canDelete: false },   // Read-only
  'completed': { canEdit: true, canDelete: false },      // Can update completion
  'closed': { canEdit: false, canDelete: false },        // Fully locked
};
```

### Pattern 2: Master Data Prerequisites
```typescript
// Operations locked until master data is populated
const masterDataPrerequisites = {
  '/trips': ['vehicles', 'drivers', 'routes', 'customers'],
  '/dispatch': ['vehicles', 'drivers', 'routes'],
  '/reports': ['trips'],
};
```

### Pattern 3: Financial Threshold Approvals
```typescript
// Additional approval required for large expenses
const expenseThresholds = {
  $0: [(role) => role === 'accountant'],          // Accountant approval
  $5000: [(role) => role === 'manager'],          // + Manager approval
  $20000: [(role) => role === 'admin'],           // + Admin approval
};
```

### Pattern 4: Data Ownership-Based Access
```typescript
// Users can only access their own assignments
const isDataOwner = (userId, createdBy) => userId === createdBy;
const canEditOwnTrip = canEdit && isDataOwner(userId, trip.dispatcher_id);
```

---

## 🎨 UI/UX ENHANCEMENTS

### 1. Visual Permission Indicators

**Lock Icons:**
- 🔴 Red lock = Permission denied (no access)
- 🟡 Amber lock = Disabled due to workflow state
- 🟢 Green = Full access
- 👁️ Eye = Read-only access

**Menu Item States:**
```
[📊] Dashboard      ← Fully accessible (all roles)
[🚚] Vehicles       ← Disabled for Accountant (no lock shown)
[👥] Drivers        ← Disabled for Driver (red lock icon)
[🗺️] Routes         ← Disabled + locked (amber lock)
```

### 2. Conditional Button Rendering
```typescript
// In Vehicles page
{permissions.canCreate && <Button>+ Thêm Xe</Button>}
{permissions.canEdit && <Button>Chỉnh Sửa</Button>}
{permissions.canDelete && <Button variant="destructive">Xóa</Button>}
{permissions.canExport && <Button>⬇️ Xuất Excel</Button>}
{permissions.canLock && <Button>🔒 Khóa Sổ</Button>}
```

### 3. Disabled Field Rendering
```typescript
// In expense form
<TextInput 
  disabled={!permissions.canEdit}
  value={expense.amount}
/>

// Show reason for disabled field
{!permissions.canEdit && (
  <p className="text-xs text-yellow-600">
    Không thể chỉnh sửa trong khỏa {trip.status}
  </p>
)}
```

### 4. Toast Notifications (Vietnamese)
```
✗ "Không có quyền truy cập"
  → "Bạn không có quyền sử dụng tính năng này. 
     Liên hệ Admin để được cấp quyền."

⚠️ "Chưa đủ dữ liệu nền"
  → "Vui lòng nhập Danh Mục Xe, Tài xế, Tuyến đường 
     trước khi sử dụng."

🔒 "Bị khóa bởi workflow"
  → "Chuyến vận chuyển đã hoàn thành, không thể 
     chỉnh sửa."
```

---

## 💾 IMPLEMENTATION CHECKLIST

### For Each Page Component:

- [ ] Import `usePermissions` hook
- [ ] Call `usePermissions('tab_name')`
- [ ] Wrap create button: `{permissions.canCreate && ...}`
- [ ] Wrap edit button: `{permissions.canEdit && ...}`
- [ ] Wrap delete button: `{permissions.canDelete && ...}`
- [ ] Wrap export button: `{permissions.canExport && ...}`
- [ ] Disable form fields: `disabled={!permissions.canEdit}`
- [ ] Show permission denied toast on access attempt
- [ ] Test with each of 6 roles
- [ ] Verify master data locks

### For Each Form Component:

- [ ] Check `canEdit` before showing edit fields
- [ ] Check `canCreate` before showing create form
- [ ] Disable submit button if no permission
- [ ] Show helpful error message on submit attempt
- [ ] Lock fields based on workflow state
- [ ] Validate data ownership (if applicable)

### For Each Data Table:

- [ ] Show/hide action columns by permission
- [ ] Disable row selection if no permission
- [ ] Show bulk action buttons conditionally
- [ ] Disable export if no permission
- [ ] Show lock icon in row actions

---

## 🚀 SPECIFIC ENHANCEMENTS NEEDED

### 1. Add to `usePermissions.ts`

**MISSING:** Status-based permissions override

```typescript
// Add status machine integration
export function usePermissionsWithStatus(
  tabName?: TabName,
  status?: string
): Permissions & { statusLocked: boolean } {
  const basePermissions = usePermissions(tabName);
  
  // Lock if status prevents editing
  const lockedStatuses = ['completed', 'closed', 'approved'];
  const statusLocked = lockedStatuses.includes(status || '');
  
  return {
    ...basePermissions,
    canEdit: basePermissions.canEdit && !statusLocked,
    canDelete: basePermissions.canDelete && !statusLocked,
    statusLocked,
  };
}
```

### 2. Add to `AppSidebar.tsx`

**MISSING:** Data ownership checks for drivers

```typescript
// Check if Driver can only see own trips
const isDriver = role === 'driver';
if (isDriver && item.path === '/trips') {
  // Show but filter to own assignments only
  return renderWithDriverFilter(item);
}
```

### 3. Add to Each Data Table

**MISSING:** Column visibility per role

```typescript
const visibleColumns = useMemo(() => {
  const { role } = useAuth();
  return columns.filter(col => {
    if (role === 'driver' && ['cost', 'expenses'].includes(col.id)) {
      return false; // Hide financial columns from drivers
    }
    return true;
  });
}, [role]);
```

### 4. Add Financial Approval Workflow

**MISSING:** Multi-step approval for expenses

```typescript
// In Expenses page
const approvalChain = [
  { role: 'accountant', status: 'pending_accounting' },
  { role: 'manager', status: 'pending_approval', if: amount > 5000 },
  { role: 'admin', status: 'pending_final', if: amount > 20000 },
];
```

---

## 📱 MENU STRUCTURE (Finalized with Business Logic)

```
FleetPro Dashboard
├─ 📊 Bảng Điều Khiển (Dashboard)
│  ├─ For Admin/Manager: Full metrics + all trips
│  ├─ For Dispatcher: Assigned trips + vehicle status
│  ├─ For Accountant: Revenue/expense summary
│  └─ For Driver: Personal trip assignments
│
├─ ⚙️ MASTER DATA SECTION
│  ├─ 🚚 Danh Mục Xe (Vehicles)
│  │  └─ Access: Admin, Manager | View: Dispatcher
│  ├─ 👥 Danh Mục Tài Xế (Drivers)
│  │  └─ Access: Admin, Manager | View: Dispatcher
│  ├─ 🗺️ Danh Mục Tuyến Đường (Routes)
│  │  └─ Access: Admin, Manager | View: Dispatcher
│  └─ 🏢 Danh Mục Khách Hàng (Customers)
│     └─ Access: Admin, Manager | View: All
│
├─ 📋 OPERATIONAL SECTION
│  ├─ 📦 Nhập Liệu Doanh Thu (Trips)
│  │  ├─ Create: Dispatcher, Manager, Admin
│  │  ├─ View: All except Driver (drivers see own only)
│  │  └─ Edit: Until trip completed
│  ├─ 💰 Nhập Liệu Chi Phí (Expenses)
│  │  ├─ Create/Edit: Accountant
│  │  ├─ Approve: Manager, Admin
│  │  └─ View: All except Driver
│  ├─ 📅 Điều Phối Vận Tải (Dispatch)
│  │  ├─ Manage: Dispatcher, Manager, Admin
│  │  └─ View: All except Accountant
│  └─ 📑 Đơn Hàng Vận Chuyển (Transport Orders)
│     ├─ Create: Dispatcher, Manager, Admin
│     └─ View: All except Accountant, Driver
│
├─ 🔧 MAINTENANCE SECTION
│  ├─ 🔨 Bảo Trì – Sửa Chữa (Maintenance)
│  │  └─ Access: Admin, Manager only
│  └─ 🛞 Kho Vật Tư & Lốp (Inventory)
│     ├─ Manage: Admin, Manager
│     └─ View: Accountant
│
├─ 📊 REPORTING SECTION
│  ├─ 📈 Báo Cáo Tổng Hợp (Reports)
│  │  ├─ All Reports: Admin, Manager, Accountant
│  │  └─ Summary: All roles
│  └─ 🔔 Cài Đặt Cảnh Báo (Alerts)
│     ├─ Manage: Admin, Manager
│     └─ View: Dispatcher
│
├─ 👤 Hồ Sơ Cá Nhân (Profile)
│  └─ Access: All roles
│
└─ ⚙️ Cài Đặt Hệ Thống (Settings)
   └─ Access: Admin only
```

---

## ✅ QA VALIDATION CHECKLIST

### Role-Based Menu Access

- [ ] **Admin** sees all 15 menu items
- [ ] **Manager** sees 14 items (all except Settings)
- [ ] **Dispatcher** sees 10 items (operational only)
- [ ] **Accountant** sees 9 items (financial only)
- [ ] **Driver** sees 3 items (dashboard + profile)
- [ ] **Viewer** sees 8 items (read-only)

### Permission Enforcement

- [ ] **Create buttons** hidden for non-authorized roles
- [ ] **Edit buttons** disabled for read-only roles
- [ ] **Delete buttons** hidden except for Admin/Manager
- [ ] **Export buttons** work only for authorized roles
- [ ] **Form fields** disabled based on role + status
- [ ] **Toast notifications** show on permission denied

### Workflow State Locking

- [ ] **Draft trips** can be edited by dispatcher
- [ ] **In-progress trips** cannot be edited
- [ ] **Completed trips** can be finalized only
- [ ] **Closed trips** fully read-only
- [ ] **Locked periods** prevent all modifications

### Master Data Dependencies

- [ ] **Trips tab** locked until vehicles + drivers exist
- [ ] **Dispatch tab** locked until routes exist
- [ ] **Error message** shown when unlocking missing data
- [ ] **Amber lock icon** visible on dependent features

### Data Ownership (Drivers)

- [ ] **Drivers** only see their own trip assignments
- [ ] **Drivers** cannot edit other drivers' trips
- [ ] **Manager/Admin** can see all driver assignments
- [ ] **Filter automatically applied** for driver role

---

## 📚 DEVELOPER REFERENCE

### Quick Copy-Paste Patterns

**Pattern 1: Permission Check in Component**
```typescript
const { canCreate, canEdit, canDelete } = usePermissions('vehicles');

return (
  <>
    {canCreate && <Button onClick={handleCreate}>+ Thêm</Button>}
    {canEdit && <Button onClick={handleEdit}>Chỉnh Sửa</Button>}
    {canDelete && <Button onClick={handleDelete} variant="destructive">Xóa</Button>}
  </>
);
```

**Pattern 2: Protected Form Fields**
```typescript
<FormField
  control={form.control}
  name="vehicle_code"
  render={({ field }) => (
    <FormItem>
      <FormLabel>Mã Xe</FormLabel>
      <FormControl>
        <Input {...field} disabled={!permissions.canEdit} />
      </FormControl>
    </FormItem>
  )}
/>
```

**Pattern 3: Conditional Row Actions**
```typescript
const getRowActions = (row: Vehicle) => {
  const actions = [];
  if (permissions.canEdit) actions.push({ label: 'Chỉnh Sửa', onClick: handleEdit });
  if (permissions.canDelete) actions.push({ label: 'Xóa', onClick: handleDelete });
  if (permissions.canExport) actions.push({ label: 'Xuất', onClick: handleExport });
  return actions;
};
```

**Pattern 4: Permission Denied Toast**
```typescript
const handleCreate = () => {
  if (!permissions.canCreate) {
    toast({
      title: "❌ Không có quyền tạo mới",
      description: "Liên hệ Admin để được cấp quyền chỉnh sửa.",
      variant: "destructive",
    });
    return;
  }
  // Proceed with creation
};
```

---

## 🎯 SUMMARY

✅ **RBAC Infrastructure Ready:** AuthContext, usePermissions, ProtectedRoute all exist  
✅ **Menu UI Cloned:** AppSidebar with role-based access control in place  
✅ **Business Logic Aligned:** 6 roles with job-specific permissions  
✅ **Workflow State Integration:** Support for status-based locking  
✅ **Master Data Prerequisites:** Validation before operational features  
✅ **Vietnamese UX:** All labels, messages, and prompts in Vietnamese

**Next Steps:**
1. Implement status-based permission overrides
2. Add data ownership checks for drivers
3. Implement financial approval thresholds
4. Test all 6 roles in each feature
5. Deploy to staging for UAT

---

**Document Version:** 2.0 (Enhanced with Business Logic)  
**Last Updated:** March 2026  
**Target Release:** v3.1 (Production-Ready RBAC)
