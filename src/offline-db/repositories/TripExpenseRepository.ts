/**
 * Trip Expense Repository
 */

import type Database from 'better-sqlite3';
import type { TripExpense } from '@/shared/types/domain';
import { BaseRepository } from './BaseRepository';

export class TripExpenseRepository extends BaseRepository<TripExpense> {
  constructor(db: Database.Database) {
    super(db, 'trip_expenses');
  }

  findByTrip(tripId: string): TripExpense[] {
    return this.db
      .prepare('SELECT * FROM trip_expenses WHERE trip_id = ? AND is_deleted = 0 ORDER BY created_at DESC')
      .all(tripId) as TripExpense[];
  }

  findByType(type: string, limit = 100): TripExpense[] {
    return this.db
      .prepare(
        `SELECT * FROM trip_expenses WHERE expense_type = ? AND is_deleted = 0 
         ORDER BY created_at DESC LIMIT ?`
      )
      .all(type, limit) as TripExpense[];
  }

  getTotalByTrip(tripId: string): number {
    const result = this.db
      .prepare('SELECT SUM(amount) as total FROM trip_expenses WHERE trip_id = ? AND is_deleted = 0')
      .get(tripId) as { total: number | null };
    return result.total || 0;
  }

  getTotalByType(tripId: string, type: string): number {
    const result = this.db
      .prepare(
        'SELECT SUM(amount) as total FROM trip_expenses WHERE trip_id = ? AND expense_type = ? AND is_deleted = 0'
      )
      .get(tripId, type) as { total: number | null };
    return result.total || 0;
  }

  create(expense: Omit<TripExpense, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): TripExpense {
    const stmt = this.db.prepare(
      `INSERT INTO trip_expenses (
        trip_id, expense_type, amount, currency, description, receipt_date
      ) VALUES (?, ?, ?, ?, ?, ?)`
    );

    const result = stmt.run(
      expense.trip_id,
      expense.expense_type,
      expense.amount,
      expense.currency,
      expense.description || null,
      expense.receipt_date
    );

    return this.findById(result.lastInsertRowid as string) as TripExpense;
  }

  update(id: string, updates: Partial<Omit<TripExpense, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): TripExpense {
    const fields = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(', ');

    const values = Object.values(updates);
    values.push(id);

    this.db
      .prepare(`UPDATE trip_expenses SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...values);

    return this.findById(id) as TripExpense;
  }
}
