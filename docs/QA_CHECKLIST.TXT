# FleetPro QA Checklist - Complete Audit
> Generated: 2026-02-07 05:05
> Status: IN PROGRESS

---

## GIAI ĐOẠN 0: CODEBASE AUDIT ✅

### 0.1 Directory Structure
```
d:\AI-TOOL\app-quanlyxe\
├── src/                          # React Frontend
│   ├── components/     (78 files)  # UI Components
│   ├── contexts/       (1 file)    # AuthContext
│   ├── hooks/          (20 files)  # Custom hooks
│   ├── lib/            (5 files)   # Utils, data-adapter
│   ├── offline-db/     (27 files)  # Offline DB layer
│   │   ├── repositories/ (14 files)
│   │   └── services/     (11 files)
│   ├── pages/          (22 files)  # Page components
│   ├── services/       (4 files)   # LAN client
│   └── utils/          (6 files)
│
├── electron/                     # Electron Main Process
│   ├── main.ts         (44KB)     # IPC handlers (80+)
│   ├── preload.ts      (8KB)      # Context bridge
│   ├── auth.ts         (9KB)      # AuthManager
│   ├── services.ts     (13KB)     # Service adapters
│   ├── config.ts       (1KB)      # LAN config
│   └── database/
│       ├── schema.sql  (25KB)     # DB schema
│       ├── index.ts    (35KB)     # DatabaseManager
│       └── repositories.ts (10KB)
```

### 0.2 Database Tables (14 total)
| # | Table | Columns | Primary Key | Purpose |
|---|-------|---------|-------------|---------|
| 1 | users | 10 | id | Authentication |
| 2 | vehicles | 31 | id | Fleet master |
| 3 | drivers | 22 | id | Driver master |
| 4 | routes | 12 | id | Route master |
| 5 | customers | 17 | id | Customer master |
| 6 | expense_categories | 8 | id | Expense types |
| 7 | trips | 30 | id | Trip records |
| 8 | expenses | 21 | id | Expense records |
| 9 | expense_allocations | 8 | id | Cross-allocation |
| 10 | maintenance_orders | 20 | id | Maintenance |
| 11 | company_settings | 9 | id | Config |
| 12 | accounting_periods | 11 | id | Period closing |
| 13 | audit_logs | 8 | id | Audit trail |
| 14 | trip_audit_log | 10 | id | Trip audit |

### 0.3 Database Views (4 total)
- `trip_financials` - Revenue/Expense/Profit per trip
- `vehicle_performance` - Vehicle KPIs
- `driver_performance` - Driver KPIs
- (schema_version tracking)

### 0.4 Tab-to-Table Mapping
| Tab | Page File | Primary Tables | FK References |
|-----|-----------|----------------|---------------|
| 1. Bảng Điều Khiển | Dashboard.tsx | trips, expenses | All aggregates |
| 2. Danh Mục Xe | Vehicles.tsx | vehicles | None |
| 3. Danh Mục Tài Xế | Drivers.tsx | drivers | → vehicles |
| 4. Danh Mục Tuyến | Routes.tsx | routes | None |
| 5. Danh Mục KH | Customers.tsx | customers | None |
| 6. Doanh Thu | TripsRevenue.tsx | trips | → vehicles, drivers, routes, customers |
| 7. Chi Phí | Expenses.tsx | expenses | → trips, vehicles, drivers, categories |
| 8. Điều Phối | Dispatch.tsx | trips | (status updates) |
| 9. Bảo Trì | Maintenance.tsx | maintenance_orders | → vehicles |
| 10. Báo Cáo | Reports.tsx | trip_financials VIEW | All |
| 11. Cảnh Báo | Alerts.tsx | vehicles, drivers | (expiry warnings) |
| 12. Cài Đặt | Settings.tsx | users, company_settings | None |

---

## GIAI ĐOẠN 1: SEED DATA ⬜

