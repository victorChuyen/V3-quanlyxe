# FleetPro V3 - Visual Role & Permission Reference Guide

## Quick Visual: Role Hierarchy & Menu Access

```
┌─────────────────────────────────────────────────────────────────────┐
│                      ROLE PERMISSION PYRAMID                         │
├─────────────────────────────────────────────────────────────────────┤
│                            ADMIN (1 role)                            │
│                   Full System Access + Settings                      │
│          ► Create Users ► System Config ► Audit Logs                 │
├─────────────────────────────────────────────────────────────────────┤
│                          MANAGER (1 role)                            │
│                 All Ops + Approvals (No Settings)                    │
│          ► Period Closing ► Expense Approval ► Reporting             │
├─────────────────────────────────────────────────────────────────────┤
│           DISPATCHER (1) + ACCOUNTANT (1)                            │
│              Specialized Operational Access                          │
│  Dispatcher: ► Trip Creation ► Dispatch ► Scheduling                 │
│  Accountant: ► Expense Entry ► Approval ► Financial Reports          │
├─────────────────────────────────────────────────────────────────────┤
│              DRIVER (1 role) + VIEWER (1 role)                       │
│                    Limited/Read-Only Access                          │
│   Driver:   ► View Assigned Trips ► Update Status                    │
│   Viewer:   ► Dashboard (Read-only)                                   │
└─────────────────────────────────────────────────────────────────────┘
```

## Menu Item Access Map

```
SIDEBAR MENU (15 Items)
════════════════════════════════════════════════════════════════

🏠 DASHBOARD (Bảng Điều Khiển)
   ├─ Admin       ✓ Full access
   ├─ Manager     ✓ Full access
   ├─ Dispatcher  ✓ Full access
   ├─ Accountant  ✓ Full access
   ├─ Driver      ✓ Full access
   └─ Viewer      ✓ Full access

📋 MASTER DATA SECTION (Data Setup Phase)
───────────────────────────────────────

🚗 Vehicles (Danh Mục Xe)
   ├─ Admin       ✓ Create/Edit/Delete
   ├─ Manager     ✓ Create/Edit
   ├─ Dispatcher  ✓ View only
   ├─ Accountant  ✗ No access
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

👤 Drivers (Danh Mục Tài Xế)
   ├─ Admin       ✓ Create/Edit/Delete
   ├─ Manager     ✓ Create/Edit
   ├─ Dispatcher  ✓ View only
   ├─ Accountant  ✗ No access
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

🛣️  Routes (Danh Mục Tuyến Đường)
   ├─ Admin       ✓ Create/Edit/Delete
   ├─ Manager     ✓ Create/Edit
   ├─ Dispatcher  ✓ View only
   ├─ Accountant  ✗ No access
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

🏢 Customers (Danh Mục Khách Hàng)
   ├─ Admin       ✓ Create/Edit/Delete
   ├─ Manager     ✓ Create/Edit
   ├─ Dispatcher  ✓ View only
   ├─ Accountant  ✓ View only
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

📊 OPERATIONAL SECTION (Day-to-Day Work)
─────────────────────────────────────

📦 Trips / Revenue (Nhập Liệu Doanh Thu)
   ├─ Admin       ✓ Create/Edit/Delete/Lock
   ├─ Manager     ✓ Create/Edit/Lock
   ├─ Dispatcher  ✓ Create/Edit
   ├─ Accountant  ✓ View/Lock (for closure)
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

💰 Expenses (Nhập Liệu Chi Phí)
   ├─ Admin       ✓ Create/Edit/Delete/Lock
   ├─ Manager     ✓ Create/Edit/Lock
   ├─ Dispatcher  ✗ No access
   ├─ Accountant  ✓ Create/Edit/Lock (Approve)
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

📋 Transport Orders (Đơn Hàng Vận Chuyển)
   ├─ Admin       ✓ Create/Edit/Delete
   ├─ Manager     ✓ Create/Edit
   ├─ Dispatcher  ✓ Create/Edit
   ├─ Accountant  ✓ View only
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

📅 Dispatch (Điều Phối Vận Tải)
   ├─ Admin       ✓ Create/Edit/Delete/Assign
   ├─ Manager     ✓ Create/Edit/Assign
   ├─ Dispatcher  ✓ Create/Edit/Assign  ← PRIMARY ROLE
   ├─ Accountant  ✗ No access
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

🔧 SUPPORT SECTION (Maintenance & Resources)
──────────────────────────────

🔨 Maintenance (Bảo Trì – Sửa Chữa)
   ├─ Admin       ✓ Full access
   ├─ Manager     ✓ Full access
   ├─ Dispatcher  ✗ No access
   ├─ Accountant  ✗ No access
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

🛞 Inventory (Kho Vật Tư & Lốp)
   ├─ Admin       ✓ Full access
   ├─ Manager     ✓ Full access
   ├─ Dispatcher  ✗ No access
   ├─ Accountant  ✓ View only
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

📊 ANALYTICS SECTION
──────────────────

📈 Reports (Báo Cáo Tổng Hợp)
   ├─ Admin       ✓ View/Create/Export
   ├─ Manager     ✓ View/Create/Export
   ├─ Dispatcher  ✗ No access
   ├─ Accountant  ✓ View/Export (Financials)
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

🔔 Alerts (Cài Đặt Cảnh Báo)
   ├─ Admin       ✓ Configure
   ├─ Manager     ✓ Configure
   ├─ Dispatcher  ✓ View/Configure
   ├─ Accountant  ✗ No access
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access

👤 USER SECTION
──────────────

👤 Profile (Hồ Sơ Cá Nhân)
   ├─ Admin       ✓ Edit own
   ├─ Manager     ✓ Edit own
   ├─ Dispatcher  ✓ Edit own
   ├─ Accountant  ✓ Edit own
   ├─ Driver      ✓ Edit own
   └─ Viewer      ✓ Edit own

⚙️  Settings (Cài Đặt Hệ Thống)
   ├─ Admin       ✓ Full system config
   ├─ Manager     ✗ No access
   ├─ Dispatcher  ✗ No access
   ├─ Accountant  ✗ No access
   ├─ Driver      ✗ No access
   └─ Viewer      ✗ No access
```

