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


export function setupDriversIPC() {
    ipcMain.handle('drivers:getAll', async (_event, limit, offset) => {
        try {
            return { success: true, data: driverHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:list', async (_event, limit = 50, offset = 0) => {
        try {
            return { success: true, data: driverHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:getById', async (_event, id) => {
        try {
            return { success: true, data: driverHandlers.getById(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:search', async (_event, term) => {
        try {
            return { success: true, data: driverHandlers.search(term) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:getByStatus', async (_event, status) => {
        try {
            return { success: true, data: driverHandlers.listByStatus(status) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:listByStatus', async (_event, status) => {
        try {
            return { success: true, data: driverHandlers.listByStatus(status) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:create', async (_event, driver) => {
        try {
            return { success: true, data: driverHandlers.create(driver) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:update', async (_event, id, updates) => {
        try {
            return { success: true, data: driverHandlers.update(id, updates) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:delete', async (_event, id) => {
        try {
            driverHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:softDelete', async (_event, id) => {
        try {
            driverHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:assignVehicle', async (_event, driverId, vehicleId) => {
        try {
            driverHandlers.assignVehicle(driverId, vehicleId);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:getDashboardStats', async () => {
        try {
            return { success: true, data: driverHandlers.getDashboardStats() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('drivers:getNextCode', async () => {
        try {
            return { success: true, data: driverHandlers.getNextCode() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });
}
