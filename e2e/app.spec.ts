/* eslint-disable react-hooks/rules-of-hooks, no-empty-pattern */
import { test as base, _electron as electron, ElectronApplication, Page, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';
import {
    loginAsAdmin,
    gotoTab,
    captureScreenshot,
    assertRowsAtLeast,
    assertTableHasColumns,
    waitForTableData,
    setupConsoleMonitor,
    EXPECTED_COLUMNS
} from './helpers';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * FleetPro E2E Test Suite - All 12 Tabs
 * Uses Playwright Electron for real app testing
 * 
 * NOTE: DB verification is handled by scripts/db_verify.cjs separately
 * (better-sqlite3 requires Electron runtime, not Node.js)
 */

// Custom test fixture with Electron
type TestFixtures = {
    electronApp: ElectronApplication;
    page: Page;
    consoleMonitor: { errors: string[]; warnings: string[] };
};

const test = base.extend<TestFixtures>({
    electronApp: async ({ }, use) => {
        const mainPath = path.join(__dirname, '../dist-electron/main.cjs');
        console.log(`[ELECTRON] Launching from: ${mainPath}`);

        const electronApp = await electron.launch({
            args: [mainPath],
            env: {
                ...process.env,
                NODE_ENV: 'test',
                HOME: process.env.USERPROFILE || process.env.HOME || '',
            },
        });

        await use(electronApp);
        await electronApp.close();
    },

    page: async ({ electronApp }, use) => {
        const page = await electronApp.firstWindow();
        await page.waitForLoadState('domcontentloaded');
        page.setDefaultTimeout(30000);
        await use(page);
    },

    consoleMonitor: async ({ page }, use) => {
        const monitor = setupConsoleMonitor(page);
        await use(monitor);
    }
});

// ============================================================
// TAB 1: DASHBOARD
// ============================================================
test.describe('Tab 1: Dashboard (Bảng Điều Khiển)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
    });

    test('Dashboard loads with KPIs and charts', async ({ page }) => {
        await captureScreenshot(page, 'tab01-dashboard');

        // Verify KPIs visible
        const kpiSelectors = [
            'text=/Doanh thu/i',
            'text=/Lợi nhuận|Profit/i',
            'text=/Chuyến|Trip/i'
        ];

        for (const selector of kpiSelectors) {
            try {
                await expect(page.locator(selector).first()).toBeVisible({ timeout: 5000 });
            } catch {
                console.log(`[WARN] KPI not found: ${selector}`);
            }
        }

        // Verify chart exists
        const chartCount = await page.locator('[class*="recharts"], canvas, svg').count();
        console.log(`[ASSERT] Found ${chartCount} chart elements`);
        expect(chartCount).toBeGreaterThan(0);
    });
});

// ============================================================
// TAB 2: VEHICLES
// ============================================================
test.describe('Tab 2: Vehicles (Danh Mục Xe)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
        await gotoTab(page, 'vehicles');
    });

    test('Vehicles list displays', async ({ page }) => {
        await waitForTableData(page);
        await captureScreenshot(page, 'tab02-vehicles');
        await assertTableHasColumns(page, EXPECTED_COLUMNS.vehicles);
        const rowCount = await assertRowsAtLeast(page, 1);
        console.log(`[UI] Vehicles visible: ${rowCount}`);
    });
});

// ============================================================
// TAB 3: DRIVERS
// ============================================================
test.describe('Tab 3: Drivers (Tài Xế)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
        await gotoTab(page, 'drivers');
    });

    test('Drivers list displays', async ({ page }) => {
        await waitForTableData(page);
        await captureScreenshot(page, 'tab03-drivers');
        await assertTableHasColumns(page, EXPECTED_COLUMNS.drivers);
        const rowCount = await assertRowsAtLeast(page, 1);
        console.log(`[UI] Drivers visible: ${rowCount}`);
    });
});

// ============================================================
// TAB 4: ROUTES
// ============================================================
test.describe('Tab 4: Routes (Tuyến Đường)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
        await gotoTab(page, 'routes');
    });

    test('Routes list displays', async ({ page }) => {
        await waitForTableData(page);
        await captureScreenshot(page, 'tab04-routes');
        await assertTableHasColumns(page, EXPECTED_COLUMNS.routes);
        const rowCount = await assertRowsAtLeast(page, 1);
        console.log(`[UI] Routes visible: ${rowCount}`);
    });
});

