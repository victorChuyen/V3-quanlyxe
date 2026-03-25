/**
 * Maintenance Service
 * Góc nhìn Quản lý gara: Bảo trì phải có chi phí, xe phải tồn tại
 */

import { RepositoryFactory } from '../repositories/RepositoryFactory';
import { validateMaintenanceTransition } from '../../domain/workflow/statusMachine';
import { nonNegativeNumberSchema } from '../../domain/validators/metricValidators';
import { dateStringSchema } from '../../domain/validators/dateValidators';

export interface AdminOverrideOptions {
  adminOverride?: boolean;
  reason?: string;
  userId?: string;
}

export interface MaintenanceOrder {
  id: string;
  order_code: string;
  vehicle_id: string;
  maintenance_type: string;
  description?: string;
  scheduled_date: string;
  started_at?: string;
  completed_at?: string;
  odometer_at_service?: number;
  next_service_km?: number;
  next_service_date?: string;
  labor_cost?: number;
  parts_cost?: number;
  total_cost?: number;
  vendor_name?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
  is_deleted?: number;
  created_at?: string;
  updated_at?: string;
}

export class MaintenanceService {
  static getAll(limit = 100, offset = 0): MaintenanceOrder[] {
    const db = RepositoryFactory.getInstance().getDb();
    return db.prepare(`
      SELECT * FROM maintenance_orders 
      WHERE (is_deleted IS NULL OR is_deleted = 0)
      ORDER BY scheduled_date DESC
      LIMIT ? OFFSET ?
    `).all(limit, offset) as MaintenanceOrder[];
  }

  static getById(id: string): MaintenanceOrder | null {
    const db = RepositoryFactory.getInstance().getDb();
    return db.prepare(`
      SELECT * FROM maintenance_orders WHERE id = ? AND (is_deleted IS NULL OR is_deleted = 0)
    `).get(id) as MaintenanceOrder | null;
  }

  static getByVehicle(vehicleId: string): MaintenanceOrder[] {
    const db = RepositoryFactory.getInstance().getDb();
    return db.prepare(`
      SELECT * FROM maintenance_orders 
      WHERE vehicle_id = ? AND (is_deleted IS NULL OR is_deleted = 0)
      ORDER BY scheduled_date DESC
    `).all(vehicleId) as MaintenanceOrder[];
  }

  static getByStatus(status: string, limit = 100): MaintenanceOrder[] {
    const db = RepositoryFactory.getInstance().getDb();
    return db.prepare(`
      SELECT * FROM maintenance_orders 
      WHERE status = ? AND (is_deleted IS NULL OR is_deleted = 0)
      ORDER BY scheduled_date DESC
      LIMIT ?
    `).all(status, limit) as MaintenanceOrder[];
  }

  static getUpcoming(limit = 50): MaintenanceOrder[] {
    const db = RepositoryFactory.getInstance().getDb();
    return db.prepare(`
      SELECT * FROM maintenance_orders 
      WHERE status IN ('scheduled', 'in_progress') AND (is_deleted IS NULL OR is_deleted = 0)
      ORDER BY scheduled_date ASC
      LIMIT ?
    `).all(limit) as MaintenanceOrder[];
  }

  static count(): number {
    const db = RepositoryFactory.getInstance().getDb();
    const result = db.prepare(`
      SELECT COUNT(*) as count FROM maintenance_orders WHERE (is_deleted IS NULL OR is_deleted = 0)
    `).get() as { count: number };
    return result.count;
  }

