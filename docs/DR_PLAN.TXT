# DISASTER RECOVERY PLAN — SAVACO LOGISTICS

## 1. Chiến Lược Backup

### 1.1 Tự Động
- **Khi tắt app**: Auto-backup trước khi đóng (nếu có thay đổi)
- **Script thủ công**: `npx electron scripts/db_backup.js`
- **Rotation**: Giữ tối đa 30 bản backup
- **Vị trí backup**: `<app_root>/backups/`

### 1.2 Naming Convention
```
backup_YYYY-MM-DDTHH-MM-SS.sqlite
```

### 1.3 Integrity Check
Mỗi backup được verify bằng `PRAGMA integrity_check` sau khi tạo.

---

## 2. Khôi Phục (Restore)

### 2.1 Quy Trình Khôi Phục
1. **Tắt ứng dụng** hoàn toàn
2. **Chọn file backup** từ `backups/` folder
3. **Copy backup** → `offline-db/data.sqlite`
4. **Khởi động lại** ứng dụng
5. **Kiểm tra** dữ liệu

### 2.2 Lệnh Khôi Phục (Thủ Công)
```powershell
# Tắt app trước
Copy-Item backups\backup_2026-02-11T02-00-00.sqlite offline-db\data.sqlite -Force
# Khởi động lại app
```

---

## 3. SQLite Lock Handling (LAN)

### 3.1 Vấn Đề
SQLite không hỗ trợ concurrent write natively.

### 3.2 Giải Pháp
- **WAL Mode**: Đã bật (`PRAGMA journal_mode = WAL`)
- **Busy Timeout**: Thiết lập `PRAGMA busy_timeout = 5000` (5 giây)
- **Retry Logic**: App retry 3 lần nếu gặp `SQLITE_BUSY`
- **Single Writer**: Thiết kế UI tránh concurrent writes

### 3.3 Cấu Hình Khuyến Nghị
```javascript
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 5000');
db.pragma('synchronous = NORMAL'); // Balanced performance/safety
```

---

## 4. Risk Matrix

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| DB corruption | 🔴 Critical | Low | Integrity check + auto-backup |
| Accidental delete | 🔴 Critical | Medium | Soft delete + financial locks |
| Power failure | 🟡 High | Medium | WAL mode + auto-recovery |
| SQLite lock conflict | 🟠 Medium | Low (desktop) | busy_timeout + retry |
| Disk full | 🟡 High | Low | Backup rotation (max 30) |

---

## 5. Checklist Khi Deploy

- [ ] Verify `PRAGMA integrity_check = 'ok'`
- [ ] Verify backup folder writable
- [ ] Verify WAL mode enabled
- [ ] Test backup/restore cycle
- [ ] Train users on manual backup procedure
- [ ] Document backup schedule for client
