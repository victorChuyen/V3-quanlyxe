import { getDatabaseManager } from './index';
import type Database from 'better-sqlite3';

/**
 * Repository for Drivers table
 */
export class DriverRepository {
    private db: Database.Database;

    constructor() {
        this.db = getDatabaseManager().getDatabase();
    }

    list(): any[] {
        return this.db
            .prepare('SELECT * FROM drivers WHERE is_deleted = 0 ORDER BY created_at DESC')
            .all();
    }

    getById(id: string): any | null {
        return this.db
            .prepare('SELECT * FROM drivers WHERE id = ? AND is_deleted = 0')
            .get(id) || null;
    }

    search(term: string): any[] {
        const pattern = `%${term}%`;
        return this.db
            .prepare(`
        SELECT * FROM drivers 
        WHERE is_deleted = 0 
          AND (full_name LIKE ? OR driver_code LIKE ? OR phone LIKE ?)
        ORDER BY created_at DESC
      `)
            .all(pattern, pattern, pattern);
    }

    create(data: any): any {
        const stmt = this.db.prepare(`
      INSERT INTO drivers (
        driver_code, full_name, phone, status, base_salary, notes,
        license_number, license_class, license_expiry,
        health_check_expiry, date_of_birth, address,
        tax_code, id_card, id_issue_date, contract_type, assigned_vehicle_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

        const result = stmt.run(
            data.driver_code,
            data.full_name,
            data.phone || null,
            data.status || 'active',
            data.base_salary || 0,
            data.notes || null,
            data.license_number || null,
            data.license_class || null,
            data.license_expiry || null,
            data.health_check_expiry || null,
            data.date_of_birth || null,
            data.address || null,
            data.tax_code || null,
            data.id_card || null,
            data.id_issue_date || null,
            data.contract_type || null,
            data.assigned_vehicle_id || null
        );

        return this.getById(result.lastInsertRowid.toString());
    }

    update(id: string, data: any): any {
        const fields = Object.keys(data).map(key => `${key} = ?`).join(', ');
        const values = [...Object.values(data), id];
        this.db.prepare(`UPDATE drivers SET ${fields} WHERE id = ?`).run(...values);
        return this.getById(id);
    }

    softDelete(id: string): void {
        const timestamp = Date.now().toString(36);
        this.db.prepare(`
      UPDATE drivers SET
        is_deleted = 1,
        deleted_at = datetime('now'),
        driver_code = driver_code || '_del_' || ?
      WHERE id = ?
    `).run(timestamp, id);
    }

    listByStatus(status: string): any[] {
        return this.db
            .prepare('SELECT * FROM drivers WHERE status = ? AND is_deleted = 0 ORDER BY created_at DESC')
            .all(status);
    }
}

/**
 * Repository for Routes table
 */
export class RouteRepository {
    private db: Database.Database;

    constructor() {
        this.db = getDatabaseManager().getDatabase();
    }

    list(): any[] {
        return this.db
            .prepare('SELECT * FROM routes WHERE is_deleted = 0 ORDER BY created_at DESC')
            .all();
    }

    getById(id: string): any | null {
        return this.db
            .prepare('SELECT * FROM routes WHERE id = ? AND is_deleted = 0')
            .get(id) || null;
    }

    search(term: string): any[] {
        const pattern = `%${term}%`;
        return this.db
            .prepare(`
        SELECT * FROM routes 
        WHERE is_deleted = 0 
          AND (route_name LIKE ? OR route_code LIKE ? OR origin LIKE ? OR destination LIKE ?)
        ORDER BY created_at DESC
      `)
            .all(pattern, pattern, pattern, pattern);
    }

    create(data: any): any {
        const stmt = this.db.prepare(`
      INSERT INTO routes (
        route_code, route_name, origin, destination, distance_km, notes
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

        const result = stmt.run(
            data.route_code,
            data.route_name,
            data.origin,
            data.destination,
            data.distance_km || null,
            data.notes || null
        );

        return this.getById(result.lastInsertRowid.toString());
    }

    update(id: string, data: any): any {
        const fields = Object.keys(data).map(key => `${key} = ?`).join(', ');
        const values = [...Object.values(data), id];
        this.db.prepare(`UPDATE routes SET ${fields} WHERE id = ?`).run(...values);
        return this.getById(id);
    }

    softDelete(id: string): void {
        const timestamp = Date.now().toString(36);
        this.db.prepare(`
      UPDATE routes SET
        is_deleted = 1,
        deleted_at = datetime('now'),
        route_code = route_code || '_del_' || ?
      WHERE id = ?
    `).run(timestamp, id);
    }
}

/**
 * Repository for Customers table
 */
export class CustomerRepository {
    private db: Database.Database;

    constructor() {
        this.db = getDatabaseManager().getDatabase();
    }

    list(): any[] {
        return this.db
            .prepare('SELECT * FROM customers WHERE is_deleted = 0 ORDER BY created_at DESC')
            .all();
    }

    getById(id: string): any | null {
        return this.db
            .prepare('SELECT * FROM customers WHERE id = ? AND is_deleted = 0')
            .get(id) || null;
    }

    search(term: string): any[] {
        const pattern = `%${term}%`;
        return this.db
            .prepare(`
        SELECT * FROM customers 
        WHERE is_deleted = 0 
          AND (customer_name LIKE ? OR customer_code LIKE ? OR phone LIKE ?)
        ORDER BY created_at DESC
      `)
            .all(pattern, pattern, pattern);
    }

    create(data: any): any {
        const stmt = this.db.prepare(`
      INSERT INTO customers (
        customer_code, customer_name, phone, address, notes
      ) VALUES (?, ?, ?, ?, ?)
    `);

        const result = stmt.run(
            data.customer_code,
            data.customer_name,
            data.phone || null,
            data.address || null,
            data.notes || null
        );

        return this.getById(result.lastInsertRowid.toString());
    }

    update(id: string, data: any): any {
        const fields = Object.keys(data).map(key => `${key} = ?`).join(', ');
        const values = [...Object.values(data), id];
        this.db.prepare(`UPDATE customers SET ${fields} WHERE id = ?`).run(...values);
        return this.getById(id);
    }

    softDelete(id: string): void {
        const timestamp = Date.now().toString(36);
        this.db.prepare(`
      UPDATE customers SET
        is_deleted = 1,
        deleted_at = datetime('now'),
        customer_code = customer_code || '_del_' || ?
      WHERE id = ?
    `).run(timestamp, id);
    }
}

/**
 * Repository for Expenses table
 */
export class ExpenseRepository {
    private db: Database.Database;

    constructor() {
        this.db = getDatabaseManager().getDatabase();
    }

    list(): any[] {
        return this.db
            .prepare('SELECT * FROM expenses WHERE is_deleted = 0 ORDER BY expense_date DESC LIMIT 100')
            .all();
    }

    getById(id: string): any | null {
        return this.db
            .prepare('SELECT * FROM expenses WHERE id = ? AND is_deleted = 0')
            .get(id) || null;
    }

    listByTrip(tripId: string): any[] {
        return this.db
            .prepare('SELECT * FROM expenses WHERE trip_id = ? AND is_deleted = 0 ORDER BY expense_date DESC')
            .all(tripId);
    }

    listByStatus(status: string): any[] {
        return this.db
            .prepare('SELECT * FROM expenses WHERE status = ? AND is_deleted = 0 ORDER BY expense_date DESC')
            .all(status);
    }

    create(data: any): any {
        const stmt = this.db.prepare(`
      INSERT INTO expenses (
        expense_code, expense_date, category_id, trip_id, description, amount, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

        const result = stmt.run(
            data.expense_code,
            data.expense_date,
            data.category_id,
            data.trip_id || null,
            data.description,
            data.amount,
            data.status || 'draft',
            data.notes || null
        );

        return this.getById(result.lastInsertRowid.toString());
    }

    update(id: string, data: any): any {
        const fields = Object.keys(data).map(key => `${key} = ?`).join(', ');
        const values = [...Object.values(data), id];
        this.db.prepare(`UPDATE expenses SET ${fields} WHERE id = ?`).run(...values);
        return this.getById(id);
    }

    confirm(id: string): any {
        this.db.prepare(`
      UPDATE expenses SET 
        status = 'confirmed',
        confirmed_at = datetime('now')
      WHERE id = ?
    `).run(id);
        return this.getById(id);
    }

    softDelete(id: string): void {
        const timestamp = Date.now().toString(36);
        this.db.prepare(`
      UPDATE expenses SET
        is_deleted = 1,
        deleted_at = datetime('now'),
        expense_code = expense_code || '_del_' || ?
      WHERE id = ?
    `).run(timestamp, id);
    }
}

/**
 * Repository for Maintenance Orders table
 */
export class MaintenanceRepository {
    private db: Database.Database;

    constructor() {
        this.db = getDatabaseManager().getDatabase();
    }

    list(): any[] {
        return this.db
            .prepare('SELECT * FROM maintenance_orders WHERE is_deleted = 0 ORDER BY scheduled_date DESC LIMIT 100')
            .all();
    }

    getById(id: string): any | null {
        return this.db
            .prepare('SELECT * FROM maintenance_orders WHERE id = ? AND is_deleted = 0')
            .get(id) || null;
    }

    listByVehicle(vehicleId: string): any[] {
        return this.db
            .prepare('SELECT * FROM maintenance_orders WHERE vehicle_id = ? AND is_deleted = 0 ORDER BY scheduled_date DESC')
            .all(vehicleId);
    }

    listByStatus(status: string): any[] {
        return this.db
            .prepare('SELECT * FROM maintenance_orders WHERE status = ? AND is_deleted = 0 ORDER BY scheduled_date DESC')
            .all(status);
    }

    create(data: any): any {
        const stmt = this.db.prepare(`
      INSERT INTO maintenance_orders (
        order_code, vehicle_id, maintenance_type, description, scheduled_date, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

        const result = stmt.run(
            data.order_code,
            data.vehicle_id,
            data.maintenance_type,
            data.description || null,
            data.scheduled_date,
            data.status || 'scheduled',
            data.notes || null
        );

        return this.getById(result.lastInsertRowid.toString());
    }

    update(id: string, data: any): any {
        const fields = Object.keys(data).map(key => `${key} = ?`).join(', ');
        const values = [...Object.values(data), id];
        this.db.prepare(`UPDATE maintenance_orders SET ${fields} WHERE id = ?`).run(...values);
        return this.getById(id);
    }

    softDelete(id: string): void {
        const timestamp = Date.now().toString(36);
        this.db.prepare(`
      UPDATE maintenance_orders SET
        is_deleted = 1,
        deleted_at = datetime('now'),
        order_code = order_code || '_del_' || ?
      WHERE id = ?
    `).run(timestamp, id);
    }
}

// Export repository getters
export function getDriverRepository(): DriverRepository {
    return new DriverRepository();
}

export function getRouteRepository(): RouteRepository {
    return new RouteRepository();
}

export function getCustomerRepository(): CustomerRepository {
    return new CustomerRepository();
}

export function getExpenseRepository(): ExpenseRepository {
    return new ExpenseRepository();
}

export function getMaintenanceRepository(): MaintenanceRepository {
    return new MaintenanceRepository();
}