  static create(order: Omit<MaintenanceOrder, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): MaintenanceOrder {
    const db = RepositoryFactory.getInstance().getDb();

    // Xe phải tồn tại
    if (!order.vehicle_id) {
      throw new Error('Phải chọn xe cần bảo trì.');
    }
    const vehicle = db.prepare('SELECT id FROM vehicles WHERE id = ? AND (is_deleted IS NULL OR is_deleted = 0)').get(order.vehicle_id);
    if (!vehicle) {
      throw new Error('Xe không tồn tại hoặc đã bị xóa.');
    }

    // Validation: Date & Metrics
    dateStringSchema.parse(order.scheduled_date);
    if (order.next_service_date) dateStringSchema.parse(order.next_service_date);
    if (order.labor_cost !== undefined) nonNegativeNumberSchema.parse(order.labor_cost);
    if (order.parts_cost !== undefined) nonNegativeNumberSchema.parse(order.parts_cost);
    
    // Check for duplicate: same vehicle, same scheduled_date
    const existing = db.prepare(`
      SELECT id FROM maintenance_orders 
      WHERE vehicle_id = ? AND date(scheduled_date) = date(?)
      AND (is_deleted IS NULL OR is_deleted = 0)
    `).get(order.vehicle_id, order.scheduled_date);

    if (existing) {
      throw new Error(`Xe này đã có lịch bảo trì vào ngày ${order.scheduled_date}`);
    }

    const id = `maint_${Date.now()}`;
    const now = new Date().toISOString();

    // Calculate total cost if not provided
    const totalCost = order.total_cost || ((order.labor_cost || 0) + (order.parts_cost || 0));

    db.prepare(`
      INSERT INTO maintenance_orders (
        id, order_code, vehicle_id, maintenance_type, description, 
        scheduled_date, completed_at, 
        odometer_at_service, next_service_km, next_service_date,
        labor_cost, parts_cost, total_cost, 
        vendor_name, status, notes,
        created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      order.order_code,
      order.vehicle_id,
      order.maintenance_type,
      order.description || null,
      order.scheduled_date,
      order.completed_at || null,
      order.odometer_at_service || null,
      order.next_service_km || null,
      order.next_service_date || null,
      order.labor_cost || 0,
      order.parts_cost || 0,
      totalCost,
      order.vendor_name || null,
      order.status,
      order.notes || null,
      now,
      now
    );

    return this.getById(id)!;
  }

  // Removed local validateMaintenanceTransition in favor of shared domain logic

  static update(
    id: string,
    updates: Partial<Omit<MaintenanceOrder, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>,
    options?: AdminOverrideOptions
  ): MaintenanceOrder {
    const db = RepositoryFactory.getInstance().getDb();
    const existing = this.getById(id);
    if (!existing) throw new Error(`Lệnh bảo trì ${id} không tìm thấy`);

    const isAdminOverride = options?.adminOverride && options?.reason && options.reason.length >= 10;

    // Block modification of terminal states (unless admin override)
    if (existing.status === 'completed' && !updates.status) {
      if (!isAdminOverride) {
        throw new Error('Lệnh bảo trì đã hoàn thành, không thể chỉnh sửa.');
      }
    }
    if (existing.status === 'cancelled') {
      if (!isAdminOverride) {
        throw new Error('Lệnh bảo trì đã hủy, không thể chỉnh sửa.');
      }
    }

    // Validate status transition (skip for admin override)
    if (updates.status && !isAdminOverride) {
      validateMaintenanceTransition(existing.status as any, updates.status as any);
    }

    // Validation: Date & Metrics
    if (updates.scheduled_date) dateStringSchema.parse(updates.scheduled_date);
    if (updates.next_service_date) dateStringSchema.parse(updates.next_service_date);
    if (updates.labor_cost !== undefined) nonNegativeNumberSchema.parse(updates.labor_cost);
    if (updates.parts_cost !== undefined) nonNegativeNumberSchema.parse(updates.parts_cost);
    if (updates.total_cost !== undefined) nonNegativeNumberSchema.parse(updates.total_cost);

    // Hoàn thành bảo trì phải có chi phí > 0 (applies regardless of admin override)
    if (updates.status === 'completed') {
      const labor = updates.labor_cost !== undefined ? updates.labor_cost : existing.labor_cost;
      const parts = updates.parts_cost !== undefined ? updates.parts_cost : existing.parts_cost;
      const total = updates.total_cost !== undefined ? updates.total_cost : existing.total_cost;
      const finalCost = total || ((labor || 0) + (parts || 0));
      if (!finalCost || finalCost <= 0) {
        throw new Error('Hoàn thành bảo trì phải có chi phí > 0. Vui lòng nhập chi phí (nhân công + phụ tùng).');
      }
    }

    // Write audit log for admin override
    if (isAdminOverride) {
      this.writeAuditLog(db, {
        userId: options.userId || 'unknown',
        recordId: id,
        action: 'ADMIN_UPDATE',
        oldData: existing,
        newData: { ...updates, reason: options.reason },
      });
    }

    const fields: string[] = [];
    const values: any[] = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    });

    if (fields.length > 0) {
      fields.push('updated_at = ?');
      values.push(new Date().toISOString());
      values.push(id);

      db.prepare(`UPDATE maintenance_orders SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    }

    return this.getById(id)!;
  }

  /**
   * Xóa lệnh bảo trì - block nếu đang thực hiện
   * Admin có thể override với lý do bắt buộc
   */
  static softDelete(id: string, options?: AdminOverrideOptions): void {
    const existing = this.getById(id);
    if (!existing) throw new Error(`Lệnh bảo trì ${id} không tìm thấy`);

    const isAdminOverride = options?.adminOverride && options?.reason && options.reason.length >= 10;

    if (existing.status === 'in_progress') {
      if (!isAdminOverride) {
        throw new Error('Lệnh bảo trì đang thực hiện, không thể xóa. Vui lòng hoàn thành hoặc hủy.');
      }
    }
    if (existing.status === 'completed') {
      if (!isAdminOverride) {
        throw new Error('Lệnh bảo trì đã hoàn thành, không thể xóa. Dữ liệu cần lưu trữ.');
      }
    }

    const db = RepositoryFactory.getInstance().getDb();

    // Write audit log for admin override
    if (isAdminOverride) {
      this.writeAuditLog(db, {
        userId: options.userId || 'unknown',
        recordId: id,
        action: 'ADMIN_DELETE',
        oldData: existing,
        newData: { is_deleted: 1, reason: options.reason },
      });
    }

    db.prepare(`UPDATE maintenance_orders SET is_deleted = 1, updated_at = ? WHERE id = ?`).run(new Date().toISOString(), id);
  }

  /**
   * Ghi audit log cho admin override
   */
  private static writeAuditLog(db: any, params: {
    userId: string;
    recordId: string;
    action: string;
    oldData: any;
    newData: any;
  }): void {
    const auditId = `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    db.prepare(`
      INSERT INTO audit_logs (id, user_id, table_name, record_id, action, old_data, new_data, created_at)
      VALUES (?, ?, 'maintenance_orders', ?, ?, ?, ?, datetime('now'))
    `).run(
      auditId,
      params.userId,
      params.recordId,
      params.action,
      JSON.stringify(params.oldData),
      JSON.stringify(params.newData)
    );
  }

  static getNextCode(): string {
    const db = RepositoryFactory.getInstance().getDb();
    const allCodes = db
      .prepare(`SELECT order_code FROM maintenance_orders WHERE is_deleted = 0 OR is_deleted IS NULL`)
      .all() as { order_code: string }[];

    const existingCodes = allCodes.map(row => row.order_code);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { maintenanceCode } = require('@/utils/codegen');
    return maintenanceCode.getNext(null, existingCodes);
  }
}
