/**
 * ROBUST CLEAN DATABASE FOR PRODUCTION
 * Truncates tables, merges WAL, and VACUUMs to ensure a clean, small file.
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SRC_DB = path.resolve(__dirname, '../offline-db/data.sqlite');
const TARGET_DB = path.resolve(__dirname, '../release/SAVACO_Desktop_Final/data/fleetpro_TRANG.sqlite');

console.log('Source size:', fs.statSync(SRC_DB).size);

// Ensure target dir exists
const targetDir = path.dirname(TARGET_DB);
if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
}

// Copy the current one
fs.copyFileSync(SRC_DB, TARGET_DB);

// Open target DB
const db = new Database(TARGET_DB);

const configTables = ['users', 'expense_categories', 'company_settings', 'accounting_periods', 'schema_version', 'sqlite_sequence'];

try {
    console.log('Merging WAL and resetting journal mode...');
    db.pragma('journal_mode = DELETE'); // This forces WAL to merge and be deleted

    console.log('Cleaning database for production...');
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();

    db.pragma('foreign_keys = OFF');

    db.transaction(() => {
        for (const { name } of tables) {
            if (configTables.includes(name)) continue;
            db.prepare(`DELETE FROM "${name}"`).run();
            console.log(`- Cleared ${name}`);
        }

        // Clean users except admin
        db.prepare("DELETE FROM users WHERE id NOT LIKE 'admin%'").run();
        console.log('- Cleaned users (kept admin)');

        // Reset sequences
        const hasSequence = db.prepare("SELECT name FROM sqlite_master WHERE name='sqlite_sequence'").get();
        if (hasSequence) {
            db.prepare('DELETE FROM sqlite_sequence').run();
        }
    })();

    db.pragma('foreign_keys = ON');

    console.log('Vacuuming database to reclaim space...');
    db.prepare('VACUUM').run();

    const finalSize = fs.statSync(TARGET_DB).size;
    console.log(`✅ Production-ready empty database created at: ${TARGET_DB}`);
    console.log(`Final size: ${finalSize} bytes (Reduced from ${fs.statSync(SRC_DB).size})`);

    // Verification check
    const vehicleCount = db.prepare('SELECT COUNT(*) as cnt FROM vehicles').get().cnt;
    console.log(`Verification: vehicle count = ${vehicleCount}`);
    if (vehicleCount > 0) {
        console.error('❌ ERROR: Data still exists after truncation!');
    }

} catch (e) {
    console.error('Clear error:', e.message);
} finally {
    db.close();
    // Also clean up any leftover -wal or -shm if they still exist for some reason
    if (fs.existsSync(TARGET_DB + '-wal')) fs.unlinkSync(TARGET_DB + '-wal');
    if (fs.existsSync(TARGET_DB + '-shm')) fs.unlinkSync(TARGET_DB + '-shm');
}
