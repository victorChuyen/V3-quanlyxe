# 1-ONLINE Documentation Index

**Complete reference for FleetPro V3 Online mode** — Apps Script backend, multi-tenant architecture, deployment, and operations.

---

## 🚀 Getting Started

**New to online mode?** Start here:

1. **[QUICKSTART.md](./QUICKSTART.md)** — 20-minute setup walkthrough
   - Clone, configure, run, test
   - Troubleshooting common issues

2. **[README.md](./README.md)** — Overview and key files
   - Architecture overview
   - Step-by-step setup (detailed)
   - Multi-tenant explanation

3. **[online-health-check.js](./scripts/online-health-check.js)** — Validate your setup
   ```bash
   node scripts/online-health-check.js
   ```

---

## 📚 Technical Documentation

**Architecture & Design:**
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** — Isolation topology (bridge/row/silo modes)
- **[DATA_MODEL.md](./DATA_MODEL.md)** — Database schema, enums, integrity rules
- **[API.md](./API.md)** — HTTP API contract (actions, payloads, errors)
- **[AUTH_ROLES.md](./AUTH_ROLES.md)** — Permission model, token scope

**Deployment & Operations:**
- **[DEPLOY.md](./DEPLOY.md)** — Deployment, rollout, rollback, hypercare
- **[DEPLOYMENT_MANUAL.md](./DEPLOYMENT_MANUAL.md)** — Step-by-step manual checklist
- **[BILLING.md](./BILLING.md)** — Usage tracking, quota management

---

## 🧪 Testing & QA

**Test Execution:**
- **[QA_AUDIT_CHECKLIST.md](../1-ONLINE/QA_AUDIT_CHECKLIST.md)** — 4-phase test plan
- **[tests/ONLINE_RELEASE_GATE.md](./tests/ONLINE_RELEASE_GATE.md)** — Release gate script usage
- **[tests/QA_RESULTS_20260325.md](./tests/QA_RESULTS_20260325.md)** — Latest test results

**Run Tests:**
```bash
# Basic connectivity
node 1-ONLINE/scripts/online-release-gate.js --tenant-a internal-tenant-1

# Multi-tenant isolation
node 1-ONLINE/scripts/online-release-gate.js \
  --tenant-a internal-tenant-1 \
  --tenant-b pilot-tenant-1

# Backend health check
node 1-ONLINE/scripts/online-health-check.js
```

---

## ⚙️ Scripts & Tools

| Script | Purpose | Usage |
|--------|---------|-------|
| `online-release-gate.js` | Validate backend before production | `node scripts/online-release-gate.js --webapp URL --tenant-a ID` |
| `online-health-check.js` | Quick backend diagnostics | `node scripts/online-health-check.js` |
| `tenant-setup-wizard.js` | Interactive tenant creation | `node scripts/tenant-setup-wizard.js --webapp URL` |
| `migrate-tenant-data.js` | Import offline data to online | `node scripts/migrate-tenant-data.js --webhook URL --tenant-a` |
| `set-spreadsheet.js` | Configure sheet via Web App | Uses `setSpreadsheetId` action |

---

## 📁 File Structure

```
1-ONLINE/
├── .env                          # Local config (GITIGNORED)
├── .env.example                  # Template
│
├── QUICKSTART.md                 # ← START HERE
├── README.md                      # Overview
├── ARCHITECTURE.md               # Design
├── DATA_MODEL.md                 # Schema
├── API.md                         # HTTP API
├── AUTH_ROLES.md                 # Permissions
├── DEPLOY.md                      # Deployment
│
├── backend-gas.js                # Apps Script Web App code
├── setup_sheets.gs               # Spreadsheet initialization
│
├── scripts/
│   ├── online-release-gate.js    # QA test suite
│   ├── online-health-check.js    # Health check
│   ├── tenant-setup-wizard.js    # Tenant setup
│   ├── migrate-tenant-data.js    # Data migration
│   └── deployment-report.sh      # (Future)
│
├── gs-scripts/
│   └── [Generated clasp files]   # Auto from Apps Script
│
├── tests/
│   ├── README.md                 # Test templates
│   ├── ONLINE_RELEASE_GATE.md    # Release gate guide
│   └── QA_RESULTS_*.md           # Audit results
│
└── src/ (Future)
    └── [React/frontend if separate]
```

---

## 🔑 Key Concepts

### Multi-Tenant Architecture
- **Bridge sheet** — Central Tenants, FeatureFlags, AuditLog
- **Row-based isolation** — Each tenant reads/writes only own rows
- **Silo mode** — Each tenant has separate spreadsheet (Phase 2+)

