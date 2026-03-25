# 🚀 ONLINE V3 DEPLOYMENT CHECKLIST

## PHASE 1: QA AUDIT (15 mins)

### ☑️ Run Full QA Suite
```bash
cd d:\AI-KILLS\V3-quanlyxe
npm run test:full
```
**Expected outcome:** Exit code 0, all modules PASS (except 2 non-blocking WARNs)

**Verify:**
- ✅ Customers = 15 records
- ✅ Vehicles = 20 records  
- ✅ Drivers = 25 records
- ✅ Routes = 15 records
- ✅ Trips = 400+ records
- ✅ Expenses = 900+ records
- ✅ Reports/Alerts tabs functional
- ⚠️ Maintenance = 0 (OK, not critical)
- ⚠️ Logic warnings = 1 duplicate (OK, harmless)

### ☑️ Cross-browser Spot Check
**Do manually:**
- [ ] Open http://localhost:5173 in Chrome
- [ ] Test Dashboard → load in <3s
- [ ] Test Vehicles tab → search + create vehicle works
- [ ] Test Reports tab → vehicle performance chart renders
- [ ] Test mobile view (F12 → Responsive 375x667)

**Accept if:** 3/3 core interactions work, no JS errors in console

---

## PHASE 2: LOCAL BUILD VALIDATION (10 mins)

### ☑️ Production Build
```bash
cd d:\AI-KILLS\V3-quanlyxe
npm run build
```

**Verify:**
- ✅ dist/ folder created (size: 500KB-2MB)
- ✅ No build errors in console
- ✅ Source maps generated (for debugging)

### ☑️ Electron Desktop Build (optional for desktop)
```bash
npm run dist:portable
# Creates: release/SAVACO_LOGISTICS_SETUP.exe
```

---

## PHASE 3: GITHUB UPLOAD (20 mins)

### ☑️ Initialize Git (if not already)
```bash
cd d:\AI-KILLS\V3-quanlyxe
git init
git config user.name "Your Name"
git config user.email "your.email@example.com"
git add .
git commit -m "V3 Logistics Platform - QA PASS - Ready for ONLINE deployment"
```

### ☑️ Create GitHub Repository
**Actions:**
1. Go to https://github.com/new
2. Create repo: **`savaco-logistics-v3`** (public or private)
3. **DO NOT** initialize with README (we have one)

### ☑️ Connect Local Repo to GitHub
```bash
# Copy HTTPS URL from GitHub button
git remote add origin https://github.com/YOUR_USERNAME/savaco-logistics-v3.git
git branch -M main
git push -u origin main
```

### ☑️ Verify Upload
- [ ] Check GitHub: https://github.com/YOUR_USERNAME/savaco-logistics-v3
- [ ] See all files: src/, dist/, offline-db/, README.md, package.json
- [ ] Verify commit: "V3 Logistics Platform - QA PASS..."

**Note:** Git will ask for token (use Personal Access Token from GitHub Settings)

---

## PHASE 4: CLOUDFLARE PAGES DEPLOYMENT (25 mins)

### ☑️ Prerequisites
- [ ] Have Cloudflare account (free: cloudflare.com)
- [ ] GitHub repo uploaded ✅ (from Phase 3)
- [ ] npm build tested ✅ (from Phase 2)

### ☑️ Connect GitHub to Cloudflare Pages
1. **Log in:** https://dash.cloudflare.com → Pages
2. **Click:** "Create a project"
3. **Select:** "Connect to Git"
4. **Authorize:** GitHub (grant read access to repos)
5. **Select:** `YOUR_USERNAME/savaco-logistics-v3`
6. **Configure:** 
   - **Framework:** Vite
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variables:**
     ```
     NODE_VERSION=18.16.0
     ```
7. **Deploy:** Click "Save and Deploy"

### ☑️ Monitor Deployment
```
Status: Building (2-3 mins)
  → Install dependencies
  → Build dist/
  → Upload to Cloudflare CDN
Status: Deployed ✅
  → Live at: https://savaco-logistics.pages.dev
```

