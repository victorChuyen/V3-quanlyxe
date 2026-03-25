/**
 * Route Service
 * Góc nhìn Điều phối: Tuyến đường đang dùng không thể xóa
 */

import type { Route } from '@/shared/types/domain';
import { RepositoryFactory } from '../repositories/RepositoryFactory';

export class RouteService {
  static getAll(limit = 100, offset = 0): Route[] {
    return RepositoryFactory.getInstance().routes.findAll(limit, offset);
  }

  static getById(id: string): Route | null {
    return RepositoryFactory.getInstance().routes.findById(id);
  }

  static search(term: string, limit = 50): Route[] {
    return RepositoryFactory.getInstance().routes.search(term, limit);
  }

  static getByStatus(status: string): Route[] {
    return RepositoryFactory.getInstance().routes.findByStatus(status);
  }

  static count(): number {
    return RepositoryFactory.getInstance().routes.count();
  }

  /**
   * Tạo tuyến - phải có thông tin tối thiểu
   */
  static create(route: Omit<Route, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Route {
    // Khoảng cách phải > 0
    if (route.distance_km !== undefined && route.distance_km !== null && route.distance_km <= 0) {
      throw new Error('Khoảng cách tuyến đường phải lớn hơn 0 km.');
    }
    // Giá cước phải > 0
    if (route.standard_freight_rate !== undefined && route.standard_freight_rate !== null && route.standard_freight_rate <= 0) {
      throw new Error('Giá cước tiêu chuẩn phải lớn hơn 0.');
    }
    return RepositoryFactory.getInstance().routes.create(route);
  }

  static update(id: string, updates: Partial<Omit<Route, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): Route {
    // Khoảng cách phải > 0
    if (updates.distance_km !== undefined && updates.distance_km !== null && updates.distance_km <= 0) {
      throw new Error('Khoảng cách tuyến đường phải lớn hơn 0 km.');
    }
    // Giá cước phải > 0
    if (updates.standard_freight_rate !== undefined && updates.standard_freight_rate !== null && updates.standard_freight_rate <= 0) {
      throw new Error('Giá cước tiêu chuẩn phải lớn hơn 0.');
    }
    return RepositoryFactory.getInstance().routes.update(id, updates);
  }

  /**
   * Xóa tuyến - block nếu có chuyến đang dùng
   */
  static delete(id: string): void {
    const db = RepositoryFactory.getInstance().getDb();
    const activeTrips = db.prepare(`
      SELECT COUNT(*) as c FROM trips 
      WHERE route_id = ? AND status IN ('confirmed', 'dispatched', 'in_progress') AND is_deleted = 0
    `).get(id) as { c: number };

    if (activeTrips.c > 0) {
      throw new Error(`Tuyến đường đang có ${activeTrips.c} chuyến hoạt động, không thể xóa.`);
    }

    RepositoryFactory.getInstance().routes.softDelete(id);
  }

  static getNextCode(): string {
    return RepositoryFactory.getInstance().routes.getNextCode();
  }
}
