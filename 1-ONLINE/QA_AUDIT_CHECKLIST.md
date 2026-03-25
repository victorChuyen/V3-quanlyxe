# 1-ONLINE QA Audit Checklist

## Pre-Flight

- [x] **WEBAPP_URL configured** in `/1-ONLINE/.env`
  - Value: `https://script.google.com/macros/s/AKfycbzxU8JI_q47JuZxjXoDPuZubYKIY3VJlso6ivcDgcaytIJy9a9H6mZKR0yU_93DsAv2/exec`

- [ ] **Google Apps Script deployed** and responding to requests
- [ ] **Spreadsheet linked** via `setupSheets()` completed
- [ ] **Test data seeded** (call `seedSampleData()` in Apps Script editor)

## Test Execution Phases

### Phase 1: Basic Connectivity (Mandatory)
Validates that Apps Script Web App is:
- Deployed and publicly accessible
- Responding to GET requests
- Schema recognized by backend

**Command:**
```bash
node 1-ONLINE/scripts/online-release-gate.js
```

Expected output:
```
✓ Tenant resolver active tenant
✓ Fallback not-found (for unknown tenant)
✓ List trips (for tenant A)
```

### Phase 2: Multi-Tenant Isolation (Recommended)
Validates cross-tenant security:
- Tenant A cannot read Tenant B data
- Unknown tenant falls back correctly
- Audit logging works for failed access attempts

**Command:**
```bash
node 1-ONLINE/scripts/online-release-gate.js \
  --tenant-b internal-tenant-2
```

Expected output:
```
✓ Isolation read probe (A->B key returns error)
✓ List trips tenant B
```

### Phase 3: Authorization Role Enforcement (Recommended)
Validates token scope:
- `user_tenant` tokens cannot mutate (read-only)
- `editor_tenant` tokens can mutate own tenant

**Command:**
```bash
node 1-ONLINE/scripts/online-release-gate.js \
  --user-token YOUR_USER_TOKEN
```

Expected output:
```
✓ Role enforcement user token mutation (returns error as expected)
```

### Phase 4: Trip Close Guard (Manual)
Validates business logic guard on closeTrip:
- Expense/Revenue ratio must be ≤ 120% (or `forceOverride=true`)

**How to execute manually:**
1. In Apps Script editor, find `closeTrip()` function
2. Create TEST tenant (or use internal test tenant)
3. Create trip with known values
4. Call closeTrip with invalid ratio → should fail
5. Call with `forceOverride=true` → should succeed

**Note:** Not auto-executed in release gate to avoid production data mutations.

---

## Quick Run (All Tests)

```bash
# Using default .env configuration (TENANT_A=internal-tenant-1)
node 1-ONLINE/scripts/online-release-gate.js

# With full multi-tenant checks
node 1-ONLINE/scripts/online-release-gate.js \
  --tenant-a internal-tenant-1 \
  --tenant-b internal-tenant-2 \
  --user-token $TENANT_USER_TOKEN
```

---

## Go/No-Go Criteria

**GO for Wave 1 when:**
- [x] Phase 1 passes (basic connectivity)
- [ ] Phase 2 passes (multi-tenant isolation)
- [ ] Phase 3 passes (authorization)
- [ ] Manual Phase 4 test completed successfully

**NO-GO if:**
- Apps Script not responding (network/deployment issue)
- Tenant isolation fail (security risk)
- Role enforcement fail (authorization risk)
- Any required check returns FAIL

---

## Troubleshooting

### Script returns exit code 2 (Missing Args)
**Solution:** Ensure environment has `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL` set.
```bash
# Verify:
cat 1-ONLINE/.env | grep VITE_GOOGLE
```

### "Cannot GET /macros/s/..." (404 error)
**Solution:** Apps Script deployment URL is incorrect or app was deleted.
- Check Google Cloud console → Apps Script projects
- Verify deployment is active
- Redeploy and update .env

###Tenant not found / Empty list
**Solution:** Spreadsheet not linked or no seed data.
- Run `setupSheets()` in Apps Script editor
- Run `seedSampleData()` to populate `Trips`, `Expenses`, etc.
- Retry test

### Isolation probe fails (data leaked)
**Solution:** CRITICAL SECURITY ISSUE
- Check `tenant_id` filtering in Apps Script code
- Verify `keyColumn` and `keyValue` filtering logic
- Redeploy with fix immediately
- Escalate to security team

---

## Sign-Off

Once all 4 phases pass, sign off:

- [ ] Phase 1 ✓ Basic Connectivity
- [ ] Phase 2 ✓ Multi-Tenant Isolation
- [ ] Phase 3 ✓ Authorization Role Enforcement
- [ ] Phase 4 ✓ Trip Close Guard (Manual)

**Signed:** ___________________________  
**Date:** ___________________________  
**Authorized to proceed:** Wave 1 rollout
