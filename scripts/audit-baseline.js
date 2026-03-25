/**
 * PHASE 0: AUDIT BASELINE
 * Dumps schema info, record counts, indexes, triggers
 */
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(DB_PATH, { readonly: true });

console.log('=== RECORD COUNTS ===');
const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`).all();
tables.forEach(t => {
    try {
        const c = db.prepare(`SELECT COUNT(*) as c FROM [${t.name}]`).get();
        console.log(`${t.name}: ${c.c}`);
    } catch (e) { console.log(`${t.name}: ERROR ${e.message}`); }
});

console.log('\n=== INDEXES ===');
const indexes = db.prepare(`SELECT name, tbl_name, sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL ORDER BY tbl_name, name`).all();
indexes.forEach(i => console.log(`[${i.tbl_name}] ${i.name}`));

console.log('\n=== TRIGGERS ===');
const triggers = db.prepare(`SELECT name, tbl_name FROM sqlite_master WHERE type='trigger' ORDER BY name`).all();
triggers.forEach(t => console.log(`[${t.tbl_name}] ${t.name}`));

console.log('\n=== VIEWS ===');
const views = db.prepare(`SELECT name FROM sqlite_master WHERE type='view' ORDER BY name`).all();
views.forEach(v => console.log(v.name));

console.log('\n=== EXISTING CODE FORMATS (sample) ===');
try { const v = db.prepare(`SELECT vehicle_code FROM vehicles WHERE is_deleted=0 LIMIT 3`).all(); console.log('vehicle_code:', v.map(r => r.vehicle_code).join(', ')); } catch (e) { }
try { const d = db.prepare(`SELECT driver_code FROM drivers WHERE is_deleted=0 LIMIT 3`).all(); console.log('driver_code:', d.map(r => r.driver_code).join(', ')); } catch (e) { }
try { const c = db.prepare(`SELECT customer_code FROM customers WHERE is_deleted=0 LIMIT 3`).all(); console.log('customer_code:', c.map(r => r.customer_code).join(', ')); } catch (e) { }
try { const r = db.prepare(`SELECT route_code FROM routes WHERE is_deleted=0 LIMIT 3`).all(); console.log('route_code:', r.map(x => x.route_code).join(', ')); } catch (e) { }
try { const t = db.prepare(`SELECT trip_code FROM trips WHERE is_deleted=0 LIMIT 3`).all(); console.log('trip_code:', t.map(r => r.trip_code).join(', ')); } catch (e) { }
try { const e = db.prepare(`SELECT expense_code FROM expenses WHERE is_deleted=0 LIMIT 3`).all(); console.log('expense_code:', e.map(r => r.expense_code).join(', ')); } catch (e) { }
try { const m = db.prepare(`SELECT order_code FROM maintenance_orders WHERE is_deleted=0 LIMIT 3`).all(); console.log('order_code:', m.map(r => r.order_code).join(', ')); } catch (e) { }

db.close();
