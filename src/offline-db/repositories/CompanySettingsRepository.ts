
import type Database from 'better-sqlite3';
import { BaseRepository } from './BaseRepository';

export interface CompanySettings {
    id: string;
    company_name?: string;
    tax_code?: string;
    address?: string;
    phone?: string;
    email?: string;
    website?: string;
    metadata?: string; // JSON string
    is_deleted: number;
    updated_at?: string;
}

export class CompanySettingsRepository extends BaseRepository<CompanySettings> {
    constructor(db: Database.Database) {
        super(db, 'company_settings');
    }

    getSettings(): CompanySettings {
        const row = this.db.prepare('SELECT * FROM company_settings WHERE id = ?').get('default');
        if (!row) {
            // Create default if not exists
            this.db.prepare("INSERT INTO company_settings (id, company_name) VALUES ('default', 'My Company')").run();
            return this.db.prepare('SELECT * FROM company_settings WHERE id = ?').get('default') as CompanySettings;
        }
        return row as CompanySettings;
    }

    updateSettings(settings: Partial<CompanySettings>): CompanySettings {
        const current = this.getSettings();

        const updates: Record<string, string | number | null> = { ...settings };
        delete updates.id;
        delete updates.created_at;
        delete updates.updated_at;

        const fields = Object.keys(updates)
            .map((key) => `${key} = ?`)
            .join(', ');

        if (fields.length === 0) return current;

        const values = Object.values(updates);
        values.push('default');

        this.db.prepare(`UPDATE company_settings SET ${fields}, updated_at = datetime('now') WHERE id = ?`).run(...values);

        return this.getSettings();
    }
}