**Read:** [ARCHITECTURE.md](./ARCHITECTURE.md)

### Authorization Model
- **`user_tenant`** — Read-only (cannot mutate)
- **`editor_tenant`** — Write to own tenant
- **`admin`** — Administrative actions (limited)

**Read:** [AUTH_ROLES.md](./AUTH_ROLES.md)

### Trip Close Guard
- **Rule:** Expense must be ≤ 120% of freight revenue
- **Override:** Can force with `forceOverride=true` and audit logging
- **Purpose:** Prevent data entry errors from corrupting P&L

**Read:** [API.md](./API.md#closeTrip)

---

## 🛠️ Common Tasks

### Set Up a New Test Tenant
```bash
# Interactive wizard
node scripts/tenant-setup-wizard.js --webapp https://...
```

### Test Connectivity to Backend
```bash
# Quick health check
node scripts/online-health-check.js

# Detailed release gate
node scripts/online-release-gate.js --tenant-a internal-tenant-1 --tenant-b pilot-tenant-1
```

### Import Data from Offline
```bash
# Dry run (shows what would be imported)
node scripts/migrate-tenant-data.js \
  --webhook https://... \
  --tenant internal-tenant-1 \
  --dry-run true

# Real import (idempotent)
node scripts/migrate-tenant-data.js \
  --webhook https://... \
  --tenant internal-tenant-1 \
  --token EDITOR_TOKEN
```

### Deploy Backend Code
```bash
# Using clasp (recommended)
npm install -g @google/clasp
clasp login
cd 1-ONLINE
clasp push                # Upload code
clasp deploy              # Create new version and get URL

# [Update 1-ONLINE/.env with new URL]
```

### Monitor Production Tenant
```bash
# Check error rate (manual - integrate with monitoring later)
node scripts/online-release-gate.js \
  --webapp PROD_URL \
  --tenant-a production-tenant-1

# Review audit log in spreadsheet
# Tenants sheet → Filter status=active → Review last mutations
```

---

## ⚠️ Troubleshooting

### "Endpoint Unreachable"
→ See [QUICKSTART.md#Troubleshooting](./QUICKSTART.md#-troubleshooting)

### "Unknown action: tenant-config"
→ Apps Script backend not fully deployed. Run `clasp deploy`.

### "List trips returns 0 rows"
→ No data seeded. Run `setupSheets()` then `seedSampleData()` in Apps Script editor.

### "Cross-tenant leak detected"
→ **CRITICAL SECURITY ISSUE.** See [AUTH_ROLES.md](./AUTH_ROLES.md) for audit steps.

**Full troubleshooting guide:** [QUICKSTART.md](./QUICKSTART.md#-troubleshooting)

---

## 📅 Rollout Schedule

| Phase | Timeline | Focus | Go/No-Go Criteria |
|-------|----------|-------|-------------------|
| **Wave 1** | Week 1 | Internal tenant only | All QA Phase 1-4 pass |
| **Wave 2** | Week 2-3 | Pilot tenant (1-2 customers) | Cross-tenant isolation verified |
| **Wave 3** | Week 3+ | Production tenants | Zero data leaks, zero auth bypasses |

**Hypercare:** 7-14 days post-deployment — monitor error rate, latency, quota usage

---

## 📞 Support & Questions

**Documentation:** Start with issue category:
- Setup → [QUICKSTART.md](./QUICKSTART.md)
- Architecture → [ARCHITECTURE.md](./ARCHITECTURE.md)
- API Contracts → [API.md](./API.md)
- Permissions → [AUTH_ROLES.md](./AUTH_ROLES.md)
- Deployment → [DEPLOY.md](./DEPLOY.md)

**If docs don't answer your question:**
1. Check terminal output for error message
2. Search repository for similar issues
3. Review latest test results in `tests/QA_RESULTS_*.md`
4. Contact tech lead with error trace + reproduction steps

---

## ✅ Completion Checklist (Pre-Rollout)

- [ ] QUICKSTART.md completed successfully
- [ ] Health check passes
- [ ] Phase 1-4 QA all pass
- [ ] Multi-tenant isolation verified
- [ ] Rollback procedure tested
- [ ] Monitoring dashboards configured
- [ ] Team trained on runbooks
- [ ] Signed off by tech lead

---

**Last Updated:** 2026-03-25  
**Version:** 1.0.0  
**Status:** Ready for Wave 1 (pending backend fixes)

[📖 Read Full QUICKSTART](./QUICKSTART.md) | [🚀 Deploy Now](./DEPLOY.md) | [🧪 Run Tests](./tests/ONLINE_RELEASE_GATE.md)
