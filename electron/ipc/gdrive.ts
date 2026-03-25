import { ipcMain } from 'electron';
import { gDriveService } from '../gdrive';
import { getAppConfig, saveAppConfig } from '../config';

export function setupGDriveIPC() {
    ipcMain.handle('gdrive:getAuthUrl', async (_event, clientId: string, clientSecret: string) => {
        try {
            const url = gDriveService.getAuthUrl(clientId, clientSecret);
            return { success: true, url };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('gdrive:authenticate', async (_event, code: string, clientId: string, clientSecret: string) => {
        try {
            const success = await gDriveService.authenticate(code, clientId, clientSecret);
            return { success };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('gdrive:saveFolderId', async (_event, folderId: string) => {
        try {
            saveAppConfig({ gdriveFolderId: folderId });
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('gdrive:getStatus', async () => {
        try {
            const config = getAppConfig();
            return {
                success: true,
                data: {
                    clientId: config.gdriveClientId || '',
                    clientSecret: config.gdriveClientSecret || '',
                    folderId: config.gdriveFolderId || '',
                    isConnected: gDriveService.isConnected()
                }
            };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('gdrive:testUpload', async (_event, testFilePath: string, testFileName: string) => {
        try {
            const fileId = await gDriveService.uploadFile(testFilePath, testFileName);
            return { success: true, fileId };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });
}
