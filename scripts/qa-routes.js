
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

console.log('--- ROUTES TAB VERIFICATION ---');

// A) Load Check
const count = db.prepare('SELECT count(*) as c FROM routes WHERE is_deleted = 0').get().c;
console.log(`[A] Active Routes Count: ${count} (Expected >= 15)`);
if (count < 15) {
    console.error('FAIL [A]: Not enough routes');
    process.exit(1);
}

// C) Search (Find "HCM")
const searchRes = db.prepare("SELECT route_code FROM routes WHERE route_name LIKE '%HCM%' AND is_deleted = 0 LIMIT 5").all();
console.log(`[C] Search 'HCM': Found ${searchRes.length} items.`);

// D) Validation (Duplicate Code)
try {
    const r1 = db.prepare('SELECT route_code FROM routes WHERE is_deleted = 0 LIMIT 1').get();
    if (r1) {
        db.prepare('INSERT INTO routes (id, route_code, route_name, origin, destination) VALUES (?,?,?,?,?)')
            .run('qa_fail_route', r1.route_code, 'QA Fail Route', 'A', 'B');
        console.error('FAIL [D]: Duplicate Route Code ALLOWED');
        process.exit(1);
    }
} catch (e) {
    if (e.message.includes('UNIQUE constraint failed')) {
        console.log('[D] Validation: Duplicate Route Code prevented (PASS)');
    } else {
        console.error('FAIL [D]: Unexpected error', e.message);
        process.exit(1);
    }
}

console.log('[D] Validation Checks Completed');