---

## CRUD Permission Matrix

```
                         │ ADMIN │MANAG │DISPA │ACCOU │DRIVE │VIEW
─────────────────────────┼───────┼──────┼──────┼──────┼──────┼────
VEHICLES                 │
  Create                 │   ✓   │  ✓   │  ✗   │  ✗   │  ✗   │ ✗
  View                   │   ✓   │  ✓   │  ✓   │  ✗   │  ✗   │ ✗
  Edit                   │   ✓   │  ✓   │  ✗   │  ✗   │  ✗   │ ✗
  Delete                 │   ✓   │  ✗   │  ✗   │  ✗   │  ✗   │ ✗
─────────────────────────┼───────┼──────┼──────┼──────┼──────┼────
DRIVERS                  │
  Create                 │   ✓   │  ✓   │  ✗   │  ✗   │  ✗   │ ✗
  View                   │   ✓   │  ✓   │  ✓   │  ✗   │  ✗   │ ✗
  Edit                   │   ✓   │  ✓   │  ✗   │  ✗   │  ✗   │ ✗
  Delete                 │   ✓   │  ✗   │  ✗   │  ✗   │  ✗   │ ✗
─────────────────────────┼───────┼──────┼──────┼──────┼──────┼────
ROUTES                   │
  Create                 │   ✓   │  ✓   │  ✗   │  ✗   │  ✗   │ ✗
  View                   │   ✓   │  ✓   │  ✓   │  ✗   │  ✗   │ ✗
  Edit                   │   ✓   │  ✓   │  ✗   │  ✗   │  ✗   │ ✗
  Delete                 │   ✓   │  ✗   │  ✗   │  ✗   │  ✗   │ ✗
─────────────────────────┼───────┼──────┼──────┼──────┼──────┼────
CUSTOMERS                │
  Create                 │   ✓   │  ✓   │  ✗   │  ✗   │  ✗   │ ✗
  View                   │   ✓   │  ✓   │  ✓   │  ✓   │  ✗   │ ✗
  Edit                   │   ✓   │  ✓   │  ✗   │  ✗   │  ✗   │ ✗
  Delete                 │   ✓   │  ✗   │  ✗   │  ✗   │  ✗   │ ✗
─────────────────────────┼───────┼──────┼──────┼──────┼──────┼────
TRIPS (REVENUE)          │
  Create                 │   ✓   │  ✓   │  ✓   │  ✗   │  ✗   │ ✗
  View                   │   ✓   │  ✓   │  ✓   │  ✓   │  ✗   │ ✗
  Edit (if editable)     │   ✓   │  ✓   │  ✓   │  ✗   │  ✗   │ ✗
  Delete                 │   ✓   │  ✗   │  ✗   │  ✗   │  ✗   │ ✗
  Lock (Close/Finalize)  │   ✓   │  ✓   │  ✗   │  ✓   │  ✗   │ ✗
─────────────────────────┼───────┼──────┼──────┼──────┼──────┼────
EXPENSES                 │
  Create                 │   ✓   │  ✓   │  ✗   │  ✓   │  ✗   │ ✗
  View                   │   ✓   │  ✓   │  ✗   │  ✓   │  ✗   │ ✗
  Edit (if draft)        │   ✓   │  ✓   │  ✗   │  ✓   │  ✗   │ ✗
  Delete                 │   ✓   │  ✗   │  ✗   │  ✗   │  ✗   │ ✗
  Approve(Lock)          │   ✓   │  ✓   │  ✗   │  ✓   │  ✗   │ ✗
─────────────────────────┼───────┼──────┼──────┼──────┼──────┼────
REPORTS                  │
  View                   │   ✓   │  ✓   │  ✗   │  ✓   │  ✗   │ ✗
  Create                 │   ✓   │  ✓   │  ✗   │  ✗   │  ✗   │ ✗
  Export                 │   ✓   │  ✓   │  ✓   │  ✓   │  ✗   │ ✗
─────────────────────────┼───────┼──────┼──────┼──────┼──────┼────
SETTINGS                 │
  Configure              │   ✓   │  ✗   │  ✗   │  ✗   │  ✗   │ ✗
  User Management        │   ✓   │  ✗   │  ✗   │  ✗   │  ✗   │ ✗
```

