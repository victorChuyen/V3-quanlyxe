# FleetPro Online (SAVACO APP)

## 🚀 Giới Thiệu
FleetPro Online là giải pháp quản lý vận tải chuyên nghiệp theo mô hình Google Sheets + Apps Script. Ứng dụng giúp bạn quản lý đội xe, tài xế, chi phí và lợi nhuận theo thời gian thực, đa thiết bị, dễ triển khai.

## ✨ Tính Năng Nổi Bật
- **Hoạt động Online**: Dữ liệu tập trung trên Google Sheets, truy cập mọi nơi.
- **Quản lý Đa chiều**: Xe, Tài xế, Khách hàng, Tuyến đường, Bảo trì.
- **Báo cáo Tức thì**: Dashboard trực quan về Doanh thu, Lợi nhuận, Chi phí.
- **Cảnh báo Thông minh**: Tự động nhắc hạn đăng kiểm, bảo hiểm, bằng lái.
- **Trợ lý AI**: Hỏi đáp số liệu bằng ngôn ngữ tự nhiên (cần Internet).
- **Đồng bộ Cloud**: Kết nối Apps Script Webhook + Service Account.

## 🛠️ Cài Đặt và Sử Dụng

### Yêu cầu hệ thống
- Windows 10/11 (64-bit)
- RAM: 4GB trở lên
- Ổ cứng: Trống ít nhất 500MB

### Cài đặt
1. Tải file cài đặt `SAVACO APP Setup 1.0.0.exe` (hoặc bản Portable).
2. Chạy file cài đặt và làm theo hướng dẫn.
3. Ứng dụng sẽ tự động khởi động sau khi cài xong.

## 🌐 Hướng Dẫn Cấu Hình Online

Ứng dụng hỗ trợ mô hình **multi-tenant online** với Google Sheets làm data source và Apps Script làm API.

### Bước 1: Chuẩn bị Google Sheets và Service Account
1. Tạo (hoặc dùng) Google Sheet dữ liệu chuẩn vận tải.
2. Tạo Service Account trên Google Cloud.
3. Share quyền **Editor** cho email Service Account vào Google Sheet.

### Bước 2: Cấu hình ứng dụng
1. Mở ứng dụng, vào **Cài Đặt** > **Google Sheets**.
2. Nhập **Apps Script Webhook URL**.
3. Nhập **Google Sheet Edit URL**.
4. Nhập **Service Account Email** và (tuỳ chọn) **Tenant Editor Token**.
5. Nhấn **Lưu cấu hình online**.

### Bước 3: Đồng bộ dữ liệu
1. Chạy script sync service-account để đẩy dữ liệu mẫu/khởi tạo lên Sheets.
2. Kiểm tra tenant-config trả về trạng thái OK.
3. Bắt đầu nhập liệu nghiệp vụ trực tiếp ở chế độ online.

## ⚠️ Lưu Ý Quan Trọng
- **Token**: Không chia sẻ editor token cho người dùng không có quyền ghi dữ liệu.
- **Phân quyền**: Dùng role/tenant rõ ràng giữa Admin, Kế toán, Điều phối, Viewer.
- **Sao lưu**: Duy trì snapshot định kỳ trên Google Sheets và backup xuất file.

---
© 2026 FleetPro Team. All rights reserved.
