
/**
 * FleetPro Offline DB Seeder
 * Generates deterministic test data for full app coverage.
 * Run with: npm run db:seed
 */

import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'data.sqlite');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

console.log('🌱 Starting FleetPro Seeder...');
console.log(`📂 DB Path: ${DB_PATH}`);

// 1. Reset Database
if (fs.existsSync(DB_PATH)) {
    console.log('Existing DB found. Deleting...');
    fs.unlinkSync(DB_PATH);
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// 2. Apply Schema
console.log('📜 Applying Schema...');
const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
db.exec(schema);

// ==========================================
// SEED HELPERS (Deterministic Random)
// ==========================================
let seed = 12345;
function random() {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
}

function randInt(min: number, max: number) {
    return Math.floor(random() * (max - min + 1)) + min;
}

function randFloat(min: number, max: number, decimals = 2) {
    const num = random() * (max - min) + min;
    return parseFloat(num.toFixed(decimals));
}

function randItem<T>(arr: T[]): T {
    return arr[randInt(0, arr.length - 1)];
}

function randDate(start: Date, end: Date): string {
    const diff = end.getTime() - start.getTime();
    const newTime = start.getTime() + random() * diff;
    return new Date(newTime).toISOString().split('T')[0];
}

// VN SPECIFIC GENERATORS
function genPlate(): string {
    const provinces = ['59', '60', '61', '62', '29', '30', '79', '86'];
    const chars = ['C', 'H', 'K', 'L', 'LD']; // C: Tải, H: Bán tải...
    // Format: 59C-12345 (User requested standard)
    return `${randItem(provinces)}${randItem(chars)}-${randInt(10000, 99999)}`;
}

function genPhone(): string {
    // VN Headers: 090, 091, 098, 097, 093, 03x...
    const headers = ['090', '091', '098', '097', '093', '032', '070', '089'];
    return `${randItem(headers)}${randInt(1000000, 9999999)}`;
}

// Vietnamese Names
const hoNV = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Huỳnh', 'Hoàng', 'Phan', 'Vũ', 'Võ', 'Đặng'];
const tenDemNam = ['Văn', 'Minh', 'Quốc', 'Thành', 'Đức', 'Hữu'];
const tenDemNu = ['Thị', 'Ngọc', 'Thu', 'Phương'];
const tenNam = ['Hùng', 'Cường', 'Dũng', 'Nam', 'Tâm', 'Kiên', 'Tuấn', 'Thịnh', 'Phúc', 'Long'];
const tenNu = ['Hương', 'Lan', 'Mai', 'Thảo', 'Trang', 'Huyền', 'Tuyết'];

function genName(): string {
    const ho = randItem(hoNV);
    const isNam = random() > 0.3; // 70% drivers are male likely
    if (isNam) {
        return `${ho} ${randItem(tenDemNam)} ${randItem(tenNam)}`;
    } else {
        return `${ho} ${randItem(tenDemNu)} ${randItem(tenNu)}`;
    }
}

// Fixed IDs for traceability
const users = [
    { role: 'admin', email: 'admin@savaco.com', name: 'Nguyễn Quản Trị' },
    { role: 'manager', email: 'manager@savaco.com', name: 'Trần Quản Lý' },
    { role: 'dispatcher', email: 'dispatcher@savaco.com', name: 'Lê Điều Phối' },
    { role: 'accountant', email: 'accountant@savaco.com', name: 'Phạm Kế Toán' }
];

// ==========================================
// DATA GENERATORS
// ==========================================

// 3. SEED USERS
console.log('👤 Seeding Users...');
const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, role, status)
    VALUES (?, ?, ?, ?, ?, ?)
