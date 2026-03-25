import { drive_v3 } from '@googleapis/drive';
import { OAuth2Client } from 'google-auth-library';
import * as fs from 'fs';
import * as path from 'path';
import { getAppConfig, saveAppConfig } from './config';

export class GDriveService {
    private oauth2Client: OAuth2Client;

    constructor() {
        const config = getAppConfig();
        this.oauth2Client = new OAuth2Client(
            config.gdriveClientId || '',
            config.gdriveClientSecret || '',
            'urn:ietf:wg:oauth:2.0:oob'
        );

        if (config.gdriveRefreshToken) {
            this.oauth2Client.setCredentials({
                refresh_token: config.gdriveRefreshToken
            });
        }
    }

    public getAuthUrl(clientId: string, clientSecret: string): string {
        this.oauth2Client = new OAuth2Client(
            clientId,
            clientSecret,
            'urn:ietf:wg:oauth:2.0:oob'
        );

        return this.oauth2Client.generateAuthUrl({
            access_type: 'offline',
            prompt: 'consent', // Force to get refresh token
            scope: ['https://www.googleapis.com/auth/drive.file']
        });
    }

    public async authenticate(code: string, clientId: string, clientSecret: string): Promise<boolean> {
        try {
            this.oauth2Client = new OAuth2Client(
                clientId,
                clientSecret,
                'urn:ietf:wg:oauth:2.0:oob'
            );

            const { tokens } = await this.oauth2Client.getToken(code);
            
            if (tokens.refresh_token) {
                saveAppConfig({
                    gdriveClientId: clientId,
                    gdriveClientSecret: clientSecret,
                    gdriveRefreshToken: tokens.refresh_token,
                });
                this.oauth2Client.setCredentials(tokens);
                return true;
            }
            return false;
        } catch (error) {
            console.error('[GDriveService] Auth error:', error);
            throw error;
        }
    }

    public async uploadFile(filePath: string, fileName: string): Promise<string> {
        try {
            const config = getAppConfig();
            if (!config.gdriveRefreshToken) {
                throw new Error('Google Drive account is not connected. Please connect in Settings.');
            }

            const drive = new drive_v3.Drive({ auth: this.oauth2Client });
            const folderId = config.gdriveFolderId;
            
            const fileMetadata: drive_v3.Schema$File = {
                name: fileName,
            };

            if (folderId) {
                fileMetadata.parents = [folderId];
            }

            const media = {
                mimeType: filePath.endsWith('.sqlite') ? 'application/x-sqlite3' : 
                          filePath.endsWith('.xlsx') ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' :
                          'application/octet-stream',
                body: fs.createReadStream(filePath),
            };

            console.log('[GDriveService] Starting upload...', fileName);
            const response = await drive.files.create({
                requestBody: fileMetadata,
                media: media,
                fields: 'id',
            });

            console.log('[GDriveService] Upload complete. File ID:', response.data.id);
            return response.data.id as string;
        } catch (error) {
            console.error('[GDriveService] Upload error:', error);
            throw error;
        }
    }

    public isConnected(): boolean {
        const config = getAppConfig();
        return !!config.gdriveRefreshToken;
    }
}

export const gDriveService = new GDriveService();
