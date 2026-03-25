import { RepositoryFactory } from '../repositories/RepositoryFactory';
import type { Expense, ExpenseAllocation } from '@/shared/types/domain';
import { TripService } from './TripService';
import { validateExpenseTransition } from '../../domain/workflow/statusMachine';
import { strictlyPositiveNumberSchema, nonNegativeNumberSchema } from '../../domain/validators/metricValidators';

export class ExpenseService {
  /**
   * Kiểm tra chuyến có bị khóa không - Góc nhìn Kế toán:
   * "Chuyến đã đóng sổ = khóa sổ kế toán, không ai sửa chi phí được nữa"
   */
  private static checkTripLock(tripId: string | null | undefined): void {
    if (!tripId) return;
    const trip = TripService.getById(tripId);
    if (trip?.status === 'closed') {
      throw new Error('Chuyến đã đóng sổ kế toán, không thể thay đổi chi phí.');
    }
    if (trip?.status === 'cancelled') {
      throw new Error('Chuyến đã hủy, không thể thêm/sửa chi phí.');
    }
  }

  static getAll(limit?: number, offset?: number): Expense[] {
    return RepositoryFactory.getInstance().expenses.findAll(limit, offset);
  }

  static getById(id: string): Expense | null {
    return RepositoryFactory.getInstance().expenses.findById(id);
  }

  static getByTrip(tripId: string): Expense[] {
    return RepositoryFactory.getInstance().expenses.findByTrip(tripId);
  }

  static getByStatus(status: string, limit = 100): Expense[] {
    return RepositoryFactory.getInstance().expenses.findByStatus(status, limit);
  }

  static getByCategory(categoryId: string, limit = 100): Expense[] {
    const db = RepositoryFactory.getInstance().getDb();
    return db.prepare(`
      SELECT * FROM expenses 
      WHERE category_id = ? AND (is_deleted IS NULL OR is_deleted = 0)
      ORDER BY expense_date DESC
      LIMIT ?
    `).all(categoryId, limit) as Expense[];
  }

  static search(term: string): Expense[] {
    return RepositoryFactory.getInstance().expenses.search(term);
  }

  static count(): number {
    return RepositoryFactory.getInstance().expenses.count();
  }

  /**
   * Tạo chi phí - Góc nhìn Kế toán:
   * "Chi phí phải có giá trị > 0, gắn với chuyến hợp lệ"
   */
  static create(expense: any): Expense {
    this.checkTripLock(expense.trip_id);
    
    // Validation: metrics
    if (expense.amount !== undefined) nonNegativeNumberSchema.parse(expense.amount);
    if (expense.quantity !== undefined) nonNegativeNumberSchema.parse(expense.quantity);
    if (expense.unit_price !== undefined) nonNegativeNumberSchema.parse(expense.unit_price);
    
    // Amount must be strictly positive for active expenses
    if (expense.amount !== undefined && expense.amount <= 0 && expense.status !== 'cancelled') {
      throw new Error('Số tiền chi phí phải lớn hơn 0.');
    }

    return RepositoryFactory.getInstance().expenses.create(expense);
  }

  static update(id: string, updates: any): Expense {
    const existing = this.getById(id);
    if (!existing) throw new Error('Chi phí không tìm thấy.');

    // Block modification of confirmed expenses
    if (existing.status === 'confirmed' && !updates.status) {
      throw new Error('BLOCKED: Không thể sửa chi phí đã Xác Nhận. Vui lòng chuyển về Nháp trước.');
    }
    if (existing.status === 'cancelled') {
      throw new Error('Chi phí đã hủy, không thể chỉnh sửa.');
    }

    // Validate status transition  
    if (updates.status) {
      validateExpenseTransition(existing.status as any, updates.status as any);
    }

    this.checkTripLock(existing.trip_id);
    if (updates.trip_id && updates.trip_id !== existing?.trip_id) {
      this.checkTripLock(updates.trip_id);
    }

    // Validation: metrics
    if (updates.amount !== undefined) nonNegativeNumberSchema.parse(updates.amount);
    if (updates.quantity !== undefined) nonNegativeNumberSchema.parse(updates.quantity);
    if (updates.unit_price !== undefined) nonNegativeNumberSchema.parse(updates.unit_price);

    // Chi phí phải > 0
    if (updates.amount !== undefined && updates.amount <= 0 && (updates.status || existing.status) !== 'cancelled') {
      throw new Error('Số tiền chi phí phải lớn hơn 0.');
    }

    return RepositoryFactory.getInstance().expenses.update(id, updates);
  }

