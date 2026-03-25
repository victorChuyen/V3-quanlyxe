-- ================================================
-- MIGRATION: Financial Controls + Indexes + VN Code Constraints
-- SAVACO LOGISTICS
-- Date: 2026-02-11
-- ================================================
-- Run inside a transaction for safety
BEGIN TRANSACTION;
-- ================================================
-- PHASE 2: FINANCIAL SAFETY TRIGGERS
-- ================================================
-- 2.1 Prevent modifications to CLOSED trips
-- Only allow status change FROM closed (admin re-open flow)
CREATE TRIGGER IF NOT EXISTS prevent_closed_trip_update BEFORE
UPDATE ON trips FOR EACH ROW
    WHEN OLD.status = 'closed'
    AND NEW.status = 'closed' BEGIN
SELECT RAISE(
        ABORT,
        'BLOCKED: Không thể sửa chuyến đã Khóa Sổ. Vui lòng mở lại trước.'
    );
END;
-- 2.2 Prevent modifications to CONFIRMED expenses
CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_update BEFORE
UPDATE ON expenses FOR EACH ROW
    WHEN OLD.status = 'confirmed'
    AND NEW.status = 'confirmed' BEGIN
SELECT RAISE(
        ABORT,
        'BLOCKED: Không thể sửa chi phí đã Xác Nhận. Vui lòng chuyển về Nháp trước.'
    );
END;
-- 2.3 Prevent deletion of confirmed expenses
CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_delete BEFORE
UPDATE ON expenses FOR EACH ROW
    WHEN OLD.status = 'confirmed'
    AND NEW.is_deleted = 1
    AND OLD.is_deleted = 0 BEGIN
SELECT RAISE(
        ABORT,
        'BLOCKED: Không thể xóa chi phí đã Xác Nhận.'
    );
END;
-- 2.4 Prevent deletion of closed trips
CREATE TRIGGER IF NOT EXISTS prevent_closed_trip_delete BEFORE
UPDATE ON trips FOR EACH ROW
    WHEN OLD.status = 'closed'
    AND NEW.is_deleted = 1
    AND OLD.is_deleted = 0 BEGIN
SELECT RAISE(
        ABORT,
        'BLOCKED: Không thể xóa chuyến đã Khóa Sổ.'
    );
END;
-- 2.5 Trip status transition audit logging
CREATE TRIGGER IF NOT EXISTS trip_status_change_audit
AFTER
UPDATE ON trips FOR EACH ROW
    WHEN OLD.status != NEW.status BEGIN
INSERT INTO trip_audit_log (
        trip_id,
        trip_code,
        action,
        old_values,
        new_values,
        created_at
    )
VALUES (
        NEW.id,
        NEW.trip_code,
        'STATUS_CHANGE',
        json_object(
            'status',
            OLD.status,
            'total_revenue',
            OLD.total_revenue
        ),
        json_object(
            'status',
            NEW.status,
            'total_revenue',
            NEW.total_revenue
        ),
        datetime('now')
    );
END;
-- 2.6 Expense financial mutation audit logging
CREATE TRIGGER IF NOT EXISTS expense_mutation_audit
AFTER
UPDATE ON expenses FOR EACH ROW
    WHEN OLD.amount != NEW.amount
    OR OLD.status != NEW.status BEGIN
INSERT INTO audit_logs (
        table_name,
        record_id,
        action,
        old_data,
        new_data,
        created_at
    )
VALUES (
        'expenses',
        NEW.id,
        CASE
            WHEN OLD.status != NEW.status THEN 'STATUS_CHANGE'
            ELSE 'AMOUNT_CHANGE'
        END,
        json_object('amount', OLD.amount, 'status', OLD.status),
        json_object('amount', NEW.amount, 'status', NEW.status),
        datetime('now')
    );
END;
-- 2.7 Expense create audit logging
CREATE TRIGGER IF NOT EXISTS expense_create_audit
AFTER
INSERT ON expenses BEGIN
INSERT INTO audit_logs (
        table_name,
        record_id,
        action,
        new_data,
        created_at
    )
VALUES (
        'expenses',
        NEW.id,
        'CREATE',
        json_object(
            'expense_code',
            NEW.expense_code,
            'amount',
            NEW.amount,
            'category_id',
            NEW.category_id
        ),
        datetime('now')
    );
END;
-- 2.8 Trip create audit
CREATE TRIGGER IF NOT EXISTS trip_create_audit
AFTER
INSERT ON trips BEGIN
INSERT INTO trip_audit_log (
        trip_id,
        trip_code,
        action,
        new_values,
        created_at
    )
VALUES (
        NEW.id,
        NEW.trip_code,
        'CREATE',
        json_object(
            'status',
            NEW.status,
            'total_revenue',
            NEW.total_revenue,
            'vehicle_id',
            NEW.vehicle_id
        ),
        datetime('now')
    );
END;
-- 2.9 Allocation total check trigger
-- Ensures sum of allocations for an expense does not exceed the expense amount
CREATE TRIGGER IF NOT EXISTS check_allocation_total BEFORE
INSERT ON expense_allocations FOR EACH ROW BEGIN
SELECT CASE
        WHEN (
            SELECT COALESCE(SUM(allocated_amount), 0) + NEW.allocated_amount
            FROM expense_allocations
            WHERE expense_id = NEW.expense_id
        ) > (
            SELECT amount
            FROM expenses
            WHERE id = NEW.expense_id
        ) THEN RAISE(
            ABORT,
            'BLOCKED: Tổng phân bổ vượt quá tổng số tiền chi phí.'
        )
    END;
END;
-- ================================================
-- PHASE 3: MISSING INDEXES
-- ================================================
-- 3.1 Standalone vehicle_id index on expenses (currently composite only)
CREATE INDEX IF NOT EXISTS idx_expenses_vehicle ON expenses(vehicle_id)
WHERE is_deleted = 0;
-- 3.2 Driver index on expenses
CREATE INDEX IF NOT EXISTS idx_expenses_driver ON expenses(driver_id)
WHERE is_deleted = 0;
-- 3.3 Expense status index
CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status)
WHERE is_deleted = 0;
-- 3.4 Composite index for expense reports by date range
CREATE INDEX IF NOT EXISTS idx_expenses_composite_report ON expenses(category_id, expense_date, status)
WHERE is_deleted = 0;
-- 3.5 Maintenance composite
CREATE INDEX IF NOT EXISTS idx_maintenance_scheduled ON maintenance_orders(scheduled_date, status)
WHERE is_deleted = 0;
-- ================================================
-- SCHEMA VERSION UPDATE
-- ================================================
INSERT
    OR REPLACE INTO schema_version (version, applied_at)
VALUES (2, datetime('now'));
COMMIT;