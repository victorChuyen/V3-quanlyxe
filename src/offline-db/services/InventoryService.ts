import { RepositoryFactory } from '../repositories/RepositoryFactory';
import { InventoryItem, Tire, PurchaseOrder, InventoryTransaction } from '@/shared/types/domain';

export class InventoryService {
  /**
   * INVENTORY ITEMS
   */
  static listItems(params?: { category?: string; search?: string }) {
    const rf = RepositoryFactory.getInstance();
    const items = rf.inventoryItems.findAll(1000);
    
    let filtered = items;
    if (params?.category) {
      filtered = filtered.filter(i => i.category === params.category);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      filtered = filtered.filter(i => 
        i.item_code.toLowerCase().includes(q) || 
        i.name.toLowerCase().includes(q)
      );
    }
    return filtered;
  }

  static getItemById(id: string) {
    const rf = RepositoryFactory.getInstance();
    return rf.inventoryItems.findById(id);
  }

  static createItem(data: any) {
    const rf = RepositoryFactory.getInstance();
    return rf.inventoryItems.create(data);
  }

  static updateItem(id: string, data: any) {
    const rf = RepositoryFactory.getInstance();
    return rf.inventoryItems.update(id, data);
  }

  static deleteItem(id: string) {
    const rf = RepositoryFactory.getInstance();
    rf.inventoryItems.softDelete(id);
    return { success: true };
  }

  /**
   * INVENTORY TRANSACTIONS (IMPORT / EXPORT)
   */
  static createTransaction(data: any) {
    const rf = RepositoryFactory.getInstance();
    const db = rf.getDb();
    
    // Use an SQLite transaction to ensure atomicity
    const runTransaction = db.transaction(() => {
      // 1. Log the transaction
      const transaction = rf.inventoryTransactions.create(data);
      
      // 2. Update stock of the item
      const item = rf.inventoryItems.findById(data.item_id);
      if (!item) throw new Error('Item not found');
      
      let newStock = item.current_stock;
      if (['IN_NEW', 'IN_RETURN'].includes(data.type)) {
        newStock += data.quantity;
      } else if (['OUT_INSTALL', 'OUT_REPAIR', 'OUT_SCRAP'].includes(data.type)) {
        newStock -= data.quantity;
        if (newStock < 0) throw new Error('Insufficient stock');
      } else if (data.type === 'ADJUSTMENT') {
        newStock = data.quantity; // Treat adjustment as absolute, or +/- based on logic. Let's assume +/- if quantity can be negative, but let's stick to standard +/- 
      }
      
      rf.inventoryItems.update(item.id, { current_stock: newStock });
      
      return transaction;
    });

    return runTransaction();
  }

  static listTransactions(itemId?: string) {
    const rf = RepositoryFactory.getInstance();
    const db = rf.getDb();
    if (itemId) {
      return db.prepare('SELECT * FROM inventory_transactions WHERE item_id = ? AND is_deleted = 0 ORDER BY transaction_date DESC').all(itemId) as InventoryTransaction[];
    }
    return rf.inventoryTransactions.findAll(1000);
  }

  /**
   * TIRES
   */
  static listTires(params?: { status?: string; vehicle_id?: string }) {
    const rf = RepositoryFactory.getInstance();
    const db = rf.getDb();
    
    let query = 'SELECT t.*, i.name as item_name FROM tires t JOIN inventory_items i ON t.item_id = i.id WHERE t.is_deleted = 0';
    const queryParams: any[] = [];
    
    if (params?.status) {
      query += ' AND t.current_status = ?';
      queryParams.push(params.status);
    }
    if (params?.vehicle_id) {
      query += ' AND t.current_vehicle_id = ?';
      queryParams.push(params.vehicle_id);
    }
    
    query += ' ORDER BY t.created_at DESC';
    return db.prepare(query).all(...queryParams);
  }

  static getTireById(id: string) {
    const rf = RepositoryFactory.getInstance();
    return rf.tires.findById(id);
  }

  static createTire(data: any) {
    const rf = RepositoryFactory.getInstance();
    // Verify serial exactly matches unique constraints
    const existing = rf.tires.findBySerial(data.serial_number);
    if (existing) throw new Error('Serial number already exists');
    return rf.tires.create(data);
  }

  static updateTire(id: string, data: any) {
    const rf = RepositoryFactory.getInstance();
    return rf.tires.update(id, data);
  }

  /**
   * PURCHASE ORDERS
   */
  static listPOs() {
    const rf = RepositoryFactory.getInstance();
    const db = rf.getDb();
    return db.prepare('SELECT * FROM purchase_orders WHERE is_deleted = 0 ORDER BY created_at DESC').all();
  }

  static createPO(data: any) {
    const rf = RepositoryFactory.getInstance();
    return rf.purchaseOrders.create(data);
  }

  static updatePO(id: string, data: any) {
    const rf = RepositoryFactory.getInstance();
    const db = rf.getDb();
    
    // Whitelist of allowed columns to prevent SQL injection via key names
    const ALLOWED_FIELDS = [
      'po_code', 'supplier_name', 'order_date', 'expected_date',
      'status', 'total_amount', 'notes', 'items_json', 'approved_by'
    ];
    
    const fields: string[] = [];
    const values: any[] = [];
    
    for (const [key, value] of Object.entries(data)) {
      if (ALLOWED_FIELDS.includes(key)) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }
    
    if (fields.length === 0) return null;
    
    values.push(id);
    db.prepare(`UPDATE purchase_orders SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?`).run(...values);
    return db.prepare('SELECT * FROM purchase_orders WHERE id = ?').get(id);
  }
}
