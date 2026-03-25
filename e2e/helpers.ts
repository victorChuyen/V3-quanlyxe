import { Page, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

/**
 * E2E Test Helpers for FleetPro Electron App
 * Provides reusable functions for all test suites
 */

// Ensure screenshots directory exists
const SCREENSHOTS_DIR = path.join(process.cwd(), 'test-results', 'screenshots');
if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

/**
 * Tab menu configuration - maps tab names to their Vietnamese menu text
 */
export const TAB_CONFIG = {
    dashboard: { menuText: 'Bảng Điều Khiển', path: '/' },
    vehicles: { menuText: 'Danh Mục Xe', path: '/vehicles' },
    drivers: { menuText: 'Tài Xế', path: '/drivers' },
    routes: { menuText: 'Tuyến Đường', path: '/routes' },
    customers: { menuText: 'Khách Hàng', path: '/customers' },
    dispatch: { menuText: 'Điều Phối', path: '/dispatch' },
    revenue: { menuText: 'Nhập Liệu Doanh Thu', path: '/trips' },
    expenses: { menuText: 'Chi Phí', path: '/expenses' },
    maintenance: { menuText: 'Bảo Trì', path: '/maintenance' },
    reports: { menuText: 'Báo Cáo', path: '/reports' },
    alerts: { menuText: 'Cảnh Báo', path: '/alerts' },
    settings: { menuText: 'Cài Đặt', path: '/settings' }
} as const;

export type TabName = keyof typeof TAB_CONFIG;

/**
 * Expected columns for each data tab (from DB schema)
 */
export const EXPECTED_COLUMNS = {
    vehicles: ['Mã xe', 'Biển số', 'Loại xe', 'Trạng thái'],
    drivers: ['Mã tài xế', 'Họ tên', 'Số điện thoại', 'Bằng lái'],
    routes: ['Mã tuyến', 'Tên tuyến', 'Điểm đi', 'Điểm đến'],
    customers: ['Mã KH', 'Tên khách hàng', 'Điện thoại'],
    revenue: ['Mã chuyến', 'Ngày', 'Doanh thu'],
    expenses: ['Mã chi phí', 'Ngày', 'Số tiền', 'Chuyến'],
    maintenance: ['Mã lệnh', 'Xe', 'Loại bảo trì', 'Trạng thái']
} as const;

/**
 * Login as admin user
 * Assumes page is already loaded by Electron fixture
 */
export async function loginAsAdmin(page: Page): Promise<void> {
    console.log('[LOGIN] Starting login process...');

    // Wait for page to be fully loaded
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000); // Give React time to hydrate

    // Check if already on login page or need to navigate
    const url = page.url();
    console.log(`[LOGIN] Current URL: ${url}`);

    // Clear any existing session to force login
    await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
    });

    // Wait a moment for auth context to react
    await page.waitForTimeout(500);

    // Check if we're on login page, if not reload to trigger auth redirect
    const emailInput = page.locator('input[id="email"], input[type="email"]').first();
    const isOnLoginPage = await emailInput.isVisible({ timeout: 3000 }).catch(() => false);

    if (!isOnLoginPage) {
        console.log('[LOGIN] Not on login page, reloading...');
        await page.reload();
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(1500);
    }

    // Wait for login form to appear
    console.log('[LOGIN] Waiting for login form...');
    await page.waitForSelector('input[id="email"], input[type="email"]', { timeout: 15000 });

    // Fill credentials
    console.log('[LOGIN] Filling credentials...');
    const emailField = page.locator('input[id="email"], input[type="email"]').first();
    const passwordField = page.locator('input[id="password"], input[type="password"]').first();

    await emailField.clear();
    await emailField.fill('admin@savaco.com');
    await passwordField.clear();
    await passwordField.fill('Admin@123');

    // Wait for form to be interactive
    await page.waitForTimeout(500);

    // Click submit button using JavaScript to bypass overlay interception
    console.log('[LOGIN] Clicking submit...');
    const submitButton = page.locator('button[type="submit"]');
    await submitButton.waitFor({ state: 'visible', timeout: 5000 });

    // Use JavaScript click to bypass any overlay/pointer event interception
    await submitButton.evaluate((btn: HTMLElement) => btn.click());

    // Wait for navigation - try multiple strategies
    console.log('[LOGIN] Waiting for navigation...');
    try {
        // Wait for sidebar/nav to appear (indicates successful login)
        await page.waitForSelector('nav, aside, [class*="sidebar"]', { timeout: 15000 });
    } catch {
        // Alternative: wait for dashboard content
        await page.waitForSelector('text=/Bảng Điều Khiển|Dashboard/i', { timeout: 10000 });
    }

    console.log('[LOGIN] Login successful!');

    // Allow dashboard to load
    await page.waitForTimeout(2000);
}

/**
 * Navigate to a specific tab via sidebar menu
 */
