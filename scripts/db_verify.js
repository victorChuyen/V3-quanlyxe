/**
 * DB VERIFY SCRIPT — Phase 6
 * Comprehensive data integrity checks
 * Exit code != 0 if any check fails
 * 
 * Checks: orphan FKs, financial sums, status validity,
 * allocation limits, code format, conflict detection
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(DB_PATH, { readonly: true });

let passCount = 0;
let failCount = 0;

function pass(test) { passCount++; console.log(`  ✅ ${test}`); }
function fail(test, detail) { failCount++; console.log(`  ❌ ${test}: ${detail}`); }

console.log('🔍 DB VERIFY — SAVACO LOGISTICS');
console.log('📅 ' + new Date().toLocaleString('vi-VN'));
console.log('═'.repeat(60));

// ==========================================
// CHECK 1: ORPHAN FK REFERENCES
// ==========================================
console.log('\n📋 1. ORPHAN FK CHECK');

const fkChecks = [
    { table: 'trips', fk: 'vehicle_id', ref: 'vehicles', label: 'trips→vehicles' },
    { table: 'trips', fk: 'driver_id', ref: 'drivers', label: 'trips→drivers' },
    { table: 'trips', fk: 'route_id', ref: 'routes', label: 'trips→routes' },
    { table: 'trips', fk: 'customer_id', ref: 'customers', label: 'trips→customers' },
    { table: 'expenses', fk: 'trip_id', ref: 'trips', label: 'expenses→trips' },
    { table: 'expenses', fk: 'vehicle_id', ref: 'vehicles', label: 'expenses→vehicles' },
    { table: 'expenses', fk: 'driver_id', ref: 'drivers', label: 'expenses→drivers' },
    { table: 'expenses', fk: 'category_id', ref: 'expense_categories', label: 'expenses→categories' },
    { table: 'expense_allocations', fk: 'expense_id', ref: 'expenses', label: 'allocations→expenses' },
    { table: 'expense_allocations', fk: 'trip_id', ref: 'trips', label: 'allocations→trips' },
    { table: 'maintenance_orders', fk: 'vehicle_id', ref: 'vehicles', label: 'maintenance→vehicles' },
];

fkChecks.forEach(c => {
    try {
        const orphans = db.prepare(
            `SELECT COUNT(*) as cnt FROM ${c.table} t WHERE t.${c.fk} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${c.ref} r WHERE r.id = t.${c.fk})`
        ).get().cnt;
        if (orphans === 0) pass(c.label);
        else fail(c.label, `${orphans} orphan records`);
    } catch (e) { fail(c.label, e.message); }
});

// ==========================================
// CHECK 2: FINANCIAL SUMS (Dashboard)
// ==========================================
console.log('\n📋 2. FINANCIAL SUMS');

try {
    const totalRevenue = db.prepare(`SELECT COALESCE(SUM(total_revenue),0) as s FROM trips WHERE status IN ('completed','closed') AND is_deleted=0`).get().s;
    const totalExpense = db.prepare(`SELECT COALESCE(SUM(amount),0) as s FROM expenses WHERE status='confirmed' AND is_deleted=0`).get().s;
    const profit = totalRevenue - totalExpense;
    console.log(`  Revenue: ${totalRevenue.toLocaleString()}đ`);
    console.log(`  Expense: ${totalExpense.toLocaleString()}đ`);
    console.log(`  Profit:  ${profit.toLocaleString()}đ (${totalRevenue > 0 ? (profit / totalRevenue * 100).toFixed(1) : 0}%)`);

    if (totalRevenue >= 0) pass('Revenue >= 0');
    else fail('Revenue', `Negative total: ${totalRevenue}`);

    if (totalExpense >= 0) pass('Expense >= 0');
    else fail('Expense', `Negative total: ${totalExpense}`);
} catch (e) { fail('Financial sums', e.message); }

// ==========================================
// CHECK 3: STATUS VALIDITY
// ==========================================
console.log('\n📋 3. STATUS VALIDITY');

const statusChecks = [
    { table: 'trips', col: 'status', valid: ['draft', 'confirmed', 'dispatched', 'in_progress', 'completed', 'closed', 'cancelled'] },
    { table: 'expenses', col: 'status', valid: ['draft', 'confirmed', 'cancelled'] },
    { table: 'vehicles', col: 'status', valid: ['active', 'maintenance', 'inactive'] },
    { table: 'drivers', col: 'status', valid: ['active', 'on_leave', 'inactive'] },
    { table: 'maintenance_orders', col: 'status', valid: ['scheduled', 'in_progress', 'completed', 'cancelled'] },
];

statusChecks.forEach(c => {
    try {
        const invalidStatuses = db.prepare(
            `SELECT ${c.col}, COUNT(*) as cnt FROM ${c.table} WHERE ${c.col} NOT IN (${c.valid.map(() => '?').join(',')}) GROUP BY ${c.col}`
        ).all(...c.valid);
        if (invalidStatuses.length === 0) pass(`${c.table}.${c.col} valid`);
        else fail(`${c.table}.${c.col}`, `Invalid: ${JSON.stringify(invalidStatuses)}`);
    } catch (e) { fail(`${c.table}.${c.col}`, e.message); }
});

// ==========================================
// CHECK 4: ALLOCATION ≤ 100%
// ==========================================
console.log('\n📋 4. ALLOCATION CHECK');

try {
    const overAllocated = db.prepare(`
    SELECT ea.expense_id, SUM(ea.allocated_amount) as total_alloc, e.amount
    FROM expense_allocations ea
    JOIN expenses e ON e.id = ea.expense_id
    GROUP BY ea.expense_id
    HAVING total_alloc > e.amount * 1.001
  `).all();
    if (overAllocated.length === 0) pass('No over-allocated expenses');
    else fail('Allocation', `${overAllocated.length} expenses over-allocated`);
} catch (e) { fail('Allocation', e.message); }

// ==========================================
// CHECK 5: CODE FORMAT (VN PREFIX)
// ==========================================
console.log('\n📋 5. CODE FORMAT (VN)');

const codeChecks = [
    { table: 'vehicles', col: 'vehicle_code', prefix: 'XE', label: 'Xe' },
    { table: 'drivers', col: 'driver_code', prefix: 'TX', label: 'Tài xế' },
    { table: 'customers', col: 'customer_code', prefix: 'KH', label: 'Khách hàng' },
    { table: 'routes', col: 'route_code', prefix: 'TD', label: 'Tuyến' },
    { table: 'trips', col: 'trip_code', prefix: 'CD', label: 'Chuyến' },
    { table: 'expenses', col: 'expense_code', prefix: 'CP', label: 'Chi phí' },
    { table: 'maintenance_orders', col: 'order_code', prefix: 'BT', label: 'Bảo dưỡng' },
];

codeChecks.forEach(c => {
    try {
        const total = db.prepare(`SELECT COUNT(*) as cnt FROM ${c.table}`).get().cnt;
        if (total === 0) { pass(`${c.label}: No records`); return; }
        const wrongPrefix = db.prepare(`SELECT COUNT(*) as cnt FROM ${c.table} WHERE ${c.col} NOT LIKE '${c.prefix}%'`).get().cnt;
        if (wrongPrefix === 0) pass(`${c.label}: All ${total} codes start with '${c.prefix}'`);
        else {
            const samples = db.prepare(`SELECT ${c.col} FROM ${c.table} WHERE ${c.col} NOT LIKE '${c.prefix}%' LIMIT 3`).all().map(r => r[c.col]);
            fail(`${c.label}`, `${wrongPrefix}/${total} wrong prefix: ${samples.join(', ')}`);
        }
    } catch (e) { fail(c.label, e.message); }
});

// ==========================================
// CHECK 6: ODOMETER LOGIC
// ==========================================
console.log('\n📋 6. ODOMETER LOGIC');

try {
    const badOdo = db.prepare(`SELECT COUNT(*) as cnt FROM trips WHERE end_odometer IS NOT NULL AND start_odometer IS NOT NULL AND end_odometer < start_odometer AND is_deleted=0`).get().cnt;
    if (badOdo === 0) pass('No trips with end_odo < start_odo');
    else fail('Odometer', `${badOdo} trips with invalid odometer`);
} catch (e) { fail('Odometer', e.message); }

// ==========================================
// CHECK 7: DATE LOGIC
// ==========================================
console.log('\n📋 7. DATE LOGIC');

try {
    const badDates = db.prepare(`SELECT COUNT(*) as cnt FROM trips WHERE actual_arrival_time IS NOT NULL AND actual_departure_time IS NOT NULL AND actual_arrival_time < actual_departure_time AND is_deleted=0`).get().cnt;
    if (badDates === 0) pass('No trips with arrival < departure');
    else fail('Dates', `${badDates} trips with invalid dates`);
} catch (e) { fail('Dates', e.message); }

// ==========================================
// CHECK 8: NEGATIVE AMOUNTS
// ==========================================
console.log('\n📋 8. NEGATIVE AMOUNTS');

try {
    const negativeExpenses = db.prepare(`SELECT COUNT(*) as cnt FROM expenses WHERE amount < 0 AND is_deleted=0`).get().cnt;
    if (negativeExpenses === 0) pass('No negative expenses');
    else fail('Negative expenses', `${negativeExpenses} records`);

    const negativeRevenue = db.prepare(`SELECT COUNT(*) as cnt FROM trips WHERE total_revenue < 0 AND is_deleted=0`).get().cnt;
    if (negativeRevenue === 0) pass('No negative revenue');
    else fail('Negative revenue', `${negativeRevenue} records`);
} catch (e) { fail('Negative amounts', e.message); }

// ==========================================
// CHECK 9: UNIQUE CONSTRAINTS
// ==========================================
console.log('\n📋 9. UNIQUE CONSTRAINTS');

const uniqueChecks = [
    { table: 'vehicles', col: 'vehicle_code' },
    { table: 'vehicles', col: 'license_plate' },
    { table: 'drivers', col: 'driver_code' },
    { table: 'trips', col: 'trip_code' },
    { table: 'expenses', col: 'expense_code' },
    { table: 'maintenance_orders', col: 'order_code' },
    { table: 'customers', col: 'customer_code' },
    { table: 'routes', col: 'route_code' },
];

uniqueChecks.forEach(c => {
    try {
        const dupes = db.prepare(`SELECT ${c.col}, COUNT(*) as cnt FROM ${c.table} GROUP BY ${c.col} HAVING cnt > 1`).all();
        if (dupes.length === 0) pass(`${c.table}.${c.col} unique`);
        else fail(`${c.table}.${c.col}`, `${dupes.length} duplicates: ${JSON.stringify(dupes.slice(0, 3))}`);
    } catch (e) { fail(`${c.table}.${c.col}`, e.message); }
});

// ==========================================
// SUMMARY
// ==========================================
db.close();

console.log('\n' + '═'.repeat(60));
console.log('📊 DB VERIFY SUMMARY');
console.log('═'.repeat(60));
console.log(`✅ PASSED: ${passCount}`);
console.log(`❌ FAILED: ${failCount}`);

if (failCount === 0) {
    console.log('\n🎉 DATABASE INTEGRITY VERIFIED!');
    process.exit(0);
} else {
    console.log(`\n⚠️ ${failCount} CHECKS FAILED — FIX REQUIRED`);
    process.exit(1);
}
