/**
 * SAVACO Codegen Verification Script
 * Validates that all entity codes in the database follow the 6-character (Master) 
 * or 9-character (Transaction) format standards.
 */
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.resolve(process.cwd(), 'offline-db', 'data.sqlite');

function runCodegenTest() {
    console.log('========== SAVACO CODEGEN VERIFICATION ==========');
    
    if (!fs.existsSync(DB_PATH)) {
        console.error('❌ Database file not found at:', DB_PATH);
        return;
    }
    
    const db = new Database(DB_PATH);
    
    let totalIssues = 0;
    
    function checkFormat(table, column, prefix, length, pattern) {
        const tableExists = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='${table}'`).get();
        if (!tableExists) {
            console.warn(`  [SKIP] Table ${table} does not exist yet.`);
            return;
        }
        console.log(`Checking ${table}.${column} (Expected: ${prefix} + digits, Total Length: ${length})...`);
        const rows = db.prepare(`SELECT id, ${column} FROM ${table} WHERE is_deleted = 0`).all();
        
        let tableIssues = 0;
        rows.forEach(row => {
            const code = row[column];
            if (!code || code.length !== length || !pattern.test(code)) {
                console.error(`  [ISSUE] Row ${row.id}: "${code}" does not match standard.`);
                tableIssues++;
                totalIssues++;
            }
        });
        
        if (tableIssues === 0) {
            console.log(`  ✅ All codes in ${table} are standardized.`);
        } else {
            console.error(`  ❌ Found ${tableIssues} invalid codes in ${table}.`);
        }
    }

    // Master Data (6 characters)
    checkFormat('vehicles', 'vehicle_code', 'XE', 6, /^XE\d{4}$/);
    checkFormat('drivers', 'driver_code', 'TX', 6, /^TX\d{4}$/);
    checkFormat('customers', 'customer_code', 'KH', 6, /^KH\d{4}$/);
    checkFormat('routes', 'route_code', 'TD', 6, /^TD\d{4}$/);

    // Transactional Data (9 characters)
    checkFormat('trips', 'trip_code', 'CD', 9, /^CD\d{7}$/);
    checkFormat('expenses', 'expense_code', 'CP', 9, /^CP\d{7}$/);
    checkFormat('maintenance_orders', 'order_code', 'BT', 9, /^BT\d{7}$/);
    checkFormat('transport_orders', 'order_code', 'DH', 9, /^DH\d{7}$/);

    console.log('\n----------------------------------------');
    if (totalIssues === 0) {
        console.log('🏆 CODEGEN AUDIT PASSED: ALL DATABASE CODES ARE STANDARDIZED.');
    } else {
        console.log(`⚠️ CODEGEN AUDIT FAILED: FOUND ${totalIssues} NON-STANDARD CODES.`);
        process.exit(1);
    }
}

runCodegenTest();
