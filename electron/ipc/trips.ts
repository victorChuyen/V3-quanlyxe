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


export function setupTripsIPC() {
    ipcMain.handle('trips:getAll', async (_event, limit, offset) => {
        try {
            return { success: true, data: tripHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:list', async (_event, limit = 50, offset = 0) => {
        try {
            return { success: true, data: tripHandlers.list(limit, offset) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:getById', async (_event, id) => {
        try {
            return { success: true, data: tripHandlers.getById(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:getByVehicle', async (_event, vehicleId, limit) => {
        try {
            return { success: true, data: tripHandlers.listByVehicle(vehicleId, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:getByDriver', async (_event, driverId, limit) => {
        try {
            return { success: true, data: tripHandlers.listByDriver(driverId, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:getByStatus', async (_event, status, limit) => {
        try {
            return { success: true, data: tripHandlers.listByStatus(status, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:getByCustomer', async (_event, customerId, limit) => {
        try {
            return { success: true, data: tripHandlers.listByCustomer(customerId, limit) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:getByDateRange', async (_event, startDate, endDate) => {
        try {
            return { success: true, data: tripHandlers.listByDateRange(startDate, endDate) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:listByDateRange', async (_event, startDate: string, endDate: string) => {
        try {
            return { success: true, data: tripHandlers.listByDateRange(startDate, endDate) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:search', async (_event, term) => {
        try {
            return { success: true, data: tripHandlers.search(term) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:create', async (_event, trip) => {
        try {
            return { success: true, data: tripHandlers.create(trip) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:update', async (_event, id, updates) => {
        try {
            return { success: true, data: tripHandlers.update(id, updates) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:delete', async (_event, id) => {
        try {
            tripHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:softDelete', async (_event, id) => {
        try {
            tripHandlers.delete(id);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:confirm', async (_event, id) => {
        try {
            return { success: true, data: tripHandlers.confirm(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:close', async (_event, id) => {
        try {
            return { success: true, data: tripHandlers.close(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:dispatched', async (_event, id) => {
        try {
            return { success: true, data: tripHandlers.dispatched(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:start', async (_event, { id, actualDepartureTime }) => {
        try {
            return { success: true, data: tripHandlers.start(id, actualDepartureTime) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:complete', async (_event, { id, actualArrivalTime, actualDistanceKm }) => {
        try {
            return { success: true, data: tripHandlers.complete(id, actualArrivalTime, actualDistanceKm) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:cancel', async (_event, id) => {
        try {
            return { success: true, data: tripHandlers.cancel(id) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:getStats', async (_event, dateFrom, dateTo) => {
        try {
            return { success: true, data: tripHandlers.getStats(dateFrom, dateTo) };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:getDashboardStats', async () => {
        try {
            return { success: true, data: tripHandlers.getDashboardStats() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('trips:getNextCode', async () => {
        try {
            return { success: true, data: tripHandlers.getNextCode() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });
}
