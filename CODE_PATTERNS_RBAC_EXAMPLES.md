# FleetPro V3 - Code Implementation Patterns & Examples

This document contains **copy-paste ready code snippets** for implementing permissions in new features.

---

## 1. BASIC PERMISSION CHECK IN COMPONENT

### Simple View Permission Check

```typescript
import { useAuth } from '@/contexts/AuthContext';

export function AdminOnlyFeature() {
    const { role } = useAuth();
    
    // Method 1: Direct role check (when only one role needs access)
    if (role !== 'admin') {
        return <div>Admin only</div>;
    }
    
    return <div>Admin content</div>;
}
```

### Permissions Hook Check

```typescript
import { usePermissions } from '@/hooks/usePermissions';

export function VehiclesPage() {
    const { canCreate, canEdit, canDelete, canExport } = usePermissions('vehicles');
    
    // Method 2: Permission-based UI rendering (handles multiple roles)
    return (
        <div>
            {canCreate ? (
                <button>+ Add Vehicle</button>
            ) : (
                <button disabled>No Permission</button>
            )}
        </div>
    );
}
```

---

## 2. CONDITIONAL BUTTON RENDERING

### Pattern: Show/Hide based on permission

```typescript
// PATTERN 1: Hidden entirely (user never sees button)
{canDelete && (
    <Button onClick={handleDelete}>
        🗑️ Delete
    </Button>
)}

// PATTERN 2: Shown but disabled (user knows it exists but can't use)
<Button 
    onClick={handleDelete}
    disabled={!canDelete}
    className={!canDelete ? "opacity-50" : ""}
    title={!canDelete ? "You don't have permission to delete" : ""}
>
    🗑️ Delete
</Button>

// PATTERN 3: Show different button based on permission
{canDelete ? (
    <Button onClick={handleDelete} variant="destructive">
        🗑️ Delete
    </Button>
) : (
    <Button disabled variant="outline">
        🔒 Delete (No Permission)
    </Button>
)}
```

---

## 3. DATA TABLE WITH ROLE-BASED ACTIONS

### Full Table Example with Permissions

```typescript
import { DataTable, Column } from '@/components/shared/DataTable';
import { usePermissions } from '@/hooks/usePermissions';

export function VehiclesTable({ vehicles }) {
    const { canEdit, canDelete } = usePermissions('vehicles');
    
    const columns: Column[] = [
        {
            accessorKey: 'vehicle_code',
            header: 'Vehicle Code',
        },
        {
            accessorKey: 'license_plate',
            header: 'License Plate',
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => {
                const vehicle = row.original;
                return (
                    <div className="flex gap-2">
                        {canEdit && (
                            <Button 
                                size="sm"
                                onClick={() => handleEdit(vehicle)}
                            >
                                ✏️ Edit
                            </Button>
                        )}
                        
                        {canDelete && (
                            <Button 
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDelete(vehicle)}
                            >
                                🗑️ Delete
                            </Button>
                        )}
                        
                        {!canEdit && !canDelete && (
                            <span className="text-gray-500">No actions</span>
                        )}
                    </div>
                );
            },
        },
    ];
    
    return <DataTable columns={columns} data={vehicles} />;
}
```

---

## 4. WORKFLOW STATE MACHINE USAGE

### Check if status transition is allowed

```typescript
import { 
    canTransition, 
    validateTransition, 
    getAllowedTransitions,
    STATUS_LABELS 
} from '@/domain/workflow/statusMachine';

// EXAMPLE 1: Simple check (boolean)
if (canTransition('draft', 'confirmed')) {
    // Proceed with transition
}

// EXAMPLE 2: Validate & throw error
try {
    validateTransition(currentTrip.status, newStatus);
    await updateTrip({ status: newStatus });
} catch (error) {
    toast({
        title: 'Invalid Status Change',
        description: error.message,
        variant: 'destructive',
    });
}

// EXAMPLE 3: Get allowed transitions for dropdown
const allowedNextStatuses = getAllowedTransitions(trip.status);
// Returns: ['confirmed', 'cancelled'] if trip is in 'draft'

// Usage in form
<Select value={trip.status} onValueChange={handleStatusChange}>
    {allowedNextStatuses.map(status => (
        <SelectItem key={status} value={status}>
            {STATUS_LABELS[status]}
        </SelectItem>
    ))}
</Select>
```

