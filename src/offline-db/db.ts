/**
 * Offline DB - Database Connection & Migration
 * This file is used in both Electron main and renderer (via IPC)
 */

import type Database from 'better-sqlite3';
import { SCHEMA, DEFAULT_ADMIN_USER } from './schema';

export interface DbConnection {
  db: Database.Database;
  filePath: string;
}

/**
 * Initialize database: create all tables and seed default data
 */
export function initializeDatabase(db: Database.Database): void {
  try {
    // Enable foreign keys
    db.pragma('foreign_keys = ON');

    // Create schema_version table first
    db.exec(SCHEMA.schema_version);

    // Check current version
    const result = db
      .prepare('SELECT version FROM schema_version ORDER BY version DESC LIMIT 1')
      .all() as { version: number }[];

    const currentVersion = result.length > 0 ? result[0].version : 0;

    // Run migrations if needed
    if (currentVersion < 1) {
      applyMigration1(db);
      db.prepare('INSERT OR IGNORE INTO schema_version (version) VALUES (1)').run();
    }

    console.log('[DB] Database initialized successfully. Version:', currentVersion);
  } catch (error) {
    console.error('[DB] Error initializing database:', error);
    throw error;
  }
}

/**
 * Migration 1: Create all tables
 */
function applyMigration1(db: Database.Database): void {
  try {
    // Create all tables
    const tables = [
      'users',
      'vehicles',
      'drivers',
      'routes',
      'customers',
      'trips',
      'trip_expenses',
      'maintenance_records',
      'fuel_records',
      'revenue_records',
      'alerts',
      'audit_log',
    ];

    for (const table of tables) {
      const sql = SCHEMA[table as keyof typeof SCHEMA] as string;
      db.exec(sql);
    }

    // Seed default admin user
    seedDefaultUser(db);

    console.log('[DB] Migration 1 completed successfully');
  } catch (error) {
    console.error('[DB] Error in migration 1:', error);
    throw error;
  }
}

/**
 * Seed default admin user
 */
export function seedDefaultUser(db: Database.Database): void {
  try {
    const existing = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(DEFAULT_ADMIN_USER.email);

    if (!existing) {
      db.prepare(
        `INSERT INTO users (id, email, password_hash, full_name, role, status)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        DEFAULT_ADMIN_USER.id,
        DEFAULT_ADMIN_USER.email,
        DEFAULT_ADMIN_USER.password_hash,
        DEFAULT_ADMIN_USER.full_name,
        DEFAULT_ADMIN_USER.role,
        DEFAULT_ADMIN_USER.status
      );

      console.log('[DB] Default admin user created');
    }
  } catch (error) {
    console.error('[DB] Error seeding default user:', error);
    // Don't throw - this is not critical
  }
}

/**
 * Close database connection
 */
export function closeDatabase(db: Database.Database): void {
  try {
    db.close();
    console.log('[DB] Database connection closed');
  } catch (error) {
    console.error('[DB] Error closing database:', error);
  }
}

/**
 * Transaction helper
 */
export function transaction<T>(
  db: Database.Database,
  fn: (db: Database.Database) => T
): T {
  const txn = db.transaction(fn);
  return txn(db);
}

/**
 * Get database stats
 */
export function getDatabaseStats(db: Database.Database): {
  tables: number;
  totalRecords: number;
  fileSizeKb: number;
} {
  try {
    const tables = db
      .prepare(
        "SELECT COUNT(*) as count FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      )
      .get() as { count: number };

    // Get approximate total records
    const records = db
      .prepare(
        `
      SELECT SUM(row_count) as total FROM (
        SELECT COUNT(*) as row_count FROM users
        UNION ALL SELECT COUNT(*) FROM vehicles
        UNION ALL SELECT COUNT(*) FROM drivers
        UNION ALL SELECT COUNT(*) FROM routes
        UNION ALL SELECT COUNT(*) FROM customers
        UNION ALL SELECT COUNT(*) FROM trips
        UNION ALL SELECT COUNT(*) FROM trip_expenses
        UNION ALL SELECT COUNT(*) FROM maintenance_records
        UNION ALL SELECT COUNT(*) FROM fuel_records
        UNION ALL SELECT COUNT(*) FROM revenue_records
        UNION ALL SELECT COUNT(*) FROM alerts
      )
      `
      )
      .get() as { total: number | null };

    return {
      tables: tables.count,
      totalRecords: records.total ?? 0,
      fileSizeKb: 0, // Populated by caller with fs.statSync
    };
  } catch (error) {
    console.error('[DB] Error getting stats:', error);
    return { tables: 0, totalRecords: 0, fileSizeKb: 0 };
  }
}
