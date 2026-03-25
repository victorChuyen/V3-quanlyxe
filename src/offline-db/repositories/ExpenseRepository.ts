/**
 * Expense Repository
 */

import type Database from 'better-sqlite3';
import type { Expense, ExpenseAllocation } from '@/shared/types/domain';
import { BaseRepository } from './BaseRepository';

/** Expense row with LEFT JOIN relations unflattened */
export interface ExpenseWithRelations extends Expense {
    category?: { id: string; category_code: string; category_name: string; category_type: string } | null;
    trip?: { id: string; trip_code: string; status?: string } | null;
    vehicle?: { id: string; license_plate: string; vehicle_code?: string } | null;
    driver?: { id: string; full_name: string; driver_code?: string } | null;
}

/** Allocation row with joined trip_code */
export interface ExpenseAllocationWithTrip extends ExpenseAllocation {
    trip_code?: string;
}

export class ExpenseRepository extends BaseRepository<Expense> {
    constructor(db: Database.Database) {
        super(db, 'expenses');
    }

    /**
     * Helper: unflatten dot-notation keys into nested objects
     * e.g. { "category.id": 1, "category.category_name": "Fuel" }
     * becomes { category: { id: 1, category_name: "Fuel" } }
     */
    private unflattenRow(row: Record<string, unknown>): ExpenseWithRelations {
        const result: Record<string, unknown> = {};
        for (const key of Object.keys(row)) {
            if (key.includes('.')) {
                const [parent, child] = key.split('.');
                if (!result[parent]) result[parent] = {};
                (result[parent] as Record<string, unknown>)[child] = row[key];
            } else {
                result[key] = row[key];
            }
        }
        // Set nested objects to null if their id is null (no match from LEFT JOIN)
        for (const nested of ['category', 'trip', 'vehicle', 'driver']) {
            if (result[nested] && (result[nested] as Record<string, unknown>).id == null) {
                result[nested] = null;
            }
        }
        return result as unknown as ExpenseWithRelations;
    }

    /**
     * Override findAll to include related entities
     */
    findAll(limit?: number, offset = 0): ExpenseWithRelations[] {
        const baseQuery = `
            SELECT e.*, 
                   ec.id as "category.id",
                   ec.category_code as "category.category_code",
                   ec.category_name as "category.category_name",
                   ec.category_type as "category.category_type",
                   t.id as "trip.id",
                   t.trip_code as "trip.trip_code",
                   t.status as "trip.status",
                   v.id as "vehicle.id",
                   v.license_plate as "vehicle.license_plate",
                   v.vehicle_code as "vehicle.vehicle_code",
                   d.id as "driver.id",
                   d.full_name as "driver.full_name",
                   d.driver_code as "driver.driver_code"
            FROM expenses e
            LEFT JOIN expense_categories ec ON e.category_id = ec.id
            LEFT JOIN trips t ON e.trip_id = t.id
            LEFT JOIN vehicles v ON e.vehicle_id = v.id
            LEFT JOIN drivers d ON e.driver_id = d.id
            WHERE e.is_deleted = 0
            ORDER BY e.created_at DESC
        `;

        let rows;
        if (limit != null && limit > 0) {
            rows = this.db.prepare(baseQuery + ` LIMIT ? OFFSET ?`).all(limit, offset);
        } else {
            rows = this.db.prepare(baseQuery).all();
        }
        return rows.map(row => this.unflattenRow(row as Record<string, unknown>));
    }

    findByTrip(tripId: string): ExpenseWithRelations[] {
        const query = `
            SELECT e.*, 
                   ec.id as "category.id",
                   ec.category_code as "category.category_code",
                   ec.category_name as "category.category_name",
                   ec.category_type as "category.category_type",
                   t.id as "trip.id",
                   t.trip_code as "trip.trip_code",
                   v.id as "vehicle.id",
                   v.license_plate as "vehicle.license_plate",
                   d.id as "driver.id",
                   d.full_name as "driver.full_name"
            FROM expenses e
            LEFT JOIN expense_categories ec ON e.category_id = ec.id
            LEFT JOIN trips t ON e.trip_id = t.id
            LEFT JOIN vehicles v ON e.vehicle_id = v.id
            LEFT JOIN drivers d ON e.driver_id = d.id
            WHERE e.trip_id = ? AND e.is_deleted = 0
            ORDER BY e.created_at DESC
        `;
        const rows = this.db.prepare(query).all(tripId);
        return rows.map(row => this.unflattenRow(row as Record<string, unknown>));
    }

    findByStatus(status: string, limit = 100): Expense[] {
        return this.db
            .prepare(
                `SELECT * FROM expenses WHERE status = ? AND is_deleted = 0 
         ORDER BY created_at DESC LIMIT ?`
            )
            .all(status, limit) as Expense[];
    }

