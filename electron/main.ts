// [Corrected] Using full implementation below
import { app, BrowserWindow, session, dialog } from 'electron';
import { setupIPC } from './ipc';
import * as fs from 'fs';
import * as path from 'path';
import { initializeDatabase, closeDatabase, getDatabaseManager } from './database';
import {
    initializeServices,
    authHandlers,
    vehicleHandlers,
    driverHandlers,
    tripHandlers,
    routeHandlers,
    customerHandlers,
    tripExpenseHandlers,
    expenseHandlers,
    maintenanceHandlers,
    expenseCategoryHandlers,
    companySettingsHandlers,
    transportOrderHandlers,
} from './services';
import { startServer, stopServer } from './lan/server';
import { getAppConfig, saveAppConfig } from './config';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
    // Use __dirname to reliably locate files relative to the main process file
    // In production/build: main.cjs is in dist-electron/, preload.js is in dist-electron/
    // index.html is in dist/
    const preloadPath = path.join(__dirname, 'preload.js');
    const indexPath = path.join(__dirname, '../dist/index.html');

    console.log('[App] Preload path:', preloadPath);
    console.log('[App] Index path:', indexPath);

    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1200,
        minHeight: 700,
        webPreferences: {
            preload: preloadPath,
            contextIsolation: true,
            nodeIntegration: false,
        },
        title: 'SAVACO APP - Công ty cổ phần Sao Vàng',
    });

    // Configure CSP to allow necessary resources while maintaining security
    const isDev = !!process.env.VITE_DEV_SERVER_URL;

    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
        callback({
            responseHeaders: {
                ...details.responseHeaders,
                'Content-Security-Policy': [
                    isDev
                        ? // Development: Allow Vite HMR and dev tools
                        "default-src 'self' 'unsafe-inline' 'unsafe-eval' http://localhost:* ws://localhost:* data: blob:; " +
                        "script-src 'self' 'unsafe-inline' 'unsafe-eval' http://localhost:*; " +
                        "style-src 'self' 'unsafe-inline' http://localhost:* https://fonts.googleapis.com; " +
                        "img-src 'self' data: blob: http://localhost:*; " +
                        "font-src 'self' data: https://fonts.gstatic.com; " +
                        "connect-src 'self' http://localhost:* ws://localhost:* http://127.0.0.1:* ws://127.0.0.1:* https://generativelanguage.googleapis.com;"
                        : // Production: Strict CSP for offline mode
                        "default-src 'self'; " +
                        "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
                        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
                        "img-src 'self' data: blob:; " +
                        "font-src 'self' data: https://fonts.gstatic.com; " +
                        "connect-src 'self' http://127.0.0.1:* ws://127.0.0.1:* https://generativelanguage.googleapis.com;"
                ]
            }
        });
    });

    if (isDev && process.env.VITE_DEV_SERVER_URL) {
        console.log('[App] Loading from dev server:', process.env.VITE_DEV_SERVER_URL);
        mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
        mainWindow.webContents.openDevTools();
    } else {
        console.log('[App] Loading from file:', indexPath);
        mainWindow.loadFile(indexPath).catch((err) => {
            console.error('[App] Failed to load file:', err);
        });
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    mainWindow.webContents.on('render-process-gone', (_event, details) => {
        console.error('[App] Renderer process gone:', details.reason);
    });

    // OFFLINE ENFORCEMENT: Block external HTTP/HTTPS requests
    // In development (when using Vite dev server) do not block local dev server requests
    if (!isDev) {
        session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
            const url = details.url.toLowerCase();
            const isHttp = url.startsWith('http://') || url.startsWith('https://');
            const allowLocal = url.startsWith('http://localhost') || url.startsWith('https://localhost') || url.startsWith('http://127.0.0.1') || url.startsWith('https://127.0.0.1');
            const allowFonts = url.includes('fonts.googleapis.com') || url.includes('fonts.gstatic.com');
            const allowGemini = url.includes('generativelanguage.googleapis.com');

            if (isHttp && !allowLocal && !allowFonts && !allowGemini) {
                console.warn('[Offline] Blocked network request:', url);
                callback({ cancel: true });
            } else {
                callback({ cancel: false });
            }
        });
    } else {
        console.log('[Offline] Development mode: skipping network request blocking to allow dev server');
    }
}

// Start LAN Server if configured
const config = getAppConfig();
if (config.mode === 'LAN_SERVER') {
    const port = config.serverPort || 3000;
    const token = config.lanToken || 'LOGISTICS_2024';
    startServer(port, token);
}




app.whenReady().then(() => {
    console.log('[App] ========== FleetPro Offline Startup ==========');
    console.log('[App] Starting FleetPro Offline Desktop...');

    try {
        // 1. Initialize database
        initializeDatabase();
        const db = getDatabaseManager().getDatabase();

        // 1.5 Auto-backup database on startup (keep max 7 daily backups)
        try {
            const dbManager = getDatabaseManager();
            if (dbManager) {
                const backupDir = path.join(app.getPath('userData'), 'auto-backups');
                if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });

                const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
                const backupName = `fleetpro_${today}.sqlite`;
                const backupPath = path.join(backupDir, backupName);

                // Only backup once per day
                if (!fs.existsSync(backupPath)) {
                    const dbPath = dbManager.getDatabasePath?.() || path.join(app.getPath('userData'), 'database', 'savaco.db');
                    if (fs.existsSync(dbPath)) {
                        fs.copyFileSync(dbPath, backupPath);
                        console.log('[App] ✓ Auto-backup created:', backupName);
                    }

                    // Cleanup: keep only 7 most recent backups
                    const backups = fs.readdirSync(backupDir)
                        .filter(f => f.startsWith('fleetpro_') && f.endsWith('.sqlite'))
                        .sort()
                        .reverse();
                    for (const old of backups.slice(7)) {
                        fs.unlinkSync(path.join(backupDir, old));
                        console.log('[App] Cleaned old backup:', old);
                    }
                } else {
                    console.log('[App] Auto-backup already exists for today:', backupName);
                }
            }
        } catch (backupError) {
            console.warn('[App] Auto-backup failed (non-critical):', backupError);
        }

        // 2. Initialize services with DB connection
        initializeServices(db);

        // 3. Setup IPC handlers
        setupIPC();

        // 4. Create window
        createWindow();

        console.log('[App] ✓ FleetPro started successfully');
    } catch (error) {
        console.error('[App] Failed to start:', error);
        process.exit(1);
    }

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        closeDatabase();
        app.quit();
    }
});

app.on('before-quit', () => {
    closeDatabase();
});
