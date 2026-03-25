
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

console.log('--- VEHICLES TAB VERIFICATION ---');


// CLEANUP START
try {
    db.prepare("DELETE FROM vehicles WHERE id IN ('qa_test_vehicle_01', 'qa_fail_test')").run();
    console.log('[INIT] Cleanup Test Records: Done');
} catch (e) {
    console.log('[INIT] Cleanup Error (Ignored):', e.message);
}

// A) Load Check
const count = db.prepare('SELECT count(*) as c FROM vehicles WHERE is_deleted = 0').get().c;
console.log(`[A] Active Vehicles Count: ${count} (Expected >= 20)`);
if (count < 20) {
    console.error('FAIL [A]: Not enough vehicles');
    process.exit(1);
}

// C) Search Simulation (Find "51C")
const searchRes = db.prepare("SELECT license_plate FROM vehicles WHERE license_plate LIKE '%51%' AND is_deleted = 0 LIMIT 5").all();
console.log(`[C] Search '51': Found ${searchRes.length} items. Examples: ${searchRes.map(r => r.license_plate).join(', ')}`);

// B) CRUD Simulation
const testId = 'qa_test_vehicle_01';
try {
    // CREATE
    const stmt = db.prepare(`
        INSERT INTO vehicles (id, vehicle_code, license_plate, vehicle_type, status) 
        VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(testId, 'QA-001', '99A-99999', 'Xe Test', 'active');
    console.log('[B] CREATE: Success');

    // READ
    const row = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(testId);
    if (!row || row.license_plate !== '99A-99999') throw new Error('Create failed verification');

    // UPDATE
    db.prepare('UPDATE vehicles SET status = ? WHERE id = ?').run('maintenance', testId);
    const updated = db.prepare('SELECT status FROM vehicles WHERE id = ?').get(testId);
    if (updated.status !== 'maintenance') throw new Error('Update failed verification');
    console.log('[B] UPDATE: Success');

    // DELETE (Soft)
    db.prepare('UPDATE vehicles SET is_deleted = 1 WHERE id = ?').run(testId);
    const deleted = db.prepare('SELECT is_deleted FROM vehicles WHERE id = ?').get(testId);
    if (deleted.is_deleted !== 1) throw new Error('Delete failed verification');
    console.log('[B] DELETE: Success');

} catch (e) {
    console.error('FAIL [B] CRUD:', e.message);
    process.exit(1);
}

// D) Validation Check (Duplicate License Plate)
try {
    const v1 = db.prepare('SELECT license_plate FROM vehicles WHERE is_deleted = 0 LIMIT 1').get();
    if (v1) {
        db.prepare('INSERT INTO vehicles (id, vehicle_code, license_plate, vehicle_type) VALUES (?,?,?,?)')
            .run('qa_fail_test', 'QA-FAIL', v1.license_plate, 'Xe Trung');
        console.error('FAIL [D]: Duplicate license plate ALLOWED (Should fail)');
        process.exit(1);
    }
} catch (e) {
    if (e.message.includes('UNIQUE constraint failed')) {
        console.log('[D] Validation: Duplicate License Plate prevented (PASS)');
    } else {
        console.error('FAIL [D]: Unexpected error', e);
        process.exit(1);
    }
}

