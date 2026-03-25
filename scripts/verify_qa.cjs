/**
 * SAVACO QA Verification Script
 * Validates Database Integrity, Indexes, and Safety Triggers
 */
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.resolve(process.cwd(), 'offline-db', 'data.sqlite');

function runTest() {
    console.log('========== SAVACO QA VERIFICATION ==========');
    
    if (!fs.existsSync(DB_PATH)) {
        console.error('❌ Database file not found at:', DB_PATH);
        return;
    }
    
    const db = new Database(DB_PATH);
    console.log('✅ Connected to database:', DB_PATH);
    
    let totalTests = 0;
    let passedTests = 0;
    
    function test(name, fn) {
        totalTests++;
        try {
            fn();
            console.log(`[PASS] ${name}`);
            passedTests++;
        } catch (err) {
            console.error(`[FAIL] ${name}: ${err.message}`);
        }
    }
    
    // 1. Schema Sync Checks
    test('Check transport_orders table existence', () => {
        const table = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='transport_orders'").get();
        if (!table) throw new Error('transport_orders table is missing');
    });
    
    test('Check optimized index: idx_expenses_vehicle', () => {
        const idx = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_expenses_vehicle'").get();
        if (!idx) throw new Error('idx_expenses_vehicle is missing');
    });
    
    test('Check optimized index: idx_transport_orders_customer', () => {
        const idx = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_transport_orders_customer'").get();
        if (!idx) throw new Error('idx_transport_orders_customer is missing');
    });
    
    // 2. Trigger Safety Checks
    test('Check trigger: prevent_closed_trip_update', () => {
        const trig = db.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name='prevent_closed_trip_update'").get();
        if (!trig) throw new Error('prevent_closed_trip_update is missing');
    });
    
    test('Check trigger: check_allocation_total_insert', () => {
        const trig = db.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name='check_allocation_total_insert'").get();
        if (!trig) throw new Error('check_allocation_total_insert is missing');
    });
    
    // 3. Functional Trigger Block (Dry Run)
    test('Verify deletion guard for confirmed expenses (Simulation)', () => {
        db.transaction(() => {
            // Setup foreign keys: Create dummy vehicle and category
            db.prepare(`INSERT OR IGNORE INTO vehicles (id, vehicle_code, license_plate, vehicle_type) 
                        VALUES ('qa_test_veh', 'XETEST', 'TEST-V', 'truck')`).run();
            db.prepare(`INSERT OR IGNORE INTO expense_categories (id, category_name, category_type) 
                        VALUES ('cat_test', 'Test Cat', 'other')`).run();

            // Create dummy expense with all required fields
            db.prepare(`INSERT INTO expenses (id, expense_code, amount, category_id, status, expense_date, vehicle_id, description) 
                        VALUES ('qa_test_exp', 'QA001', 1000, 'cat_test', 'confirmed', '2026-03-23', 'qa_test_veh', 'QA Test')`).run();
            try {
                db.prepare(`UPDATE expenses SET is_deleted = 1 WHERE id = 'qa_test_exp'`).run();
                throw new Error('Trigger FAILED to block deletion of confirmed expense');
            } catch (err) {
                if (err.message.includes('BLOCKED:')) {
                    // Success - trigger blocked it
                } else {
                    throw err;
                }
            } finally {
                throw new Error('ROLLBACK');
            }
        })().catch(err => {
            if (err.message !== 'ROLLBACK') throw err;
        });
    });

    test('List all triggers for debugging', () => {
        const triggers = db.prepare("SELECT name FROM sqlite_master WHERE type='trigger'").all();
        console.log('Found triggers:', triggers.map(t => t.name).join(', '));
    });
    
    console.log('\n----------------------------------------');
    console.log(`SUMMARY: ${passedTests}/${totalTests} tests passed.`);
    
    if (passedTests === totalTests) {
        console.log('🏆 SYSTEM IS QA READY: ALL CRITICAL CHECKS PASSED.');
    } else {
        console.log('⚠️ SYSTEM REQUIRES ATTENTION: SOME CHECKS FAILED.');
        process.exit(1);
    }
}

runTest();
