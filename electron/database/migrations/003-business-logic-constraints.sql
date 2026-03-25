-- Migration: Add Business Logic Constraints
-- Date: 2026-02-10
-- Purpose: Prevent invalid data entry at database level
-- ========================================
-- 1. ROUTES: Prevent duplicate origin+destination
-- ========================================
CREATE UNIQUE INDEX IF NOT EXISTS idx_routes_unique_path ON routes(origin, destination)
WHERE is_deleted = 0;
-- ========================================
-- 2. VEHICLES: Active vehicles must have valid insurance/registration
-- ========================================
-- Note: SQLite doesn't support ALTER TABLE ADD CONSTRAINT for CHECK
-- We need to recreate the table or use triggers
-- Create trigger to validate insurance expiry for active vehicles
DROP TRIGGER IF EXISTS trg_vehicles_check_insurance_expiry;
CREATE TRIGGER trg_vehicles_check_insurance_expiry BEFORE
INSERT ON vehicles
    WHEN NEW.status = 'active'
    AND NEW.insurance_expiry_date IS NOT NULL
    AND NEW.insurance_expiry_date <= date('now') BEGIN
SELECT RAISE(
        ABORT,
        'Active vehicles must have future insurance expiry date'
    );
END;
DROP TRIGGER IF EXISTS trg_vehicles_update_check_insurance_expiry;
CREATE TRIGGER trg_vehicles_update_check_insurance_expiry BEFORE
UPDATE ON vehicles
    WHEN NEW.status = 'active'
    AND NEW.insurance_expiry_date IS NOT NULL
    AND NEW.insurance_expiry_date <= date('now') BEGIN
SELECT RAISE(
        ABORT,
        'Active vehicles must have future insurance expiry date'
    );
END;
-- Create trigger to validate registration expiry for active vehicles
DROP TRIGGER IF EXISTS trg_vehicles_check_registration_expiry;
CREATE TRIGGER trg_vehicles_check_registration_expiry BEFORE
INSERT ON vehicles
    WHEN NEW.status = 'active'
    AND NEW.registration_expiry_date IS NOT NULL
    AND NEW.registration_expiry_date <= date('now') BEGIN
SELECT RAISE(
        ABORT,
        'Active vehicles must have future registration expiry date'
    );
END;
DROP TRIGGER IF EXISTS trg_vehicles_update_check_registration_expiry;
CREATE TRIGGER trg_vehicles_update_check_registration_expiry BEFORE
UPDATE ON vehicles
    WHEN NEW.status = 'active'
    AND NEW.registration_expiry_date IS NOT NULL
    AND NEW.registration_expiry_date <= date('now') BEGIN
SELECT RAISE(
        ABORT,
        'Active vehicles must have future registration expiry date'
    );
END;
-- ========================================
-- 3. EXPENSES: Expense date cannot be in future
-- ========================================
DROP TRIGGER IF EXISTS trg_expenses_check_date_not_future;
CREATE TRIGGER trg_expenses_check_date_not_future BEFORE
INSERT ON expenses
    WHEN NEW.expense_date > date('now') BEGIN
SELECT RAISE(ABORT, 'Expense date cannot be in the future');
END;
DROP TRIGGER IF EXISTS trg_expenses_update_check_date_not_future;
CREATE TRIGGER trg_expenses_update_check_date_not_future BEFORE
UPDATE ON expenses
    WHEN NEW.expense_date > date('now') BEGIN
SELECT RAISE(ABORT, 'Expense date cannot be in the future');
END;
-- ========================================
-- 4. TRIPS: Revenue per km must be reasonable (2k-100k VND/km)
-- ========================================
DROP TRIGGER IF EXISTS trg_trips_check_revenue_per_km;
CREATE TRIGGER trg_trips_check_revenue_per_km BEFORE
INSERT ON trips
    WHEN NEW.actual_distance_km > 0
    AND (
        NEW.total_revenue / NEW.actual_distance_km < 2000
        OR NEW.total_revenue / NEW.actual_distance_km > 100000
    ) BEGIN
SELECT RAISE(
        ABORT,
        'Revenue per km must be between 2,000 and 100,000 VND/km'
    );
END;
DROP TRIGGER IF EXISTS trg_trips_update_check_revenue_per_km;
CREATE TRIGGER trg_trips_update_check_revenue_per_km BEFORE
UPDATE ON trips
    WHEN NEW.actual_distance_km > 0
    AND (
        NEW.total_revenue / NEW.actual_distance_km < 2000
        OR NEW.total_revenue / NEW.actual_distance_km > 100000
    ) BEGIN
SELECT RAISE(
        ABORT,
        'Revenue per km must be between 2,000 and 100,000 VND/km'
    );
END;
-- ========================================
-- 5. TRIPS: Cargo weight cannot exceed vehicle capacity
-- ========================================
DROP TRIGGER IF EXISTS trg_trips_check_cargo_capacity;
CREATE TRIGGER trg_trips_check_cargo_capacity BEFORE
INSERT ON trips
    WHEN NEW.cargo_weight_tons > (
        SELECT capacity_tons
        FROM vehicles
        WHERE id = NEW.vehicle_id
    ) BEGIN
SELECT RAISE(ABORT, 'Cargo weight exceeds vehicle capacity');
END;
DROP TRIGGER IF EXISTS trg_trips_update_check_cargo_capacity;
CREATE TRIGGER trg_trips_update_check_cargo_capacity BEFORE
UPDATE ON trips
    WHEN NEW.cargo_weight_tons > (
        SELECT capacity_tons
        FROM vehicles
        WHERE id = NEW.vehicle_id
    ) BEGIN
SELECT RAISE(ABORT, 'Cargo weight exceeds vehicle capacity');
END;
-- ========================================
-- 6. EXPENSES: Cannot add expenses to cancelled trips
-- ========================================
DROP TRIGGER IF EXISTS trg_expenses_check_trip_not_cancelled;
CREATE TRIGGER trg_expenses_check_trip_not_cancelled BEFORE
INSERT ON expenses
    WHEN NEW.trip_id IS NOT NULL
    AND (
        SELECT status
        FROM trips
        WHERE id = NEW.trip_id
    ) = 'cancelled' BEGIN
SELECT RAISE(ABORT, 'Cannot add expenses to cancelled trips');
END;
DROP TRIGGER IF EXISTS trg_expenses_update_check_trip_not_cancelled;
CREATE TRIGGER trg_expenses_update_check_trip_not_cancelled BEFORE
UPDATE ON expenses
    WHEN NEW.trip_id IS NOT NULL
    AND (
        SELECT status
        FROM trips
        WHERE id = NEW.trip_id
    ) = 'cancelled' BEGIN
SELECT RAISE(ABORT, 'Cannot add expenses to cancelled trips');
END;