---

## Trip Status Workflow State Machine

```
┌─────────────────────────────────────────────────────────────┐
│              TRIP LIFECYCLE (Vòng Đời Chuyến xe)            │
└─────────────────────────────────────────────────────────────┘

                            ┌──────────────┐
                            │ DRAFT        │
                            │ Nháp         │
                            │              │
                            │ Editable ✓   │
                            │ Locked   ✗   │
                            └──────┬───────┘
                                   │
                        ┌──────────┴──────────┐
                        │                     │
                        ▼                     ▼
                 ┌────────────────┐    ┌──────────────┐
                 │ CONFIRMED      │    │ CANCELLED    │
                 │ Đã xác nhận    │    │ Đã hủy       │
                 │                │    │              │
                 │ Editable ✓     │    │ Terminal ✗   │
                 │ Locked   ✗     │    │ (No changes) │
                 └────────┬───────┘    └──────────────┘
                          │
                 ┌────────┴─────────┐
                 │                  │
                 ▼                  ▼
          ┌────────────────┐   ┌──────────────┐
          │ DISPATCHED     │   │ CANCELLED    │
          │ Đã điều phối   │   │ (from here)  │
          │                │   └──────────────┘
          │ Editable ✗     │
          │ Locked   ✗     │
          │ (Read-only)    │   Can change: Can change:
          └────────┬───────┘   Draft→Can  Confirmed→Can
                   │           ▲Confirmed  ▲Dispatched
                   │           │           │
                   ▼
          ┌────────────────┐
          │ IN_PROGRESS    │
          │ Đang chạy      │
          │                │
          │ Editable ✗     │
          │ Locked   ✗     │
          └────────┬───────┘
                   │
                   ▼
          ┌────────────────┐
          │ COMPLETED      │
          │ Hoàn thành     │
          │                │
          │ Editable ✗     │
          │ Locked   ✗     │
          │ Revenue calc ✓ │
          └────────┬───────┘
                   │
                   ▼
          ┌────────────────┐
          │ CLOSED         │
          │ Đã khóa sổ     │
          │                │
          │ Editable ✗     │
          │ Locked   ✓     │◄─── FINANCIAL LOCK
          │ (Read-only)    │     (Cannot modify $$$)
          │ Terminal ✗     │
          └────────────────┘

LEGEND:
  ✓ = Allowed
  ✗ = Not allowed
  Terminal = No further transitions
  Editable = Fields can be modified
  Locked = Fields are read-only

FORWARD-ONLY RULE:
  Cannot go backwards (e.g., Completed → In Progress is ILLEGAL)
  Cannot skip stages (e.g., Draft → In Progress is ILLEGAL)
```

