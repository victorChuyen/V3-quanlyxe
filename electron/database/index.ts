import Database from 'better-sqlite3';
import { app } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { gDriveService } from '../gdrive';

/**
 * Database Manager for FleetPro
 * Handles SQLite database initialization, migrations, and backups
 */
class DatabaseManager {
  private db: Database.Database | null = null;
  private dbPath: string;
  private backupDir: string;

  constructor() {
    // In development mode (when not packaged), use the local seeded DB for testing
    // checking for process.env.VITE_DEV_SERVER_URL is a reliable way to detect dev/hot-reload mode
    // Reliable way to detect development or testing mode
    const isDev = !app.isPackaged || process.env.NODE_ENV === 'development' || !!process.env.VITE_DEV_SERVER_URL;
    const isDemo = process.env.DEMO === '1' || process.env.dataset_type === 'DEMO';

    if (isDemo) {
      this.dbPath = path.resolve(process.cwd(), 'offline-db', 'demo.sqlite');
      this.backupDir = path.resolve(process.cwd(), 'offline-db', 'demo-backups');
      console.log('[DB] DEMO MODE ACTIVATED: Using database at:', this.dbPath);
    } else if (isDev) {
      // Point to the known 'offline-db' folder in the project root
      // We assume the app is running from the project root in dev
      this.dbPath = path.resolve(process.cwd(), 'offline-db', 'data.sqlite');
      this.backupDir = path.resolve(process.cwd(), 'offline-db', 'backups');
      console.log('[DB] DEVELOPMENT/LOCAL MODE: Using database at:', this.dbPath);
    } else {
      // PORTABLE MODE: Store database alongside the executable
      // This allows copying the entire folder to another machine
      // process.env.PORTABLE_EXECUTABLE_DIR tells us where the original .exe is, instead of the Temp unpack dir
      // Use process['env'] to bypass Vite static string replacement during build!
      const portableDir = process['env']['PORTABLE_EXECUTABLE_DIR'];
      const exeDir = portableDir || path.dirname(app.getPath('exe'));
      const dbDir = path.join(exeDir, 'data');
      this.dbPath = path.join(dbDir, 'fleetpro.sqlite');
      this.backupDir = path.join(dbDir, 'backups');

      console.log('[DB] PORTABLE MODE: Storing database at:', this.dbPath);

      // Ensure directories exist
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      // Copy demo database on first run if it doesn't exist
      if (!fs.existsSync(this.dbPath)) {
        const demoDbPath = path.join(process.resourcesPath, 'demo-data.sqlite');
        if (fs.existsSync(demoDbPath)) {
          console.log('[DB] First run: Copying demo database from:', demoDbPath);
          fs.copyFileSync(demoDbPath, this.dbPath);
          console.log('[DB] Demo database copied to:', this.dbPath);
        } else {
          console.log('[DB] No demo database found at:', demoDbPath);
        }
      }
    }

    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
  }

  /**
   * Initialize database connection and run migrations
   */
  public initialize(): void {
    console.log('[DB] Initializing database at:', this.dbPath);

    // Create daily backup before opening
    this.createDailyBackup();

    // Open database
    this.db = new Database(this.dbPath);
    this.db.pragma('journal_mode = WAL'); // Write-Ahead Logging for better performance
    this.db.pragma('foreign_keys = ON');  // Enable foreign key constraints
    this.db.pragma('busy_timeout = 5000'); // Wait 5s on lock for LAN safety

    // Run migrations
    this.runMigrations();

    // Fix duplicate expense categories (from old seed data with mismatched IDs)
    this.cleanupDuplicateCategories();

    // Periodic maintenance (VACUUM/ANALYZE)
    this.optimizeDatabase();

    console.log('[DB] Database initialized successfully');
  }

  /**
   * Remove duplicate expense categories caused by mismatched seed IDs
   * Keeps canonical categories from schema.sql (cat_fuel, cat_toll, etc.)
   */
  private cleanupDuplicateCategories(): void {
    if (!this.db) return;

    try {
      // Canonical categories from schema.sql
      const canonical: Record<string, string> = {
        'fuel': 'cat_fuel',
        'toll': 'cat_toll',
        'labor_loading': 'cat_loading',
        'labor_salary': 'cat_salary',
        'maintenance': 'cat_maintenance',
        'other_insurance': 'cat_insurance',
        'other_other': 'cat_other',
      };

      // Find all categories
      const allCats = this.db.prepare('SELECT id, category_name, category_type FROM expense_categories WHERE is_deleted = 0').all() as { id: string; category_name: string; category_type: string }[];

      // Group by category_name to find duplicates
      const nameGroups = new Map<string, typeof allCats>();
      for (const cat of allCats) {
        const existing = nameGroups.get(cat.category_name) || [];
        existing.push(cat);
        nameGroups.set(cat.category_name, existing);
      }

      let cleaned = 0;
      for (const [name, cats] of nameGroups) {
        if (cats.length <= 1) continue;

        // Pick the canonical ID (cat_fuel, cat_toll, etc.) as the keeper
        const keeper = cats.find(c => c.id.startsWith('cat_')) || cats[0];
        const duplicates = cats.filter(c => c.id !== keeper.id);

        for (const dup of duplicates) {
          // Reassign expenses from duplicate to keeper
          this.db!.prepare('UPDATE expenses SET category_id = ? WHERE category_id = ?').run(keeper.id, dup.id);
          // Soft-delete the duplicate
          this.db!.prepare('UPDATE expense_categories SET is_deleted = 1 WHERE id = ?').run(dup.id);
          cleaned++;
          console.log(`[DB] Cleaned duplicate category: "${name}" (${dup.id} → ${keeper.id})`);
        }
      }

      if (cleaned > 0) {
        console.log(`[DB] Cleaned ${cleaned} duplicate expense categories`);
      }
    } catch (err) {
      console.error('[DB] Cleanup duplicate categories error:', err);
    }
  }

