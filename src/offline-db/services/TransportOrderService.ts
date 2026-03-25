/**
 * Transport Order Service
 * Business logic for transport orders (đơn hàng vận chuyển)
 * Forward-only state machine: draft → confirmed → in_progress → completed
 */

import { RepositoryFactory } from '../repositories/RepositoryFactory';

export interface TransportOrder {
    id: string;
    order_code: string;
    customer_id: string;
    order_date: string;
    expected_delivery_date?: string;
    pickup_address?: string;
    delivery_address?: string;
    cargo_description?: string;
    cargo_weight_tons?: number;
    cargo_cbm?: number;
    total_value: number;
    status: 'draft' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
    priority: 'low' | 'normal' | 'high' | 'urgent';
    notes?: string;
    confirmed_at?: string;
    confirmed_by?: string;
    completed_at?: string;
    cancelled_at?: string;
    is_deleted?: number;
    created_at?: string;
    updated_at?: string;
    // Joined fields
    customer?: { id: string; customer_name: string };
}

export class TransportOrderService {
    private static getDb() {
        return RepositoryFactory.getInstance().getDb();
    }

    private static getSelectQuery() {
        return `SELECT o.*, 
            c.id as "customer.id",
            c.customer_name as "customer.customer_name"
     FROM transport_orders o
     LEFT JOIN customers c ON o.customer_id = c.id`;
    }

    private static mapRow(row: any): TransportOrder {
        if (!row) return row;
        const order: any = { ...row };
        if (row['customer.id']) {
            order.customer = {
                id: row['customer.id'],
                customer_name: row['customer.customer_name']
            };
        }
        return order as TransportOrder;
    }

    // Forward-only state machine
    private static validateTransition(currentStatus: string, newStatus: string): void {
        const validTransitions: Record<string, string[]> = {
            'draft': ['confirmed', 'cancelled'],
            'confirmed': ['in_progress', 'cancelled'],
            'in_progress': ['completed', 'cancelled'],
            'completed': [],
            'cancelled': [],
        };

        if (currentStatus === newStatus) return;

        const statusLabels: Record<string, string> = {
            'draft': 'Nháp', 'confirmed': 'Đã xác nhận',
            'in_progress': 'Đang vận chuyển', 'completed': 'Hoàn thành', 'cancelled': 'Đã hủy'
        };

        if (!validTransitions[currentStatus]?.includes(newStatus)) {
            throw new Error(
                `Không thể chuyển trạng thái đơn hàng từ "${statusLabels[currentStatus] || currentStatus}" sang "${statusLabels[newStatus] || newStatus}". Chỉ cho phép chuyển tiến.`
            );
        }
    }

    static getAll(limit = 100, offset = 0): TransportOrder[] {
        const rows = TransportOrderService.getDb().prepare(
            `${this.getSelectQuery()} WHERE o.is_deleted = 0 ORDER BY o.order_date DESC LIMIT ? OFFSET ?`
        ).all(limit, offset);
        return rows.map(r => this.mapRow(r));
    }

    static getById(id: string): TransportOrder | null {
        const row = TransportOrderService.getDb().prepare(
            `${this.getSelectQuery()} WHERE o.id = ? AND o.is_deleted = 0`
        ).get(id);
        return row ? this.mapRow(row) : null;
    }

    static getByCustomer(customerId: string, limit = 50): TransportOrder[] {
        const rows = TransportOrderService.getDb().prepare(
            `${this.getSelectQuery()} WHERE o.customer_id = ? AND o.is_deleted = 0 ORDER BY o.order_date DESC LIMIT ?`
        ).all(customerId, limit);
        return rows.map(r => this.mapRow(r));
    }

    static getByStatus(status: string, limit = 100): TransportOrder[] {
        const rows = TransportOrderService.getDb().prepare(
            `${this.getSelectQuery()} WHERE o.status = ? AND o.is_deleted = 0 ORDER BY o.order_date DESC LIMIT ?`
        ).all(status, limit);
        return rows.map(r => this.mapRow(r));
    }