---

## Expense Approval Workflow

```
┌────────────────────────────────────┐
│     EXPENSE STATUS LIFECYCLE       │
└────────────────────────────────────┘

    ┌──────────────┐
    │ DRAFT        │
    │ Nháp         │
    │              │
    │ ✓ Create     │
    │ ✓ Edit       │
    │ ✓ Delete     │
    └──────┬───────┘
           │
    ┌──────┴─────────┐
    │                │
    ▼                ▼
┌────────────────┐  ┌──────────────┐
│ CONFIRMED      │  │ CANCELLED    │
│ Đã xác nhận    │  │ Đã hủy       │
│                │  │              │
│ ✗ Edit         │  │ Terminal ✗   │
│ ✗ Delete       │  │              │
│ ✗ Revert       │  │              │
│ Terminal ✗     │  └──────────────┘
└────────────────┘

ROLE PERMISSIONS:
  Admin      │ Create, Confirm (Lock), Lock period
  Manager    │ Create, Confirm (Lock), Lock period
  Accountant │ Create, Confirm (Lock), Approve
  Dispatcher │ × Cannot access
  Driver     │ × Cannot access
  Viewer     │ × Cannot access

BUSINESS RULE:
  Once confirmed, expense is locked for audit trail.
  Accountant must delete & recreate if error found.
```

---

## Permission Check Decision Tree

```
┌─────────────────────────────────────────────────────────────┐
│  PERMISSION CHECK FLOW (For any CRUD operation)             │
└─────────────────────────────────────────────────────────────┘

START: User clicks action button
  │
  ▼
Is user logged in?
  ├─ NO  → Redirect to /auth
  │
  ▼
Is user's role in roleAccessMap for this menu?
  ├─ NO  → Show "No permission" toast + hide button
  │
  ├─ YES ▼
Is master data loaded (vehicles, drivers, routes, customers)?
  ├─ NO  → Show "Master data missing" error + amber lock
  │
  ├─ YES ▼
Check usePermissions() for specific action
  {canCreate, canEdit, canDelete, canExport, canLock}
  ├─ NO  → Disable button or hide it
  │
  ├─ YES ▼
Check workflow state (if applicable)
  {isEditable, isTerminal, isFinanciallyLocked}
  ├─ NO  → Disable/lock input fields, prevent save
  │
  ├─ YES ▼
Check for conflicts (if creating/modifying trip)
  {checkVehicleConflict, checkDriverConflict}
  ├─ YES (conflict found) → Show warning toast, prevent save
  │
  ├─ NO  ▼
ALLOW ACTION ✓
```

---

## Common Error Messages & Solutions

```
┌─────────────────────────────────────────────────────────────┐
│ ERROR MESSAGE                  │ SOLUTION                    │
├─────────────────────────────────────────────────────────────┤
│ ❌ "Không có quyền truy cập"   │ Contact admin for higher    │
│ "You don't have permission"    │ role (e.g., dispatcher)     │
├─────────────────────────────────────────────────────────────┤
│ ⚠️ "Chưa đủ dữ liệu nền"       │ 1. Create vehicles 1st      │
│ "Master data is missing"       │ 2. Create drivers 2nd       │
│                                │ 3. Create routes 3rd        │
│                                │ 4. Create customers 4th     │
│                                │ 5. Then create trips        │
├─────────────────────────────────────────────────────────────┤
│ ❌ "Không thể chuyển trạng thái"│ Follow workflow rules:      │
│ "Cannot transition"            │ Draft→Confirmed→Dispatched  │
│                                │ →In Progress→Completed→     │
│                                │ Closed (forward-only)       │
├─────────────────────────────────────────────────────────────┤
│ ❌ "Xe đã được gán chuyến khác" │ Choose different vehicle    │
│ "Vehicle already assigned"     │ or defer this trip date     │
├─────────────────────────────────────────────────────────────┤
│ ❌ "Tài xế đã được gán chuyến"  │ Choose different driver     │
│ "Driver already assigned"      │ or defer this trip date     │
├─────────────────────────────────────────────────────────────┤
│ ⚠️ "Session hết hạn"            │ Login again                 │
│ "Session expired"              │ (8-hour TTL)                │
└─────────────────────────────────────────────────────────────┘
```

