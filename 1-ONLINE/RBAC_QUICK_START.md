# RBAC Quick Start Guide for Developers
## Step-by-Step Implementation Checklist

---

## 🚀 GET STARTED IN 5 MINUTES

### Step 1: Understand Your Page's Role Requirements

**Question:** Who should access this page?
- All roles?
- Only specific roles (Admin, Manager, Dispatcher)?

**Reference:** See `ENHANCED_RBAC_IMPLEMENTATION.md` → "Updated Permission Matrix"

**Example for Vehicles Page:**
```
✅ Admin: Full access (create/edit/delete)
✅ Manager: Full access (create/edit, no delete)
✅ Dispatcher: View-only (read vehicles list)
⚠️ Accountant: Hidden (no access)
⚠️ Driver: Hidden (no access)
⚠️ Viewer: View-only
```

---

### Step 2: Add Permission Check at Page Top

```typescript
// src/pages/Vehicles.tsx
import { usePermissions } from "@/hooks/usePermissions";

export function Vehicles() {
  const permissions = usePermissions('vehicles');

  // CRITICAL: If user cannot view, redirect
  if (!permissions.canView) {
    return (
      <div className="text-center py-12">
        <h1>❌ Không có quyền truy cập</h1>
        <p>Liên hệ Admin để được cấp quyền xem Danh Mục Xe.</p>
      </div>
    );
  }

  // ... rest of page
}
```

---

### Step 3: Conditionally Render Action Buttons

**Pattern:** Hide/disable buttons based on permissions

```typescript
// Create button - only show if user can create
{permissions.canCreate && (
  <Button onClick={handleCreate}>+ Thêm Xe</Button>
)}

// Edit button - only show if user can edit
{permissions.canEdit && (
  <Button disabled={!selectedItem} onClick={handleEdit}>
    ✏️ Chỉnh Sửa
  </Button>
)}

// Delete button - only show if user can delete
{permissions.canDelete && (
  <Button variant="destructive" onClick={handleDelete}>
    🗑️ Xóa
  </Button>
)}

// Export button - only show if user can export
{permissions.canExport && (
  <Button variant="outline" onClick={handleExport}>
    ⬇️ Xuất Excel
  </Button>
)}
```

---

### Step 4: Disable Form Fields

```typescript
// In your form component
<Input
  name="license_plate"
  disabled={!permissions.canEdit}  // ← Add this
  value={vehicle.license_plate}
/>

// Show reason why field is disabled
{!permissions.canEdit && (
  <p className="text-xs text-amber-600">
    Bạn không có quyền chỉnh sửa trường này
  </p>
)}
```

---

### Step 5: Show Toast on Permission Denied

```typescript
const handleCreate = () => {
  if (!permissions.canCreate) {
    toast({
      title: "❌ Không có quyền tạo mới",
      description: "Liên hệ Admin để được cấp quyền.",
      variant: "destructive",
    });
    return;
  }
  
  // Proceed with creation
  openCreateDialog();
};
```

---

### Step 6: Test with All 6 Roles

```
☐ Admin - Should see all buttons
☐ Manager - Should see all except delete
☐ Dispatcher - Should see view-only UI
☐ Accountant - Should see hidden/error message
☐ Driver - Should see hidden/error message
☐ Viewer - Should see view-only UI
```

---

## 📋 COMMON PATTERNS (Copy-Paste Ready)

### Pattern A: Simple View-Only Check

```typescript
// Use this when page is view-only for some roles
const pagePermissions = usePermissions('vehicles');

if (pagePermissions.canView) {
  return <div>{/* page content */}</div>;
} else {
  return <NoAccess />;  // Custom component
}
```

### Pattern B: Form with Conditional Edits

```typescript
// Use this for pages with edit forms
export function VehicleEditPage({ vehicleId }: Props) {
  const { data: vehicle } = useVehicle(vehicleId);
  const permissions = usePermissions('vehicles', vehicle?.status);

  const isEditable = permissions.canEdit;

  return (
    <form>
      <input disabled={!isEditable} defaultValue={vehicle.plate} />
      <button disabled={!isEditable}>Lưu</button>
      {!isEditable && <p>⚠️ Bạn không có quyền chỉnh sửa</p>}
    </form>
  );
}
```

### Pattern C: Status-Based Locking

