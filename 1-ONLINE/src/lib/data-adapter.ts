/**
 * Data Adapter Layer (Factory Pattern)
 * Provides interface for data access (Electron + Web/Google Sheets)
 */

import { LanClient } from '@/services/lan/LanClient';
import { googleSheetsService } from '@/services/googleSheetsService';

// Helper to check environment
export const isElectron = () => {
    return typeof window !== 'undefined' && window.electronAPI !== undefined;
};

// Check if running in web browser (not Electron)
export const isWeb = () => {
    return !isElectron();
};

// Mode Helper
const isLanMode = () => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('app_mode') === 'LAN_CLIENT';
};

/**
 * Web Data Access Layer - Uses Google Sheets Service
 */
const webDataAdapters: Record<string, any> = {
    vehicles: {
        list: () => googleSheetsService.listResource('vehicles'),
        get: (id: string) => googleSheetsService.listResource('vehicles').then(list => list.find((v: any) => v['Mã xe'] === id)),
        create: (data: any) => googleSheetsService.upsert('vehicles', [data]),
        update: (id: string, data: any) => googleSheetsService.upsert('vehicles', [{ ...data, 'Mã xe': id }]),
        delete: (id: string) => googleSheetsService.delete('vehicles', id),
        count: () => googleSheetsService.listResource('vehicles').then((list: any[]) => list.length),
    },
    drivers: {
        list: () => googleSheetsService.listResource('drivers'),
        get: (id: string) => googleSheetsService.listResource('drivers').then(list => list.find((d: any) => d['Mã tài xế'] === id)),
        create: (data: any) => googleSheetsService.upsert('drivers', [data]),
        update: (id: string, data: any) => googleSheetsService.upsert('drivers', [{ ...data, 'Mã tài xế': id }]),
        delete: (id: string) => googleSheetsService.delete('drivers', id),
        count: () => googleSheetsService.listResource('drivers').then((list: any[]) => list.length),
    },
    customers: {
        list: () => googleSheetsService.listResource('customers'),
        get: (id: string) => googleSheetsService.listResource('customers').then(list => list.find((c: any) => c['Mã KH'] === id)),
        create: (data: any) => googleSheetsService.upsert('customers', [data]),
        update: (id: string, data: any) => googleSheetsService.upsert('customers', [{ ...data, 'Mã KH': id }]),
        delete: (id: string) => googleSheetsService.delete('customers', id),
        count: () => googleSheetsService.listResource('customers').then((list: any[]) => list.length),
    },
    routes: {
        list: () => googleSheetsService.listResource('routes'),
        get: (id: string) => googleSheetsService.listResource('routes').then(list => list.find((r: any) => r['Mã tuyến'] === id)),
        create: (data: any) => googleSheetsService.upsert('routes', [data]),
        update: (id: string, data: any) => googleSheetsService.upsert('routes', [{ ...data, 'Mã tuyến': id }]),
        delete: (id: string) => googleSheetsService.delete('routes', id),
        count: () => googleSheetsService.listResource('routes').then((list: any[]) => list.length),
    },
    trips: {
        list: () => googleSheetsService.listResource('trips'),
        get: (id: string) => googleSheetsService.listResource('trips').then(list => list.find((t: any) => t['Mã chuyến'] === id)),
        create: (data: any) => googleSheetsService.createTrip(data),
        update: (id: string, data: any) => googleSheetsService.updateTrip(id, data),
        delete: (id: string) => googleSheetsService.delete('trips', id),
        count: () => googleSheetsService.listResource('trips').then((list: any[]) => list.length),
    },
    expenses: {
        list: () => googleSheetsService.listResource('expenses'),
        get: (id: string) => googleSheetsService.listResource('expenses').then(list => list.find((e: any) => e['Mã chi phí'] === id)),
        create: (data: any) => googleSheetsService.upsert('expenses', [data]),
        update: (id: string, data: any) => googleSheetsService.upsert('expenses', [{ ...data, 'Mã chi phí': id }]),
        delete: (id: string) => googleSheetsService.delete('expenses', id),
        count: () => googleSheetsService.listResource('expenses').then((list: any[]) => list.length),
    },
    maintenance: {
        list: () => googleSheetsService.listResource('maintenance'),
        get: (id: string) => googleSheetsService.listResource('maintenance').then(list => list.find((m: any) => m['Mã lệnh'] === id)),
        create: (data: any) => googleSheetsService.upsert('maintenance', [data]),
        update: (id: string, data: any) => googleSheetsService.upsert('maintenance', [{ ...data, 'Mã lệnh': id }]),
        delete: (id: string) => googleSheetsService.delete('maintenance', id),
        count: () => googleSheetsService.listResource('maintenance').then((list: any[]) => list.length),
    },
};

