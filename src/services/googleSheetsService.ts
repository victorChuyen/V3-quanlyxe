/**
 * Google Sheets Service
 * Bridge between React app and Google Apps Script Web App.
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
      return response.ok;
    } catch (error) {
      console.error('Error submitting to GAS:', error);
      return false;
    }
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

  async createTrip(data: any) { return this.submit({ type: 'createTrip', ...data }); },
  async updateTrip(id: string, updates: any) { return this.submit({ type: 'updateTrip', id, updates }); },
  async confirmTrip(id: string) { return this.submit({ type: 'confirmTrip', id }); },
  async closeTrip(id: string, forceOverride: boolean = false) {
    return this.submit({ type: 'closeTrip', id, forceOverride });
  },
};
