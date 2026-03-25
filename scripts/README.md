# Standardized Scripts Documentation

This directory contains the core operational scripts for the Fleet Management Application.
All legacy and redundant scripts have been removed to ensure a single source of truth.

## 1. Database Management `(npm run db:*)`
- **`db-reset.js`**: Resets the database to a clean state (Drop & Recreate tables).
- **`db-seed.js`**: Populates the database with comprehensive test data (2025 History + 2026 Current).
- **`db-migrate.js`**: Applies schema migrations.

## 2. Quality Assurance `(npm run qa:*)`
### Functional Tests
- **`qa-dashboard.js`**: Verifies Dashboard KPI, Revenue, Profit, and Trip counts.
- **`qa-trips.js`**: Verifies Trip data and Profit integrity (Revenue - Expenses).
- **`qa-vehicles.js`**: Verifies Vehicle CRUD and constraints (License Plate).
- **`qa-drivers.js`**: Verifies Driver CRUD and constraints (Phone/ID).
- **`qa-routes.js`**: Verifies Route data.
- **`qa-customers.js`**: Verifies Customer data.
- **`qa-expenses.js`**: Verifies Expense records.
- **`qa-maintenance.js`**: Verifies Maintenance Orders.
- **`qa-tab09-reports.cjs`**: Verifies Reporting logic.
- **`qa-dispatch.js`**: Verifies Dispatch operations.

### Advanced Logic Validation
- **`qa-logic.js`**: Checks for logical inconsistencies:
  - Duplicate Expenses (Double entry detection).
  - Trip Overlaps (Vehicle/Driver scheduling conflicts).
  - Maintenance Conflicts (Trip during maintenance).

### System Verification
- **`verify-settings-users.js`**: Checks Settings & User Management.
- **`verify-alerts-reports.js`**: Checks Alert system.

## 3. Build & Release
- **`pre-build-copy-db.js`**: Automatically copies `data.sqlite` to `demo.sqlite` before building.

---
**Note:** Always run `npm run qa:logic` before a release to ensure data integrity.