    search(term: string): Expense[] {
        return this.db
            .prepare(
                `SELECT * FROM expenses 
         WHERE is_deleted = 0 AND (
           expense_code LIKE ? OR description LIKE ? OR vendor_name LIKE ? OR document_number LIKE ?
         ) ORDER BY created_at DESC LIMIT 50`
            )
            .all(`%${term}%`, `%${term}%`, `%${term}%`, `%${term}%`) as Expense[];
    }

    create(expense: Omit<Expense, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Expense {
        const stmt = this.db.prepare(
            `INSERT INTO expenses (
        expense_code, expense_date, category_id, trip_id, vehicle_id, driver_id,
        description, amount, quantity, unit_price, document_number, document_date,
        vendor_name, status, confirmed_at, confirmed_by, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );

        const result = stmt.run(
            expense.expense_code,
            expense.expense_date,
            expense.category_id,
            expense.trip_id || null,
            expense.vehicle_id || null,
            expense.driver_id || null,
            expense.description,
            expense.amount,
            expense.quantity || 1,
            expense.unit_price || expense.amount,
            expense.document_number || null,
            expense.document_date || null,
            expense.vendor_name || null,
            expense.status || 'draft',
            expense.confirmed_at || null,
            expense.confirmed_by || null,
            expense.notes || null
        );

        return this.db.prepare('SELECT * FROM expenses WHERE rowid = ?').get(result.lastInsertRowid) as Expense;
    }

    update(id: string, updates: Partial<Omit<Expense, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): Expense {
        const fields = Object.keys(updates)
            .map((key) => `${key} = ?`)
            .join(', ');

        if (fields.length === 0) return this.findById(id) as Expense;

        const values = Object.values(updates);
        values.push(id);

        this.db
            .prepare(`UPDATE expenses SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
            .run(...values);

        return this.findById(id) as Expense;
    }

    confirm(id: string): Expense {
        this.db
            .prepare(
                `UPDATE expenses 
         SET status = 'confirmed', confirmed_at = datetime('now'), updated_at = datetime('now') 
         WHERE id = ?`
            )
            .run(id);
        return this.findById(id) as Expense;
    }

    listAllocations(expenseId: string): ExpenseAllocationWithTrip[] {
        return this.db
            .prepare(
                `SELECT ea.*, t.trip_code 
                 FROM expense_allocations ea
                 LEFT JOIN trips t ON ea.trip_id = t.id
                 WHERE ea.expense_id = ?`
            )
            .all(expenseId) as ExpenseAllocationWithTrip[];
    }

    createAllocation(allocation: Omit<ExpenseAllocation, 'id' | 'created_at'>): ExpenseAllocationWithTrip {
        // Validate allocation_percentage bounds (0-100)
        if (allocation.allocation_percentage != null) {
            if (allocation.allocation_percentage < 0 || allocation.allocation_percentage > 100) {
                throw new Error('Phần trăm phân bổ phải từ 0 đến 100');
            }
        }

        // Check total allocation percentage doesn't exceed 100%
        const existing = this.db.prepare(`
            SELECT COALESCE(SUM(allocation_percentage), 0) as total
            FROM expense_allocations
            WHERE expense_id = ?
        `).get(allocation.expense_id) as { total: number } | undefined;

        const currentTotal = existing?.total || 0;
        const newPercentage = allocation.allocation_percentage || 0;

        if (currentTotal + newPercentage > 100) {
            throw new Error(`Tổng phân bổ vượt 100%: ${currentTotal}% + ${newPercentage}% = ${currentTotal + newPercentage}%`);
        }

        const stmt = this.db.prepare(
            `INSERT INTO expense_allocations (
                expense_id, trip_id, allocated_amount, allocation_percentage, notes
            ) VALUES (?, ?, ?, ?, ?)`
        );

        const result = stmt.run(
            allocation.expense_id,
            allocation.trip_id,
            allocation.allocated_amount,
            allocation.allocation_percentage,
            allocation.notes || null
        );

        return this.db.prepare('SELECT * FROM expense_allocations WHERE rowid = ?').get(result.lastInsertRowid) as ExpenseAllocationWithTrip;
    }

    deleteAllocation(id: string): void {
        this.db.prepare('DELETE FROM expense_allocations WHERE id = ?').run(id);
    }

    /**
     * Get next expense code in format CP26020001 (YYMM + 4 digits)
     * Uses centralized codegen module
     */
    getNextCode(): string {
        const allCodes = this.db
            .prepare(`SELECT expense_code FROM expenses WHERE is_deleted = 0`)
            .all() as { expense_code: string }[];

        const existingCodes = allCodes.map(row => row.expense_code);
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { expenseCode } = require('@/utils/codegen');
        return expenseCode.getNext(null, existingCodes);
    }
}
