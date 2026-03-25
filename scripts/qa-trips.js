
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

console.log('--- TRIPS (REVENUE) TAB VERIFICATION ---');

// A) Load Check
const count = db.prepare('SELECT count(*) as c FROM trips WHERE is_deleted = 0').get().c;
console.log(`[A] Active Trips Count: ${count} (Expected >= 60)`);
if (count < 60) {
    console.error('FAIL [A]: Not enough trips');
    process.exit(1);
}

// B) Financial Calculation Verify
// Check one closed trip to ensure profit = revenue - expenses
const trip = db.prepare("SELECT * FROM trips WHERE status = 'closed' LIMIT 1").get();
if (!trip) {
    console.warn('[B] No CLOSED trips found for financial verification.');
} else {
    const directExpenses = db.prepare('SELECT sum(amount) as s FROM expenses WHERE trip_id = ?').get(trip.id).s || 0;
    const allocatedExpenses = db.prepare('SELECT sum(allocated_amount) as s FROM expense_allocations WHERE trip_id = ?').get(trip.id).s || 0;
    const totalExpenses = directExpenses + allocatedExpenses;
    const calcProfit = (trip.total_revenue || 0) - totalExpenses;

    // Note: Database triggers/views might handle this, or app logic. 
    // Here we verify basic math.
    console.log(`[B] Financial Check Trip ${trip.trip_code}:`);
    console.log(`    Revenue: ${trip.total_revenue.toLocaleString()}`);
    console.log(`    Expenses (Direct): ${directExpenses.toLocaleString()}`);
    console.log(`    Expenses (Allocated): ${allocatedExpenses.toLocaleString()}`);
    console.log(`    Total Expenses: ${totalExpenses.toLocaleString()}`);
    console.log(`    Calc Profit: ${calcProfit}`);

    // If we have a stored profit field (we don't in 'trips' table, only in views), check View?
    const viewRow = db.prepare('SELECT profit FROM trip_financials WHERE id = ?').get(trip.id);
    if (viewRow) {
        console.log(`    View Profit: ${viewRow.profit}`);
        if (Math.abs(viewRow.profit - calcProfit) > 1) {
            console.error('FAIL [B]: Profit mismatch!');
            process.exit(1);
        } else {
            console.log('    -> Profit Matches (PASS)');
        }
    }
}

// C) Search (Find Code)
const searchRes = db.prepare("SELECT trip_code FROM trips WHERE trip_code LIKE '%TRIP-%' AND is_deleted = 0 LIMIT 5").all();
console.log(`[C] Search 'TRIP-': Found ${searchRes.length} items.`);

// D) Validation (Unique Code)
try {
    const t1 = db.prepare('SELECT trip_code FROM trips WHERE is_deleted = 0 LIMIT 1').get();
    if (t1) {
        // Insert duplicate
        // Minimal fields: trip_code, vehicle_id, driver_id, departure_date
        const v = db.prepare('SELECT id FROM vehicles LIMIT 1').get();
        const d = db.prepare('SELECT id FROM drivers LIMIT 1').get();

        db.prepare('INSERT INTO trips (id, trip_code, vehicle_id, driver_id, departure_date) VALUES (?,?,?,?,?)')
            .run('qa_fail_trip', t1.trip_code, v.id, d.id, '2024-01-01');
        console.error('FAIL [D]: Duplicate Trip Code ALLOWED');
        process.exit(1);
    }
} catch (e) {
    if (e.message.includes('UNIQUE constraint failed')) {
        console.log('[D] Validation: Duplicate Trip Code prevented (PASS)');
    } else {
        console.error('FAIL [D]: Unexpected error', e.message);
        process.exit(1);
    }
}

console.log('[D] Validation Checks Completed');