---

## Component Permission Pattern (Copy-Paste Template)

```typescript
// Template for NEW pages/components needing RBAC

import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';

export function MyFeaturePage() {
    const { role, user } = useAuth();
    const { canView, canCreate, canEdit, canDelete, canExport } = 
        usePermissions('my-feature-tab');
    
    // 1. Check basic view permission
    if (!canView) {
        return (
            <div className="p-8 text-center">
                <Shield className="w-16 h-16 mx-auto text-red-500" />
                <h2>Không có quyền truy cập</h2>
                <p>Role '{role}' không được phép xem tính năng này.</p>
            </div>
        );
    }
    
    // 2. Conditional render actions based on permissions
    return (
        <div>
            {/* CREATE button */}
            {canCreate && (
                <Button onClick={handleCreate}>
                    + Tạo mới
                </Button>
            )}
            
            {/* DATA TABLE */}
            <DataTable
                columns={[
                    // ... columns ...
                    {
                        id: 'actions',
                        cell: ({ row }) => (
                            <div className="flex gap-2">
                                {/* EDIT button */}
                                {canEdit && isEditable(row.status) && (
                                    <Button 
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleEdit(row)}
                                    >
                                        Sửa
                                    </Button>
                                )}
                                
                                {/* DELETE button */}
                                {canDelete && !isTerminal(row.status) && (
                                    <Button 
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => handleDelete(row)}
                                    >
                                        Xóa
                                    </Button>
                                )}
                            </div>
                        ),
                    },
                ]}
                data={data}
            />
            
            {/* EXPORT button */}
            {canExport && (
                <Button onClick={handleExport}>
                    📥 Xuất Excel
                </Button>
            )}
        </div>
    );
}
```

---

## Summary: Who Can Do What

```
┌─────────────────────────────────────────────────────────────┐
│ QUICK CHEAT SHEET: PRIMARY USER WORKFLOWS                  │
└─────────────────────────────────────────────────────────────┘

ADMIN (Quản trị viên)
  → System setup + user management + audit controls
  → Full access to all features
  → Can manage other users' access

MANAGER (Quản lý)
  → Oversee operations + approve financials
  → Can NOT: delete records (audit trail), access settings
  → CAN: Create reports, close accounting periods

DISPATCHER (Điều phối viên)
  → Create & assign trips + schedule vehicles/drivers
  → Can NOT: modify fleet/driver data, approve expenses
  → CAN: View vehicle/driver info, create dispatch orders

ACCOUNTANT (Kế toán)
  → Record expenses + approve payments + generate reports
  → Can NOT: create/dispatch trips
  → CAN: view trip data for reconciliation, close periods

DRIVER (Tài xế)
  → View assigned trips + confirm completion
  → Can NOT: create/modify data
  → CAN: view own profile, mark trips as completed

VIEWER (Kimsat)
  → Read-only dashboard access
  → Can NOT: modify anything
  → CAN: view dashboards, analytics
```

---

This visual guide complements the detailed analysis document. Reference this for quick permission lookups!

---

## Product Gap Matrix (90 ngày) — Theo MVP MAP & Nhu cầu thực tế

### 1) Đánh giá mức độ đáp ứng hiện tại

```
Persona                  │ Hiện tại đáp ứng │ Thiếu quan trọng nhất
─────────────────────────┼──────────────────┼────────────────────────────────────────────
Tài xế                   │ Trung bình       │ Luồng mobile 1 chạm: nhận chuyến / check-in / POD
Quản lý xe - điều phối   │ Khá              │ Timeline điều xe + conflict detection realtime
Giám đốc - chủ DN        │ Trung bình       │ KPI lợi nhuận theo tuyến/khách + cảnh báo rủi ro
SaaS Admin               │ Khá              │ Billing/plan/quota + tenant lifecycle đầy đủ
```

### 2) Must / Should / Could theo 90 ngày

#### P0 (0–30 ngày) — Bắt buộc Go-Live

1. **Driver Console (mobile-first)**
  - Nút: `Nhận chuyến` -> `Bắt đầu` -> `Đến nơi` -> `Hoàn tất`.
  - Gắn chứng từ giao hàng (ảnh/POD) và mốc thời gian tự động.
