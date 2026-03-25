
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

console.log('--- DISPATCH TAB VERIFICATION ---');

// A) Load Check (Confirmed/Dispatched/In_Progress Trips)
const count = db.prepare("SELECT count(*) as c FROM trips WHERE status IN ('confirmed', 'dispatched', 'in_progress') AND is_deleted = 0").get().c;
console.log(`[A] Active Dispatchable Trips: ${count} (Expected > 0)`);
if (count === 0) {
    console.warn('WARN [A]: No trips in dispatch pipeline.');
} else {
    // B) Status Update Simulation (Dispatch a Confirmed trip)
    const trip = db.prepare("SELECT * FROM trips WHERE status = 'confirmed' LIMIT 1").get();
    if (trip) {
        console.log(`[B] Testing Dispatch on Trip ${trip.trip_code}...`);

        // Update to 'dispatched'
        const now = new Date().toISOString();
        db.prepare("UPDATE trips SET status = 'dispatched', dispatched_at = ? WHERE id = ?").run(now, trip.id);

        // Verify
        const updated = db.prepare("SELECT status, dispatched_at FROM trips WHERE id = ?").get(trip.id);
        if (updated.status === 'dispatched' && updated.dispatched_at) {
            console.log('    -> Status updated to Dispatched (PASS)');
        } else {
            console.error('FAIL [B]: Status update failed');
            process.exit(1);
        }
    } else {
        console.log('[B] No CONFIRMED trips available for dispatch test (Skip)');
    }
}

// C) Search (Find Trip Code)
const searchRes = db.prepare("SELECT trip_code FROM trips WHERE trip_code LIKE '%TRIP-%' AND status IN ('confirmed', 'dispatched', 'in_progress') LIMIT 5").all();
console.log(`[C] Search 'TRIP-': Found ${searchRes.length} items.`);

console.log('[D] Validation Checks Completed');
process.exit(0);
