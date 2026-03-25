import { ipcMain } from 'electron';
import { getDatabaseManager } from '../database';

export function setupDatabaseIPC() {
    const dbManager = getDatabaseManager();
    ipcMain.handle('db:create-manual-backup', async (_event, name?: string) => {
        try {
            const backupPath = dbManager.createManualBackup(name);
            return { success: true, path: backupPath };
        } catch (err: any) {
            console.error('[IPC] db:create-manual-backup error:', err);
            return { success: false, error: err.message };
        }
    });

    ipcMain.handle('db:optimize', async () => {
        try {
            dbManager.optimizeDatabase();
            return { success: true };
        } catch (err: any) {
            console.error('[IPC] db:optimize error:', err);
            return { success: false, error: err.message };
        }
    });
}
