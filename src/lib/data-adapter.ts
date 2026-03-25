/**
 * Data Adapter Layer (Factory Pattern)
 * Provides interface for data access (Web/Google Sheets only)
 */

import { googleSheetsService } from '@/services/googleSheetsService';
import { getNextCodeByPrefix } from '@/lib/code-generator';

// Helper to check environment
export const isElectron = () => {
    return false;
};

export const isWeb = () => true;

const codeFieldByDomain: Record<string, { field: string; prefix: string; monthly?: boolean }> = {
    vehicles: { field: 'vehicle_code', prefix: 'XE' },
    drivers: { field: 'driver_code', prefix: 'TX' },
    customers: { field: 'customer_code', prefix: 'KH' },
    routes: { field: 'route_code', prefix: 'TD' },
    expenses: { field: 'expense_code', prefix: 'CP', monthly: true },
    maintenance: { field: 'order_code', prefix: 'BT', monthly: true },
    transportOrders: { field: 'order_code', prefix: 'DH', monthly: true },
};

const getRecordId = (record: any): string => {
    return record?.id || record?.record_id || record?.['Mã xe'] || record?.['Mã tài xế'] || record?.['Mã KH'] || record?.['Mã tuyến'] || record?.['Mã chuyến'] || record?.['Mã chi phí'] || record?.['Mã lệnh'] || record?.['Mã đơn hàng'];
};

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
        listByDateRange: (startDate: string, endDate: string) => googleSheetsService.listResource('trips').then((list: any[]) => list.filter((t: any) => t.departure_date >= startDate && t.departure_date <= endDate)),
        get: (id: string) => googleSheetsService.listResource('trips').then(list => list.find((t: any) => t['Mã chuyến'] === id)),
        create: (data: any) => googleSheetsService.createTrip(data),
        update: (id: string, data: any) => googleSheetsService.updateTrip(id, data),
        confirm: (id: string) => googleSheetsService.confirmTrip(id),
        close: (id: string, forceOverride: boolean = false) => googleSheetsService.closeTrip(id, forceOverride),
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
    transportOrders: {
        list: () => googleSheetsService.listResource('transportOrders'),
        create: (data: any) => googleSheetsService.upsert('transportOrders', [data]),
        update: (id: string, data: any) => googleSheetsService.upsert('transportOrders', [{ ...data, 'Mã đơn hàng': id }]),
        delete: (id: string) => googleSheetsService.delete('transportOrders', id),
        count: () => googleSheetsService.listResource('transportOrders').then((list: any[]) => list.length),
    },
    expenseCategories: {
        list: () => Promise.resolve([
            { id: 'fuel', category_name: 'Nhiên liệu', category_type: 'variable' },
            { id: 'toll', category_name: 'Cầu đường', category_type: 'variable' },
            { id: 'labor', category_name: 'Nhân công', category_type: 'fixed' },
            { id: 'maintenance', category_name: 'Bảo dưỡng', category_type: 'variable' },
            { id: 'other', category_name: 'Khác', category_type: 'variable' },
        ]),
    },
};

/**
 * AdapterFactory
 * Routes method calls to Web adapter only
 */
export class AdapterFactory {
    static getAdapter(domainName: string): any {
        return new Proxy({}, {
            get(target, prop: string) {
                if (prop === 'then') return undefined; // Avoid Promise issues
                
                return async (...args: any[]) => {
                    const webAdapter = (webDataAdapters as any)[domainName];
                    if (webAdapter && typeof webAdapter[prop] === 'function') {
                        return await webAdapter[prop](...args);
                    }

                    if (webAdapter && prop === 'getById') {
                        const id = args[0];
                        const list = await webAdapter.list();
                        return (list as any[]).find((item: any) => getRecordId(item) === id || item?.id === id) || null;
                    }

                    if (webAdapter && prop === 'listByStatus') {
                        const status = args[0];
                        const list = await webAdapter.list();
                        return (list as any[]).filter((item: any) => item?.status === status);
                    }

                    if (webAdapter && prop === 'search') {
                        const keyword = String(args[0] || '').toLowerCase().trim();
                        if (!keyword) return await webAdapter.list();
                        const list = await webAdapter.list();
                        return (list as any[]).filter((item: any) => JSON.stringify(item).toLowerCase().includes(keyword));
                    }

                    if (webAdapter && prop === 'softDelete') {
                        const id = args[0];
                        if (typeof webAdapter.delete === 'function') {
                            return await webAdapter.delete(id);
                        }
                        if (typeof webAdapter.update === 'function') {
                            return await webAdapter.update(id, { is_deleted: 1, status: 'inactive' });
                        }
                        return false;
                    }

                    if (webAdapter && ['confirm', 'startProgress', 'complete', 'cancel'].includes(String(prop))) {
                        const id = args[0];
                        if (typeof webAdapter.update !== 'function') return false;
                        const nowIso = new Date().toISOString();
                        if (prop === 'confirm') return await webAdapter.update(id, { status: 'confirmed', confirmed_at: nowIso });
                        if (prop === 'startProgress') return await webAdapter.update(id, { status: 'in_progress' });
                        if (prop === 'complete') return await webAdapter.update(id, { status: 'completed', completed_at: nowIso });
                        return await webAdapter.update(id, { status: 'cancelled', cancelled_at: nowIso });
                    }

                    if (webAdapter && prop === 'getStats') {
                        const list = await webAdapter.list();
                        const byStatus: Record<string, number> = {};
                        (list as any[]).forEach((item: any) => {
                            const status = item?.status || 'unknown';
                            byStatus[status] = (byStatus[status] || 0) + 1;
                        });
                        return { total: (list as any[]).length, byStatus };
                    }

                    if (webAdapter && prop === 'getNextCode') {
                        const codeCfg = codeFieldByDomain[domainName];
                        if (!codeCfg) {
                            throw new Error(`getNextCode not configured for ${domainName}`);
                        }
                        const prefix = codeCfg.monthly ? `${codeCfg.prefix}${new Date().toISOString().slice(2, 4)}${new Date().toISOString().slice(5, 7)}` : codeCfg.prefix;
                        const list = await webAdapter.list();
                        const existingCodes = (list as any[]).map((item: any) => item?.[codeCfg.field]);
                        return getNextCodeByPrefix(existingCodes, prefix, 4);
                    }

                    if (domainName === 'auth' && prop === 'listUsers') return [];
                    if (domainName === 'auth' && ['createUser', 'updateUserRole', 'deleteUser'].includes(String(prop))) {
                        throw new Error('Online mode: account management requires backend Account Service.');
                    }

                    if (prop === 'list') return [];
                    if (prop === 'count') return 0;
                    throw new Error(`Web adapter for ${domainName}.${prop} not implemented`);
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
