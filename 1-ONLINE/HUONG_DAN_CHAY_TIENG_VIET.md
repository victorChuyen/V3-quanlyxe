# Hướng Dẫn Chạy 1-ONLINE (Cực Ngắn, Dễ Làm)

Chỉ cần 2 thông tin:
- `WEBAPP_URL` (link `/exec` sau khi Deploy Apps Script)
- `SPREADSHEET_ID` (ID của Google Sheet)

## Bước 1: Dán code vào Apps Script

Mở https://script.google.com và dán 2 file:
- `backend-gas.js`
- `setup_sheets.gs`

## Bước 2: Sửa đúng 2 dòng cấu hình

Trong `setup_sheets.gs`, tìm `APP_SCRIPT_CONFIG` và sửa:

```javascript
WEBAPP_URL: 'WEBAPP_URL_CUA_BAN',
SPREADSHEET_ID: 'SPREADSHEET_ID_CUA_BAN',
```

## Bước 3: Chạy 1 hàm duy nhất

Trong Apps Script chạy:

```javascript
quickSetupOnline()
```

Hàm này tự làm hết:
- lưu Spreadsheet ID
- tạo sheet
- seed dữ liệu mẫu
- in nội dung `.env` để copy

## Bước 4: Deploy Apps Script Web App

- Triển khai → Triển khai mới → Ứng dụng web
- Execute as: `Me`
- Who has access: `Anyone`
- Copy URL `/exec`

Nếu URL `/exec` mới khác URL cũ, cập nhật lại `WEBAPP_URL` trong `APP_SCRIPT_CONFIG`.

## Bước 5: Cấu hình local và test

Dán vào `1-ONLINE/.env`:

```env
VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL=WEBAPP_URL_CUA_BAN
TENANT_A=internal-tenant-1
TENANT_B=internal-tenant-2
TENANT_USER_TOKEN=
TENANT_EDITOR_TOKEN=
```

Chạy 2 lệnh kiểm tra:

```bash
npm run online:health -- --webapp "WEBAPP_URL_CUA_BAN"
npm run online:release-gate -- --webapp "WEBAPP_URL_CUA_BAN" --tenant-a internal-tenant-1
```

## Kết quả cần đạt

- Health: `4/4 checks passed`
- Release gate: PASS 3 dòng này
  - `Tenant resolver active tenant`
  - `Fallback not-found`
  - `List trips tenant A`

## API kiểu Coach đã hỗ trợ (nhưng cho vận tải)

Sau khi deploy bản mới `backend-gas.js`, bạn có thể gọi thêm các action theo style Coach:

- `?action=config&tenant_id=internal-tenant-1`
- `?action=getConfig&tenant_id=internal-tenant-1`
- `?action=tenant-config&tenant_id=internal-tenant-1`

Ý nghĩa:
- `config/getConfig`: trả metadata app vận tải + endpoint mẫu
- `tenant-config`: trả cấu hình tenant thực tế

## Nếu vẫn lỗi `Unknown action`

Làm lại nhanh theo thứ tự:
1. Save `backend-gas.js`
2. Triển khai mới Apps Script
3. Lấy URL `/exec` mới
4. Sửa lại `.env`
5. Chạy lại 2 lệnh test