### ☑️ Verify Online
**Test URL:** `https://your-project.pages.dev`
- [ ] Dashboard loads in <2s
- [ ] All tabs clickable
- [ ] No 404 errors
- [ ] Database queries work
- [ ] Forms submit successfully

**Note:** First deploy may be slow (~1min). Subsequent updates: ~30s

### ☑️ Set Custom Domain (optional)
1. Cloudflare Pages → Settings → Custom domains
2. Add: `logistics.yourdomain.com`
3. Update DNS CNAME to Cloudflare nameservers
4. **Final URL:** https://logistics.yourdomain.com

---

## PHASE 5: GOOGLE APPS SCRIPT SETUP (15 mins)

### ☑️ Create Google Sheet
1. Go to: https://sheets.google.com
2. Create new sheet: **"SAVACO_LOGISTICS_DATA"**
3. Add tabs: `Routes`, `Customers`, `Vehicles`, `Drivers`
4. Populate with sample data from `1-ONLINE/sample-data.csv`

**Copy Sheet ID:** 
```
https://docs.google.com/spreadsheets/d/[SHEET_ID]/edit
                                          ^^^^^^^^^
```

### ☑️ Deploy App Script
1. Tools → Script editor
2. Paste contents of [`1-ONLINE/gs-scripts/DataLoader.gs`](../../gs-scripts/DataLoader.gs)
3. Project settings → Set script property:
   ```
   SHEET_ID = [YOUR_SHEET_ID_FROM_ABOVE]
   ```
4. **Deploy** → New deployment → Type: Web App
   - Execute as: Your account
   - Allow access: Anyone
   - Get URL: `https://script.google.com/macros/d/.../usercurrent/dev`

### ☑️ Test App Script Endpoints
```bash
# Test health check
curl "https://script.google.com/macros/d/[DEPLOYMENT_ID]/usercurrent/dev?action=health"

# Test routes
curl "https://script.google.com/macros/d/[DEPLOYMENT_ID]/usercurrent/dev?action=routes"
```

**Expected:** JSON response with route list

### ☑️ Connect Frontend to App Script
Update `.env`:
```env
VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL=https://script.google.com/macros/d/[DEPLOYMENT_ID]/usercurrent/dev
```

Rebuild & redeploy:
```bash
npm run build
git add .
git commit -m "Connect to Google Apps Script API"
git push
```

---

## 🎯 FINAL GO/NO-GO

### ✅ GO (Deploy to Production)
When **all** pass:
- [ ] QA test:full = 0 exit code
- [ ] Local build succeeds
- [ ] GitHub repo is public
- [ ] Cloudflare Pages deployed & tests pass
- [ ] App Script responds to API calls
- [ ] .env configured with correct webhook URL

### ❌ NO-GO (Fix & Retry)
If **any** fail:
- [ ] QA failures → Fix in V3, re-run tests, commit
- [ ] Build errors → Check `npm install`, tsconfig
- [ ] Cloudflare 404s → Verify build output dir = `dist`
- [ ] App Script timeout → Check Sheet ID, test in Script Editor

---

## 📋 COMMAND REFERENCE

| Task | Command |
|------|---------|
| QA full test | `npm run test:full` |
| Build production | `npm run build` |
| Local preview | `npm run preview` |
| Git status | `git status` |
| Push to GitHub | `git push` |
| View Cloudflare build logs | https://dash.cloudflare.com → Pages → your-project |

---

## 🆘 TROUBLESHOOTING

| Problem | Fix |
|---------|-----|
| "Module not found" in build | `npm install` then `npm run build` |
| "CORS error" from App Script | Add `AllowAnyoneAccess` in Apps Script Deploy settings |
| "Database locked" in QA | Close other DB connections, `npm run db:reset` |
| Cloudflare build fails | Check build command in dashboard = exactly `npm run build` |
| Sheet data not loading | Test App Script in Script Editor with `testDataLoader()` |

---

**Started:** [Timestamp]  
**Completed:** [Your timestamp when done]  
**Deployer:** [Your name]  
**Approval:** ☐ QA Lead ☐ Tech Lead ☐ Product Owner
