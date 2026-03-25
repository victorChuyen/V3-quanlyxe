PRAGMA foreign_keys = ON;

CREATE INDEX IF NOT EXISTS idx_trips_departure_date ON trips(departure_date);
CREATE INDEX IF NOT EXISTS idx_trips_vehicle_id ON trips(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_trips_driver_id ON trips(driver_id);
CREATE INDEX IF NOT EXISTS idx_trips_route_id ON trips(route_id);
CREATE INDEX IF NOT EXISTS idx_trips_customer_id ON trips(customer_id);

CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_vehicle_id ON expenses(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_expenses_trip_id ON expenses(trip_id);
CREATE INDEX IF NOT EXISTS idx_expenses_category_id ON expenses(category_id);

CREATE INDEX IF NOT EXISTS idx_maintenance_vehicle_id ON maintenance_orders(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_vehicle_code ON vehicles(vehicle_code);
CREATE INDEX IF NOT EXISTS idx_customers_customer_code ON customers(customer_code);
-- ================================================
-- FleetPro SQLite Indexes
-- Included in schema.sql, listed here for reference
-- ================================================

-- Users
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Vehicles
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_vehicles_deleted ON vehicles(is_deleted);

-- Drivers
CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_drivers_deleted ON drivers(is_deleted);

-- Routes
CREATE INDEX IF NOT EXISTS idx_routes_deleted ON routes(is_deleted);

-- Customers
CREATE INDEX IF NOT EXISTS idx_customers_deleted ON customers(is_deleted);

-- Trips
CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_date ON trips(departure_date) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_vehicle ON trips(vehicle_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_driver ON trips(driver_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_deleted ON trips(is_deleted);

-- Expenses
CREATE INDEX IF NOT EXISTS idx_expenses_trip ON expenses(trip_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_expenses_deleted ON expenses(is_deleted);

-- Expense Allocations
CREATE INDEX IF NOT EXISTS idx_expense_allocations_expense ON expense_allocations(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_allocations_trip ON expense_allocations(trip_id);

-- Maintenance Orders
CREATE INDEX IF NOT EXISTS idx_maintenance_vehicle ON maintenance_orders(vehicle_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_maintenance_status ON maintenance_orders(status) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_maintenance_deleted ON maintenance_orders(is_deleted);

-- Accounting Periods
CREATE INDEX IF NOT EXISTS idx_accounting_periods_dates ON accounting_periods(start_date, end_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_accounting_periods_unique_dates ON accounting_periods(start_date, end_date);

-- Audit Logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_table ON audit_logs(table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record ON audit_logs(record_id);
CREATE INDEX IF NOT EXISTS idx_trip_audit_trip ON trip_audit_log(trip_id);