    static getByDateRange(startDate: string, endDate: string): TransportOrder[] {
        const rows = TransportOrderService.getDb().prepare(
            `${this.getSelectQuery()} WHERE date(o.order_date) >= date(?) AND date(o.order_date) <= date(?) AND o.is_deleted = 0 ORDER BY o.order_date DESC`
        ).all(startDate, endDate);
        return rows.map(r => this.mapRow(r));
    }

    static search(term: string): TransportOrder[] {
        const pattern = `%${term}%`;
        const rows = TransportOrderService.getDb().prepare(
            `${this.getSelectQuery()} WHERE o.is_deleted = 0 AND (o.order_code LIKE ? OR o.cargo_description LIKE ? OR o.pickup_address LIKE ? OR o.delivery_address LIKE ?) ORDER BY o.order_date DESC LIMIT 50`
        ).all(pattern, pattern, pattern, pattern);
        return rows.map(r => this.mapRow(r));
    }

    static count(): number {
        const result = TransportOrderService.getDb().prepare(
            'SELECT COUNT(*) as count FROM transport_orders WHERE is_deleted = 0'
        ).get() as { count: number };
        return result.count;
    }

    /**
     * Generate next order code: DH + YYMM + 4 digits
     */
    static getNextCode(): string {
        const allCodes = TransportOrderService.getDb()
            .prepare(`SELECT order_code FROM transport_orders WHERE is_deleted = 0`)
            .all() as { order_code: string }[];

        const existingCodes = allCodes.map(row => row.order_code);
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { transportOrderCode } = require('@/utils/codegen');
        return transportOrderCode.getNext(null, existingCodes);
    }