---

## 5. FIELD LOCKING BASED ON STATUS

### Lock fields when record is finalized

```typescript
import { isEditable, isFinanciallyLocked } from '@/domain/workflow/statusMachine';

export function TripsForm({ trip }) {
    const isLocked = !isEditable(trip.status);
    const financialLock = isFinanciallyLocked(trip.status);
    
    return (
        <Form>
            {/* Fields that lock when trip is dispatched or later */}
            <FormField 
                name="vehicle_id"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Vehicle</FormLabel>
                        <Select 
                            value={field.value}
                            onValueChange={field.onChange}
                            disabled={trip.status === 'dispatched'}  // Lock after dispatch
                        >
                            {/* options */}
                        </Select>
                    </FormItem>
                )}
            />
            
            {/* Financial fields that lock when closed */}
            <FormField 
                name="freight_revenue"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Revenue</FormLabel>
                        <Input 
                            {...field}
                            disabled={financialLock}  // Lock when closed
                            className={
                                financialLock 
                                    ? "bg-gray-100 cursor-not-allowed" 
                                    : ""
                            }
                            title={
                                financialLock 
                                    ? "This trip is closed. Financial data cannot be modified." 
                                    : ""
                            }
                        />
                    </FormItem>
                )}
            />
            
            {/* Save button only visible if editable */}
            {isEditable(trip.status) && (
                <Button type="submit">Save Changes</Button>
            )}
            
            {/* Status locked message */}
            {!isEditable(trip.status) && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded">
                    <AlertCircle className="w-4 h-4 inline mr-2" />
                    This trip cannot be edited in its current status.
                </div>
            )}
        </Form>
    );
}
```

---

## 6. CONFLICT DETECTION (Double-Booking Prevention)

### Check vehicle/driver availability before assigning

```typescript
import { checkVehicleConflict, checkDriverConflict } from '@/domain/validators/conflictValidator';

export async function handleCreateTrip(tripData) {
    const db = await getDatabase();  // Your DB connection
    
    // Check if vehicle is available
    const vehicleCheck = checkVehicleConflict(
        db,
        tripData.vehicle_id,
        tripData.departure_date,
        tripData.planned_arrival_date
    );
    
    if (vehicleCheck.hasConflict) {
        toast({
            title: 'Vehicle Not Available',
            description: vehicleCheck.conflictDetails,
            variant: 'destructive',
        });
        return;
    }
    
    // Check if driver is available
    const driverCheck = checkDriverConflict(
        db,
        tripData.driver_id,
        tripData.departure_date,
        tripData.planned_arrival_date
    );
    
    if (driverCheck.hasConflict) {
        toast({
            title: 'Driver Not Available',
            description: driverCheck.conflictDetails,
            variant: 'destructive',
        });
        return;
    }
    
    // Safe to create trip
    await createTrip(tripData);
}
```

---

## 7. MASTER DATA PREREQUISITE CHECK

### Prevent operational workflows without base setup

```typescript
import { useVehicles } from '@/hooks/useVehicles';
import { useDrivers } from '@/hooks/useDrivers';
import { useRoutes } from '@/hooks/useRoutes';
import { useCustomers } from '@/hooks/useCustomers';

export function DispatchPage() {
    const { data: vehicles } = useVehicles();
    const { data: drivers } = useDrivers();
    const { data: routes } = useRoutes();
    const { data: customers } = useCustomers();
    
    // Check if ALL master data is loaded
    const hasMasterData = 
        (vehicles?.length || 0) > 0 &&
        (drivers?.length || 0) > 0 &&
        (routes?.length || 0) > 0 &&
        (customers?.length || 0) > 0;
    
    if (!hasMasterData) {
        return (
            <div className="p-8 text-center">
                <AlertCircle className="w-16 h-16 mx-auto text-amber-500 mb-4" />
                <h2 className="text-xl font-bold mb-2">Setup Required</h2>
                <p className="text-gray-600 mb-6">
                    Please complete the following before using Dispatch:
                </p>
                <ul className="text-left max-w-md mx-auto">
                    {!vehicles?.length && (
                        <li>❌ Add vehicles in Vehicles page</li>
                    )}
                    {!drivers?.length && (
                        <li>❌ Add drivers in Drivers page</li>
                    )}
                    {!routes?.length && (
                        <li>❌ Add routes in Routes page</li>
                    )}
                    {!customers?.length && (
                        <li>❌ Add customers in Customers page</li>
                    )}
                </ul>
            </div>
        );
    }
    
    // Master data is ready, show content
    return <DispatchContent />;
}
```

