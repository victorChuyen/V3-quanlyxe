
const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const Database = require('better-sqlite3');

const projectRoot = path.resolve(__dirname, '..');
const dbPath = path.join(projectRoot, 'offline-db', 'data.sqlite');
const templatesDir = path.join(projectRoot, 'import-templates');

const files = [
    { tab: 'Vehicles', file: 'vehicles.xlsx', table: 'vehicles' },
    { tab: 'Drivers', file: 'drivers.xlsx', table: 'drivers' },
    { tab: 'Customers', file: 'customers.xlsx', table: 'customers' },
    { tab: 'Routes', file: 'routes.xlsx', table: 'routes' },
    { tab: 'Trips', file: 'trips.xlsx', table: 'trips' },
    { tab: 'Expenses', file: 'expenses.xlsx', table: 'expenses' },
    { tab: 'Maintenance', file: 'maintenance.xlsx', table: 'maintenance_orders' } // guessed filename
];

console.log('--- EXCEL HEADERS ---');
files.forEach(item => {
    const p = path.join(templatesDir, item.file);
    if (fs.existsSync(p)) {
        try {
            const wb = xlsx.readFile(p);
            const sheet = wb.Sheets[wb.SheetNames[0]];
            const json = xlsx.utils.sheet_to_json(sheet, { header: 1 });
            if (json.length > 0) {
                console.log(`[${item.tab}] (${item.file}): ${JSON.stringify(json[0])}`);
            } else {
                console.log(`[${item.tab}] (${item.file}): EMPTY`);
            }
        } catch (e) {
            console.log(`[${item.tab}] Error reading ${item.file}: ${e.message}`);
        }
    } else {
        console.log(`[${item.tab}] File not found: ${item.file}`);
    }
});

console.log('\n--- DB SCHEMA ---');
if (fs.existsSync(dbPath)) {
    const db = new Database(dbPath);
    files.forEach(item => {
        try {
            const info = db.pragma(`table_info(${item.table})`);
            const columns = info.map(c => `${c.name}(${c.type})`);
            console.log(`[${item.table}] Columns: ${JSON.stringify(columns)}`);

            // Indexes
            const indexes = db.prepare(`PRAGMA index_list(${item.table})`).all();
            // console.log(`[${item.table}] Indexes: ${JSON.stringify(indexes.map(i => i.name))}`);
        } catch (e) {
            console.log(`[${item.table}] Error: ${e.message}`);
        }
    });
    db.close();
} else {
    console.log('DB not found at ' + dbPath);
}
