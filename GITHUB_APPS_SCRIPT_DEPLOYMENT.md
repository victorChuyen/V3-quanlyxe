# GitHub + Apps Script Go-Live Deployment Checklist

## Overview
This checklist guides the transition from development (local/offline) to production (GitHub + Apps Script online backend).

**Target Audience:** DevOps/Tech Lead  
**Timeline:** 1-2 hours (sequential execution)  
**Risk Level:** Medium (backend data access) → High (multi-tenant)

---

## Phase 1: GitHub Repository Preparation

### 1.1 Initialize Git Repository

- [ ] **Ensure .gitignore configured**
  ```bash
  cat > .gitignore << EOF
  node_modules/
  dist/
  dist-electron/
  .env
  .env.local
  .env.*.local
  *.log
  offline-db/*.db
  offline-db/backups/
  .DS_Store
  EOF
  ```

- [ ] **Initialize git (if not already done)**
  ```bash
  git init
  git config user.name "FleetPro Automation"
  git config user.email "admin@fleetpro.io"
  ```

- [ ] **Create initial commit**
  ```bash
  git add -A
  git commit -m "chore: initial commit - V3 desktop + 1-ONLINE backend"
  ```

### 1.2 Create GitHub Remote Repository

- [ ] **Create repo on GitHub.com**
  - Name: `V3-quanlyxe` (or organization preference)
  - Visibility: **Private** (contains credentials, business logic)
  - Initialize with: **Do not add README** (we have our own)
  - Add `.gitignore`: **Node**

- [ ] **Add remote and push**
  ```bash
  git remote add origin https://github.com/ORG/V3-quanlyxe.git
  git branch -M main
  git push -u origin main
  ```

- [ ] **Verify push successful**
  ```bash
  git log --oneline -5
  git remote -v
  ```

### 1.3 GitHub Repository Configuration

- [ ] **Add branch protection rules**
  - Main branch: Require pull request reviews before merge
  - Dismiss stale PR approvals when new commits pushed
  - Require branches to be up to date before merge

- [ ] **Configure GitHub Actions (optional CI/CD)**
  - Create `.github/workflows/test.yml` for npm test:full on PR
  - Add deployment workflow for Cloudflare Pages (next step)

- [ ] **Add repository secrets** (if using GitHub Actions)
  - `CLASP_PROJECT_ID` (for Apps Script deployer)
  - `GOOGLE_AUTH_TOKEN` (for clasp CI/CD)
  - `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL`

---

## Phase 2: Apps Script Backend Deployment

### 2.1 Validate Local Apps Script Code

- [ ] **Review backend-gas.js**
  - [ ] `doGet()` handler recognizes all actions:
    - `action=tenant-config`
    - `action=list&resource=...`
    - `action=get&resource=...`
  - [ ] `doPost()` handler implements mutations:
    - `type=createTrip`
    - `type=updateTrip`
    - `type=closeTrip`
  - [ ] Error handling includes fallback for unknown tenants
  - [ ] Authorization checks exist for role enforcement

- [ ] **Review setup_sheets.gs**
  - [ ] `setupSheets()` creates required tabs
  - [ ] Tab names match `import-templates` mapping
  - [ ] Column headers match DATA_MODEL.md schema
  - [ ] `seedSampleData()` populates test data

### 2.2 Deploy via clasp (Recommended)

- [ ] **Install clasp globally** (if not already done)
  ```bash
  npm install -g @google/clasp
  ```

- [ ] **Authenticate clasp**
  ```bash
  clasp login
  # Opens browser to authorize Google account with Script write permissions
  ```

- [ ] **Initialize clasp project** (if new)
  ```bash
  cd 1-ONLINE
  clasp create --type standalone \
    --title "FleetPro V3 Backend" \
    --rootDir ./
  ```
  - Generates `.clasp.json` → **add to .gitignore**
  - Links local code to Apps Script project

- [ ] **Push code to Apps Script**
  ```bash
  clasp push
  ```
  - Uploades `backend-gas.js` and `setup_sheets.gs`
  - Verify no errors in Apps Script editor

- [ ] **Deploy as new version**
  ```bash
  clasp deploy \
    --description "Wave 1: Basic tenant-config + list/get actions" \
    --versionNumber 1
  ```
  - Returns **exec URL**: `https://script.google.com/macros/s/AKf...`
  - Copy this URL → `1-ONLINE/.env` → `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL`

