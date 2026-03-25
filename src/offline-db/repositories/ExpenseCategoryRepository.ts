import type { Database } from 'better-sqlite3';
import { BaseRepository } from './BaseRepository';
import type { ExpenseCategory } from '@/shared/types/domain';

export class ExpenseCategoryRepository extends BaseRepository<ExpenseCategory> {
    constructor(db: Database) {
        super(db, 'expense_categories');
    }

    // Override or extend methods if needed
    // BaseRepository provides getAll, getById, create, update, delete (soft delete usually)

    // Specific query if BaseRepository doesn't handle filtering/sorting exactly right for dropdowns
    // But getAll usually suffices.
}
