
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

console.log('--- FUNCTIONAL SIMULATION TEST ---');

// Helpers
function getActiveResource(table) {
    const res = db.prepare(`SELECT id, ${table}_code FROM ${table}s WHERE status = 'active' AND is_deleted = 0 LIMIT 1`).get();
    if (!res) throw new Error(`No active ${table} found`);
    return res;
}

try {
    // 1. Setup Resources
    const vehicle = getActiveResource('vehicle');
    const driver = getActiveResource('driver');
    const route = db.prepare("SELECT id, route_code, distance_km, standard_freight_rate FROM routes WHERE is_deleted = 0 LIMIT 1").get();

    console.log(`[1] Resource: v=${vehicle.vehicle_code}, d=${driver.driver_code}, r=${route.route_code}`);

    // 2. Create Trip (Draft)
    const tripId = `sim_trip_${Date.now()}`;
    const tripCode = `SIM-${Date.now()}`;
    const today = new Date().toISOString().split('T')[0];

    // Revenue logic
    const rate = route.standard_freight_rate || 5000;
    const dist = route.distance_km || 100;
    const revenue = rate * dist;

    console.log(`[2] Creating Trip ${tripCode} (Rev: ${revenue.toLocaleString()}, Rate: ${rate})...`);
    db.prepare(`
        INSERT INTO trips (id, trip_code, vehicle_id, driver_id, route_id, departure_date, status, total_revenue, freight_revenue, actual_distance_km)
        VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)
    `).run(tripId, tripCode, vehicle.id, driver.id, route.id, today, revenue, revenue, dist);

    // Verify Draft has NO profit calculation yet (TripFinancials view logic)
    const tripFin = db.prepare('SELECT profit FROM trip_financials WHERE id = ?').get(tripId);
    console.log(`    -> Initial Profit (Draft): ${tripFin?.profit || 0}`);

    // 3. Confirm Trip (Should now be counted in Dashboard)
    console.log('[3] Confirming Trip...');
    db.prepare("UPDATE trips SET status = 'confirmed' WHERE id = ?").run(tripId);

    // 4. Add Expense
    const expId = `sim_exp_${Date.now()}`;
    const expCode = `EXP-SIM-${Date.now()}`;
    const expAmount = 2000000; // 2 Tr
    const desc = "Chi phí test simulation";
    console.log(`[4] Adding Expense ${expAmount.toLocaleString()}...`);

    // Get category
    const cat = db.prepare("SELECT id FROM expense_categories LIMIT 1").get();

    db.prepare(`
        INSERT INTO expenses (id, expense_code, category_id, amount, expense_date, trip_id, status, description)
        VALUES (?, ?, ?, ?, ?, ?, 'confirmed', ?)
    `).run(expId, expCode, cat.id, expAmount, today, tripId, desc);

    // 5. Check Profit
    const finalFin = db.prepare('SELECT total_revenue, total_expense, profit FROM trip_financials WHERE id = ?').get(tripId);
    console.log(`[5] Verifying Financials:`);
    console.log(`    Revenue: ${finalFin.total_revenue} (Expected: ${revenue})`);
    console.log(`    Expense: ${finalFin.total_expense} (Expected: ${expAmount})`);
    console.log(`    Profit : ${finalFin.profit} (Expected: ${revenue - expAmount})`);

    // Allocations are ignored for simulation
    if (Math.abs(finalFin.profit - (revenue - expAmount)) > 1000) {
        throw new Error(`Profit Validation Failed! Got ${finalFin.profit}, Expected ${revenue - expAmount}`);
    }
    console.log('✅ Profit Calculation Logic: PASS');

    // 6. Cleanup
    console.log('[6] Cleaning up...');
    db.prepare("DELETE FROM expenses WHERE id = ?").run(expId);
    db.prepare("DELETE FROM trips WHERE id = ?").run(tripId);
    console.log('✅ Cleanup done.');

} catch (e) {
    console.error('❌ SIMULATION FAILED:', e.message);
    process.exit(1);
}
