/**
 * Trip Service
 * 
 * IMPORTANT: All date parameters must be in user's local timezone (YYYY-MM-DD format)
 * Repository will normalize them to UTC for consistent database queries
 */

import type { Trip } from '@/shared/types/domain';
import { RepositoryFactory } from '../repositories/RepositoryFactory';
import { getDateRange } from '@/utils/date';
import { tripCode } from '@/utils/codegen';
import { validateDateRange, validateActualVsPlanned } from '../../domain/validators/dateValidators';
import { validateOdometer } from '../../domain/validators/metricValidators';
import { validateTransition, isTerminal } from '../../domain/workflow/statusMachine';

/**
 * Generate next trip code in format CD26020001 (CD + YYMM + 4 digits)
 */
function generateTripCode(): string {
  const allTrips = RepositoryFactory.getInstance().trips.findAll(9999, 0);
  const existingCodes = allTrips.map(t => t.trip_code);
  return tripCode.getNext(null, existingCodes);
}

export class TripService {
  static getAll(limit = 100, offset = 0): Trip[] {
    return RepositoryFactory.getInstance().trips.findAll(limit, offset);
  }

  static getById(id: string): Trip | null {
    return RepositoryFactory.getInstance().trips.findById(id);
  }

  static getByVehicle(vehicleId: string, limit = 50): Trip[] {
    return RepositoryFactory.getInstance().trips.findByVehicle(vehicleId, limit);
  }

  static getByDriver(driverId: string, limit = 50): Trip[] {
    return RepositoryFactory.getInstance().trips.findByDriver(driverId, limit);
  }

  static getByStatus(status: string, limit = 100): Trip[] {
    return RepositoryFactory.getInstance().trips.findByStatus(status, limit);
  }

  static getByCustomer(customerId: string, limit = 50): Trip[] {
    return RepositoryFactory.getInstance().trips.findByCustomer(customerId, limit);
  }

  static getByDateRange(startDate: string, endDate: string): Trip[] {
    // Parameters are in local timezone (YYYY-MM-DD format)
    // Repository will normalize to UTC
    return RepositoryFactory.getInstance().trips.findByDateRange(startDate, endDate);
  }

  static search(term: string): Trip[] {
    return RepositoryFactory.getInstance().trips.search(term);
  }

  static count(): number {
    return RepositoryFactory.getInstance().trips.count();
  }

