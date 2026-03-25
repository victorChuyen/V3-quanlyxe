# CHECKLIST GO-LIVE 1 TRANG (1-ONLINE)

Mục tiêu: Làm đúng 5 bước, PASS test là online được.

---

## 1) Apps Script: dán code

- [ ] Dán `backend-gas.js`
- [ ] Dán `setup_sheets.gs`

## 2) Sửa đúng 2 thông tin

Trong `setup_sheets.gs` → `APP_SCRIPT_CONFIG`:

- [ ] `WEBAPP_URL` = URL `/exec`
- [ ] `SPREADSHEET_ID` = ID Google Sheet

## 3) Chạy 1 hàm setup

- [ ] Run `quickSetupOnline()`
- [ ] Kiểm tra log có báo setup thành công
- [ ] (Tuỳ chọn) Run `printEnvTemplate()` để in `.env`

## 4) Deploy web app

- [ ] Triển khai mới → Ứng dụng web
- [ ] Execute as: `Me`
- [ ] Who has access: `Anyone`
- [ ] Copy URL `/exec` mới nhất

## 5) Local: cấu hình + test

### 5.1 Cập nhật file `1-ONLINE/.env`

- [ ] `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL=WEBAPP_URL_CUA_BAN`
- [ ] `TENANT_A=internal-tenant-1`
- [ ] `TENANT_B=internal-tenant-2`

### 5.2 Chạy test bắt buộc

- [ ] Health check:

```bash
npm run online:health -- --webapp "WEBAPP_URL_CUA_BAN"
```

- [ ] Release gate:

```bash
npm run online:release-gate -- --webapp "WEBAPP_URL_CUA_BAN" --tenant-a internal-tenant-1
```

---

## TIÊU CHÍ GO / NO-GO

### GO ✅

- [ ] Health: `4/4 checks passed`
- [ ] Release gate PASS:
  - `Tenant resolver active tenant`
  - `Fallback not-found`
  - `List trips tenant A`

### NO-GO ❌

- [ ] Còn lỗi `Unknown action`
- [ ] Hoặc fail `tenant-config` / `fallback`

---

## Nếu gặp lỗi `Unknown action` (fix nhanh)

- [ ] Save lại `backend-gas.js`
- [ ] Triển khai mới Apps Script
- [ ] Lấy URL `/exec` mới
- [ ] Sửa lại `.env`
- [ ] Chạy lại 2 lệnh test

---

Người thực hiện: ____________________

Ngày giờ: ____________________

Kết quả cuối: GO / NO-GO
