-- ================================================
-- FleetPro SQLite Schema (VERIFIED)
-- Converted from ULTIMATE_MIGRATION.sql (Supabase PostgreSQL)
-- Version: 1.0 - Production Ready
-- ================================================

-- Enable foreign keys
PRAGMA foreign_keys = ON;

-- Ensure schema_version exists early so app can detect migrations even if later SQL fails
CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO schema_version (version) VALUES (1);

-- ================================================
-- AUTHENTICATION TABLES
-- ================================================

-- 0. Users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK(role IN ('admin', 'manager', 'dispatcher', 'accountant', 'driver', 'viewer')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'locked')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

-- Seed default admin user (password: Admin@123)
-- To change password, use: scripts/create-admin-user.js
INSERT OR IGNORE INTO users (id, email, password_hash, full_name, role, status)
VALUES 
  (
    'admin-default-user-01',
    'admin@savaco.com',
    '$2a$10$5G1K.JzyZSxpPX7cL4QtYuQu3u1SgK/dJVakBOKlQH2245NYF..J.',
    'Administrator',
    'admin',
    'active'
  );

-- ================================================
-- MASTER DATA TABLES
-- ================================================

-- 1. Vehicles
CREATE TABLE IF NOT EXISTS vehicles (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  vehicle_code TEXT NOT NULL UNIQUE,
  license_plate TEXT NOT NULL,
  vehicle_type TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  year_manufactured INTEGER,
  capacity_tons REAL,
  capacity_cbm REAL,
  fuel_type TEXT DEFAULT 'diesel',
  fuel_consumption_per_100km REAL,
  current_odometer INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'maintenance', 'inactive')),
  status_label TEXT,
  purchase_date TEXT,
  purchase_price REAL,
  
  -- Expanded fields
  engine_number TEXT,
  chassis_number TEXT,
  usage_limit_years TEXT,
  insurance_purchase_date TEXT,
  insurance_expiry_date TEXT,
  insurance_cost REAL,
  registration_cycle TEXT,
  registration_date TEXT,
  registration_expiry_date TEXT,
  registration_cost REAL,
  current_location TEXT,

  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_vehicles_deleted ON vehicles(is_deleted);

-- 2. Drivers
CREATE TABLE IF NOT EXISTS drivers (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  driver_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  tax_code TEXT,
  phone TEXT,
  id_card TEXT,
  license_number TEXT,
  license_class TEXT,
  license_expiry TEXT,
  address TEXT,
  date_of_birth TEXT,
  hire_date TEXT,
  base_salary REAL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'on_leave', 'inactive')),
  status_label TEXT,
  assigned_vehicle_id TEXT,
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (assigned_vehicle_id) REFERENCES vehicles(id)
);

CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_drivers_deleted ON drivers(is_deleted);

-- 3. Routes
CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  route_code TEXT NOT NULL UNIQUE,
  route_name TEXT NOT NULL,
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  distance_km REAL,
  estimated_duration_hours REAL,
  toll_cost REAL DEFAULT 0,
  standard_freight_rate REAL,
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_routes_deleted ON routes(is_deleted);

-- 4. Customers
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  customer_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_type TEXT DEFAULT 'business',
  short_name TEXT,
  tax_code TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  contact_person TEXT,
  contact_phone TEXT,
  payment_terms INTEGER DEFAULT 30,
  credit_limit REAL,
  status_label TEXT,
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customers_deleted ON customers(is_deleted);

