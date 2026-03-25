# BUSINESS RULES - FLEETPRO DESKTOP (SAVACO)

Tài liệu hướng dẫn các quy tắc nghiệp vụ (Business Rules) được áp dụng trong ứng dụng FleetPro Desktop. Các quy tắc này được rào cứng tại tầng Domain và Service để đảm bảo toàn vẹn dữ liệu.

## 1. Status Machine (Máy Trạng Thái)

Hệ thống áp dụng cơ chế "Forward-only" (Chỉ tiến không lùi) cho các trạng thái quan trọng.

### 1.1 Chuyến Đi (Trips)
Lộ trình chuẩn: `Nháp (draft) -> Xác nhận (confirmed) -> Điều phối (dispatched) -> Đang chạy (in_progress) -> Hoàn thành (completed) -> Khóa sổ (closed)`

| Từ | Sang | Ghi chú |
|----|------|---------|
| draft | confirmed, cancelled | Xác nhận đơn |
| confirmed | dispatched, cancelled | Điều phối xe & tài xế |
| dispatched | in_progress, cancelled | Xe đã xuất phát |
| in_progress | completed, cancelled | Giao hàng xong |
| completed | closed | Khóa sổ tài chính |
| * | cancelled | Hủy (trừ completed/closed) |
| completed | draft (❌) | **CHẶN**: Không quay ngược |
| closed | * (❌) | **CHẶN**: Trạng thái cuối (Terminal) |

### 1.2 Chi Phí (Expenses)
Lộ trình: `Nháp -> Xác nhận` hoặc `Nháp -> Hủy`
- **Xác nhận**: Một khi đã xác nhận, chi phí không thể sửa đổi (trừ khi có quyền Admin).

### 1.3 Bảo Trì (Maintenance)
Lộ trình: `Đã lên lịch (scheduled) -> Đang thực hiện (in_progress) -> Hoàn thành (completed)`
- **Hoàn thành**: Trạng thái cuối, yêu cầu bắt buộc có chi phí > 0.

---

## 2. Validation Rules (Ràng buộc dữ liệu)

### 2.1 Ngày Tháng (Date Logistics)
- **Sắp xếp**: Ngày kết thúc >= Ngày bắt đầu.
- **Giới hạn**: 2000 <= Năm <= 2030 (tránh lỗi nhập liệu cực đoan).
- **Hành trình**: Thời gian đến thực tế >= Thời gian đi thực tế.

### 2.2 Số Liệu & Odometer (Metrics)
- **Số ODO**: Không được âm. ODO kết thúc >= ODO bắt đầu.
- **Tải trọng**: Phải là số dương (> 0).
- **Tiền tệ**: Doanh thu chuyến đi > 0 khi xác nhận. Chi phí bảo trì hoàn thành > 0.

---

## 3. Conflict Check (Chống Trùng Lịch)

Hệ thống kiểm tra sự trùng lặp (Overlap) của nguồn lực trong các trạng thái: `confirmed`, `dispatched`, `in_progress`.

| Nguồn lực | Quy tắc |
|-----------|---------|
| **Xe (Vehicle)** | Một xe không thể gán cho 2 chuyến đi trùng thời gian. |
| **Tài xế (Driver)**| Một tài xế không thể lái 2 xe/chuyến đi cùng lúc. |
| **Trạng thái** | Chỉ xe/tài xế "Đang hoạt động" (Active) mới được gán chuyến. |

---

## 4. Quyền Ghi Đè (Admin Override)

Chỉ người dùng có vai trò `admin` mới có thể can thiệp vào các trạng thái cuối:
- **Yêu cầu**: Phải nhập lý do (Reason) >= 10 ký tự.
- **Lưu vết**: Mọi hành động ghi đè đều được ghi vào `audit_logs` (Bảng nhật ký hệ thống).

---

## 5. Định dạng mã (Prefix Format)

| Đối tượng | Định dạng | Ví dụ |
|-----------|-----------|-------|
| Xe | XE + 5 digits | XE00012 |
| Tài xế | TX + 5 digits | TX00034 |
| Khách hàng | KH + 5 digits | KH00120 |
| Tuyến đường | TD + 5 digits | TD00008 |
| Chuyến đi | CD + YYMM + 4 digits | CD26020001 |
| Chi phí | CP + YYMM + 4 digits | CP26020001 |
| Bảo trì | BT + YYMM + 4 digits | BT26020001 |
