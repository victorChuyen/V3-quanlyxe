# RBAC Code Templates & Implementation Guide
## Production-Ready Permission Patterns

---

## 🎯 OVERVIEW

This document provides **copy-paste ready code templates** for implementing role-based access control across FleetPro V3 pages and components. All patterns follow business logic and UX best practices.

---

## 📋 TABLE OF CONTENTS

1. Hook: Enhanced Permission Detection
2. Component: Permission Wrapper
3. Page Template: Full Implementation
4. Form Template: Field-Level Permissions
5. Table Template: Action-Based Permissions
6. API: Permission Validation Helpers

---

## 🔧 TEMPLATE 1: Enhanced `usePermissions` Hook

**File:** `src/hooks/usePermissions.ts`

```typescript
import { useAuth, type UserRole } from "@/contexts/AuthContext";

/**
 * Enhanced permission matrix with status-based overrides
 * Allows fine-grained control per role per status
 */
type TabName =
    | 'vehicles' | 'drivers' | 'routes' | 'customers'
    | 'trips' | 'expenses' | 'transport-orders' | 'dispatch'
    | 'maintenance' | 'reports' | 'alerts' | 'settings' | 'profile';

export type WorkflowStatus =
    | 'draft' | 'confirmed' | 'dispatched' | 'in_progress' | 'completed' | 'closed'
    | 'pending_accounting' | 'pending_approval' | 'pending_final' | 'approved' | 'rejected';

interface Permissions {
    canView: boolean;
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canLock: boolean;
    canExport: boolean;
    canApprove?: boolean;           // For expense/trip approval
    canReject?: boolean;
    statusLocked?: boolean;         // If workflow status prevents editing
    reason?: string;                // Why permission denied
}

/**
 * BASE PERMISSION MATRIX
 * Role → Default permissions (can be overridden per tab)
 */
const permissionMatrix: Record<UserRole, Record<string, Partial<Permissions>>> = {
    admin: {
        _default: {
            canView: true,
            canCreate: true,
            canEdit: true,
            canDelete: true,
            canLock: true,
            canExport: true,
            canApprove: true,
            canReject: true,
        },
    },
    manager: {
        _default: {
            canView: true,
            canCreate: true,
            canEdit: true,
            canDelete: false,
            canLock: true,
            canExport: true,
            canApprove: true,
            canReject: true,
        },
        vehicles: { canCreate: true, canEdit: true, canDelete: false },
        drivers: { canCreate: true, canEdit: true, canDelete: false },
        routes: { canCreate: true, canEdit: true, canDelete: false },
        customers: { canCreate: true, canEdit: true, canDelete: false },
        settings: { canView: false }, // No access
        maintenance: { canView: true, canCreate: true, canEdit: true, canDelete: false },
    },
    dispatcher: {
        _default: {
            canView: true,
            canCreate: false,
            canEdit: false,
            canDelete: false,
            canLock: false,
            canExport: true,
        },
        trips: { canCreate: true, canEdit: true, canDelete: false },
        dispatch: { canCreate: true, canEdit: true, canDelete: false },
        // Vehicles, Drivers, Routes: view-only
    },
    accountant: {
        _default: {
            canView: true,
            canCreate: false,
            canEdit: false,
            canDelete: false,
            canLock: false,
            canExport: true,
        },
        expenses: { canCreate: true, canEdit: true, canDelete: false, canApprove: true, canLock: true },
        trips: { canView: true, canApprove: true },
        reports: { canView: true, canExport: true },
    },
    driver: {
        _default: {
            canView: true,
            canCreate: false,
            canEdit: false,
            canDelete: false,
            canLock: false,
            canExport: false,
        },
        // Driver only sees own data via filtering
    },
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

/**
 * WORKFLOW STATUS PERMISSION OVERRIDES
 * When a record is in certain status, these permissions apply instead
 */
const statusPermissionOverrides: Record<WorkflowStatus, Partial<Permissions>> = {
    'draft': { canEdit: true, canDelete: true },
    'confirmed': { canEdit: true, canDelete: false },
    'dispatched': { canEdit: false, canDelete: false },
    'in_progress': { canEdit: false, canDelete: false },
    'completed': { canEdit: true, canDelete: false }, // Can mark as complete
    'closed': { canEdit: false, canDelete: false },
    'pending_accounting': { canEdit: true }, // Accountant can still edit
    'pending_approval': { canEdit: false }, // Waiting for approval
    'pending_final': { canEdit: false }, // Waiting for admin approval
    'approved': { canEdit: false, canDelete: false },
    'rejected': { canEdit: true }, // Can resubmit
};

const defaultPermissions: Permissions = {
    canView: false,
    canCreate: false,
    canEdit: false,
    canDelete: false,
    canLock: false,
    canExport: false,
    canApprove: false,
    canReject: false,
    statusLocked: false,
};

/**
 * Main Hook: Get permissions for current user + context
 * @param tabName - Which feature/tab (e.g., 'vehicles', 'expenses')
 * @param status - Current workflow status (if applicable)
 * @returns Permissions object with all flags
 */
export function usePermissions(
    tabName?: TabName,
    status?: WorkflowStatus
): Permissions {
    const { role } = useAuth();

    // Get base role permisions
    const rolePerms = permissionMatrix[role];
    if (!rolePerms) return defaultPermissions;

    // Get tab-specific or default
    const tabPerms = (tabName && rolePerms[tabName]) || rolePerms._default || {};

    // Start with base permissions
    let finalPerms: Permissions = {
        ...defaultPermissions,
        ...tabPerms,
    };

    // Apply status overrides (if provided)
    if (status && statusPermissionOverrides[status]) {
        const statusOverride = statusPermissionOverrides[status];
        finalPerms = {
            ...finalPerms,
            ...statusOverride,
        };

        // Mark that status is preventing edits
        if (!statusOverride.canEdit) {
            finalPerms.statusLocked = true;
            finalPerms.reason = `Khóa do trạng thái "${status}"`;
        }
    }

    return finalPerms;
}

/**
 * Additional Helper: Check if user can perform specific action
 */
export function useCanPerform(
    action: keyof Permissions,
    tabName?: TabName,
    status?: WorkflowStatus
): boolean {
    const permissions = usePermissions(tabName, status);
    return (permissions[action] as boolean) || false;
}

/**
 * Helper: Get list of available actions user can perform
 */
export function useAvailableActions(
    tabName?: TabName,
    status?: WorkflowStatus
): Array<'view' | 'create' | 'edit' | 'delete' | 'lock' | 'export' | 'approve' | 'reject'> {
    const permissions = usePermissions(tabName, status);
    const available: typeof [] = [];

    if (permissions.canView) available.push('view');
    if (permissions.canCreate) available.push('create');
    if (permissions.canEdit) available.push('edit');
    if (permissions.canDelete) available.push('delete');
    if (permissions.canLock) available.push('lock');
    if (permissions.canExport) available.push('export');
    if (permissions.canApprove) available.push('approve');
    if (permissions.canReject) available.push('reject');

    return available;
}

/**
 * Helper: Get human-readable reason why permission denied
 */
export function usePermissionDeniedReason(
    tabName?: TabName,
    status?: WorkflowStatus
): string | null {
    const { role } = useAuth();
    const permissions = usePermissions(tabName, status);

    if (!permissions.canEdit) {
        if (permissions.statusLocked) {
            return permissions.reason || `Không thể chỉnh sửa trong trạng thái "${status}"`;
        }
        return `Vai trò "${role}" không được phép chỉnh sửa ${tabName || 'tính năng này'}`;
    }

    return null;
}
```

