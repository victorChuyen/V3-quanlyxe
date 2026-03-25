# 🚀 Online Mode Quick Start Guide

A step-by-step walkthrough to set up and run V3-quanlyxe in **online mode** (with Apps Script backend).

**Time Estimate:** 20-30 minutes  
**Prerequisites:** Node.js 18+, Google Account (Sheets + Apps Script)  
**Target Users:** Developers, QA testers

---

## Step 1: Clone or Update the Repository

```bash
# Clone
git clone https://github.com/YOUR_ORG/V3-quanlyxe.git
cd V3-quanlyxe

# Or update existing
git pull origin main
npm install
```

---

## Step 2: Prepare 1-ONLINE Environment

### 2.1 Create local .env file

```bash
cp 1-ONLINE/.env.example 1-ONLINE/.env
```

Edit `1-ONLINE/.env`:

```env
# Replace with your deployed Apps Script URL
VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL=https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec

# Optional: Google Sheet to edit
VITE_GOOGLE_SHEET_EDIT_URL=https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit

# Test tenants (for QA)
TENANT_A=internal-tenant-1
TENANT_B=internal-tenant-2
```

### 2.2 Validate the Web App URL

```bash
# Run health check
node 1-ONLINE/scripts/online-health-check.js

# Expected output:
# ✅ Endpoint Responsive
# ✅ GET Parameter Parsing
# ✅ POST Handler Available
# ✅ Error Handling Present
# Result: 4/4 checks passed
```

If any checks fail, review the troubleshooting section at the end of this guide.

---

## Step 3: Run QA Audit (Offline + Online)

### 3.1 Offline QA (Local Database)

```bash
npm run test:full
```

Expected: **Exit code 0**, all modules pass.

### 3.2 Online QA (Apps Script Backend)

```bash
node 1-ONLINE/scripts/online-release-gate.js \
  --tenant-a internal-tenant-1
```

Expected output:
```
✅ Tenant resolver active tenant
✅ Fallback not-found
✅ List trips tenant A (rows=N)
```

If you have a second test tenant:
```bash
node 1-ONLINE/scripts/online-release-gate.js \
  --tenant-a internal-tenant-1 \
  --tenant-b internal-tenant-2
```

---

## Step 4: Start Development Server

```bash
npm run dev
```

Opens: **http://localhost:5173**

### 4.1 Test Online Integration

1. **Navigate to main app** → Dashboard
2. **Check browser console** (F12) for any API errors
3. **Try creating a trip** (if using online backend)
   - Offline mode: Data writes to local SQLite
   - Online mode: Should call Apps Script API

### 4.2 Test 1-ONLINE Frontend (if exists)

```bash
npm run dev:online  # If script exists
# Otherwise, navigate to 1-ONLINE/src and build separately
```

---

## Step 5: Verify Multi-Tenant Setup

If your Apps Script has multiple tenants configured:

```bash
# Switch between tenants in runtime (if your UI supports it)
# Or test via API directly:

curl "https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec?action=tenant-config&tenant_id=internal-tenant-1"

# Expected response:
# {"status":"ok","tenant_id":"internal-tenant-1","domain":"internal.fleetpro.io",...}
```

---

## Step 6: Run Full Test Suite

```bash
# Offline + Online validation
npm run qa:full

# Or just online tests
npm run qa:online  # If this script exists
```

---

## 📋 Configuration Reference

| Variable | Location | Purpose | Example |
|----------|----------|---------|---------|
| `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL` | `1-ONLINE/.env` | Apps Script Web App URL | `https://script.google.com/macros/s/.../exec` |
| `VITE_GOOGLE_SHEET_EDIT_URL` | `1-ONLINE/.env` | Data source spreadsheet | `https://docs.google.com/.../edit` |
| `TENANT_A` | `1-ONLINE/.env` | Primary test tenant | `internal-tenant-1` |
| `TENANT_B` | `1-ONLINE/.env` | Secondary test tenant | `pilot-tenant-1` |

