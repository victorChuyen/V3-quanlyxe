/**
 * Vehicle Service
 * Góc nhìn Giám đốc: Xe là tài sản, không thể xóa/ngưng bừa bãi
 */

import type { Vehicle } from '@/shared/types/domain';
import { RepositoryFactory } from '../repositories/RepositoryFactory';

export class VehicleService {
  static getAll(limit = 100, offset = 0): Vehicle[] {
    return RepositoryFactory.getInstance().vehicles.findAll(limit, offset);
  }

  static getById(id: string): Vehicle | null {
    return RepositoryFactory.getInstance().vehicles.findById(id);
  }

  static search(term: string, limit = 50): Vehicle[] {
    return RepositoryFactory.getInstance().vehicles.search(term, limit);
  }

  static getByStatus(status: string, limit = 100): Vehicle[] {
    return RepositoryFactory.getInstance().vehicles.findByStatus(status, limit);
  }

  static count(): number {
    return RepositoryFactory.getInstance().vehicles.count();
  }

  /**
   * Tạo xe - phải có thông tin tối thiểu
   */
  static create(vehicle: Omit<Vehicle, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Vehicle {
    if (!vehicle.vehicle_code) {
      vehicle.vehicle_code = this.getNextCode();
    }
    // Phải có biển số
    if (!vehicle.license_plate || vehicle.license_plate.trim() === '') {
      throw new Error('Biển số xe là bắt buộc.');
    }
    // Tải trọng phải > 0
    if (vehicle.capacity_tons !== undefined && vehicle.capacity_tons !== null && vehicle.capacity_tons <= 0) {
      throw new Error('Tải trọng xe phải lớn hơn 0.');
    }
    return RepositoryFactory.getInstance().vehicles.create(vehicle);
  }

  /**
   * Cập nhật xe - block ngưng hoạt động khi có chuyến active
   */
  static update(id: string, updates: Partial<Omit<Vehicle, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): Vehicle {
    if (updates.vehicle_code === "") {
      delete (updates as any).vehicle_code;
    }

    // Nếu đổi sang inactive/maintenance → kiểm tra có chuyến đang chạy không
    if (updates.status && updates.status !== 'active') {
      const db = RepositoryFactory.getInstance().getDb();
      const activeTrips = db.prepare(`
        SELECT COUNT(*) as c FROM trips 
        WHERE vehicle_id = ? AND status IN ('confirmed', 'dispatched', 'in_progress') AND is_deleted = 0
      `).get(id) as { c: number };

      if (activeTrips.c > 0) {
        const statusLabel = updates.status === 'maintenance' ? 'bảo trì' : 'ngưng hoạt động';
        throw new Error(`Xe đang có ${activeTrips.c} chuyến hoạt động, không thể chuyển sang ${statusLabel}. Vui lòng hoàn thành hoặc hủy các chuyến trước.`);
      }
    }

    // Tải trọng > 0
    if (updates.capacity_tons !== undefined && updates.capacity_tons !== null && updates.capacity_tons <= 0) {
      throw new Error('Tải trọng xe phải lớn hơn 0.');
    }

    return RepositoryFactory.getInstance().vehicles.update(id, updates);
  }

  /**
   * Xóa xe - block nếu có chuyến hoặc bảo trì liên quan
   * Góc nhìn Giám đốc: "Không thể xóa xe đang chạy trên đường"
   */
  static delete(id: string): void {
    const db = RepositoryFactory.getInstance().getDb();

    // Check chuyến active
    const activeTrips = db.prepare(`
      SELECT COUNT(*) as c FROM trips 
      WHERE vehicle_id = ? AND status IN ('confirmed', 'dispatched', 'in_progress') AND is_deleted = 0
    `).get(id) as { c: number };
    if (activeTrips.c > 0) {
      throw new Error(`Xe đang có ${activeTrips.c} chuyến hoạt động, không thể xóa.`);
    }

    // Check bảo trì đang thực hiện
    const activeMaint = db.prepare(`
      SELECT COUNT(*) as c FROM maintenance_orders 
      WHERE vehicle_id = ? AND status IN ('scheduled', 'in_progress') AND (is_deleted IS NULL OR is_deleted = 0)
    `).get(id) as { c: number };
    if (activeMaint.c > 0) {
      throw new Error(`Xe đang có ${activeMaint.c} lệnh bảo trì, không thể xóa.`);
    }

    RepositoryFactory.getInstance().vehicles.softDelete(id);
  }

  static getDashboardStats() {
    const repo = RepositoryFactory.getInstance().vehicles;
    const total = repo.count();
    const active = repo.findByStatus('active').length;
    const maintenance = repo.findByStatus('maintenance').length;
    const inactive = repo.findByStatus('inactive').length;

    return { total, active, maintenance, inactive };
  }

  static getNextCode(): string {
    return RepositoryFactory.getInstance().vehicles.getNextCode();
  }
}
