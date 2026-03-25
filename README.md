# FleetPro Desktop (SAVACO APP)

## 🚀 Giới Thiệu
FleetPro Desktop là giải pháp quản lý vận tải chuyên nghiệp, được thiết kế theo triết lý "Offline First" kết hợp với sức mạnh AI. Ứng dụng giúp bạn quản lý đội xe, tài xế, chi phí và lợi nhuận một cách chính xác, bảo mật và hiệu quả.

## ✨ Tính Năng Nổi Bật
- **Hoạt động Offline**: Dữ liệu lưu trữ cục bộ, không phụ thuộc internet.
- **Quản lý Đa chiều**: Xe, Tài xế, Khách hàng, Tuyến đường, Bảo trì.
- **Báo cáo Tức thì**: Dashboard trực quan về Doanh thu, Lợi nhuận, Chi phí.
- **Cảnh báo Thông minh**: Tự động nhắc hạn đăng kiểm, bảo hiểm, bằng lái.
- **Trợ lý AI**: Hỏi đáp số liệu bằng ngôn ngữ tự nhiên (cần Internet).
- **Chế độ LAN**: Kết nối nhiều máy tính trong cùng mạng nội bộ (Mới).

## 🛠️ Cài Đặt và Sử Dụng

### Yêu cầu hệ thống
- Windows 10/11 (64-bit)
- RAM: 4GB trở lên
- Ổ cứng: Trống ít nhất 500MB

### Cài đặt
1. Tải file cài đặt `SAVACO APP Setup 1.0.0.exe` (hoặc bản Portable).
2. Chạy file cài đặt và làm theo hướng dẫn.
3. Ứng dụng sẽ tự động khởi động sau khi cài xong.

## 🌐 Hướng Dẫn Cấu Hình LAN (Nhiều Máy)

Ứng dụng hỗ trợ mô hình **1 Máy Chủ (Server) - Nhiều Máy Trạm (Client)** để chia sẻ dữ liệu.

### Bước 1: Cấu hình Máy Chủ (Server)
Máy tính này sẽ lưu trữ dữ liệu chính.
1. Mở ứng dụng, vào **Cài Đặt** > **Kết Nối LAN**.
2. Chọn chế độ: **LAN Server (Máy chủ)**.
3. Ghi lại **Cổng Server** (Mặc định: 3000) và **Mã Bảo Mật**.
4. Nhấn **Lưu Cấu Hình**.
5. *Lưu ý: Bạn cần biết địa chỉ IP của máy này trong mạng LAN (VD: 192.168.1.10) để cung cấp cho máy trạm.*

### Bước 2: Cấu hình Máy Trạm (Client)
Các máy tính khác kết nối vào máy chủ để xem/nhập liệu.
1. Mở ứng dụng, vào **Cài Đặt** > **Kết Nối LAN**.
2. Chọn chế độ: **LAN Client (Máy trạm)**.
3. Nhập **Địa chỉ IP Server** (IP của máy ở Bước 1).
4. Nhập **Cổng** và **Mã Bảo Mật** giống máy chủ.
5. Nhấn **Kiểm Tra Kết Nối**. Nếu thành công (Hiện dấu tích xanh), nhấn **Lưu Cấu Hình**.

## ⚠️ Lưu Ý Quan Trọng
- **Firewall**: Đảm bảo Tường lửa (Windows Firewall) trên máy chủ cho phép ứng dụng đi qua cổng 3000 (hoặc cổng bạn chọn).
- **Mạng**: Các máy phải cùng kết nối một mạng Wifi hoặc dây LAN.
- **Dữ liệu**: Hãy thường xuyên Sao lưu dữ liệu (trong phần Cài đặt > Dữ liệu) để tránh rủi ro mất mát.

---
© 2026 FleetPro Team. All rights reserved.