-- 5. Expense Categories
CREATE TABLE IF NOT EXISTS expense_categories (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  category_code TEXT NOT NULL UNIQUE,
  category_name TEXT NOT NULL,
  category_type TEXT NOT NULL,
  is_trip_related INTEGER DEFAULT 1,
  is_vehicle_related INTEGER DEFAULT 1,
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Seed default categories
INSERT OR IGNORE INTO expense_categories (id, category_code, category_name, category_type) VALUES
  ('cat_fuel', 'FUEL', 'Nhiên liệu', 'fuel'),
  ('cat_toll', 'TOLL', 'Phí cầu đường', 'toll'),
  ('cat_loading', 'LOADING', 'Phí bốc xếp', 'labor'),
  ('cat_salary', 'DRIVER_SALARY', 'Lương tài xế', 'labor'),
  ('cat_maintenance', 'MAINTENANCE', 'Bảo trì sửa chữa', 'maintenance'),
  ('cat_insurance', 'INSURANCE', 'Bảo hiểm xe', 'other'),
  ('cat_other', 'OTHER', 'Chi phí khác', 'other');

-- ================================================
-- TRANSACTIONAL TABLES
-- ================================================

-- 6. Trips
CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  trip_code TEXT NOT NULL UNIQUE,
  vehicle_id TEXT NOT NULL,
  driver_id TEXT NOT NULL,
  route_id TEXT,
  customer_id TEXT,
  departure_date TEXT NOT NULL,
  planned_arrival_date TEXT,
  actual_departure_time TEXT,
  actual_arrival_time TEXT,
  start_odometer INTEGER,
  end_odometer INTEGER,
  actual_distance_km REAL,
  cargo_description TEXT,
  cargo_weight_tons REAL,
  cargo_cbm REAL,
  freight_revenue REAL DEFAULT 0,
  additional_charges REAL DEFAULT 0,
  total_revenue REAL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'confirmed', 'dispatched', 'in_progress', 'completed', 'closed', 'cancelled')),
  
  -- Audit fields
  confirmed_at TEXT,
  confirmed_by TEXT,
  closed_at TEXT,
  closed_by TEXT,
  cancelled_at TEXT,
  dispatched_at TEXT,
  dispatched_by TEXT,
  
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
  FOREIGN KEY (driver_id) REFERENCES drivers(id),
  FOREIGN KEY (route_id) REFERENCES routes(id),
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_date ON trips(departure_date) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_vehicle ON trips(vehicle_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_driver ON trips(driver_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_deleted ON trips(is_deleted);

-- 7. Expenses
CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  expense_code TEXT NOT NULL UNIQUE,
  expense_date TEXT NOT NULL,
  category_id TEXT NOT NULL,
  trip_id TEXT,
  vehicle_id TEXT,
  driver_id TEXT,
  description TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount >= 0),
  quantity REAL DEFAULT 1,
  unit_price REAL,
  document_number TEXT,
  document_date TEXT,
  vendor_name TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'confirmed', 'cancelled')),
  confirmed_at TEXT,
  confirmed_by TEXT,
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (trip_id) REFERENCES trips(id),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
  FOREIGN KEY (driver_id) REFERENCES drivers(id),
  FOREIGN KEY (category_id) REFERENCES expense_categories(id)
);