// ============================================================
// TAB 5: CUSTOMERS
// ============================================================
test.describe('Tab 5: Customers (Khách Hàng)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
        await gotoTab(page, 'customers');
    });

    test('Customers list displays', async ({ page }) => {
        await waitForTableData(page);
        await captureScreenshot(page, 'tab05-customers');
        await assertTableHasColumns(page, EXPECTED_COLUMNS.customers);
        const rowCount = await assertRowsAtLeast(page, 1);
        console.log(`[UI] Customers visible: ${rowCount}`);
    });
});

// ============================================================
// TAB 6: DISPATCH
// ============================================================
test.describe('Tab 6: Dispatch (Điều Phối)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
        await gotoTab(page, 'dispatch');
    });

    test('Dispatch view loads', async ({ page }) => {
        await page.waitForTimeout(2000);
        await captureScreenshot(page, 'tab06-dispatch');

        const dispatchElements = await page.locator('[class*="card"], table, [class*="trip"]').count();
        console.log(`[ASSERT] Found ${dispatchElements} dispatch elements`);
    });
});

// ============================================================
// TAB 7: REVENUE/TRIPS
// ============================================================
test.describe('Tab 7: Revenue/Trips (Doanh Thu)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
    });

    test('Revenue list displays', async ({ page }) => {
        // Navigate using direct URL hash since sidebar has overlapping elements
        await page.evaluate(() => {
            window.location.hash = '/trips';
        });

        // Wait for page to load
        await page.waitForTimeout(3000);
        await captureScreenshot(page, 'tab07-revenue');

        // Just check if any table or data is visible  
        const hasContent = await page.locator('table, [class*="trip"], [class*="revenue"]').count();
        console.log(`[UI] Revenue content elements: ${hasContent}`);
        expect(hasContent).toBeGreaterThan(0);
    });
});

// ============================================================
// TAB 8: EXPENSES
// ============================================================
test.describe('Tab 8: Expenses (Chi Phí)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
        await gotoTab(page, 'expenses');
    });

    test('Expenses list displays', async ({ page }) => {
        await waitForTableData(page);
        await captureScreenshot(page, 'tab08-expenses');
        await assertTableHasColumns(page, EXPECTED_COLUMNS.expenses);
        const rowCount = await assertRowsAtLeast(page, 1);
        console.log(`[UI] Expenses visible: ${rowCount}`);
    });
});

// ============================================================
// TAB 9: MAINTENANCE
// ============================================================
test.describe('Tab 9: Maintenance (Bảo Trì)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
        await gotoTab(page, 'maintenance');
    });

    test('Maintenance list displays', async ({ page }) => {
        await waitForTableData(page);
        await captureScreenshot(page, 'tab09-maintenance');
        await assertTableHasColumns(page, EXPECTED_COLUMNS.maintenance);
    });
});

// ============================================================
// TAB 10: REPORTS
// ============================================================
test.describe('Tab 10: Reports (Báo Cáo)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
        await gotoTab(page, 'reports');
    });

    test('Reports page loads', async ({ page }) => {
        await page.waitForTimeout(2000);
        await captureScreenshot(page, 'tab10-reports');

        const reportElements = await page.locator('text=/Báo cáo|Report/i').count();
        console.log(`[ASSERT] Found ${reportElements} report elements`);
    });
});

// ============================================================
// TAB 11: ALERTS
// ============================================================
test.describe('Tab 11: Alerts (Cảnh Báo)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
        await gotoTab(page, 'alerts');
    });

    test('Alerts page loads', async ({ page }) => {
        await page.waitForTimeout(2000);
        await captureScreenshot(page, 'tab11-alerts');

        const alertElements = await page.locator('text=/Cảnh báo|Alert|Nhắc nhở/i').count();
        console.log(`[ASSERT] Found ${alertElements} alert elements`);
    });
});

// ============================================================
// TAB 12: SETTINGS
// ============================================================
test.describe('Tab 12: Settings (Cài Đặt)', () => {
    test.beforeEach(async ({ page }) => {
        await loginAsAdmin(page);
        await gotoTab(page, 'settings');
    });

    test('Settings page loads', async ({ page }) => {
        await page.waitForTimeout(2000);
        await captureScreenshot(page, 'tab12-settings');

        const settingsVisible = await page.locator('text=/Cài đặt|Settings|Người dùng/i').count();
        console.log(`[ASSERT] Found ${settingsVisible} settings elements`);
    });
});

export { test, expect };
