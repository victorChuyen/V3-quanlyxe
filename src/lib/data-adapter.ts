/**
 * Data Adapter Layer (Factory Pattern)
 * Provides interface for data access (Desktop/Electron Only)
 */

import { LanClient } from '@/services/lan/LanClient';

// Helper to check environment
export const isElectron = () => {
    return typeof window !== 'undefined' && window.electronAPI !== undefined;
};

// Mode Helper
const isLanMode = () => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('app_mode') === 'LAN_CLIENT';
};

/**
 * AdapterFactory
 * Automatically routes method calls to either LanClient or electronAPI
 */
export class AdapterFactory {
    static getAdapter(domainName: string): any {
        return new Proxy({}, {
            get(target, prop: string) {
                if (prop === 'then') return undefined; // Avoid Promise issues
                
                return async (...args: any[]) => {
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
