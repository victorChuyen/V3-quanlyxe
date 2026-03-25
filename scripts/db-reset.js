
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { migrate } from './db-migrate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.resolve(__dirname, '../offline-db/data.sqlite');

console.log('🧨 RESETTING DATABASE (DROP & RECREATE)...');

// 1. Delete existing DB file
if (fs.existsSync(DB_PATH)) {
  try {
    fs.unlinkSync(DB_PATH);
    console.log('🗑️  Deleted existing database file:', DB_PATH);

    // Also delete WAL/SHM files if they exist
    if (fs.existsSync(`${DB_PATH}-wal`)) fs.unlinkSync(`${DB_PATH}-wal`);
    if (fs.existsSync(`${DB_PATH}-shm`)) fs.unlinkSync(`${DB_PATH}-shm`);

  } catch (err) {
    console.error('❌ Failed to delete database file. Is it open in another program?', err);
    process.exit(1);
  }
} else {
  console.log('ℹ️  No existing database found.');
}

// 2. Run Migration to create fresh tables
migrate();

console.log('✨ Database reset complete. Tables are created but EMPTY.');
console.log('👉 Run `npm run db:seed` to populate data.');
