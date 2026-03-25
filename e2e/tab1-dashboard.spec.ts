import { test, expect } from './fixtures';
import path from 'path';

/**
 * E2E Test Suite: Tab 1 - Dashboard
 * Tests: KPI display, charts, data accuracy
 */

test.describe('Tab 1: Dashboard (Bảng Điều Khiển)', () => {
    test.beforeEach(async ({ page }) => {
        // Add debug logging
        page.on('console', msg => console.log('PAGE LOG:', msg.text()));
        page.on('pageerror', err => console.log('PAGE ERROR:', err));

        // Login first
        const appPath = path.join(process.cwd(), 'dist/index.html');
        console.log(`[TEST] Loading app from: ${appPath}`);
        await page.goto(`file://${appPath}`);

        // Wait for app to initialize
        await page.waitForLoadState('domcontentloaded');
        console.log('[TEST] DOM loaded');

        // CRITICAL: Clear localStorage to force fresh login
        await page.evaluate(() => localStorage.clear());
        console.log('[TEST] localStorage cleared');

        // Wait a bit for React to render and check if we need to navigate to auth
        await page.waitForTimeout(2000);

        // Check current URL - if not on auth page, navigate there
        const currentUrl = page.url();
        console.log(`[TEST] Current URL: ${currentUrl}`);

        if (!currentUrl.includes('#/auth')) {
            console.log('[TEST] Not on auth page, navigating to #/auth');
            await page.goto(`file://${appPath}#/auth`);
            await page.waitForLoadState('domcontentloaded');
        }

        // Wait for login form to be visible
        await page.waitForSelector('input[id="email"]', { timeout: 30000 });
        console.log('[TEST] Login form visible');

        // Fill login form - use id selector instead of type
        await page.fill('input[id="email"]', 'admin@savaco.com');
        await page.fill('input[id="password"]', 'Admin@123');
        console.log('[TEST] Login credentials filled');

        // Click login button
        await page.click('button[type="submit"]');
        console.log('[TEST] Login button clicked');

        // Wait for navigation - Electron uses hash routing
        await page.waitForURL(/\/#\//, { timeout: 30000 });
        console.log('[TEST] Navigation to hash route detected');

        // Wait for dashboard to load
        await page.waitForSelector('text=/Bảng Điều Khiển/i', { timeout: 30000 });
        console.log('[TEST] Dashboard loaded');

        // Wait for data to load
        await page.waitForTimeout(2000);
        console.log('[TEST] Data load wait complete');

        // Close any open modals/dialogs that might block the view
        const closeButton = page.locator('button:has-text("Close"), button:has-text("Hủy bỏ"), button:has-text("×")');
        const closeButtonCount = await closeButton.count();
        if (closeButtonCount > 0) {
            await closeButton.first().click();
            console.log('[TEST] Closed modal dialog');
            await page.waitForTimeout(500);
        }
    });

    test('TC1.1: KPI Cards Display Correctly', async ({ page, db }) => {
        // Take screenshot of dashboard
        await page.screenshot({
            path: 'test-results/screenshots/tab1-tc1.1-dashboard-overview.png',
            fullPage: true
        });

        // Verify Revenue KPI
        const revenueKPI = await page.locator('text=/Tổng doanh thu/i').first();
        await expect(revenueKPI).toBeVisible({ timeout: 10000 });
        console.log('[TEST] Revenue KPI visible');

        // Verify Profit KPI
        const profitKPI = await page.locator('text=/Lợi nhuận/i').first();
        await expect(profitKPI).toBeVisible({ timeout: 10000 });
        console.log('[TEST] Profit KPI visible');

        // Verify Trips KPI
        const tripsKPI = await page.locator('text=/Chuyến hàng/i').first();
        await expect(tripsKPI).toBeVisible({ timeout: 10000 });
        console.log('[TEST] Trips KPI visible');

        // Verify System KPI
        const systemKPI = await page.locator('text=/Hệ thống/i').first();
        await expect(systemKPI).toBeVisible({ timeout: 10000 });
        console.log('[TEST] System KPI visible');

        // Database verification
        const vehicleCount = db.prepare('SELECT COUNT(*) as count FROM vehicles WHERE is_deleted=0').get() as { count: number };
        console.log(`[DB] Vehicle Count: ${vehicleCount.count}`);

        // Verify Revenue KPI
        const revenueResult = db.prepare(`
      SELECT SUM(total_revenue) as total 
      FROM trips 
      WHERE status IN ('completed', 'closed') AND is_deleted=0
    `).get() as { total: number | null };
        const totalRevenue = revenueResult.total || 0;
        console.log(`[DB] Total Revenue: ${totalRevenue}`);

        // Check if revenue is displayed (should be > 0 if we have completed trips)
        if (totalRevenue > 0) {
            const revenueText = await page.locator('text=/Doanh thu/i').first().textContent();
            console.log(`[UI] Revenue Text: ${revenueText}`);
        }
    });

    test('TC1.2: Charts Load Data', async ({ page }) => {
        // Wait for charts to render
        await page.waitForTimeout(2000);

        // Take screenshot of charts section
        await page.screenshot({
            path: 'test-results/screenshots/tab1-tc1.2-charts.png',
            fullPage: true
        });

        // Verify chart containers exist
        const chartContainers = await page.locator('[class*="recharts"]').count();
        console.log(`[UI] Chart Containers Found: ${chartContainers}`);

        expect(chartContainers).toBeGreaterThan(0);
    });

    test('TC1.3: Recent Activity Displays', async ({ page, db }) => {
        // Check for recent trips
        const recentTrips = db.prepare(`
      SELECT COUNT(*) as count 
      FROM trips 
      WHERE is_deleted=0 
      ORDER BY created_at DESC 
      LIMIT 5
    `).get() as { count: number };

        console.log(`[DB] Recent Trips Count: ${recentTrips.count}`);

        // Take screenshot
        await page.screenshot({
            path: 'test-results/screenshots/tab1-tc1.3-recent-activity.png',
            fullPage: true
        });
    });
});
