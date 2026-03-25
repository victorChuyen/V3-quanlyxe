import { setupAuthIPC } from './auth';
import { setupConfigIPC } from './config';
import { setupCustomersIPC } from './customers';
import { setupDriversIPC } from './drivers';
import { setupMaintenanceIPC } from './maintenance';
import { setupRoutesIPC } from './routes';
import { setupSettingsIPC } from './settings';
import { setupTransportIPC } from './transport';
import { setupTripsIPC } from './trips';
import { setupVehiclesIPC } from './vehicles';
import { setupGDriveIPC } from './gdrive';
import { setupAlertsIPC } from './alerts';
import { setupTiresIPC } from './tires';
import { setupDatabaseIPC } from './database';
import { ipcMain, shell } from 'electron';

export function setupIPC() {
    console.log('[IPC] Setting up modular IPC handlers...');
    setupAuthIPC();
    setupConfigIPC();
    setupCustomersIPC();
    setupDriversIPC();
    setupMaintenanceIPC();
    setupRoutesIPC();
    setupSettingsIPC();
    setupTransportIPC();
    setupTripsIPC();
    setupVehiclesIPC();
    setupGDriveIPC();
    setupAlertsIPC();
    setupTiresIPC();
    setupDatabaseIPC();

    ipcMain.handle('app:openExternal', async (_event, url: string) => {
        await shell.openExternal(url);
    });

    console.log('[IPC] All modular handlers registered');
}
