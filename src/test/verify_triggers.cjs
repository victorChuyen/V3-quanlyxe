const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

try {
  const db = new Database(':memory:');
  const schemaPath = path.resolve(__dirname, '../electron/database/schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schema);

  console.log('--- Initializing Data ---');
  db.exec(`
    INSERT INTO vehicles (id, vehicle_code, license_plate, vehicle_type) VALUES ('v1', 'XE001', '79A-1234', 'Truck');
    INSERT INTO drivers (id, driver_code, full_name) VALUES ('d1', 'TX001', 'Nguyen Van A');
    INSERT INTO trips (id, trip_code, vehicle_id, driver_id, departure_date, status) VALUES ('trip_closed', 'CD001', 'v1', 'd1', '2026-01-01', 'closed');
    INSERT INTO expenses (id, expense_code, expense_date, category_id, trip_id, description, amount, status) VALUES ('exp_confirmed', 'CP001', '2026-01-01', 'cat_fuel', 'trip_closed', 'Dau', 1000000, 'confirmed');
  `);

  console.log('--- Test 1: Update CLOSED Trip ---');
  try {
    db.prepare("UPDATE trips SET departure_date = '2026-01-02' WHERE id = 'trip_closed'").run();
    console.error('FAILED: Update allowed on closed trip');
  } catch (e) {
    console.log('SUCCESS: Blocked -', e.message);
  }

  console.log('--- Test 2: Delete CLOSED Trip ---');
  try {
    db.prepare("UPDATE trips SET is_deleted = 1 WHERE id = 'trip_closed'").run();
    console.error('FAILED: Delete allowed on closed trip');
  } catch (e) {
    console.log('SUCCESS: Blocked -', e.message);
  }

  console.log('--- Test 3: Update CONFIRMED Expense ---');
  try {
    db.prepare("UPDATE expenses SET amount = 2000000 WHERE id = 'exp_confirmed'").run();
    console.error('FAILED: Update allowed on confirmed expense');
  } catch (e) {
    console.log('SUCCESS: Blocked -', e.message);
  }

  console.log('--- Test 4: Allocation Guard (Over 100%) ---');
  try {
    db.prepare("INSERT INTO expense_allocations (id, expense_id, trip_id, allocated_amount) VALUES ('a1', 'exp_confirmed', 'trip_closed', 1500000)").run();
    console.error('FAILED: Allocation over 100% allowed');
  } catch (e) {
    console.log('SUCCESS: Blocked -', e.message);
  }

  db.close();
  console.log('--- Verification Completed ---');
} catch (err) {
  console.error('Unexpected error:', err);
  process.exit(1);
}