### 2.3 Apps Script Project Configuration

- [ ] **Set Script Properties (ADMIN_TOKEN)**
  - In Apps Script Editor → Project Settings → Script Properties
  - Add key: `ADMIN_TOKEN` = strong random string (32+ chars)
  - Used to protect `setSpreadsheetId` endpoint

- [ ] **Enable required APIs** (if not auto-enabled)
  - Google Sheets API
  - Google Drive API

- [ ] **Set execution permissions**
  - Execute as: Service account (default safe)
  - Who can access: Anyone (for Web App)

### 2.4 Initialize Spreadsheet

- [ ] **Create or link Google Spreadsheet**
  - Create at https://sheets.google.com
  - Get edit URL: `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`

- [ ] **Set SPREADSHEET_ID in Apps Script** (choose one method)

  **Method A (Recommended): Run setSpreadsheetIdFromUrl**
  ```javascript
  // In Apps Script editor, paste:
  setSpreadsheetIdFromUrl("https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit")
  // Then click ▶ Run
  ```

  **Method B: Via Web App (HTTP)**
  ```bash
  curl -X POST "YOUR_DEPLOYED_WEBAPP_URL" \
    -H "Content-Type: application/json" \
    -d '{
      "type": "setSpreadsheetId",
      "adminToken": "YOUR_ADMIN_TOKEN_FROM_SCRIPT_PROPERTIES",
      "spreadsheetUrl": "https://docs.google.com/spreadsheets/d/SHEET_ID/edit"
    }'
  ```

- [ ] **Run setupSheets()**
  - In Apps Script → select `setupSheets()` → ▶ Run
  - Creates tabs: Trips, Expenses, Vehicles, Drivers, Routes, Customers, Tenants
  - Populate headers from mapping

- [ ] **Seed sample data (setupSheets())**
  - In Apps Script → select `seedSampleData()` → ▶ Run
  - Populates 5-10 rows per sheet for testing
  - Use `seedSampleData(5, false)` for limited data

- [ ] **Create Tenants sheet entry**
  - Go to Spreadsheet → Tenants sheet
  - Add row:
    ```
    tenant_id: internal-tenant-1
    domain: internal.fleetpro.io
    status: active
    spreadsheet_id: (blank - uses default)
    ```

---

## Phase 3: Frontend Environment Configuration

### 3.1 Update .env Files

- [ ] **Update `1-ONLINE/.env`**
  ```env
  VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL=https://script.google.com/macros/s/YOUR_NEW_EXEC_URL/exec
  TENANT_A=internal-tenant-1
  TENANT_B=internal-tenant-2
  TENANT_USER_TOKEN=YOUR_TEST_USER_TOKEN
  TENANT_EDITOR_TOKEN=YOUR_TEST_EDITOR_TOKEN
  ```

- [ ] **Update root `.env`** (main app)
  ```env
  VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL=https://script.google.com/macros/s/YOUR_EXEC_URL/exec
  ```

- [ ] **Verify .env files are in .gitignore**
  ```bash
  grep "^\.env" .gitignore
  ```

### 3.2 Test Connectivity

- [ ] **Run local tests**
  ```bash
  npm run test:full
  # Should still pass (offline tests unaffected)
  ```

- [ ] **Run 1-ONLINE health check**
  ```bash
  node 1-ONLINE/scripts/online-release-gate.js \
    --webapp "$VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL" \
    --tenant-a internal-tenant-1
  ```
  - Expected: Phase 1 ✓ PASS

---

## Phase 4: Cloudflare Pages Deployment (Optional but Recommended)

### 4.1 Build for Production

- [ ] **Create production build**
  ```bash
  npm run build
  ```
  - Output: `dist/` folder
  - Verify no errors

- [ ] **Test build locally**
  ```bash
  npm run preview
  # Opens http://localhost:4173 with production build
  ```
  - Test at least one flow (Dashboard → Trips → Detail)

### 4.2 Deploy to Cloudflare Pages

- [ ] **Create Cloudflare account** (if not exists)
  - https://dash.cloudflare.com

