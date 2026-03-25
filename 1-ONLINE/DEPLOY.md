# Deployment & Admin Examples — 1-ONLINE

This document contains quick commands and examples to:

- set the `SPREADSHEET_ID` for the Apps Script project via the Web App admin endpoint
- deploy the Apps Script project using `clasp` (optional)

1) Set `SPREADSHEET_ID` via Web App (curl)

Replace `WEBAPP_URL` with your deployed Apps Script Web App exec URL and `ADMIN_TOKEN` with the token you stored in Script Properties.

```bash
curl -X POST "WEBAPP_URL" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "setSpreadsheetId",
    "adminToken": "YOUR_ADMIN_TOKEN",
    "spreadsheetId": "1SFXH7xwlMAGxjh-Y5PCglkadgxVVe5xRaEZZeewJv_o"
  }'
```

Or pass a spreadsheet edit URL instead of `spreadsheetId`:

```bash
curl -X POST "WEBAPP_URL" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "setSpreadsheetId",
    "adminToken": "YOUR_ADMIN_TOKEN",
    "spreadsheetUrl": "https://docs.google.com/spreadsheets/d/1SFX.../edit?usp=sharing"
  }'
```

2) Set `SPREADSHEET_ID` via browser fetch (example)

```js
await fetch('WEBAPP_URL', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    type: 'setSpreadsheetId',
    adminToken: 'YOUR_ADMIN_TOKEN',
    spreadsheetId: '1SFXH7xwlMAGxjh-Y5PCglkadgxVVe5xRaEZZeewJv_o'
  })
});
```

3) Running `setupSheets()` and `seedSampleData()`

- After the Spreadsheet ID is set in Script Properties, open the Apps Script project editor (https://script.google.com), select `setupSheets` and run it to create tabs and headers.
- Run `seedSampleData()` to append example rows. Use `seedSampleData(limitPerSheet, overwrite)` if needed.

4) Optional: Deploy with `clasp` from this repo

Prerequisites: Node.js and `@google/clasp`.

```bash
npm install -g @google/clasp
clasp login
cd 1-ONLINE
# initialize clasp project (if starting new)
clasp create --type standalone --title "FleetPro V3 Backend" --rootDir ./
# push local files to Apps Script
clasp push
# deploy a new version and get exec URL
clasp deploy --description "Initial FleetPro V3 backend" --versionNumber 1
```

Notes:
- `clasp` deploys the current files to Google Apps Script and can be scripted for CI/CD. See https://developers.google.com/apps-script/guides/clasp for details.
- `setupSheets()` must be executed with an account that has edit access to the target spreadsheet.

5) Rollout plan (Phase 7)

- Wave 1: internal tenant only.
- Wave 2: pilot tenant (1-2 tenants).
- Wave 3: production tenants.

For each wave:

- verify `tenant-config` health
- verify A/B tenant isolation read/write
- verify trip close flow + guard
- monitor script errors, latency, quota

6) Rollback runbook

- If tenant-specific errors occur, switch tenant storage immediately:
  - update `Tenants.spreadsheet_id` for impacted tenant to last-known-good spreadsheet
- If global backend regression occurs:
  - redeploy previous Apps Script version in `clasp`
  - keep tenant rows unchanged, only roll backend code/version back
- Post-rollback checklist:
  - smoke `tenant-config`
  - smoke `list trips/expenses`
  - smoke `createTrip/closeTrip`

7) Hypercare monitoring (7-14 days)

- Track by tenant:
  - error rate
  - latency
  - quota/retry count
  - mutation failure reasons (`tenant_scope_violation`, `trip_close_guard`, etc.)

If you'd like, I can also generate a small Node.js script (using `node-fetch`) to call the admin endpoint and verify the result — tell me and I'll add it to `1-ONLINE/scripts/`.