---

## 8. EXPENSE APPROVAL WORKFLOW

### Step-by-step expense approval process

```typescript
import { canTransitionExpense, EXPENSE_TRANSITIONS } from '@/domain/workflow/statusMachine';

export function ExpensesPage() {
    const { role } = useAuth();
    const { canCreate, canDelete, canLock } = usePermissions('expenses');
    
    async function handleConfirmExpense(expenseId: string) {
        try {
            // Step 1: Validate transition
            if (!canTransitionExpense('draft', 'confirmed')) {
                throw new Error('Cannot confirm this expense');
            }
            
            // Step 2: Update status
            await expenseAdapter.confirm(expenseId);
            
            // Step 3: Success
            toast({
                title: 'Expense Confirmed',
                description: 'Expense has been locked for audit trail.',
            });
            
            // Step 4: Refresh data
            queryClient.invalidateQueries(['expenses']);
        } catch (error) {
            toast({
                title: 'Error',
                description: error.message,
                variant: 'destructive',
            });
        }
    }
    
    // UI: Show action buttons based on role + status
    return (
        <DataTable
            columns={[
                // ... existing columns ...
                {
                    id: 'actions',
                    cell: ({ row }) => {
                        const expense = row.original;
                        const isConfirmed = expense.status === 'confirmed';
                        
                        return (
                            <div className="flex gap-2">
                                {/* CONFIRM button - only if draft + has permission */}
                                {!isConfirmed && canLock && (
                                    <Button 
                                        size="sm"
                                        onClick={() => handleConfirmExpense(expense.id)}
                                    >
                                        ✓ Confirm
                                    </Button>
                                )}
                                
                                {/* DELETE button - only if draft + has permission */}
                                {!isConfirmed && canDelete && (
                                    <Button 
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => handleDelete(expense.id)}
                                    >
                                        🗑️ Delete
                                    </Button>
                                )}
                                
                                {/* READONLY for confirmed */}
                                {isConfirmed && (
                                    <span className="text-gray-500">Locked</span>
                                )}
                            </div>
                        );
                    },
                },
            ]}
        />
    );
}
```

---

## 9. ROLE-BASED FORM VISIBILITY

### Show/hide form fields based on role

```typescript
import { useAuth } from '@/contexts/AuthContext';

export function TripCreateForm() {
    const { role } = useAuth();
    const form = useForm();
    
    return (
        <Form {...form}>
            {/* Basic fields - visible to all operational roles */}
            <FormField name="trip_code" render={...} />
            <FormField name="vehicle_id" render={...} />
            <FormField name="driver_id" render={...} />
            
            {/* Dispatcher-specific fields */}
            {(role === 'dispatcher' || role === 'manager') && (
                <FormField name="dispatch_notes" render={...} />
            )}
            
            {/* Accountant-only financial fields */}
            {role === 'accountant' && (
                <>
                    <FormField name="freight_revenue" render={...} />
                    <FormField name="additional_charges" render={...} />
                </>
            )}
            
            {/* Admin-only tracking fields */}
            {role === 'admin' && (
                <>
                    <FormField name="internal_reference" render={...} />
                    <FormField name="audit_notes" render={...} />
                </>
            )}
        </Form>
    );
}
```

---

## 10. PERMISSION CHECK WITH FALLBACK MESSAGES