    static create(order: Partial<TransportOrder>): TransportOrder {
        const db = TransportOrderService.getDb();

        // Auto-generate code
        if (!order.order_code) {
            order.order_code = this.getNextCode();
        }

        // Validation
        if (!order.customer_id) throw new Error('Khách hàng là bắt buộc.');
        if (!order.order_date) throw new Error('Ngày đơn hàng là bắt buộc.');
        if (order.cargo_weight_tons !== undefined && order.cargo_weight_tons < 0) {
            throw new Error('Trọng lượng hàng không được âm.');
        }
        if (order.total_value !== undefined && order.total_value < 0) {
            throw new Error('Giá trị đơn hàng không được âm.');
        }
        if (order.expected_delivery_date && order.expected_delivery_date < order.order_date) {
            throw new Error('Ngày giao hàng dự kiến phải sau ngày đặt hàng.');
        }

        const id = `order_${Date.now()}`;
        const now = new Date().toISOString();

        db.prepare(`
      INSERT INTO transport_orders (
        id, order_code, customer_id, order_date, expected_delivery_date,
        pickup_address, delivery_address, cargo_description,
        cargo_weight_tons, cargo_cbm, total_value, status, priority,
        notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
            id,
            order.order_code,
            order.customer_id,
            order.order_date,
            order.expected_delivery_date || null,
            order.pickup_address || null,
            order.delivery_address || null,
            order.cargo_description || null,
            order.cargo_weight_tons || null,
            order.cargo_cbm || null,
            order.total_value || 0,
            order.status || 'draft',
            order.priority || 'normal',
            order.notes || null,
            now,
            now
        );

        return this.getById(id)!;
    }

    static update(id: string, updates: Partial<TransportOrder>): TransportOrder {
        const db = TransportOrderService.getDb();
        const existing = this.getById(id);
        if (!existing) throw new Error('Đơn hàng không tìm thấy.');

        // Block terminal states
        if (existing.status === 'completed' && !updates.status) {
            throw new Error('Đơn hàng đã hoàn thành, không thể chỉnh sửa.');
        }
        if (existing.status === 'cancelled') {
            throw new Error('Đơn hàng đã hủy, không thể chỉnh sửa.');
        }

        // Validate transition
        if (updates.status) {
            this.validateTransition(existing.status, updates.status);

            // Set timestamps on status change
            if (updates.status === 'confirmed') {
                (updates as any).confirmed_at = new Date().toISOString();
            } else if (updates.status === 'completed') {
                (updates as any).completed_at = new Date().toISOString();
            } else if (updates.status === 'cancelled') {
                (updates as any).cancelled_at = new Date().toISOString();
            }
        }

        // Validate
        if (updates.cargo_weight_tons !== undefined && updates.cargo_weight_tons < 0) {
            throw new Error('Trọng lượng hàng không được âm.');
        }
        if (updates.total_value !== undefined && updates.total_value < 0) {
            throw new Error('Giá trị đơn hàng không được âm.');
        }

        // Validate ngày giao >= ngày đặt (check cả khi update)
        if (updates.expected_delivery_date || updates.order_date) {
            const orderDate = updates.order_date || existing.order_date;
            const deliveryDate = updates.expected_delivery_date || existing.expected_delivery_date;
            if (deliveryDate && deliveryDate < orderDate) {
                throw new Error('Ngày giao hàng dự kiến phải sau ngày đặt hàng.');
            }
        }

        const fields: string[] = [];
        const values: any[] = [];

        for (const [key, value] of Object.entries(updates)) {
            if (key === 'id' || key === 'created_at' || key === 'is_deleted' || key === 'customer') continue;
            if (value !== undefined) {
                fields.push(`${key} = ?`);
                values.push(value);
            }
        }

        if (fields.length > 0) {
            fields.push('updated_at = ?');
            values.push(new Date().toISOString());
            values.push(id);

            db.prepare(`UPDATE transport_orders SET ${fields.join(', ')} WHERE id = ?`).run(...values);
        }

        return this.getById(id)!;
    }

    /**
     * Xóa đơn - block nếu đang vận chuyển
     * Góc nhìn chủ hàng: "Hàng đang trên đường không thể hủy đơn"
     */
    static softDelete(id: string): void {
        const existing = this.getById(id);
        if (existing?.status === 'completed') {
            throw new Error('Đơn hàng đã hoàn thành, không thể xóa.');
        }
        if (existing?.status === 'in_progress') {
            throw new Error('Đơn hàng đang vận chuyển, không thể xóa. Vui lòng hoàn thành hoặc hủy.');
        }
        TransportOrderService.getDb().prepare(
            'UPDATE transport_orders SET is_deleted = 1, updated_at = ? WHERE id = ?'
        ).run(new Date().toISOString(), id);
    }

    /**
     * Xác nhận đơn - Góc nhìn Giám đốc:
     * "Tôi xác nhận đơn này đủ giá trị, có địa chỉ giao nhận"
     */
    static confirm(id: string): TransportOrder {
        const order = this.getById(id);
        if (!order) throw new Error('Đơn hàng không tìm thấy.');

        // Phải có giá trị > 0
        if (!order.total_value || order.total_value <= 0) {
            throw new Error('Chưa có giá trị đơn hàng. Vui lòng nhập giá trị trước khi xác nhận.');
        }
        // Phải có khách hàng
        if (!order.customer_id) {
            throw new Error('Chưa chọn khách hàng. Vui lòng chọn trước khi xác nhận.');
        }

        return this.update(id, { status: 'confirmed' });
    }

    static startProgress(id: string): TransportOrder {
        return this.update(id, { status: 'in_progress' });
    }

    /**
     * Hoàn thành đơn - đơn hàng phải thực sự giao xong
     */
    static complete(id: string): TransportOrder {
        const order = this.getById(id);
        if (!order) throw new Error('Đơn hàng không tìm thấy.');

        // Phải có giá trị
        if (!order.total_value || order.total_value <= 0) {
            throw new Error('Đơn hàng chưa có giá trị, không thể hoàn thành.');
        }

        return this.update(id, { status: 'completed' });
    }

    static cancel(id: string): TransportOrder {
        return this.update(id, { status: 'cancelled' });
    }

    static getStats() {
        return TransportOrderService.getDb().prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_count,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_count,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_count,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count,
        SUM(total_value) as total_value
      FROM transport_orders WHERE is_deleted = 0
    `).get();
    }
}