---

## 🔗 Common Workflows

### Develop Locally (Offline)
```bash
npm run dev
# All data stored in local SQLite (offline-db/v3.db)
# No backend dependency
```

### Test Online Integration
```bash
npm run dev  # App still runs offline but calls online API for specific features
# E.g., if you enable VITE_MODE=online in code
```

### Deploy to Production
```bash
npm run build
# Output: dist/ (ready for Cloudflare Pages, Vercel, etc.)
```

---

## ⚠️ Troubleshooting

### ❌ "Health check failed: Endpoint Unreachable"

**Problem:** Apps Script URL is wrong or Web App not deployed.

**Solution:**
```bash
# 1. Verify URL is correct
echo $VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL

# 2. Test manually with curl
curl "https://script.google.com/macros/s/YOUR_URL/exec?action=list&resource=trips&tenant_id=test"

# 3. If 404, redeploy in Apps Script
#    - Google Apps Script editor → Deploy → New deployment
#    - Copy new URL → 1-ONLINE/.env
```

### ❌ "Release gate: Tenant resolver active tenant FAIL"

**Problem:** Apps Script doesn't recognize `action=tenant-config`.

**Solution:**
```bash
# 1. Check backend-gas.js has the handler
#    grep -n "tenant-config" 1-ONLINE/backend-gas.js

# 2. If missing, add the handler and redeploy
#    clasp push && clasp deploy

# 3. Verify Tenants sheet exists in spreadsheet
#    - Should have columns: tenant_id, domain, status, spreadsheet_id
```

### ❌ "Release gate: List trips tenant A returns 0 rows"

**Problem:** No data in Apps Script backend.

**Solution:**
```bash
# 1. Run setupSheets() in Apps Script editor
#    - Select function → ▶ Run

# 2. Run seedSampleData() to populate test rows
#    - setupSheets(); 
#    - seedSampleData(10, false);

# 3. Verify Spreadsheet ID is set
#    - Apps Script Editor → Project Settings → Script Properties
#    - Should have key: SPREADSHEET_ID with valid sheet ID
```

### ❌ "npm run dev: Cannot find module '@/hooks'"

**Problem:** TypeScript path aliases not configured.

**Solution:**
```bash
# Verify tsconfig.json has:
cat tsconfig.json | grep -A5 '"paths"'

# Should show:
# "@/*": ["./src/*"]

# Then reinstall and rebuild
rm -rf node_modules
npm install
npm run dev
```

### ❌ "Blank page at localhost:5173"

**Problem:** Build error or missing environment.

**Solution:**
```bash
# 1. Check console for errors (F12)
# 2. Verify .env files exist
#    ls -la 1-ONLINE/.env
#    ls -la .env (if exists)
# 3. Rebuild
#    npm run build
#    npm run preview  # Test production build locally

# 4. Check browser cache
#    Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
```

---

## 📚 Next Steps

After successful setup:

1. **Read the docs:**
   - `1-ONLINE/API.md` — API contract reference
   - `1-ONLINE/ARCHITECTURE.md` — Multi-tenant design
   - `1-ONLINE/AUTH_ROLES.md` — Permission model

2. **Add a feature:**
   - Create a branch: `git checkout -b feature/my-feature`
   - Make changes
   - Run tests: `npm run test:full`
   - Submit PR

3. **Deploy:**
   - Push to GitHub: `git push origin main`
   - Cloudflare Pages auto-deploys
   - Monitor at: your-domain.pages.dev

---

## 🆘 Still Stuck?

1. Check logs: `npm run dev` should show webpack/Vite errors
2. Read full error trace in browser console (F12)
3. Search in docs: Find the relevant `.md` in `1-ONLINE/docs/`
4. Ask for help: Tag @tech-lead or #engineering in Slack

---

**Last Updated:** 2026-03-25  
**Maintainer:** GitHub Copilot / Engineering Team
