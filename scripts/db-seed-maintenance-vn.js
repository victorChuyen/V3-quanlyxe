/**
 * SEED MAINTENANCE DATA (Vietnamese)
 * Populates maintenance_orders with realistic data linked to existing vehicles.
 * 
 * Usage: electron scripts/db-seed-maintenance-vn.js
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '../offline-db/data.sqlite');

let db;
try {
    db = new Database(DB_PATH);
    console.log('Connected to DB:', DB_PATH);
} catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
}

// Helpers
let seed = 54321;
function random() { const x = Math.sin(seed++) * 10000; return x - Math.floor(x); }
function randInt(min, max) { return Math.floor(random() * (max - min + 1)) + min; }
function randItem(arr) { return arr[randInt(0, arr.length - 1)]; }
function randDate(start, end) {
    return new Date(start.getTime() + random() * (end.getTime() - start.getTime())).toISOString().split('T')[0];
}

const vendors = [
    'Garage Tuấn (Ninh Hòa)', 'Thaco Service Nha Trang', 'Isuzu Việt Nam', 'Garage Hưng Phát',
    'Trung tâm lốp Michelin', 'Điện lạnh ô tô Minh', 'Gara Năm Tám'
];

const maintenanceTypes = ['routine', 'repair', 'tire', 'inspection'];
const typeLabels = { 'routine': 'Bảo dưỡng định kỳ', 'repair': 'Sửa chữa', 'tire': 'Lốp xe', 'inspection': 'Đăng kiểm' };

const tasks = [
    { desc: 'Thay nhớt máy + lọc nhớt', parts: 1300000, labor: 200000 },
    { desc: 'Bảo dưỡng cấp 5000km', parts: 2000000, labor: 500000 },
    { desc: 'Thay 02 lốp trước Bridgestone', parts: 7800000, labor: 200000 },
    { desc: 'Vệ sinh kim phun + buồng đốt', parts: 900000, labor: 300000 },
    { desc: 'Thay bố thắng trước/sau', parts: 3100000, labor: 400000 },
    { desc: 'Đại tu động cơ (làm máy)', parts: 17000000, labor: 8000000 },
    { desc: 'Sửa máy lạnh không mát', parts: 3000000, labor: 1500000 },
    { desc: 'Hàn két nước làm mát', parts: 500000, labor: 300000 },
    { desc: 'Thay bình ắc quy Đồng Nai', parts: 2100000, labor: 100000 },
    { desc: 'Bảo dưỡng định kỳ 20.000km', parts: 4300000, labor: 1200000 },
    { desc: 'Thay 04 lốp sau Michelin 11R22.5', parts: 16000000, labor: 400000 },
    { desc: 'Đảo lốp + cân bằng động', parts: 0, labor: 350000 },
];

try {
    // Check if vehicles exist
    const vehicles = db.prepare('SELECT id, license_plate, current_odometer FROM vehicles WHERE is_deleted = 0').all();
    if (vehicles.length === 0) {
        console.error('No vehicles found! Run main seed script first.');
        process.exit(1);
    }
    console.log(`Found ${vehicles.length} vehicles.`);

    // Clear existing maintenance
    db.prepare('DELETE FROM maintenance_orders').run();
    console.log('Cleared existing maintenance_orders.');

    // DEBUG: Check columns
    const columns = db.prepare('PRAGMA table_info(maintenance_orders)').all();
    console.log('Columns in maintenance_orders:', columns.map(c => c.name).join(', '));

    const stmt = db.prepare(`
        INSERT INTO maintenance_orders (
            id, order_code, vehicle_id, maintenance_type, description, 
            scheduled_date, started_at, completed_at, 
            odometer_at_service, next_service_km, next_service_date,
            labor_cost, parts_cost, total_cost, 
            vendor_name, status, notes,
            created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let count = 0;
    // Generate 30 records
    for (let i = 1; i <= 30; i++) {
        const id = `maint_${Date.now()}_${i}`;
        const veh = randItem(vehicles);
        const task = randItem(tasks);
        const type = randItem(maintenanceTypes);
        const vendor = randItem(vendors);

        // Status logic
        // 50% completed, 20% in_progress, 20% scheduled, 10% cancelled
        const r = random();
        let status = 'completed';
        if (r > 0.9) status = 'cancelled';
        else if (r > 0.7) status = 'scheduled';
        else if (r > 0.5) status = 'in_progress';

        // Dates
        // 2025 to Feb 2026
        const scheduleDate = randDate(new Date('2025-01-01'), new Date('2026-03-30'));
        let startedAt = null;
        let completeDate = null;
        const odo = veh.current_odometer - randInt(0, 10000); // Service was in past relative to current odo usually, but simplified

        if (status !== 'scheduled') {
            startedAt = scheduleDate; // Starts on schedule
        }
        if (status === 'completed') {
            const d = new Date(scheduleDate);
            d.setDate(d.getDate() + randInt(0, 3));
            completeDate = d.toISOString().split('T')[0];
        }

        const labor = task.labor + randInt(-50000, 50000);
        const parts = task.parts + randInt(-20000, 20000);
        const total = labor + parts;

        const record = {
            id,
            order_code: `BT${scheduleDate.replace(/-/g, '').slice(2, 6)}${String(i).padStart(3, '0')}`,
            vehicle_id: veh.id,
            maintenance_type: type,
            description: `${task.desc} - ${typeLabels[type]}`,
            scheduled_date: scheduleDate,
            started_at: startedAt,
            completed_at: completeDate,
            odometer_at_service: status === 'completed' ? odo : null,
            next_service_km: status === 'completed' ? odo + 5000 : null,
            next_service_date: status === 'completed' ? randDate(new Date(completeDate), new Date('2026-12-31')) : null,
            labor_cost: labor,
            parts_cost: parts,
            total_cost: total,
            vendor_name: vendor,
            status: status,
            notes: `Xe ${veh.license_plate}`,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        stmt.run(
            record.id, record.order_code, record.vehicle_id, record.maintenance_type, record.description,
            record.scheduled_date, record.started_at, record.completed_at,
            record.odometer_at_service, record.next_service_km, record.next_service_date,
            record.labor_cost, record.parts_cost, record.total_cost,
            record.vendor_name, record.status, record.notes,
            record.created_at, record.updated_at
        );
        count++;
    }

    console.log(`✅ Seeded ${count} maintenance records.`);

} catch (e) {
    console.error('Seed error:', e.message);
    console.error(e);
    process.exit(1);
} finally {
    db.close();
}
