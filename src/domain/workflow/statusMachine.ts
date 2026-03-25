/**
 * TRIP STATUS MACHINE
 * Defines allowed status transitions for trips
 * Single source of truth for workflow logic
 */

export type TripStatus = 'draft' | 'confirmed' | 'dispatched' | 'in_progress' | 'completed' | 'closed' | 'cancelled';

/**
 * Allowed transitions map
 * Key = current status, Value = array of allowed next statuses
 */
const ALLOWED_TRANSITIONS: Record<TripStatus, TripStatus[]> = {
    draft: ['confirmed', 'cancelled'],
    confirmed: ['dispatched', 'cancelled'],
    dispatched: ['in_progress', 'cancelled'],
    in_progress: ['completed', 'cancelled'],
    completed: ['closed'],
    closed: [],          // Terminal state — no changes allowed
    cancelled: [],          // Terminal state
};

/**
 * Status labels in Vietnamese
 */
export const STATUS_LABELS: Record<TripStatus, string> = {
    draft: 'Nháp',
    confirmed: 'Đã xác nhận',
    dispatched: 'Đã điều phối',
    in_progress: 'Đang chạy',
    completed: 'Hoàn thành',
    closed: 'Đã khóa sổ',
    cancelled: 'Đã hủy',
};

/**
 * Check if a transition is allowed
 */
export function canTransition(from: TripStatus, to: TripStatus): boolean {
    const allowed = ALLOWED_TRANSITIONS[from];
    if (!allowed) return false;
    return allowed.includes(to);
}

/**
 * Get allowed next statuses from current status
 */
export function getAllowedTransitions(current: TripStatus): TripStatus[] {
    return ALLOWED_TRANSITIONS[current] || [];
}

/**
 * Validate a transition, throw if not allowed
 */
export function validateTransition(from: TripStatus, to: TripStatus): void {
    if (!canTransition(from, to)) {
        const fromLabel = STATUS_LABELS[from] || from;
        const toLabel = STATUS_LABELS[to] || to;
        throw new Error(
            `Không thể chuyển trạng thái từ "${fromLabel}" sang "${toLabel}". ` +
            `Các trạng thái cho phép: ${getAllowedTransitions(from).map(s => STATUS_LABELS[s]).join(', ') || 'không có'}`
        );
    }
}

/**
 * Check if status is a terminal state (no further changes)
 */
export function isTerminal(status: TripStatus): boolean {
    return status === 'closed' || status === 'cancelled';
}

/**
 * Check if a trip in this status can be edited (fields modified)
 */
export function isEditable(status: TripStatus): boolean {
    return status === 'draft' || status === 'confirmed';
}

/**
 * Check if financial data is locked for this status
 */
export function isFinanciallyLocked(status: TripStatus): boolean {
    return status === 'closed';
}

// ==========================================
// EXPENSE STATUS MACHINE
// ==========================================
export type ExpenseStatus = 'draft' | 'confirmed' | 'cancelled';

const EXPENSE_TRANSITIONS: Record<ExpenseStatus, ExpenseStatus[]> = {
    draft: ['confirmed', 'cancelled'],
    confirmed: [],   // Cannot change after confirmation
    cancelled: [],
};

export function canTransitionExpense(from: ExpenseStatus, to: ExpenseStatus): boolean {
    return (EXPENSE_TRANSITIONS[from] || []).includes(to);
}

export function validateExpenseTransition(from: ExpenseStatus, to: ExpenseStatus): void {
    if (!canTransitionExpense(from, to)) {
        throw new Error(`Chi phí ở trạng thái "${from}" không thể chuyển sang "${to}".`);
    }
}

// ==========================================
// MAINTENANCE STATUS MACHINE
// ==========================================
export type MaintenanceStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

const MAINTENANCE_TRANSITIONS: Record<MaintenanceStatus, MaintenanceStatus[]> = {
    scheduled: ['in_progress', 'cancelled'],
    in_progress: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
};

export function canTransitionMaintenance(from: MaintenanceStatus, to: MaintenanceStatus): boolean {
    return (MAINTENANCE_TRANSITIONS[from] || []).includes(to);
}

export function validateMaintenanceTransition(from: MaintenanceStatus, to: MaintenanceStatus): void {
    if (!canTransitionMaintenance(from, to)) {
        throw new Error(`Bảo dưỡng ở trạng thái "${from}" không thể chuyển sang "${to}".`);
    }
}