### 1.1 Data Requirements
| Table | Min Rows | Required Columns | Status |
|-------|----------|------------------|--------|
| vehicles | 20 | ALL 31 cols | ⬜ |
| drivers | 20 | ALL 22 cols | ⬜ |
| routes | 15 | ALL 12 cols | ⬜ |
| customers | 15 | ALL 17 cols | ⬜ |
| trips | 60 | ALL 30 cols (mixed status) | ⬜ |
| expenses | 95+ | ALL 21 cols (7 categories) | ⬜ |
| expense_allocations | 10 | ALL 8 cols | ⬜ |
| maintenance_orders | 20 | ALL 20 cols | ⬜ |
| users | 6 | ALL 10 cols (6 roles) | ⬜ |

### 1.2 Verification Queries
```sql
-- Row counts
SELECT 'vehicles' as tbl, COUNT(*) as cnt FROM vehicles WHERE is_deleted=0
UNION ALL SELECT 'drivers', COUNT(*) FROM drivers WHERE is_deleted=0
UNION ALL SELECT 'routes', COUNT(*) FROM routes WHERE is_deleted=0
UNION ALL SELECT 'customers', COUNT(*) FROM customers WHERE is_deleted=0
UNION ALL SELECT 'trips', COUNT(*) FROM trips WHERE is_deleted=0
UNION ALL SELECT 'expenses', COUNT(*) FROM expenses WHERE is_deleted=0
UNION ALL SELECT 'maintenance_orders', COUNT(*) FROM maintenance_orders WHERE is_deleted=0;

-- Financial totals
SELECT 
  SUM(total_revenue) as total_revenue,
  (SELECT SUM(amount) FROM expenses WHERE status='confirmed' AND is_deleted=0) as total_expense
FROM trips WHERE is_deleted=0 AND status IN ('completed','closed');
```

---

## GIAI ĐOẠN 2: TAB QA ⬜

### Tab 1: Bảng Điều Khiển (Dashboard)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A | Load tab | No crash | ⬜ | |
| B | Widget counts | Match SQL | ⬜ | |
| C | Revenue card | Match SUM | ⬜ | |
| D | Charts render | Visible | ⬜ | |
| E | Console | No errors | ⬜ | |

### Tab 2: Danh Mục Xe (Vehicles)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A | Load | Table shows | ⬜ | |
| B | Create | New row | ⬜ | |
| C | Edit | Updated | ⬜ | |
| D | Delete | Soft delete | ⬜ | |
| E | Search | Filtered | ⬜ | |
| F | Columns | Chooser works | ⬜ | |
| G | Export | Excel OK | ⬜ | |
| H | Console | No errors | ⬜ | |

### Tab 3: Danh Mục Tài Xế (Drivers)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A-H | Same as Vehicles | | ⬜ | |

### Tab 4: Danh Mục Tuyến (Routes)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A-H | Same as Vehicles | | ⬜ | |

### Tab 5: Danh Mục Khách Hàng (Customers)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A-H | Same as Vehicles | | ⬜ | |

### Tab 6: Doanh Thu (TripsRevenue)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A | Load | Data shows | ⬜ | |
| B | Create trip | New row | ⬜ | |
| C | Confirm trip | Status=confirmed | ⬜ | |
| D | Edit revenue | Updated | ⬜ | |
| E | Close trip | Status=closed | ⬜ | |
| F | Date filter | Filtered | ⬜ | |
| G | Status filter | Filtered | ⬜ | |
| H | Totals | Match SQL | ⬜ | |
| I | Console | No errors | ⬜ | |

### Tab 7: Chi Phí (Expenses)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A | Load | Data shows | ⬜ | |
| B | Create expense | New row | ⬜ | |
| C | Link to trip | FK valid | ⬜ | |
| D | Confirm expense | Status=confirmed | ⬜ | |
| E | Allocation | Splits OK | ⬜ | |
| F | Category filter | Filtered | ⬜ | |
| G | Date filter | Filtered | ⬜ | |
| H | Totals | Match SQL | ⬜ | |
| I | Console | No errors | ⬜ | |

