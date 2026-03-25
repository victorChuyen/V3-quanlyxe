import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';

describe('Database Triggers (Financial Locks & Allocation Guard)', () => {
  let db: Database.Database | undefined;

  beforeEach(() => {
    try {
      db = new Database(':memory:');
      // Load schema
      const schemaPath = path.resolve(process.cwd(), 'electron/database/schema.sql');
      if (!fs.existsSync(schemaPath)) {
        throw new Error(`Schema file not found at: ${schemaPath}`);
      }
      const schema = fs.readFileSync(schemaPath, 'utf-8');
      db.exec(schema);

      // Seed minimal data for testing
      db.exec(`
        INSERT INTO vehicles (id, vehicle_code, license_plate, vehicle_type) VALUES ('v1', 'XE001', '79A-1234', 'Truck');
        INSERT INTO drivers (id, driver_code, full_name) VALUES ('d1', 'TX001', 'Nguyen Van A');
        INSERT INTO trips (id, trip_code, vehicle_id, driver_id, departure_date, status) 
        VALUES ('trip_open', 'CD001', 'v1', 'd1', '2026-01-01', 'confirmed');
        INSERT INTO trips (id, trip_code, vehicle_id, driver_id, departure_date, status) 
        VALUES ('trip_closed', 'CD002', 'v1', 'd1', '2026-01-02', 'closed');
        
        -- Ensure category exists (inserted by schema.sql, but let's be sure or use known ID)
        INSERT OR IGNORE INTO expense_categories (id, category_code, category_name, category_type) VALUES ('cat_fuel', 'FUEL', 'Dau', 'fuel');

        INSERT INTO expenses (id, expense_code, expense_date, category_id, trip_id, description, amount, status)
        VALUES ('exp_draft', 'CP001', '2026-01-01', 'cat_fuel', 'trip_open', 'Dau cho CD001', 500000, 'draft');
        INSERT INTO expenses (id, expense_code, expense_date, category_id, trip_id, description, amount, status)
        VALUES ('exp_confirmed', 'CP002', '2026-01-01', 'cat_fuel', 'trip_open', 'Dau cho CD001 confirmed', 1000000, 'confirmed');
      `);
    } catch (error) {
      console.error('Setup failed:', error);
      throw error;
    }
  });

  afterEach(() => {
    if (db) {
      db.close();
      db = undefined;
    }
  });

  describe('Trip Safety Triggers', () => {
    it('should block updating a CLOSED trip', () => {
      expect(() => {
        db.prepare("UPDATE trips SET departure_date = '2026-01-03' WHERE id = 'trip_closed'")
          .run();
      }).toThrow(/BLOCKED: Không thể sửa chuyến đã Khóa Sổ/);
    });

    it('should allow updating an OPEN trip', () => {
      expect(() => {
        db.prepare("UPDATE trips SET departure_date = '2026-01-03' WHERE id = 'trip_open'")
          .run();
      }).not.toThrow();
    });

    it('should block deleting (soft delete) a CLOSED trip', () => {
      expect(() => {
        db.prepare("UPDATE trips SET is_deleted = 1 WHERE id = 'trip_closed'")
          .run();
      }).toThrow(/BLOCKED: Không thể xóa chuyến đã Khóa Sổ/);
    });
  });

  describe('Expense Safety Triggers', () => {
    it('should block updating a CONFIRMED expense', () => {
      expect(() => {
        db.prepare("UPDATE expenses SET amount = 2000000 WHERE id = 'exp_confirmed'")
          .run();
      }).toThrow(/BLOCKED: Không thể sửa chi phí đã Xác Nhận/);
    });

    it('should allow updating a DRAFT expense', () => {
      expect(() => {
        db.prepare("UPDATE expenses SET amount = 600000 WHERE id = 'exp_draft'")
          .run();
      }).not.toThrow();
    });

    it('should block deleting (soft delete) a CONFIRMED expense', () => {
      expect(() => {
        db.prepare("UPDATE expenses SET is_deleted = 1 WHERE id = 'exp_confirmed'")
          .run();
      }).toThrow(/BLOCKED: Không thể xóa chi phí đã Xác Nhận/);
    });
  });

  describe('Allocation Guard (Total Amount Check)', () => {
    it('should block allocation if it exceeds expense amount (INSERT)', () => {
      // exp_confirmed amount is 1000000
      expect(() => {
        db.prepare("INSERT INTO expense_allocations (id, expense_id, trip_id, allocated_amount) VALUES ('a1', 'exp_confirmed', 'trip_open', 1100000)")
          .run();
      }).toThrow(/BLOCKED: Tổng phân bổ vượt quá tổng số tiền chi phí/);
    });

    it('should allow allocation if it is within expense amount', () => {
      expect(() => {
        db.prepare("INSERT INTO expense_allocations (id, expense_id, trip_id, allocated_amount) VALUES ('a1', 'exp_confirmed', 'trip_open', 500000)")
          .run();
      }).not.toThrow();
    });

    it('should block allocation update if total exceeds expense amount (UPDATE)', () => {
      db.prepare("INSERT INTO expense_allocations (id, expense_id, trip_id, allocated_amount) VALUES ('a1', 'exp_confirmed', 'trip_open', 500000)")
        .run();
      
      expect(() => {
        db.prepare("UPDATE expense_allocations SET allocated_amount = 1200000 WHERE id = 'a1'")
          .run();
      }).toThrow(/BLOCKED: Tổng phân bổ vượt quá tổng số tiền chi phí/);
    });

    it('should allow multiple allocations as long as sum is within limit', () => {
      db.prepare("INSERT INTO expense_allocations (id, expense_id, trip_id, allocated_amount) VALUES ('a1', 'exp_confirmed', 'trip_open', 400000)")
        .run();
      
      // Need another trip for second allocation
      db.exec("INSERT INTO trips (id, trip_code, vehicle_id, driver_id, departure_date, status) VALUES ('trip_3', 'CD003', 'v1', 'd1', '2026-01-03', 'confirmed')");
      
      expect(() => {
        db.prepare("INSERT INTO expense_allocations (id, expense_id, trip_id, allocated_amount) VALUES ('a2', 'exp_confirmed', 'trip_3', 300000)")
          .run();
      }).not.toThrow();

      // Third one that pushes it over 1M
      db.exec("INSERT INTO trips (id, trip_code, vehicle_id, driver_id, departure_date, status) VALUES ('trip_4', 'CD004', 'v1', 'd1', '2026-01-04', 'confirmed')");
      
      expect(() => {
        db.prepare("INSERT INTO expense_allocations (id, expense_id, trip_id, allocated_amount) VALUES ('a3', 'exp_confirmed', 'trip_4', 400000)")
          .run();
      }).toThrow(/BLOCKED: Tổng phân bổ vượt quá tổng số tiền chi phí/);
    });
  });
});