### Helpful error messages when user lacks permissions

```typescript
import { usePermissions } from '@/hooks/usePermissions';
import { useToast } from '@/hooks/use-toast';

export function ProtectedAction({ action, children }) {
    const { role } = useAuth();
    const { canCreate, canEdit, canDelete } = usePermissions('trips');
    const { toast } = useToast();
    
    // Map actions to permission checks
    const permissionMap = {
        'create': canCreate,
        'edit': canEdit,
        'delete': canDelete,
    };
    
    const hasPermission = permissionMap[action];
    
    const handleRestrictedClick = (e) => {
        e.preventDefault();
        
        const roleDescriptions = {
            'admin': 'System Administrator',
            'manager': 'Operations Manager',
            'dispatcher': 'Trip Dispatcher',
            'accountant': 'Financial Accountant',
            'driver': 'Driver',
            'viewer': 'Read-Only Viewer',
        };
        
        const actionDescriptions = {
            'create': 'creating new records',
            'edit': 'editing records',
            'delete': 'deleting records',
        };
        
        toast({
            title: '❌ Permission Denied',
            description: 
                `Your role "${roleDescriptions[role]}" doesn't have permission for ${actionDescriptions[action]}. ` +
                `Contact an administrator to request ${action} permissions.`,
            variant: 'destructive',
        });
    };
    
    if (!hasPermission) {
        return (
            <div
                onClick={handleRestrictedClick}
                className="opacity-50 cursor-not-allowed"
                title={`No permission for ${action}`}
            >
                {children}
            </div>
        );
    }
    
    return children;
}

// USAGE
<ProtectedAction action="create">
    <Button onClick={handleCreate}>+ Create Trip</Button>
</ProtectedAction>
```

---

## 11. PERMISSION MATRIX EXTENSION (Adding New Role/Feature)

### How to add a new permission level

```typescript
// File: src/hooks/usePermissions.ts

// Step 1: Define new role in types/domain.ts
export type UserRole = 
    | 'admin' 
    | 'manager' 
    | 'dispatcher' 
    | 'accountant' 
    | 'driver' 
    | 'viewer'
    | 'supervisor';  // NEW ROLE

// Step 2: Add permissions for new role
const permissionMatrix: Record<UserRole, Record<string, Partial<Permissions>>> = {
    // ... existing roles ...
    
    supervisor: {  // NEW ROLE
        _default: {
            canView: true,
            canCreate: false,
            canEdit: true,      // Supervisors can edit (quality control)
            canDelete: false,
            canLock: false,
            canExport: true,
        },
        // Tab-specific overrides
        reports: {
            canView: true,
            canCreate: false,
            canEdit: false,
            canDelete: false,
            canLock: false,
            canExport: true,
        },
        vehicles: {
            canView: true,
            canCreate: false,
            canEdit: true,       // Can update vehicle status
            canDelete: false,
            canLock: false,
            canExport: true,
        },
    },
};

// Step 3: Update sidebar access map
const roleAccessMap: Record<string, UserRole[]> = {
    '/': ['admin', 'manager', 'dispatcher', 'accountant', 'driver', 'viewer', 'supervisor'],
    '/reports': ['admin', 'manager', 'accountant', 'supervisor'],  // Add supervisor
    // ... etc ...
};

// Step 4: Add menu item visibility
// If supervisor needs new menu item, update AppSidebar.tsx
const navItems = [
    // ... existing items ...
    { path: '/quality-reports', label: 'Quality Reports', icon: CheckCircle },  // NEW
];
```

---

## 12. EXPORT PERMISSION CHECK

### Restrict data export based on role

```typescript
import { usePermissions } from '@/hooks/usePermissions';
import { exportToCSV } from '@/lib/export';

