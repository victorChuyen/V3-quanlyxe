/**
 * Driver Repository
 */

import type Database from 'better-sqlite3';
import type { Driver } from '@/shared/types/domain';
import { BaseRepository } from './BaseRepository';

export interface DriverPerformanceRow {
  driver_id: string;
  driver_code: string;
  full_name: string;
  total_trips: number;
  total_revenue: number;
  total_expense: number;
  total_profit: number;
  avg_profit_per_trip: number;
}

export class DriverRepository extends BaseRepository<Driver> {
  constructor(db: Database.Database) {
    super(db, 'drivers');
  }

  findByCode(code: string): Driver | null {
    return this.db
      .prepare('SELECT * FROM drivers WHERE driver_code = ? AND is_deleted = 0')
      .get(code) as Driver | null;
  }

  findByLicenseNumber(license: string): Driver | null {
    return this.db
      .prepare('SELECT * FROM drivers WHERE license_number = ? AND is_deleted = 0')
      .get(license) as Driver | null;
  }

  search(term: string, limit = 50): Driver[] {
    const pattern = `%${term}%`;
    return this.db
      .prepare(
        `SELECT * FROM drivers WHERE is_deleted = 0 AND (
          full_name LIKE ? OR driver_code LIKE ? OR phone LIKE ? OR id_card LIKE ?
        ) ORDER BY created_at DESC LIMIT ?`
      )
      .all(pattern, pattern, pattern, pattern, limit) as Driver[];
  }

  findByStatus(status: string): Driver[] {
    return this.db
      .prepare('SELECT * FROM drivers WHERE status = ? AND is_deleted = 0 ORDER BY created_at DESC')
      .all(status) as Driver[];
  }

  findByAssignedVehicle(vehicleId: string): Driver | null {
    return this.db
      .prepare('SELECT * FROM drivers WHERE assigned_vehicle_id = ? AND is_deleted = 0')
      .get(vehicleId) as Driver | null;
  }

  create(driver: Omit<Driver, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Driver {
    const stmt = this.db.prepare(
      `INSERT INTO drivers (
        driver_code, full_name, phone, id_card, license_number, license_class,
        license_expiry, address, date_of_birth, hire_date, base_salary, status,
        assigned_vehicle_id, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const result = stmt.run(
      driver.driver_code,
      driver.full_name,
      driver.phone || null,
      driver.id_card || null,
      driver.license_number || null,
      driver.license_class || null,
      driver.license_expiry || null,
      driver.address || null,
      driver.date_of_birth || null,
      driver.hire_date || null,
      driver.base_salary,
      driver.status,
      driver.assigned_vehicle_id || null,
      driver.notes || null
    );

    return this.findById(String(result.lastInsertRowid)) as Driver;
  }

  update(id: string, updates: Partial<Omit<Driver, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): Driver {
    const fields = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(', ');

    const values = Object.values(updates);
    values.push(id);

    this.db
      .prepare(`UPDATE drivers SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...values);

    return this.findById(id) as Driver;
  }

  assignVehicle(driverId: string, vehicleId: string | null): void {
    this.db
      .prepare('UPDATE drivers SET assigned_vehicle_id = ?, updated_at = datetime(\'now\') WHERE id = ?')
      .run(vehicleId, driverId);
  }

  /**
   * Soft delete driver and update code to allow reuse
   */
  softDelete(id: string): void {
    this.db
      .prepare(
        "UPDATE drivers SET is_deleted = 1, driver_code = driver_code || '_deleted_' || strftime('%s', 'now'), updated_at = datetime('now') WHERE id = ?"
      )
      .run(id);
  }

  /**
   * Get next driver code in format TX0000 (4 digits)
   * Uses centralized codegen module
   */
  getNextCode(): string {
    const allCodes = this.db
      .prepare(`SELECT driver_code FROM drivers WHERE is_deleted = 0`)
      .all() as { driver_code: string }[];

    const existingCodes = allCodes.map(row => row.driver_code);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { driverCode } = require('@/utils/codegen');
    return driverCode.getNext(null, existingCodes);
  }

  /**
   * Get driver performance statistics from view
   */
  getPerformanceStats(limit = 10): DriverPerformanceRow[] {
    return this.db.prepare(`SELECT * FROM driver_performance ORDER BY total_profit DESC LIMIT ?`).all(limit) as DriverPerformanceRow[];
  }
}
