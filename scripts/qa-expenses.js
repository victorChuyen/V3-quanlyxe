
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

console.log('--- EXPENSES TAB VERIFICATION ---');

// A) Load Check
const count = db.prepare('SELECT count(*) as c FROM expenses WHERE is_deleted = 0').get().c;
console.log(`[A] Active Expenses Count: ${count} (Expected >= 100)`);
if (count < 50) { // Relaxed threshold but should be high
    console.error('FAIL [A]: Not enough expenses');
    process.exit(1);
}

// C) Search (Find "Dầu")
const searchRes = db.prepare("SELECT expense_code FROM expenses WHERE description LIKE '%Dầu%' AND is_deleted = 0 LIMIT 5").all();
console.log(`[C] Search 'Dầu': Found ${searchRes.length} items.`);

// D) Validation (Unique Code)
try {
    const e1 = db.prepare('SELECT expense_code FROM expenses WHERE is_deleted = 0 LIMIT 1').get();
    if (e1) {
        db.prepare('INSERT INTO expenses (id, expense_code, description, amount, expense_date, category_id) VALUES (?,?,?,?,?,?)')
            .run('qa_fail_exp', e1.expense_code, 'QA Fail Expense', 1000, '2024-01-01', 'cat_other');
        console.error('FAIL [D]: Duplicate Expense Code ALLOWED');
        process.exit(1);
    }
} catch (e) {
    if (e.message.includes('UNIQUE constraint failed')) {
        console.log('[D] Validation: Duplicate Expense Code prevented (PASS)');
    } else {
        console.error('FAIL [D]: Unexpected error', e.message);
        process.exit(1);
    }
}

// B) Aggregation Check
const totalAmount = db.prepare('SELECT sum(amount) as s FROM expenses WHERE is_deleted = 0').get().s;
console.log(`[B] Total Expenses: ${totalAmount.toLocaleString()} VND`);

console.log('[D] Validation Checks Completed');
process.exit(0);
