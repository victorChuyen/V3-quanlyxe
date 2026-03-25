// SQLite DDL definitions
export const schema = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'admin',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vehicles (
  id TEXT PRIMARY KEY,
  reg_number TEXT,
  model TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS drivers (
  id TEXT PRIMARY KEY,
  name TEXT,
  phone TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY,
  vehicle_id TEXT,
  driver_id TEXT,
  route TEXT,
  start_time TEXT,
  end_time TEXT,
  revenue REAL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
`;

export default schema;
/**
 * Offline DB Schema
 * TypeScript version of schema.sql for use in migrations
 */

export const SCHEMA = {
  version: 1,

  // =========== AUTH ===========
  users: `
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin' CHECK(role IN ('admin', 'manager', 'dispatcher', 'accountant', 'driver', 'viewer')),
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'locked')),
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
    );
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
  `,

  // =========== MASTER DATA ===========
  vehicles: `
    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      vehicle_code TEXT NOT NULL UNIQUE,
      license_plate TEXT NOT NULL UNIQUE,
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
      purchase_date TEXT,
      purchase_price REAL,
      notes TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
    );
    CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status) WHERE is_deleted = 0;
    CREATE INDEX IF NOT EXISTS idx_vehicles_deleted ON vehicles(is_deleted);
    CREATE INDEX IF NOT EXISTS idx_vehicles_license ON vehicles(license_plate) WHERE is_deleted = 0;
  `,

  drivers: `
    CREATE TABLE IF NOT EXISTS drivers (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      driver_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      phone TEXT,
      id_card TEXT UNIQUE,
      license_number TEXT UNIQUE,
      license_class TEXT,
      license_expiry TEXT,
      address TEXT,
      date_of_birth TEXT,
      hire_date TEXT,
      base_salary REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'on_leave', 'inactive')),
      assigned_vehicle_id TEXT,
      notes TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      FOREIGN KEY (assigned_vehicle_id) REFERENCES vehicles(id)
    );
    CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status) WHERE is_deleted = 0;
    CREATE INDEX IF NOT EXISTS idx_drivers_deleted ON drivers(is_deleted);
    CREATE INDEX IF NOT EXISTS idx_drivers_vehicle ON drivers(assigned_vehicle_id);
  `,

  routes: `
    CREATE TABLE IF NOT EXISTS routes (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      route_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      start_location TEXT NOT NULL,
      end_location TEXT NOT NULL,
      distance_km REAL NOT NULL,
      estimated_time_hours REAL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
    );
    CREATE INDEX IF NOT EXISTS idx_routes_status ON routes(status) WHERE is_deleted = 0;
    CREATE INDEX IF NOT EXISTS idx_routes_deleted ON routes(is_deleted);
  `,

  customers: `
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      customer_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT,
      contact_person TEXT,
      notes TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
    );
    CREATE INDEX IF NOT EXISTS idx_customers_deleted ON customers(is_deleted);
    CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name) WHERE is_deleted = 0;
  `,

  // =========== OPERATIONS ===========
  trips: `
    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      trip_code TEXT NOT NULL UNIQUE,
      vehicle_id TEXT NOT NULL,
      driver_id TEXT NOT NULL,
      route_id TEXT,
      customer_id TEXT,
      start_date TEXT NOT NULL,
      end_date TEXT,
      start_odometer INTEGER,
      end_odometer INTEGER,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'in_progress', 'completed', 'cancelled')),
      notes TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
      FOREIGN KEY (driver_id) REFERENCES drivers(id),
      FOREIGN KEY (route_id) REFERENCES routes(id),
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );
    CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status) WHERE is_deleted = 0;
    CREATE INDEX IF NOT EXISTS idx_trips_deleted ON trips(is_deleted);
    CREATE INDEX IF NOT EXISTS idx_trips_vehicle ON trips(vehicle_id);
    CREATE INDEX IF NOT EXISTS idx_trips_driver ON trips(driver_id);
    CREATE INDEX IF NOT EXISTS idx_trips_date ON trips(start_date);
  `,

  trip_expenses: `
    CREATE TABLE IF NOT EXISTS trip_expenses (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      trip_id TEXT NOT NULL,
      expense_type TEXT NOT NULL CHECK(expense_type IN ('fuel', 'toll', 'maintenance', 'other')),
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'VND',
      description TEXT,
      receipt_date TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_trip_expenses_trip ON trip_expenses(trip_id);
    CREATE INDEX IF NOT EXISTS idx_trip_expenses_type ON trip_expenses(expense_type);
  `,

  maintenance_records: `
    CREATE TABLE IF NOT EXISTS maintenance_records (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      vehicle_id TEXT NOT NULL,
      maintenance_type TEXT NOT NULL,
      cost REAL NOT NULL,
      currency TEXT DEFAULT 'VND',
      maintenance_date TEXT NOT NULL,
      odometer INTEGER,
      notes TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    );
    CREATE INDEX IF NOT EXISTS idx_maintenance_vehicle ON maintenance_records(vehicle_id);
    CREATE INDEX IF NOT EXISTS idx_maintenance_date ON maintenance_records(maintenance_date);
  `,

  fuel_records: `
    CREATE TABLE IF NOT EXISTS fuel_records (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      vehicle_id TEXT NOT NULL,
      trip_id TEXT,
      fuel_liters REAL NOT NULL,
      cost_per_liter REAL NOT NULL,
      total_cost REAL NOT NULL,
      currency TEXT DEFAULT 'VND',
      fuel_date TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      odometer INTEGER,
      notes TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
      FOREIGN KEY (trip_id) REFERENCES trips(id)
    );
    CREATE INDEX IF NOT EXISTS idx_fuel_vehicle ON fuel_records(vehicle_id);
    CREATE INDEX IF NOT EXISTS idx_fuel_trip ON fuel_records(trip_id);
    CREATE INDEX IF NOT EXISTS idx_fuel_date ON fuel_records(fuel_date);
  `,

  revenue_records: `
    CREATE TABLE IF NOT EXISTS revenue_records (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      trip_id TEXT NOT NULL,
      customer_id TEXT,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'VND',
      revenue_date TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      notes TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      FOREIGN KEY (trip_id) REFERENCES trips(id),
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );
    CREATE INDEX IF NOT EXISTS idx_revenue_trip ON revenue_records(trip_id);
    CREATE INDEX IF NOT EXISTS idx_revenue_customer ON revenue_records(customer_id);
    CREATE INDEX IF NOT EXISTS idx_revenue_date ON revenue_records(revenue_date);
  `,

  alerts: `
    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      alert_type TEXT NOT NULL CHECK(alert_type IN ('warning', 'maintenance', 'expiry', 'error', 'info')),
      title TEXT NOT NULL,
      message TEXT,
      reference_id TEXT,
      reference_type TEXT,
      severity TEXT DEFAULT 'medium' CHECK(severity IN ('low', 'medium', 'high', 'critical')),
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
    );
    CREATE INDEX IF NOT EXISTS idx_alerts_type ON alerts(alert_type);
    CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
    CREATE INDEX IF NOT EXISTS idx_alerts_is_read ON alerts(is_read);
  `,

  audit_log: `
    CREATE TABLE IF NOT EXISTS audit_log (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      user_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      old_values TEXT,
      new_values TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log(entity_type, entity_id);
    CREATE INDEX IF NOT EXISTS idx_audit_date ON audit_log(created_at);
  `,

  schema_version: `
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
    );
  `,
};

export const DEFAULT_ADMIN_USER = {
  id: 'admin-default-user-01',
  email: 'admin@fleetpro.local',
  password_hash: '995a07b15937015bf155dd5498e19d7e:796cc44e8754849c6864dab6909ea1b04c3f2b12ba34793de8d0d7949567ba974369cc1dcc0e61827e6e794658a54caa4cd3eb18338bf9d891a2f2f0b04ef5674',
  full_name: 'Administrator',
  role: 'admin',
  status: 'active',
};
