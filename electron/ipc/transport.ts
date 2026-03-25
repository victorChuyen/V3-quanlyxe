import { ipcMain, app, safeStorage, dialog } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { getAppConfig, saveAppConfig } from '../config';
import { startServer, stopServer } from '../lan/server';
import { getDatabaseManager } from '../database';
import {
    authHandlers, vehicleHandlers, driverHandlers, tripHandlers,
    routeHandlers, customerHandlers, tripExpenseHandlers,
    expenseHandlers, maintenanceHandlers, expenseCategoryHandlers,
    companySettingsHandlers, transportOrderHandlers
} from '../services';

export function setupTransportIPC() {
    ipcMain.handle('transportOrders:list', async (_event, limit, offset) => {
        try {
            return { success: true, data: transportOrderHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:getById', async (_event, id) => {
        try {
            return { success: true, data: transportOrderHandlers.getById(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:listByCustomer', async (_event, customerId, limit) => {
        try {
            return { success: true, data: transportOrderHandlers.listByCustomer(customerId, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:listByStatus', async (_event, status, limit) => {
        try {
            return { success: true, data: transportOrderHandlers.listByStatus(status, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:listByDateRange', async (_event, startDate, endDate) => {
        try {
            return { success: true, data: transportOrderHandlers.listByDateRange(startDate, endDate) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:search', async (_event, term) => {
        try {
            return { success: true, data: transportOrderHandlers.search(term) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:count', async () => {
        try {
            return { success: true, data: transportOrderHandlers.count() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:create', async (_event, order) => {
        try {
            return { success: true, data: transportOrderHandlers.create(order) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:update', async (_event, id, updates) => {
        try {
            return { success: true, data: transportOrderHandlers.update(id, updates) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:softDelete', async (_event, id) => {
        try {
            transportOrderHandlers.softDelete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:confirm', async (_event, id) => {
        try {
            return { success: true, data: transportOrderHandlers.confirm(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:startProgress', async (_event, id) => {
        try {
            return { success: true, data: transportOrderHandlers.startProgress(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:complete', async (_event, id) => {
        try {
            return { success: true, data: transportOrderHandlers.complete(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:cancel', async (_event, id) => {
        try {
            return { success: true, data: transportOrderHandlers.cancel(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:getStats', async () => {
        try {
            return { success: true, data: transportOrderHandlers.getStats() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('transportOrders:getNextCode', async () => {
        try {
            return { success: true, data: transportOrderHandlers.getNextCode() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    // ============================================
    // SAFE STORAGE - Encrypted API key storage
    // ============================================
    ipcMain.handle('safeStorage:isAvailable', () => {
        return safeStorage.isEncryptionAvailable();
    });

    ipcMain.handle('safeStorage:store', async (_event, key: string, value: string) => {
        try {
            const storeDir = path.join(app.getPath('userData'), 'secure-store');
            if (!fs.existsSync(storeDir)) fs.mkdirSync(storeDir, { recursive: true });

            if (safeStorage.isEncryptionAvailable()) {
                const encrypted = safeStorage.encryptString(value);
                fs.writeFileSync(path.join(storeDir, `${key}.enc`), encrypted);
            } else {
                // Fallback: base64 encode (not truly secure, but better than plaintext localStorage)
                fs.writeFileSync(path.join(storeDir, `${key}.b64`), Buffer.from(value).toString('base64'));
            }

            return { success: true };
        } catch (error: any) {
            console.error('[SafeStorage] Store error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('safeStorage:retrieve', async (_event, key: string) => {
        try {
            const storeDir = path.join(app.getPath('userData'), 'secure-store');
            const encPath = path.join(storeDir, `${key}.enc`);
            const b64Path = path.join(storeDir, `${key}.b64`);

            if (fs.existsSync(encPath) && safeStorage.isEncryptionAvailable()) {
                const encrypted = fs.readFileSync(encPath);
                return { success: true, data: safeStorage.decryptString(encrypted) };
            } else if (fs.existsSync(b64Path)) {
                const data = Buffer.from(fs.readFileSync(b64Path, 'utf8'), 'base64').toString();
                return { success: true, data };
            }

            return { success: true, data: null };
        } catch (error: any) {
            console.error('[SafeStorage] Retrieve error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('safeStorage:delete', async (_event, key: string) => {
        try {
            const storeDir = path.join(app.getPath('userData'), 'secure-store');
            const encPath = path.join(storeDir, `${key}.enc`);
            const b64Path = path.join(storeDir, `${key}.b64`);
            if (fs.existsSync(encPath)) fs.unlinkSync(encPath);
            if (fs.existsSync(b64Path)) fs.unlinkSync(b64Path);
            return { success: true };
        } catch (error: any) {
            console.error('[SafeStorage] Delete error:', error);
            return { success: false, error: error.message };
        }
    });
}
