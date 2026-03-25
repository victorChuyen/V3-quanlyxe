/**
 * ============================================================
 * COMPREHENSIVE LOGIC VALIDATION - SAVACO LOGISTICS
 * ============================================================
 * Kiểm tra TOÀN BỘ logic nghiệp vụ từ schema, triggers, seeds
 * 
 * 6 NHÓM KIỂM TRA:
 *   A. Referential Integrity (Khóa ngoại)
 *   B. CHECK Constraints (Ràng buộc giá trị)
 *   C. Financial Logic (Tính toán tài chính)
 *   D. Operational Logic (Vận hành)
 *   E. Data Quality (Chất lượng dữ liệu)
 *   F. Trigger Rules (Ràng buộc trigger)
 * ============================================================
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

let totalChecks = 0;
let passed = 0;
let failed = 0;
let warnings = 0;
const failures = [];

function check(name, query, expectZero = true, level = 'ERROR') {
    totalChecks++;
    try {
        const rows = db.prepare(query).all();
        if (expectZero && rows.length === 0) {
            passed++;
            console.log(`  ✅ ${name}`);
        } else if (expectZero && rows.length > 0) {
            if (level === 'WARN') {
                warnings++;
                console.warn(`  ⚠️ ${name}: ${rows.length} issues`);
                rows.slice(0, 3).forEach(r => console.warn(`     -> ${JSON.stringify(r)}`));
            } else {
                failed++;
                failures.push({ name, count: rows.length, sample: rows.slice(0, 3) });
                console.error(`  ❌ ${name}: ${rows.length} violations`);
                rows.slice(0, 3).forEach(r => console.error(`     -> ${JSON.stringify(r)}`));
            }
        } else if (!expectZero) {
            // Expect rows to exist
            if (rows.length > 0) {
                passed++;
                console.log(`  ✅ ${name}: ${rows.length} records`);
            } else {
                failed++;
                failures.push({ name, count: 0 });
                console.error(`  ❌ ${name}: NO DATA FOUND`);
            }
        }
    } catch (e) {
        failed++;
        failures.push({ name, error: e.message });
        console.error(`  ❌ ${name}: QUERY ERROR - ${e.message}`);
    }
}

function countCheck(name, query, minExpected) {
    totalChecks++;
    try {
        const row = db.prepare(query).get();
        const count = row?.c || row?.count || 0;
        if (count >= minExpected) {
            passed++;
            console.log(`  ✅ ${name}: ${count} (min: ${minExpected})`);
        } else {
            failed++;
            failures.push({ name, actual: count, expected: minExpected });
            console.error(`  ❌ ${name}: ${count} < ${minExpected} expected`);
        }
    } catch (e) {
        failed++;
        failures.push({ name, error: e.message });
        console.error(`  ❌ ${name}: ERROR - ${e.message}`);
    }
}

console.log('╔══════════════════════════════════════════════════════════╗');
console.log('║   COMPREHENSIVE LOGIC VALIDATION - SAVACO LOGISTICS    ║');
console.log('╚══════════════════════════════════════════════════════════╝');

// ============================================================
// A. REFERENTIAL INTEGRITY (Khóa ngoại hợp lệ)
// ============================================================
console.log('\n═══ A. REFERENTIAL INTEGRITY (Khóa ngoại) ═══');

check('A1. Trip -> Vehicle (FK valid)',
    `SELECT t.id, t.trip_code, t.vehicle_id FROM trips t 
     WHERE t.is_deleted=0 AND t.vehicle_id NOT IN (SELECT id FROM vehicles)`);

check('A2. Trip -> Driver (FK valid)',
    `SELECT t.id, t.trip_code, t.driver_id FROM trips t 
     WHERE t.is_deleted=0 AND t.driver_id NOT IN (SELECT id FROM drivers)`);

check('A3. Trip -> Route (FK valid)',
    `SELECT t.id, t.trip_code, t.route_id FROM trips t 
     WHERE t.is_deleted=0 AND t.route_id IS NOT NULL AND t.route_id NOT IN (SELECT id FROM routes)`);

check('A4. Trip -> Customer (FK valid)',
    `SELECT t.id, t.trip_code, t.customer_id FROM trips t 
     WHERE t.is_deleted=0 AND t.customer_id IS NOT NULL AND t.customer_id NOT IN (SELECT id FROM customers)`);

check('A5. Expense -> Category (FK valid)',
    `SELECT e.id, e.expense_code, e.category_id FROM expenses e 
     WHERE e.is_deleted=0 AND e.category_id NOT IN (SELECT id FROM expense_categories)`);

check('A6. Expense -> Trip (FK valid)',
    `SELECT e.id, e.expense_code, e.trip_id FROM expenses e 
     WHERE e.is_deleted=0 AND e.trip_id IS NOT NULL AND e.trip_id NOT IN (SELECT id FROM trips)`);

check('A7. Expense -> Vehicle (FK valid)',
    `SELECT e.id, e.expense_code, e.vehicle_id FROM expenses e 
     WHERE e.is_deleted=0 AND e.vehicle_id IS NOT NULL AND e.vehicle_id NOT IN (SELECT id FROM vehicles)`);

check('A8. ExpenseAlloc -> Expense (FK valid)',
    `SELECT ea.id, ea.expense_id FROM expense_allocations ea 
     WHERE ea.expense_id NOT IN (SELECT id FROM expenses)`);

check('A9. ExpenseAlloc -> Trip (FK valid)',
    `SELECT ea.id, ea.trip_id FROM expense_allocations ea 
     WHERE ea.trip_id NOT IN (SELECT id FROM trips)`);

check('A10. Maintenance -> Vehicle (FK valid)',
    `SELECT m.id, m.order_code, m.vehicle_id FROM maintenance_orders m 
     WHERE m.is_deleted=0 AND m.vehicle_id NOT IN (SELECT id FROM vehicles)`);

check('A11. Driver -> Assigned Vehicle (FK valid)',
    `SELECT d.id, d.driver_code, d.assigned_vehicle_id FROM drivers d 
     WHERE d.is_deleted=0 AND d.assigned_vehicle_id IS NOT NULL AND d.assigned_vehicle_id NOT IN (SELECT id FROM vehicles)`);

// ============================================================
// B. CHECK CONSTRAINTS (Giá trị hợp lệ)
// ============================================================
console.log('\n═══ B. CHECK CONSTRAINTS (Ràng buộc giá trị) ═══');

check('B1. Vehicle status valid',
    `SELECT id, vehicle_code, status FROM vehicles WHERE is_deleted=0 AND status NOT IN ('active','maintenance','inactive')`);

check('B2. Driver status valid',
    `SELECT id, driver_code, status FROM drivers WHERE is_deleted=0 AND status NOT IN ('active','on_leave','inactive')`);

check('B3. Trip status valid',
    `SELECT id, trip_code, status FROM trips WHERE is_deleted=0 AND status NOT IN ('draft','confirmed','dispatched','in_progress','completed','closed','cancelled')`);

check('B4. Expense status valid',
    `SELECT id, expense_code, status FROM expenses WHERE is_deleted=0 AND status NOT IN ('draft','confirmed','cancelled')`);

check('B5. Maintenance status valid',
    `SELECT id, order_code, status FROM maintenance_orders WHERE is_deleted=0 AND status NOT IN ('scheduled','in_progress','completed','cancelled')`);

check('B6. Trip revenue >= 0',
    `SELECT id, trip_code, total_revenue FROM trips WHERE is_deleted=0 AND total_revenue < 0`);

check('B7. Expense amount >= 0',
    `SELECT id, expense_code, amount FROM expenses WHERE is_deleted=0 AND amount < 0`);

check('B8. Vehicle capacity >= 0',
    `SELECT id, vehicle_code, capacity_tons FROM vehicles WHERE is_deleted=0 AND capacity_tons < 0`);

check('B9. Trip odometer logic (end >= start)',
    `SELECT id, trip_code, start_odometer, end_odometer FROM trips 
     WHERE is_deleted=0 AND end_odometer IS NOT NULL AND start_odometer IS NOT NULL AND end_odometer < start_odometer`);

check('B10. Trip arrival >= departure',
    `SELECT id, trip_code, actual_departure_time, actual_arrival_time FROM trips 
     WHERE is_deleted=0 AND actual_arrival_time IS NOT NULL AND actual_departure_time IS NOT NULL 
     AND actual_arrival_time < actual_departure_time`);

check('B11. Route distance >= 0',
    `SELECT id, route_code, distance_km FROM routes WHERE is_deleted=0 AND distance_km < 0`);

check('B12. Allocation % in [0,100]',
    `SELECT id, allocation_percentage FROM expense_allocations 
     WHERE allocation_percentage IS NOT NULL AND (allocation_percentage < 0 OR allocation_percentage > 100)`);

// ============================================================
// C. FINANCIAL LOGIC (Tài chính)
// ============================================================
console.log('\n═══ C. FINANCIAL LOGIC (Tính toán tài chính) ═══');

check('C1. total_revenue >= freight_revenue',
    `SELECT id, trip_code, total_revenue, freight_revenue FROM trips 
     WHERE is_deleted=0 AND total_revenue < freight_revenue`);

check('C2. Profit calculation correct (via trip_financials view)',
    `SELECT id, trip_code, total_revenue, direct_expenses, allocated_expenses, total_expense, profit,
            (total_revenue - total_expense) as calc_profit
     FROM trip_financials 
     WHERE ABS(profit - (total_revenue - total_expense)) > 1`,
    true);

check('C3. Closed trips must have revenue > 0',
    `SELECT id, trip_code, total_revenue FROM trips 
     WHERE is_deleted=0 AND status = 'closed' AND total_revenue <= 0`);

check('C4. Closed trips should have expenses',
    `SELECT t.id, t.trip_code FROM trips t
     WHERE t.is_deleted=0 AND t.status = 'closed'
     AND NOT EXISTS (SELECT 1 FROM expenses e WHERE e.trip_id = t.id AND e.is_deleted=0)`,
    true, 'WARN');

check('C5. No negative profit on closed trips (warning)',
    `SELECT tf.id, tf.trip_code, tf.profit FROM trip_financials tf
     JOIN trips t ON t.id = tf.id
     WHERE t.status = 'closed' AND tf.profit < 0`,
    true, 'WARN');

check('C6. Revenue/km ratio reasonable (2k-100k per trigger)',
    `SELECT id, trip_code, total_revenue, actual_distance_km,
            ROUND(total_revenue / actual_distance_km) as rev_per_km
     FROM trips 
     WHERE is_deleted=0 AND actual_distance_km > 0 
     AND (total_revenue / actual_distance_km < 2000 OR total_revenue / actual_distance_km > 100000)`,
    true, 'WARN');

// ============================================================
// D. OPERATIONAL LOGIC (Vận hành)
// ============================================================
console.log('\n═══ D. OPERATIONAL LOGIC (Vận hành) ═══');

check('D1. No duplicate expenses (same trip+vehicle+date+category+amount)',
    `SELECT trip_id, vehicle_id, driver_id, expense_date, category_id, amount, COUNT(*) as c 
     FROM expenses WHERE is_deleted=0 
     GROUP BY trip_id, vehicle_id, driver_id, expense_date, category_id, amount HAVING c > 1`);

check('D2. No duplicate trip codes',
    `SELECT trip_code, COUNT(*) as c FROM trips WHERE is_deleted=0 
     GROUP BY trip_code HAVING c > 1`);

check('D3. No duplicate expense codes',
    `SELECT expense_code, COUNT(*) as c FROM expenses WHERE is_deleted=0 
     GROUP BY expense_code HAVING c > 1`);

check('D4. No duplicate vehicle codes',
    `SELECT vehicle_code, COUNT(*) as c FROM vehicles WHERE is_deleted=0 
     GROUP BY vehicle_code HAVING c > 1`);

check('D5. No duplicate driver codes',
    `SELECT driver_code, COUNT(*) as c FROM drivers WHERE is_deleted=0 
     GROUP BY driver_code HAVING c > 1`);

check('D6. No duplicate license plates',
    `SELECT license_plate, COUNT(*) as c FROM vehicles WHERE is_deleted=0 
     GROUP BY license_plate HAVING c > 1`);

check('D7. Maintenance vehicle in-progress -> no active trips',
    `SELECT m.vehicle_id, m.order_code, m.status as maint_status, t.trip_code, t.status as trip_status
     FROM maintenance_orders m
     JOIN trips t ON t.vehicle_id = m.vehicle_id
     WHERE m.status = 'in_progress' AND m.is_deleted = 0
     AND t.status IN ('in_progress', 'confirmed') AND t.is_deleted = 0
     AND t.departure_date >= COALESCE(m.started_at, m.scheduled_date)`,
    true, 'WARN');

check('D8. Cancelled trips should have no confirmed expenses',
    `SELECT t.id, t.trip_code, e.expense_code, e.status as exp_status
     FROM trips t 
     JOIN expenses e ON e.trip_id = t.id
     WHERE t.status = 'cancelled' AND t.is_deleted=0 AND e.status = 'confirmed' AND e.is_deleted=0`);

check('D9. Draft trips should not have confirmed expenses',
    `SELECT t.id, t.trip_code, e.expense_code, e.status as exp_status
     FROM trips t 
     JOIN expenses e ON e.trip_id = t.id
     WHERE t.status = 'draft' AND t.is_deleted=0 AND e.status = 'confirmed' AND e.is_deleted=0`,
    true, 'WARN');

// ============================================================
// E. DATA QUALITY (Chất lượng dữ liệu)
// ============================================================
console.log('\n═══ E. DATA QUALITY (Chất lượng dữ liệu) ═══');

countCheck('E1. Total vehicles >= 10', 'SELECT COUNT(*) as c FROM vehicles WHERE is_deleted=0', 10);
countCheck('E2. Total drivers >= 10', 'SELECT COUNT(*) as c FROM drivers WHERE is_deleted=0', 10);
countCheck('E3. Total routes >= 5', 'SELECT COUNT(*) as c FROM routes WHERE is_deleted=0', 5);
countCheck('E4. Total customers >= 5', 'SELECT COUNT(*) as c FROM customers WHERE is_deleted=0', 5);
countCheck('E5. Total trips >= 100', 'SELECT COUNT(*) as c FROM trips WHERE is_deleted=0', 100);
countCheck('E6. Total expenses >= 100', 'SELECT COUNT(*) as c FROM expenses WHERE is_deleted=0', 100);

countCheck('E7. Closed trips exist', "SELECT COUNT(*) as c FROM trips WHERE status='closed' AND is_deleted=0", 1);
countCheck('E8. Confirmed trips exist', "SELECT COUNT(*) as c FROM trips WHERE status='confirmed' AND is_deleted=0", 1);
countCheck('E9. In-progress trips exist', "SELECT COUNT(*) as c FROM trips WHERE status='in_progress' AND is_deleted=0", 1);
countCheck('E10. Draft trips exist', "SELECT COUNT(*) as c FROM trips WHERE status='draft' AND is_deleted=0", 1);

countCheck('E11. 2025 historical trips exist',
    "SELECT COUNT(*) as c FROM trips WHERE departure_date LIKE '2025-%' AND is_deleted=0", 50);
countCheck('E12. 2026 current trips exist',
    "SELECT COUNT(*) as c FROM trips WHERE departure_date LIKE '2026-%' AND is_deleted=0", 10);

countCheck('E13. Fuel expenses exist',
    "SELECT COUNT(*) as c FROM expenses WHERE category_id='cat_fuel' AND is_deleted=0", 50);
countCheck('E14. Salary expenses exist',
    "SELECT COUNT(*) as c FROM expenses WHERE category_id='cat_salary' AND is_deleted=0", 10);

countCheck('E15. Expense allocations exist',
    "SELECT COUNT(*) as c FROM expense_allocations", 1);

// YoY Growth Check
console.log('\n  --- YoY Data Coverage ---');
const months2025 = db.prepare(`
    SELECT substr(departure_date,1,7) as m, COUNT(*) as c
    FROM trips WHERE departure_date LIKE '2025-%' AND is_deleted=0
    GROUP BY m ORDER BY m
`).all();
const months2026 = db.prepare(`
    SELECT substr(departure_date,1,7) as m, COUNT(*) as c
    FROM trips WHERE departure_date LIKE '2026-%' AND is_deleted=0
    GROUP BY m ORDER BY m
`).all();

totalChecks++;
if (months2025.length >= 12) {
    passed++;
    console.log(`  ✅ E16. Full 12 months of 2025: ${months2025.map(m => m.c).join(', ')}`);
} else {
    failed++;
    failures.push({ name: 'E16. Full 12 months 2025', actual: months2025.length });
    console.error(`  ❌ E16. Only ${months2025.length}/12 months of 2025 data`);
}

totalChecks++;
if (months2026.length >= 2) {
    passed++;
    console.log(`  ✅ E17. 2026 months present: ${months2026.map(m => `${m.m}(${m.c})`).join(', ')}`);
} else {
    failed++;
    failures.push({ name: 'E17. 2026 months', actual: months2026.length });
    console.error(`  ❌ E17. Only ${months2026.length}/2 months of 2026 data`);
}

// ============================================================
// F. TRIGGER RULES (from migration 003)
// ============================================================
console.log('\n═══ F. TRIGGER RULES (Ràng buộc nâng cao) ═══');

check('F1. Cargo weight <= vehicle capacity',
    `SELECT t.id, t.trip_code, t.cargo_weight_tons, v.capacity_tons
     FROM trips t JOIN vehicles v ON t.vehicle_id = v.id
     WHERE t.is_deleted=0 AND t.cargo_weight_tons > v.capacity_tons`,
    true, 'WARN');

check('F2. Closed trip dates not in future',
    `SELECT id, trip_code, departure_date FROM trips 
     WHERE is_deleted=0 AND status = 'closed' AND departure_date > date('now')`,
    true, 'WARN');

check('F3. In-progress departure <= today',
    `SELECT id, trip_code, departure_date FROM trips 
     WHERE is_deleted=0 AND status = 'in_progress' AND departure_date > date('now', '+3 days')`,
    true, 'WARN');

check('F4. Active vehicle insurance not expired',
    `SELECT id, vehicle_code, insurance_expiry_date FROM vehicles
     WHERE is_deleted=0 AND status = 'active' AND insurance_expiry_date IS NOT NULL AND insurance_expiry_date <= date('now')`,
    true, 'WARN');

check('F5. Active vehicle registration not expired',
    `SELECT id, vehicle_code, registration_expiry_date FROM vehicles
     WHERE is_deleted=0 AND status = 'active' AND registration_expiry_date IS NOT NULL AND registration_expiry_date <= date('now')`,
    true, 'WARN');

check('F6. Driver license not expired (active drivers)',
    `SELECT id, driver_code, license_expiry FROM drivers
     WHERE is_deleted=0 AND status = 'active' AND license_expiry IS NOT NULL AND license_expiry <= date('now')`,
    true, 'WARN');

// ============================================================
// SUMMARY
// ============================================================
console.log('\n╔══════════════════════════════════════════════════════════╗');
console.log('║                    VALIDATION SUMMARY                   ║');
console.log('╠══════════════════════════════════════════════════════════╣');
console.log(`║  Total Checks:  ${String(totalChecks).padStart(4)}                                  ║`);
console.log(`║  ✅ Passed:     ${String(passed).padStart(4)}                                  ║`);
console.log(`║  ❌ Failed:     ${String(failed).padStart(4)}                                  ║`);
console.log(`║  ⚠️  Warnings:   ${String(warnings).padStart(4)}                                  ║`);
console.log('╚══════════════════════════════════════════════════════════╝');

if (failures.length > 0) {
    console.log('\n--- FAILURE DETAILS ---');
    failures.forEach((f, i) => {
        console.error(`${i + 1}. ${f.name}`);
        if (f.error) console.error(`   Query Error: ${f.error}`);
        if (f.count !== undefined) console.error(`   Violations: ${f.count}`);
        if (f.sample) f.sample.forEach(s => console.error(`   ${JSON.stringify(s)}`));
    });
}

if (failed > 0) {
    console.log('\n🔴 VALIDATION FAILED - DO NOT BUILD');
    process.exit(1);
} else if (warnings > 0) {
    console.log('\n🟡 VALIDATION PASSED WITH WARNINGS - REVIEW BEFORE BUILD');
    process.exit(0);
} else {
    console.log('\n🟢 ALL CHECKS PASSED - READY TO BUILD');
    process.exit(0);
}