export function DataTableWithExport({ data, filename }) {
    const { canExport } = usePermissions('trips');
    const { toast } = useToast();
    
    async function handleExport() {
        if (!canExport) {
            toast({
                title: 'No Export Permission',
                description: 'Your role does not have permission to export data.',
                variant: 'destructive',
            });
            return;
        }
        
        try {
            await exportToCSV(data, filename);
            toast({
                title: 'Export Successful',
                description: `Data exported to ${filename}.csv`,
            });
        } catch (error) {
            toast({
                title: 'Export Failed',
                description: error.message,
                variant: 'destructive',
            });
        }
    }
    
    return (
        <Button 
            onClick={handleExport}
            disabled={!canExport}
        >
            📥 Export CSV
        </Button>
    );
}
```

---

## 13. BULK OPERATIONS WITH PERMISSION CHECK

### Delete multiple records with permission validation

```typescript
import { usePermissions } from '@/hooks/usePermissions';
import { useBulkDelete } from '@/hooks/useBulkDelete';

export function BulkDeleteTrips({ selectedIds, onSuccess }) {
    const { canDelete } = usePermissions('trips');
    const { toast } = useToast();
    const bulkDelete = useBulkDelete();
    
    // Hide button if no permission
    if (!canDelete) {
        return <button disabled>🗑️ Delete ({selectedIds.size})</button>;
    }
    
    const handleBulkDelete = async () => {
        if (selectedIds.size === 0) {
            toast({ description: 'Please select items to delete' });
            return;
        }
        
        // Confirm before deletion
        const confirmed = window.confirm(
            `Delete ${selectedIds.size} trips? This cannot be undone.`
        );
        
        if (!confirmed) return;
        
        try {
            await bulkDelete.mutateAsync(Array.from(selectedIds));
            toast({
                title: 'Deleted Successfully',
                description: `${selectedIds.size} trips deleted.`,
            });
            onSuccess();
        } catch (error) {
            toast({
                title: 'Deletion Failed',
                description: error.message,
                variant: 'destructive',
            });
        }
    };
    
    return (
        <Button 
            onClick={handleBulkDelete} 
            variant="destructive"
        >
            🗑️ Delete ({selectedIds.size})
        </Button>
    );
}
```

---

## 14. PROTECTED PAGE WRAPPER

### Wrapper component for role-restricted pages

```typescript
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/shared/types/domain';

interface ProtectedPageProps {
    children: React.ReactNode;
    requiredRole?: UserRole | UserRole[];
    fallback?: React.ReactNode;
}

export function ProtectedPage({ 
    children, 
    requiredRole, 
    fallback 
}: ProtectedPageProps) {
    const { role } = useAuth();
    
    if (!requiredRole) {
        // No role restriction
        return children;
    }
    
    const requiredRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    const hasAccess = requiredRoles.includes(role);
    
    if (!hasAccess) {
        return fallback || (
            <div className="p-8 text-center">
                <Lock className="w-16 h-16 mx-auto text-red-500 mb-4" />
                <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
                <p className="text-gray-600">
                    This page requires: {requiredRoles.join(', ')}
                </p>
            </div>
        );
    }
    
    return children;
}

// USAGE
<ProtectedPage requiredRole={['admin', 'manager']}>
    <SettingsPage />
</ProtectedPage>
```

---

## 15. DEBUGGING PERMISSIONS IN CONSOLE

### Code to run in browser DevTools for troubleshooting

```javascript
// Check current user & role
const authContext = __REACT_DEVTOOLS_GLOBAL_HOOK__.helpers.findFiberByProp(window, 'role');
console.log('Current role:', authContext?.memoizedState?.baseState?.role);

// Check permissions for a tab
const permissions = usePermissions('trips');
console.log('Trips permissions:', permissions);

// Validate a status transition
const { canTransition } = require('@/domain/workflow/statusMachine');
console.log(
    'Can transition draft→confirmed?',
    canTransition('draft', 'confirmed')
);

// Check session
const session = JSON.parse(localStorage.getItem('_fleetpro_session'));
console.log('Session:', session);
console.log('Session age (hours):', (Date.now() - session.loginAt) / (1000 * 60 * 60));

// Check if session is expired
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;
console.log('Session expired?', Date.now() - session.loginAt > SESSION_MAX_AGE_MS);
```

---

These patterns cover **95% of common RBAC scenarios**. Copy them as templates for your new features!

