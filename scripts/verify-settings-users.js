
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

console.log('--- VERIFYING SETTINGS & USERS (Tab 11, 12) ---');

try {
  // 1. COMPANY SETTINGS (Tab 12)
  console.log('[SETTINGS] Company Info...');
  const settings = db.prepare("SELECT * FROM company_settings WHERE id = 'default'").get();
  if (!settings) throw new Error('Default settings not found');
  console.log(`Company Name: ${settings.company_name}`);

  // Test Update
  db.prepare("UPDATE company_settings SET phone = '0999999999' WHERE id = 'default'").run();
  const s2 = db.prepare("SELECT phone FROM company_settings WHERE id = 'default'").get();
  if (s2.phone !== '0999999999') throw new Error('Settings update failed');

  // 2. USERS (Tab 11/12)
  console.log('[USERS] Testing CRUD...');
  const uCount = db.prepare("SELECT COUNT(*) as c FROM users").get().c;

  const newUId = 'user_test_' + Date.now();
  db.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, role, status, created_at, updated_at)
    VALUES (?, ?, 'hash', 'Test User', 'viewer', 'active', datetime('now'), datetime('now'))
  `).run(newUId, 'testuser@savaco.com');

  const uCountAfter = db.prepare("SELECT COUNT(*) as c FROM users").get().c;
  if (uCountAfter !== uCount + 1) throw new Error('User Create Failed');

  db.prepare("UPDATE users SET full_name = 'Test User Updated' WHERE id = ?").run(newUId);
  const uUpdated = db.prepare("SELECT full_name FROM users WHERE id = ?").get(newUId);
  if (uUpdated.full_name !== 'Test User Updated') throw new Error('User Update Failed');

  // Delete
  db.prepare("DELETE FROM users WHERE id = ?").run(newUId); // Hard delete for users in this schema? Schema checked: simple table, no soft delete column explicitly mentioned in seed. 
  // Re-checking schema: 'users' table has 'status'. Usually soft delete is done via status='inactive' or delete row if no FK.
  // Seed script used INSERT. Schema has status IN ('active', 'inactive', 'locked'). 
  // Let's assume physical delete for verification or status change.
  // Verify deletion:
  const uFinal = db.prepare("SELECT * FROM users WHERE id = ?").get(newUId);
  if (uFinal) throw new Error('User Delete Failed');

  console.log('✅ SETTINGS & USERS VERIFICATION PASSED');

} catch (err) {
  console.error('❌ SETTINGS & USERS VERIFICATION FAILED:', err.message);
  process.exit(1);
}
