import type Database from 'better-sqlite3';
import { BaseRepository } from './BaseRepository';
import type { InventoryItem, Tire, PurchaseOrder, InventoryTransaction } from '@/shared/types/domain';

export class InventoryItemRepository extends BaseRepository<InventoryItem> {
  constructor(db: Database.Database) {
    super(db, 'inventory_items');
  }

  findByCode(code: string): InventoryItem | null {
    return this.db
      .prepare('SELECT * FROM inventory_items WHERE item_code = ? AND is_deleted = 0')
      .get(code) as InventoryItem | null;
  }

  // Override create
  create(data: Omit<InventoryItem, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): InventoryItem {
    const stmt = this.db.prepare(`
      INSERT INTO inventory_items (
        item_code, name, category, unit, min_stock_level, 
        current_stock, average_cost, total_value, location, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.item_code, data.name, data.category, data.unit, data.min_stock_level,
      data.current_stock || 0, data.average_cost || 0, data.total_value || 0,
      data.location || null, data.notes || null
    );

    return this.db.prepare('SELECT * FROM inventory_items WHERE rowid = ?').get(result.lastInsertRowid) as InventoryItem;
  }

  update(id: string, updates: Partial<InventoryItem>): InventoryItem {
    const fields = Object.keys(updates)
      .map(key => `${key} = ?`)
      .join(', ');

    if (fields.length === 0) return this.findById(id)!;

    const values = [...Object.values(updates), id];
    this.db.prepare(`UPDATE inventory_items SET ${fields}, updated_at = datetime('now') WHERE id = ?`).run(...values);

    return this.findById(id)!;
  }
}

export class TireRepository extends BaseRepository<Tire> {
  constructor(db: Database.Database) {
    super(db, 'tires');
  }

  findBySerial(serial: string): Tire | null {
    return this.db
      .prepare('SELECT * FROM tires WHERE serial_number = ? AND is_deleted = 0')
      .get(serial) as Tire | null;
  }

  create(data: Omit<Tire, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Tire {
    const stmt = this.db.prepare(`
      INSERT INTO tires (
        item_id, serial_number, brand, size, current_status,
        current_vehicle_id, installed_position, total_km_run, purchase_date, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.item_id, data.serial_number, data.brand || null, data.size || null,
      data.current_status || 'IN_STOCK', data.current_vehicle_id || null, 
      data.installed_position || null, data.total_km_run || 0, 
      data.purchase_date || null, data.notes || null
    );

    return this.db.prepare('SELECT * FROM tires WHERE rowid = ?').get(result.lastInsertRowid) as Tire;
  }

  update(id: string, updates: Partial<Tire>): Tire {
    const fields = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    if (fields.length === 0) return this.findById(id)!;

    const values = [...Object.values(updates), id];
    this.db.prepare(`UPDATE tires SET ${fields}, updated_at = datetime('now') WHERE id = ?`).run(...values);
    return this.findById(id)!;
  }
}

export class PurchaseOrderRepository extends BaseRepository<PurchaseOrder> {
  constructor(db: Database.Database) {
    super(db, 'purchase_orders');
  }

  create(data: Omit<PurchaseOrder, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): PurchaseOrder {
    const stmt = this.db.prepare(`
      INSERT INTO purchase_orders (
        po_code, vendor_name, order_date, expected_date, total_amount, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.po_code, data.vendor_name || null, data.order_date, data.expected_date || null,
      data.total_amount || 0, data.status || 'pending', data.notes || null
    );
    return this.db.prepare('SELECT * FROM purchase_orders WHERE rowid = ?').get(result.lastInsertRowid) as PurchaseOrder;
  }
}

export class InventoryTransactionRepository extends BaseRepository<InventoryTransaction> {
  constructor(db: Database.Database) {
    super(db, 'inventory_transactions');
  }

  create(data: Omit<InventoryTransaction, 'id' | 'is_deleted' | 'created_at'>): InventoryTransaction {
    const stmt = this.db.prepare(`
      INSERT INTO inventory_transactions (
        transaction_code, transaction_date, type, item_id, quantity,
        unit_price, total_price, reference_id, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.transaction_code, data.transaction_date, data.type, data.item_id,
      data.quantity, data.unit_price || 0, data.total_price || 0,
      data.reference_id || null, data.notes || null
    );
    return this.db.prepare('SELECT * FROM inventory_transactions WHERE rowid = ?').get(result.lastInsertRowid) as InventoryTransaction;
  }
}
