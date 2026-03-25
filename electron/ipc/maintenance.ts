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


export function setupMaintenanceIPC() {
    ipcMain.handle('maintenance:list', async (_event, limit, offset) => {
        try {
            return { success: true, data: maintenanceHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('maintenance:getById', async (_event, id) => {
        try {
            return { success: true, data: maintenanceHandlers.getById(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('maintenance:listByVehicle', async (_event, vehicleId) => {
        try {
            return { success: true, data: maintenanceHandlers.listByVehicle(vehicleId) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('maintenance:getNextCode', async () => {
        try {
            return { success: true, data: maintenanceHandlers.getNextCode() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('maintenance:listByStatus', async (_event, status, limit) => {
        try {
            return { success: true, data: maintenanceHandlers.listByStatus(status, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('maintenance:create', async (_event, data: any) => {
        try {
            return { success: true, data: maintenanceHandlers.create(data) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('maintenance:update', async (_event, id: string, data: any, reason?: string) => {
        try {
            return { success: true, data: maintenanceHandlers.update(id, data, reason) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('maintenance:softDelete', async (_event, id: string, reason?: string) => {
        try {
            maintenanceHandlers.softDelete(id, reason);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });
}
