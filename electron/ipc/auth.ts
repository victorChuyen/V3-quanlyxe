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


export function setupAuthIPC() {
    ipcMain.handle('auth:login', async (_event, { email, password }) => {
        try {
            if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
                return { success: false, error: 'Email và mật khẩu không hợp lệ' };
            }
            return await authHandlers.login(email.trim(), password);
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('auth:verify-user', async (_event, { email, password }) => {
        try {
            if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
                return { success: false, error: 'Email và mật khẩu không hợp lệ' };
            }
            return await authHandlers.login(email.trim(), password);
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('auth:changePassword', async (_event, { userId, currentPassword, newPassword }) => {
        try {
            if (!userId || !currentPassword || !newPassword || typeof newPassword !== 'string') {
                return { success: false, error: 'Thông tin đổi mật khẩu không hợp lệ' };
            }
            if (newPassword.length < 6) {
                return { success: false, error: 'Mật khẩu mới phải từ 6 ký tự trở lên' };
            }
            return await authHandlers.changePassword(userId, currentPassword, newPassword);
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('auth:update-password', async (_event, userId, newPassword) => {
        try {
            // Admin-only: reset another user's password without old password
            const session = authHandlers.getCurrentSession();
            if (!session || session.role !== 'admin') {
                return { success: false, error: 'Chỉ Admin mới có quyền đặt lại mật khẩu' };
            }
            return await authHandlers.changePassword(userId, '', newPassword);
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('auth:logout', async () => {
        try {
            authHandlers.clearSession();
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('auth:create-user', async (_event, { email, password, fullName, role }) => {
        try {
            if (!email || typeof email !== 'string' || !password || typeof password !== 'string' || !fullName || typeof fullName !== 'string') {
                return { success: false, error: 'Thông tin người dùng không hợp lệ' };
            }
            const validRoles = ['admin', 'manager', 'dispatcher', 'accountant', 'driver', 'viewer'];
            if (role && !validRoles.includes(role)) {
                return { success: false, error: `Vai trò không hợp lệ. Chấp nhận: ${validRoles.join(', ')}` };
            }
            if (password.length < 6) {
                return { success: false, error: 'Mật khẩu phải từ 6 ký tự trở lên' };
            }
            return await authHandlers.createUser(email.trim(), password, fullName.trim(), role);
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('auth:getCurrentSession', async () => {
        try {
            return { success: true, data: authHandlers.getCurrentSession() };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('auth:saveSession', (_event, userId, role) => {
        authHandlers.saveSession(userId, role);
        return { success: true };
    });

    ipcMain.on('auth:clearSession', () => {
        authHandlers.clearSession();
    });

    ipcMain.handle('auth:verifySession', async (_event, userId) => {
        try {
            return authHandlers.verifySession(userId);
        } catch (error: any) {
            return false;
        }
    });

    ipcMain.handle('auth:get-user', async (_event, userId) => {
        try {
            return await authHandlers.getUser(userId);
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('auth:list-users', async () => {
        try {
            return await authHandlers.listUsers();
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('auth:update-user-role', async (_event, userId, role) => {
        try {
            return await authHandlers.updateUserRole(userId, role);
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('auth:delete-user', async (_event, userId) => {
        try {
            return await authHandlers.deleteUser(userId);
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });
}