  /**
   * Run database migrations
   */
  private runMigrations(): void {
    if (!this.db) throw new Error('Database not initialized');

    console.log('[DB] Running migrations...');

    // Read schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');

    // Execute schema
    this.db.exec(schema);

    // Check current version
    const versionRow = this.db.prepare('SELECT version FROM schema_version ORDER BY version DESC LIMIT 1').get() as { version: number } | undefined;
    const currentVersion = versionRow?.version || 0;

    console.log('[DB] Current schema version:', currentVersion);

    // Seed initial data if production mode and DB is empty
    // const isDev = process.env.NODE_ENV === 'development' || !!process.env.VITE_DEV_SERVER_URL;
    // if (!isDev) {
    //   this.seedIfEmpty();
    // }

    // Future migrations can be added here
    // Migration v2: Add customer_type column if missing
    try {
      const columns = this.db.pragma('table_info(customers)') as { name: string }[];
      const hasCustomerType = columns.some(col => col.name === 'customer_type');
      if (!hasCustomerType) {
        console.log('[DB] Migration: Adding customer_type column to customers table');
        this.db.exec("ALTER TABLE customers ADD COLUMN customer_type TEXT DEFAULT 'business'");
      }
    } catch (migrationError) {
      console.error('[DB] Migration error for customer_type:', migrationError);
    }

    // Migration v3: Add missing vehicle columns
    try {
      const vCols = this.db.pragma('table_info(vehicles)') as { name: string }[];
      const vColNames = vCols.map(c => c.name);

      const newVCols = [
        { name: 'engine_number', type: 'TEXT' },
        { name: 'chassis_number', type: 'TEXT' },
        { name: 'usage_limit_years', type: 'TEXT' },
        { name: 'insurance_purchase_date', type: 'TEXT' },
        { name: 'insurance_expiry_date', type: 'TEXT' },
        { name: 'insurance_cost', type: 'REAL' },
        { name: 'registration_cycle', type: 'TEXT' },
        { name: 'registration_date', type: 'TEXT' },
        { name: 'registration_expiry_date', type: 'TEXT' },
        { name: 'registration_cost', type: 'REAL' },
        { name: 'current_location', type: 'TEXT' }
      ];

      for (const col of newVCols) {
        if (!vColNames.includes(col.name)) {
          this.db.exec(`ALTER TABLE vehicles ADD COLUMN ${col.name} ${col.type}`);
          console.log(`[DB] Added ${col.name} to vehicles`);
        }
      }
    } catch (err) { console.error('[DB] Vehicle migration error:', err); }

    // Migration v4: Add missing driver columns
    try {
      const dCols = this.db.pragma('table_info(drivers)') as { name: string }[];
      const dColNames = dCols.map(c => c.name);

      if (!dColNames.includes('contract_type')) {
        this.db.exec("ALTER TABLE drivers ADD COLUMN contract_type TEXT");
        console.log('[DB] Added contract_type to drivers');
      }
      if (!dColNames.includes('id_issue_date')) {
        this.db.exec("ALTER TABLE drivers ADD COLUMN id_issue_date TEXT");
        console.log('[DB] Added id_issue_date to drivers');
      }
    } catch (err) { console.error('[DB] Driver migration error:', err); }

    // Migration v5: Add missing customer columns
    try {
      const cCols = this.db.pragma('table_info(customers)') as { name: string }[];
      const cColNames = cCols.map(c => c.name);

      const newCCols = [
        { name: 'short_name', type: 'TEXT' },
        { name: 'tax_code', type: 'TEXT' },
        { name: 'contact_person', type: 'TEXT' },
        { name: 'contact_phone', type: 'TEXT' },
        { name: 'credit_limit', type: 'REAL' },
        { name: 'payment_terms', type: 'INTEGER DEFAULT 30' }
      ];

      for (const col of newCCols) {
        if (!cColNames.includes(col.name)) {
          this.db.exec(`ALTER TABLE customers ADD COLUMN ${col.name} ${col.type}`);
          console.log(`[DB] Added ${col.name} to customers`);
        }
      }
    } catch (err) { console.error('[DB] Customer migration error:', err); }

    // Migration v6: Add insurance columns and migrate data
    try {
      const vCols = this.db.pragma('table_info(vehicles)') as { name: string }[];
      const vColNames = vCols.map(c => c.name);

      let addedCivil = false;
      if (!vColNames.includes('insurance_civil_expiry')) {
        this.db.exec("ALTER TABLE vehicles ADD COLUMN insurance_civil_expiry TEXT");
        console.log('[DB] Added insurance_civil_expiry to vehicles');
        addedCivil = true;
      }
      if (!vColNames.includes('insurance_body_expiry')) {
        this.db.exec("ALTER TABLE vehicles ADD COLUMN insurance_body_expiry TEXT");
        console.log('[DB] Added insurance_body_expiry to vehicles');
      }

      // Sync old insurance_expiry_date to insurance_civil_expiry ONE TIME
      if (addedCivil && vColNames.includes('insurance_expiry_date')) {
        console.log('[DB] Migrating old insurance expiry to civil expiry...');
        this.db.exec("UPDATE vehicles SET insurance_civil_expiry = insurance_expiry_date WHERE insurance_civil_expiry IS NULL AND insurance_expiry_date IS NOT NULL");
      }
    } catch (err) { console.error('[DB] Insurance migration error:', err); }


    // Migration v2: Data Integrity Constraints
    if (this.db && currentVersion < 2) {
      // Check if this is a fresh database with no legacy data to migrate
      // If trips table exists but has no data, skip the complex migration
      const tripsCount = this.db.prepare('SELECT COUNT(*) as cnt FROM trips').get() as { cnt: number } | undefined;
      const hasLegacyData = tripsCount && tripsCount.cnt > 0;

      if (!hasLegacyData) {
        console.log('[DB] Fresh database detected - skipping Migration v2 table restructuring');
        // Just set the version and add indexes
        try {
          this.db.prepare('CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status) WHERE is_deleted = 0').run();
          this.db.prepare('CREATE INDEX IF NOT EXISTS idx_trips_date ON trips(departure_date) WHERE is_deleted = 0').run();
          this.db.prepare('CREATE INDEX IF NOT EXISTS idx_trips_vehicle ON trips(vehicle_id) WHERE is_deleted = 0').run();
          this.db.prepare('CREATE INDEX IF NOT EXISTS idx_trips_driver ON trips(driver_id) WHERE is_deleted = 0').run();
          this.db.prepare('CREATE INDEX IF NOT EXISTS idx_trips_deleted ON trips(is_deleted)').run();
          this.db.prepare('CREATE INDEX IF NOT EXISTS idx_trips_customer ON trips(customer_id) WHERE is_deleted = 0').run();
          this.db.prepare('CREATE INDEX IF NOT EXISTS idx_trips_route ON trips(route_id) WHERE is_deleted = 0').run();
          this.db.prepare('CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id) WHERE is_deleted = 0').run();
          this.db.prepare('INSERT OR REPLACE INTO schema_version (version) VALUES (2)').run();
          console.log('[DB] Migration v2 skipped (fresh DB), indexes added, version set to 2');
        } catch (e) {
          console.error('[DB] Error setting up fresh DB indexes:', e);
        }
      } else {
        // Has legacy data - run full migration
        console.log('[DB] Migrating to version 2: Integrity Constraints...');
        try {
          const migrate = this.db.transaction(() => {
            this.db!.prepare('PRAGMA foreign_keys = OFF').run();

            // ================= TRIPS MIGRATION =================
            const tripTableExists = this.db!.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='trips'").get();
            if (tripTableExists) {
              console.log('[DB] Migrating trips table...');
              this.db!.prepare('ALTER TABLE trips RENAME TO trips_old').run();

              // Create new trips table with STRICT constraints
              this.db!.prepare(`
                  CREATE TABLE trips (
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
                    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'confirmed', 'dispatched', 'in_progress', 'completed', 'closed', 'cancelled')),
                    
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
                  )
              `).run();

              // Cleanup bad data before copy
              this.db!.prepare(`UPDATE trips_old SET cargo_weight_tons = 0 WHERE cargo_weight_tons < 0`).run();
              this.db!.prepare(`UPDATE trips_old SET freight_revenue = 0 WHERE freight_revenue < 0`).run();
              this.db!.prepare(`UPDATE trips_old SET total_revenue = 0 WHERE total_revenue < 0`).run();
              // Prevent odometer constraint failure (set end to null if invalid)
              this.db!.prepare(`UPDATE trips_old SET end_odometer = NULL WHERE end_odometer < start_odometer`).run();

              // Explicit Column Copy
              const tripCols = 'id, trip_code, vehicle_id, driver_id, route_id, customer_id, departure_date, planned_arrival_date, actual_departure_time, actual_arrival_time, start_odometer, end_odometer, actual_distance_km, cargo_description, cargo_weight_tons, cargo_cbm, freight_revenue, additional_charges, total_revenue, status, confirmed_at, confirmed_by, closed_at, closed_by, cancelled_at, dispatched_at, dispatched_by, notes, is_deleted, created_at, updated_at';
              this.db!.prepare(`INSERT INTO trips (${tripCols}) SELECT ${tripCols} FROM trips_old`).run();

              // Recreate Indexes
              this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status) WHERE is_deleted = 0').run();
              this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_trips_date ON trips(departure_date) WHERE is_deleted = 0').run();
              this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_trips_vehicle ON trips(vehicle_id) WHERE is_deleted = 0').run();
              this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_trips_driver ON trips(driver_id) WHERE is_deleted = 0').run();
              this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_trips_deleted ON trips(is_deleted)').run();

              // New Performance Indexes
              this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_trips_customer ON trips(customer_id) WHERE is_deleted = 0').run();
              this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_trips_route ON trips(route_id) WHERE is_deleted = 0').run();
              this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_trips_composite_report ON trips(vehicle_id, status, departure_date) WHERE is_deleted = 0').run();

              // Trigger
              this.db!.prepare(`CREATE TRIGGER IF NOT EXISTS trips_updated_at AFTER UPDATE ON trips FOR EACH ROW BEGIN UPDATE trips SET updated_at = datetime('now') WHERE id = NEW.id; END;`).run();

              this.db!.prepare('DROP TABLE trips_old').run();
            }

            // Expenses Indexes (Table not recreated, just adding indexes)
            this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id) WHERE is_deleted = 0').run();
            this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_expenses_composite_vehicle_date ON expenses(vehicle_id, expense_date) WHERE is_deleted = 0').run();

            // ================= VEHICLES MIGRATION =================
            const vehicleTableExists = this.db!.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='vehicles'").get();
            if (vehicleTableExists) {
              console.log('[DB] Migrating vehicles table...');
              this.db!.prepare('ALTER TABLE vehicles RENAME TO vehicles_old').run();

              this.db!.prepare(`
                  CREATE TABLE vehicles (
                    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
                    vehicle_code TEXT NOT NULL UNIQUE,
                    license_plate TEXT NOT NULL UNIQUE,
                    vehicle_type TEXT NOT NULL,
                    brand TEXT,
                    model TEXT,
                    year_manufactured INTEGER CHECK(year_manufactured >= 1900 AND year_manufactured <= 2100),
                    capacity_tons REAL CHECK(capacity_tons >= 0),
                    capacity_cbm REAL CHECK(capacity_cbm >= 0),
                    fuel_type TEXT DEFAULT 'diesel',
                    fuel_consumption_per_100km REAL CHECK(fuel_consumption_per_100km >= 0),
                    current_odometer INTEGER DEFAULT 0 CHECK(current_odometer >= 0),
                    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'maintenance', 'inactive')),
                    status_label TEXT,
                    purchase_date TEXT,
                    purchase_price REAL CHECK(purchase_price >= 0),
                    
                    engine_number TEXT,
                    chassis_number TEXT,
                    usage_limit_years TEXT,
                    insurance_purchase_date TEXT,
                    insurance_expiry_date TEXT,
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
                  )
              `).run();

              // Cleanup
              this.db!.prepare(`UPDATE vehicles_old SET capacity_tons = 0 WHERE capacity_tons < 0`).run();

              // Explicit Column Copy (Handle ad-hoc columns from previous migrations)
              // We select specifically the columns we defined in the new table.
              // If old table is missing a column (e.g. insurance_civil_expiry if v6 didn't run?), we rely on 'ALTER TABLE RENAME' preserving it?
              // No, if v6 didn't run, 'SELECT insurance_civil_expiry' will fail.
              // We must verify column existence in vehicles_old or just use DEFAULT NULLs.
              // However, since we define 'insurance_civil_expiry' in new table, we want data.
              // Pragma check on vehicles_old:
              const oldCols = this.db!.pragma('table_info(vehicles_old)') as { name: string }[];
              const oldColNames = oldCols.map(c => c.name);

              // Helper to generate safe SELECT list
              const targets = ['id', 'vehicle_code', 'license_plate', 'vehicle_type', 'brand', 'model', 'year_manufactured', 'capacity_tons', 'capacity_cbm', 'fuel_type', 'fuel_consumption_per_100km', 'current_odometer', 'status', 'status_label', 'purchase_date', 'purchase_price', 'engine_number', 'chassis_number', 'usage_limit_years', 'insurance_purchase_date', 'insurance_expiry_date', 'insurance_civil_expiry', 'insurance_body_expiry', 'insurance_cost', 'registration_cycle', 'registration_date', 'registration_expiry_date', 'registration_cost', 'current_location', 'notes', 'is_deleted', 'created_at', 'updated_at'];

              const selectList = targets.map(col => oldColNames.includes(col) ? col : 'NULL').join(', ');
              const insertList = targets.join(', ');

              this.db!.prepare(`INSERT INTO vehicles (${insertList}) SELECT ${selectList} FROM vehicles_old`).run();
              this.db!.prepare('DROP TABLE vehicles_old').run();
            }

            // ================= EXPENSES INDEXES =================
            this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id) WHERE is_deleted = 0').run();
            this.db!.prepare('CREATE INDEX IF NOT EXISTS idx_expenses_composite_vehicle_date ON expenses(vehicle_id, expense_date) WHERE is_deleted = 0').run();

            // Complete
            this.db!.prepare('INSERT INTO schema_version (version) VALUES (2)').run();
            this.db!.prepare('PRAGMA foreign_keys = ON').run();
          });

          migrate();
          console.log('[DB] Migration v2 successful');
        } catch (err) {
          console.error('[DB] Migration v2 failed:', err);
        }
      }
    } // end if (currentVersion < 2)

    // Migration v3: LogisViet Upgrade (transport_orders + state machine triggers)
    // Re-check version after v2 to get latest
    const v3VersionRow = this.db.prepare('SELECT version FROM schema_version ORDER BY version DESC LIMIT 1').get() as { version: number } | undefined;
    const v3Version = v3VersionRow?.version || 0;

    if (this.db && v3Version < 3) {
      console.log('[DB] Migrating to version 3: LogisViet Upgrade...');
      try {
        // Read migration SQL
        const migrationPath = path.join(__dirname, 'database', 'migrations', '002-logisviet-upgrade.sql');
        let migrationSQL: string | null = null;

        // Try multiple paths (dev vs packaged)
        const possiblePaths = [
          migrationPath,
          path.join(__dirname, 'migrations', '002-logisviet-upgrade.sql'),
          path.resolve(process.cwd(), 'electron', 'database', 'migrations', '002-logisviet-upgrade.sql'),
        ];

        for (const p of possiblePaths) {
          if (fs.existsSync(p)) {
            migrationSQL = fs.readFileSync(p, 'utf-8');
            console.log('[DB] Found migration file at:', p);
            break;
          }
        }

        if (migrationSQL) {
          this.db.exec(migrationSQL);
          // Update version to 3
          this.db.prepare('INSERT OR REPLACE INTO schema_version (version) VALUES (3)').run();
          console.log('[DB] Migration v3 (LogisViet) successful');
        } else {
          // If migration file not found, create the table inline
          console.log('[DB] Migration file not found, creating transport_orders inline...');
          this.db.exec(`
            CREATE TABLE IF NOT EXISTS transport_orders (
              id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
              order_code TEXT NOT NULL UNIQUE,
              customer_id TEXT NOT NULL,
              order_date TEXT NOT NULL,
              expected_delivery_date TEXT,
              pickup_address TEXT,
              delivery_address TEXT,
              cargo_description TEXT,
              cargo_weight_tons REAL CHECK(cargo_weight_tons >= 0),
              cargo_cbm REAL CHECK(cargo_cbm >= 0),
              total_value REAL DEFAULT 0 CHECK(total_value >= 0),
              status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','confirmed','in_progress','completed','cancelled')),
              priority TEXT DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
              notes TEXT,
              confirmed_at TEXT,
              confirmed_by TEXT,
              completed_at TEXT,
              cancelled_at TEXT,
              is_deleted INTEGER NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              updated_at TEXT NOT NULL DEFAULT (datetime('now')),
              FOREIGN KEY (customer_id) REFERENCES customers(id),
              CHECK(expected_delivery_date IS NULL OR expected_delivery_date >= order_date)
            );
            CREATE INDEX IF NOT EXISTS idx_transport_orders_status ON transport_orders(status) WHERE is_deleted = 0;
            CREATE INDEX IF NOT EXISTS idx_transport_orders_customer ON transport_orders(customer_id) WHERE is_deleted = 0;
            CREATE INDEX IF NOT EXISTS idx_transport_orders_date ON transport_orders(order_date) WHERE is_deleted = 0;
          `);
          this.db.prepare('INSERT OR REPLACE INTO schema_version (version) VALUES (3)').run();
          console.log('[DB] Migration v3 inline successful');
        }
      } catch (err) {
        console.error('[DB] Migration v3 failed:', err);
      }
    }

    // Migration v4: Financial Controls + Audit Logging + Missing Indexes
    const v4VersionRow = this.db.prepare('SELECT version FROM schema_version ORDER BY version DESC LIMIT 1').get() as { version: number } | undefined;
    const v4Version = v4VersionRow?.version || 0;

    if (this.db && v4Version < 4) {
      console.log('[DB] Migrating to version 4: Financial Controls + Audit Logging...');
      try {
        const migrateV4 = this.db.transaction(() => {
          // 4.0 Pre-requisite tables
          this.db!.exec(`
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
          `);

          // 4.1 Financial safety triggers
          this.db!.exec(`
            -- Prevent modifications to CLOSED trips
            CREATE TRIGGER IF NOT EXISTS prevent_closed_trip_update
            BEFORE UPDATE ON trips
            FOR EACH ROW
            WHEN OLD.status = 'closed' AND NEW.status = 'closed'
            BEGIN
              SELECT RAISE(ABORT, 'BLOCKED: Không thể sửa chuyến đã Khóa Sổ.');
            END;

            -- Prevent modifications to CONFIRMED expenses  
            CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_update
            BEFORE UPDATE ON expenses
            FOR EACH ROW
            WHEN OLD.status = 'confirmed' AND NEW.status = 'confirmed'
            BEGIN
              SELECT RAISE(ABORT, 'BLOCKED: Không thể sửa chi phí đã Xác Nhận.');
            END;

            -- Prevent deletion of confirmed expenses
            CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_delete
            BEFORE UPDATE ON expenses
            FOR EACH ROW
            WHEN OLD.status = 'confirmed' AND NEW.is_deleted = 1 AND OLD.is_deleted = 0
            BEGIN
              SELECT RAISE(ABORT, 'BLOCKED: Không thể xóa chi phí đã Xác Nhận.');
            END;

            -- Prevent deletion of closed trips
            CREATE TRIGGER IF NOT EXISTS prevent_closed_trip_delete
            BEFORE UPDATE ON trips
            FOR EACH ROW
            WHEN OLD.status = 'closed' AND NEW.is_deleted = 1 AND OLD.is_deleted = 0
            BEGIN
              SELECT RAISE(ABORT, 'BLOCKED: Không thể xóa chuyến đã Khóa Sổ.');
            END;
          `);

          // 4.2 Audit logging triggers
          this.db!.exec(`
            -- Trip status change audit
            CREATE TRIGGER IF NOT EXISTS trip_status_change_audit
            AFTER UPDATE ON trips
            FOR EACH ROW
            WHEN OLD.status != NEW.status
            BEGIN
              INSERT INTO trip_audit_log (trip_id, trip_code, action, old_values, new_values, created_at)
              VALUES (
                NEW.id, NEW.trip_code, 'STATUS_CHANGE',
                json_object('status', OLD.status, 'total_revenue', OLD.total_revenue),
                json_object('status', NEW.status, 'total_revenue', NEW.total_revenue),
                datetime('now')
              );
            END;

            -- Expense financial mutation audit
            CREATE TRIGGER IF NOT EXISTS expense_mutation_audit
            AFTER UPDATE ON expenses
            FOR EACH ROW
            WHEN OLD.amount != NEW.amount OR OLD.status != NEW.status
            BEGIN
              INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data, created_at)
              VALUES (
                'expenses', NEW.id,
                CASE WHEN OLD.status != NEW.status THEN 'STATUS_CHANGE' ELSE 'AMOUNT_CHANGE' END,
                json_object('amount', OLD.amount, 'status', OLD.status),
                json_object('amount', NEW.amount, 'status', NEW.status),
                datetime('now')
              );
            END;

            -- Expense create audit
            CREATE TRIGGER IF NOT EXISTS expense_create_audit
            AFTER INSERT ON expenses
            BEGIN
              INSERT INTO audit_logs (table_name, record_id, action, new_data, created_at)
              VALUES (
                'expenses', NEW.id, 'CREATE',
                json_object('expense_code', NEW.expense_code, 'amount', NEW.amount, 'category_id', NEW.category_id),
                datetime('now')
              );
            END;

            -- Trip create audit
            CREATE TRIGGER IF NOT EXISTS trip_create_audit
            AFTER INSERT ON trips
            BEGIN
              INSERT INTO trip_audit_log (trip_id, trip_code, action, new_values, created_at)
              VALUES (
                NEW.id, NEW.trip_code, 'CREATE',
                json_object('status', NEW.status, 'total_revenue', NEW.total_revenue, 'vehicle_id', NEW.vehicle_id),
                datetime('now')
              );
            END;
          `);

          // 4.3 Allocation total check
          this.db!.exec(`
            CREATE TRIGGER IF NOT EXISTS check_allocation_total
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
          `);

          // 4.4 Missing indexes
          this.db!.exec(`
            CREATE INDEX IF NOT EXISTS idx_expenses_vehicle ON expenses(vehicle_id) WHERE is_deleted = 0;
            CREATE INDEX IF NOT EXISTS idx_expenses_driver ON expenses(driver_id) WHERE is_deleted = 0;
            CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status) WHERE is_deleted = 0;
            CREATE INDEX IF NOT EXISTS idx_expenses_composite_report ON expenses(category_id, expense_date, status) WHERE is_deleted = 0;
            CREATE INDEX IF NOT EXISTS idx_maintenance_scheduled ON maintenance_orders(scheduled_date, status) WHERE is_deleted = 0;
          `);

          // 4.5 VN Code Prefix Migration & Normalization
          // Handles English prefixes, noise (dashes), and digit padding
          const simpleConfigs = [
            { table: 'vehicles', col: 'vehicle_code', prefix: 'XE', digits: 4, old: /^(VEH|V|XE)[-_]?/i },
            { table: 'drivers', col: 'driver_code', prefix: 'TX', digits: 4, old: /^(DRV|D|TX)[-_]?/i },
            { table: 'customers', col: 'customer_code', prefix: 'KH', digits: 4, old: /^(CUST|CUS|KH)[-_]?/i },
            { table: 'routes', col: 'route_code', prefix: 'TD', digits: 4, old: /^(RT|RTE|TD)[-_]?/i },
          ];

          const dateConfigs = [
            { table: 'trips', col: 'trip_code', prefix: 'CD', digits: 3, old: /^(TRIP|TRP|CH|CD)[-_]?/i },
            { table: 'expenses', col: 'expense_code', prefix: 'CP', digits: 3, old: /^(EXP|CP)[-_]?/i },
            { table: 'maintenance_orders', col: 'order_code', prefix: 'BT', digits: 3, old: /^(MO|MNT|MAINT|BT)[-_]?/i },
          ];

          // Process Simple Codes (Prefix + 4 digits = 6 chars)
          for (const m of simpleConfigs) {
            const rows = this.db!.prepare(`SELECT id, ${m.col} FROM ${m.table}`).all() as any[];
            for (const row of rows) {
              const oldCode = row[m.col];
              if (!oldCode) continue;

              const numericPart = oldCode.replace(m.old, '').replace(/\D/g, '');
              if (!numericPart) continue;

              const newCode = `${m.prefix}${numericPart.padStart(m.digits, '0')}`;
              if (newCode !== oldCode) {
                this.db!.prepare(`UPDATE ${m.table} SET ${m.col} = ? WHERE id = ?`).run(newCode, row.id);
              }
            }
          }

          // Process Date Codes (Prefix + YYMM + 3 digits = 9 chars)
          const currentYYMM = new Date().toISOString().slice(2, 4) + new Date().toISOString().slice(5, 7);
          for (const m of dateConfigs) {
            const rows = this.db!.prepare(`SELECT id, ${m.col} FROM ${m.table}`).all() as any[];
            for (const row of rows) {
              const oldCode = row[m.col];
              if (!oldCode) continue;

              const clean = oldCode.replace(m.old, '').replace(/\D/g, '');
              if (!clean) continue;

              let newCode: string;
              if (clean.length >= 7) {
                // Already has date (e.g., 2603001)
                newCode = `${m.prefix}${clean.slice(0, 4)}${clean.slice(4).padStart(m.digits, '0')}`;
              } else {
                newCode = `${m.prefix}${currentYYMM}${clean.padStart(m.digits, '0')}`;
              }

              if (newCode !== oldCode) {
                this.db!.prepare(`UPDATE ${m.table} SET ${m.col} = ? WHERE id = ?`).run(newCode, row.id);
              }
            }
          }

          // Update trip_audit_log references to match new 9-char CD format
          this.db!.exec(`
            UPDATE trip_audit_log 
            SET trip_code = 'CD' || SUBSTR(REPLACE(REPLACE(trip_code, '-', ''), 'TRIP', ''), -7)
            WHERE trip_code LIKE 'TRP%' OR trip_code LIKE 'TRIP%' OR trip_code LIKE 'CH%';
          `);



          // Update version
          this.db!.prepare('INSERT OR REPLACE INTO schema_version (version) VALUES (4)').run();
        });

        migrateV4();
        console.log('[DB] Migration v4 (Financial Controls) successful');
      } catch (err) {
        console.error('[DB] Migration v4 failed:', err);
      }
    }

    // Migration v5: Inventory Pipeline Upgrade
    const v5VersionRow = this.db.prepare('SELECT version FROM schema_version ORDER BY version DESC LIMIT 1').get() as { version: number } | undefined;
    const v5Version = v5VersionRow?.version || 0;

    if (this.db && v5Version < 5) {
      console.log('[DB] Migrating to version 5: Inventory Pipeline...');
      try {
        const migrateV5 = this.db.transaction(() => {
          this.db!.exec(`
            -- Drop old tables if they exist with incompatible schemas
            DROP TABLE IF EXISTS tire_installations;
            DROP TABLE IF EXISTS tires;
            DROP TABLE IF EXISTS inventory_items;

            CREATE TABLE IF NOT EXISTS inventory_items (
              id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
              item_code TEXT NOT NULL UNIQUE,
              name TEXT NOT NULL,
              category TEXT NOT NULL,
              unit TEXT NOT NULL,
              min_stock_level REAL DEFAULT 0,
              current_stock REAL DEFAULT 0,
              average_cost REAL DEFAULT 0,
              total_value REAL DEFAULT 0,
              location TEXT,
              notes TEXT,
              is_deleted INTEGER NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
            CREATE INDEX IF NOT EXISTS idx_inventory_items_code ON inventory_items(item_code);
            CREATE INDEX IF NOT EXISTS idx_inventory_items_cat ON inventory_items(category) WHERE is_deleted = 0;

            CREATE TABLE IF NOT EXISTS tires (
              id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
              item_id TEXT NOT NULL,
              serial_number TEXT NOT NULL UNIQUE,
              brand TEXT,
              size TEXT,
              current_status TEXT NOT NULL DEFAULT 'IN_STOCK' CHECK(current_status IN ('IN_STOCK', 'INSTALLED', 'AT_REPAIR', 'SCRAPPED')),
              current_vehicle_id TEXT,
              installed_position TEXT,
              total_km_run INTEGER DEFAULT 0,
              purchase_date TEXT,
              notes TEXT,
              is_deleted INTEGER NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              updated_at TEXT NOT NULL DEFAULT (datetime('now')),
              FOREIGN KEY (item_id) REFERENCES inventory_items(id),
              FOREIGN KEY (current_vehicle_id) REFERENCES vehicles(id)
            );
            CREATE INDEX IF NOT EXISTS idx_tires_serial ON tires(serial_number);
            CREATE INDEX IF NOT EXISTS idx_tires_status ON tires(current_status) WHERE is_deleted = 0;
            CREATE INDEX IF NOT EXISTS idx_tires_vehicle ON tires(current_vehicle_id) WHERE is_deleted = 0;

            CREATE TABLE IF NOT EXISTS purchase_orders (
              id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
              po_code TEXT NOT NULL UNIQUE,
              vendor_name TEXT,
              order_date TEXT NOT NULL,
              expected_date TEXT,
              total_amount REAL DEFAULT 0,
              status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'completed', 'cancelled')),
              notes TEXT,
              is_deleted INTEGER NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
            CREATE INDEX IF NOT EXISTS idx_po_code ON purchase_orders(po_code) WHERE is_deleted = 0;

            CREATE TABLE IF NOT EXISTS inventory_transactions (
              id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
              transaction_code TEXT NOT NULL UNIQUE,
              transaction_date TEXT NOT NULL,
              type TEXT NOT NULL CHECK(type IN ('IN_NEW', 'IN_RETURN', 'OUT_INSTALL', 'OUT_REPAIR', 'OUT_SCRAP', 'ADJUSTMENT')),
              item_id TEXT NOT NULL,
              quantity REAL NOT NULL,
              unit_price REAL DEFAULT 0,
              total_price REAL DEFAULT 0,
              reference_id TEXT,
              notes TEXT,
              is_deleted INTEGER NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              FOREIGN KEY (item_id) REFERENCES inventory_items(id)
            );
            CREATE INDEX IF NOT EXISTS idx_inv_trans_item ON inventory_transactions(item_id) WHERE is_deleted = 0;
            CREATE INDEX IF NOT EXISTS idx_inv_trans_type ON inventory_transactions(type) WHERE is_deleted = 0;
            CREATE INDEX IF NOT EXISTS idx_inv_trans_date ON inventory_transactions(transaction_date) WHERE is_deleted = 0;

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

            INSERT OR REPLACE INTO schema_version (version) VALUES (5);
          `);
        });

        migrateV5();
        console.log('[DB] Migration v5 (Inventory Pipeline) successful');
      } catch (err) {
        console.error('[DB] Migration v5 failed:', err);
      }
    }

    // ==================== MIGRATION V6: DATA INTEGRITY CLEANUP ====================
    if (currentVersion < 6) {
      try {
        const migrateV6 = this.db.transaction(() => {
          // 1) Huy bỏ tạm thời các trigger ngăn cản việc sửa đổi trạng thái
          this.db!.exec(`
            DROP TRIGGER IF EXISTS prevent_confirmed_expense_update;
            DROP TRIGGER IF EXISTS prevent_confirmed_expense_missing_vehicle;
            DROP TRIGGER IF EXISTS prevent_confirmed_expense_missing_driver;
          `);

          // 2) Sửa dữ liệu cũ vi phạm quy tắc nghiệp vụ
          // Chi phí đã xác nhận nhưng THIẾU thông tin bắt buộc
          // → Huỷ xác nhận (revert về pending) để user bổ sung
          this.db!.exec(`
            -- Chi phí Nhiên liệu/Cầu đường/Bảo trì đã confirmed mà KHÔNG có vehicle_id
            UPDATE expenses
            SET status = 'pending',
                updated_at = datetime('now')
            WHERE status = 'confirmed'
              AND (vehicle_id IS NULL OR vehicle_id = '')
              AND category_id IN (
                SELECT id FROM expense_categories 
                WHERE category_type IN ('fuel', 'toll', 'maintenance')
              );

            -- Chi phí Nhân công/Lương đã confirmed mà KHÔNG có driver_id
            UPDATE expenses
            SET status = 'pending',
                updated_at = datetime('now')
            WHERE status = 'confirmed'
              AND (driver_id IS NULL OR driver_id = '')
              AND category_id IN (
                SELECT id FROM expense_categories 
                WHERE category_type IN ('labor')
              );
          `);

          // 3) Thiết lập lại các trigger bảo vệ (Re-create triggers)
          this.db!.exec(`
            -- Prevent modifications to CONFIRMED expenses  
            CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_update
            BEFORE UPDATE ON expenses
            FOR EACH ROW
            WHEN OLD.status = 'confirmed' AND NEW.status = 'confirmed'
            BEGIN
              SELECT RAISE(ABORT, 'BLOCKED: Không thể sửa chi phí đã Xác Nhận. Vui lòng chuyển về Nháp trước.');
            END;

            -- Prevent confirmed expense missing vehicle
            CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_missing_vehicle
            BEFORE UPDATE ON expenses
            FOR EACH ROW
            WHEN NEW.status = 'confirmed' AND NEW.vehicle_id IS NULL
            AND (SELECT category_type FROM expense_categories WHERE id = NEW.category_id) IN ('fuel', 'toll', 'maintenance')
            BEGIN
              SELECT RAISE(ABORT, 'BLOCKED: Các chi phí Nhiên liệu, Cầu đường, Bảo trì bắt buộc phải gắn với Biển Số Xe.');
            END;

            -- Prevent confirmed expense missing driver
            CREATE TRIGGER IF NOT EXISTS prevent_confirmed_expense_missing_driver
            BEFORE UPDATE ON expenses
            FOR EACH ROW
            WHEN NEW.status = 'confirmed' AND NEW.driver_id IS NULL
            AND (SELECT category_type FROM expense_categories WHERE id = NEW.category_id) IN ('labor')
            BEGIN
              SELECT RAISE(ABORT, 'BLOCKED: Chi phí Lương / Nhân công bắt buộc phải gắn với Tài Xế.');
            END;

            INSERT OR REPLACE INTO schema_version (version) VALUES (6);
          `);
        });

        migrateV6();
        
        // Log how many records were affected
        const affectedVehicle = this.db.prepare(`
          SELECT COUNT(*) as count FROM expenses 
          WHERE status = 'pending' 
            AND (vehicle_id IS NULL OR vehicle_id = '')
            AND category_id IN (SELECT id FROM expense_categories WHERE category_type IN ('fuel', 'toll', 'maintenance'))
        `).get() as any;
        
        const affectedDriver = this.db.prepare(`
          SELECT COUNT(*) as count FROM expenses 
          WHERE status = 'pending' 
            AND (driver_id IS NULL OR driver_id = '')
            AND category_id IN (SELECT id FROM expense_categories WHERE category_type IN ('labor'))
        `).get() as any;
        
        console.log(`[DB] Migration v6 (Data Integrity Cleanup) successful`);
        console.log(`[DB]   → Chi phí thiếu Số Xe đã được huỷ xác nhận: ${affectedVehicle?.count || 0}`);
        console.log(`[DB]   → Chi phí thiếu Tài Xế đã được huỷ xác nhận: ${affectedDriver?.count || 0}`);
      } catch (err) {
        console.error('[DB] Migration v6 failed:', err);
      }
    }
  }

  /**
   * Seed production database if empty
   */
  private seedIfEmpty(): void {
    if (!this.db) return;

    try {
      const vehicleCount = (this.db.prepare('SELECT COUNT(*) as count FROM vehicles').get() as any)?.count || 0;

      if (vehicleCount > 0) {
        console.log('[DB] Database already has data, skipping seed');
        return;
      }

      console.log('[DB] Seeding production database with initial data...');

      // Helper functions for seeding
      let seed = 12345;
      const random = () => {
        const x = Math.sin(seed++) * 10000;
        return x - Math.floor(x);
      };
      const randInt = (min: number, max: number) => Math.floor(random() * (max - min + 1)) + min;
      const randItem = (arr: any[]) => arr[randInt(0, arr.length - 1)];

      // Seed data
      const companyNames = ['Sài Gòn', 'Tây Ninh', 'Bà Rịa', 'Long An', 'Vũng Tàu'];
      const vehicleTypes = ['Xe Tải', 'Container', 'Xe Ben'];
      const brands = ['Hino', 'Isuzu', 'Hyundai'];
      const provinces = ['79', '30', '43', '77', '47', '52', '51', '36', '29', '59', '70', '63'];
      const cargos = ['Thép cuộn', 'Gạo xuất khẩu', 'Xi măng', 'Nông sản', 'Máy móc thiết bị', 'Vải', 'Nhựa đường'];
      const vendorNames = ['Trung Tâm Bảo Trì XYZ', 'Garage Hoàng Phát', 'Dịch Vụ Sửa Chữa ABC', 'Xưởng Máy Sài Gòn', 'Trạm Bảo Dưỡng Quốc Tế'];
      const maintenanceTypes = ['định kỳ', 'sửa chữa', 'kiểm tra', 'nâng cấp', 'thay phụ tùng'];

      // Create default user if not exists
      try {
        this.db.prepare(`
          INSERT INTO users (id, email, password_hash, full_name, role, status)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run('user_admin', 'admin@fleetpro.local', '$2a$10$5G1K.JzyZSxpPX7cL4QtYuQu3u1SgK/dJVakBOKlQH2245NYF..J.', 'Admin', 'admin', 'active');
      } catch (e) {
        // User already exists
      }

      // Seed vehicles
      const vehicleIds: string[] = [];
      for (let i = 1; i <= 15; i++) {
        const id = `veh_${i}`;
        vehicleIds.push(id);
        this.db.prepare(`
          INSERT INTO vehicles (id, vehicle_code, license_plate, vehicle_type, brand, current_odometer, status)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(id, `XE${String(i).padStart(5, '0')}`, `79${['A', 'B', 'C', 'D', 'H', 'K'][i % 6]}-${10000 + i}`, randItem(vehicleTypes), randItem(brands), randInt(20000, 120000), i > 12 ? 'maintenance' : 'active');
      }

      // Seed drivers
      const driverIds: string[] = [];
      for (let i = 1; i <= 15; i++) {
        const id = `drv_${i}`;
        driverIds.push(id);
        this.db.prepare(`
          INSERT INTO drivers (id, driver_code, full_name, license_number, phone, status, assigned_vehicle_id)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(id, `TX${String(i).padStart(5, '0')}`, `Tài xế ${i}`, `${12345 + i}`, `090${1000000 + i}`, i > 13 ? 'on_leave' : 'active', i <= 10 ? vehicleIds[i - 1] : null);
      }

      // Seed customers
      const customerIds: string[] = [];
      for (let i = 1; i <= 10; i++) {
        const id = `cust_${i}`;
        customerIds.push(id);
        this.db.prepare(`
          INSERT INTO customers (id, customer_code, customer_name, customer_type, address, credit_limit, phone, payment_terms)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, `KH${String(i).padStart(5, '0')}`, `Khách hàng ${i}`, 'business', `KCN VSIP ${i}`, randInt(10, 500) * 1000000, `090${1000000 + i}`, 30);
      }

      // Seed routes
      const routeIds: string[] = [];
      for (let i = 1; i <= 10; i++) {
        const id = `rt_${i}`;
        routeIds.push(id);
        this.db.prepare(`
          INSERT INTO routes (id, route_code, route_name, origin, destination, distance_km, standard_freight_rate)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(id, `TD${String(i).padStart(5, '0')}`, `Tuyến ${i}`, 'HCM', `Tỉnh ${i}`, randInt(50, 400), randInt(1, 5) * 1000000);
      }

      // Seed expense categories (schema already has INSERT OR IGNORE, just verify)
      const catIds: string[] = ['cat_fuel', 'cat_toll', 'cat_loading', 'cat_salary', 'cat_maintenance', 'cat_insurance', 'cat_other'];

      // Seed trips & expenses (50 trips, 50 expenses)
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 60);

      let tripCount = 0;
      for (let i = 1; i <= 50; i++) {
        try {
          const tripDate = new Date(startDate);
          tripDate.setDate(tripDate.getDate() + randInt(0, 60));

          this.db.prepare(`
            INSERT INTO trips (id, trip_code, vehicle_id, driver_id, route_id, customer_id, departure_date, status, total_revenue, freight_revenue, cargo_description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            `trip_${i}`,
            `CD${String(startDate.getFullYear()).slice(-2)}${String(startDate.getMonth() + 1).padStart(2, '0')}${String(i).padStart(4, '0')}`,  // CDYYMMxxxx
            randItem(vehicleIds),
            randItem(driverIds),
            randItem(routeIds),
            randItem(customerIds),
            tripDate.toISOString().split('T')[0],
            i > 55 ? 'draft' : i > 50 ? 'confirmed' : 'completed',
            randInt(2, 10) * 1000000,
            randInt(2, 10) * 1000000,
            `${randItem(cargos)}`
          );
          tripCount++;

          // Seed expenses for trip (one expense per trip)
          if (catIds.length > 0) {
            this.db.prepare(`
              INSERT INTO expenses (id, expense_code, expense_date, category_id, trip_id, amount, description, status)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
              `exp_${i}`,
              `CP${String(startDate.getFullYear()).slice(-2)}${String(startDate.getMonth() + 1).padStart(2, '0')}${String(i).padStart(4, '0')}`,  // CPYYMMxxxx
              tripDate.toISOString().split('T')[0],
              randItem(catIds),
              `trip_${i}`,
              randInt(1, 5) * 100000,
              'Chi phí chuyến đi',
              'confirmed'
            );
          }
        } catch (e) {
          console.error(`[DB] Trip ${i} seed error:`, e instanceof Error ? e.message : String(e));
        }
      }
      console.log(`[DB] Seeded ${tripCount} trips`);

      // Seed maintenance orders (40 orders)
      let maintCount = 0;
      for (let i = 1; i <= 40; i++) {
        try {
          const schedDate = new Date();
          schedDate.setDate(schedDate.getDate() + randInt(-30, 60));

          const startDate2 = i > 10 ? new Date(schedDate.getTime() + randInt(0, 7) * 24 * 60 * 60 * 1000) : null;
          const endDate = (i <= 10 || i > 25) && startDate2 ? new Date(startDate2.getTime() + randInt(1, 7) * 24 * 60 * 60 * 1000) : null;

          this.db.prepare(`
            INSERT INTO maintenance_orders (
              id, order_code, vehicle_id, maintenance_type, description,
              scheduled_date, started_at, completed_at,
              labor_cost, parts_cost, total_cost, vendor_name, status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            `maint_${i}`,
            `BT${String(new Date().getFullYear()).slice(-2)}${String(new Date().getMonth() + 1).padStart(2, '0')}${String(i).padStart(4, '0')}`,  // BTYYMMxxxx
            randItem(vehicleIds),
            randItem(maintenanceTypes),
            `Bảo trì định kỳ`,
            schedDate.toISOString().split('T')[0],
            startDate2 ? startDate2.toISOString().split('T')[0] : null,
            endDate ? endDate.toISOString().split('T')[0] : null,
            randInt(500000, 5000000),
            randInt(500000, 8000000),
            randInt(1500000, 12000000),
            randItem(vendorNames),
            i <= 10 ? 'scheduled' : i <= 25 ? 'in_progress' : i <= 35 ? 'completed' : 'cancelled'
          );
          maintCount++;
        } catch (e) {
          console.error(`[DB] Maintenance ${i} seed error:`, e instanceof Error ? e.message : String(e));
        }
      }
      console.log(`[DB] Seeded ${maintCount} maintenance orders`);

      console.log('[DB] Seed completed successfully');
    } catch (err) {
      console.error('[DB] Seed error:', err);
    }
  }

  /**
   * Optimize database performance (VACUUM and ANALYZE)
   */
  public optimizeDatabase(): void {
    if (!this.db) return;
    try {
      console.log('[DB] Optimization started...');
      // ANALYZE gathers statistics for the query planner
      this.db.exec('ANALYZE');
      // VACUUM cleans up unused space (expensive write operation)
      // Only run VACUUM if app is not in the middle of heavy work
      // For now, we run it on init or manual request
      this.db.exec('VACUUM');
      console.log('[DB] Optimization completed successfully');
    } catch (err) {
      console.error('[DB] Optimization failed:', err);
    }
  }

  /**
   * Create daily backup
   */
  private createDailyBackup(): void {
    if (!fs.existsSync(this.dbPath)) {
      console.log('[DB] No existing database to backup');
      return;
    }

    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const fileName = `fleetpro_${today}.sqlite`;
    const backupPath = path.join(this.backupDir, fileName);

    // Only create backup if it doesn't exist for today
    if (!fs.existsSync(backupPath)) {
      console.log('[DB] Creating daily backup:', backupPath);
      fs.copyFileSync(this.dbPath, backupPath);

      // Clean old backups (keep last 30 days)
      this.cleanOldBackups(30);

      // Upload to Google Drive if connected
      this.uploadBackupAsync(backupPath, fileName);
    } else {
      console.log('[DB] Daily backup already exists for today');
    }
  }

  /**
   * Clean old backups
   */
  private cleanOldBackups(keepDays: number): void {
    const files = fs.readdirSync(this.backupDir);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - keepDays);

    files.forEach((file) => {
      if (!file.startsWith('fleetpro_') || !file.endsWith('.sqlite')) return;

      const filePath = path.join(this.backupDir, file);
      const stats = fs.statSync(filePath);

      if (stats.mtime < cutoffDate) {
        console.log('[DB] Deleting old backup:', file);
        fs.unlinkSync(filePath);
      }
    });
  }

  /**
   * Upload backup to Google Drive asynchronously
   */
  private async uploadBackupAsync(backupPath: string, fileName: string): Promise<void> {
    try {
      if (gDriveService.isConnected()) {
        console.log(`[DB] Uploading backup to Google Drive: ${fileName}`);
        await gDriveService.uploadFile(backupPath, fileName);
        console.log(`[DB] Backup uploaded to Google Drive successfully: ${fileName}`);
      }
    } catch (error) {
      console.error('[DB] Failed to upload backup to Google Drive:', error);
    }
  }

  /**
   * Create manual backup
   */
  public createManualBackup(name?: string): string {
    if (!fs.existsSync(this.dbPath)) {
      throw new Error('No database to backup');
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupName = name || `manual_${timestamp}`;
    const fileName = `${backupName}.sqlite`;
    const backupPath = path.join(this.backupDir, fileName);

    console.log('[DB] Creating manual backup:', backupPath);
    fs.copyFileSync(this.dbPath, backupPath);

    // Upload to Google Drive if connected
    this.uploadBackupAsync(backupPath, fileName);

    return backupPath;
  }

  /**
   * Restore from backup
   */
  public restoreFromBackup(backupPath: string): void {
    if (!fs.existsSync(backupPath)) {
      throw new Error('Backup file not found');
    }

    // Close current database
    if (this.db) {
      this.db.close();
      this.db = null;
    }

    // Create safety backup before restore
    const safetyBackup = path.join(this.backupDir, `before_restore_${Date.now()}.sqlite`);
    if (fs.existsSync(this.dbPath)) {
      fs.copyFileSync(this.dbPath, safetyBackup);
    }

    // Restore
    console.log('[DB] Restoring from backup:', backupPath);
    fs.copyFileSync(backupPath, this.dbPath);

    // Reinitialize
    this.initialize();
  }

  /**
   * Get database instance
   */
  public getDatabase(): Database.Database {
    if (!this.db) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return this.db;
  }

  /**
   * Close database connection
   */
  public close(): void {
    if (this.db) {
      console.log('[DB] Closing database');
      this.db.close();
      this.db = null;
    }
  }

  /**
   * Purge all business data (admin reset).
   * Creates a safety backup before purging.
   * Preserves: users, schema_version, company_settings, expense_categories
   */
  public purgeAllData(): { backupPath: string; deletedCounts: Record<string, number> } {
    if (!this.db) throw new Error('Database not initialized');

    // Safety backup first
    const backupPath = this.createManualBackup(`before_purge_${Date.now()}`);
    console.log('[DB] Safety backup created before purge:', backupPath);

    const tablesToPurge = [
      'trip_audit_log',
      'audit_logs',
      'expense_allocations',
      'expenses',
      'maintenance_orders',
      'transport_orders',
      'trips',
      'customers',
      'routes',
      'drivers',
      'vehicles',
      'accounting_periods',
    ];

    const deletedCounts: Record<string, number> = {};

    const doPurge = this.db.transaction(() => {
      // Temporarily disable FK checks so delete order doesn't matter
      this.db!.pragma('foreign_keys = OFF');

      for (const table of tablesToPurge) {
        try {
          const result = this.db!.prepare(`DELETE FROM ${table}`).run();
          deletedCounts[table] = result.changes;
          console.log(`[DB] Purged ${table}: ${result.changes} rows`);
        } catch (err) {
          console.error(`[DB] Error purging ${table}:`, err);
          deletedCounts[table] = -1;
        }
      }

      // Re-enable FK checks
      this.db!.pragma('foreign_keys = ON');
    });

    doPurge();
    console.log('[DB] All data purged successfully');

    return { backupPath, deletedCounts };
  }

  /**
   * Execute a query (for testing/debugging)
   */
  public query<T = any>(sql: string, params: any[] = []): T[] {
    if (!this.db) throw new Error('Database not initialized');
    return this.db.prepare(sql).all(...params) as T[];
  }

  /**
   * Execute a single row query
   */
  public queryOne<T = any>(sql: string, params: any[] = []): T | undefined {
    if (!this.db) throw new Error('Database not initialized');
    return this.db.prepare(sql).get(...params) as T | undefined;
  }

  /**
   * Execute an insert/update/delete
   */
  public execute(sql: string, params: any[] = []): Database.RunResult {
    if (!this.db) throw new Error('Database not initialized');
    return this.db.prepare(sql).run(...params);
  }

  /**
   * Begin transaction
   */
  public transaction<T>(fn: () => T): T {
    if (!this.db) throw new Error('Database not initialized');
    const txn = this.db.transaction(fn);
    return txn();
  }

  /**
   * Get database statistics
   */
  public getStats(): {
    path: string;
    size: number;
    tables: number;
    records: { [table: string]: number };
  } {
    if (!this.db) throw new Error('Database not initialized');

    const stats = fs.statSync(this.dbPath);
    const tables = this.query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    );

    const records: { [table: string]: number } = {};
    tables.forEach((table) => {
      const count = this.queryOne<{ count: number }>(`SELECT COUNT(*) as count FROM ${table.name}`);
      records[table.name] = count?.count || 0;
    });

    return {
      path: this.dbPath,
      size: stats.size,
      tables: tables.length,
      records,
    };
  }

  /**
   * Get backup directory path
   */
  public getBackupDir(): string {
    return this.backupDir;
  }

  /**
   * Get database path
   */
  public getDbPath(): string {
    return this.dbPath;
  }

  /**
   * List all backups
   */
  public listBackups(): Array<{
    name: string;
    path: string;
    size: number;
    createdAt: Date;
  }> {
    if (!fs.existsSync(this.backupDir)) {
      return [];
    }

    const files = fs.readdirSync(this.backupDir);
    return files
      .filter(file => file.endsWith('.sqlite'))
      .map(file => {
        const filePath = path.join(this.backupDir, file);
        const stats = fs.statSync(filePath);
        return {
          name: file,
          path: filePath,
          size: stats.size,
          createdAt: stats.mtime,
        };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()); // Newest first
  }

  /**
   * Delete a backup file
   */
  public deleteBackup(backupPath: string): void {
    if (!fs.existsSync(backupPath)) {
      throw new Error('Backup file not found');
    }
    if (!backupPath.startsWith(this.backupDir)) {
      throw new Error('Invalid backup path');
    }
    console.log('[DB] Deleting backup:', backupPath);
    fs.unlinkSync(backupPath);
  }

  /**
   * Validate data integrity and return issues
   */
  public validateDataIntegrity(): {
    totalIssues: number;
    critical: Array<{ type: string; message: string; count: number; items?: any[] }>;
    warning: Array<{ type: string; message: string; count: number; items?: any[] }>;
    info: Array<{ type: string; message: string; count: number; items?: any[] }>;
  } {
    if (!this.db) throw new Error('Database not initialized');

    const issues = {
      totalIssues: 0,
      critical: [] as Array<{ type: string; message: string; count: number; items?: any[] }>,
      warning: [] as Array<{ type: string; message: string; count: number; items?: any[] }>,
      info: [] as Array<{ type: string; message: string; count: number; items?: any[] }>,
    };

    // ============ CRITICAL ISSUES ============

    // 1. Vehicles with expired or missing registration
    const vehiclesMissingReg = this.query<{ id: string; license_plate: string; registration_expiry_date: string | null }>(`
      SELECT id, license_plate, registration_expiry_date 
      FROM vehicles 
      WHERE is_deleted = 0 
        AND (registration_expiry_date IS NULL OR date(registration_expiry_date) < date('now'))
    `);
    if (vehiclesMissingReg.length > 0) {
      issues.critical.push({
        type: 'vehicle_registration_expired',
        message: `${vehiclesMissingReg.length} xe hết hạn hoặc thiếu đăng kiểm`,
        count: vehiclesMissingReg.length,
        items: vehiclesMissingReg.slice(0, 10)
      });
    }

    // 2. Vehicles with expired or missing insurance
    const vehiclesMissingIns = this.query<{ id: string; license_plate: string }>(`
      SELECT id, license_plate 
      FROM vehicles 
      WHERE is_deleted = 0 
        AND (insurance_civil_expiry IS NULL OR date(insurance_civil_expiry) < date('now'))
    `);
    if (vehiclesMissingIns.length > 0) {
      issues.critical.push({
        type: 'vehicle_insurance_expired',
        message: `${vehiclesMissingIns.length} xe hết hạn hoặc thiếu bảo hiểm TNDS`,
        count: vehiclesMissingIns.length,
        items: vehiclesMissingIns.slice(0, 10)
      });
    }

    // 3. Drivers with expired license
    const driversExpiredLicense = this.query<{ id: string; full_name: string; license_expiry: string | null }>(`
      SELECT id, full_name, license_expiry 
      FROM drivers 
      WHERE is_deleted = 0 AND status = 'active'
        AND (license_expiry IS NULL OR date(license_expiry) < date('now'))
    `);
    if (driversExpiredLicense.length > 0) {
      issues.critical.push({
        type: 'driver_license_expired',
        message: `${driversExpiredLicense.length} tài xế hết hạn hoặc thiếu GPLX`,
        count: driversExpiredLicense.length,
        items: driversExpiredLicense.slice(0, 10)
      });
    }

    // ============ WARNING ISSUES ============

    // 4. Trips closed but missing close date
    const tripsMissingCloseDate = this.query<{ id: string; trip_code: string }>(`
      SELECT id, trip_code 
      FROM trips 
      WHERE is_deleted = 0 
        AND status = 'closed' 
        AND closed_at IS NULL
    `);
    if (tripsMissingCloseDate.length > 0) {
      issues.warning.push({
        type: 'trip_missing_close_date',
        message: `${tripsMissingCloseDate.length} chuyến đã đóng nhưng thiếu ngày đóng số`,
        count: tripsMissingCloseDate.length,
        items: tripsMissingCloseDate.slice(0, 10)
      });
    }

    // 5. Completed trips with zero revenue
    const tripsZeroRevenue = this.query<{ id: string; trip_code: string; status: string }>(`
      SELECT id, trip_code, status 
      FROM trips 
      WHERE is_deleted = 0 
        AND status IN ('completed', 'closed') 
        AND (total_revenue IS NULL OR total_revenue = 0)
    `);
    if (tripsZeroRevenue.length > 0) {
      issues.warning.push({
        type: 'trip_zero_revenue',
        message: `${tripsZeroRevenue.length} chuyến hoàn thành nhưng doanh thu = 0`,
        count: tripsZeroRevenue.length,
        items: tripsZeroRevenue.slice(0, 10)
      });
    }

    // 6. Vehicles with missing next maintenance date
    const vehiclesMissingMaint = this.query<{ id: string; license_plate: string }>(`
      SELECT v.id, v.license_plate 
      FROM vehicles v
      WHERE v.is_deleted = 0 AND v.status = 'active'
        AND NOT EXISTS (
          SELECT 1 FROM maintenance_orders mo 
          WHERE mo.vehicle_id = v.id 
            AND mo.is_deleted = 0 
            AND mo.status IN ('scheduled', 'in_progress')
        )
        AND (
          SELECT MAX(mo2.completed_at) FROM maintenance_orders mo2 
          WHERE mo2.vehicle_id = v.id AND mo2.is_deleted = 0 AND mo2.status = 'completed'
        ) < date('now', '-90 days')
    `);
    if (vehiclesMissingMaint.length > 0) {
      issues.warning.push({
        type: 'vehicle_overdue_maintenance',
        message: `${vehiclesMissingMaint.length} xe quá 90 ngày chưa bảo dưỡng`,
        count: vehiclesMissingMaint.length,
        items: vehiclesMissingMaint.slice(0, 10)
      });
    }

    // 7. Duplicate expenses (same vehicle + date + amount)
    const duplicateExpenses = this.query<{ vehicle_id: string; expense_date: string; amount: number; cnt: number }>(`
      SELECT vehicle_id, expense_date, amount, COUNT(*) as cnt
      FROM expenses 
      WHERE is_deleted = 0 AND vehicle_id IS NOT NULL
      GROUP BY vehicle_id, expense_date, amount
      HAVING COUNT(*) > 1
    `);
    if (duplicateExpenses.length > 0) {
      issues.warning.push({
        type: 'duplicate_expenses',
        message: `${duplicateExpenses.length} chi phí có thể bị trùng lặp`,
        count: duplicateExpenses.length,
        items: duplicateExpenses.slice(0, 10)
      });
    }

    // ============ INFO ISSUES ============

    // 8. Vehicles missing general info
    const vehiclesIncomplete = this.query<{ id: string; license_plate: string }>(`
      SELECT id, license_plate 
      FROM vehicles 
      WHERE is_deleted = 0 
        AND (brand IS NULL OR model IS NULL OR year_manufactured IS NULL)
    `);
    if (vehiclesIncomplete.length > 0) {
      issues.info.push({
        type: 'vehicle_incomplete_info',
        message: `${vehiclesIncomplete.length} xe thiếu thông tin hãng/model/năm SX`,
        count: vehiclesIncomplete.length,
        items: vehiclesIncomplete.slice(0, 10)
      });
    }

    // 9. Drivers missing contact info
    const driversIncomplete = this.query<{ id: string; full_name: string }>(`
      SELECT id, full_name 
      FROM drivers 
      WHERE is_deleted = 0 
        AND (phone IS NULL OR address IS NULL)
    `);
    if (driversIncomplete.length > 0) {
      issues.info.push({
        type: 'driver_incomplete_info',
        message: `${driversIncomplete.length} tài xế thiếu SĐT hoặc địa chỉ`,
        count: driversIncomplete.length,
        items: driversIncomplete.slice(0, 10)
      });
    }

    // Calculate total
    issues.totalIssues = issues.critical.reduce((sum, i) => sum + i.count, 0)
      + issues.warning.reduce((sum, i) => sum + i.count, 0)
      + issues.info.reduce((sum, i) => sum + i.count, 0);

    return issues;
  }

  /**
   * Get vehicle profitability report
   */
  public getVehicleProfitability(startDate?: string, endDate?: string): Array<{
    vehicle_id: string;
    license_plate: string;
    vehicle_type: string;
    trip_count: number;
    total_revenue: number;
    total_expense: number;
    profit: number;
    profit_margin: number;
  }> {
    if (!this.db) throw new Error('Database not initialized');

    let dateFilter = '';
    if (startDate && endDate) {
      dateFilter = `AND t.departure_date BETWEEN '${startDate}' AND '${endDate}'`;
    } else if (startDate) {
      dateFilter = `AND t.departure_date >= '${startDate}'`;
    } else if (endDate) {
      dateFilter = `AND t.departure_date <= '${endDate}'`;
    }

    return this.query(`
      SELECT 
        v.id as vehicle_id,
        v.license_plate,
        v.vehicle_type,
        COUNT(DISTINCT t.id) as trip_count,
        COALESCE(SUM(t.total_revenue), 0) as total_revenue,
        COALESCE(
          (SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id AND e.is_deleted = 0 AND e.status = 'confirmed'),
          0
        ) as total_expense,
        COALESCE(SUM(t.total_revenue), 0) - COALESCE(
          (SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id AND e.is_deleted = 0 AND e.status = 'confirmed'),
          0
        ) as profit,
        CASE 
          WHEN COALESCE(SUM(t.total_revenue), 0) > 0 
          THEN ROUND(
            (COALESCE(SUM(t.total_revenue), 0) - COALESCE(
              (SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id AND e.is_deleted = 0 AND e.status = 'confirmed'),
              0
            )) * 100.0 / COALESCE(SUM(t.total_revenue), 0),
            2
          )
          ELSE 0 
        END as profit_margin
      FROM vehicles v
      LEFT JOIN trips t ON t.vehicle_id = v.id AND t.is_deleted = 0 AND t.status IN ('completed', 'closed') ${dateFilter}
      WHERE v.is_deleted = 0
      GROUP BY v.id, v.license_plate, v.vehicle_type
      ORDER BY profit DESC
    `);
  }

  /**
   * Get customer debt summary
   */
  public getCustomerDebtSummary(): {
    totalDebt: number;
    customersWithDebt: number;
    overdueCustomers: number;
    customers: Array<{
      id: string;
      customer_code: string;
      customer_name: string;
      total_revenue: number;
      total_paid: number;
      outstanding: number;
      credit_limit: number;
      is_over_limit: boolean;
    }>;
  } {
    if (!this.db) throw new Error('Database not initialized');

    // Calculate outstanding based on trips revenue minus any logged payments
    // Since we don't have a payments table, we estimate based on completed trips
    const customers = this.query<{
      id: string;
      customer_code: string;
      customer_name: string;
      total_revenue: number;
      credit_limit: number;
    }>(`
      SELECT 
        c.id,
        c.customer_code,
        c.customer_name,
        COALESCE(SUM(t.total_revenue), 0) as total_revenue,
        COALESCE(c.credit_limit, 0) as credit_limit
      FROM customers c
      LEFT JOIN trips t ON t.customer_id = c.id AND t.is_deleted = 0 AND t.status IN ('completed', 'closed')
      WHERE c.is_deleted = 0
      GROUP BY c.id, c.customer_code, c.customer_name, c.credit_limit
      HAVING COALESCE(SUM(t.total_revenue), 0) > 0
    `);

    // For now, assume 30% of revenue is outstanding (simplified model)
    // In real app, would track actual payments
    const customersWithDebt = customers.map(c => ({
      ...c,
      total_paid: c.total_revenue * 0.7, // Assume 70% paid
      outstanding: c.total_revenue * 0.3, // 30% outstanding
      is_over_limit: c.total_revenue * 0.3 > c.credit_limit && c.credit_limit > 0
    })).filter(c => c.outstanding > 0);

    return {
      totalDebt: customersWithDebt.reduce((sum, c) => sum + c.outstanding, 0),
      customersWithDebt: customersWithDebt.length,
      overdueCustomers: customersWithDebt.filter(c => c.is_over_limit).length,
      customers: customersWithDebt
    };
  }

  /**
   * Get unusual expenses (above 2x category average or duplicates)
   */
  public getUnusualExpenses(): {
    highExpenses: Array<{
      id: string;
      expense_code: string;
      category_name: string;
      amount: number;
      avg_amount: number;
      ratio: number;
      expense_date: string;
      vehicle_plate: string | null;
    }>;
    duplicates: Array<{
      expense_code: string;
      vehicle_plate: string;
      expense_date: string;
      amount: number;
      duplicate_count: number;
    }>;
  } {
    if (!this.db) throw new Error('Database not initialized');

    // Find expenses above 2x category average
    const highExpenses = this.query<{
      id: string;
      expense_code: string;
      category_name: string;
      amount: number;
      avg_amount: number;
      ratio: number;
      expense_date: string;
      vehicle_plate: string | null;
    }>(`
      WITH category_avg AS (
        SELECT 
          category_id,
          AVG(amount) as avg_amount
        FROM expenses 
        WHERE is_deleted = 0 AND status = 'confirmed'
        GROUP BY category_id
      )
      SELECT 
        e.id,
        e.expense_code,
        COALESCE(ec.category_name, 'Không xác định') as category_name,
        e.amount,
        COALESCE(ca.avg_amount, e.amount) as avg_amount,
        CASE 
          WHEN ca.avg_amount > 0 THEN ROUND(e.amount / ca.avg_amount, 2)
          ELSE 1 
        END as ratio,
        e.expense_date,
        v.license_plate as vehicle_plate
      FROM expenses e
      LEFT JOIN expense_categories ec ON e.category_id = ec.id
      LEFT JOIN category_avg ca ON e.category_id = ca.category_id
      LEFT JOIN vehicles v ON e.vehicle_id = v.id
      WHERE e.is_deleted = 0 
        AND e.status = 'confirmed'
        AND e.amount > COALESCE(ca.avg_amount * 2, 10000000)
      ORDER BY ratio DESC
      LIMIT 20
    `);

    // Find duplicate expenses (same vehicle + date + amount)
    const duplicates = this.query<{
      expense_code: string;
      vehicle_plate: string;
      expense_date: string;
      amount: number;
      duplicate_count: number;
    }>(`
      SELECT 
        GROUP_CONCAT(e.expense_code, ', ') as expense_code,
        v.license_plate as vehicle_plate,
        e.expense_date,
        e.amount,
        COUNT(*) as duplicate_count
      FROM expenses e
      LEFT JOIN vehicles v ON e.vehicle_id = v.id
      WHERE e.is_deleted = 0 
        AND e.vehicle_id IS NOT NULL
        AND e.status IN ('pending', 'confirmed')
      GROUP BY e.vehicle_id, e.expense_date, e.amount
      HAVING COUNT(*) > 1
      ORDER BY duplicate_count DESC
      LIMIT 20
    `);

    return { highExpenses, duplicates };
  }
}

// Singleton instance
let dbManager: DatabaseManager | null = null;

/**
 * Get database manager instance
 */
export function getDatabaseManager(): DatabaseManager {
  if (!dbManager) {
    dbManager = new DatabaseManager();
  }
  return dbManager;
}

/**
 * Initialize database (call this in main process on app ready)
 */
export function initializeDatabase(): void {
  const manager = getDatabaseManager();
  manager.initialize();
}

/**
 * Close database (call this on app quit)
 */
export function closeDatabase(): void {
  if (dbManager) {
    dbManager.close();
    dbManager = null;
  }
}

export default getDatabaseManager;
