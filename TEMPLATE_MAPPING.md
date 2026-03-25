# Template Mapping - Import Excel Templates

Mapping giữa cột tiếng Việt trong template Excel và cột trong database.

## Code Prefix Convention (VN) - Cập nhật 2026-02-07

| Entity | Prefix | Format | Length | Example |
|--------|--------|--------|--------|---------|
| Vehicle | XE | XE + 5 digits | 7 | `XE00012` |
| Driver | TX | TX + 5 digits | 7 | `TX00034` |
| Customer | KH | KH + 5 digits | 7 | `KH00120` |
| Route | TD | TD + 5 digits | 7 | `TD00008` |
| Trip | CD | CD + YYMM + 4 digits | 10 | `CD26020001` |
| Revenue | DT | DT + YYMM + 4 digits | 10 | `DT26020001` |
| Expense | CP | CP + YYMM + 4 digits | 10 | `CP26020001` |
| Maintenance | BT | BT + YYMM + 4 digits | 10 | `BT26020001` |

---

## vehicles.xlsx

| Vietnamese Header | Database Column | Required | Notes |
|-------------------|-----------------|----------|-------|
| Mã xe | vehicle_code | ✅ | Auto-gen: XE00XXX (length=7) |
| Biển số | license_plate | ✅ | VD: 51C-123.45 |
| Loại xe | vehicle_type | ✅ | Xe tải thùng, Xe container... |
| Hãng xe | brand | | Hino, Isuzu... |
| Model | model | | |
| Năm SX | year_manufactured | | |
| Tải trọng (tấn) | capacity_tons | | |
| Dung tích (m³) | capacity_cbm | | |
| Loại nhiên liệu | fuel_type | | Diesel, Xăng... |
| Trạng thái | status | | active, maintenance, inactive |

---

## drivers.xlsx

| Vietnamese Header | Database Column | Required | Notes |
|-------------------|-----------------|----------|-------|
| Mã tài xế | driver_code | ✅ | Auto-gen: TX00XXX (length=7) |
| Họ tên | full_name | ✅ | |
| Email | email | | |
| Điện thoại | phone | | |
| CMND/CCCD | id_card | | |
| Số GPLX | license_number | | |
| Hạng GPLX | license_class | | C, D, E, FC |
| Ngày hết hạn GPLX | license_expiry | | YYYY-MM-DD |
| Địa chỉ | address | | |
| Trạng thái | status | | active, on_leave, inactive |

---

## routes.xlsx (Tuyến Đường)

| Vietnamese Header | Database Column | Required | Notes |
|-------------------|-----------------|----------|-------|
| Mã tuyến | route_code | ✅ | Auto-gen: TD00XXX (length=7) |
| Tên tuyến | route_name | ✅ | |
| Điểm đi | origin | ✅ | |
| Điểm đến | destination | ✅ | |
| Khoảng cách (km) | distance_km | | |
| Thời gian (giờ) | estimated_duration_hours | | |
| Phí cầu đường | toll_cost | | VND |
| Cước chuẩn | standard_freight_rate | | VND |

---

## customers.xlsx (Khách Hàng)

| Vietnamese Header | Database Column | Required | Notes |
|-------------------|-----------------|----------|-------|
| Mã KH | customer_code | ✅ | Auto-gen: KH00XXX (length=7) |
| Tên khách hàng | customer_name | ✅ | |
| Mã số thuế | tax_code | | |
| Địa chỉ | address | | |
| Điện thoại | phone | | |
| Email | email | | |
| Người liên hệ | contact_person | | |
| Hạn thanh toán | payment_terms | | 30, 45, 60 ngày |
| Hạn mức tín dụng | credit_limit | | VND |

---

## trips.xlsx (Chuyến)

| Vietnamese Header | Database Column | Required | Notes |
|-------------------|-----------------|----------|-------|
| Mã chuyến | trip_code | ✅ | Auto-gen: CD2602XXXX (length=10) |
| Xe | vehicle_id | ✅ | Biển số xe |
| Tài xế | driver_id | ✅ | Mã tài xế |
| Tuyến | route_id | | Mã tuyến |
| Khách hàng | customer_id | | Mã KH |
| Ngày đi | departure_date | ✅ | YYYY-MM-DD |
| Cước vận chuyển | freight_revenue | | VND |
| Trạng thái | status | | draft, confirmed, completed... |

---

## expenses.xlsx (Chi Phí)

| Vietnamese Header | Database Column | Required | Notes |
|-------------------|-----------------|----------|-------|
| Mã chi phí | expense_code | ✅ | Auto-gen: CP2602XXXX (length=10) |
| Ngày chi | expense_date | ✅ | YYYY-MM-DD |
| Loại chi phí | category_id | ✅ | FUEL, TOLL, LOADING... |
| Chuyến | trip_id | | Mã chuyến |
| Xe | vehicle_id | | Biển số xe |
| Mô tả | description | ✅ | |
| Số tiền | amount | ✅ | VND |
| Trạng thái | status | | draft, confirmed |

---

## maintenance.xlsx (Bảo Trì)

| Vietnamese Header | Database Column | Required | Notes |
|-------------------|-----------------|----------|-------|
| Mã lệnh | order_code | ✅ | Auto-gen: BT2602XXXX (length=10) |
| Xe | vehicle_id | ✅ | Biển số xe |
| Loại bảo trì | maintenance_type | ✅ | Bảo dưỡng định kỳ... |
| Ngày dự kiến | scheduled_date | | YYYY-MM-DD |
| Chi phí công | labor_cost | | VND |
| Chi phí phụ tùng | parts_cost | | VND |
| Trạng thái | status | | scheduled, in_progress, completed |
