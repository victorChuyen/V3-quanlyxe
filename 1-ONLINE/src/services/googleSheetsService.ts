/**
 * Google Sheets Service (Aligned with edu-vibe pattern)
 * Bridge between React and the Google Apps Script Web App.
 */

const WEBHOOK_URL = import.meta.env.VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL;
const TENANT_EDITOR_TOKEN = import.meta.env.VITE_TENANT_EDITOR_TOKEN || import.meta.env.TENANT_EDITOR_TOKEN || '';

const getTenantId = () => {
    try {
        const override = new URLSearchParams(window.location.search).get('test_domain');
        if (override) return override;
    } catch (_err) {
    }
    const host = window.location.hostname;
    return (host === 'localhost' || host === '127.0.0.1') ? 'v3-quanlyxe.local' : host;
};

const getBaseUrl = (action: string) => {
    return `${WEBHOOK_URL}?action=${action}&tenant_id=${getTenantId()}`;
};

export type TenantApiFallback = 'not-found' | 'error' | false;

export interface TenantConfigResponse {
    status: 'ok' | 'error';
    tenant_id?: string;
    domain?: string;
    app_name?: string;
    support_email?: string;
    primary_color?: string;
    spreadsheet_id?: string;
    feature_flags?: Record<string, unknown>;
    plan_code?: string;
    message?: string;
    fallback?: TenantApiFallback;
}

const listResource = async (resource: string, params: Record<string, string> = {}): Promise<any[]> => {
    if (!WEBHOOK_URL) return [];
    try {
        const search = new URLSearchParams({ action: 'list', resource, tenant_id: getTenantId(), ...params });
        const response = await fetch(`${WEBHOOK_URL}?${search.toString()}`);
        if (!response.ok) throw new Error(`Failed to list ${resource}`);
        return await response.json();
    } catch (error) {
        console.error(`Error listing ${resource}:`, error);
        return [];
    }
};

export const googleSheetsService = {
    async fetchTenantConfig(domain?: string): Promise<TenantConfigResponse | null> {
        if (!WEBHOOK_URL) return null;
        try {
            const tenant = domain || getTenantId();
            const response = await fetch(`${WEBHOOK_URL}?action=tenant-config&tenant_id=${encodeURIComponent(tenant)}`);
            if (!response.ok) throw new Error('Failed to fetch tenant config');
            const data = await response.json();
            if (data?.status === 'error') {
                return {
                    ...data,
                    fallback: data?.fallback === 'not-found' ? 'not-found' : 'error',
                };
            }
            return {
                ...data,
                fallback: false,
            };
        } catch (error) {
            console.error('Error fetching tenant config:', error);
            return {
                status: 'error',
                message: 'API unavailable',
                fallback: 'error',
            };
        }
    },

    /**
     * Fetch all records from a specific sheet/action
     */
    async fetch(action: string, params: Record<string, string> = {}): Promise<any[]> {
        if (!WEBHOOK_URL) return [];
        try {
            const queryParams = new URLSearchParams(params).toString();
            const url = queryParams ? `${getBaseUrl(action)}&${queryParams}` : getBaseUrl(action);
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Failed to fetch ${action}`);
            return await response.json();
        } catch (error) {
            console.error(`Error fetching ${action}:`, error);
            return [];
        }
    },

    /**
     * Submit data to the GAS Web App
     */
    async submit(data: any): Promise<boolean> {
        if (!WEBHOOK_URL) {
            console.warn('VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL is not defined');
            return false;
        }
        try {
            const response = await fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain',
                },
                body: JSON.stringify({
                    ...data,
                    tenant_id: getTenantId(),
                    ...(TENANT_EDITOR_TOKEN ? { token: TENANT_EDITOR_TOKEN } : {}),
                }),
            });
            if (!response.ok) return false;
            return true;
        } catch (error) {
            console.error('Error submitting to GAS:', error);
            return false;
        }
    },

    // Specific Domain Methods
    async getTrips() { return listResource('trips'); },
    async getVehicles() { return listResource('vehicles'); },
    async getDrivers() { return listResource('drivers'); },
    async getCustomers() { return listResource('customers'); },
    async getRoutes() { return listResource('routes'); },
    async getExpenses(tripId?: string) {
        if (!tripId) return listResource('expenses');
        return listResource('expenses', { 'Chuyến': tripId });
    },

    async listResource(resource: string, params: Record<string, string> = {}) {
        return listResource(resource, params);
    },

    async upsert(resource: string, rows: any[], keyColumn?: string): Promise<boolean> {
        return this.submit({
            type: 'upsert',
            resource,
            rows,
            ...(keyColumn ? { keyColumn } : {}),
        });
    },

    async delete(resource: string, keyValue: string, keyColumn?: string): Promise<boolean> {
        return this.submit({
            type: 'delete',
            resource,
            keyValue,
            ...(keyColumn ? { keyColumn } : {}),
        });
    },

    // Mutation Methods
    async createTrip(data: any) { return this.submit({ type: 'createTrip', ...data }); },
    async updateTrip(id: string, updates: any) { return this.submit({ type: 'updateTrip', id, updates }); },
    async confirmTrip(id: string) { return this.submit({ type: 'confirmTrip', id }); },
    async closeTrip(id: string, forceOverride: boolean = false) { 
        return this.submit({ type: 'closeTrip', id, forceOverride }); 
    },
};
