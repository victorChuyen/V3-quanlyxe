
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

console.log('--- DRIVERS TAB VERIFICATION ---');

// A) Load Check
const count = db.prepare('SELECT count(*) as c FROM drivers WHERE is_deleted = 0').get().c;
console.log(`[A] Active Drivers Count: ${count} (Expected >= 20)`);
if (count < 20) {
    console.error('FAIL [A]: Not enough drivers');
    process.exit(1);
}

// C) Search Simulation (Find "Nguyen")
const searchRes = db.prepare("SELECT full_name FROM drivers WHERE full_name LIKE '%Nguyễn%' AND is_deleted = 0 LIMIT 5").all();
console.log(`[C] Search 'Nguyễn': Found ${searchRes.length} items.`);

// D) Validation Check (Duplicate Phone/ID Card)
try {
    const d1 = db.prepare('SELECT phone, id_card FROM drivers WHERE is_deleted = 0 LIMIT 1').get();
    if (d1) {
        // Try insert duplicate phone
        console.log('[D] Testing Duplicate Phone...');
        db.prepare('INSERT INTO drivers (id, driver_code, full_name, phone) VALUES (?,?,?,?)')
            .run('qa_fail_drv_phone', 'QA-DRV-FAIL1', 'Driver Fail 1', d1.phone);
        console.error('FAIL [D]: Duplicate Phone ALLOWED');
        process.exit(1);
    }
} catch (e) {
    if (e.message.includes('UNIQUE constraint failed')) {
        console.log('  -> Duplicate Phone prevented (PASS)');
    } else {
        console.error('FAIL [D]: Unexpected error', e.message);
        // Continue to check ID Card
    }
}

try {
    const d1 = db.prepare('SELECT id_card FROM drivers WHERE is_deleted = 0 LIMIT 1').get();
    if (d1) {
        // Try insert duplicate ID Card
        console.log('[D] Testing Duplicate ID Card...');
        db.prepare('INSERT INTO drivers (id, driver_code, full_name, id_card) VALUES (?,?,?,?)')
            .run('qa_fail_drv_id', 'QA-DRV-FAIL2', 'Driver Fail 2', d1.id_card);
        console.error('FAIL [D]: Duplicate ID Card ALLOWED');
        process.exit(1);
    }
} catch (e) {
    if (e.message.includes('UNIQUE constraint failed')) {
        console.log('  -> Duplicate ID Card prevented (PASS)');
    } else {
        console.error('FAIL [D]: Unexpected error', e.message);
    }
}

console.log('[D] Validation Checks Completed');
process.exit(0);