---

## 🎨 TEMPLATE 2: Permission Wrapper Component

**File:** `src/components/auth/PermissionGate.tsx`

```typescript
import React from "react";
import { AlertCircle } from "lucide-react";
import { usePermissions, type WorkflowStatus, TabName } from "@/hooks/usePermissions";
import { Badge } from "@/components/ui/badge";

interface PermissionGateProps {
    /** Which permission to check (view, create, edit, delete, export, etc) */
    requires: keyof ReturnType<typeof usePermissions>;
    /** Tab/feature name for permission context */
    tab?: TabName;
    /** Current workflow status */
    status?: WorkflowStatus;
    /** Content to show if permission granted */
    children: React.ReactNode;
    /** Content to show if permission denied (default: nothing) */
    fallback?: React.ReactNode;
    /** Show warning badge instead of hiding */
    showBadge?: boolean;
}

export function PermissionGate({
    requires,
    tab,
    status,
    children,
    fallback = null,
    showBadge = false,
}: PermissionGateProps) {
    const permissions = usePermissions(tab, status);
    const hasPermission = (permissions[requires] as boolean) || false;

    if (hasPermission) {
        return <>{children}</>;
    }

    if (showBadge) {
        return (
            <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                <span className="text-xs text-amber-600">
                    Không đủ quyền ({requires})
                </span>
            </div>
        );
    }

    return <>{fallback}</>;
}

/**
 * Shorthand: Show content only if user can view
 */
export function CanView({ children, tab, status }: Omit<PermissionGateProps, 'requires'> & { children: React.ReactNode }) {
    return <PermissionGate requires="canView" tab={tab} status={status}>{children}</PermissionGate>;
}

/**
 * Shorthand: Show content only if user can edit
 */
export function CanEdit({ children, tab, status }: Omit<PermissionGateProps, 'requires'> & { children: React.ReactNode }) {
    return <PermissionGate requires="canEdit" tab={tab} status={status}>{children}</PermissionGate>;
}

/**
 * Shorthand: Show content only if user can create
 */
export function CanCreate({ children, tab, status }: Omit<PermissionGateProps, 'requires'> & { children: React.ReactNode }) {
    return <PermissionGate requires="canCreate" tab={tab} status={status}>{children}</PermissionGate>;
}

/**
 * Shorthand: Show content only if user can delete
 */
export function CanDelete({ children, tab, status }: Omit<PermissionGateProps, 'requires'> & { children: React.ReactNode }) {
    return <PermissionGate requires="canDelete" tab={tab} status={status}>{children}</PermissionGate>;
}
```

