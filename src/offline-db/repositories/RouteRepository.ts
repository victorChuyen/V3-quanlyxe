/**
 * Route Repository
 */

import type Database from 'better-sqlite3';
import type { Route } from '@/shared/types/domain';
import { BaseRepository } from './BaseRepository';

export class RouteRepository extends BaseRepository<Route> {
  constructor(db: Database.Database) {
    super(db, 'routes');
  }

  findByCode(code: string): Route | null {
    return this.db
      .prepare('SELECT * FROM routes WHERE route_code = ? AND is_deleted = 0')
      .get(code) as Route | null;
  }

  search(term: string, limit = 50): Route[] {
    const pattern = `%${term}%`;
    return this.db
      .prepare(
        `SELECT * FROM routes WHERE is_deleted = 0 AND (
          route_name LIKE ? OR route_code LIKE ? OR origin LIKE ? OR destination LIKE ?
        ) ORDER BY created_at DESC LIMIT ?`
      )
      .all(pattern, pattern, pattern, pattern, limit) as Route[];
  }

  create(route: Omit<Route, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Route {
    const stmt = this.db.prepare(
      `INSERT INTO routes (
        route_code, route_name, origin, destination, distance_km,
        estimated_duration_hours, toll_cost, standard_freight_rate, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const result = stmt.run(
      route.route_code,
      route.route_name,
      route.origin,
      route.destination,
      route.distance_km || null,
      route.estimated_duration_hours || null,
      route.toll_cost || null,
      route.standard_freight_rate || null,
      route.notes || null
    );

    return this.db.prepare('SELECT * FROM routes WHERE rowid = ?').get(result.lastInsertRowid) as Route;
  }

  update(id: string, updates: Partial<Omit<Route, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): Route {
    const fields = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(', ');

    const values = Object.values(updates);
    values.push(id);

    this.db
      .prepare(`UPDATE routes SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...values);

    return this.findById(id) as Route;
  }

  findByStatus(status: string): Route[] {
    return this.db
      .prepare('SELECT * FROM routes WHERE status = ? AND is_deleted = 0 ORDER BY created_at DESC')
      .all(status) as Route[];
  }
  /**
   * Soft delete route and update code to allow reuse
   */
  softDelete(id: string): void {
    this.db
      .prepare(
        "UPDATE routes SET is_deleted = 1, route_code = route_code || '_deleted_' || strftime('%s', 'now'), updated_at = datetime('now') WHERE id = ?"
      )
      .run(id);
  }

  /**
   * Get next route code in format TD0000 (4 digits)
   * Uses centralized codegen module
   */
  getNextCode(): string {
    const allCodes = this.db
      .prepare(`SELECT route_code FROM routes WHERE is_deleted = 0`)
      .all() as { route_code: string }[];

    const existingCodes = allCodes.map(row => row.route_code);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { routeCode } = require('@/utils/codegen');
    return routeCode.getNext(null, existingCodes);
  }
}
