/**
 * Vehicle Repository - CRUD operations for vehicles table
 */

import type Database from 'better-sqlite3';
import type { Vehicle } from '@/shared/types/domain';

export interface VehiclePerformanceRow {
  vehicle_id: string;
  vehicle_code: string;
  license_plate: string;
  vehicle_type: string;
  total_trips: number;
  total_revenue: number;
  total_expense: number;
  total_profit: number;
  avg_profit_per_trip: number;
}

export class VehicleRepository {
  constructor(private db: Database.Database) { }

  /**
   * Find all active vehicles
   */
  findAll(limit = 100, offset = 0): Vehicle[] {
    return this.db
      .prepare(
        `SELECT * FROM vehicles WHERE is_deleted = 0 
         ORDER BY created_at DESC LIMIT ? OFFSET ?`
      )
      .all(limit, offset) as Vehicle[];
  }

  /**
   * Find vehicle by ID
   */
  findById(id: string): Vehicle | null {
    return this.db
      .prepare('SELECT * FROM vehicles WHERE id = ? AND is_deleted = 0')
      .get(id) as Vehicle | null;
  }

  /**
   * Find by vehicle code (unique)
   */
  findByCode(code: string): Vehicle | null {
    return this.db
      .prepare('SELECT * FROM vehicles WHERE vehicle_code = ? AND is_deleted = 0')
      .get(code) as Vehicle | null;
  }

  /**
   * Find by license plate (unique)
   */
  findByLicensePlate(plate: string): Vehicle | null {
    return this.db
      .prepare('SELECT * FROM vehicles WHERE license_plate = ? AND is_deleted = 0')
      .get(plate) as Vehicle | null;
  }

  /**
   * Search vehicles
   */
  search(term: string, limit = 50): Vehicle[] {
    const pattern = `%${term}%`;
    return this.db
      .prepare(
        `SELECT * FROM vehicles WHERE is_deleted = 0 AND (
          license_plate LIKE ? OR vehicle_code LIKE ? OR brand LIKE ? OR model LIKE ?
        )
        ORDER BY created_at DESC LIMIT ?`
      )
      .all(pattern, pattern, pattern, pattern, limit) as Vehicle[];
  }

  /**
   * Find by status
   */
  findByStatus(status: string, limit = 100): Vehicle[] {
    return this.db
      .prepare(
        `SELECT * FROM vehicles WHERE status = ? AND is_deleted = 0 
         ORDER BY created_at DESC LIMIT ?`
      )
      .all(status, limit) as Vehicle[];
  }

  /**
   * Count active vehicles
   */
  count(): number {
    const result = this.db
      .prepare('SELECT COUNT(*) as count FROM vehicles WHERE is_deleted = 0')
      .get() as { count: number };
    return result.count;
  }

  /**
   * Create new vehicle
   */
  create(vehicle: Omit<Vehicle, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Vehicle {
    const stmt = this.db.prepare(
      `INSERT INTO vehicles (
        vehicle_code, license_plate, vehicle_type, brand, model, year_manufactured,
        capacity_tons, capacity_cbm, fuel_type, fuel_consumption_per_100km,
        current_odometer, status, purchase_date, purchase_price, 
        engine_number, chassis_number, usage_limit_years,
        insurance_purchase_date, insurance_expiry_date, insurance_cost,
        registration_cycle, registration_date, registration_expiry_date, registration_cost,
        current_location, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const result = stmt.run(
      vehicle.vehicle_code,
      vehicle.license_plate,
      vehicle.vehicle_type,
      vehicle.brand || null,
      vehicle.model || null,
      vehicle.year_manufactured || null,
      vehicle.capacity_tons || null,
      vehicle.capacity_cbm || null,
      vehicle.fuel_type,
      vehicle.fuel_consumption_per_100km || null,
      vehicle.current_odometer,
      vehicle.status,
      vehicle.purchase_date || null,
      vehicle.purchase_price || null,
      vehicle.engine_number || null,
      vehicle.chassis_number || null,
      vehicle.usage_limit_years || null,
      vehicle.insurance_purchase_date || null,
      vehicle.insurance_expiry_date || null,
      vehicle.insurance_cost || null,
      vehicle.registration_cycle || null,
      vehicle.registration_date || null,
      vehicle.registration_expiry_date || null,
      vehicle.registration_cost || null,
      vehicle.current_location || null,
      vehicle.notes || null
    );

    return this.findById(String(result.lastInsertRowid)) as Vehicle;
  }

  /**
   * Update vehicle
   */
  update(id: string, updates: Partial<Omit<Vehicle, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): Vehicle {
    const fields = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(', ');

    const values = Object.values(updates);
    values.push(id);

    this.db
      .prepare(`UPDATE vehicles SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...values);

    return this.findById(id) as Vehicle;
  }

  /**
   * Soft delete vehicle (mark as deleted with suffix to preserve unique constraints)
   */
  softDelete(id: string): void {
    const vehicle = this.findById(id);
    if (!vehicle) return;

    const timestamp = Date.now().toString(36);
    const updates: Record<string, string | number> = { is_deleted: 1 };

    // Add timestamp suffix to unique fields
    if (vehicle.vehicle_code) updates.vehicle_code = `${vehicle.vehicle_code}_del_${timestamp}`;
    if (vehicle.license_plate) updates.license_plate = `${vehicle.license_plate}_del_${timestamp}`;
    if (vehicle.engine_number) updates.engine_number = `${vehicle.engine_number}_del_${timestamp}`;
    if (vehicle.chassis_number) updates.chassis_number = `${vehicle.chassis_number}_del_${timestamp}`;

    const fields = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(', ');

    this.db
      .prepare(`UPDATE vehicles SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...Object.values(updates), id);
  }

  /**
   * Restore soft-deleted vehicle
   */
  restore(id: string): void {
    this.db
      .prepare('UPDATE vehicles SET is_deleted = 0, updated_at = datetime(\'now\') WHERE id = ?')
      .run(id);
  }

  /**
   * Get next vehicle code in format XE0000 (4 digits)
   * Uses centralized codegen module
   */
  getNextCode(): string {
    // Get all existing codes to find the max
    const allCodes = this.db
      .prepare(`SELECT vehicle_code FROM vehicles WHERE is_deleted = 0`)
      .all() as { vehicle_code: string }[];

    const existingCodes = allCodes.map(row => row.vehicle_code);

    // Use dynamic import to avoid circular dependency issues
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { vehicleCode } = require('@/utils/codegen');
    return vehicleCode.getNext(null, existingCodes);
  }

  /**
   * Get vehicle performance statistics from view
   */
  getPerformanceStats(limit = 10): VehiclePerformanceRow[] {
    return this.db.prepare(`SELECT * FROM vehicle_performance ORDER BY total_profit DESC LIMIT ?`).all(limit) as VehiclePerformanceRow[];
  }
}
