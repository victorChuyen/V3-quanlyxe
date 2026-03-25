import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright Configuration for Electron E2E Testing
 */
export default defineConfig({
    testDir: './e2e',
    fullyParallel: false, // Run tests sequentially for Electron
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1, // Single worker for Electron app
    reporter: [
        ['html', { outputFolder: 'playwright-report' }],
        ['list'],
        ['json', { outputFile: 'test-results/results.json' }]
    ],
    use: {
        trace: 'on-first-retry',
        screenshot: 'on', // Always capture screenshots
        video: 'retain-on-failure',
    },
    timeout: 60000, // 60s per test
    expect: {
        timeout: 10000, // 10s for assertions
    },
    outputDir: 'test-results',
});