**Usage Example:**
```typescript
import { CanCreate, CanEdit, CanDelete } from '@/components/auth/PermissionGate';

export function VehicleActions({ vehicle }) {
  return (
    <div className="flex gap-2">
      <CanCreate tab="vehicles">
        <Button onClick={handleCreate}>+ Thêm Xe</Button>
      </CanCreate>
      
      <CanEdit tab="vehicles" status={vehicle.status}>
        <Button onClick={handleEdit}>Chỉnh Sửa</Button>
      </CanEdit>
      
      <CanDelete tab="vehicles">
        <Button variant="destructive">Xóa</Button>
      </CanDelete>
    </div>
  );
}
```

---

## 📄 TEMPLATE 3: Full Page Implementation

**File:** `src/pages/Vehicles.tsx` (Example)

```typescript
import { useState, useMemo } from "react";
import { useVehicles, useCreateVehicle, useUpdateVehicle, useSoftDeleteVehicle } from "@/hooks/useVehicles";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { CanCreate, CanEdit, CanDelete } from "@/components/auth/PermissionGate";

export function Vehicles() {
    const { toast } = useToast();
    const { data: vehicles = [], isLoading } = useVehicles();
    const { mutate: createVehicle } = useCreateVehicle();
    const { mutate: updateVehicle } = useUpdateVehicle();
    const { mutate: deleteVehicle } = useSoftDeleteVehicle();

    // Get permissions for vehicles tab
    const permissions = usePermissions('vehicles');
    const [selectedVehicles, setSelectedVehicles] = useState<string[]>([]);

    // If user cannot view, redirect or show error
    if (!permissions.canView) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-2">❌ Không có quyền truy cập</h1>
                    <p className="text-muted-foreground">
                        Bạn không được phép xem Danh Mục Xe. Liên hệ Admin để được cấp quyền.
                    </p>
                </div>
            </div>
        );
    }

    const handleCreate = () => {
        if (!permissions.canCreate) {
            toast({
                title: "❌ Không có quyền tạo mới",
                description: "Vui lòng liên hệ Admin để được cấp quyền tạo xe mới.",
                variant: "destructive",
            });
            return;
        }
        // Open create dialog
    };

    const handleBulkDelete = (ids: string[]) => {
        if (!permissions.canDelete) {
            toast({
                title: "❌ Không có quyền xóa",
                description: "Chỉ Admin hoặc Manager mới có thể xóa Xe.",
                variant: "destructive",
            });
            return;
        }
        // Proceed with deletion
    };

    const handleExport = () => {
        if (!permissions.canExport) {
            toast({
                title: "❌ Không có quyền xuất dữ liệu",
                description: "Vui lòng liên hệ Admin.",
                variant: "destructive",
            });
            return;
        }
        // Export to Excel
    };

    return (
        <div className="space-y-4">
            <PageHeader 
                title="Danh Mục Xe" 
                description={`Quản lý ${vehicles.length} xe`}
            />

            <div className="flex gap-2">
                {/* CREATE BUTTON */}
                <CanCreate tab="vehicles">
                    <Button onClick={handleCreate}>
                        + Thêm Xe
                    </Button>
                </CanCreate>

                {/* EDIT BUTTON (conditionally enabled) */}
                <CanEdit tab="vehicles">
                    <Button 
                        disabled={selectedVehicles.length !== 1}
                        onClick={handleEdit}
                    >
                        Chỉnh Sửa ({selectedVehicles.length})
                    </Button>
                </CanEdit>

                {/* DELETE BUTTON */}
                <CanDelete tab="vehicles">
                    <Button 
                        disabled={selectedVehicles.length === 0}
                        variant="destructive"
                        onClick={() => handleBulkDelete(selectedVehicles)}
                    >
                        Xóa ({selectedVehicles.length})
                    </Button>
                </CanDelete>

                {/* EXPORT BUTTON */}
                {permissions.canExport && (
                    <Button 
                        variant="outline"
                        onClick={handleExport}
                    >
                        ⬇️ Xuất Excel
                    </Button>
                )}
            </div>

            {/* DATA TABLE */}
            <DataTable
                data={vehicles}
                columns={getVisibleColumns(permissions)}
                isLoading={isLoading}
                onSelectionChange={setSelectedVehicles}
            />
        </div>
    );
}

/**
 * Show/hide columns based on role
 */
function getVisibleColumns(permissions: ReturnType<typeof usePermissions>) {
    const allColumns = [
        { id: 'vehicle_code', label: 'Mã Xe' },
        { id: 'license_plate', label: 'Biển Số' },
        { id: 'vehicle_type', label: 'Loại Xe' },
        { id: 'brand', label: 'Hãng' },
        { id: 'capacity_tons', label: 'Tải Trọng' },
        { id: 'current_location', label: 'Vị Trí Hiện Tại' },
        { id: 'status', label: 'Trạng Thái' },
        { id: 'notes', label: 'Ghi Chú' },
        { id: 'actions', label: '', render: renderActions },
    ];

    // Accountant cannot see vehicles
    // Drivers cannot see vehicles
    // Viewers can see but no actions
    return allColumns.filter(col => {
        if (col.id === 'actions' && !permissions.canEdit && !permissions.canDelete) {
            return false; // Hide actions if no permissions
        }
        return true;
    });
}

/**
 * Render action buttons for each row
 */
function renderActions(vehicle: Vehicle, permissions: ReturnType<typeof usePermissions>) {
    return (
        <div className="flex gap-2">
            {permissions.canEdit && (
                <Button size="sm" variant="outline" onClick={() => handleEdit(vehicle)}>
                    ✏️
                </Button>
            )}
            {permissions.canDelete && (
                <Button size="sm" variant="ghost" onClick={() => handleDelete(vehicle)}>
                    🗑️
                </Button>
            )}
        </div>
    );
}
```