```typescript
// Use this when permissions depend on workflow status
// (e.g., can't edit completed trips)

export function TripEdit({ trip }: Props) {
  const permissions = usePermissions('trips', trip.status);
  
  // If trip is completed/closed, completely locked
  if (trip.status === 'closed') {
    return <TripViewOnly trip={trip} />;
  }

  // Otherwise, use normal form with conditional editing
  return <TripForm trip={trip} editable={permissions.canEdit} />;
}
```

### Pattern D: Table with Conditional Actions

```typescript
// Use this for data tables with action columns

function RenderRowActions(row: Vehicle) {
  const permissions = usePermissions('vehicles');

  return (
    <menu>
      {permissions.canEdit && (
        <item onClick={() => handleEdit(row)}>✏️ Chỉnh Sửa</item>
      )}
      {permissions.canDelete && (
        <item onClick={() => handleDelete(row)}>🗑️ Xóa</item>
      )}
      {!permissions.canEdit && !permissions.canDelete && (
        <item disabled>No actions available</item>
      )}
    </menu>
  );
}
```

---

## ⚠️ COMMON MISTAKES (Avoid These!)

### ❌ Mistake 1: Forgetting Top-Level Check
```typescript
// BAD: Page might render for unauthorized user
export function Vehicles() {
  // Missing: if (!permissions.canView) { return <Error /> }
  return <DataTable data={vehicles} />;
}

// GOOD: Always check at page top
export function Vehicles() {
  const permissions = usePermissions('vehicles');
  if (!permissions.canView) return <NoAccess />;
  return <DataTable data={vehicles} />;
}
```

### ❌ Mistake 2: Hiding Buttons Instead of Testing Authorization
```typescript
// BAD: Just hiding buttons doesn't prevent API calls
export function Vehicles() {
  const canCreate = someLocalCheck();  // Wrong!
  return (
    <>
      {canCreate && <Button onClick={handleCreate}>Create</Button>}
    </>
  );
}

// GOOD: Also check before API call
export function Vehicles() {
  const permissions = usePermissions('vehicles');  // Correct
  
  const handleCreate = () => {
    if (!permissions.canCreate) {
      toast({ title: "Không có quyền" });
      return;
    }
    createVehicle(...);  // Now safe to call
  };

  return (
    <>
      {permissions.canCreate && <Button onClick={handleCreate}>Create</Button>}
    </>
  );
}
```

### ❌ Mistake 3: Disabled But Not Hidden
```typescript
// BAD: User sees disabled button - confusing
<Button disabled={!permissions.canDelete}>Xóa</Button>

// GOOD: Hide completely or show helpful message
{permissions.canDelete ? (
  <Button onClick={handleDelete}>Xóa</Button>
) : (
  <Tooltip title="Bạn không có quyền xóa">
    <Button disabled>Xóa</Button>
  </Tooltip>
)}
```

### ❌ Mistake 4: Forgetting Status-Based Locking
```typescript
// BAD: Trip can be edited even after completed
export function TripForm({ trip }: Props) {
  const permissions = usePermissions('trips');  // Missing status!
  return <form>{/* form inputs */}</form>;
}

// GOOD: Include status for workflow-state locking
export function TripForm({ trip }: Props) {
  const permissions = usePermissions('trips', trip.status);  // ✓
  return <form>{/* form inputs */}</form>;
}
```

---

## 🔍 PERMISSION MATRIX QUICK LOOKUP

### What can each role see?

| Page | Admin | Manager | Dispatcher | Accountant | Driver | Viewer |
|------|:---:|:---:|:---:|:---:|:---:|:---:|
| Dashboard | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Vehicles** | ✅ | ✅ | 👁️ | ❌ | ❌ | 👁️ |
| **Drivers** | ✅ | ✅ | 👁️ | ❌ | ❌ | 👁️ |
| **Routes** | ✅ | ✅ | 👁️ | ❌ | ❌ | 👁️ |
| **Customers** | ✅ | ✅ | 👁️ | 👁️ | ❌ | 👁️ |
| **Trips** | ✅ | ✅ | ✅ | 👁️ | ✅* | 👁️ |
| **Expenses** | ✅ | ✅ | ❌ | ✅ | ❌ | 👁️ |
| **Dispatch** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Maintenance** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Reports** | ✅ | ✅ | ❌ | ✅ | ❌ | 👁️ |
| **Settings** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