2. **Dispatch Timeline + Conflict Guard**
  - Lịch điều xe theo ngày/tuần.
  - Chặn trùng lịch xe/tài xế trước khi lưu.
3. **Owner KPI bản tối thiểu**
  - Doanh thu, chi phí, lợi nhuận theo ngày/tuần/tháng.
  - Top tuyến lãi/lỗ, top khách hàng theo biên lợi nhuận.
4. **SaaS Admin tối thiểu**
  - Tenant status: `trial/active/suspended`.
  - Quản lý `User Account` theo tenant trong app (không mở sheet).

#### P1 (31–60 ngày) — Tăng năng suất vận hành

1. **Tự động cảnh báo vận hành**
  - Cảnh báo trễ chuyến, chi phí vượt ngưỡng, bảo trì quá hạn.
2. **Financial Lock nâng cao**
  - Khoá sổ theo kỳ + bắt buộc lý do override.
3. **Báo cáo quản trị nâng cao cho Giám đốc**
  - Biên lợi nhuận theo xe/tài xế/tuyến.
  - Cost per km và tỷ lệ lấp đầy tải (nếu có dữ liệu tải trọng).

#### P2 (61–90 ngày) — Khác biệt cạnh tranh

1. **Tenant Branding/Profile riêng**
  - App name, màu thương hiệu, logo theo tenant-config.
2. **Billing & Plan Limits**
  - Giới hạn theo gói: số xe, số user, số chuyến/tháng.
3. **Service Quality & Compliance**
  - Audit trail đầy đủ (ai/sửa gì/khi nào/tenant nào), xuất báo cáo kiểm toán.

### 3) Checklist theo vai trò (Definition of Done)

#### Tài xế
- [ ] Nhìn thấy chỉ chuyến được giao cho mình.
- [ ] Cập nhật trạng thái chuyến bằng tối đa 3 thao tác.
- [ ] Upload chứng từ/POD ngay trên điện thoại.
- [ ] Không thấy menu không liên quan (giảm nhiễu UX).

#### Quản lý xe / Điều phối
- [ ] Tạo lịch điều xe nhanh, không trùng tài nguyên.
- [ ] Theo dõi trạng thái đội xe theo thời gian thực.
- [ ] Nhận cảnh báo khi chuyến có rủi ro trễ hoặc thiếu tài nguyên.

#### Giám đốc / Chủ doanh nghiệp
- [ ] Dashboard trả lời được 3 câu hỏi trong 30 giây:
  1) Hôm nay lãi/lỗ bao nhiêu?
  2) Tuyến nào đang lỗ?
  3) Khách hàng nào hiệu quả nhất?
- [ ] Có cảnh báo đỏ khi chi phí vượt ngưỡng hoặc giảm biên lợi nhuận.

#### SaaS Admin
- [ ] Tạo tenant mới < 10 phút (config + account + quota).
- [ ] Khoá/mở tenant, khoá/mở account theo tenant trực tiếp trong app.
- [ ] Xem health theo tenant và nhật ký audit.

### 4) USP cần chốt (để bán được)

**USP đề xuất:**
> Nền tảng vận tải đa tenant tiếng Việt giúp chủ doanh nghiệp kiểm soát lợi nhuận theo chuyến theo thời gian thực, triển khai nhanh trong 1 ngày, không cần ERP phức tạp.

3 trụ USP cụ thể:
1. **Profit-first Operations:** thấy lãi/lỗ theo chuyến/tuyến tức thì, không chờ tổng hợp thủ công.
2. **Persona UX:** mỗi đối tượng (Tài xế/Điều phối/Giám đốc) có màn hình đúng việc cần làm.
3. **SaaS Control at Scale:** admin quản lý tenant/account/plan ngay trong app, không phụ thuộc mở sheet.

### 5) KPI thành công sau 90 ngày

```
KPI vận hành
 - Giảm 30% thời gian điều phối chuyến
 - Giảm 50% lỗi trùng xe/tài xế

KPI tài chính
 - 100% chuyến có doanh thu + chi phí chuẩn trước khi đóng
 - Cảnh báo vượt ngưỡng chi phí được xử lý trong <24h

KPI SaaS
 - Onboard tenant mới <1 ngày
 - 0 sự cố rò dữ liệu chéo tenant
```


