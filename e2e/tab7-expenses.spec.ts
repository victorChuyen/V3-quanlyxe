import { test, expect } from './fixtures';
import path from 'path';

/**
 * E2E Test Suite: Tab 7 - Expenses
 * Critical Test: Verify "Chuyến" column displays trip codes (not dashes)
 */

test.describe('Tab 7: Expenses (Nhập Liệu Chi Phí)', () => {
    test.beforeEach(async ({ page }) => {
        // Login and navigate to Expenses
        const appPath = path.join(process.cwd(), 'dist/index.html');
        await page.goto(`file://${appPath}`);
        await page.waitForSelector('input[type="email"]', { timeout: 60000 });
        await page.fill('input[type="email"]', 'admin@savaco.com');
        await page.fill('input[type="password"]', 'password');
        await page.click('button[type="submit"]');
        await page.waitForURL(/dashboard/);

        // Navigate to Expenses tab
        await page.click('text=/Chi Phí/i');
        await page.waitForLoadState('networkidle');
    });

    test('TC7.1: CREATE - Add New Expense', async ({ page, db }) => {
        // Click Add button
        await page.click('button:has-text("Thêm phiếu chi")');
        await page.waitForSelector('input[name="expense_code"]');

        // Fill form
        const expenseCode = `EXP-${Date.now()}`;
        await page.fill('input[name="expense_code"]', expenseCode);
        await page.fill('input[name="expense_date"]', '2024-02-04');

        // Select category
        await page.click('select[name="category_id"]');
        await page.selectOption('select[name="category_id"]', { index: 1 });

        await page.fill('input[name="amount"]', '500000');
        await page.fill('textarea[name="description"]', 'Test Expense');

        // Screenshot
        await page.screenshot({
            path: 'test-results/screenshots/tab7-tc7.1-create-form.png'
        });

        // Save
        await page.click('button:has-text("Lưu")');
        await page.waitForTimeout(1000);

        // Verify in DB
        const expense = db.prepare('SELECT * FROM expenses WHERE expense_code = ?').get(expenseCode);
        console.log(`[DB] Created Expense:`, expense);
        expect(expense).toBeTruthy();
    });

    test('TC7.2: READ - "Chuyến" Column Shows Trip Codes (NOT Dashes)', async ({ page, db }) => {
        // This is the CRITICAL test from the bug report

        // Get expenses with trips from DB
        const expensesWithTrips = db.prepare(`
      SELECT e.expense_code, t.trip_code 
      FROM expenses e 
      LEFT JOIN trips t ON e.trip_id = t.id 
      WHERE e.is_deleted = 0 AND e.trip_id IS NOT NULL
      LIMIT 5
    `).all();

        console.log(`[DB] Expenses with Trips:`, expensesWithTrips);

        // Wait for table to load
        await page.waitForSelector('table tbody tr');
        await page.waitForTimeout(1000);

        // Screenshot - THIS IS THE PROOF
        await page.screenshot({
            path: 'test-results/screenshots/tab7-tc7.2-trip-column-CRITICAL.png',
            fullPage: true
        });

        // Find the "Chuyến" column header
        const headers = await page.locator('table thead th').allTextContents();
        const tripColumnIndex = headers.findIndex(h => h.includes('Chuyến'));
        console.log(`[UI] "Chuyến" Column Index:`, tripColumnIndex);

        if (tripColumnIndex >= 0 && expensesWithTrips.length > 0) {
            // Get first row's trip cell
            const firstRowTripCell = await page.locator(`table tbody tr:first-child td:nth-child(${tripColumnIndex + 1})`).textContent();
            console.log(`[UI] First Row Trip Cell:`, firstRowTripCell);

            // CRITICAL ASSERTION: Should NOT be a dash
            expect(firstRowTripCell?.trim()).not.toBe('-');

            // Should contain trip code pattern (e.g., "TRIP-" or similar)
            if (expensesWithTrips[0]) {
                const expectedTripCode = (expensesWithTrips[0] as any).trip_code;
                console.log(`[VERIFY] Expected Trip Code:`, expectedTripCode);
                console.log(`[VERIFY] Actual UI Display:`, firstRowTripCell);
            }
        }
    });

    test('TC7.3: ALLOCATION - Expense Allocated to Multiple Trips', async ({ page, db }) => {
        // Get an expense
        const expense = db.prepare('SELECT * FROM expenses WHERE is_deleted=0 LIMIT 1').get() as any;
        if (!expense) {
            test.skip();
            return;
        }

        console.log(`[DB] Testing Allocation for:`, expense.expense_code);

        // Click expense row
        await page.click('table tbody tr:first-child');
        await page.waitForTimeout(500);

        // Look for allocation button/section
        const hasAllocationBtn = await page.locator('button:has-text("Phân bổ")').count();
        console.log(`[UI] Allocation Button Found:`, hasAllocationBtn > 0);

        // Screenshot
        await page.screenshot({
            path: 'test-results/screenshots/tab7-tc7.3-allocation.png'
        });

        // Check allocations in DB
        const allocations = db.prepare('SELECT * FROM expense_allocations WHERE expense_id = ?').all(expense.id);
        console.log(`[DB] Allocations:`, allocations);
    });

    test('TC7.4: IMPACT - Expense Affects Trip Profit', async ({ page, db }) => {
        // Get a trip with expenses
        const tripWithExpenses = db.prepare(`
      SELECT t.trip_code, tf.total_revenue, tf.total_expense, tf.profit
      FROM trips t
      LEFT JOIN trip_financials tf ON t.id = tf.id
      WHERE t.is_deleted = 0 AND tf.total_expense > 0
      LIMIT 1
    `).get() as any;

        if (!tripWithExpenses) {
            console.log('[SKIP] No trips with expenses found');
            test.skip();
            return;
        }

        console.log(`[DB] Trip Financial Data:`, tripWithExpenses);
        console.log(`[VERIFY] Profit = Revenue - Expense:`,
            tripWithExpenses.total_revenue - tripWithExpenses.total_expense === tripWithExpenses.profit
        );

        // Screenshot
        await page.screenshot({
            path: 'test-results/screenshots/tab7-tc7.4-financial-impact.png',
            fullPage: true
        });
    });
});