CREATE INDEX IF NOT EXISTS idx_expenses_trip ON expenses(trip_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_expenses_deleted ON expenses(is_deleted);

-- 8. Expense Allocations
CREATE TABLE IF NOT EXISTS expense_allocations (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  expense_id TEXT NOT NULL,
  trip_id TEXT NOT NULL,
  allocated_amount REAL NOT NULL CHECK(allocated_amount > 0),
  allocation_percentage REAL CHECK(allocation_percentage >= 0 AND allocation_percentage <= 100),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_by TEXT,
  
  FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  UNIQUE(expense_id, trip_id)
);

CREATE INDEX IF NOT EXISTS idx_expense_allocations_expense ON expense_allocations(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_allocations_trip ON expense_allocations(trip_id);

-- 9. Maintenance Orders
CREATE TABLE IF NOT EXISTS maintenance_orders (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  order_code TEXT NOT NULL UNIQUE,
  vehicle_id TEXT NOT NULL,
  maintenance_type TEXT NOT NULL,
  description TEXT,
  scheduled_date TEXT,
  started_at TEXT,
  completed_at TEXT,
  odometer_at_service INTEGER,
  next_service_km INTEGER,
  next_service_date TEXT,
  labor_cost REAL DEFAULT 0,
  parts_cost REAL DEFAULT 0,
  total_cost REAL DEFAULT 0,
  vendor_name TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
);

CREATE INDEX IF NOT EXISTS idx_maintenance_vehicle ON maintenance_orders(vehicle_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_maintenance_status ON maintenance_orders(status) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_maintenance_deleted ON maintenance_orders(is_deleted);

-- ================================================
-- CONFIGURATION TABLES
-- ================================================

-- 10. Company Settings
CREATE TABLE IF NOT EXISTS company_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  company_name TEXT,
  tax_code TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  metadata TEXT, -- JSON as TEXT in SQLite
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Insert default settings
INSERT OR IGNORE INTO company_settings (id, company_name) VALUES ('default', 'FleetPro');

-- 11. Accounting Periods
CREATE TABLE IF NOT EXISTS accounting_periods (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  period_code TEXT NOT NULL UNIQUE,
  period_name TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  is_closed INTEGER NOT NULL DEFAULT 0,
  closed_at TEXT,
  closed_by TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_by TEXT,
  CHECK(end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_accounting_periods_dates ON accounting_periods(start_date, end_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_accounting_periods_unique_dates ON accounting_periods(start_date, end_date);

-- ================================================
-- AUDIT TABLES (Simplified for Desktop)
-- ================================================

-- 12. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id TEXT, -- NULL for single-user mode
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  action TEXT NOT NULL,
  old_data TEXT, -- JSON as TEXT
  new_data TEXT, -- JSON as TEXT
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_table ON audit_logs(table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record ON audit_logs(record_id);

-- 13. Trip Audit Log
CREATE TABLE IF NOT EXISTS trip_audit_log (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  trip_id TEXT NOT NULL,
  trip_code TEXT,
  action TEXT NOT NULL,
  old_values TEXT, -- JSON as TEXT
  new_values TEXT, -- JSON as TEXT
  blocked INTEGER DEFAULT 0,
  block_reason TEXT,
  user_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_trip_audit_trip ON trip_audit_log(trip_id);

-- ================================================
-- VIEWS FOR FINANCIAL CALCULATIONS
-- ================================================

-- Trip Financials View (replaces materialized view)
CREATE VIEW IF NOT EXISTS trip_financials AS
SELECT 
  t.id,
  t.trip_code,
  t.vehicle_id,
  t.driver_id,
  t.route_id,
  t.customer_id,
  t.departure_date,
  t.planned_arrival_date,
  t.status,
  t.cargo_description,
  t.cargo_weight_tons,
  t.cargo_cbm,
  t.freight_revenue,
  t.additional_charges,
  t.total_revenue,
  t.actual_distance_km,
  t.start_odometer,
  t.end_odometer,
  t.actual_departure_time,
  t.actual_arrival_time,
  t.closed_at,
  t.cancelled_at,
  
  -- Route info
  r.route_name,
  r.origin,
  r.destination,
  r.distance_km AS route_distance_km,
  
  -- Vehicle info
  v.license_plate,
  v.vehicle_type,
  
  -- Driver info
  d.full_name AS driver_name,
  
  -- Customer info
  c.customer_name,
  
  -- Direct expenses (trip_id set)
  COALESCE((
    SELECT SUM(e.amount)
    FROM expenses e
    WHERE e.trip_id = t.id 
      AND e.status = 'confirmed'
      AND e.is_deleted = 0
  ), 0) AS direct_expenses,
  
  -- Allocated expenses (via expense_allocations)
  COALESCE((
    SELECT SUM(ea.allocated_amount)
    FROM expense_allocations ea
    JOIN expenses e ON e.id = ea.expense_id
    WHERE ea.trip_id = t.id 
      AND e.status = 'confirmed'
      AND e.is_deleted = 0
  ), 0) AS allocated_expenses,
  
  -- Total expense
  (
    COALESCE((
      SELECT SUM(e.amount)
      FROM expenses e
      WHERE e.trip_id = t.id 
        AND e.status = 'confirmed'
        AND e.is_deleted = 0
    ), 0) +
    COALESCE((
      SELECT SUM(ea.allocated_amount)
      FROM expense_allocations ea
      JOIN expenses e ON e.id = ea.expense_id
      WHERE ea.trip_id = t.id 
        AND e.status = 'confirmed'
        AND e.is_deleted = 0
    ), 0)
  ) AS total_expense,
  
  -- Profit
  (
    t.total_revenue -
    (
      COALESCE((
        SELECT SUM(e.amount)
        FROM expenses e
        WHERE e.trip_id = t.id 
          AND e.status = 'confirmed'
          AND e.is_deleted = 0
      ), 0) +
      COALESCE((
        SELECT SUM(ea.allocated_amount)
        FROM expense_allocations ea
        JOIN expenses e ON e.id = ea.expense_id
        WHERE ea.trip_id = t.id 
          AND e.status = 'confirmed'
          AND e.is_deleted = 0
      ), 0)
    )
  ) AS profit,
  
  -- Profit margin %
  CASE 
    WHEN t.total_revenue > 0 
    THEN (
      (
        t.total_revenue -
        (
          COALESCE((
            SELECT SUM(e.amount)
            FROM expenses e
            WHERE e.trip_id = t.id 
              AND e.status = 'confirmed'
              AND e.is_deleted = 0
          ), 0) +
          COALESCE((
            SELECT SUM(ea.allocated_amount)
            FROM expense_allocations ea
            JOIN expenses e ON e.id = ea.expense_id
            WHERE ea.trip_id = t.id 
              AND e.status = 'confirmed'
              AND e.is_deleted = 0
          ), 0)
        )
      ) / t.total_revenue * 100
    )
    ELSE 0 
  END AS profit_margin_pct,
  
  -- Counts
  (
    SELECT COUNT(DISTINCT e.id)
    FROM expenses e
    WHERE e.trip_id = t.id 
      AND e.status = 'confirmed'
      AND e.is_deleted = 0
  ) AS expense_count,
  
  (
    SELECT COUNT(DISTINCT ea.id)
    FROM expense_allocations ea
    JOIN expenses e ON e.id = ea.expense_id
    WHERE ea.trip_id = t.id 
      AND e.status = 'confirmed'
      AND e.is_deleted = 0
  ) AS allocation_count,
  
  t.is_deleted,
  t.created_at,
  t.updated_at
FROM trips t
LEFT JOIN routes r ON t.route_id = r.id
LEFT JOIN vehicles v ON t.vehicle_id = v.id
LEFT JOIN drivers d ON t.driver_id = d.id
LEFT JOIN customers c ON t.customer_id = c.id
WHERE t.is_deleted = 0;

-- Vehicle Performance View
CREATE VIEW IF NOT EXISTS vehicle_performance AS
SELECT 
  v.id AS vehicle_id,
  v.license_plate,
  v.vehicle_type,
  COUNT(t.id) AS trip_count,
  COALESCE(SUM(tf.total_revenue), 0) AS total_revenue,
  COALESCE(SUM(tf.total_expense), 0) AS total_expense,
  COALESCE(SUM(tf.profit), 0) AS total_profit,
  CASE 
    WHEN SUM(tf.total_revenue) > 0 
    THEN (SUM(tf.profit) / SUM(tf.total_revenue) * 100)
    ELSE 0 
  END AS profit_margin
FROM vehicles v
LEFT JOIN trips t ON t.vehicle_id = v.id AND t.is_deleted = 0 AND t.status IN ('completed', 'closed')
LEFT JOIN trip_financials tf ON tf.id = t.id
WHERE v.is_deleted = 0
GROUP BY v.id, v.license_plate, v.vehicle_type;

-- Driver Performance View
CREATE VIEW IF NOT EXISTS driver_performance AS
SELECT 
  d.id AS driver_id,
  d.driver_code,
  d.full_name,
  COUNT(t.id) AS trip_count,
  COALESCE(SUM(tf.total_revenue), 0) AS total_revenue,
  COALESCE(SUM(tf.total_expense), 0) AS total_expense,
  COALESCE(SUM(tf.profit), 0) AS total_profit,
  CASE 
    WHEN SUM(tf.total_revenue) > 0 
    THEN (SUM(tf.profit) / SUM(tf.total_revenue) * 100)
    ELSE 0 
  END AS profit_margin
FROM drivers d
LEFT JOIN trips t ON t.driver_id = d.id AND t.is_deleted = 0 AND t.status IN ('completed', 'closed')
LEFT JOIN trip_financials tf ON tf.id = t.id
WHERE d.is_deleted = 0
GROUP BY d.id, d.driver_code, d.full_name;

-- ================================================
-- TRIGGERS FOR AUTO-UPDATE
-- ================================================

-- Update updated_at on users
CREATE TRIGGER IF NOT EXISTS users_updated_at
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
  UPDATE users SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Update updated_at on vehicles
CREATE TRIGGER IF NOT EXISTS vehicles_updated_at
AFTER UPDATE ON vehicles
FOR EACH ROW
BEGIN
  UPDATE vehicles SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Update updated_at on drivers
CREATE TRIGGER IF NOT EXISTS drivers_updated_at
AFTER UPDATE ON drivers
FOR EACH ROW
BEGIN
  UPDATE drivers SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Update updated_at on routes
CREATE TRIGGER IF NOT EXISTS routes_updated_at
AFTER UPDATE ON routes
FOR EACH ROW
BEGIN
  UPDATE routes SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Update updated_at on customers
CREATE TRIGGER IF NOT EXISTS customers_updated_at
AFTER UPDATE ON customers
FOR EACH ROW
BEGIN
  UPDATE customers SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Update updated_at on trips
CREATE TRIGGER IF NOT EXISTS trips_updated_at
AFTER UPDATE ON trips
FOR EACH ROW
BEGIN
  UPDATE trips SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Update updated_at on expenses
CREATE TRIGGER IF NOT EXISTS expenses_updated_at
AFTER UPDATE ON expenses
FOR EACH ROW
BEGIN
  UPDATE expenses SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Update updated_at on maintenance_orders
CREATE TRIGGER IF NOT EXISTS maintenance_orders_updated_at
AFTER UPDATE ON maintenance_orders
FOR EACH ROW
BEGIN
  UPDATE maintenance_orders SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- ================================================
-- SAFETY LOCKS (CRITICAL - PREVENTS DATA TAMPERING)
-- ================================================

-- Prevent updates to CLOSED trips
CREATE TRIGGER IF NOT EXISTS prevent_closed_trip_update
BEFORE UPDATE ON trips
FOR EACH ROW
WHEN OLD.status = 'closed' AND NEW.status = 'closed'
BEGIN
  SELECT RAISE(ABORT, 'Cannot modify a CLOSED trip. Please Re-open the trip first.');
END;

-- Prevent updates to CONFIRMED expenses
CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_update
BEFORE UPDATE ON expenses
FOR EACH ROW
WHEN OLD.status = 'confirmed' AND NEW.status = 'confirmed'
BEGIN
  SELECT RAISE(ABORT, 'Cannot modify a CONFIRMED expense. Please revert to Draft first.');
END;

-- ================================================
-- SCHEMA VERSION
-- ================================================
CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO schema_version (version) VALUES (1);
