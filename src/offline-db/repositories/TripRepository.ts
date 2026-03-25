/**
 * Trip Repository
 */

import type Database from 'better-sqlite3';
import type { Trip } from '@/shared/types/domain';
import { BaseRepository } from './BaseRepository';

export class TripRepository extends BaseRepository<Trip> {
  constructor(db: Database.Database) {
    super(db, 'trips');
  }

  // Helper to build the common SELECT part
  private getSelectQuery() {
    return `SELECT t.*, 
            v.id as "vehicle.id",
            v.license_plate as "vehicle.license_plate",
            v.vehicle_type as "vehicle.vehicle_type",
            d.id as "driver.id",
            d.full_name as "driver.full_name",
            d.driver_code as "driver.driver_code",
            r.id as "route.id",
            r.route_name as "route.route_name",
            c.id as "customer.id",
            c.customer_name as "customer.customer_name",
            tf.total_expense,
            tf.profit,
            tf.profit_margin_pct
     FROM trips t
     LEFT JOIN vehicles v ON t.vehicle_id = v.id
     LEFT JOIN drivers d ON t.driver_id = d.id
     LEFT JOIN routes r ON t.route_id = r.id
     LEFT JOIN customers c ON t.customer_id = c.id
     LEFT JOIN trip_financials tf ON t.id = tf.id`;
  }

  // Override findAll to include relations and financials
  // Helper to map flat row to nested Trip object
  private mapRow(row: Record<string, unknown>): Trip {
    if (!row) return row as unknown as Trip;

    // Create base trip object from row properties that don't satisfy the nested pattern
    const trip: Record<string, unknown> = { ...row };

    // Manual mapping for nested objects based on the aliases in getSelectQuery
    // "vehicle.id", "vehicle.license_plate", "vehicle.vehicle_type"
    if (row['vehicle.id']) {
      trip.vehicle = {
        id: row['vehicle.id'],
        license_plate: row['vehicle.license_plate'],
        vehicle_type: row['vehicle.vehicle_type']
      };
    }

    // "driver.id", "driver.full_name", "driver.driver_code"
    if (row['driver.id']) {
      trip.driver = {
        id: row['driver.id'],
        full_name: row['driver.full_name'],
        driver_code: row['driver.driver_code']
      };
    }

    // "route.id", "route.route_name"
    if (row['route.id']) {
      trip.route = {
        id: row['route.id'],
        route_name: row['route.route_name']
      };
    }

    // "customer.id", "customer.customer_name"
    if (row['customer.id']) {
      trip.customer = {
        id: row['customer.id'],
        customer_name: row['customer.customer_name']
      };
    }

    // Clean up flat keys if desired, but not strictly necessary for JSON serialization
    // (Shared types usually ignore extra props)

    return trip as unknown as Trip;
  }

  // Override findAll to include relations and financials
  findAll(limit = 100, offset = 0): Trip[] {
    const rows = this.db
      .prepare(
        `${this.getSelectQuery()}
         WHERE t.is_deleted = 0 
         ORDER BY t.departure_date DESC LIMIT ? OFFSET ?`
      )
      .all(limit, offset);

    return rows.map(r => this.mapRow(r as Record<string, unknown>));
  }

  findByCode(code: string): Trip | null {
    const row = this.db
      .prepare(
        `${this.getSelectQuery()}
         WHERE t.trip_code = ? AND t.is_deleted = 0`
      )
      .get(code);

    return row ? this.mapRow(row as Record<string, unknown>) : null;
  }

  findByVehicle(vehicleId: string, limit = 50): Trip[] {
    const rows = this.db
      .prepare(
        `${this.getSelectQuery()}
         WHERE t.vehicle_id = ? AND t.is_deleted = 0 
         ORDER BY t.departure_date DESC LIMIT ?`
      )
      .all(vehicleId, limit);

    return rows.map(r => this.mapRow(r as Record<string, unknown>));
  }

  findByDriver(driverId: string, limit = 50): Trip[] {
    const rows = this.db
      .prepare(
        `${this.getSelectQuery()}
         WHERE t.driver_id = ? AND t.is_deleted = 0 
         ORDER BY t.departure_date DESC LIMIT ?`
      )
      .all(driverId, limit);

    return rows.map(r => this.mapRow(r as Record<string, unknown>));
  }

  findByStatus(status: string, limit = 100): Trip[] {
    const rows = this.db
      .prepare(
        `${this.getSelectQuery()}
         WHERE t.status = ? AND t.is_deleted = 0 
         ORDER BY t.departure_date DESC LIMIT ?`
      )
      .all(status, limit);

    return rows.map(r => this.mapRow(r as Record<string, unknown>));
  }

