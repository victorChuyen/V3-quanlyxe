
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

try {
    const info = db.pragma('table_info(expenses)');
    console.log(JSON.stringify(info, null, 2));
} catch (e) {
    console.error(e);
}
