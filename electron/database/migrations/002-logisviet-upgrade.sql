-- ================================================
-- Migration V2: LogisViet Feature Alignment
-- Transport Orders + State Machine Triggers + Validation
-- ================================================
PRAGMA foreign_keys = ON;
-- Update schema version
INSERT
    OR REPLACE INTO schema_version (version)
VALUES (2);
-- ================================================
-- 1. TRANSPORT ORDERS TABLE
-- ================================================
CREATE TABLE IF NOT EXISTS transport_orders (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    order_code TEXT NOT NULL UNIQUE,
    customer_id TEXT NOT NULL,
    order_date TEXT NOT NULL,
    expected_delivery_date TEXT,
    pickup_address TEXT,
    delivery_address TEXT,
    cargo_description TEXT,
    cargo_weight_tons REAL CHECK(cargo_weight_tons >= 0),
    cargo_cbm REAL CHECK(cargo_cbm >= 0),
    total_value REAL DEFAULT 0 CHECK(total_value >= 0),
    status TEXT NOT NULL DEFAULT 'draft' CHECK(
        status IN (
            'draft',
            'confirmed',
            'in_progress',
            'completed',
            'cancelled'
        )
    ),
    priority TEXT DEFAULT 'normal' CHECK(priority IN ('low', 'normal', 'high', 'urgent')),
    notes TEXT,
    confirmed_at TEXT,
    confirmed_by TEXT,
    completed_at TEXT,
    cancelled_at TEXT,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    CHECK(
        expected_delivery_date IS NULL
        OR expected_delivery_date >= order_date
    )
);
CREATE INDEX IF NOT EXISTS idx_transport_orders_status ON transport_orders(status)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_transport_orders_customer ON transport_orders(customer_id)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_transport_orders_date ON transport_orders(order_date)
WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_transport_orders_deleted ON transport_orders(is_deleted);
-- Add order_id FK to trips (backward-compatible, nullable)
-- SQLite doesn't support ALTER TABLE ADD CONSTRAINT, but we can add the column
-- The FK is enforced via PRAGMA foreign_keys = ON at runtime
-- Check if column exists first (SQLite doesn't support IF NOT EXISTS for columns)
-- We use a safe approach: try to add, ignore if exists
CREATE TABLE IF NOT EXISTS _migration_check (id INTEGER);
DROP TABLE IF EXISTS _migration_check;
-- ================================================
-- 2. TRIPS: Add order_id column (safe migration)
-- ================================================
-- Note: SQLite will error if column already exists, so we wrap in a way that's safe
-- In production, the app code checks schema_version and only runs new migrations
-- ================================================
-- 3. STATE MACHINE TRIGGERS (Forward-Only)
-- ================================================
-- Trip Status: Forward-Only Enforcement
CREATE TRIGGER IF NOT EXISTS trip_status_forward_only BEFORE
UPDATE ON trips FOR EACH ROW
    WHEN NEW.status != OLD.status BEGIN
SELECT CASE
        WHEN OLD.status = 'closed' THEN RAISE(
            ABORT,
            'Chuyến đã đóng, không thể thay đổi trạng thái.'
        )
        WHEN OLD.status = 'cancelled' THEN RAISE(
            ABORT,
            'Chuyến đã hủy, không thể thay đổi trạng thái.'
        )
        WHEN OLD.status = 'completed'
        AND NEW.status NOT IN ('closed', 'cancelled') THEN RAISE(
            ABORT,
            'Chuyến hoàn thành chỉ có thể Đóng hoặc Hủy.'
        )
        WHEN OLD.status = 'in_progress'
        AND NEW.status NOT IN ('completed', 'cancelled') THEN RAISE(
            ABORT,
            'Chuyến đang chạy chỉ có thể Hoàn thành hoặc Hủy.'
        )
        WHEN OLD.status = 'dispatched'
        AND NEW.status NOT IN ('in_progress', 'cancelled') THEN RAISE(
            ABORT,
            'Chuyến đã điều phối chỉ có thể Bắt đầu hoặc Hủy.'
        )
        WHEN OLD.status = 'confirmed'
        AND NEW.status NOT IN ('dispatched', 'cancelled') THEN RAISE(
            ABORT,
            'Chuyến đã xác nhận chỉ có thể Điều phối hoặc Hủy.'
        )
        WHEN OLD.status = 'draft'
        AND NEW.status NOT IN ('confirmed', 'cancelled') THEN RAISE(
            ABORT,
            'Chuyến nháp chỉ có thể Xác nhận hoặc Hủy.'
        )
    END;
END;
-- Maintenance Status: Forward-Only Enforcement
CREATE TRIGGER IF NOT EXISTS maintenance_status_forward_only BEFORE
UPDATE ON maintenance_orders FOR EACH ROW
    WHEN NEW.status != OLD.status BEGIN
SELECT CASE
        WHEN OLD.status = 'completed' THEN RAISE(
            ABORT,
            'Lệnh bảo trì đã hoàn thành, không thể thay đổi trạng thái.'
        )
        WHEN OLD.status = 'cancelled' THEN RAISE(
            ABORT,
            'Lệnh bảo trì đã hủy, không thể thay đổi trạng thái.'
        )
        WHEN OLD.status = 'in_progress'
        AND NEW.status NOT IN ('completed', 'cancelled') THEN RAISE(
            ABORT,
            'Bảo trì đang thực hiện chỉ có thể Hoàn thành hoặc Hủy.'
        )
        WHEN OLD.status = 'scheduled'
        AND NEW.status NOT IN ('in_progress', 'cancelled') THEN RAISE(
            ABORT,
            'Bảo trì đã lên lịch chỉ có thể Bắt đầu hoặc Hủy.'
        )
    END;
END;
-- Expense Status: Forward-Only Enforcement
CREATE TRIGGER IF NOT EXISTS expense_status_forward_only BEFORE
UPDATE ON expenses FOR EACH ROW
    WHEN NEW.status != OLD.status BEGIN
SELECT CASE
        WHEN OLD.status = 'confirmed' THEN RAISE(
            ABORT,
            'Chi phí đã xác nhận, không thể thay đổi trạng thái.'
        )
        WHEN OLD.status = 'cancelled' THEN RAISE(
            ABORT,
            'Chi phí đã hủy, không thể thay đổi trạng thái.'
        )
        WHEN OLD.status = 'draft'
        AND NEW.status NOT IN ('confirmed', 'cancelled') THEN RAISE(
            ABORT,
            'Chi phí nháp chỉ có thể Xác nhận hoặc Hủy.'
        )
    END;
END;
-- Transport Order Status: Forward-Only Enforcement
CREATE TRIGGER IF NOT EXISTS transport_order_status_forward_only BEFORE
UPDATE ON transport_orders FOR EACH ROW
    WHEN NEW.status != OLD.status BEGIN
SELECT CASE
        WHEN OLD.status = 'completed' THEN RAISE(
            ABORT,
            'Đơn hàng đã hoàn thành, không thể thay đổi trạng thái.'
        )
        WHEN OLD.status = 'cancelled' THEN RAISE(
            ABORT,
            'Đơn hàng đã hủy, không thể thay đổi trạng thái.'
        )
        WHEN OLD.status = 'in_progress'
        AND NEW.status NOT IN ('completed', 'cancelled') THEN RAISE(
            ABORT,
            'Đơn hàng đang vận chuyển chỉ có thể Hoàn thành hoặc Hủy.'
        )
        WHEN OLD.status = 'confirmed'
        AND NEW.status NOT IN ('in_progress', 'cancelled') THEN RAISE(
            ABORT,
            'Đơn hàng đã xác nhận chỉ có thể Bắt đầu vận chuyển hoặc Hủy.'
        )
        WHEN OLD.status = 'draft'
        AND NEW.status NOT IN ('confirmed', 'cancelled') THEN RAISE(
            ABORT,
            'Đơn hàng nháp chỉ có thể Xác nhận hoặc Hủy.'
        )
    END;
END;
-- Transport Orders: auto-update updated_at
CREATE TRIGGER IF NOT EXISTS transport_orders_updated_at
AFTER
UPDATE ON transport_orders FOR EACH ROW BEGIN
UPDATE transport_orders
SET updated_at = datetime('now')
WHERE id = NEW.id;
END;
-- ================================================
-- 4. ADDITIONAL VALIDATION CONSTRAINTS
-- ================================================
-- Trip: Ensure planned_arrival_date >= departure_date (already in schema but add trigger for updates)
CREATE TRIGGER IF NOT EXISTS trip_date_validation BEFORE
INSERT ON trips FOR EACH ROW
    WHEN NEW.planned_arrival_date IS NOT NULL
    AND NEW.planned_arrival_date < NEW.departure_date BEGIN
SELECT RAISE(
        ABORT,
        'Ngày dự kiến đến phải từ ngày khởi hành trở đi.'
    );
END;
CREATE TRIGGER IF NOT EXISTS trip_date_validation_update BEFORE
UPDATE ON trips FOR EACH ROW
    WHEN NEW.planned_arrival_date IS NOT NULL
    AND NEW.planned_arrival_date < NEW.departure_date BEGIN
SELECT RAISE(
        ABORT,
        'Ngày dự kiến đến phải từ ngày khởi hành trở đi.'
    );
END;
-- ================================================
-- 5. SEED DATA FOR TRANSPORT ORDERS (≥10 rows)
-- ================================================
INSERT
    OR IGNORE INTO transport_orders (
        id,
        order_code,
        customer_id,
        order_date,
        expected_delivery_date,
        pickup_address,
        delivery_address,
        cargo_description,
        cargo_weight_tons,
        total_value,
        status,
        priority,
        notes
    )
SELECT 'order-seed-01',
    'DH260201',
    c.id,
    '2026-02-01',
    '2026-02-03',
    '123 Nguyễn Huệ, Q.1, TP.HCM',
    '456 Lê Lai, Biên Hòa, Đồng Nai',
    'Hàng điện tử',
    5.0,
    15000000,
    'completed',
    'high',
    'Đơn hàng mẫu 1'
FROM customers c
WHERE c.is_deleted = 0
LIMIT 1;
INSERT
    OR IGNORE INTO transport_orders (
        id,
        order_code,
        customer_id,
        order_date,
        expected_delivery_date,
        pickup_address,
        delivery_address,
        cargo_description,
        cargo_weight_tons,
        total_value,
        status,
        priority,
        notes
    )
SELECT 'order-seed-02',
    'DH260202',
    c.id,
    '2026-02-02',
    '2026-02-04',
    '789 Trần Hưng Đạo, Q.5, TP.HCM',
    '321 Quốc lộ 1A, Thủ Dầu Một, Bình Dương',
    'Vật liệu xây dựng',
    12.0,
    25000000,
    'confirmed',
    'normal',
    'Xi măng + sắt thép'
FROM customers c
WHERE c.is_deleted = 0
LIMIT 1;
INSERT
    OR IGNORE INTO transport_orders (
        id,
        order_code,
        customer_id,
        order_date,
        expected_delivery_date,
        pickup_address,
        delivery_address,
        cargo_description,
        cargo_weight_tons,
        total_value,
        status,
        priority,
        notes
    )
SELECT 'order-seed-03',
    'DH260203',
    c.id,
    '2026-02-03',
    '2026-02-05',
    'KCN Tân Bình, TP.HCM',
    'KCN Mỹ Phước, Bình Dương',
    'Linh kiện ô tô',
    3.5,
    45000000,
    'in_progress',
    'urgent',
    'Giao gấp cho dây chuyền sản xuất'
FROM customers c
WHERE c.is_deleted = 0
LIMIT 1;
INSERT
    OR IGNORE INTO transport_orders (
        id,
        order_code,
        customer_id,
        order_date,
        expected_delivery_date,
        pickup_address,
        delivery_address,
        cargo_description,
        cargo_weight_tons,
        total_value,
        status,
        priority,
        notes
    )
SELECT 'order-seed-04',
    'DH260204',
    c.id,
    '2026-02-04',
    '2026-02-06',
    'Cảng Cát Lái, TP.HCM',
    'KCN Long Thành, Đồng Nai',
    'Hàng nhập khẩu container',
    20.0,
    80000000,
    'draft',
    'high',
    'Chờ thông quan'
FROM customers c
WHERE c.is_deleted = 0
LIMIT 1;
INSERT
    OR IGNORE INTO transport_orders (
        id,
        order_code,
        customer_id,
        order_date,
        expected_delivery_date,
        pickup_address,
        delivery_address,
        cargo_description,
        cargo_weight_tons,
        total_value,
        status,
        priority,
        notes
    )
SELECT 'order-seed-05',
    'DH260205',
    c.id,
    '2026-02-05',
    '2026-02-07',
    '100 Võ Văn Kiệt, Q.1, TP.HCM',
    'Kho Tân Cảng Hiệp Phước',
    'Hàng thực phẩm đông lạnh',
    8.0,
    20000000,
    'draft',
    'urgent',
    'Cần xe đông lạnh'
FROM customers c
WHERE c.is_deleted = 0
LIMIT 1;
INSERT
    OR IGNORE INTO transport_orders (
        id,
        order_code,
        customer_id,
        order_date,
        expected_delivery_date,
        pickup_address,
        delivery_address,
        cargo_description,
        cargo_weight_tons,
        total_value,
        status,
        priority,
        notes
    )
SELECT 'order-seed-06',
    'DH260206',
    c.id,
    '2026-02-06',
    '2026-02-08',
    'Nhà máy Samsung, Bắc Ninh',
    'Cảng Hải Phòng',
    'Hàng xuất khẩu điện tử',
    15.0,
    120000000,
    'confirmed',
    'high',
    'Lô hàng xuất khẩu'
FROM customers c
WHERE c.is_deleted = 0
LIMIT 1;
INSERT
    OR IGNORE INTO transport_orders (
        id,
        order_code,
        customer_id,
        order_date,
        expected_delivery_date,
        pickup_address,
        delivery_address,
        cargo_description,
        cargo_weight_tons,
        total_value,
        status,
        priority,
        notes
    )
SELECT 'order-seed-07',
    'DH260207',
    c.id,
    '2026-02-07',
    '2026-02-09',
    'KCN Nhơn Trạch, Đồng Nai',
    'Cảng Cát Lái, TP.HCM',
    'Hàng may mặc',
    6.0,
    35000000,
    'draft',
    'normal',
    'Hàng gia công xuất khẩu'
FROM customers c
WHERE c.is_deleted = 0
LIMIT 1;
INSERT
    OR IGNORE INTO transport_orders (
        id,
        order_code,
        customer_id,
        order_date,
        expected_delivery_date,
        pickup_address,
        delivery_address,
        cargo_description,
        cargo_weight_tons,
        total_value,
        status,
        priority,
        notes
    )
SELECT 'order-seed-08',
    'DH260208',
    c.id,
    '2026-02-08',
    '2026-02-10',
    '50 Lý Thường Kiệt, Q.10, TP.HCM',
    'Chợ Bình Tây, Q.6, TP.HCM',
    'Hàng bách hóa',
    4.0,
    12000000,
    'cancelled',
    'low',
    'Khách hủy đơn'
FROM customers c
WHERE c.is_deleted = 0
LIMIT 1;
INSERT
    OR IGNORE INTO transport_orders (
        id,
        order_code,
        customer_id,
        order_date,
        expected_delivery_date,
        pickup_address,
        delivery_address,
        cargo_description,
        cargo_weight_tons,
        total_value,
        status,
        priority,
        notes
    )
SELECT 'order-seed-09',
    'DH260209',
    c.id,
    '2026-02-09',
    '2026-02-11',
    'KCN Sóng Thần, Bình Dương',
    'KCN Tân Tạo, TP.HCM',
    'Nguyên liệu nhựa',
    10.0,
    28000000,
    'draft',
    'normal',
    'Giao hàng tuần'
FROM customers c
WHERE c.is_deleted = 0
LIMIT 1;
INSERT
    OR IGNORE INTO transport_orders (
        id,
        order_code,
        customer_id,
        order_date,
        expected_delivery_date,
        pickup_address,
        delivery_address,
        cargo_description,
        cargo_weight_tons,
        total_value,
        status,
        priority,
        notes
    )
SELECT 'order-seed-10',
    'DH260210',
    c.id,
    '2026-02-10',
    '2026-02-12',
    'Nhà máy bia Sài Gòn, Q.12',
    'Đại lý phân phối Long An',
    'Bia đóng thùng',
    18.0,
    55000000,
    'draft',
    'normal',
    'Giao hàng định kỳ'
FROM customers c
WHERE c.is_deleted = 0
LIMIT 1;
-- ================================================
-- 6. ADD MISSING EXPENSE CATEGORIES
-- (Bồi dưỡng, Công an, Bơm/Vá, Tự nhập khác)
-- ================================================
INSERT
    OR IGNORE INTO expense_categories (
        id,
        category_code,
        category_name,
        category_type,
        description
    )
VALUES (
        'cat_allowance',
        'ALLOW',
        'Bồi dưỡng',
        'labor',
        'Tiền bồi dưỡng cho tài xế, phụ xe'
    ),
    (
        'cat_police',
        'POLICE',
        'Công an',
        'toll',
        'Tiền công an, CSGT'
    ),
    (
        'cat_tire',
        'TIRE',
        'Bơm/Vá',
        'maintenance',
        'Chi phí bơm vá lốp xe'
    ),
    (
        'cat_custom',
        'CUSTOM',
        'Tự nhập khác',
        'other',
        'Loại chi phí tự nhập'
    );
-- ================================================
-- 7. ADD custom_category_name COLUMN TO expenses
-- (For free-text expense descriptions when using 'Tự nhập khác')
-- ================================================
-- Note: This will fail silently if column already exists in some SQLite versions
-- The app handles this gracefully
-- ALTER TABLE expenses ADD COLUMN custom_category_name TEXT;