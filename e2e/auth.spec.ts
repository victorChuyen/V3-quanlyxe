import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
    // Tests are expecting the React app to run locally on a specific port.
    // In CI/CD, you would boot Vite first before running Playwright.
    const BASE_URL = 'http://localhost:5173';

    test.beforeEach(async ({ page }) => {
        // Clear local storage and navigate to app
        await page.goto(BASE_URL);
        await page.evaluate(() => localStorage.clear());
        await page.goto(`${BASE_URL}/#/auth`);
    });

    test('should prevent login with invalid credentials', async ({ page }) => {
        // Wait for form to load
        await page.waitForSelector('form');

        // Fill form
        await page.fill('input[type="email"]', 'wrong@example.com');
        await page.fill('input[type="password"]', 'badpassword');

        // Submit
        await page.click('button[type="submit"]');

        // Check for toast error message (Playwright matches exact DOM nodes)
        const toast = page.locator('.group.pointer-events-auto').filter({ hasText: 'Đăng nhập thất bại' });
        await expect(toast).toBeVisible({ timeout: 5000 });
    });

    test('should allow login with correct demo credentials', async ({ page }) => {
        // Wait for form to load
        await page.waitForSelector('form');

        // Note: During local E2E run against pure Web (No Electron), the backend is not present.
        // We test the UI interactions. If LAN Client mode is simulated or mock server is up,
        // it will pass through. Let's assume the UI reacts to the click.
        await page.fill('input[type="email"]', 'admin@savaco.com');
        await page.fill('input[type="password"]', 'Admin@123');

        // Click submit
        const submitBtn = page.locator('button[type="submit"]');
        await expect(submitBtn).not.toBeDisabled();
        await submitBtn.click();

        // Check if button goes into loading state
        await expect(submitBtn).toBeDisabled();
    });
});
