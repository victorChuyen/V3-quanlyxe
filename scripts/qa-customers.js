
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

console.log('--- CUSTOMERS TAB VERIFICATION ---');

// A) Load Check
const count = db.prepare('SELECT count(*) as c FROM customers WHERE is_deleted = 0').get().c;
console.log(`[A] Active Customers Count: ${count} (Expected >= 15)`);
if (count < 15) {
    console.error('FAIL [A]: Not enough customers');
    process.exit(1);
}

// C) Search (Find "Công Ty")
const searchRes = db.prepare("SELECT customer_code FROM customers WHERE customer_name LIKE '%Công Ty%' AND is_deleted = 0 LIMIT 5").all();
console.log(`[C] Search 'Công Ty': Found ${searchRes.length} items.`);

// D) Validation (Duplicate Code)
try {
    const c1 = db.prepare('SELECT customer_code FROM customers WHERE is_deleted = 0 LIMIT 1').get();
    if (c1) {
        db.prepare('INSERT INTO customers (id, customer_code, customer_name) VALUES (?,?,?)')
            .run('qa_fail_cust', c1.customer_code, 'QA Fail Customer');
        console.error('FAIL [D]: Duplicate Customer Code ALLOWED');
        process.exit(1);
    }
} catch (e) {
    if (e.message.includes('UNIQUE constraint failed')) {
        console.log('[D] Validation: Duplicate Customer Code prevented (PASS)');
    } else {
        console.error('FAIL [D]: Unexpected error', e.message);
        process.exit(1);
    }
}

console.log('[D] Validation Checks Completed');