### Tab 8: Điều Phối (Dispatch)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A | Load | Pending trips | ⬜ | |
| B | Dispatch trip | Status=dispatched | ⬜ | |
| C | Start trip | Status=in_progress | ⬜ | |
| D | Complete trip | Status=completed | ⬜ | |
| E | Cancel trip | Status=cancelled | ⬜ | |
| F | Console | No errors | ⬜ | |

### Tab 9: Bảo Trì (Maintenance)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A | Load | Orders show | ⬜ | |
| B | Create order | New row | ⬜ | |
| C | Update status | Changed | ⬜ | |
| D | Complete | Status=completed | ⬜ | |
| E | Costs | Calculated | ⬜ | |
| F | Console | No errors | ⬜ | |

### Tab 10: Báo Cáo (Reports)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A | Load | Reports show | ⬜ | |
| B | Vehicle report | Data correct | ⬜ | |
| C | Driver report | Data correct | ⬜ | |
| D | Route report | Data correct | ⬜ | |
| E | Customer report | Data correct | ⬜ | |
| F | Revenue report | Totals match | ⬜ | |
| G | Date filter | Filtered | ⬜ | |
| H | Export Excel | File OK | ⬜ | |
| I | Console | No errors | ⬜ | |

### Tab 11: Cảnh Báo (Alerts)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A | Load | Warnings show | ⬜ | |
| B | Vehicle warnings | Insurance/Reg expiry | ⬜ | |
| C | Driver warnings | License/Health expiry | ⬜ | |
| D | Maintenance due | Upcoming | ⬜ | |
| E | Console | No errors | ⬜ | |

### Tab 12: Cài Đặt (Settings)
| Step | Action | Expected | Status | Evidence |
|------|--------|----------|--------|----------|
| A | Load | Tabs show | ⬜ | |
| B | Company info | Save works | ⬜ | |
| C | List users | Shows 6 | ⬜ | |
| D | Create user | New user | ⬜ | |
| E | Change password | Works | ⬜ | |
| F | Backup | File created | ⬜ | |
| G | Restore | Data restored | ⬜ | |
| H | Console | No errors | ⬜ | |

---

## GIAI ĐOẠN 3: CROSS-TAB INTEGRATION ⬜

| # | Scenario | Status | Evidence |
|---|----------|--------|----------|
| 1 | Full flow: Vehicle→Driver→Trip→Revenue→Expense→Report | ⬜ | |
| 2 | Edit revenue → Profit updates | ⬜ | |
| 3 | Delete trip → No orphans | ⬜ | |
| 4 | Maintenance → Alerts → Dispatch blocked | ⬜ | |
| 5 | Batch expense → Totals correct | ⬜ | |

---

## GIAI ĐOẠN 4: OFFLINE VERIFICATION ⬜

| Step | Action | Status | Evidence |
|------|--------|--------|----------|
| 1 | Disable network | ⬜ | |
| 2 | Open app | ⬜ | |
| 3 | Test 12 tabs | ⬜ | |
| 4 | DevTools: No fetch calls | ⬜ | |

---

## GIAI ĐOẠN 5: BUILD & SMOKE TEST ⬜

| Step | Action | Status | Evidence |
|------|--------|--------|----------|
| 1 | npm run build:win | ⬜ | |
| 2 | Install on clean machine | ⬜ | |
| 3 | Launch app | ⬜ | |
| 4 | Login works | ⬜ | |
| 5 | All 12 tabs accessible | ⬜ | |
| 6 | Data persists after restart | ⬜ | |

---

## SUMMARY

| Phase | Status | Notes |
|-------|--------|-------|
| 0. Codebase Audit | ✅ COMPLETE | 14 tables, 4 views, 12 tabs mapped |
| 1. Seed Data | ⬜ PENDING | db-seed-vn.js ready |
| 2. Tab QA | ⬜ PENDING | |
| 3. Integration | ⬜ PENDING | |
| 4. Offline | ⬜ PENDING | |
| 5. Build | ⬜ PENDING | |