/**
 * AdapterFactory
 * Automatically routes method calls to Electron, LAN, or Web (Google Sheets)
 */
export class AdapterFactory {
    static getAdapter(domainName: string): any {
        return new Proxy({}, {
            get(target, prop: string) {
                if (prop === 'then') return undefined; // Avoid Promise issues
                
                return async (...args: any[]) => {
                    // Try Web/Google Sheets first (for online version)
                    if (isWeb()) {
                        const webAdapter = (webDataAdapters as any)[domainName];
                        if (webAdapter && typeof webAdapter[prop] === 'function') {
                            return await webAdapter[prop](...args);
                        }
                        // Fallback: return empty array for list operations
                        if (prop === 'list') return [];
                        if (prop === 'count') return 0;
                        throw new Error(`Web adapter for ${domainName}.${prop} not implemented`);
                    }

                    // Electron/Desktop fallback
                    if (isLanMode()) {
                        const lanDomain = (LanClient as any)[domainName];
                        if (lanDomain && typeof lanDomain[prop] === 'function') {
                            const res = await lanDomain[prop](...args);
                            if (res && res.data !== undefined) return res.data;
                            return res;
                        }
                    } else {
                        const win = window as any;
                        if (!win.electronAPI || !win.electronAPI[domainName]) {
                            throw new Error(`Domain ${domainName} not mapped in preload.ts`);
                        }
                        const ipcDomain = win.electronAPI[domainName];
                        if (ipcDomain && typeof ipcDomain[prop] === 'function') {
                            const res = await ipcDomain[prop](...args);
                            if (res && !res.success) throw new Error(res.error || `Lỗi khi gọi ${domainName}.${prop}`);
                            if (res && res.data !== undefined) return res.data;
                            if (res && res.success) return undefined; // Return undefined for success without data
                            return res;
                        }
                    }
                    throw new Error(`Method ${prop} not found on adapter ${domainName}`);
                };
            }
        });
    }
}

// Export specific adapters using the factory
export const vehicleAdapter = AdapterFactory.getAdapter('vehicles');
export const tripAdapter = AdapterFactory.getAdapter('trips');
export const driverAdapter = AdapterFactory.getAdapter('drivers');
export const routeAdapter = AdapterFactory.getAdapter('routes');
export const customerAdapter = AdapterFactory.getAdapter('customers');
export const expenseAdapter = AdapterFactory.getAdapter('expenses');
export const maintenanceAdapter = AdapterFactory.getAdapter('maintenance');
export const transportOrderAdapter = AdapterFactory.getAdapter('transportOrders');
export const authAdapter = AdapterFactory.getAdapter('auth');
export const companySettingsAdapter = AdapterFactory.getAdapter('companySettings');
export const tripExpenseAdapter = AdapterFactory.getAdapter('tripExpenses');
export const expenseCategoryAdapter = AdapterFactory.getAdapter('expenseCategories');
export const accountingPeriodsAdapter = AdapterFactory.getAdapter('accountingPeriods');
export const alertsAdapter = AdapterFactory.getAdapter('alerts');
export const tiresAdapter = AdapterFactory.getAdapter('tires');
export const partnersAdapter = AdapterFactory.getAdapter('partners');
export const inventoryAdapter = AdapterFactory.getAdapter('inventory');

// Export all adapters as a single object for convenience
export const dataAdapter = {
    vehicles: vehicleAdapter,
    trips: tripAdapter,
    drivers: driverAdapter,
    routes: routeAdapter,
    customers: customerAdapter,
    expenses: expenseAdapter,
    maintenance: maintenanceAdapter,
    transportOrders: transportOrderAdapter,
    auth: authAdapter,
    companySettings: companySettingsAdapter,
    tripExpenses: tripExpenseAdapter,
    expenseCategories: expenseCategoryAdapter,
    accountingPeriods: accountingPeriodsAdapter,
    alerts: alertsAdapter,
    tires: tiresAdapter,
    partners: partnersAdapter,
    inventory: inventoryAdapter,
};
