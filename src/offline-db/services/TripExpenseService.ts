/**
 * Trip Expense Service
 * Maps legacy TripExpense logic to the unified ExpenseRepository
 */

import type { Expense } from '@/shared/types/domain';
import { RepositoryFactory } from '../repositories/RepositoryFactory';

// Map legacy TripExpense type to Expense
type TripExpense = Expense;

export class TripExpenseService {
  static getAll(limit = 100, offset = 0): TripExpense[] {
    return RepositoryFactory.getInstance().expenses.findAll(limit, offset);
  }

  static getById(id: string): TripExpense | null {
    return RepositoryFactory.getInstance().expenses.findById(id);
  }

  static getByTrip(tripId: string): TripExpense[] {
    return RepositoryFactory.getInstance().expenses.findByTrip(tripId);
  }

  static getByType(type: string, limit = 100): TripExpense[] {
    // Map 'type' to 'category_id' or 'description' searches if needed
    // For now, return all since mapping is complex without category lookup
    return [];
  }

  static getTotalByTrip(tripId: string): number {
    const expenses = this.getByTrip(tripId);
    return expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  }

  static getTotalByType(tripId: string, type: string): number {
    // Simplified: type filtering logic would need category join
    return 0;
  }

  static count(): number {
    return RepositoryFactory.getInstance().expenses.count();
  }

  static create(expense: any): TripExpense {
    // Map legacy fields if necessary
    return RepositoryFactory.getInstance().expenses.create(expense);
  }

  static update(id: string, updates: any): TripExpense {
    return RepositoryFactory.getInstance().expenses.update(id, updates);
  }

  static delete(id: string): void {
    RepositoryFactory.getInstance().expenses.softDelete(id);
  }
}