  findByDateRange(startDate: string, endDate: string): Trip[] {
    // Use sqlite date() to handle both YYYY-MM-DD and ISO string formats in database
    const rows = this.db
      .prepare(
        `${this.getSelectQuery()}
         WHERE date(t.departure_date) >= date(?) AND date(t.departure_date) <= date(?) AND t.is_deleted = 0 
         ORDER BY t.departure_date DESC`
      )
      .all(startDate, endDate);

    return rows.map(r => this.mapRow(r as Record<string, unknown>));
  }

  findByCustomer(customerId: string, limit = 50): Trip[] {
    const rows = this.db
      .prepare(
        `${this.getSelectQuery()}
         WHERE t.customer_id = ? AND t.is_deleted = 0 
         ORDER BY t.departure_date DESC LIMIT ?`
      )
      .all(customerId, limit);

    return rows.map(r => this.mapRow(r as Record<string, unknown>));
  }

  search(term: string): Trip[] {
    const pattern = `%${term}%`;
    const rows = this.db
      .prepare(
        `${this.getSelectQuery()}
         WHERE t.is_deleted = 0 AND t.trip_code LIKE ? 
         ORDER BY t.departure_date DESC LIMIT 50`
      )
      .all(pattern);

    return rows.map(r => this.mapRow(r as Record<string, unknown>));
  }

  create(trip: Partial<Trip>): Trip {
    // Check for overlapping trips (same vehicle or driver on same date)
    if (trip.vehicle_id && trip.departure_date) {
      const overlapping = this.findOverlappingTrips(
        trip.vehicle_id,
        trip.driver_id || '',
        trip.departure_date,
        trip.planned_arrival_date || trip.departure_date
      );
      if (overlapping.length > 0) {
        throw new Error(`Xe hoặc tài xế đã có chuyến vào ngày ${trip.departure_date}`);
      }
    }

    const stmt = this.db.prepare(
      `INSERT INTO trips (
        trip_code, vehicle_id, driver_id, route_id, customer_id, departure_date, 
        planned_arrival_date, start_odometer, end_odometer, status, notes,
        freight_revenue, additional_charges, total_revenue
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const result = stmt.run(
      trip.trip_code,
      trip.vehicle_id,
      trip.driver_id,
      trip.route_id || null,
      trip.customer_id || null,
      trip.departure_date,
      trip.planned_arrival_date || null,
      trip.start_odometer || null,
      trip.end_odometer || null,
      trip.status || 'draft',
      trip.notes || null,
      trip.freight_revenue || 0,
      trip.additional_charges || 0,
      trip.total_revenue || 0
    );

    const row = this.db.prepare('SELECT id FROM trips WHERE rowid = ?').get(result.lastInsertRowid) as { id: string };
    return this.findById(row.id) as Trip;
  }

  update(id: string, updates: Partial<Trip>): Trip {
    const fields = Object.keys(updates)
      .filter(key => key !== 'id' && key !== 'created_at' && key !== 'updated_at')
      .map((key) => `${key} = ?`)
      .join(', ');

    if (!fields) return this.findById(id) as Trip;

    const values = Object.keys(updates)
      .filter(key => key !== 'id' && key !== 'created_at' && key !== 'updated_at')
      .map(key => (updates as any)[key]);

    values.push(id);

    this.db
      .prepare(`UPDATE trips SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...values);

    return this.findById(id) as Trip;
  }

  /**
   * Check for overlapping trips for resources (vehicle or driver)
   * Includes ALL non-cancelled trips (including drafts) to prevent double-booking
   */
  findOverlappingTrips(vehicleId: string, driverId: string, startDate: string, endDate: string, excludeTripId?: string): Trip[] {
    // Overlap logic: StartA <= EndB AND EndA >= StartB
    const rows = this.db
      .prepare(
        `${this.getSelectQuery()}
         WHERE t.is_deleted = 0 
         AND (t.id != ?)
         AND (t.vehicle_id = ? OR t.driver_id = ?)
         AND t.status NOT IN ('cancelled')
         AND (
           date(t.departure_date) <= date(?) 
           AND date(COALESCE(t.planned_arrival_date, t.departure_date)) >= date(?)
         )
         ORDER BY t.departure_date`
      )
      .all(excludeTripId || '', vehicleId, driverId, endDate, startDate);

    return rows.map(r => this.mapRow(r as Record<string, unknown>));
  }

  /**
   * Statistics for dashboard (with optional date range)
   * Always uses UTC for consistent reporting
   */
  getStats(dateFrom?: string, dateTo?: string) {
    let query = `SELECT 
      COUNT(*) as total_trips,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_trips,
      SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_trips,
      SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as pending_trips
      FROM trips WHERE is_deleted = 0`;

    const params: (string | number)[] = [];

    if (dateFrom && dateTo) {
      // Use date() to handle mixed formats
      query += ` AND date(departure_date) >= date(?) AND date(departure_date) <= date(?)`;
      params.push(dateFrom, dateTo);
    }

    return this.db.prepare(query).get(...params);
  }
}
