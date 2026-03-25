
const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

const tables = ['vehicles', 'drivers', 'trips', 'expenses'];
tables.forEach(t => {
    const count = db.prepare(`SELECT COUNT(*) as c FROM ${t}`).get().c;
    console.log(`${t}: ${count}`);
});
