import { getDatabaseManager } from './database/index';

export interface Tire {
  id: string;
  serial_number: string;
  brand: string | null;
  model: string | null;
  size: string | null;
  type: 'new' | 'retreaded' | 'used';
  status: 'in_stock' | 'installed' | 'retreading' | 'disposed';
  price_bought: number;
  purchase_date: string | null;
  current_tread_depth: number;
  total_distance_km: number;
  supplier_id: string | null;
  notes: string | null;
  is_deleted: number;
}

export interface TireInstallation {
  id: string;
  tire_id: string;
  vehicle_id: string;
  axle_position: string;
  installed_at: string;
  installed_odometer: number;
  removed_at: string | null;
  removed_odometer: number | null;
  distance_driven: number;
  remove_reason: string | null;
}

export class TiresService {
  private dbManager: ReturnType<typeof getDatabaseManager>;

  constructor() {
    this.dbManager = getDatabaseManager();
  }

  // --- 1. Quản lý danh sách Lốp (Inventory) ---

  public getAllTires(): Tire[] {
    const db = this.dbManager.getDatabase();
    return db.prepare('SELECT * FROM tires WHERE is_deleted = 0 ORDER BY created_at DESC').all() as Tire[];
  }

  public getTiresByStatus(status: string): Tire[] {
    const db = this.dbManager.getDatabase();
    return db.prepare('SELECT * FROM tires WHERE is_deleted = 0 AND status = ? ORDER BY created_at DESC').all(status) as Tire[];
  }

  public getTireById(id: string): Tire | undefined {
    const db = this.dbManager.getDatabase();
    return db.prepare('SELECT * FROM tires WHERE id = ? AND is_deleted = 0').get(id) as Tire;
  }

  public createTire(data: Partial<Tire>): string {
    const db = this.dbManager.getDatabase();
    const id = `tire_${Date.now()}`;
    const stmt = db.prepare(`
      INSERT INTO tires (
        id, serial_number, brand, model, size, type, status, 
        price_bought, purchase_date, current_tread_depth, 
        total_distance_km, supplier_id, notes
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, 
        ?, ?, ?, 
        ?, ?, ?
      )
    `);
    
    stmt.run(
      id,
      data.serial_number,
      data.brand || null,
      data.model || null,
      data.size || null,
      data.type || 'new',
      data.status || 'in_stock',
      data.price_bought || 0,
      data.purchase_date || null,
      data.current_tread_depth || 0,
      data.total_distance_km || 0,
      data.supplier_id || null,
      data.notes || null
    );

    return id;
  }

  public updateTire(id: string, data: Partial<Tire>): void {
    const db = this.dbManager.getDatabase();
    
    // Build dynamic update query
    const fields: string[] = [];
    const values: any[] = [];
    
    const updatableFields = [
      'serial_number', 'brand', 'model', 'size', 'type', 'status',
      'price_bought', 'purchase_date', 'current_tread_depth',
      'total_distance_km', 'supplier_id', 'notes'
    ];

    for (const field of updatableFields) {
      if (data[field as keyof Tire] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(data[field as keyof Tire]);
      }
    }

    if (fields.length === 0) return;

    fields.push("updated_at = CURRENT_TIMESTAMP");
    values.push(id);

    db.prepare(`UPDATE tires SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  }

  public deleteTire(id: string): void {
    const db = this.dbManager.getDatabase();
    db.prepare('UPDATE tires SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
  }

  // --- 2. Xử lý Tháo / Lắp Lốp trên Xe (Installations) ---

  // Lấy danh sách lốp đang được gắn trên 1 xe cụ thể
  public getInstalledTiresOnVehicle(vehicleId: string): (TireInstallation & { serial_number: string, brand: string })[] {
    const db = this.dbManager.getDatabase();
    return db.prepare(`
      SELECT ti.*, t.serial_number, t.brand 
      FROM tire_installations ti
      JOIN tires t ON t.id = ti.tire_id
      WHERE ti.vehicle_id = ? AND ti.removed_at IS NULL
      ORDER BY ti.axle_position ASC
    `).all(vehicleId) as any[];
  }

  // Lấy lịch sử tháo lắp của 1 chiếc lốp cụ thể
  public getTireHistory(tireId: string): any[] {
    const db = this.dbManager.getDatabase();
    return db.prepare(`
      SELECT ti.*, v.license_plate
      FROM tire_installations ti
      JOIN vehicles v ON v.id = ti.vehicle_id
      WHERE ti.tire_id = ?
      ORDER BY ti.installed_at DESC
    `).all(tireId) as any[];
  }

  // Hành động: LẮP LỐP VÀO XE
  public installTire(tireId: string, vehicleId: string, axlePosition: string, installedAt: string, currentVehicleOdo: number): string {
    const db = this.dbManager.getDatabase();
    
    return db.transaction(() => {
        // 1. Kiểm tra xem lốp còn trong kho không
        const tire = db.prepare('SELECT status FROM tires WHERE id = ? AND is_deleted = 0').get(tireId) as Tire;
        if (!tire) throw new Error("Không tìm thấy lốp trong hệ thống.");
        if (tire.status !== 'in_stock') throw new Error("Lốp này không có trong kho (Đang gắn ở xe khác hoặc đã xuất).");

        // 2. Kiểm tra xem vị trí trục này trên xe đã có lốp nào gắn chưa (Chống gắn đè)
        const existing = db.prepare(`
            SELECT id FROM tire_installations 
            WHERE vehicle_id = ? AND axle_position = ? AND removed_at IS NULL
        `).get(vehicleId, axlePosition);
        if (existing) throw new Error(`Vị trí ${axlePosition} trên xe này đang có lốp khác. Vui lòng tháo lốp cũ ra trước.`);

        // 3. Insert lịch sử lắp
        const installId = `ti_${Date.now()}`;
        db.prepare(`
            INSERT INTO tire_installations (id, tire_id, vehicle_id, axle_position, installed_at, installed_odometer)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(installId, tireId, vehicleId, axlePosition, installedAt, currentVehicleOdo);

        // 4. Update trạng thái lốp thành "installed"
        db.prepare(`UPDATE tires SET status = 'installed', updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(tireId);

        return installId;
    })();
  }

  // Hành động: THÁO LỐP KHỎI XE
  public removeTire(installationId: string, removedAt: string, currentVehicleOdo: number, removeReason: string): void {
     const db = this.dbManager.getDatabase();

     db.transaction(() => {
         const installRecord = db.prepare('SELECT * FROM tire_installations WHERE id = ?').get(installationId) as TireInstallation;
         if (!installRecord) throw new Error('Không tìm thấy bản ghi lắp đặt này');
         if (installRecord.removed_at !== null) throw new Error('Lốp này đã được tháo ra từ trước rồi');

         if (currentVehicleOdo < installRecord.installed_odometer) {
             throw new Error(`Odo lúc tháo (${currentVehicleOdo}) không thể nhỏ hơn Odo lúc lắp (${installRecord.installed_odometer})`);
         }

         // Update lịch sử lắp ráp (nhờ có Trigger calculate_tire_distance trong DB, số Km sẽ tự động tính và cộng dồn vào bảng Tires)
         db.prepare(`
             UPDATE tire_installations 
             SET removed_at = ?, removed_odometer = ?, remove_reason = ?
             WHERE id = ?
         `).run(removedAt, currentVehicleOdo, removeReason, installationId);

         // Cập nhật trạng thái lốp về "in_stock" sau khi tháo
         db.prepare(`UPDATE tires SET status = 'in_stock', updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(installRecord.tire_id);
     })();
  }
}

// Singleton instance export
export const tiresService = new TiresService();
