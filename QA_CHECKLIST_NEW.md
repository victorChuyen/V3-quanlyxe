# QA Checklist - FleetPro Desktop E2E Verification

**Date:** 2026-02-07  
**Version:** 1.1.0  
**Test Method:** Playwright Electron E2E + Database Verification

---

## Code Prefix Convention (VN) - Updated

| Entity | Prefix | Format | Example |
|--------|--------|--------|---------|
| Vehicle | XE | XE + 5 digits | `XE00012` |
| Driver | TX | TX + 5 digits | `TX00034` |
| Customer | KH | KH + 5 digits | `KH00120` |
| Route | TD | TD + 5 digits | `TD00008` |
| Trip | CD | CD + YYMM + 4 digits | `CD26020001` |
| Expense | CP | CP + YYMM + 4 digits | `CP26020001` |
| Maintenance | BT | BT + YYMM + 4 digits | `BT26020001` |

---

## Database Verification Summary

| Check | Expected | Result |
|-------|----------|--------|
| Foreign Key Constraints | Enabled | ⏳ |
| Vehicles ≥10 | 20 rows | ⏳ |
| Drivers ≥10 | 20 rows | ⏳ |
| Routes ≥10 | 15 rows | ⏳ |
| Customers ≥10 | 15 rows | ⏳ |
| Trips ≥10 | 60 rows | ⏳ |
| Expenses ≥10 | 95+ rows | ⏳ |
| Categories ≥5 | 7 rows | ⏳ |
| Accounting Periods | 6 rows | ⏳ |

---

## Test Execution Commands

```powershell
# Database Seed (with statistics)
npx electron scripts/db-seed-vn.js

# Database Verification (must exit 0)
npx electron scripts/db_verify.cjs

# E2E Tests
npm run build:desktop && npm run electron:build
npx playwright test e2e/app.spec.ts
```

---

## Summary

| Category | Status |
|----------|--------|
| Code Standards Updated | ⏳ |
| DB Seed with VN Codes | ⏳ |
| DB Integrity | ⏳ |
| E2E Tests | ⏳ |

**Overall Status:** ⏳ PENDING VERIFICATION

---

## Multi-tenant QA Audit Gate (1-ONLINE)

| Gate | Expected | Result |
|------|----------|--------|
| Tenant Resolver | `tenant-config` returns `ok` for active tenant | ⏳ |
| Tenant Not Found | unknown tenant returns `fallback=not-found` | ⏳ |
| API Failure Surface | backend failure returns `fallback=error` | ⏳ |
| Isolation Read | tenant A cannot see tenant B rows | ⏳ |
| Isolation Write | tenant A token cannot mutate tenant B | ⏳ |
| Role Enforcement | user role cannot call mutation actions | ⏳ |
| Trip Integrity Guard | close blocked when expense >120% revenue without override | ⏳ |
| Audit Logging | mutation creates row in `AuditLog` with tenant_id/actor/action | ⏳ |
| Migration Idempotency | import same dataset twice without duplicates | ⏳ |

Release gate for rollout:

- 0 critical cross-tenant leak
- 0 auth bypass
- 100% pass for `createTrip -> closeTrip` per tenant