---

## 📝 TEMPLATE 4: Form with Field-Level Permissions

**File:** `src/components/vehicles/VehicleForm.tsx`

```typography
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const vehicleSchema = z.object({
    vehicle_code: z.string().min(1, "Mã xe là bắt buộc"),
    license_plate: z.string().min(1, "Biển số là bắt buộc"),
    vehicle_type: z.string().min(1, "Loại xe là bắt buộc"),
    brand: z.string().optional(),
    capacity_tons: z.coerce.number().min(0).optional(),
    status: z.enum(['active', 'maintenance', 'inactive']),
});

type VehicleFormData = z.infer<typeof vehicleSchema>;

interface VehicleFormProps {
    vehicle?: VehicleFormData;
    onSubmit: (data: VehicleFormData) => void;
    isLoading?: boolean;
}

export function VehicleForm({ vehicle, onSubmit, isLoading }: VehicleFormProps) {
    const { toast } = useToast();
    const permissions = usePermissions('vehicles');

    const form = useForm<VehicleFormData>({
        resolver: zodResolver(vehicleSchema),
        defaultValues: vehicle,
    });

    const isEditMode = !!vehicle;
    const canSubmit = isEditMode ? permissions.canEdit : permissions.canCreate;

    const handleSubmit = (data: VehicleFormData) => {
        if (!canSubmit) {
            toast({
                title: "❌ Không có quyền",
                description: isEditMode
                    ? "Bạn không được phép chỉnh sửa xe."
                    : "Bạn không được phép tạo xe mới.",
                variant: "destructive",
            });
            return;
        }
        onSubmit(data);
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                {/* CODE FIELD - Always editable for new vehicles, read-only for existing */}
                <FormField
                    control={form.control}
                    name="vehicle_code"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Mã Xe *</FormLabel>
                            <FormControl>
                                <Input
                                    {...field}
                                    disabled={isEditMode} // Code is immutable
                                    placeholder="VEH-001"
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {/* LICENSE PLATE - Editable if user has edit permission and not locked */}
                <FormField
                    control={form.control}
                    name="license_plate"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Biển Số *</FormLabel>
                            <FormControl>
                                <Input
                                    {...field}
                                    disabled={!permissions.canEdit}
                                    placeholder="29A-12345"
                                />
                            </FormControl>
                            {!permissions.canEdit && (
                                <p className="text-xs text-amber-600">
                                    Bạn không có quyền chỉnh sửa
                                </p>
                            )}
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {/* TYPE - Editable if permission granted */}
                <FormField
                    control={form.control}
                    name="vehicle_type"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Loại Xe *</FormLabel>
                            <FormControl>
                                <select
                                    {...field}
                                    disabled={!permissions.canEdit}
                                    className="w-full px-3 py-2 border rounded-md"
                                >
                                    <option value="">-- Chọn loại --</option>
                                    <option value="xe-tải">Xe Tải</option>
                                    <option value="xe-container">Xe Container</option>
                                </select>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {/* BRAND - Optional field */}
                <FormField
                    control={form.control}
                    name="brand"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Hãng</FormLabel>
                            <FormControl>
                                <Input
                                    {...field}
                                    disabled={!permissions.canEdit}
                                    placeholder="Hyundai, Howo..."
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {/* STATUS - Manager+ can change, others view-only */}
                <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Trạng Thái</FormLabel>
                            <FormControl>
                                <select
                                    {...field}
                                    disabled={!permissions.canEdit}
                                    className="w-full px-3 py-2 border rounded-md"
                                >
                                    <option value="active">🟢 Hoạt Động</option>
                                    <option value="maintenance">🟡 Bảo Trì</option>
                                    <option value="inactive">🔴 Ngừng Hoạt Động</option>
                                </select>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {/* SUBMIT BUTTON */}
                <div className="flex gap-2 pt-4">
                    <Button
                        type="submit"
                        disabled={!canSubmit || isLoading}
                    >
                        {isLoading ? "Đang xử lý..." : isEditMode ? "Cập Nhật" : "Tạo Mới"}
                    </Button>

                    {!canSubmit && (
                        <div className="flex items-center text-sm text-red-600">
                            <AlertCircle className="w-4 h-4 mr-1" />
                            {isEditMode
                                ? "Bạn không có quyền chỉnh sửa xe này."
                                : "Bạn không có quyền tạo xe mới."}
                        </div>
                    )}
                </div>
            </form>
        </Form>
    );
}
```

