import { app } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

export interface AppConfig {
    mode: 'LOCAL' | 'LAN_SERVER' | 'LAN_CLIENT';
    serverIp?: string;
    serverPort?: number;
    lanToken?: string;
    clientName?: string;
    gdriveClientId?: string;
    gdriveClientSecret?: string;
    gdriveRefreshToken?: string;
    gdriveFolderId?: string;
}

const defaultConfig: AppConfig = {
    mode: 'LOCAL',
    serverPort: 3000,
    lanToken: 'LOGISTICS_2024'
};

const getConfigPath = () => path.join(app.getPath('userData'), 'config.json');

export const getAppConfig = (): AppConfig => {
    try {
        const configPath = getConfigPath();
        if (fs.existsSync(configPath)) {
            const data = fs.readFileSync(configPath, 'utf-8');
            return { ...defaultConfig, ...JSON.parse(data) };
        }
    } catch (error) {
        console.error('[Config] Failed to load config:', error);
    }
    return defaultConfig;
};

export const saveAppConfig = (config: Partial<AppConfig>) => {
    try {
        const current = getAppConfig();
        const newConfig = { ...current, ...config };
        fs.writeFileSync(getConfigPath(), JSON.stringify(newConfig, null, 2));
        return newConfig;
    } catch (error) {
        console.error('[Config] Failed to save config:', error);
        throw error;
    }
};
