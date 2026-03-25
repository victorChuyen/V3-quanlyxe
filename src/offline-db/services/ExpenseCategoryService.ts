import { RepositoryFactory } from '../repositories/RepositoryFactory';
import type { ExpenseCategory } from '@/shared/types/domain';

export class ExpenseCategoryService {
    static getAll(limit = 100, offset = 0): ExpenseCategory[] {
        const db = RepositoryFactory.getInstance().getDb();
        return db.prepare(`
      SELECT * FROM expense_categories 
      WHERE (is_deleted IS NULL OR is_deleted = 0)
      ORDER BY category_name ASC
      LIMIT ? OFFSET ?
    `).all(limit, offset) as ExpenseCategory[];
    }

    static getById(id: string): ExpenseCategory | null {
        const db = RepositoryFactory.getInstance().getDb();
        return db.prepare(`
      SELECT * FROM expense_categories WHERE id = ? AND (is_deleted IS NULL OR is_deleted = 0)
    `).get(id) as ExpenseCategory | null;
    }
}