---

## 📊 TEMPLATE 5: DataTable with Row Actions

**File:** `src/components/shared/DataTable.tsx` (Fragment)

```typescript
import { usePermissions } from '@/hooks/usePermissions';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DataTableRowProps {
    data: Record<string, any>;
    tabName?: string;
    status?: string;
    onEdit?: (data: Record<string, any>) => void;
    onDelete?: (id: string) => void;
    onApprove?: (id: string) => void;
    onExport?: (data: Record<string, any>) => void;
}

export function DataTableRow({
    data,
    tabName,
    status,
    onEdit,
    onDelete,
    onApprove,
    onExport,
}: DataTableRowProps) {
    const permissions = usePermissions(tabName, status);

    // Don't render actions column if no permissions
    if (!permissions.canEdit && !permissions.canDelete && !permissions.canApprove) {
        return null;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                    <MoreHorizontal className="w-4 h-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {/* EDIT ACTION */}
                {permissions.canEdit && onEdit && (
                    <DropdownMenuItem onClick={() => onEdit(data)}>
                        ✏️ Chỉnh Sửa
                    </DropdownMenuItem>
                )}

                {/* DELETE ACTION */}
                {permissions.canDelete && onDelete && (
                    <DropdownMenuItem
                        onClick={() => onDelete(data.id)}
                        className="text-red-600"
                    >
                        🗑️ Xóa
                    </DropdownMenuItem>
                )}

                {/* APPROVE ACTION */}
                {permissions.canApprove && onApprove && (
                    <DropdownMenuItem onClick={() => onApprove(data.id)}>
                        ✅ Phê Duyệt
                    </DropdownMenuItem>
                )}

                {/* EXPORT ACTION */}
                {permissions.canExport && onExport && (
                    <DropdownMenuItem onClick={() => onExport(data)}>
                        ⬇️ Xuất
                    </DropdownMenuItem>
                )}

                {/* NO ACTIONS */}
                {!permissions.canEdit && !permissions.canDelete && !permissions.canApprove && (
                    <div className="px-2 py-1.5 text-xs text-muted-foreground">
                        Không có quyền thao tác
                    </div>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
```

