/**
 * pre-build-copy-db.js
 * ---------------------
 * Copies offline-db/data.sqlite → offline-db/demo.sqlite before a production build.
 * This ensures the distributed package always ships with the latest demo data.
 *
 * Usage:  node scripts/pre-build-copy-db.js
 * Wired:  Runs automatically as part of `npm run dist` / `npm run dist:portable`.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'offline-db', 'data.sqlite');
const DEST = path.join(ROOT, 'offline-db', 'demo.sqlite');

console.log('📦 pre-build-copy-db');
console.log(`   Source : ${SRC}`);
console.log(`   Target : ${DEST}`);

if (!fs.existsSync(SRC)) {
    console.error('❌ Source file not found: data.sqlite');
    console.error('   Run db:reset + db:seed first to create the database.');
    process.exit(1);
}

fs.copyFileSync(SRC, DEST);

const sizeMB = (fs.statSync(DEST).size / (1024 * 1024)).toFixed(2);
console.log(`✅ Copied successfully (${sizeMB} MB)`);