`);
const MOCK_HASH = '$2a$10$5G1K.JzyZSxpPX7cL4QtYuQu3u1SgK/dJVakBOKlQH2245NYF..J.'; // Admin@123

users.forEach((u, i) => {
    insertUser.run(`user_${i}`, u.email, MOCK_HASH, u.name, u.role, 'active');
});

// 4. SEED VEHICLES (15 items)
console.log('🚛 Seeding Vehicles...');
const vehicleTypes = ['Xe tải thùng', 'Xe container', 'Xe đầu kéo', 'Xe đông lạnh', 'Xe ben'];
const brands = ['Hino', 'Isuzu', 'Hyundai', 'Thaco', 'Daewoo', 'Chenglong'];

const insertVehicle = db.prepare(`
    INSERT INTO vehicles (id, vehicle_code, license_plate, vehicle_type, brand, model, year_manufactured, capacity_tons, current_odometer, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const vehicleIds: string[] = [];
for (let i = 1; i <= 15; i++) {
    const id = `veh_${i}`;
    vehicleIds.push(id);
    const type = randItem(vehicleTypes);
    const brand = randItem(brands);
    const status = i > 12 ? 'maintenance' : 'active';

    insertVehicle.run(
        id,
        `DEV-${String(i).padStart(3, '0')}`,
        genPlate(),
        type,
        brand,
        `${brand} Series ${randInt(300, 700)}`,
        randInt(2018, 2024),
        randInt(5, 30),
        randInt(10000, 200000),
        status
    );
}

// 5. SEED DRIVERS (15 items)
console.log('👨‍✈️ Seeding Drivers...');
const insertDriver = db.prepare(`
    INSERT INTO drivers (id, driver_code, full_name, phone, license_number, base_salary, status, assigned_vehicle_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

const driverIds: string[] = [];
for (let i = 1; i <= 15; i++) {
    const id = `drv_${i}`;
    driverIds.push(id);
    const status = i > 13 ? 'on_leave' : 'active';
    const assignedVehicle = (status === 'active' && i <= 12) ? vehicleIds[i - 1] : null;

    insertDriver.run(
        id,
        `TX-${String(i).padStart(3, '0')}`,
        genName(),
        genPhone(),
        `${randInt(10, 99)}0${randInt(100000, 999999)}`, // 12 digit format
        randInt(8, 20) * 1000000, // 8M - 20M
        status,
        assignedVehicle
    );
}

// 6. SEED ROUTES (12 items)
console.log('🛣️ Seeding Routes...');
const locations = ['Bình Dương', 'Đồng Nai', 'Vũng Tàu', 'Long An', 'Tây Ninh', 'Cần Thơ', 'Đà Lạt', 'Tiền Giang'];
const insertRoute = db.prepare(`
    INSERT INTO routes (id, route_code, route_name, origin, destination, distance_km, standard_freight_rate)
    VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const routeIds: string[] = [];
for (let i = 1; i <= 12; i++) {
    const id = `r_${i}`;
    routeIds.push(id);
    const origin = 'TP.HCM';
    const dest = randItem(locations.filter(l => l !== 'TP.HCM'));
    const dist = randInt(30, 350);

    insertRoute.run(
        id,
        `RT-${String(i).padStart(3, '0')}`,
        `${origin} ➝ ${dest}`,
        origin,
        dest,
        dist,
        dist * randInt(15, 25) * 1000 // approx rate calc
    );
}

// 7. SEED CUSTOMERS (10 items)
console.log('🏢 Seeding Customers...');
const companies = ['Công ty TNHH', 'DNTN', 'Công ty CP', 'Tập đoàn'];
const companyNames = ['Hoàng Gia', 'Thành Công', 'An Khang', 'Vạn Thịnh Phát', 'Bình Minh', 'Sao Mai', 'Việt Á', 'Thép Pomina'];

const insertCustomer = db.prepare(`
    INSERT INTO customers (id, customer_code, customer_name, phone, email, credit_limit, address)
    VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const customerIds: string[] = [];
for (let i = 1; i <= 10; i++) {
    const id = `cust_${i}`;
    customerIds.push(id);
    const name = `${randItem(companies)} ${randItem(companyNames)} ${randItem(['Miền Nam', 'Sài Gòn', 'Việt Nam', ''])}`.trim();

    insertCustomer.run(
        id,
        `KH-${String(i).padStart(3, '0')}`,
        name,
        genPhone(),
        `ketoan@${name.toLowerCase().replace(/[^a-z]/g, '')}.com`,
        randInt(50, 500) * 1000000,
        `KCN ${randItem(['Sóng Thần', 'VSIP', 'Tân Bình', 'Cát Lái'])}, ${randItem(locations)}`
    );
}

// 8. SEED EXPENSE CATEGORIES (Already seeded by schema, fetching IDs)
const categories = db.prepare("SELECT id, category_code FROM expense_categories").all() as { id: string, category_code: string }[];
const catIds = categories.map(c => c.id);

// 9. SEED TRIPS (60 items over 2 months)
console.log('🚚 Seeding Trips...');
const cargos = ['Thép cuộn', 'Gạo xuất khẩu', 'Xi măng', 'Nông sản', 'Máy móc thiết bị', 'Vải', 'Nhựa đường'];
const insertTrip = db.prepare(`
    INSERT INTO trips (
        id, trip_code, vehicle_id, driver_id, route_id, customer_id, departure_date,
        planned_arrival_date, actual_departure_time, actual_arrival_time,
        start_odometer, end_odometer, actual_distance_km,
        cargo_description, cargo_weight_tons, cargo_cbm,
        freight_revenue, additional_charges, total_revenue,
        status, confirmed_at, confirmed_by, closed_at, closed_by, dispatched_at, dispatched_by,
        notes
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const tripIds: string[] = [];
const startDate = new Date();
startDate.setDate(startDate.getDate() - 60);

for (let i = 1; i <= 60; i++) {
    const id = `trip_${i}`;
    tripIds.push(id);

    const tripDate = new Date(startDate);
    tripDate.setDate(tripDate.getDate() + i);
    
    const status = i > 55 ? 'draft' : i > 50 ? 'confirmed' : 'completed';
    const revenue = randInt(2, 15) * 1000000;
    const weight = randInt(10, 30);
    const cbm = randInt(20, 50);
    const distance = randInt(50, 500);
    
    // Set times based on status
    const departTime = status !== 'draft' ? new Date(tripDate).toISOString() : null;
    const arrivalTime = status === 'completed' || status === 'closed' ? 
        new Date(new Date(tripDate).getTime() + randInt(4, 24) * 60 * 60 * 1000).toISOString() : null;
    
    const confirmedTime = status !== 'draft' ? new Date(tripDate.getTime() - randInt(1, 12) * 60 * 60 * 1000).toISOString().split('T')[0] : null;
    const closedTime = status === 'closed' ? new Date(tripDate.getTime() + randInt(1, 3) * 24 * 60 * 60 * 1000).toISOString().split('T')[0] : null;
    const dispatchedTime = status !== 'draft' ? new Date(tripDate.getTime() - randInt(2, 24) * 60 * 60 * 1000).toISOString().split('T')[0] : null;

    insertTrip.run(
        id,
        `CT${tripDate.getFullYear()}${String(tripDate.getMonth() + 1).padStart(2, '0')}-${String(i).padStart(3, '0')}`,
        randItem(vehicleIds),
        randItem(driverIds),
        randItem(routeIds),
        randItem(customerIds),
        tripDate.toISOString().split('T')[0],
        new Date(tripDate.getTime() + randInt(4, 24) * 60 * 60 * 1000).toISOString().split('T')[0], // planned arrival
        departTime,
        arrivalTime,
        randInt(10000, 100000), // start odometer
        randInt(100000, 200000), // end odometer
        distance,
        `${randItem(cargos)} (${weight} tấn)`,
        weight,
        cbm,
        revenue,
        randInt(0, 5) * 100000, // additional charges
        revenue + randInt(0, 5) * 100000,
        status,
        confirmedTime,
        'admin@savaco.com',
        closedTime,
        status === 'closed' ? 'admin@savaco.com' : null,
        dispatchedTime,
        status !== 'draft' ? 'admin@savaco.com' : null,
        `Vận chuyển: ${randItem(cargos)}. Tài xế: ${['Mr.A', 'Mr.B', 'Mr.C', 'Mr.D'][randInt(0, 3)]}. Tình trạng: Hoàn thành bình thường.`
    );
}

// 10. SEED EXPENSES (150 items) — LINKED TO TRIPS FOR REALISTIC DATA
console.log('💸 Seeding Expenses...');
const expDescs: Record<string, string[]> = {
    fuel: ['Đổ dầu DO 0.05S', 'Đổ dầu tại Petrolimex', 'Nạp dầu đường dài', 'Đổ dầu DO'],
    toll: ['Phí cầu đường', 'Phí BOT', 'Phí cầu Phú Mỹ', 'Phí cao tốc HCM - BD'],
    labor: ['Lương chuyến TX', 'Tiền cơm tài xế', 'Phụ cấp đêm TX', 'Tiền ăn TX đường dài'],
    maintenance: ['Bơm mỡ', 'Rửa xe trước chuyến', 'Thay lốp dọc đường', 'Kiểm tra phanh'],
    other: ['Vé bến bãi', 'Phí lưu container', 'Phí bốc dỡ hàng', 'Chi khác'],
};

// Fetch category IDs grouped by type
const catsByType: Record<string, string[]> = {};
for (const cat of categories) {
    const catRow = db.prepare('SELECT category_type FROM expense_categories WHERE id = ?').get(cat.id) as { category_type: string } | undefined;
    const cType = catRow?.category_type || 'other';
    if (!catsByType[cType]) catsByType[cType] = [];
    catsByType[cType].push(cat.id);
}

// Fetch trip details for cross-referencing vehicle and driver
const tripDetails = db.prepare('SELECT id, vehicle_id, driver_id, departure_date, status FROM trips').all() as {
    id: string; vehicle_id: string; driver_id: string; departure_date: string; status: string;
}[];

const insertExpense = db.prepare(`
    INSERT INTO expenses (id, expense_code, expense_date, category_id, trip_id, vehicle_id, driver_id, description, amount, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (let i = 1; i <= 150; i++) {
    const id = `exp_${i}`;
    const isTripExpense = i <= 120;

    // Pick category type weighted: fuel(40%), toll(20%), labor(15%), maintenance(15%), other(10%)
    const r = random();
    let cType: string;
    if (r < 0.40) cType = 'fuel';
    else if (r < 0.60) cType = 'toll';
    else if (r < 0.75) cType = 'labor';
    else if (r < 0.90) cType = 'maintenance';
    else cType = 'other';

    const catId = randItem(catsByType[cType] || catIds);
    const descs = expDescs[cType] || expDescs.other;

    let tripId: string | null = null;
    let vehicleId: string | null = null;
    let driverId: string | null = null;
    let expenseDate: string;

    if (isTripExpense) {
        // Link to a random trip and inherit its vehicle/driver
        const trip = randItem(tripDetails);
        tripId = trip.id;
        vehicleId = trip.vehicle_id;
        driverId = trip.driver_id;
        expenseDate = trip.departure_date;
    } else {
        // Standalone expense (not linked to trip)
        vehicleId = randItem(vehicleIds);
        driverId = randItem(driverIds);
        expenseDate = randDate(startDate, new Date());
    }

    // Determine status based on business rules:
    // fuel/toll/maintenance: confirmed ONLY if vehicle_id exists
    // labor: confirmed ONLY if driver_id exists
    // other: can always be confirmed
    let status = 'draft';
    if (['fuel', 'toll', 'maintenance'].includes(cType)) {
        status = vehicleId ? 'confirmed' : 'draft';
    } else if (cType === 'labor') {
        status = driverId ? 'confirmed' : 'draft';
    } else {
        status = 'confirmed';
    }

    insertExpense.run(
        id,
        `PC-${String(i).padStart(5, '0')}`,
        expenseDate,
        catId,
        tripId,
        vehicleId,
        driverId,
        randItem(descs),
        randInt(1, 20) * 100000, // 100k - 2M
        status
    );
}

// 11. SEED MAINTENANCE (40 items - full schema coverage)
console.log('🔧 Seeding Maintenance...');
const maintTypes = ['Bảo dưỡng định kỳ', 'Thay nhớt', 'Sửa chữa gầm', 'Thay lốp', 'Đăng kiểm', 'Kiểm tra phanh', 'Sửa chữa động cơ'];
const garages = ['Thaco', 'Hiệp Bình', 'Quê Hương', 'Auto Z', 'Garage Sao Vàng', 'Garage Bình Dương'];
const insertMaintenance = db.prepare(`
    INSERT INTO maintenance_orders (
        id, order_code, vehicle_id, maintenance_type, description,
        scheduled_date, started_at, completed_at, odometer_at_service,
        next_service_km, next_service_date, labor_cost, parts_cost, total_cost,
        vendor_name, status, notes
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (let i = 1; i <= 40; i++) {
    const id = `maint_${i}`;
    const status = i <= 10 ? 'completed' : i <= 25 ? 'scheduled' : i <= 35 ? 'in_progress' : 'completed';
    const scheduledDate = new Date();
    scheduledDate.setDate(scheduledDate.getDate() + randInt(-30, 60));
    const scheduledDateStr = scheduledDate.toISOString().split('T')[0];
    
    const startedDate = status !== 'scheduled' ? new Date(scheduledDate.getTime() + randInt(0, 7) * 24 * 60 * 60 * 1000) : null;
    const startedDateStr = startedDate ? startedDate.toISOString().split('T')[0] : null;
    
    const completedDate = status === 'completed' && startedDate ? new Date(startedDate.getTime() + randInt(1, 7) * 24 * 60 * 60 * 1000) : null;
    const completedDateStr = completedDate ? completedDate.toISOString().split('T')[0] : null;
    
    const laborCost = randInt(500, 5000) * 1000; // 500k - 5M
    const partsCost = randInt(500, 8000) * 1000; // 500k - 8M
    const totalCost = laborCost + partsCost;
    
    const nextServiceDate = new Date();
    nextServiceDate.setDate(nextServiceDate.getDate() + randInt(15, 90));
    const nextServiceDateStr = nextServiceDate.toISOString().split('T')[0];
    
    insertMaintenance.run(
        id,
        `BD-${String(i).padStart(4, '0')}`,
        randItem(vehicleIds),
        randItem(maintTypes),
        `${randItem(maintTypes)} - Công ty: ${randItem(garages)}`,
        scheduledDateStr,
        startedDateStr,
        completedDateStr,
        randInt(5000, 150000), // odometer
        randInt(5000, 10000), // next_service_km
        nextServiceDateStr,
        laborCost,
        partsCost,
        totalCost,
        randItem(garages),
        status,
        `Người phục vụ: ${['Anh Hùng', 'Anh Tuấn', 'Anh Minh', 'Anh Dũng'][randInt(0, 3)]}. Note: Kiểm tra kỹ lưỡng, sữa chữa toàn bộ hệ thống.`
    );
}

console.log('✅ Seeding Complete (Localized VN)!');
console.log(`📊 Stats: ${users.length} Users, 15 Vehicles, 15 Drivers, 12 Routes, 10 Customers, 50+ Trips, 150 Expenses, 40 Maintenance Orders.`);