---

## ✅ IMPLEMENTATION CHECKLIST

### For Every Page:
- [ ] Import `usePermissions` hook
- [ ] Call `usePermissions('tab_name')`
- [ ] Check `permissions.canView` at top
- [ ] Conditionally render buttons with `<CanCreate>`, `<CanEdit>`, `<CanDelete>`
- [ ] Disable form submission if no permission
- [ ] Show toast on permission denied
- [ ] Test with 6 different roles

### For Every Form:
- [ ] Disable fields if `!permissions.canEdit`
- [ ] Show helper text explaining why field is disabled
- [ ] Disable submit button if `!canSubmit`
- [ ] Show error message on failed submit

### For Every DataTable:
- [ ] Filter visible columns by role
- [ ] Conditionally show action column
- [ ] Disable specific actions (edit, delete, export) by permission
- [ ] Show "No actions" if completely restricted

### For Every API Call:
- [ ] Check permission before API call
- [ ] Show permission error toast if denied
- [ ] Log failed permission checks
- [ ] Never expose API to unauthorized users

---

## 🧪 TESTING GUIDE

### Test Each Role's Capabilities

```bash
# Test Admin
1. Login as admin
2. Verify all 15 menu items visible
3. Verify all create/edit/delete buttons enabled
4. Verify export buttons work

# Test Manager
1. Login as manager
2. Verify Settings menu hidden
3. Verify delete buttons disabled (soft delete only)
4. Verify can approve expenses

# Test Dispatcher
1. Login as dispatcher
2. Verify only operational menu items (10/15)
3. Verify vehicles/drivers/routes are view-only
4. Verify can create/edit trips and dispatch

# Test Accountant
1. Login as accountant
2. Verify can create/edit expenses only
3. Verify vehicles/drivers hidden
4. Verify can view reports and tripss

# Test Driver
1. Login as driver
2. Verify only dashboard + profile visible
3. Verify can update personal trip assignment
4. Verify financial data hidden

# Test Viewer
1. Login as viewer
2. Verify all features read-only
3. Verify no create/edit/delete buttons
4. Verify no export capability
```

---

## 📚 QUICK REFERENCE

| Task | Code | File |
|------|------|------|
| Get user permissions | `const perms = usePermissions('vehicles')` | Any component |
| Check single permission | `useCanPerform('canEdit', 'vehicles')` | Any component |
| Get available actions | `useAvailableActions('vehicles')` | Any component |
| Get denial reason | `usePermissionDeniedReason('vehicles')` | Any component |
| Wrap conditional UI | `<CanEdit tab="vehicles">...</CanEdit>` | Components |
| Disable form field | `disabled={!permissions.canEdit}` | Forms |
| Hide action button | `{permissions.canDelete && <Button>...</Button>}` | Any |
| Show permission toast | `toast({ title: "❌ Không có quyền", ... })` | Event handlers |

---

**Document Version:** 1.0  
**Last Updated:** March 2026  
**Status:** Production-Ready
