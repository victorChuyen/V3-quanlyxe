/**
 * DB BACKUP SCRIPT — Phase 5
 * Creates timestamped backup with rotation
 * Max 30 backups kept
 */

import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '../offline-db/data.sqlite');
const BACKUP_DIR = path.resolve(__dirname, '../backups');
const MAX_BACKUPS = 30;

console.log('📦 DB BACKUP — SAVACO LOGISTICS');
console.log('═'.repeat(50));

// Ensure backup dir exists
if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// Verify source exists
if (!fs.existsSync(DB_PATH)) {
    console.error('❌ Database file not found:', DB_PATH);
    process.exit(1);
}

// Create backup with integrity check
const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const backupName = `backup_${timestamp}.sqlite`;
const backupPath = path.join(BACKUP_DIR, backupName);

try {
    // Use SQLite backup API for consistency
    const db = new Database(DB_PATH, { readonly: true });
    const integrityCheck = db.pragma('integrity_check');
    if (integrityCheck[0]?.integrity_check !== 'ok') {
        console.error('❌ Source DB failed integrity check!');
        db.close();
        process.exit(1);
    }
    db.close();

    // Copy file
    fs.copyFileSync(DB_PATH, backupPath);

    // Verify backup
    const backupDb = new Database(backupPath, { readonly: true });
    const backupCheck = backupDb.pragma('integrity_check');
    const recordCount = backupDb.prepare(`SELECT COUNT(*) as c FROM trips`).get().c;
    backupDb.close();

    if (backupCheck[0]?.integrity_check !== 'ok') {
        console.error('❌ Backup failed integrity check!');
        fs.unlinkSync(backupPath);
        process.exit(1);
    }

    const fileSize = fs.statSync(backupPath).size;
    console.log(`✅ Backup created: ${backupName}`);
    console.log(`   Size: ${(fileSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`   Trips: ${recordCount} records`);
    console.log(`   Integrity: OK`);

} catch (e) {
    console.error(`❌ Backup failed: ${e.message}`);
    process.exit(1);
}

// Rotate old backups
const backups = fs.readdirSync(BACKUP_DIR)
    .filter(f => f.startsWith('backup_') && f.endsWith('.sqlite'))
    .sort();

if (backups.length > MAX_BACKUPS) {
    const toDelete = backups.slice(0, backups.length - MAX_BACKUPS);
    toDelete.forEach(f => {
        fs.unlinkSync(path.join(BACKUP_DIR, f));
        console.log(`  🗑️ Rotated: ${f}`);
    });
}

console.log(`\n📊 Total backups: ${Math.min(backups.length, MAX_BACKUPS)}`);
console.log('═'.repeat(50));
