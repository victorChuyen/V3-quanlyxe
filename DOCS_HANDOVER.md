# 📝 HƯỚNG DẪN CÀI ĐẶT & SỬ DỤNG - FLEETPRO V3 (Bản Chính Thức)

Chào mừng bạn đến với **FleetPro V3** - Phiên bản nâng cấp toàn diện về chống thất thoát và quản trị vận tải chuyên nghiệp.

## 1. HƯỚNG DẪN CÀI ĐẶT (BẢN PORTABLE)
Phiên bản mới được đóng gói theo dạng **Portable (Chạy ngay không cần cài đặt phức tạp)** để đảm bảo dữ liệu luôn đi kèm với file chạy, giúp chủ doanh nghiệp dễ dàng copy sang máy khác hoặc sao lưu toàn bộ.

1. **Chuẩn bị thư mục:** Tạo một thư mục riêng biệt trên ổ đĩa (Ví dụ: `D:\PhanMemQuanLyXe`).
2. **Copy File Chạy:** Copy file `FleetPro V3-1.0.1.exe` vừa được bàn giao vào thư mục vừa tạo.
3. **Khởi động:** Bấm đúp chuột vào file `.exe` để chạy phần mềm.
4. **Cấu trúc Dữ liệu:** 
   Ngay khi chạy lần đầu, phần mềm sẽ tự tạo ra một thư mục `data` nằm **NGAY BÊN CẠNH** file `.exe`. Mọi dữ liệu (hóa đơn, chuyến, chi phí) sẽ được lưu trong file `data/fleetpro.sqlite`.
   **Lưu ý:** Tuyệt đối không xóa thư mục `data` này để tránh mất dữ liệu.

## 2. QUYỀN TRUY CẬP HỆ THỐNG
Dữ liệu mẫu (Demo Data) đã được nạp sẵn để bạn trải nghiệm luồng làm việc thực tế.
- **Tài khoản Admin (Toàn quyền):** `admin@savaco.com` / Mật khẩu: `Admin@123`
- **Tài khoản Quản lý:** `quanly@savaco.com` / Mật khẩu: `User@123`
- **Tài khoản Kế toán:** `ketoan@savaco.com` / Mật khẩu: `User@123`

## 3. CÁC TÍNH NĂNG CHỐNG THẤT THOÁT MỚI (V3)
Bản V3 tập trung mạnh vào việc bảo vệ rủi ro tài chính cho Chủ doanh nghiệp thông qua các "Chốt chặn" (Safeguards) tự động:

- **Giám sát Tiền Nhiên Liệu & Cầu Đường:**
  - Phần mềm tự động đối chiếu Chi phí Nhiên Liệu và Phí BOT thực tế so với **Định mức chuẩn của Tuyến Đường**.
  - Nếu chi phí vượt định mức quá 20%, hệ thống sẽ **Chặn Khóa Sổ** và báo lỗi "Thất thoát".
  - **Quyền Admin Ghi Đè:** Chỉ tài khoản Admin mới có quyền hiển thị nút "Xác nhận Bỏ qua" để cưỡng chế Khóa Sổ nếu có lý do chính đáng (kẹt xe, giá dầu tăng đột biến).
- **Tuyệt đối hóa Dữ Liệu Báo Cáo:**
  - Mọi khoản chi phí Nhiên liệu, Bảo trì, Cầu đường **bắt buộc** phải gán với 1 **Biển Số Xe**.
  - Mọi khoản chi phí Lương, Bốc xếp **bắt buộc** phải gán với 1 **Tài xế**.
  - Không thể "Khóa Sổ" hoặc "Xác nhận" nếu bỏ trống các trường này.
- **Bypass Dữ Liệu Đã Khóa (Quyền Admin):**
  - Chuyến Đi hoặc Chi Phí đã "Khóa" sẽ bị đóng băng đối với Kế toán và Điều phối.
  - **Duy nhất Admin** được phép click vào Chuyến Đi đã khóa để sửa lại Trạng thái và chỉnh sửa dữ liệu sai lệch.

## 4. CHIA SẺ MẠNG LAN
Nếu văn phòng có nhiều máy tính:
1. **Máy Chủ (Máy lưu file .exe + folder data):** Vào Cài đặt -> Mạng LAN -> Bật "LAN Server". Gửi Mã Token cho các máy khác. Đảm bảo Firewall trên Windows cho phép cổng 3000.
2. **Máy Trạm (Nhân viên viên khác):** Vào phần mềm -> Mạng LAN -> Chọn "LAN Client" -> Nhập đúng IP máy chủ và Token mã hóa. Dữ liệu sẽ đồng bộ Real-time.

---
*Mọi thắc mắc kỹ thuật hoặc nâng cấp riêng vui lòng liên hệ đội ngũ phát triển Antigravity.*
