import { getDatabaseManager } from './index';
import type Database from 'better-sqlite3';

/**
 * Repository for Vehicles table
 */
export class VehicleRepository {
  private db: Database.Database;

  constructor() {
    this.db = getDatabaseManager().getDatabase();
  }

  /**
   * List all vehicles (excluding soft-deleted)
   */
  list(): any[] {
    return this.db
      .prepare('SELECT * FROM vehicles WHERE is_deleted = 0 ORDER BY created_at DESC')
      .all();
  }

  /**
   * Get vehicle by ID
   */
  getById(id: string): any | null {
    return this.db
      .prepare('SELECT * FROM vehicles WHERE id = ? AND is_deleted = 0')
      .get(id) || null;
  }

  /**
   * Search vehicles by license plate or vehicle code
   */
  search(term: string): any[] {
    const pattern = `%${term}%`;
    return this.db
      .prepare(`
        SELECT * FROM vehicles 
        WHERE is_deleted = 0 
          AND (license_plate LIKE ? OR vehicle_code LIKE ? OR brand LIKE ?)
        ORDER BY created_at DESC
      `)
      .all(pattern, pattern, pattern);
  }

  /**
   * Create new vehicle
   */
  create(data: any): any {
    const stmt = this.db.prepare(`
      INSERT INTO vehicles (
        vehicle_code, license_plate, vehicle_type, status,
        brand, model, year_manufactured, engine_number, chassis_number,
        capacity_tons, fuel_type, usage_limit_years, current_location,
        insurance_purchase_date, insurance_expiry_date, insurance_civil_expiry, insurance_body_expiry, insurance_cost,
        registration_cycle, registration_date, registration_expiry_date, registration_cost,
        fuel_consumption_per_100km, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.vehicle_code,
      data.license_plate,
      data.vehicle_type,
      data.status || 'active',
      data.brand || null,
      data.model || null,
      data.year || null,
      data.engine_number || null,
      data.chassis_number || null,
      data.capacity_tons || null,
      data.fuel_type || 'diesel',
      data.usage_limit_years || null,
      data.current_location || null,
      data.insurance_purchase_date || null,
      data.insurance_expiry_date || null,
      data.insurance_civil_expiry || null,
      data.insurance_body_expiry || null,
      data.insurance_cost || null,
      data.registration_cycle || null,
      data.registration_date || null,
      data.registration_expiry_date || null,
      data.registration_cost || null,
      data.fuel_consumption_per_100km || null,
      data.notes || null
    );

    return this.getById(result.lastInsertRowid.toString());
  }

  /**
   * Update vehicle
   */
  update(id: string, data: any): any {
    const stmt = this.db.prepare(`
      UPDATE vehicles SET
        vehicle_code = COALESCE(?, vehicle_code),
        license_plate = COALESCE(?, license_plate),
        vehicle_type = COALESCE(?, vehicle_type),
        status = COALESCE(?, status),
        brand = COALESCE(?, brand),
        model = COALESCE(?, model),
        year_manufactured = COALESCE(?, year_manufactured),
        engine_number = COALESCE(?, engine_number),
        chassis_number = COALESCE(?, chassis_number),
        capacity_tons = COALESCE(?, capacity_tons),
        fuel_type = COALESCE(?, fuel_type),
        usage_limit_years = COALESCE(?, usage_limit_years),
        current_location = COALESCE(?, current_location),
        insurance_purchase_date = COALESCE(?, insurance_purchase_date),
        insurance_expiry_date = COALESCE(?, insurance_expiry_date),
        insurance_civil_expiry = COALESCE(?, insurance_civil_expiry),
        insurance_body_expiry = COALESCE(?, insurance_body_expiry),
        insurance_cost = COALESCE(?, insurance_cost),
        registration_cycle = COALESCE(?, registration_cycle),
        registration_date = COALESCE(?, registration_date),
        registration_expiry_date = COALESCE(?, registration_expiry_date),
        registration_cost = COALESCE(?, registration_cost),
        fuel_consumption_per_100km = COALESCE(?, fuel_consumption_per_100km),
        notes = COALESCE(?, notes)
      WHERE id = ?
    `);

    stmt.run(
      data.vehicle_code,
      data.license_plate,
      data.vehicle_type,
      data.status,
      data.brand,
      data.model,
      data.year,
      data.engine_number,
      data.chassis_number,
      data.capacity_tons,
      data.fuel_type,
      data.usage_limit_years,
      data.current_location,
      data.insurance_purchase_date,
      data.insurance_expiry_date,
      data.insurance_civil_expiry,
      data.insurance_body_expiry,
      data.insurance_cost,
      data.registration_cycle,
      data.registration_date,
      data.registration_expiry_date,
      data.registration_cost,
      data.fuel_consumption_per_100km,
      data.notes,
      id
    );

    return this.getById(id);
  }

  /**
   * Soft delete vehicle
   */
  softDelete(id: string): void {
    // Get current data
    const current = this.getById(id);
    if (!current) throw new Error('Vehicle not found');

    const timestamp = Date.now().toString(36);

    // Append suffix to unique fields
    this.db.prepare(`
      UPDATE vehicles SET
        is_deleted = 1,
        deleted_at = datetime('now'),
        vehicle_code = vehicle_code || '_del_' || ?,
        license_plate = license_plate || '_del_' || ?,
        engine_number = CASE WHEN engine_number IS NOT NULL THEN engine_number || '_del_' || ? ELSE NULL END,
        chassis_number = CASE WHEN chassis_number IS NOT NULL THEN chassis_number || '_del_' || ? ELSE NULL END
      WHERE id = ?
    `).run(timestamp, timestamp, timestamp, timestamp, id);
  }

  /**
   * Hard delete vehicle (permanent)
   */
  delete(id: string): void {
    this.db.prepare('DELETE FROM vehicles WHERE id = ?').run(id);
  }

  /**
   * List by status
   */
  listByStatus(status: string): any[] {
    return this.db
      .prepare('SELECT * FROM vehicles WHERE status = ? AND is_deleted = 0 ORDER BY created_at DESC')
      .all(status);
  }
}

/**
 * Repository for Trips table
 */
export class TripRepository {
  private db: Database.Database;

  constructor() {
    this.db = getDatabaseManager().getDatabase();
  }

  /**
   * List all trips with financial data
   */
  list(): any[] {
    return this.db
      .prepare('SELECT * FROM trip_financials ORDER BY departure_date DESC LIMIT 100')
      .all();
  }

  /**
   * Get trip by ID
   */
  getById(id: string): any | null {
    return this.db
      .prepare('SELECT * FROM trip_financials WHERE id = ?')
      .get(id) || null;
  }

  /**
   * List by date range
   */
  listByDateRange(startDate: string, endDate: string): any[] {
    return this.db
      .prepare(`
        SELECT * FROM trip_financials 
        WHERE departure_date >= ? AND departure_date <= ?
        ORDER BY departure_date DESC
      `)
      .all(startDate, endDate);
  }

  /**
   * List by status
   */
  listByStatus(status: string): any[] {
    return this.db
      .prepare('SELECT * FROM trip_financials WHERE status = ? ORDER BY departure_date DESC')
      .all(status);
  }

  /**
   * Create new trip
   */
  create(data: any): any {
    const stmt = this.db.prepare(`
      INSERT INTO trips (
        trip_code, vehicle_id, driver_id, route_id, customer_id,
        departure_date, status, freight_revenue, additional_charges,
        cargo_description, cargo_weight_tons, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.trip_code,
      data.vehicle_id,
      data.driver_id,
      data.route_id || null,
      data.customer_id || null,
      data.departure_date,
      data.status || 'draft',
      data.freight_revenue || 0,
      data.additional_charges || 0,
      data.cargo_description || null,
      data.cargo_weight_tons || null,
      data.notes || null
    );

    return this.getById(result.lastInsertRowid.toString());
  }

  /**
   * Update trip
   */
  update(id: string, data: any): any {
    const fields = Object.keys(data).map(key => `${key} = ?`).join(', ');
    const values = [...Object.values(data), id];

    this.db.prepare(`UPDATE trips SET ${fields} WHERE id = ?`).run(...values);
    return this.getById(id);
  }

  /**
   * Confirm trip
   */
  confirm(id: string): any {
    this.db.prepare(`
      UPDATE trips SET 
        status = 'confirmed',
        confirmed_at = datetime('now')
      WHERE id = ?
    `).run(id);
    return this.getById(id);
  }

  /**
   * Close trip
   */
  close(id: string): any {
    this.db.prepare(`
      UPDATE trips SET 
        status = 'closed',
        closed_at = datetime('now')
      WHERE id = ?
    `).run(id);
    return this.getById(id);
  }

  /**
   * Soft delete trip
   */
  softDelete(id: string): void {
    const timestamp = Date.now().toString(36);
    this.db.prepare(`
      UPDATE trips SET
        is_deleted = 1,
        deleted_at = datetime('now'),
        trip_code = trip_code || '_del_' || ?
      WHERE id = ?
    `).run(timestamp, id);
  }
}

// Export all repositories
export function getVehicleRepository(): VehicleRepository {
  return new VehicleRepository();
}

export function getTripRepository(): TripRepository {
  return new TripRepository();
}

// Add more repositories as needed...
