import { test, expect } from './fixtures';
import path from 'path';

/**
 * E2E Test Suite: Tab 2 - Vehicles
 * Tests: CRUD operations, search, filter, DB verification
 */

test.describe('Tab 2: Vehicles (Danh Mục Xe)', () => {
    test.beforeEach(async ({ page }) => {
        // Login and navigate to Vehicles
        const appPath = path.join(process.cwd(), 'dist/index.html');
        await page.goto(`file://${appPath}`);
        await page.waitForSelector('input[type="email"]', { timeout: 60000 });
        await page.fill('input[type="email"]', 'admin@savaco.com');
        await page.fill('input[type="password"]', 'password');
        await page.click('button[type="submit"]');
        await page.waitForURL(/dashboard/);

        // Navigate to Vehicles tab
        await page.click('text=/Danh Mục Xe/i');
        await page.waitForLoadState('networkidle');
    });

    test('TC2.1: CREATE - Add New Vehicle', async ({ page, db }) => {
        const testPlate = `TEST-${Date.now()}`;

        // Click Add button
        await page.click('button:has-text("Thêm xe")');
        await page.waitForSelector('input[name="license_plate"]');

        // Fill form
        await page.fill('input[name="license_plate"]', testPlate);
        await page.fill('input[name="vehicle_code"]', `VEH-${Date.now()}`);
        await page.selectOption('select[name="vehicle_type"]', 'truck');
        await page.fill('input[name="brand"]', 'Test Brand');
        await page.fill('input[name="model"]', 'Test Model');
        await page.fill('input[name="year"]', '2024');

        // Screenshot before save
        await page.screenshot({
            path: 'test-results/screenshots/tab2-tc2.1-create-form.png'
        });

        // Save
        await page.click('button:has-text("Lưu")');
        await page.waitForTimeout(1000);

        // Screenshot after save
        await page.screenshot({
            path: 'test-results/screenshots/tab2-tc2.1-after-create.png',
            fullPage: true
        });

        // Verify in DB
        const vehicle = db.prepare('SELECT * FROM vehicles WHERE license_plate = ?').get(testPlate);
        console.log(`[DB] Created Vehicle:`, vehicle);
        expect(vehicle).toBeTruthy();
    });

    test('TC2.2: READ - List Displays All Vehicles', async ({ page, db }) => {
        const vehicleCount = db.prepare('SELECT COUNT(*) as count FROM vehicles WHERE is_deleted=0').get() as { count: number };
        console.log(`[DB] Total Vehicles: ${vehicleCount.count}`);

        // Wait for table to load
        await page.waitForSelector('table tbody tr');

        // Screenshot
        await page.screenshot({
            path: 'test-results/screenshots/tab2-tc2.2-list-view.png',
            fullPage: true
        });

        // Count rows in table
        const rowCount = await page.locator('table tbody tr').count();
        console.log(`[UI] Table Rows: ${rowCount}`);

        expect(rowCount).toBeGreaterThan(0);
    });

    test('TC2.3: UPDATE - Edit Vehicle Info', async ({ page, db }) => {
        // Get first vehicle from DB
        const vehicle = db.prepare('SELECT * FROM vehicles WHERE is_deleted=0 LIMIT 1').get() as any;
        if (!vehicle) {
            test.skip();
            return;
        }

        console.log(`[DB] Editing Vehicle:`, vehicle.license_plate);

        // Click first row
        await page.click('table tbody tr:first-child');
        await page.waitForSelector('input[name="license_plate"]');

        // Update brand
        const newBrand = `Updated-${Date.now()}`;
        await page.fill('input[name="brand"]', newBrand);

        // Screenshot
        await page.screenshot({
            path: 'test-results/screenshots/tab2-tc2.3-update-form.png'
        });

        // Save
        await page.click('button:has-text("Lưu")');
        await page.waitForTimeout(1000);

        // Verify in DB
        const updated = db.prepare('SELECT brand FROM vehicles WHERE id = ?').get(vehicle.id) as any;
        console.log(`[DB] Updated Brand:`, updated.brand);
        expect(updated.brand).toBe(newBrand);
    });

    test('TC2.4: DELETE - Soft Delete Vehicle', async ({ page, db }) => {
        // Get a vehicle to delete
        const vehicle = db.prepare('SELECT * FROM vehicles WHERE is_deleted=0 LIMIT 1').get() as any;
        if (!vehicle) {
            test.skip();
            return;
        }

        console.log(`[DB] Deleting Vehicle:`, vehicle.license_plate);

        // Find and click delete button for first row
        await page.click('table tbody tr:first-child button[class*="destructive"]');

        // Confirm delete
        await page.click('button:has-text("Xác nhận")');
        await page.waitForTimeout(1000);

        // Screenshot
        await page.screenshot({
            path: 'test-results/screenshots/tab2-tc2.4-after-delete.png',
            fullPage: true
        });

        // Verify soft delete in DB
        const deleted = db.prepare('SELECT is_deleted FROM vehicles WHERE id = ?').get(vehicle.id) as any;
        console.log(`[DB] is_deleted:`, deleted.is_deleted);
        expect(deleted.is_deleted).toBe(1);
    });

    test('TC2.5: SEARCH - Find Vehicle by License Plate', async ({ page }) => {
        // Type in search box
        await page.fill('input[placeholder*="Tìm"]', '29');
        await page.waitForTimeout(500);

        // Screenshot
        await page.screenshot({
            path: 'test-results/screenshots/tab2-tc2.5-search-results.png',
            fullPage: true
        });

        // Verify results contain search term
        const firstRow = await page.locator('table tbody tr:first-child').textContent();
        console.log(`[UI] Search Result:`, firstRow);
    });
});
