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
INSERT
  OR IGNORE INTO schema_version (version)
VALUES (1);
-- ================================================
-- AUTHENTICATION TABLES
-- ================================================
-- 0. Users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK(
    role IN (
      'admin',
      'manager',
      'dispatcher',
      'accountant',
      'driver',
      'viewer'
    )
  ),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'locked')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
-- Seed default admin user (password: Admin@123)
-- To change password, use: scripts/create-admin-user.js
INSERT
  OR IGNORE INTO users (
    id,
    email,
    password_hash,
    full_name,
    role,
    status
  )
VALUES (
    'admin-default-user-01',
    'admin@savaco.com',
    '$2a$10$5G1K.JzyZSxpPX7cL4QtYuQu3u1SgK/dJVakBOKlQH2245NYF..J.',
    'Administrator',
    'admin',
    'active'
  ),
  -- Manager (password: User@123 -> same bcrypt hash for simplicity)
  (
    'manager-user-01',
    'quanly@savaco.com',
    '$2a$10$5G1K.JzyZSxpPX7cL4QtYuQu3u1SgK/dJVakBOKlQH2245NYF..J.',
    'Nguyễn Văn Quản Lý',
    'manager',
    'active'
  ),
  -- Dispatcher  
  (
    'dispatcher-user-01',
    'dieuphoi@savaco.com',
    '$2a$10$5G1K.JzyZSxpPX7cL4QtYuQu3u1SgK/dJVakBOKlQH2245NYF..J.',
    'Trần Thị Điều Phối',
    'dispatcher',
    'active'
  ),
  -- Accountant
  (
    'accountant-user-01',
    'ketoan@savaco.com',
    '$2a$10$5G1K.JzyZSxpPX7cL4QtYuQu3u1SgK/dJVakBOKlQH2245NYF..J.',
    'Lê Văn Kế Toán',
    'accountant',
    'active'
  ),
  -- Driver
  (
    'driver-user-01',
    'taixe@savaco.com',
    '$2a$10$5G1K.JzyZSxpPX7cL4QtYuQu3u1SgK/dJVakBOKlQH2245NYF..J.',
    'Phạm Minh Tài Xế',
    'driver',
    'active'
  ),
  -- Viewer
  (
    'viewer-user-01',
    'xem@savaco.com',
    '$2a$10$5G1K.JzyZSxpPX7cL4QtYuQu3u1SgK/dJVakBOKlQH2245NYF..J.',
    'Hoàng Thị Xem Báo Cáo',
    'viewer',
    'active'
  );
