import { ipcMain } from 'electron';
import { getSystemAlerts } from '../alerts';

export function setupAlertsIPC() {
    ipcMain.handle('alerts:getSummary', async () => {
        try {
            const summary = getSystemAlerts();
            return { success: true, data: summary };
        } catch (error: any) {
            console.error('[IPC] alerts:getSummary error:', error);
            return { success: false, error: error.message };
        }
    });

    console.log('[IPC] Alerts handlers registered');
}
