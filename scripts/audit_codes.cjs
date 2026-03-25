/**
 * SAVACO Code Audit Script
 * Scans all tables for codes that don't match the standardized format.
 */
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.resolve(process.cwd(), 'offline-db', 'data.sqlite');

const FORMATS = {
    vehicles: { col: 'vehicle_code', regex: /^XE\d{5}$/, example: 'XE00001' },
    drivers: { col: 'driver_code', regex: /^TX\d{5}$/, example: 'TX00001' },
    customers: { col: 'customer_code', regex: /^KH\d{5}$/, example: 'KH00001' },
    routes: { col: 'route_code', regex: /^TD\d{5}$/, example: 'TD00001' },
    trips: { col: 'trip_code', regex: /^CD\d{8}$/, example: 'CD26030001' },
    expenses: { col: 'expense_code', regex: /^CP\d{8}$/, example: 'CP26030001' },
    maintenance_orders: { col: 'order_code', regex: /^BT\d{8}$/, example: 'BT26030001' },
    transport_orders: { col: 'order_code', regex: /^DH\d{8}$/, example: 'DH26030001' },
};

function runAudit() {
    console.log('========== SAVACO CODE FORMAT AUDIT ==========');
    
    if (!fs.existsSync(DB_PATH)) {
        console.error('❌ Database file not found.');
        return;
    }
    
    const db = new Database(DB_PATH);
    let totalIssues = 0;

    for (const [table, config] of Object.entries(FORMATS)) {
        try {
            const rows = db.prepare(`SELECT id, ${config.col} FROM ${table} WHERE is_deleted = 0`).all();
            console.log(`\nChecking table: ${table} (${rows.length} records)`);
            
            let issuesInTable = 0;
            rows.forEach(row => {
                const code = row[config.col];
                if (!config.regex.test(code)) {
                    console.log(`  [INVALID] ID: ${row.id} | Code: "${code}" | Expected: ${config.example}`);
                    issuesInTable++;
                    totalIssues++;
                }
            });
            
            if (issuesInTable === 0) {
                console.log(`  ✅ All codes are valid.`);
            } else {
                console.log(`  ❌ Found ${issuesInTable} invalid codes.`);
            }
        } catch (err) {
            console.warn(`  ⚠️ Table ${table} check skipped or failed: ${err.message}`);
        }
    }

    console.log('\n----------------------------------------');
    if (totalIssues === 0) {
        console.log('🏆 AUDIT SUCCESS: All codes follow the Vietnamese standard format.');
    } else {
        console.log(`⚠️ AUDIT WARNING: Found ${totalIssues} codes with inconsistent formats or prefixes.`);
        console.log('Recommendation: Run a global migration to normalize these codes.');
    }
}

runAudit();