-- ================================================
-- MASTER DATA TABLES
-- ================================================
-- 1. Vehicles
CREATE TABLE IF NOT EXISTS vehicles (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  vehicle_code TEXT NOT NULL UNIQUE,
  license_plate TEXT NOT NULL UNIQUE,
  vehicle_type TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  year_manufactured INTEGER CHECK(
    year_manufactured >= 1900
    AND year_manufactured <= 2100
  ),
  capacity_tons REAL CHECK(capacity_tons >= 0),
  capacity_cbm REAL CHECK(capacity_cbm >= 0),
  fuel_type TEXT DEFAULT 'diesel',
  fuel_consumption_per_100km REAL CHECK(fuel_consumption_per_100km >= 0),
  current_odometer INTEGER DEFAULT 0 CHECK(current_odometer >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'maintenance', 'inactive')),
  status_label TEXT,
  purchase_date TEXT,
  purchase_price REAL CHECK(purchase_price >= 0),
  -- Expanded fields
  engine_number TEXT,
  chassis_number TEXT,
  usage_limit_years TEXT,
  insurance_purchase_date TEXT,
  insurance_expiry_date TEXT,
  -- Kept for backward compatibility or general expiry
  insurance_civil_expiry TEXT,
  insurance_body_expiry TEXT,
  insurance_cost REAL CHECK(insurance_cost >= 0),
  registration_cycle TEXT,
  registration_date TEXT,
  registration_expiry_date TEXT,
  registration_cost REAL CHECK(registration_cost >= 0),
  current_location TEXT,
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_vehicles_deleted ON vehicles(is_deleted);
-- Search indexes
CREATE INDEX IF NOT EXISTS idx_vehicles_license_plate ON vehicles(license_plate)
WHERE is_deleted = 0;
-- 2. Drivers
CREATE TABLE IF NOT EXISTS drivers (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  driver_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  tax_code TEXT,
  phone TEXT UNIQUE,
  id_card TEXT UNIQUE,
  license_number TEXT UNIQUE,
  license_class TEXT,
  license_expiry TEXT,
  address TEXT,
  date_of_birth TEXT,
  hire_date TEXT,
  base_salary REAL DEFAULT 0,
  health_check_expiry TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'on_leave', 'inactive')),
  status_label TEXT,
  assigned_vehicle_id TEXT,
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (assigned_vehicle_id) REFERENCES vehicles(id)
);
CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_drivers_deleted ON drivers(is_deleted);
-- Search indexes
CREATE INDEX IF NOT EXISTS idx_drivers_phone ON drivers(phone)
WHERE is_deleted = 0;
-- 3. Routes
CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  route_code TEXT NOT NULL UNIQUE,
  route_name TEXT NOT NULL,
  origin TEXT,
  destination TEXT,
  distance_km REAL CHECK(distance_km >= 0),
  estimated_duration_hours REAL,
  toll_cost REAL DEFAULT 0,
  standard_freight_rate REAL DEFAULT 0,
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_routes_code ON routes(route_code);
CREATE INDEX IF NOT EXISTS idx_routes_deleted ON routes(is_deleted);
-- 4. Customers
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  customer_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  short_name TEXT,
  tax_code TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  contact_person TEXT,
  contact_phone TEXT,
  payment_terms INTEGER DEFAULT 30,
  credit_limit REAL DEFAULT 0,
  status_label TEXT,
  customer_type TEXT DEFAULT 'business',
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_customers_code ON customers(customer_code);
CREATE INDEX IF NOT EXISTS idx_customers_deleted ON customers(is_deleted);
-- Search indexes
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone)
WHERE is_deleted = 0;
-- 5. Expense Categories
CREATE TABLE IF NOT EXISTS expense_categories (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  category_code TEXT NOT NULL UNIQUE,
  category_name TEXT NOT NULL,
  category_type TEXT NOT NULL,
  -- 'fuel', 'toll', 'labor', 'maintenance', 'other'
  description TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_expense_categories_code ON expense_categories(category_code);
-- Seed expense categories
INSERT
  OR IGNORE INTO expense_categories (
    id,
    category_code,
    category_name,
    category_type,
    description
  )
VALUES (
    'cat_fuel',
    'FUEL',
    'Nhiên liệu',
    'fuel',
    'Chi phí xăng dầu'
  ),
  (
    'cat_toll',
    'TOLL',
    'Phí cầu đường',
    'toll',
    'Phí cầu đường BOT'
  ),
  (
    'cat_loading',
    'LOADING',
    'Chi phí bốc xếp',
    'labor',
    'Tiền bốc xếp hàng hóa'
  ),
  (
    'cat_salary',
    'SALARY',
    'Lương tài xế',
    'labor',
    'Lương và phụ cấp tài xế'
  ),
  (
    'cat_maintenance',
    'MAINT',
    'Bảo trì sửa chữa',
    'maintenance',
    'Chi phí bảo dưỡng xe'
  ),
  (
    'cat_insurance',
    'INSUR',
    'Bảo hiểm',
    'other',
    'Phí bảo hiểm xe'
  ),
  (
    'cat_other',
    'OTHER',
    'Chi phí khác',
    'other',
    'Các chi phí phát sinh khác'
  );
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
  cargo_weight_tons REAL CHECK(cargo_weight_tons >= 0),
  cargo_cbm REAL,
  freight_revenue REAL DEFAULT 0 CHECK(freight_revenue >= 0),
  additional_charges REAL DEFAULT 0 CHECK(additional_charges >= 0),
  total_revenue REAL DEFAULT 0 CHECK(total_revenue >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK(
    status IN (
      'draft',
      'confirmed',
      'dispatched',
      'in_progress',
      'completed',
      'closed',
      'cancelled'
    )
  ),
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
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  -- Business Logic Constraints
  CONSTRAINT check_arrival_after_departure CHECK (
    actual_arrival_time IS NULL
    OR actual_departure_time IS NULL
    OR actual_arrival_time >= actual_departure_time
  ),
  CONSTRAINT check_odometer_logic CHECK (
    end_odometer IS NULL
    OR start_odometer IS NULL
    OR end_odometer >= start_odometer
  )
);
CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_date ON trips(departure_date)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_vehicle ON trips(vehicle_id)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_driver ON trips(driver_id)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_deleted ON trips(is_deleted);
-- New Performance Indexes
CREATE INDEX IF NOT EXISTS idx_trips_customer ON trips(customer_id)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_route ON trips(route_id)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_trips_composite_report ON trips(vehicle_id, status, departure_date)
WHERE is_deleted = 0;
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
  custom_category_name TEXT,
  -- Free-text for 'Tự nhập khác' category
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (trip_id) REFERENCES trips(id),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
  FOREIGN KEY (driver_id) REFERENCES drivers(id),
  FOREIGN KEY (category_id) REFERENCES expense_categories(id)
);
CREATE INDEX IF NOT EXISTS idx_expenses_trip ON expenses(trip_id)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_expenses_deleted ON expenses(is_deleted);
-- New Performance Indexes
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_expenses_composite_vehicle_date ON expenses(vehicle_id, expense_date)
WHERE is_deleted = 0;
-- 8. Expense Allocations
CREATE TABLE IF NOT EXISTS expense_allocations (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  expense_id TEXT NOT NULL,
  trip_id TEXT NOT NULL,
  allocated_amount REAL NOT NULL CHECK(allocated_amount > 0),
  allocation_percentage REAL CHECK(
    allocation_percentage >= 0
    AND allocation_percentage <= 100
  ),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_by TEXT,
  FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  UNIQUE(expense_id, trip_id)
);
CREATE INDEX IF NOT EXISTS idx_expense_allocations_expense ON expense_allocations(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_allocations_trip ON expense_allocations(trip_id);

-- Bảng Đơn Hàng Vận Chuyển (Transport Orders)
CREATE TABLE IF NOT EXISTS transport_orders (
  id TEXT PRIMARY KEY,
  order_code TEXT UNIQUE NOT NULL,
  customer_id TEXT NOT NULL,
  order_date TEXT NOT NULL,
  expected_delivery_date TEXT,
  pickup_address TEXT,
  delivery_address TEXT,
  cargo_description TEXT,
  cargo_weight_tons REAL DEFAULT 0,
  cargo_cbm REAL DEFAULT 0,
  total_value REAL DEFAULT 0,
  status TEXT CHECK(status IN ('draft', 'confirmed', 'in_progress', 'completed', 'cancelled')) DEFAULT 'draft',
  priority TEXT CHECK(priority IN ('low', 'normal', 'high', 'urgent')) DEFAULT 'normal',
  notes TEXT,
  confirmed_at TEXT,
  completed_at TEXT,
  cancelled_at TEXT,
  is_deleted INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE INDEX IF NOT EXISTS idx_transport_orders_customer ON transport_orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_transport_orders_status ON transport_orders(status);
CREATE INDEX IF NOT EXISTS idx_transport_orders_date ON transport_orders(order_date);
CREATE INDEX IF NOT EXISTS idx_transport_orders_deleted ON transport_orders(is_deleted);

-- PERFORMANCE INDEXES (SYNCED FROM MIGRATION V4)
CREATE INDEX IF NOT EXISTS idx_expenses_vehicle ON expenses(vehicle_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_expenses_driver ON expenses(driver_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status) WHERE is_deleted = 0;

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
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK(
    status IN (
      'scheduled',
      'in_progress',
      'completed',
      'cancelled'
    )
  ),
  notes TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
);
CREATE INDEX IF NOT EXISTS idx_maintenance_vehicle ON maintenance_orders(vehicle_id)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_maintenance_status ON maintenance_orders(status)
WHERE is_deleted = 0;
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
  metadata TEXT,
  -- JSON as TEXT in SQLite
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- Insert default settings
INSERT
  OR IGNORE INTO company_settings (id, company_name)
VALUES ('default', 'FleetPro');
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
  user_id TEXT,
  -- NULL for single-user mode
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  action TEXT NOT NULL,
  old_data TEXT,
  -- JSON as TEXT
  new_data TEXT,
  -- JSON as TEXT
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
  old_values TEXT,
  -- JSON as TEXT
  new_values TEXT,
  -- JSON as TEXT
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
SELECT t.id,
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
  COALESCE(
    (
      SELECT SUM(e.amount)
      FROM expenses e
      WHERE e.trip_id = t.id
        AND e.status = 'confirmed'
        AND e.is_deleted = 0
    ),
    0
  ) AS direct_expenses,
  -- Allocated expenses (via expense_allocations)
  COALESCE(
    (
      SELECT SUM(ea.allocated_amount)
      FROM expense_allocations ea
        JOIN expenses e ON e.id = ea.expense_id
      WHERE ea.trip_id = t.id
        AND e.status = 'confirmed'
        AND e.is_deleted = 0
    ),
    0
  ) AS allocated_expenses,
  -- Total expense
  (
    COALESCE(
      (
        SELECT SUM(e.amount)
        FROM expenses e
        WHERE e.trip_id = t.id
          AND e.status = 'confirmed'
          AND e.is_deleted = 0
      ),
      0
    ) + COALESCE(
      (
        SELECT SUM(ea.allocated_amount)
        FROM expense_allocations ea
          JOIN expenses e ON e.id = ea.expense_id
        WHERE ea.trip_id = t.id
          AND e.status = 'confirmed'
          AND e.is_deleted = 0
      ),
      0
    )
  ) AS total_expense,
  -- Profit
  (
    t.total_revenue - (
      COALESCE(
        (
          SELECT SUM(e.amount)
          FROM expenses e
          WHERE e.trip_id = t.id
            AND e.status = 'confirmed'
            AND e.is_deleted = 0
        ),
        0
      ) + COALESCE(
        (
          SELECT SUM(ea.allocated_amount)
          FROM expense_allocations ea
            JOIN expenses e ON e.id = ea.expense_id
          WHERE ea.trip_id = t.id
            AND e.status = 'confirmed'
            AND e.is_deleted = 0
        ),
        0
      )
    )
  ) AS profit,
  -- Profit margin %
  CASE
    WHEN t.total_revenue > 0 THEN (
      (
        t.total_revenue - (
          COALESCE(
            (
              SELECT SUM(e.amount)
              FROM expenses e
              WHERE e.trip_id = t.id
                AND e.status = 'confirmed'
                AND e.is_deleted = 0
            ),
            0
          ) + COALESCE(
            (
              SELECT SUM(ea.allocated_amount)
              FROM expense_allocations ea
                JOIN expenses e ON e.id = ea.expense_id
              WHERE ea.trip_id = t.id
                AND e.status = 'confirmed'
                AND e.is_deleted = 0
            ),
            0
          )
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
SELECT v.id AS vehicle_id,
  v.license_plate,
  v.vehicle_type,
  COUNT(t.id) AS trip_count,
  COALESCE(SUM(tf.total_revenue), 0) AS total_revenue,
  COALESCE(SUM(tf.total_expense), 0) AS total_expense,
  COALESCE(SUM(tf.profit), 0) AS total_profit,
  CASE
    WHEN SUM(tf.total_revenue) > 0 THEN (SUM(tf.profit) / SUM(tf.total_revenue) * 100)
    ELSE 0
  END AS profit_margin
FROM vehicles v
  LEFT JOIN trips t ON t.vehicle_id = v.id
  AND t.is_deleted = 0
  AND t.status IN ('completed', 'closed')
  LEFT JOIN trip_financials tf ON tf.id = t.id
WHERE v.is_deleted = 0
GROUP BY v.id,
  v.license_plate,
  v.vehicle_type;
-- Driver Performance View
CREATE VIEW IF NOT EXISTS driver_performance AS
SELECT d.id AS driver_id,
  d.driver_code,
  d.full_name,
  COUNT(t.id) AS trip_count,
  COALESCE(SUM(tf.total_revenue), 0) AS total_revenue,
  COALESCE(SUM(tf.total_expense), 0) AS total_expense,
  COALESCE(SUM(tf.profit), 0) AS total_profit,
  CASE
    WHEN SUM(tf.total_revenue) > 0 THEN (SUM(tf.profit) / SUM(tf.total_revenue) * 100)
    ELSE 0
  END AS profit_margin
FROM drivers d
  LEFT JOIN trips t ON t.driver_id = d.id
  AND t.is_deleted = 0
  AND t.status IN ('completed', 'closed')
  LEFT JOIN trip_financials tf ON tf.id = t.id
WHERE d.is_deleted = 0
GROUP BY d.id,
  d.driver_code,
  d.full_name;
-- ================================================
-- TRIGGERS FOR AUTO-UPDATE
-- ================================================
-- Update updated_at on users
CREATE TRIGGER IF NOT EXISTS users_updated_at
AFTER
UPDATE ON users FOR EACH ROW BEGIN
UPDATE users
SET updated_at = datetime('now')
WHERE id = NEW.id;
END;
-- Update updated_at on vehicles
CREATE TRIGGER IF NOT EXISTS vehicles_updated_at
AFTER
UPDATE ON vehicles FOR EACH ROW BEGIN
UPDATE vehicles
SET updated_at = datetime('now')
WHERE id = NEW.id;
END;
-- Update updated_at on drivers
CREATE TRIGGER IF NOT EXISTS drivers_updated_at
AFTER
UPDATE ON drivers FOR EACH ROW BEGIN
UPDATE drivers
SET updated_at = datetime('now')
WHERE id = NEW.id;
END;
-- Update updated_at on routes
CREATE TRIGGER IF NOT EXISTS routes_updated_at
AFTER
UPDATE ON routes FOR EACH ROW BEGIN
UPDATE routes
SET updated_at = datetime('now')
WHERE id = NEW.id;
END;
-- Update updated_at on customers
CREATE TRIGGER IF NOT EXISTS customers_updated_at
AFTER
UPDATE ON customers FOR EACH ROW BEGIN
UPDATE customers
SET updated_at = datetime('now')
WHERE id = NEW.id;
END;
-- Update updated_at on trips
CREATE TRIGGER IF NOT EXISTS trips_updated_at
AFTER
UPDATE ON trips FOR EACH ROW BEGIN
UPDATE trips
SET updated_at = datetime('now')
WHERE id = NEW.id;
END;
-- Update updated_at on expenses
CREATE TRIGGER IF NOT EXISTS expenses_updated_at
AFTER
UPDATE ON expenses FOR EACH ROW BEGIN
UPDATE expenses
SET updated_at = datetime('now')
WHERE id = NEW.id;
END;
-- Update updated_at on maintenance_orders
CREATE TRIGGER IF NOT EXISTS maintenance_orders_updated_at
AFTER
UPDATE ON maintenance_orders FOR EACH ROW BEGIN
UPDATE maintenance_orders
SET updated_at = datetime('now')
WHERE id = NEW.id;
END;
-- ================================================
-- SAFETY LOCKS (CRITICAL - PREVENTS DATA TAMPERING)
-- ================================================

-- Chặn sửa đổi Chuyến đi đã Khóa Sổ
CREATE TRIGGER IF NOT EXISTS prevent_closed_trip_update
BEFORE UPDATE ON trips
FOR EACH ROW
WHEN OLD.status = 'closed' AND NEW.status = 'closed'
BEGIN
  SELECT RAISE(ABORT, 'BLOCKED: Không thể sửa chuyến đã Khóa Sổ. Vui lòng mở lại trước.');
END;

-- Chặn xóa Chuyến đi đã Khóa Sổ
CREATE TRIGGER IF NOT EXISTS prevent_closed_trip_delete
BEFORE UPDATE ON trips
FOR EACH ROW
WHEN OLD.status = 'closed' AND NEW.is_deleted = 1 AND OLD.is_deleted = 0
BEGIN
  SELECT RAISE(ABORT, 'BLOCKED: Không thể xóa chuyến đã Khóa Sổ.');
END;

-- Chặn xác nhận chi phí Thiếu Xe (nếu loại chi phí là Nhiên liệu, Cầu đường, Bảo trì)
CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_missing_vehicle
BEFORE UPDATE ON expenses
FOR EACH ROW
WHEN NEW.status = 'confirmed' AND NEW.vehicle_id IS NULL
AND (SELECT category_type FROM expense_categories WHERE id = NEW.category_id) IN ('fuel', 'toll', 'maintenance')
BEGIN
  SELECT RAISE(ABORT, 'BLOCKED: Các chi phí Nhiên liệu, Cầu đường, Bảo trì bắt buộc phải gắn với Biển Số Xe.');
END;

CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_insert_missing_vehicle
BEFORE INSERT ON expenses
FOR EACH ROW
WHEN NEW.status = 'confirmed' AND NEW.vehicle_id IS NULL
AND (SELECT category_type FROM expense_categories WHERE id = NEW.category_id) IN ('fuel', 'toll', 'maintenance')
BEGIN
  SELECT RAISE(ABORT, 'BLOCKED: Các chi phí Nhiên liệu, Cầu đường, Bảo trì bắt buộc phải gắn với Biển Số Xe.');
END;

-- Chặn xác nhận chi phí Thiếu Tài Xế (nếu loại chi phí là Nhân công / Lương)
CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_missing_driver
BEFORE UPDATE ON expenses
FOR EACH ROW
WHEN NEW.status = 'confirmed' AND NEW.driver_id IS NULL
AND (SELECT category_type FROM expense_categories WHERE id = NEW.category_id) IN ('labor')
BEGIN
  SELECT RAISE(ABORT, 'BLOCKED: Chi phí Lương / Nhân công bắt buộc phải gắn với Tài Xế.');
END;

CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_insert_missing_driver
BEFORE INSERT ON expenses
FOR EACH ROW
WHEN NEW.status = 'confirmed' AND NEW.driver_id IS NULL
AND (SELECT category_type FROM expense_categories WHERE id = NEW.category_id) IN ('labor')
BEGIN
  SELECT RAISE(ABORT, 'BLOCKED: Chi phí Lương / Nhân công bắt buộc phải gắn với Tài Xế.');
END;

-- Chặn sửa đổi Chi phí đã Xác Nhận
CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_update
BEFORE UPDATE ON expenses
FOR EACH ROW
WHEN OLD.status = 'confirmed' AND NEW.status = 'confirmed'
BEGIN
  SELECT RAISE(ABORT, 'BLOCKED: Không thể sửa chi phí đã Xác Nhận. Vui lòng chuyển về Nháp trước.');
END;

-- Chặn xóa Chi phí đã Xác Nhận
CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_delete
BEFORE UPDATE ON expenses
FOR EACH ROW
WHEN OLD.status = 'confirmed' AND NEW.is_deleted = 1 AND OLD.is_deleted = 0
BEGIN
  SELECT RAISE(ABORT, 'BLOCKED: Không thể xóa chi phí đã Xác Nhận.');
END;

-- Kiểm tra tổng phân bổ không vượt quá 100% số tiền chi phí (INSERT)
CREATE TRIGGER IF NOT EXISTS check_allocation_total_insert
BEFORE INSERT ON expense_allocations
FOR EACH ROW
BEGIN
  SELECT CASE
    WHEN (
      SELECT COALESCE(SUM(allocated_amount), 0) + NEW.allocated_amount
      FROM expense_allocations WHERE expense_id = NEW.expense_id
    ) > (
      SELECT amount FROM expenses WHERE id = NEW.expense_id
    )
    THEN RAISE(ABORT, 'BLOCKED: Tổng phân bổ vượt quá tổng số tiền chi phí.')
  END;
END;

-- Kiểm tra tổng phân bổ không vượt quá 100% số tiền chi phí (UPDATE)
CREATE TRIGGER IF NOT EXISTS check_allocation_total_update
BEFORE UPDATE ON expense_allocations
FOR EACH ROW
BEGIN
  SELECT CASE
    WHEN (
      SELECT COALESCE(SUM(allocated_amount), 0) - OLD.allocated_amount + NEW.allocated_amount
      FROM expense_allocations WHERE expense_id = NEW.expense_id
    ) > (
      SELECT amount FROM expenses WHERE id = NEW.expense_id
    )
    THEN RAISE(ABORT, 'BLOCKED: Tổng phân bổ vượt quá tổng số tiền chi phí.')
  END;
END;
-- ================================================
-- MODULE 2: TIRES & PARTS INVENTORY (KHO LỐP & PHỤ TÙNG)
-- ================================================

-- Bảng Quản lý Danh sách Lốp
CREATE TABLE IF NOT EXISTS tires (
  id TEXT PRIMARY KEY,
  serial_number TEXT UNIQUE NOT NULL, -- Số seri đúc trên lốp
  brand TEXT, -- Hãng (Michelin, Bridgestone...)
  model TEXT, -- Dòng lốp (X Multi Z...)
  size TEXT, -- Kích cỡ (11R22.5...)
  type TEXT CHECK(type IN ('new', 'retreaded', 'used')), -- Mới, Đắp lại, Cũ
  status TEXT CHECK(status IN ('in_stock', 'installed', 'retreading', 'disposed')) DEFAULT 'in_stock',
  price_bought REAL DEFAULT 0,
  purchase_date TEXT,
  current_tread_depth REAL DEFAULT 0, -- Độ sâu gai hiện tại (mm)
  total_distance_km REAL DEFAULT 0, -- Odo tổng đã lăn bánh
  supplier_id TEXT, -- Mua của ai
  notes TEXT,
  is_deleted INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Bảng Lịch sử Tháo / Lắp lốp trên xe (Mining matching 1-n)
CREATE TABLE IF NOT EXISTS tire_installations (
  id TEXT PRIMARY KEY,
  tire_id TEXT NOT NULL,
  vehicle_id TEXT NOT NULL,
  axle_position TEXT NOT NULL, -- Vị trí trục (Trục 1 Trái, Trục 2 Phải Trong...)
  installed_at TEXT NOT NULL, -- Ngày lắp
  installed_odometer REAL NOT NULL, -- Odo xe lúc lắp
  removed_at TEXT, -- Ngày tháo (NULL nghĩa là đang chạy)
  removed_odometer REAL, -- Odo xe lúc tháo
  distance_driven REAL DEFAULT 0, -- Tính tự động = removed_odo - installed_odo
  remove_reason TEXT, -- Lý do tháo (Mòn, Lủng, Đảo lốp...)
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tire_id) REFERENCES tires(id),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
);

-- Trigger auto-calculate tire distance on removal
CREATE TRIGGER IF NOT EXISTS calculate_tire_distance
AFTER UPDATE ON tire_installations
FOR EACH ROW
WHEN NEW.removed_at IS NOT NULL AND OLD.removed_at IS NULL
BEGIN
  -- 1. Tính số km đi được trong lần lắp này
  UPDATE tire_installations 
  SET distance_driven = NEW.removed_odometer - NEW.installed_odometer
  WHERE id = NEW.id;
  
  -- 2. Cộng dồn vào lốp chính
  UPDATE tires
  SET total_distance_km = total_distance_km + (NEW.removed_odometer - NEW.installed_odometer),
      status = 'in_stock'
  WHERE id = NEW.tire_id;
END;


-- Bảng Quản lý Phụ tùng chẵn (Bình ắc quy, Bơm...)
CREATE TABLE IF NOT EXISTS parts (
  id TEXT PRIMARY KEY,
  part_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT,
  quantity INTEGER DEFAULT 0,
  price_bought REAL DEFAULT 0,
  status TEXT DEFAULT 'active',
  is_deleted INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);


-- ================================================
-- SPRINT 3: KẾ TOÁN LƯƠNG & TẠM ỨNG
-- ================================================

-- Bảng Quản lý Tạm Ứng Lộ Phí (Advances)
CREATE TABLE IF NOT EXISTS advances (
  id TEXT PRIMARY KEY,
  driver_id TEXT NOT NULL,
  trip_id TEXT, -- Có thể ứng cho chuyến cụ thể
  amount REAL NOT NULL,
  request_date TEXT NOT NULL,
  reason TEXT, -- Lý do: Ăn ca, Dầu mỡ, Luật...
  status TEXT CHECK(status IN ('pending', 'approved', 'deducted')) DEFAULT 'approved',
  note TEXT,
  is_deleted INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (driver_id) REFERENCES drivers(id),
  FOREIGN KEY (trip_id) REFERENCES trips(id)
);

-- Bảng Quản lý Phiếu Lương Tổng Hợp Tài Xế (Payrolls)
CREATE TABLE IF NOT EXISTS driver_payrolls (
  id TEXT PRIMARY KEY,
  driver_id TEXT NOT NULL,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  base_salary REAL DEFAULT 0, -- Lương cứng
  trip_commissions REAL DEFAULT 0, -- Năng suất khoán % hoặc Tiền chuyến
  total_advances_deducted REAL DEFAULT 0, -- Tổng tạm ứng bị trừ
  penalties REAL DEFAULT 0, -- Phạt
  bonuses REAL DEFAULT 0, -- Thưởng
  net_pay REAL DEFAULT 0, -- Thực nhận
  status TEXT CHECK(status IN ('draft', 'finalized', 'paid')) DEFAULT 'draft',
  note TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (driver_id) REFERENCES drivers(id)
);


-- ================================================
-- SCHEMA VERSION
-- ================================================
CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT
  OR IGNORE INTO schema_version (version)
VALUES (1);