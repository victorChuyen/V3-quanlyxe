
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

console.log('--- ADVANCED LOGIC VALIDATION ---');
let errors = 0;
let warnings = 0;

// 1. DUPLICATE EXPENSES CHECK
try {
    console.log('\n[1] Checking Duplicate Expenses...');
    const dupExp = db.prepare(`
        SELECT vehicle_id, driver_id, expense_date, category_id, amount, description, COUNT(*) as c 
        FROM expenses 
        WHERE is_deleted = 0
        GROUP BY vehicle_id, driver_id, expense_date, category_id, amount 
        HAVING c > 1
    `).all();

    if (dupExp.length > 0) {
        console.error(`❌ FOUND ${dupExp.length} DUPLICATE EXPENSES:`);
        dupExp.forEach(d => {
            console.error(`   - [${d.c}x] ${d.amount} VND | ${d.expense_date} | ${d.vehicle_id || 'NoVeh'} | ${d.driver_id || 'NoDrv'} | ${d.description}`);
        });
        warnings += dupExp.length;
    } else {
        console.log('✅ No duplicate expenses found.');
    }
} catch (e) {
    console.error('Error Check 1:', e.message);
}

// 2. TRIP OVERLAPS (Vehicle)
try {
    console.log('\n[2] Checking Vehicle Trip Overlaps...');
    const vehicleTrips = db.prepare('SELECT id, trip_code, vehicle_id, departure_date, planned_arrival_date FROM trips WHERE status IN (\'confirmed\', \'in_progress\') AND is_deleted = 0 ORDER BY vehicle_id, departure_date').all();

    const vehicles = {};
    vehicleTrips.forEach(t => {
        if (!vehicles[t.vehicle_id]) vehicles[t.vehicle_id] = [];
        vehicles[t.vehicle_id].push(t);
    });

    Object.keys(vehicles).forEach(vid => {
        const trips = vehicles[vid];
        for (let i = 0; i < trips.length - 1; i++) {
            const t1 = trips[i];
            const t2 = trips[i + 1];
            // Safe date parsing
            const t1End = new Date(t1.planned_arrival_date || t1.departure_date);
            const t2Start = new Date(t2.departure_date);

            if (t2Start < t1End) {
                const diff = (t1End - t2Start) / 36e5; // hours
                if (diff > 1) { // Ignore minor overlaps < 1h
                    console.warn(`⚠️ Warning: Vehicle ${vid} overlapping trips?`);
                    console.warn(`   Trip A: ${t1.trip_code} (${t1.departure_date})`);
                    console.warn(`   Trip B: ${t2.trip_code} (${t2.departure_date})`);
                    warnings++;
                }
            }
        }
    });

    console.log(`✅ Vehicle overlap check done. Warnings: ${warnings}`);
} catch (e) {
    console.error('Error Check 2:', e.message);
}

// 3. MAINTENANCE CONFLICTS
try {
    console.log('\n[3] Checking Maintenance Conflicts...');
    // Schema uses started_at, completed_at, scheduled_date
    const maint = db.prepare(`
        SELECT vehicle_id, 
               COALESCE(started_at, scheduled_date) as start_date, 
               COALESCE(completed_at, '2099-12-31') as end_date,
               status 
        FROM maintenance_orders 
        WHERE status IN ('in_progress', 'scheduled') 
        AND is_deleted = 0
    `).all();

    maint.forEach(m => {
        if (!m.start_date) return; // Skip if no date

        const conflicts = db.prepare(`
            SELECT trip_code, departure_date FROM trips 
            WHERE vehicle_id = ? 
            AND status IN ('in_progress', 'confirmed')
            AND departure_date >= ? AND departure_date <= ?
        `).all(m.vehicle_id, m.start_date, m.end_date);

        if (conflicts.length > 0) {
            console.error(`❌ Vehicle ${m.vehicle_id} is in MAINTENANCE (${m.status}) from ${m.start_date} but has ACTIVE TRIPS!`);
            conflicts.forEach(c => console.error(`   Trip ${c.trip_code} on ${c.departure_date}`));
            errors += conflicts.length;
        }
    });

    console.log('✅ Maintenance check done.');
} catch (e) {
    console.error('Error Check 3:', e.message);
}

console.log('\n--- VALIDATION SUMMARY ---');
console.log(`Errors: ${errors} | Warnings: ${warnings}`);

if (errors > 0) process.exit(1);
process.exit(0);
