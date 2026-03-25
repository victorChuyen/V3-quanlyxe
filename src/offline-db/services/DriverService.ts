/**
 * Driver Service
 * Góc nhìn Giám đốc: Tài xế là nhân sự, không thể xóa/nghỉ khi đang chạy
 */

import type { Driver } from '@/shared/types/domain';
import { RepositoryFactory } from '../repositories/RepositoryFactory';

export class DriverService {
  static getAll(limit = 100, offset = 0): Driver[] {
    return RepositoryFactory.getInstance().drivers.findAll(limit, offset);
  }

  static getById(id: string): Driver | null {
    return RepositoryFactory.getInstance().drivers.findById(id);
  }

  static search(term: string, limit = 50): Driver[] {
    return RepositoryFactory.getInstance().drivers.search(term, limit);
  }

  static getByStatus(status: string): Driver[] {
    return RepositoryFactory.getInstance().drivers.findByStatus(status);
  }

  static getByAssignedVehicle(vehicleId: string): Driver | null {
    return RepositoryFactory.getInstance().drivers.findByAssignedVehicle(vehicleId);
  }

  static count(): number {
    return RepositoryFactory.getInstance().drivers.count();
  }

  /**
   * Tạo tài xế - phải có thông tin cơ bản
   */
  static create(driver: Omit<Driver, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Driver {
    if (!driver.driver_code) {
      driver.driver_code = this.getNextCode();
    }
    // Tên bắt buộc
    if (!driver.full_name || driver.full_name.trim() === '') {
      throw new Error('Tên tài xế là bắt buộc.');
    }
    // Số GPLX bắt buộc
    if (!driver.license_number || driver.license_number.trim() === '') {
      throw new Error('Số giấy phép lái xe là bắt buộc.');
    }
    return RepositoryFactory.getInstance().drivers.create(driver);
  }

  /**
   * Cập nhật tài xế - block nghỉ phép/ngưng khi đang có chuyến
   */
  static update(id: string, updates: Partial<Omit<Driver, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): Driver {
    if (updates.driver_code === "") {
      delete (updates as any).driver_code;
    }

    // Nếu chuyển sang on_leave/inactive → check chuyến đang chạy
    if (updates.status && updates.status !== 'active') {
      const db = RepositoryFactory.getInstance().getDb();
      const activeTrips = db.prepare(`
        SELECT COUNT(*) as c FROM trips 
        WHERE driver_id = ? AND status IN ('confirmed', 'dispatched', 'in_progress') AND is_deleted = 0
      `).get(id) as { c: number };

      if (activeTrips.c > 0) {
        const statusLabel = updates.status === 'on_leave' ? 'nghỉ phép' : 'ngưng hoạt động';
        throw new Error(`Tài xế đang có ${activeTrips.c} chuyến, không thể ${statusLabel}. Vui lòng hoàn thành hoặc đổi tài xế cho các chuyến trước.`);
      }
    }

    return RepositoryFactory.getInstance().drivers.update(id, updates);
  }

  /**
   * Xóa tài xế - block nếu có chuyến active
   */
  static delete(id: string): void {
    const db = RepositoryFactory.getInstance().getDb();
    const activeTrips = db.prepare(`
      SELECT COUNT(*) as c FROM trips 
      WHERE driver_id = ? AND status IN ('confirmed', 'dispatched', 'in_progress') AND is_deleted = 0
    `).get(id) as { c: number };

    if (activeTrips.c > 0) {
      throw new Error(`Tài xế đang có ${activeTrips.c} chuyến hoạt động, không thể xóa.`);
    }

    RepositoryFactory.getInstance().drivers.softDelete(id);
  }

  /**
   * Phân xe - chỉ tài xế active mới nhận xe
   */
  static assignVehicle(driverId: string, vehicleId: string | null): void {
    if (vehicleId) {
      const driver = this.getById(driverId);
      if (driver && driver.status !== 'active') {
        throw new Error('Chỉ tài xế đang hoạt động mới có thể nhận xe.');
      }
    }
    RepositoryFactory.getInstance().drivers.assignVehicle(driverId, vehicleId);
  }

  static getDashboardStats() {
    const repo = RepositoryFactory.getInstance().drivers;
    const total = repo.count();
    const active = repo.findByStatus('active').length;
    const onLeave = repo.findByStatus('on_leave').length;
    const inactive = repo.findByStatus('inactive').length;

    return { total, active, onLeave, inactive };
  }

  static getNextCode(): string {
    return RepositoryFactory.getInstance().drivers.getNextCode();
  }
}
