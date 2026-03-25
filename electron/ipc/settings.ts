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


export function setupSettingsIPC() {
    ipcMain.handle('company:getSettings', async () => {
        try {
            return { success: true, data: await companySettingsHandlers.getSettings() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('company:updateSettings', async (_event, settings: any) => {
        try {
            return { success: true, data: await companySettingsHandlers.updateSettings(settings) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });
}
