/**
 * Customer Service
 * Góc nhìn Giám đốc: Khách hàng có đơn/chuyến không thể xóa
 */

import type { Customer } from '@/shared/types/domain';
import { RepositoryFactory } from '../repositories/RepositoryFactory';

export class CustomerService {
  static getAll(limit = 100, offset = 0): Customer[] {
    return RepositoryFactory.getInstance().customers.findAll(limit, offset);
  }

  static getById(id: string): Customer | null {
    return RepositoryFactory.getInstance().customers.findById(id);
  }

  static search(term: string, limit = 50): Customer[] {
    return RepositoryFactory.getInstance().customers.search(term, limit);
  }

  static count(): number {
    return RepositoryFactory.getInstance().customers.count();
  }

  /**
   * Tạo khách hàng - phải có tên
   */
  static create(customer: Omit<Customer, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Customer {
    if (!customer.customer_name || customer.customer_name.trim() === '') {
      throw new Error('Tên khách hàng là bắt buộc.');
    }
    return RepositoryFactory.getInstance().customers.create(customer);
  }

  static update(id: string, updates: Partial<Omit<Customer, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): Customer {
    return RepositoryFactory.getInstance().customers.update(id, updates);
  }

  /**
   * Xóa khách hàng - block nếu có đơn hàng hoặc chuyến liên quan
   */
  static delete(id: string): void {
    const db = RepositoryFactory.getInstance().getDb();

    // Check đơn hàng active
    const activeOrders = db.prepare(`
      SELECT COUNT(*) as c FROM transport_orders 
      WHERE customer_id = ? AND status IN ('draft', 'confirmed', 'in_progress') AND is_deleted = 0
    `).get(id) as { c: number };
    if (activeOrders.c > 0) {
      throw new Error(`Khách hàng đang có ${activeOrders.c} đơn hàng, không thể xóa.`);
    }

    // Check chuyến active
    const activeTrips = db.prepare(`
      SELECT COUNT(*) as c FROM trips 
      WHERE customer_id = ? AND status IN ('confirmed', 'dispatched', 'in_progress') AND is_deleted = 0
    `).get(id) as { c: number };
    if (activeTrips.c > 0) {
      throw new Error(`Khách hàng đang có ${activeTrips.c} chuyến hoạt động, không thể xóa.`);
    }

    RepositoryFactory.getInstance().customers.softDelete(id);
  }

  static getNextCode(): string {
    return RepositoryFactory.getInstance().customers.getNextCode();
  }
}
