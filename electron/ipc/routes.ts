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


export function setupRoutesIPC() {
    ipcMain.handle('routes:getAll', async (_event, limit, offset) => {
        try {
            return { success: true, data: routeHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('routes:getById', async (_event, id) => {
        try {
            return { success: true, data: routeHandlers.getById(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });



    ipcMain.handle('routes:search', async (_event, term, limit) => {
        try {
            return { success: true, data: routeHandlers.search(term, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('routes:create', async (_event, route) => {
        try {
            return { success: true, data: routeHandlers.create(route) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('routes:update', async (_event, id, updates) => {
        try {
            return { success: true, data: routeHandlers.update(id, updates) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('routes:delete', async (_event, id) => {
        try {
            routeHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('routes:softDelete', async (_event, id) => {
        try {
            routeHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('routes:getNextCode', async () => {
        try {
            return { success: true, data: routeHandlers.getNextCode() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });
}