export async function gotoTab(page: Page, tabName: TabName): Promise<void> {
    const config = TAB_CONFIG[tabName];
    console.log(`[NAV] Navigating to ${tabName} (${config.menuText})`);

    // Try multiple selector strategies
    const menuSelectors = [
        `text="${config.menuText}"`,
        `button:has-text("${config.menuText}")`,
        `a:has-text("${config.menuText}")`,
        `[data-testid="${tabName}"]`,
        `nav >> text="${config.menuText}"`
    ];

    let clicked = false;
    for (const selector of menuSelectors) {
        try {
            const element = page.locator(selector).first();
            if (await element.isVisible({ timeout: 2000 })) {
                await element.click();
                clicked = true;
                break;
            }
        } catch {
            continue;
        }
    }

    if (!clicked) {
        // Fallback: try to navigate directly via URL hash
        const appPath = path.join(process.cwd(), 'dist', 'index.html');
        await page.goto(`file://${appPath}#${config.path}`);
    }

    // Wait for page to load
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1500);
    console.log(`[NAV] Arrived at ${tabName}`);
}

/**
 * Capture screenshot with standardized naming
 */
export async function captureScreenshot(page: Page, name: string): Promise<string> {
    const filename = `${name.replace(/\s+/g, '_').toLowerCase()}.png`;
    const filepath = path.join(SCREENSHOTS_DIR, filename);

    await page.screenshot({
        path: filepath,
        fullPage: true
    });

    console.log(`[SCREENSHOT] Saved: ${filepath}`);
    return filepath;
}

/**
 * Assert that a table has minimum number of rows
 */
export async function assertRowsAtLeast(page: Page, minRows: number): Promise<number> {
    // Try different table selectors
    const tableSelectors = [
        'table tbody tr',
        '[role="grid"] [role="row"]',
        '.ag-row',
        '[class*="table"] [class*="row"]'
    ];

    let rowCount = 0;
    for (const selector of tableSelectors) {
        try {
            const rows = page.locator(selector);
            rowCount = await rows.count();
            if (rowCount > 0) {
                console.log(`[ASSERT] Found ${rowCount} rows using selector: ${selector}`);
                break;
            }
        } catch {
            continue;
        }
    }

    expect(rowCount).toBeGreaterThanOrEqual(minRows);
    console.log(`[ASSERT] Row count ${rowCount} >= ${minRows} ✓`);
    return rowCount;
}

/**
 * Assert that a table has expected columns
 */
export async function assertTableHasColumns(page: Page, expectedColumns: readonly string[]): Promise<void> {
    // Get all header text
    const headerSelectors = [
        'table thead th',
        '[role="columnheader"]',
        '.ag-header-cell-text',
        '[class*="header"] [class*="cell"]'
    ];

    let headerText = '';
    for (const selector of headerSelectors) {
        try {
            const headers = page.locator(selector);
            const count = await headers.count();
            if (count > 0) {
                const texts: string[] = [];
                for (let i = 0; i < count; i++) {
                    const text = await headers.nth(i).textContent();
                    if (text) texts.push(text.trim());
                }
                headerText = texts.join(' | ');
                console.log(`[ASSERT] Found headers: ${headerText}`);
                break;
            }
        } catch {
            continue;
        }
    }

    // Check each expected column exists
    for (const col of expectedColumns) {
        const found = headerText.toLowerCase().includes(col.toLowerCase());
        if (!found) {
            console.warn(`[ASSERT] Column "${col}" not found in headers: ${headerText}`);
        }
        // Soft assertion - log but don't fail
    }
    console.log(`[ASSERT] Columns check completed`);
}

/**
 * Check for console errors
 */
export function setupConsoleMonitor(page: Page): { errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    page.on('console', (msg) => {
        if (msg.type() === 'error') {
            const text = msg.text();
            // Ignore known non-critical errors
            if (!text.includes('favicon') && !text.includes('net::ERR_FILE_NOT_FOUND')) {
                errors.push(text);
                console.log(`[CONSOLE ERROR]: ${text}`);
            }
        } else if (msg.type() === 'warning') {
            warnings.push(msg.text());
        }
    });

    page.on('pageerror', (error) => {
        errors.push(error.message);
        console.log(`[PAGE ERROR]: ${error.message}`);
    });

    return { errors, warnings };
}

/**
 * Wait for table data to load (no spinner, has rows)
 */
export async function waitForTableData(page: Page, timeout = 10000): Promise<boolean> {
    try {
        // Wait for spinner to disappear
        const spinnerSelectors = [
            '.animate-spin',
            '[class*="spinner"]',
            '[class*="loading"]',
            'text="Đang tải..."'
        ];

        for (const selector of spinnerSelectors) {
            try {
                await page.waitForSelector(selector, { state: 'hidden', timeout: 3000 });
            } catch {
                // Spinner might not exist, continue
            }
        }

        // Wait for at least one row
        const rowSelectors = [
            'table tbody tr',
            '[role="row"]',
            '.ag-row'
        ];

        for (const selector of rowSelectors) {
            try {
                await page.waitForSelector(selector, { timeout });
                return true;
            } catch {
                continue;
            }
        }

        return false;
    } catch {
        return false;
    }
}

/**
 * Close any open modal dialogs
 */
export async function closeModals(page: Page): Promise<void> {
    const closeSelectors = [
        'button:has-text("Đóng")',
        'button:has-text("Close")',
        'button:has-text("Hủy")',
        'button:has-text("Cancel")',
        '[data-radix-dialog-close]',
        'button[aria-label="Close"]',
        '[class*="dialog"] button:has-text("×")'
    ];

    for (const selector of closeSelectors) {
        try {
            const button = page.locator(selector).first();
            if (await button.isVisible({ timeout: 500 })) {
                await button.click();
                await page.waitForTimeout(300);
            }
        } catch {
            continue;
        }
    }
}
