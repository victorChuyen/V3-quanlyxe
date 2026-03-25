/**
 * ENHANCED PRO SEED DATA WITH HISTORICAL COMPARISON
 * SAVACO LOGISTICS - Ninh Hòa, Khánh Hòa
 * 
 * Dữ liệu so sánh YoY (Year-over-Year):
 * - T1-T2/2025: Dữ liệu lịch sử để so sánh
 * - T11-T12/2025: Giai đoạn cao điểm cuối năm
 * - T1-T2/2026: Dữ liệu hiện tại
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
    db.pragma('journal_mode = WAL');
} catch (error) {
    console.error('Database error:', error);
    process.exit(1);
}

// Helpers
let seed = 12345;
function random() { const x = Math.sin(seed++) * 10000; return x - Math.floor(x); }
function randInt(min, max) { return Math.floor(random() * (max - min + 1)) + min; }
function randItem(arr) { return arr[randInt(0, arr.length - 1)]; }
function randDate(start, end) {
    return new Date(start.getTime() + random() * (end.getTime() - start.getTime())).toISOString().split('T')[0];
}
function randDateInMonth(year, month) {
    const daysInMonth = new Date(year, month, 0).getDate();
    const day = randInt(1, daysInMonth);
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

const lastNames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Huỳnh', 'Hoàng', 'Phan', 'Võ', 'Đặng', 'Bùi'];
const midNames = ['Văn', 'Thị', 'Minh', 'Hữu', 'Đức', 'Thanh', 'Ngọc', 'Quốc'];
const firstNames = ['An', 'Bình', 'Cường', 'Dũng', 'Hải', 'Hùng', 'Khanh', 'Minh', 'Nam', 'Phong', 'Sơn', 'Thành', 'Tuấn', 'Việt', 'Long'];
function randName() { return `${randItem(lastNames)} ${randItem(midNames)} ${randItem(firstNames)}`; }

function vnPlate(i) {
    const codes = ['79', '81', '78', '77', '75', '68', '47', '48', '49'];
    const p = codes[i % codes.length];
    const l = ['C', 'H', 'LD'][randInt(0, 2)];
    return `${p}${l}-${String(randInt(100, 999))}.${String(randInt(10, 99))}`;
}

// ==========================================
// DATA DEFINITIONS
// ==========================================

// ROUTES from Ninh Hòa
const routes = [
    { code: 'NH-TY', name: 'Ninh Hòa - Tuy Hòa', o: 'Ninh Hòa, Khánh Hòa', d: 'Tuy Hòa, Phú Yên', km: 100, h: 2, toll: 120000, rate: 3500000 },
    { code: 'NH-QN', name: 'Ninh Hòa - Quy Nhơn', o: 'Ninh Hòa, Khánh Hòa', d: 'Quy Nhơn, Bình Định', km: 220, h: 4, toll: 250000, rate: 6000000 },
    { code: 'NH-DN', name: 'Ninh Hòa - Đà Nẵng', o: 'Ninh Hòa, Khánh Hòa', d: 'Đà Nẵng', km: 480, h: 8, toll: 450000, rate: 12000000 },
    { code: 'NH-NT', name: 'Ninh Hòa - Nha Trang', o: 'Ninh Hòa, Khánh Hòa', d: 'Nha Trang, Khánh Hòa', km: 35, h: 0.5, toll: 0, rate: 1200000 },
    { code: 'NH-PR', name: 'Ninh Hòa - Phan Rang', o: 'Ninh Hòa, Khánh Hòa', d: 'Phan Rang, Ninh Thuận', km: 105, h: 2, toll: 100000, rate: 3500000 },
    { code: 'NH-PT', name: 'Ninh Hòa - Phan Thiết', o: 'Ninh Hòa, Khánh Hòa', d: 'Phan Thiết, Bình Thuận', km: 230, h: 4.5, toll: 200000, rate: 7000000 },
    { code: 'NH-DL', name: 'Ninh Hòa - Đà Lạt', o: 'Ninh Hòa, Khánh Hòa', d: 'Đà Lạt, Lâm Đồng', km: 145, h: 3.5, toll: 80000, rate: 4500000 },
    { code: 'NH-BMT', name: 'Ninh Hòa - Buôn Ma Thuột', o: 'Ninh Hòa, Khánh Hòa', d: 'Buôn Ma Thuột, Đắk Lắk', km: 190, h: 4, toll: 150000, rate: 6000000 },
    { code: 'NH-GN', name: 'Ninh Hòa - Gia Nghĩa', o: 'Ninh Hòa, Khánh Hòa', d: 'Gia Nghĩa, Đắk Nông', km: 250, h: 5.5, toll: 180000, rate: 7500000 },
    { code: 'NH-PL', name: 'Ninh Hòa - Pleiku', o: 'Ninh Hòa, Khánh Hòa', d: 'Pleiku, Gia Lai', km: 320, h: 6.5, toll: 280000, rate: 9000000 },
    { code: 'NH-KT', name: 'Ninh Hòa - Kon Tum', o: 'Ninh Hòa, Khánh Hòa', d: 'Kon Tum', km: 380, h: 7.5, toll: 350000, rate: 11000000 },
    { code: 'NH-SGN', name: 'Ninh Hòa - TP.HCM', o: 'Ninh Hòa, Khánh Hòa', d: 'Hồ Chí Minh', km: 450, h: 8, toll: 400000, rate: 12000000 },
    { code: 'NH-BD', name: 'Ninh Hòa - Bình Dương', o: 'Ninh Hòa, Khánh Hòa', d: 'Thủ Dầu Một, Bình Dương', km: 430, h: 7.5, toll: 380000, rate: 11500000 },
    { code: 'NH-DNI', name: 'Ninh Hòa - Đồng Nai', o: 'Ninh Hòa, Khánh Hòa', d: 'Biên Hòa, Đồng Nai', km: 410, h: 7, toll: 360000, rate: 11000000 },
    { code: 'NH-HUE', name: 'Ninh Hòa - Huế', o: 'Ninh Hòa, Khánh Hòa', d: 'Huế, Thừa Thiên Huế', km: 560, h: 9, toll: 500000, rate: 15000000 },
];

// Customers  
const customers = [
    { name: 'Công ty CP Cà Phê Trung Nguyên', short: 'Trung Nguyên', tax: '6001234567', city: 'Buôn Ma Thuột, Đắk Lắk' },
    { name: 'HTX Nông sản Đắk Nông', short: 'NS Đắk Nông', tax: '6501234567', city: 'Gia Nghĩa, Đắk Nông' },
    { name: 'Công ty TNHH Gỗ Gia Lai', short: 'Gỗ Gia Lai', tax: '6401234567', city: 'Pleiku, Gia Lai' },
    { name: 'Công ty CP XD Nha Trang', short: 'XD Nha Trang', tax: '7900123456', city: 'Nha Trang, Khánh Hòa' },
    { name: 'Công ty TNHH TM Khánh Hòa', short: 'TM Khánh Hòa', tax: '7900123457', city: 'Ninh Hòa, Khánh Hòa' },
    { name: 'Cảng Cam Ranh', short: 'Cảng CR', tax: '7900123458', city: 'Cam Ranh, Khánh Hòa' },
    { name: 'Công ty CP VLXD Bình Định', short: 'VLXD Bình Định', tax: '4900123456', city: 'Quy Nhơn, Bình Định' },
    { name: 'Siêu thị Co.opMart Đà Nẵng', short: 'CoopMart DN', tax: '4000123456', city: 'Đà Nẵng' },
    { name: 'Công ty CP Cao su Gia Lai', short: 'Cao su GL', tax: '6401234568', city: 'Pleiku, Gia Lai' },
    { name: 'Kho Vận Miền Trung', short: 'KVMT', tax: '4300123456', city: 'Quy Nhơn, Bình Định' },
    { name: 'Công ty TNHH Thủy sản Phú Yên', short: 'TS Phú Yên', tax: '4401234561', city: 'Tuy Hòa, Phú Yên' },
    { name: 'Công ty CP May Bình Thuận', short: 'May BT', tax: '3401234562', city: 'Phan Thiết, Bình Thuận' },
    { name: 'Công ty TNHH Nông nghiệp Ninh Thuận', short: 'NN Ninh Thuận', tax: '4501234563', city: 'Phan Rang, Ninh Thuận' },
    { name: 'Công ty CP Thép Miền Nam', short: 'Thép MN', tax: '0301234564', city: 'Biên Hòa, Đồng Nai' },
    { name: 'Tổng kho Logistics Bình Dương', short: 'Kho BD', tax: '3701234565', city: 'Thủ Dầu Một, Bình Dương' },
];

// Truck brands
const brands = [
    { brand: 'Hino', models: ['300 Series', '500 Series', '700 Series'] },
    { brand: 'Isuzu', models: ['QKR77HE4', 'NQR75ME4', 'FVM34WE4'] },
    { brand: 'Hyundai', models: ['New Mighty 110S', 'HD120', 'Xcient'] },
    { brand: 'Thaco', models: ['Ollin 700', 'Auman C160', 'Auman C240'] },
    { brand: 'Howo', models: ['A7', 'ZZ1257'] },
    { brand: 'Fuso', models: ['Canter 4.99', 'Fighter'] },
];

const vehicleTypes = ['Xe tải thùng kín', 'Xe tải thùng bạt', 'Xe container 20ft', 'Xe đông lạnh', 'Xe ben'];
const cargoTypes = ['Cà phê arabica', 'Hồ tiêu đen', 'Gạo ST25', 'Thủy sản đông lạnh', 'Vật liệu xây dựng', 'Nông sản', 'Cao su', 'Gỗ chế biến'];

console.log('🚀 SAVACO LOGISTICS - ENHANCED PRO SEED WITH HISTORICAL DATA');
console.log('📍 HQ: Ninh Hòa, Khánh Hòa');
console.log('📅 Data range: T1-T2/2025 + T11-T12/2025 + T1-T2/2026');
console.log('='.repeat(60));

try {
    db.prepare('PRAGMA foreign_keys = OFF').run();

    // Clear data
    ['expense_allocations', 'expenses', 'trips', 'maintenance_orders', 'transport_orders',
        'vehicles', 'drivers', 'routes', 'customers'].forEach(t => {
            try { db.prepare(`DELETE FROM ${t}`).run(); } catch (e) { }
        });

    db.prepare('PRAGMA foreign_keys = ON').run();

    // Important: category map
    const categoryMap = {
        fuel: 'cat_fuel',
        toll: 'cat_toll',
        loading: 'cat_loading',
        salary: 'cat_salary',
        maint: 'cat_maintenance',
        insurance: 'cat_insurance',
        other: 'cat_other'
    };

    // ========================================
    // 1. ROUTES
    // ========================================
    console.log('🛣️ Seeding Routes...');
    const routeIds = [];
    const routeStmt = db.prepare(`INSERT INTO routes (id, route_code, route_name, origin, destination, distance_km, estimated_duration_hours, toll_cost, standard_freight_rate, notes, is_deleted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`);

    routes.forEach((r, i) => {
        const id = `rt_${String(i + 1).padStart(3, '0')}`;
        routeIds.push(id);
        const routeCode = `TD${String(i + 1).padStart(4, '0')}`;
        routeStmt.run(id, routeCode, r.name, r.o, r.d, r.km, r.h, r.toll, r.rate, `Tuyến ${r.km < 200 ? 'ngắn' : 'dài'}`);
    });
    console.log(`  ✓ ${routes.length} routes`);

    // ========================================
    // 2. CUSTOMERS
    // ========================================
    console.log('🏢 Seeding Customers...');
    const customerIds = [];
    const custStmt = db.prepare(`INSERT INTO customers (id, customer_code, customer_name, short_name, tax_code, address, phone, email, contact_person, contact_phone, payment_terms, credit_limit, customer_type, notes, is_deleted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`);

    customers.forEach((c, i) => {
        const id = `cust_${String(i + 1).padStart(3, '0')}`;
        customerIds.push(id);
        custStmt.run(id, `KH${String(i + 1).padStart(4, '0')}`, c.name, c.short, c.tax,
            `${randInt(1, 200)} QL1A, ${c.city}`, `0${randInt(256, 259)}${randInt(1000000, 9999999)}`,
            `contact@${c.short.toLowerCase().replace(/\s/g, '')}.vn`, randName(),
            `09${randInt(10000000, 99999999)}`, randItem([15, 30, 45]), randInt(100, 500) * 1000000, 'business', 'Khách hàng VIP'
        );
    });
    console.log(`  ✓ ${customers.length} customers`);

    // ========================================
    // 3. VEHICLES
    // ========================================
    console.log('🚛 Seeding Vehicles...');
    const vehicleIds = [];
    const vehicleStmt = db.prepare(`INSERT INTO vehicles (id, vehicle_code, license_plate, vehicle_type, brand, model, year_manufactured, capacity_tons, capacity_cbm, fuel_type, fuel_consumption_per_100km, current_odometer, status, status_label, purchase_date, purchase_price, engine_number, chassis_number, usage_limit_years, insurance_purchase_date, insurance_expiry_date, insurance_cost, registration_cycle, registration_date, registration_expiry_date, registration_cost, current_location, notes, is_deleted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`);

    for (let i = 1; i <= 20; i++) {
        const id = `veh_${String(i).padStart(3, '0')}`;
        vehicleIds.push(id);
        const b = randItem(brands);
        const yearMfg = randInt(2019, 2024);
        const insDate = randDate(new Date('2025-06-01'), new Date('2026-02-01'));
        const insExp = new Date(insDate); insExp.setFullYear(insExp.getFullYear() + 1);
        const regExpDate = new Date(); regExpDate.setMonth(regExpDate.getMonth() + randInt(3, 12));

        vehicleStmt.run(id, `XE${String(i).padStart(4, '0')}`, vnPlate(i), randItem(vehicleTypes), b.brand, randItem(b.models),
            yearMfg, randInt(5, 25), randInt(15, 50), 'Diesel', randInt(18, 32), randInt(50000, 300000),
            i > 18 ? 'maintenance' : 'active', i > 18 ? 'Đang bảo trì' : 'Hoạt động',
            `${yearMfg}-${String(randInt(1, 12)).padStart(2, '0')}-${String(randInt(1, 28)).padStart(2, '0')}`,
            randInt(600, 2000) * 1000000, `ENG${randInt(100000, 999999)}`, `CHS${randInt(100000, 999999)}`, '25',
            insDate, insExp.toISOString().split('T')[0], randInt(12, 25) * 1000000, '6 tháng', insDate,
            regExpDate.toISOString().split('T')[0],
            randInt(2, 5) * 1000000, 'Bãi xe Ninh Hòa', 'Xe nhập khẩu'
        );
    }
    console.log(`  ✓ 20 vehicles`);

    // ========================================
    // 4. DRIVERS
    // ========================================
    console.log('👨‍✈️ Seeding Drivers...');
    const driverIds = [];
    const driverStmt = db.prepare(`INSERT INTO drivers (id, driver_code, full_name, email, tax_code, phone, id_card, license_number, license_class, license_expiry, address, date_of_birth, hire_date, base_salary, health_check_expiry, status, status_label, assigned_vehicle_id, notes, is_deleted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`);

    for (let i = 1; i <= 25; i++) {
        const id = `drv_${String(i).padStart(3, '0')}`;
        driverIds.push(id);
        const name = randName();
        driverStmt.run(id, `TX${String(i).padStart(4, '0')}`, name, `taixe${i}@savaco.vn`,
            String(randInt(7900000000, 7999999999)), `09${randInt(10000000, 99999999)}`,
            String(randInt(279100000000, 279999999999)), String(randInt(790000000000, 799999999999)),
            randItem(['C', 'D', 'E', 'FC']), randDate(new Date('2026-06-01'), new Date('2031-12-31')),
            `${randInt(1, 200)} Ninh Hòa, Khánh Hòa`, randDate(new Date('1978-01-01'), new Date('1998-12-31')),
            randDate(new Date('2020-01-01'), new Date('2024-06-30')), randInt(12, 18) * 1000000,
            randDate(new Date('2026-03-01'), new Date('2027-02-28')),
            i > 23 ? 'on_leave' : 'active', i > 23 ? 'Nghỉ phép' : 'Đang làm việc',
            i <= 18 ? vehicleIds[i - 1] : null, `Kinh nghiệm ${randInt(3, 15)} năm`
        );
    }
    console.log(`  ✓ 25 drivers`);

    // ========================================
    // 5. TRIPS - WITH HISTORICAL DATA
    // ========================================
    console.log('🚚 Seeding Trips (Historical + Current)...');

    const tripStmt = db.prepare(`INSERT INTO trips (id, trip_code, vehicle_id, driver_id, route_id, customer_id, departure_date, planned_arrival_date, actual_departure_time, actual_arrival_time, start_odometer, end_odometer, actual_distance_km, cargo_description, cargo_weight_tons, cargo_cbm, freight_revenue, additional_charges, total_revenue, status, notes, is_deleted, confirmed_at, closed_at, cancelled_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`);

    let tripCounter = 0;
    const tripIds = [];

    // Function to create trips for a specific period
    function createTripsForPeriod(year, month, count, periodLabel, growthFactor = 1) {
        console.log(`  📅 ${periodLabel}: ${count} chuyến...`);

        for (let i = 1; i <= count; i++) {
            tripCounter++;
            const id = `trip_${String(tripCounter).padStart(4, '0')}`;
            tripIds.push(id);

            const route = routes[(tripCounter - 1) % routes.length];
            const depDate = randDateInMonth(year, month);
            const depDateTime = new Date(depDate + 'T08:00:00');
            const arrDateTime = new Date(depDateTime.getTime() + (route.h + 24) * 3600000);

            // Revenue with growth factor (2026 higher than 2025)
            const baseRevenue = route.rate + randInt(-300000, 500000);
            const revenue = Math.round(baseRevenue * growthFactor);

            const startOdo = randInt(50000, 100000);
            const endOdo = startOdo + route.km;

            // Historical trips are all closed
            const status = 'closed';
            const confirmedAt = `${depDate} 07:00:00`;
            const actualDep = `${depDate} 08:00:00`;
            const actualArr = arrDateTime.toISOString().replace('T', ' ').slice(0, 19);
            const closedAt = actualArr;

            tripStmt.run(
                id, `CD${String(year).slice(-2)}${String(month).padStart(2, '0')}${String(i).padStart(3, '0')}`,
                randItem(vehicleIds), randItem(driverIds), routeIds[(tripCounter - 1) % routeIds.length], randItem(customerIds),
                depDate, arrDateTime.toISOString().split('T')[0], actualDep, actualArr,
                startOdo, endOdo, route.km, randItem(cargoTypes),
                randInt(5, 20), randInt(10, 40), revenue, randInt(0, 5) * 100000, revenue + randInt(0, 500000),
                status, `Chuyến ${route.name} - ${periodLabel}`, confirmedAt, closedAt, null
            );
        }
    }

    // ===== 2025 DATA (Full Year Historical) =====
    console.log('  📅 Generating 2025 Historical Data (12 months)...');
    for (let m = 1; m <= 12; m++) {
        // Grow trip count slightly each month (20 -> 45) -> Peak at year end
        const baseCount = 20 + m * 2;
        const count = randInt(baseCount - 2, baseCount + 2);
        const growthFactor = 0.9 + (m * 0.01); // Price increases slightly over year
        createTripsForPeriod(2025, m, count, `T${m}/2025`, growthFactor);
    }

    // ===== 2026 DATA (Current Year) =====
    console.log('  📅 Generating 2026 Data...');
    createTripsForPeriod(2026, 1, 45, 'T1/2026', 1.05);  // T1/2026 - Strong start

    // T2/2026 - Current month (mixed statuses)
    console.log('  📅 T2/2026 (current): Mixed statuses...');
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const today = new Date();

    const feb2026Statuses = ['closed', 'closed', 'closed', 'completed', 'completed',
        'in_progress', 'in_progress', 'confirmed', 'confirmed', 'draft'];

    for (let i = 1; i <= 25; i++) {
        tripCounter++;
        const id = `trip_${String(tripCounter).padStart(4, '0')}`;
        tripIds.push(id);

        const route = routes[(tripCounter - 1) % routes.length];
        const status = feb2026Statuses[(i - 1) % feb2026Statuses.length];

        let depDate;
        if (status === 'in_progress') {
            // In-progress: started 0-2 days ago
            const recentDate = new Date(today.getTime() - randInt(0, 2) * 86400000);
            depDate = recentDate.toISOString().split('T')[0];
        } else if (['draft', 'confirmed'].includes(status)) {
            // Future trips: next 1-7 days
            const futureDate = new Date(today.getTime() + randInt(1, 7) * 86400000);
            depDate = futureDate.toISOString().split('T')[0];
        } else {
            // Completed/closed: earlier in Feb
            depDate = randDateInMonth(2026, 2);
            if (new Date(depDate) > today) {
                depDate = randDate(new Date('2026-02-01'), today);
            }
        }

        const depDateTime = new Date(depDate + 'T08:00:00');
        const arrDateTime = new Date(depDateTime.getTime() + (route.h + 24) * 3600000);
        const revenue = Math.round((route.rate + randInt(-300000, 500000)) * 1.08); // 8% growth vs 2025

        const startOdo = randInt(50000, 100000);
        const endOdo = startOdo + route.km;

        let confirmedAt = null, closedAt = null, actualDep = null, actualArr = null;
        if (['confirmed', 'in_progress', 'completed', 'closed'].includes(status)) confirmedAt = `${depDate} 07:00:00`;
        if (['in_progress', 'completed', 'closed'].includes(status)) actualDep = `${depDate} 08:00:00`;
        if (['completed', 'closed'].includes(status)) actualArr = arrDateTime.toISOString().replace('T', ' ').slice(0, 19);
        if (status === 'closed') closedAt = arrDateTime.toISOString().replace('T', ' ').slice(0, 19);

        tripStmt.run(
            id, `CD2602${String(i).padStart(3, '0')}`,
            randItem(vehicleIds), randItem(driverIds), routeIds[(tripCounter - 1) % routeIds.length], randItem(customerIds),
            depDate, arrDateTime.toISOString().split('T')[0], actualDep, actualArr,
            startOdo, endOdo, route.km, randItem(cargoTypes),
            randInt(5, 20), randInt(10, 40), revenue, randInt(0, 5) * 100000, revenue + randInt(0, 500000),
            status, `Chuyến ${route.name}`, confirmedAt, closedAt, null
        );
    }

    console.log(`  ✓ Total: ${tripCounter} trips`);

    // ========================================
    // 6. EXPENSES - LINKED TO TRIPS BY PERIOD
    // ========================================
    console.log('💸 Seeding Expenses (Historical + Current)...');

    const expStmt = db.prepare(`INSERT INTO expenses (id, expense_code, expense_date, category_id, trip_id, vehicle_id, driver_id, description, amount, quantity, unit_price, document_number, vendor_name, status, confirmed_at, confirmed_by, notes, is_deleted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`);

    let expCount = 0;

    // Create expenses for each trip (fuel + toll)
    function createExpenseForTrip(tripId, year, month, isHistorical = true) {
        const tripData = db.prepare(`
            SELECT t.vehicle_id, t.departure_date, t.actual_distance_km, t.route_id, v.fuel_consumption_per_100km 
            FROM trips t 
            JOIN vehicles v ON t.vehicle_id = v.id 
            WHERE t.id = ?
        `).get(tripId);

        if (!tripData) return;

        const routeData = db.prepare('SELECT toll_cost, route_name FROM routes WHERE id = ?').get(tripData.route_id);

        // FUEL expense
        expCount++;
        const distance = tripData.actual_distance_km || 200;
        const consumption = tripData.fuel_consumption_per_100km || 25;
        const liters = Math.round((distance / 100) * consumption * (1 + (randInt(-10, 10) / 100)));
        const fuelPrice = year === 2025 ? 23500 : 24500; // Fuel price increase

        expStmt.run(
            `exp_fuel_${String(expCount).padStart(4, '0')}`,
            `CP${String(year).slice(-2)}${String(month).padStart(2, '0')}${String(expCount % 1000).padStart(3, '0')}`,
            tripData.departure_date,
            categoryMap.fuel,
            tripId, tripData.vehicle_id, null,
            `Dầu Diesel 0.05S - ${liters} lít (${distance}km)`,
            liters * fuelPrice, liters, fuelPrice,
            `HD-NL-${randInt(100000, 999999)}`,
            randItem(['Petrolimex', 'PV Oil', 'Shell', 'Saigon Petro']),
            'confirmed', new Date().toISOString(), 'admin', `Chi phí NL ${year}/${month}`
        );

        // TOLL expense (if route has toll)
        if (routeData?.toll_cost > 0) {
            expCount++;
            expStmt.run(
                `exp_toll_${String(expCount).padStart(4, '0')}`,
                `CP${String(year).slice(-2)}${String(month).padStart(2, '0')}${String(expCount % 1000).padStart(3, '0')}`,
                tripData.departure_date,
                categoryMap.toll,
                tripId, tripData.vehicle_id, null,
                `Phí cầu đường ${routeData.route_name}`,
                routeData.toll_cost, 1, routeData.toll_cost,
                `BOT-${randInt(10000, 99999)}`,
                randItem(['Trạm BOT Dầu Giây', 'Trạm BOT Long Thành', 'VietinBank Toll']),
                'confirmed', new Date().toISOString(), 'admin', `Phí cầu đường ${year}/${month}`
            );
        }
    }

    // Create expenses for all trips
    tripIds.forEach((tid, idx) => {
        const tripYear = tid.startsWith('trip_0') && idx < 140 ? 2025 : 2026;
        const tripMonth = idx < 25 ? 1 : idx < 55 ? 2 : idx < 95 ? 11 : idx < 140 ? 12 : idx < 175 ? 1 : 2;
        createExpenseForTrip(tid, tripYear, tripMonth);
    });

    // Monthly salary expenses
    console.log('  💰 Driver salaries...');
    // Salary for all months 2025 + 2026
    const salaryPeriods = [];
    for (let m = 1; m <= 12; m++) salaryPeriods.push({ year: 2025, month: m, label: `T${m}/2025` });
    salaryPeriods.push({ year: 2026, month: 1, label: 'T1/2026' });
    salaryPeriods.push({ year: 2026, month: 2, label: 'T2/2026' });

    salaryPeriods.forEach(period => {
        for (let i = 1; i <= 5; i++) {
            expCount++;
            const did = driverIds[(i - 1) % driverIds.length];
            const driverData = db.prepare('SELECT full_name, base_salary FROM drivers WHERE id = ?').get(did);
            const baseSalary = driverData?.base_salary || 15000000;
            const salary = period.year === 2025 ? baseSalary : Math.round(baseSalary * 1.05); // 5% raise in 2026

            expStmt.run(
                `exp_salary_${String(expCount).padStart(4, '0')}`,
                `CP${String(period.year).slice(-2)}${String(period.month).padStart(2, '0')}${String(expCount % 1000).padStart(3, '0')}`,
                randDateInMonth(period.year, period.month),
                categoryMap.salary,
                null, null, did,
                `Lương ${period.label} - ${driverData?.full_name || 'Tài xế'}`,
                salary, 1, salary,
                `SALARY-${period.label.replace('/', '-')}-${randInt(100, 999)}`,
                'Công ty SAVACO',
                'confirmed', new Date().toISOString(), 'admin', `Lương tháng ${period.label}`
            );
        }
    });

    console.log(`  ✓ Total: ${expCount} expenses`);

    // ========================================
    // 7. EXPENSE ALLOCATIONS (Common Costs)
    // ========================================
    console.log('🔗 Seeding Expense Allocations...');
    const allocStmt = db.prepare(`INSERT INTO expense_allocations (id, expense_id, trip_id, allocated_amount, allocation_percentage, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`);

    // Create some common expenses to allocate
    const commonExpenses = [];
    for (let m = 1; m <= 2; m++) { // Jan & Feb 2026 common costs
        expCount++;
        const expId = `exp_common_2026_${m}`;
        const amount = 50000000; // 50M/month common cost
        commonExpenses.push({ id: expId, amount, year: 2026, month: m });

        expStmt.run(
            expId, `CP26${String(m).padStart(2, '0')}${String(expCount % 1000).padStart(3, '0')}`,
            randDateInMonth(2026, m),
            categoryMap.maint, null, randItem(vehicleIds), null,
            `Chi phí bảo trì chung T${m}/2026`,
            amount, 1, amount, `INV-COMMON-${m}`, 'Garage Center',
            'confirmed', new Date().toISOString(), 'admin', 'Chi phí chờ phân bổ'
        );
    }

    // Allocate to recent trips (Feb 2026)
    const recentTrips = tripIds.filter(id => !id.startsWith('trip_0')); // Take late trips
    let allocCount = 0;

    // Allocate 2nd common expense to 10 random trips
    const allocTrips = recentTrips.slice(-10);
    const allocAmt = 5000000; // 5M per trip

    allocTrips.forEach((tid, i) => {
        allocCount++;
        allocStmt.run(
            `alloc_${allocCount}`, commonExpenses[1].id, tid,
            allocAmt, 10, 'Phân bổ bảo trì tháng 2', new Date().toISOString()
        );
    });
    console.log(`  ✓ Allocated common expenses to ${allocTrips.length} trips`);

    // ========================================
    // STATISTICS
    // ========================================
    console.log('\n' + '='.repeat(60));
    console.log('📊 SEED STATISTICS');
    console.log('='.repeat(60));

    ['routes', 'customers', 'vehicles', 'drivers', 'trips', 'expenses'].forEach(t => {
        const count = db.prepare(`SELECT COUNT(*) as c FROM ${t}`).get().c;
        console.log(`  ${t}: ${count} records`);
    });

    // Stats by period
    console.log('\n📅 TRIPS BY PERIOD:');
    const tripsByPeriod = db.prepare(`
        SELECT 
            substr(departure_date, 1, 7) as period,
            COUNT(*) as count,
            SUM(total_revenue) as revenue
        FROM trips 
        WHERE is_deleted = 0
        GROUP BY period
        ORDER BY period
    `).all();

    tripsByPeriod.forEach(p => {
        console.log(`  ${p.period}: ${p.count} chuyến, ${(p.revenue || 0).toLocaleString()}đ`);
    });

    // Expense categories
    console.log('\n📋 EXPENSE VERIFICATION:');
    const catCheck = db.prepare(`
        SELECT ec.category_name, COUNT(e.id) as cnt, SUM(e.amount) as total
        FROM expenses e 
        JOIN expense_categories ec ON e.category_id = ec.id 
        WHERE e.is_deleted = 0
        GROUP BY e.category_id
    `).all();
    catCheck.forEach(c => console.log(`  ${c.category_name}: ${c.cnt} phiếu = ${(c.total || 0).toLocaleString()}đ`));

    // YoY comparison
    console.log('\n📈 YoY COMPARISON (T1/2025 vs T1/2026):');
    const jan25 = db.prepare(`SELECT COUNT(*) as cnt, SUM(total_revenue) as rev FROM trips WHERE departure_date LIKE '2025-01%' AND is_deleted = 0`).get();
    const jan26 = db.prepare(`SELECT COUNT(*) as cnt, SUM(total_revenue) as rev FROM trips WHERE departure_date LIKE '2026-01%' AND is_deleted = 0`).get();

    const growth = jan25.rev > 0 ? ((jan26.rev - jan25.rev) / jan25.rev * 100) : 0;
    console.log(`  T1/2025: ${jan25.cnt} chuyến, ${(jan25.rev || 0).toLocaleString()}đ`);
    console.log(`  T1/2026: ${jan26.cnt} chuyến, ${(jan26.rev || 0).toLocaleString()}đ`);
    console.log(`  📈 Tăng trưởng: ${growth.toFixed(1)}%`);

    console.log('\n✅ ENHANCED PRO SEED SUCCESSFUL!');

} catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
} finally {
    db.close();
}
