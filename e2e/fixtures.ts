/* eslint-disable react-hooks/rules-of-hooks */
import { test as base, _electron as electron, ElectronApplication, Page } from '@playwright/test';
import path from 'path';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Electron Test Fixtures
 * Provides shared setup for all E2E tests
 */

type ElectronFixtures = {
    electronApp: ElectronApplication;
    page: Page;
    db: Database.Database;
};

export const test = base.extend<ElectronFixtures>({
    electronApp: async (_, use) => {
        // Launch Electron app
        const electronApp = await electron.launch({
            args: [path.join(__dirname, '../dist-electron/main.cjs')],
            env: {
                ...process.env,
                NODE_ENV: 'test',
            },
        });

        await use(electronApp);

        // Cleanup
        await electronApp.close();
    },

    page: async ({ electronApp }, use) => {
        // Get the first window
        const page = await electronApp.firstWindow();

        // Wait for app to be ready
        await page.waitForLoadState('domcontentloaded');

        // Setup console logging
        page.on('console', (msg) => {
            const type = msg.type();
            if (type === 'error' || type === 'warning') {
                console.log(`[Browser ${type.toUpperCase()}]:`, msg.text());
            }
        });

        // Setup error logging
        page.on('pageerror', (error) => {
            console.error('[Page Error]:', error.message);
        });

        await use(page);
    },

    db: async (_, use) => {
        // Connect to the offline database
        const dbPath = path.join(__dirname, '../offline-db/database.sqlite');
        const db = new Database(dbPath);

        await use(db);

        // Cleanup
        db.close();
    },
});

export { expect } from '@playwright/test';
