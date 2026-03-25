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


export function setupVehiclesIPC() {
    ipcMain.handle('vehicles:getAll', async (_event, limit, offset) => {
        try {
            return { success: true, data: vehicleHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:list', async (_event, limit = 50, offset = 0) => {
        try {
            return { success: true, data: vehicleHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:getById', async (_event, id) => {
        try {
            return { success: true, data: vehicleHandlers.getById(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:search', async (_event, term, limit) => {
        try {
            return { success: true, data: vehicleHandlers.search(term, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:getByStatus', async (_event, status, limit) => {
        try {
            return { success: true, data: vehicleHandlers.listByStatus(status, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:listByStatus', async (_event, status: string, limit = 50) => {
        try {
            return { success: true, data: vehicleHandlers.listByStatus(status, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:count', async () => {
        try {
            return { success: true, data: vehicleHandlers.count() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:create', async (_event, vehicle) => {
        try {
            return { success: true, data: vehicleHandlers.create(vehicle) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:update', async (_event, id, updates) => {
        try {
            return { success: true, data: vehicleHandlers.update(id, updates) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:delete', async (_event, id) => {
        try {
            vehicleHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:softDelete', async (_event, id) => {
        try {
            vehicleHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:getDashboardStats', async () => {
        try {
            return { success: true, data: vehicleHandlers.getDashboardStats() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('vehicles:getNextCode', async () => {
        try {
            return { success: true, data: vehicleHandlers.getNextCode() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });
}