  // Helper: Validate Status Transition (FORWARD-ONLY – LogisViet compliance)
  private static validateTransition(currentStatus: string, newStatus: string): void {
    // Forward-only state machine: NO reverse transitions allowed
    const validTransitions: Record<string, string[]> = {
      'draft': ['confirmed', 'cancelled'],
      'confirmed': ['dispatched', 'cancelled'],
      'dispatched': ['in_progress', 'cancelled'],
      'in_progress': ['completed', 'cancelled'],
      'completed': ['closed', 'cancelled'],
      'closed': [],      // Terminal – không thể thay đổi
      'cancelled': [],    // Terminal – không thể mở lại
    };

    if (currentStatus === newStatus) return;

    const statusLabels: Record<string, string> = {
      'draft': 'Nháp', 'confirmed': 'Đã xác nhận', 'dispatched': 'Đã điều phối',
      'in_progress': 'Đang chạy', 'completed': 'Hoàn thành', 'closed': 'Đã đóng', 'cancelled': 'Đã hủy'
    };

    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      throw new Error(
        `Không thể chuyển trạng thái từ "${statusLabels[currentStatus] || currentStatus}" sang "${statusLabels[newStatus] || newStatus}". Chỉ cho phép chuyển tiến, không được quay ngược.`
      );
    }
  }

  // Helper: Check Resource Availability (Vietnamese error messages)
  private static checkAvailability(vehicleId: string, driverId: string, startDate: string, endDate: string, excludeTripId?: string): void {
    const repo = RepositoryFactory.getInstance().trips as any;
    if (repo.findOverlappingTrips) {
      const conflicts = repo.findOverlappingTrips(vehicleId, driverId, startDate, endDate, excludeTripId);
      if (conflicts.length > 0) {
        const conflict = conflicts[0];
        if (conflict.vehicle_id === vehicleId) {
          throw new Error(
            `Xe đã được phân công chuyến ${conflict.trip_code} trong khoảng thời gian ${conflict.departure_date}. Vui lòng chọn xe khác hoặc đổi ngày.`
          );
        }
        if (conflict.driver_id === driverId) {
          throw new Error(
            `Tài xế đã được phân công chuyến ${conflict.trip_code} trong khoảng thời gian ${conflict.departure_date}. Vui lòng chọn tài xế khác hoặc đổi ngày.`
          );
        }
        // Fallback
        throw new Error(
          `Xung đột lịch trình: xe hoặc tài xế bận trong khoảng thời gian này (Mã chuyến: ${conflict.trip_code}).`
        );
      }
    }
  }

  // Helper: Check resource status — block inactive drivers & maintenance vehicles
  private static checkResourceStatus(vehicleId: string, driverId: string): void {
    const factory = RepositoryFactory.getInstance();
    const vehicle = (factory as any).vehicles?.findById?.(vehicleId);
    if (vehicle && vehicle.status !== 'active') {
      const statusLabel = vehicle.status === 'maintenance' ? 'đang bảo trì' : 'ngưng hoạt động';
      throw new Error(`Xe ${vehicle.license_plate || vehicle.vehicle_code} ${statusLabel}. Vui lòng chọn xe khác.`);
    }
    const driver = (factory as any).drivers?.findById?.(driverId);
    if (driver && driver.status !== 'active') {
      const statusLabel = driver.status === 'on_leave' ? 'đang nghỉ phép' : 'ngưng hoạt động';
      throw new Error(`Tài xế ${driver.full_name} ${statusLabel}. Vui lòng chọn tài xế khác.`);
    }
  }

  static create(trip: Omit<Trip, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Trip {
    if (!trip.trip_code) {
      trip.trip_code = generateTripCode();
    }

    // Validation: Date Logistics
    const dateRangeVal = validateDateRange(trip.departure_date, trip.planned_arrival_date);
    if (!dateRangeVal.isValid) throw new Error(dateRangeVal.error);

    // Check resource status (inactive driver, maintenance vehicle)
    if (trip.vehicle_id && trip.driver_id) {
      this.checkResourceStatus(trip.vehicle_id, trip.driver_id);
    }

    // Check conflicts if starting as active
    if (trip.status && trip.status !== 'draft' && trip.status !== 'cancelled') {
      this.checkAvailability(
        trip.vehicle_id,
        trip.driver_id,
        trip.departure_date,
        trip.planned_arrival_date || trip.departure_date
      );
    }

    return RepositoryFactory.getInstance().trips.create(trip);
  }

  static update(id: string, updates: Partial<Omit<Trip, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): Trip {
    const currentTrip = this.getById(id);
    if (!currentTrip) throw new Error('Trip not found');

    // 1. Prevent modification of Closed/Cancelled trips (Strict checks)
    if (isTerminal(currentTrip.status as any)) {
      if (currentTrip.status === 'closed') {
        throw new Error('BLOCKED: Không thể sửa chuyến đã Khóa Sổ. Vui lòng mở lại trước.');
      }
      if (currentTrip.status === 'cancelled' && !updates.status) {
        throw new Error('Chuyến đã hủy, không thể chỉnh sửa.');
      }
    }

    // 2. Validate Status Transition via imported rules
    if (updates.status) {
      validateTransition(currentTrip.status as any, updates.status as any);
    }

    // 3. Validate Date Range
    const newDeparture = updates.departure_date !== undefined ? updates.departure_date : currentTrip.departure_date;
    const newPlannedArrival = updates.planned_arrival_date !== undefined ? updates.planned_arrival_date : currentTrip.planned_arrival_date;
    const dateRangeVal = validateDateRange(newDeparture, newPlannedArrival);
    if (!dateRangeVal.isValid) throw new Error(dateRangeVal.error);

    // 4. Validate Odometer
    const newOdoStart = updates.start_odometer !== undefined ? updates.start_odometer : currentTrip.start_odometer;
    const newOdoEnd = updates.end_odometer !== undefined ? updates.end_odometer : currentTrip.end_odometer;
    const odoVal = validateOdometer(newOdoStart, newOdoEnd);
    if (!odoVal.isValid) throw new Error(odoVal.error);

    // 5. Block changing vehicle/driver when trip is in_progress
    if (currentTrip.status === 'in_progress') {
      if (updates.vehicle_id && updates.vehicle_id !== currentTrip.vehicle_id) {
        throw new Error('Chuyến đang chạy, không thể đổi xe. Vui lòng hoàn thành hoặc hủy chuyến trước.');
      }
      if (updates.driver_id && updates.driver_id !== currentTrip.driver_id) {
        throw new Error('Chuyến đang chạy, không thể đổi tài xế.');
      }
    }

    // 6. Check Conflicts if important fields change or status changes to active
    const newStatus = updates.status || currentTrip.status;
    const isActive = newStatus !== 'draft' && newStatus !== 'cancelled';

    if (isActive) {
      const vehicleId = updates.vehicle_id || currentTrip.vehicle_id;
      const driverId = updates.driver_id || currentTrip.driver_id;

      const isPromoting = (currentTrip.status === 'draft' || currentTrip.status === 'cancelled') && isActive;
      const isReschedule = updates.vehicle_id || updates.driver_id || updates.departure_date || updates.planned_arrival_date;

      if (isPromoting || isReschedule) {
        this.checkAvailability(vehicleId, driverId, newDeparture, newPlannedArrival || newDeparture, id);
      }
    }

    if (updates.trip_code === "") {
      delete (updates as any).trip_code;
    }

    // 7. Route terminal statuses to specific lifecycle methods to ensure all owner validations run
    if (updates.status === 'closed' && currentTrip.status !== 'closed') {
      const forceOverride = (updates as any).forceOverride === true;
      return this.close(id, forceOverride);
    }
    if (updates.status === 'dispatched' && currentTrip.status !== 'dispatched') {
      return this.dispatched(id);
    }
    if (updates.status === 'completed' && currentTrip.status !== 'completed') {
      return this.complete(id, currentTrip.actual_arrival_time || '', currentTrip.actual_distance_km || 0);
    }
    if (updates.status === 'confirmed' && currentTrip.status !== 'confirmed') {
      return this.confirm(id);
    }

    return RepositoryFactory.getInstance().trips.update(id, updates);
  }

  static delete(id: string): void {
    const currentTrip = this.getById(id);
    if (currentTrip?.status === 'closed') {
      throw new Error('BLOCKED: Không thể xóa chuyến đã Khóa Sổ.');
    }
    if (currentTrip?.status === 'cancelled') {
      throw new Error('Chuyến đã hủy, không thể xóa. Dữ liệu cần lưu trữ.');
    }
    // Block xóa chuyến đang vận hành - thực tế: xe đang chạy trên đường không thể xóa
    if (currentTrip?.status === 'in_progress') {
      throw new Error('Chuyến đang chạy, không thể xóa. Vui lòng hoàn thành hoặc hủy.');
    }
    if (currentTrip?.status === 'dispatched') {
      throw new Error('Chuyến đã điều phối, không thể xóa. Vui lòng hủy trước.');
    }
    if (currentTrip?.status === 'completed') {
      throw new Error('Chuyến đã hoàn thành, không thể xóa. Vui lòng đóng sổ.');
    }
    RepositoryFactory.getInstance().trips.softDelete(id);
  }

  /**
   * XÁC NHẬN CHUYẾN - Góc nhìn Giám đốc/Điều phối:
   * "Tôi xác nhận chuyến này đủ điều kiện chạy: có xe, có tài xế, có tuyến, có giá cước"
   */
  static confirm(id: string): Trip {
    const trip = this.getById(id);
    if (!trip) throw new Error('Chuyến không tìm thấy.');

    // Phải có xe
    if (!trip.vehicle_id) {
      throw new Error('Chưa phân công xe cho chuyến. Vui lòng chọn xe trước khi xác nhận.');
    }
    // Phải có tài xế
    if (!trip.driver_id) {
      throw new Error('Chưa phân công tài xế cho chuyến. Vui lòng chọn tài xế trước khi xác nhận.');
    }
    // Phải có tuyến đường
    if (!trip.route_id) {
      throw new Error('Chưa chọn tuyến đường. Vui lòng chọn tuyến trước khi xác nhận.');
    }
    // Phải có ngày khởi hành
    if (!trip.departure_date) {
      throw new Error('Chưa có ngày khởi hành. Vui lòng nhập ngày trước khi xác nhận.');
    }
    // Phải có doanh thu > 0 (đã thỏa thuận giá cước)
    if (!trip.total_revenue || trip.total_revenue <= 0) {
      throw new Error('Chưa có giá cước/doanh thu. Vui lòng nhập doanh thu trước khi xác nhận.');
    }

    // Check xe và tài xế active
    this.checkResourceStatus(trip.vehicle_id, trip.driver_id);

    // Check trọng lượng hàng vs tải trọng xe — quá tải = bị phạt CSGT + nguy hiểm
    if (trip.cargo_weight_tons && trip.cargo_weight_tons > 0) {
      const vehicle = (RepositoryFactory.getInstance() as any).vehicles?.findById?.(trip.vehicle_id);
      if (vehicle?.capacity_tons && trip.cargo_weight_tons > vehicle.capacity_tons) {
        throw new Error(
          `Hàng hóa (${trip.cargo_weight_tons} tấn) vượt tải trọng xe (${vehicle.capacity_tons} tấn). Quá tải bị phạt CSGT. Vui lòng giảm tải hoặc chọn xe lớn hơn.`
        );
      }
    }

    return this.update(id, { status: 'confirmed', confirmed_at: new Date().toISOString() });
  }

  /**
   * ĐÓNG SỔ - Góc nhìn Kế toán:
   * "Tôi khóa sổ chuyến này: doanh thu đã nhập, chi phí đã xác nhận, không ai sửa được nữa"
   */
  static close(id: string, forceOverride: boolean = false): Trip {
    const trip = this.getById(id);
    if (!trip) throw new Error('Chuyến không tìm thấy.');

    // Phải có doanh thu
    if (!trip.total_revenue || trip.total_revenue <= 0) {
      throw new Error('Không thể đóng sổ: Chuyến chưa có doanh thu.');
    }

    // Phải có ít nhất 1 chi phí confirmed
    const factory = RepositoryFactory.getInstance();
    const expenses = (factory as any).expenses?.findByTrip?.(id) || [];
    const confirmedExpenses = expenses.filter((e: any) => e.status === 'confirmed' && !e.is_deleted);
    if (confirmedExpenses.length === 0) {
      throw new Error(
        'Không thể đóng sổ: Chuyến chưa có chi phí nào được xác nhận. Vui lòng nhập và xác nhận chi phí trước khi đóng sổ.'
      );
    }

    // Block nếu còn chi phí draft chưa xử lý — kế toán phải xác nhận hoặc hủy trước khi đóng sổ
    const draftExpenses = expenses.filter((e: any) => e.status === 'draft' && !e.is_deleted);
    if (draftExpenses.length > 0) {
      throw new Error(
        `Không thể đóng sổ: Còn ${draftExpenses.length} phiếu chi phí ở trạng thái Nháp chưa xử lý. Vui lòng Xác Nhận hoặc Hủy các phiếu chi trước khi đóng sổ.`
      );
    }

    // === OWNER-LEVEL AUDIT: Chống kê khống chi phí (Fuel & Toll padding) ===
    const db = factory.getDb();
    const route = trip.route_id ? (factory as any).routes?.findById?.(trip.route_id) : null;
    
    let totalToll = 0;
    let totalFuelCost = 0;

    for (const exp of confirmedExpenses) {
      const cat = db.prepare('SELECT category_type FROM expense_categories WHERE id = ?').get(exp.category_id) as any;
      if (cat?.category_type === 'toll') totalToll += (exp.amount || 0);
      if (cat?.category_type === 'fuel') totalFuelCost += (exp.amount || 0);
    }

    // 1. Kiểm tra Cầu đường (Cho phép vượt max 20% do phí BOT có thể tăng nhẹ hoặc mua vé trạm lẻ)
    if (route?.toll_cost && route.toll_cost > 0) {
      if (totalToll > route.toll_cost * 1.2 && !forceOverride) {
        const err = new Error(
          `Cảnh báo Thất thoát: Tổng chi phí Cầu Đường (${totalToll.toLocaleString()}đ) vượt mức cho phép của tuyến ${route.route_name} (${route.toll_cost.toLocaleString()}đ) hơn 20%. Vui lòng yêu cầu Tài Xế giải trình trước khi đóng sổ.`
        );
        err.name = 'OverLimitError';
        throw err;
      }
    }

    // 2. Kiểm tra Nhiên liệu (Cho phép vượt max 20% do kẹt xe hoặc giá dầu biến động)
    if (route?.fuel_cost_standard && route.fuel_cost_standard > 0) {
      if (totalFuelCost > route.fuel_cost_standard * 1.2 && !forceOverride) {
        const err = new Error(
          `Cảnh báo Thất thoát: Tổng chi phí Nhiên Liệu (${totalFuelCost.toLocaleString()}đ) vượt định mức tuyến ${route.route_name} (${route.fuel_cost_standard.toLocaleString()}đ) hơn 20%. Vui lòng kiểm tra lại hóa đơn và số km trước khi đóng sổ.`
        );
        err.name = 'OverLimitError';
        throw err;
      }
    }

    // Cảnh báo nếu lỗ quá lớn (chi phí > 3x doanh thu) - có thể nhập sai
    const totalExpenses = confirmedExpenses.reduce((sum: number, e: any) => sum + (e.amount || 0), 0);
    if (totalExpenses > trip.total_revenue * 3) {
      throw new Error(
        `Cảnh báo: Chi phí (${totalExpenses.toLocaleString()}đ) gấp hơn 3 lần doanh thu (${trip.total_revenue.toLocaleString()}đ). Vui lòng kiểm tra lại số liệu.`
      );
    }

    return this.update(id, { status: 'closed', closed_at: new Date().toISOString() });
  }

  static dispatched(id: string): Trip {
    const trip = this.getById(id);
    if (trip) {
      this.checkResourceStatus(trip.vehicle_id, trip.driver_id);
      this.checkAvailability(
        trip.vehicle_id,
        trip.driver_id,
        trip.departure_date,
        trip.planned_arrival_date || trip.departure_date,
        id
      );

      // Check giấy phép xe: đăng kiểm + bảo hiểm — hết hạn = bị giữ xe
      const factory = RepositoryFactory.getInstance();
      const vehicle = (factory as any).vehicles?.findById?.(trip.vehicle_id);
      if (vehicle) {
        const today = new Date().toISOString().split('T')[0];
        if (vehicle.registration_expiry_date && vehicle.registration_expiry_date < today) {
          throw new Error(
            `Xe ${vehicle.license_plate} đã hết hạn đăng kiểm (${vehicle.registration_expiry_date}). Không thể điều xe ra đường.`
          );
        }
        if (vehicle.insurance_civil_expiry && vehicle.insurance_civil_expiry < today) {
          throw new Error(
            `Xe ${vehicle.license_plate} đã hết hạn bảo hiểm TNDS (${vehicle.insurance_civil_expiry}). Không thể điều xe ra đường.`
          );
        }
      }

      // Check giấy phép lái xe — hết hạn = bị phạt tài xế
      const driver = (factory as any).drivers?.findById?.(trip.driver_id);
      if (driver?.license_expiry) {
        const today = new Date().toISOString().split('T')[0];
        if (driver.license_expiry < today) {
          throw new Error(
            `Tài xế ${driver.full_name} đã hết hạn GPLX (${driver.license_expiry}). Không thể điều phối.`
          );
        }
      }
    }
    return this.update(id, { status: 'dispatched', dispatched_at: new Date().toISOString() });
  }

  static start(id: string, actualDepartureTime: string): Trip {
    return this.update(id, { status: 'in_progress', actual_departure_time: actualDepartureTime });
  }

  /**
   * HOÀN THÀNH CHUYẾN - Góc nhìn Tài xế/Điều phối:
   * "Xe đã về, phải ghi nhận quãng đường và ít nhất phải có chi phí dầu"
   */
  static complete(id: string, actualArrivalTime: string, actualDistanceKm: number): Trip {
    // Quãng đường phải > 0 - xe chạy xong phải có km
    if (!actualDistanceKm || actualDistanceKm <= 0) {
      throw new Error('Quãng đường thực tế phải > 0 km. Xe đã chạy phải có quãng đường.');
    }

    // Phải có ít nhất 1 chi phí (dầu, cầu đường...) - xe chạy không thể 0 chi phí
    const factory = RepositoryFactory.getInstance();
    const expenses = (factory as any).expenses?.findByTrip?.(id) || [];
    const activeExpenses = expenses.filter((e: any) => !e.is_deleted);
    if (activeExpenses.length === 0) {
      throw new Error(
        'Không thể hoàn thành: Chuyến chưa có chi phí nào (nhiên liệu, cầu đường...). Xe chạy phải phát sinh chi phí.'
      );
    }

    // Cập nhật ODO xe sau hoàn thành — giữ ODO liên tục giữa các chuyến
    const trip = this.getById(id);
    if (trip?.end_odometer && trip.end_odometer > 0) {
      const factory = RepositoryFactory.getInstance();
      const vehicle = (factory as any).vehicles?.findById?.(trip.vehicle_id);
      if (vehicle && (!vehicle.current_odometer || trip.end_odometer > vehicle.current_odometer)) {
        (factory as any).vehicles?.update?.(trip.vehicle_id, { current_odometer: trip.end_odometer });
      }
    }

    return this.update(id, {
      status: 'completed',
      actual_arrival_time: actualArrivalTime,
      actual_distance_km: actualDistanceKm
    });
  }

  static cancel(id: string): Trip {
    return this.update(id, { status: 'cancelled', cancelled_at: new Date().toISOString() });
  }

  static getStats(dateFrom?: string, dateTo?: string) {
    // If dates provided, they should be in local timezone format (YYYY-MM-DD)
    // Repository will normalize to UTC
    return RepositoryFactory.getInstance().trips.getStats(dateFrom, dateTo);
  }

  static getDashboardStats() {
    const stats = this.getStats();
    return {
      total: (stats as any)?.total_trips || 0,
      completed: (stats as any)?.completed_trips || 0,
      inProgress: (stats as any)?.in_progress_trips || 0,
      pending: (stats as any)?.pending_trips || 0,
    };
  }

  static getNextCode(): string {
    return generateTripCode();
  }
}
