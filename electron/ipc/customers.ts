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


export function setupCustomersIPC() {
    ipcMain.handle('customers:getAll', async (_event, limit, offset) => {
        try {
            return { success: true, data: customerHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    // Some older frontend code (or built preload) invokes channels like 'vehicles:list' or 'drivers:list'.
    // Map those to the new handler implementations so offline mode works with older bundles.
    // NOTE: Removed duplicates that were already defined above.

    ipcMain.handle('routes:list', async (_event, limit = 50, offset = 0) => {
        try {
            return { success: true, data: routeHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('customers:list', async (_event, limit = 50, offset = 0) => {
        try {
            return { success: true, data: customerHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });


    ipcMain.handle('customers:getById', async (_event, id) => {
        try {
            return { success: true, data: customerHandlers.getById(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('customers:search', async (_event, term, limit) => {
        try {
            return { success: true, data: customerHandlers.search(term, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('customers:create', async (_event, customer) => {
        try {
            return { success: true, data: customerHandlers.create(customer) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('customers:update', async (_event, id, updates) => {
        try {
            return { success: true, data: customerHandlers.update(id, updates) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('customers:delete', async (_event, id) => {
        try {
            customerHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('customers:softDelete', async (_event, id) => {
        try {
            customerHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('customers:getNextCode', async () => {
        try {
            return { success: true, data: customerHandlers.getNextCode() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    
// =========== TRIP EXPENSES ===========

    ipcMain.handle('tripExpenses:getAll', async (_event, limit, offset) => {
        try {
            return { success: true, data: tripExpenseHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:getNextCode', async () => {
        try {
            return { success: true, data: expenseHandlers.getNextCode() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('tripExpenses:getById', async (_event, id) => {
        try {
            return { success: true, data: tripExpenseHandlers.getById(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('tripExpenses:getByTrip', async (_event, tripId) => {
        try {
            return { success: true, data: tripExpenseHandlers.listByTrip(tripId) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('tripExpenses:getByType', async (_event, type, limit) => {
        try {
            return { success: true, data: tripExpenseHandlers.listByType(type, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('tripExpenses:getTotalByTrip', async (_event, tripId) => {
        try {
            return { success: true, data: tripExpenseHandlers.getTotalByTrip(tripId) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('tripExpenses:create', async (_event, expense) => {
        try {
            return { success: true, data: tripExpenseHandlers.create(expense) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('tripExpenses:update', async (_event, id, updates) => {
        try {
            return { success: true, data: tripExpenseHandlers.update(id, updates) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('tripExpenses:delete', async (_event, id) => {
        try {
            tripExpenseHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    
// =========== EXPENSE CATEGORIES ===========

    ipcMain.handle('expenseCategories:list', async (_event, limit = 50, offset = 0) => {
        try {
            return { success: true, data: expenseCategoryHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenseCategories:getById', async (_event, id) => {
        try {
            return { success: true, data: expenseCategoryHandlers.getById(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    
// =========== BACKUP & DATABASE ===========

    ipcMain.handle('backup:list', async () => {
        try {
            const dbManager = getDatabaseManager();
            if (!dbManager) throw new Error('Database not initialized');
            return { success: true, data: dbManager.listBackups() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('backup:create', async () => {
        try {
            const dbManager = getDatabaseManager();
            if (!dbManager) throw new Error('Database not initialized');
            const result = await dbManager.createManualBackup();
            return { success: true, data: result };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('backup:export', async (_event, backupPath: string) => {
        try {
            const result = await dialog.showSaveDialog({
                title: 'Xuất file Backup',
                defaultPath: `backup-${new Date().toISOString().replace(/[:.]/g, '-')}.sqlite`,
                filters: [{ name: 'SQLite Database', extensions: ['sqlite'] }]
            });

            if (!result.canceled && result.filePath) {
                fs.copyFileSync(backupPath, result.filePath);
                return { success: true, filePath: result.filePath };
            }
            return { success: false, error: 'Cancelled' };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    // Restore from backup
    ipcMain.handle('backup:restore', async (_event, backupPath: string) => {
        try {
            const dbManager = getDatabaseManager();
            if (!dbManager) throw new Error('Database not initialized');
            dbManager.restoreFromBackup(backupPath);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    // Delete backup
    ipcMain.handle('backup:delete', async (_event, backupPath: string) => {
        try {
            const dbManager = getDatabaseManager();
            if (!dbManager) throw new Error('Database not initialized');
            dbManager.deleteBackup(backupPath);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    // Purge all data (admin reset)
    ipcMain.handle('database:purge-all', async () => {
        try {
            const dbManager = getDatabaseManager();
            if (!dbManager) throw new Error('Database not initialized');
            const result = dbManager.purgeAllData();
            return { success: true, data: result };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    
// =========== DATA VALIDATION ===========


    // Validate data integrity
    ipcMain.handle('database:validate-integrity', async () => {
        try {
            const dbManager = getDatabaseManager();
            if (!dbManager) throw new Error('Database not initialized');
            const result = dbManager.validateDataIntegrity();
            return { success: true, data: result };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    // Get vehicle profitability report
    ipcMain.handle('reports:vehicle-profitability', async (_event, startDate?: string, endDate?: string) => {
        try {
            const dbManager = getDatabaseManager();
            if (!dbManager) throw new Error('Database not initialized');
            const result = dbManager.getVehicleProfitability(startDate, endDate);
            return { success: true, data: result };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    // Get customer debt summary
    ipcMain.handle('reports:customer-debt', async () => {
        try {
            const dbManager = getDatabaseManager();
            if (!dbManager) throw new Error('Database not initialized');
            const result = dbManager.getCustomerDebtSummary();
            return { success: true, data: result };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    // Get unusual expenses (high cost or duplicates)
    ipcMain.handle('reports:unusual-expenses', async () => {
        try {
            const dbManager = getDatabaseManager();
            if (!dbManager) throw new Error('Database not initialized');
            const result = dbManager.getUnusualExpenses();
            return { success: true, data: result };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('debug:health-check', async () => {
        try {
            const dbManager = getDatabaseManager();
            if (!dbManager) throw new Error('Database not initialized');
            const db = dbManager.getDatabase();
            if (!db) throw new Error('DB connection failed');

            const errors: string[] = [];
            const warnings: string[] = [];

            const check = (name: string, query: string): any[] => {
                try {
                    return db.prepare(query).all();
                } catch (e: any) {
                    errors.push(`[${name}] Query Error: ${e.message}`);
                    return [];
                }
            };

            // 1. Orphan Expenses
            const orphans = check('Orphan Expenses', `SELECT expense_code FROM expenses WHERE trip_id IS NOT NULL AND trip_id NOT IN (SELECT id FROM trips)`);
            if (orphans.length > 0) errors.push(`Tìm thấy ${orphans.length} chi phí mồ côi (TripID không tồn tại)`);

            // 2. Duplicates
            const dupTrips = check('Dup Trips', `SELECT trip_code, COUNT(*) as c FROM trips GROUP BY trip_code HAVING c > 1`);
            if (dupTrips.length > 0) errors.push(`Trùng mã chuyến: ${dupTrips.length} trường hợp`);

            // 3. Negative Amounts
            const negs = check('Negative Amt', `SELECT expense_code FROM expenses WHERE amount < 0`);
            if (negs.length > 0) errors.push(`${negs.length} chi phí có số tiền âm`);

            // 4. Closed Period Integrity
            const invalidClosed = check('Invalid Closed', `SELECT trip_code FROM trips WHERE status = 'closed' AND closed_at IS NULL`);
            if (invalidClosed.length > 0) errors.push(`${invalidClosed.length} chuyến đã đóng nhưng thiếu ngày đóng sổ`);

            return {
                success: true,
                data: {
                    status: errors.length === 0 ? 'CLEAN' : 'ERROR',
                    errors,
                    warnings
                }
            };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    
// =========== ADDITIONAL HANDLERS ===========



    // expenses:getById (from expenses table) ============
    ipcMain.handle('expenses:getById', async (_event, id: string) => {
        try {
            return { success: true, data: expenseHandlers.getById(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:listByTrip', async (_event, tripId: string) => {
        try {
            return { success: true, data: expenseHandlers.listByTrip(tripId) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:getAll', async (_event, limit?, offset?) => {
        try {
            return { success: true, data: expenseHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:list', async (_event, limit?, offset?) => {
        try {
            return { success: true, data: expenseHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:listByStatus', async (_event, status: string) => {
        try {
            return { success: true, data: expenseHandlers.listByStatus(status) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:create', async (_event, data: any) => {
        try {
            return { success: true, data: expenseHandlers.create(data) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:update', async (_event, id: string, data: any) => {
        try {
            return { success: true, data: expenseHandlers.update(id, data) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:confirm', async (_event, id: string) => {
        try {
            return { success: true, data: expenseHandlers.confirm(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:listAllocations', async (_event, expenseId: string) => {
        try {
            return { success: true, data: expenseHandlers.listAllocations(expenseId) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:createAllocation', async (_event, allocation: any) => {
        try {
            return { success: true, data: expenseHandlers.createAllocation(allocation) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:deleteAllocation', async (_event, id: string) => {
        try {
            expenseHandlers.deleteAllocation(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('expenses:softDelete', async (_event, id: string) => {
        try {
            expenseHandlers.softDelete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });
}
