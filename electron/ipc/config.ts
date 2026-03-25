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


export function setupConfigIPC() {
    ipcMain.handle('config:get', async () => {
        return getAppConfig();
    });

    ipcMain.handle('config:save', async (_event, newConfig) => {
        const saved = saveAppConfig(newConfig);

        // Handle Server Lifecycle
        if (saved.mode === 'LAN_SERVER') {
            const port = saved.serverPort || 3000;
            const token = saved.lanToken || 'LOGISTICS_2024';
            startServer(port, token);
        } else {
            stopServer();
        }

        return saved;
    });
}