**Legend:** ✅ = Full access | 👁️ = View-only | ❌ = No access | ✅* = Own assignments only

---

## 🧪 QUICK TEST CHECKLIST

### Before Committing Code:

- [ ] Page loads without errors
- [ ] **Admin** sees all buttons and can create/edit/delete
- [ ] **Manager** sees all buttons except delete
- [ ] **Dispatcher** sees only view-only indicators
- [ ] **Accountant** sees error message (if not in their permissions)
- [ ] **Driver** sees error message (if not in their permissions)
- [ ] **Viewer** sees view-only UI
- [ ] Form fields are disabled for non-editors
- [ ] Toast message shows on permission denied
- [ ] No console errors
- [ ] Network tab shows no unauthorized API calls

---

## 📞 TROUBLESHOOTING

### Problem: Button Shows But Shouldn't
```
☐ Check roleAccessMap in AppSidebar.tsx
☐ Check role in AuthContext.tsx
☐ Check permissions in usePermissions hook
☐ Verify user role is set correctly after login
☐ Check browser console for errors
```

### Problem: User Can Edit When Shouldn't
```
☐ Add permission check before handleEdit()
☐ Add {disabled={!permissions.canEdit}} to form
☐ Add if (!permissions.canEdit) return in API call handler
☐ Verify usePermissions tab name matches feature
☐ Test with that specific role
```

### Problem: Form Fields Not Disabled
```
☐ Make sure to pass permissions.canEdit to form component
☐ Check disabled={!permissions.canEdit} is on each field
☐ Verify permissions.canEdit is true/false correctly
☐ Look for CSS overriding disabled state
☐ Test in different browsers
```

### Problem: Toast Not Showing
```
☐ Make sure to import useToast hook
☐ Call toast() from imported hook, not custom function
☐ Check toast configuration in component
☐ Verify variant property (e.g., "destructive")
☐ Look for console errors blocking toast
```

---

## 📚 REFERENCE DOCUMENTS

1. **ENHANCED_RBAC_IMPLEMENTATION.md**
   - Complete role definitions with business logic
   - Permission matrix
   - UI/UX patterns and best practices
   - Implementation checklist

2. **RBAC_CODE_TEMPLATES.md**
   - Production-ready code templates
   - Enhanced usePermissions hook
   - Permission wrapper component
   - Page/form/table examples

3. **BUSINESS_ANALYSIS_ROLES_PERMISSIONS.md**
   - Detailed role analysis
   - Job function descriptions
   - Workflow patterns
   - Conflict detection

---

## 💡 PRO TIPS

✅ **Always check permission before showing sensitive data**
```typescript
{permissions.canView && <DataTable data={vehicles} />}
```

✅ **Provide helpful feedback when permission denied**
```typescript
<p className="text-sm text-amber-600">
  ⚠️ Bạn không có quyền. Liên hệ Admin để được cấp quyền quản lý Xe.
</p>
```

✅ **Use semantic button order (Create → Read → Update → Delete)**
```typescript
{/* Create - top left */}
{permissions.canCreate && <Button>+ Thêm</Button>}

{/* Edit - middle */}
{permissions.canEdit && <Button>✏️ Chỉnh Sửa</Button>}

{/* Delete - far right, red */}
{permissions.canDelete && <Button variant="destructive">🗑️ Xóa</Button>}
```

✅ **Test with all 6 roles before committing**
- Don't just test your own role
- Test least-privileged (Viewer) and most-privileged (Admin)
- Verify disabled states work correctly

✅ **Double-check status-based locking**
- If page deals with workflows (trips, expenses), pass `status` to `usePermissions()`
- Otherwise, permissions won't respect workflow state changes

---

## 🎓 LEARNING PATH

1. **Start Here:** This Quick Start Guide
2. **Deep Dive:** ENHANCED_RBAC_IMPLEMENTATION.md
3. **Code Template Reference:** RBAC_CODE_TEMPLATES.md
4. **Domain Knowledge:** BUSINESS_ANALYSIS_ROLES_PERMISSIONS.md

**Estimated Learning Time:** 30 minutes

---

**Last Updated:** March 2026  
**For Questions:** See linked documentation or contact Admin  
**Status:** Ready for Production
