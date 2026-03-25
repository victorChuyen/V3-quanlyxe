
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.resolve(__dirname, '../offline-db/data.sqlite');
const SCHEMA_PATH = path.resolve(__dirname, '../electron/database/schema.sql');

export function migrate() {
  console.log('🔄 Starting Database Migration...');
  console.log(`📂 Database Path: ${DB_PATH}`);

  // Ensure directory exists
  const dbDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  let db;
  try {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL'); // Enable WAL mode for concurrency

    // Read schema file
    const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');

    // Split into statements safely (rough split by semicolon at end of line)
    // Better to use execute which handles multiple statements if supported, 
    // but better-sqlite3's exec() runs a string of many statements.
    console.log('📜 Applying schema...');
    db.exec(schema);

    console.log('✅ Migration completed successfully.');

    // Verify tables
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
    console.log('📊 Tables created:', tables.map(t => t.name).join(', '));

  } catch (err) {
    console.error('❌ Migration Failed:', err);
    process.exit(1);
  } finally {
    if (db) db.close();
  }
}

// Run if called directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  migrate();
}