  static softDelete(id: string): void {
    const existing = this.getById(id);
    if (existing?.status === 'confirmed') {
      throw new Error('BLOCKED: Không thể xóa chi phí đã Xác Nhận.');
    }
    this.checkTripLock(existing?.trip_id);
    RepositoryFactory.getInstance().expenses.softDelete(id);
  }

  static confirm(id: string): Expense {
    const existing = this.getById(id);
    if (!existing) throw new Error('Chi phí không tìm thấy.');
    validateExpenseTransition(existing.status as any, 'confirmed');
    this.checkTripLock(existing?.trip_id);

    // === BUSINESS RULE: Enforce vehicle/driver assignment before confirming ===
    const db = RepositoryFactory.getInstance().getDb();
    const category = db.prepare(
      'SELECT category_type FROM expense_categories WHERE id = ?'
    ).get(existing.category_id) as { category_type: string } | undefined;

    if (category) {
      const cType = category.category_type;

      // Fuel, toll, maintenance expenses MUST have a vehicle
      if (['fuel', 'toll', 'maintenance'].includes(cType) && !existing.vehicle_id) {
        throw new Error(
          `Không thể Xác Nhận: Chi phí loại "${cType}" phải gắn với Xe (vehicle_id) trước khi xác nhận.`
        );
      }

      // Labor/salary expenses MUST have a driver
      if (cType === 'labor' && !existing.driver_id) {
        throw new Error(
          'Không thể Xác Nhận: Chi phí Nhân Công / Lương phải gắn với Tài Xế (driver_id) trước khi xác nhận.'
        );
      }
    }

    return RepositoryFactory.getInstance().expenses.confirm(id);
  }

  // Expense Allocations - Keep existing logic or verify if needed
  static listAllocations(expenseId: string): ExpenseAllocation[] {
    return RepositoryFactory.getInstance().expenses.listAllocations(expenseId);
  }

  static createAllocation(allocation: any): ExpenseAllocation {
    if (allocation.expense_id) {
      const expense = this.getById(allocation.expense_id);
      if (!expense) throw new Error('Chi phí không tồn tại.');
      this.checkTripLock(expense.trip_id);

      // Allocation Guard: Check amount limit
      const existingAllocations = this.listAllocations(allocation.expense_id);
      const currentTotal = existingAllocations.reduce((sum, a) => sum + (a.allocated_amount || 0), 0);
      if (currentTotal + (allocation.allocated_amount || 0) > (expense.amount || 0)) {
        throw new Error('BLOCKED: Tổng phân bổ vượt quá tổng số tiền chi phí.');
      }
    }
    return RepositoryFactory.getInstance().expenses.createAllocation(allocation);
  }

  static deleteAllocation(id: string): void {
    // Kiểm tra allocation thuộc trip đã đóng không
    const db = RepositoryFactory.getInstance().getDb();
    const alloc = db.prepare('SELECT expense_id FROM expense_allocations WHERE id = ?').get(id) as any;
    if (alloc?.expense_id) {
      const expense = this.getById(alloc.expense_id);
      this.checkTripLock(expense?.trip_id);
    }
    return RepositoryFactory.getInstance().expenses.deleteAllocation(id);
  }

  static getNextCode(): string {
    return RepositoryFactory.getInstance().expenses.getNextCode();
  }
}
