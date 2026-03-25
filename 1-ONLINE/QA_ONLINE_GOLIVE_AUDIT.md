# QA Audit — Go-live Online (GitHub + Apps Script + ENV)

## 1) Audit trạng thái hiện tại

### Đã có

- Backend Apps Script đa tenant: `1-ONLINE/backend-gas.js`.
- Provision + seed sheet: `1-ONLINE/setup_sheets.gs`.
- Release gate online script: `1-ONLINE/scripts/online-release-gate.js`.
- Deploy guide + release gate guide: `1-ONLINE/DEPLOY.md`, `1-ONLINE/tests/ONLINE_RELEASE_GATE.md`.
- Blog main menu config + guide + preview UI:
  - `1-ONLINE/src/config/blogMainMenu.ts`
  - `1-ONLINE/docs/BLOG_MENU_GUIDE.md`
  - `1-ONLINE/frontend/SheetsAdmin.tsx`

### Đã fix trong đợt audit này

- Sửa `set-spreadsheet.js` để chấp nhận cả `status: ok` từ backend.
- Bổ sung biến cần thiết cho online test vào `.env.example`.
- Nâng `ci/deploy-example.yml` để có thể chạy release-gate online sau deploy (khi có secrets).

## 2) Còn thiếu trước khi Go-live

1. Tạo và verify tenant thật trên bridge sheet
   - `Tenants` phải có tối thiểu 1 tenant `status=active`.
2. Bổ sung secrets trên GitHub Actions
   - `CLASP_CREDENTIALS`, `WEBAPP_URL`, `TENANT_A`.
   - Khuyến nghị thêm: `TENANT_B`, `TENANT_USER_TOKEN`, `TENANT_EDITOR_TOKEN`.
3. Deploy Apps Script bản mới nhất
   - Đảm bảo endpoint `tenant-config` phản hồi `{ status: 'ok' }`.
4. Chạy release-gate online bằng tenant thực
   - Mức tối thiểu: resolver + fallback + list.
   - Mức full: isolation + role enforcement.
5. Chạy close-trip guard trên controlled tenant (manual)
   - Không chạy auto trên production tenant.

## 3) Quy trình đề xuất để lên GitHub chạy online

### Bước A — Chuẩn bị local

```bash
cp 1-ONLINE/.env.example 1-ONLINE/.env
```

Điền các giá trị thật:

- `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL`
- `TENANT_A` (và `TENANT_B` nếu có)
- `TENANT_USER_TOKEN`, `TENANT_EDITOR_TOKEN`

### Bước B — Smoke test local trước khi push

```bash
node 1-ONLINE/scripts/online-release-gate.js
```

Kỳ vọng exit code:

- `0` = pass
- `1` = fail
- `2` = thiếu biến bắt buộc

### Bước C — Push GitHub

```bash
git add 1-ONLINE
git commit -m "online: blog menu + go-live audit hardening"
git push origin main
```

### Bước D — GitHub Actions deploy + gate

- Trigger workflow `1-ONLINE/ci/deploy-example.yml`.
- Nếu đủ secrets, workflow tự chạy release-gate online sau deploy.

## 4) Tiêu chí Go/No-Go

Chỉ Go-live khi:

- Release-gate online pass (`exit 0`).
- Không có dấu hiệu cross-tenant leak.
- Không có auth bypass với `user_tenant` token.
- Đã xác nhận close-trip guard trên controlled flow.

No-Go nếu bất kỳ điều kiện nào phía trên chưa đạt.