- [ ] **Connect GitHub repository**
  - Cloudflare Pages → Create application → Connect GitHub
  - Select repository: `V3-quanlyxe`
  - Branch: `main`

- [ ] **Configure build settings**
  - Framework: **Vite**
  - Build command: `npm run build`
  - Build output directory: `dist`

- [ ] **Add environment variables** (Cloudflare dashboard)
  - `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL` = deployed Apps Script URL
  - `VITE_API_BASE_URL` = (for online mode)

- [ ] **Deploy**
  - Trigger: Save configuration
  - Cloudflare auto-builds and deploys
  - Get URL: `https://v3-quanlyxe.pages.dev` (or custom domain)

- [ ] **Add custom domain** (if available)
  - Cloudflare Pages → Custom domain
  - `app.fleetpro.io` → points to Pages deployment

---

## Phase 5: Multi-Tenant Configuration (Phase 2+)

### 5.1 Create Test Tenants

- [ ] **Tenants sheet**
  - Tenant 1: `internal-tenant-1` (internal development)
  - Tenant 2: `pilot-tenant-1` (customer pilot)
  - Tenant 3: `production-tenant-1` (production - if ready)

- [ ] **Feature Flags sheet** (optional)
  - Enable/disable features by tenant

- [ ] **Generate auth tokens**
  - Per tenant: `user_tenant` (read-only) and `editor_tenant` (write)
  - Store securely (1Password, env vars)

### 5.2 Document Multi-Tenant Mapping

- [ ] **Create `1-ONLINE/.env.tenants` reference**
  ```env
  # Development
  TENANT_1_ID=internal-tenant-1
  TENANT_1_DOMAIN=internal.fleetpro.io
  TENANT_1_STATUS=active

  # Pilot (customer)
  TENANT_2_ID=pilot-tenant-1
  TENANT_2_DOMAIN=pilot-customer.fleetpro.io
  TENANT_2_STATUS=pilot

  # Production (Phase 3)
  TENANT_3_ID=prod-tenant-1
  TENANT_3_DOMAIN=customer.fleetpro.io
  TENANT_3_STATUS=active
  ```

---

## Sign-Off Checklist

### Deployment Verification

| Item | Status | Verified By | Date |
|------|--------|-------------|------|
| GitHub repo created & code pushed | [ ] | _________ | _____ |
| Apps Script backend deployed | [ ] | _________ | _____ |
| Spreadsheet linked & tabs created | [ ] | _________ | _____ |
| Test tenant created in Tenants sheet | [ ] | _________ | _____ |
| Phase 1 QA passes (basic connectivity) | [ ] | _________ | _____ |
| Phase 2 QA passes (multi-tenant) | [ ] | _________ | _____ |
| Frontend .env configured | [ ] | _________ | _____ |
| Production build passes | [ ] | _________ | _____ |
| Cloudflare Pages deployed | [ ] | _________ | _____ |

### Go/No-Go Decision

- [ ] **GO for Wave 1 Rollout** — All items verified, 0 blockers
- [ ] **NO-GO — Document blockers and remediation ETA**

---

## Rollback Procedure (If Problems Found)

1. **Switch Apps Script version** (if code regression)
   ```bash
   clasp deploy --versionNumber 2 --description "Rollback to v1"
   ```

2. **Switch Spreadsheet** (if data corruption)
   - Update `SPREADSHEET_ID` in Script Properties to last-known-good backup

3. **Revert GitHub commit** (if config issues)
   ```bash
   git revert COMMIT_HASH
   git push origin main
   ```

4. **Redeploy Cloudflare Pages** (auto-redeployed from GitHub)
   - Automatic if targeting GitHub repository

---

## Hypercare Monitoring (Wave 1: First 7-14 Days)

- [ ] Daily check: Online backend error rate < 0.1%
- [ ] Daily check: No cross-tenant data leaks
- [ ] Weekly check: Authorization role enforcement holds
- [ ] Weekly check: Trip close guard prevents invalid mutations
- [ ] Monitor quota: Apps Script quota usage trending

**Escalation Contact:** Engineering Lead / Tech Lead  
**On-call Rotation:** (if applicable)

---

**Deployment Conducted By:** ___________________________  
**Approved By:** ___________________________  
**Date:** ___________________________  
**Wave 1 Status:** GO / NO-GO (Circle one)
