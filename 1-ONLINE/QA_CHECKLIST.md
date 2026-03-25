# 🎯 FleetPro V3 Online - QA Checklist & Manual Tests

## ✅ Quick Manual Tests

### 1️⃣ **Test API Endpoint** (Vehicles)
```powershell
# Windows PowerShell
$url = "https://script.google.com/macros/s/AKfycbxAa4tpkPPQdbEPqSd_xv9Wb5U0fpe6nYcwTSfWw-cwwuojRN7mw9lM3rybxjpaldDeCg/exec?action=list&resource=vehicles&tenant_id=internal-tenant-1"
Invoke-WebRequest -Uri $url | ConvertTo-Json
```

**Expected Result:**
```json
[
  {
    "tenant_id": "internal-tenant-1",
    "Mã xe": "XE001",
    "Biển số": "79C-123.45",
    ...
  },
  {
    "Mã xe": "XE002",
    ...
  }
]
```

---

### 2️⃣ **Test API Endpoint** (Drivers)
```powershell
$url = "https://script.google.com/macros/s/AKfycbxAa4tpkPPQdbEPqSd_xv9Wb5U0fpe6nYcwTSfWw-cwwuojRN7mw9lM3rybxjpaldDeCg/exec?action=list&resource=drivers&tenant_id=internal-tenant-1"
Invoke-WebRequest -Uri $url | ConvertTo-Json
```

---

### 3️⃣ **Test API Endpoint** (Trips)
```powershell
$url = "https://script.google.com/macros/s/AKfycbxAa4tpkPPQdbEPqSd_xv9Wb5U0fpe6nYcwTSfWw-cwwuojRN7mw9lM3rybxjpaldDeCg/exec?action=list&resource=trips&tenant_id=internal-tenant-1"
Invoke-WebRequest -Uri $url | ConvertTo-Json
```

---

### 4️⃣ **Test Tenant Config**
```powershell
$url = "https://script.google.com/macros/s/AKfycbxAa4tpkPPQdbEPqSd_xv9Wb5U0fpe6nYcwTSfWw-cwwuojRN7mw9lM3rybxjpaldDeCg/exec?action=tenant-config&tenant_id=internal-tenant-1"
Invoke-WebRequest -Uri $url | ConvertTo-Json
```

**Expected Result:**
```json
{
  "status": "ok",
  "tenant_id": "internal-tenant-1",
  "domain": "internal.fleetpro.vn",
  "app_name": "FleetPro V3",
  "primary_color": "#2563eb"
}
```

---

## 📋 System Configuration Checklist

- [x] **.env.local** có webhook URL ✅
  ```env
  VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL=https://script.google.com/macros/s/AKfycbxAa4tpkPPQdbEPqSd_xv9Wb5U0fpe6nYcwTSfWw-cwwuojRN7mw9lM3rybxjpaldDeCg/exec
  TENANT_A=internal-tenant-1
  ```

- [x] **Google Sheet** có 11 sheets ✅
  - Tenants (config)
  - FeatureFlags (config)
  - PlanLimits (config)
  - AuditLog (bridge)
  - Danh Muc Xe (data)
  - Tai Xe (data)
  - Khach Hang (data)
  - Tuyen Duong (data)
  - Chuyen Van Chuyen (data)
  - Chi Phi (data)
  - Bao Tri (data)

- [x] **Sample Data** có trong sheets ✅
  - 3 Vehicles (XE001, XE002, XE003)
  - 3 Drivers (TX001, TX002, TX003)
  - 3 Customers (KH001, KH002, KH003)
  - 3 Routes (TD001, TD002, TD003)
  - 3 Trips (CD26030001, CD26030002, CD26030003)

---

## 🚀 Frontend Startup

```bash
cd 1-ONLINE
npm install  # nếu chưa từng chạy
npm run dev
```

**Port:** `http://localhost:5173`

---

## 🧪 Auto QA Scripts Available

### Node.js Version:
```bash
node .\1-ONLINE\scripts\qa-check.js
```

### PowerShell Version:
```powershell
.\1-ONLINE\scripts\qa-check.ps1
```

---

## ❌ Troubleshooting

**API returns 404 or error?**
- Check webhook URL in `.env.local` matches `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL`
- Verify `tenant_id=internal-tenant-1` matches Tenants sheet

**Frontend shows "No data"?**
- Check browser console (F12)
- Verify webhook URL is accessible (test with curl/Invoke-WebRequest)
- Check .env.local has correct webhook URL

**Google Sheet doesn't have sample data?**
- Run `setupTransportCustom()` function in Google Apps Script editor

---

## 📊 QA Status

| Component | Status | Notes |
|-----------|--------|-------|
| **Backend (GAS)** | ✅ Deployed | Webhook URL ready |
| **Database (Google Sheets)** | ✅ Ready | 11 sheets created |
| **Sample Data** | ✅ Seeded | Test data loaded |
| **Frontend Config** | ✅ Ready | .env.local created |
| **API Connectivity** | 🔍 Pending | Test with manual commands above |
| **Frontend Build** | 🔍 Pending | Run `npm run dev` to test |

---

**Last Updated:** March 25, 2026
