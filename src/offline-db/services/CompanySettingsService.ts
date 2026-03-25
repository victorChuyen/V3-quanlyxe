
import { RepositoryFactory } from '../repositories/RepositoryFactory';

export class CompanySettingsService {
    static getSettings() {
        const repo = RepositoryFactory.getInstance().companySettings;
        const settings = repo.getSettings();
        return {
            ...settings,
            metadata: settings.metadata ? JSON.parse(settings.metadata) : {}
        };
    }

    static updateSettings(settings: any) {
        const repo = RepositoryFactory.getInstance().companySettings;

        // Prepare data
        const data: any = { ...settings };
        if (data.metadata && typeof data.metadata === 'object') {
            data.metadata = JSON.stringify(data.metadata);
        }

        return repo.updateSettings(data);
    }
}
