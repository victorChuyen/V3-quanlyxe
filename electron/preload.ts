import { contextBridge, ipcRenderer } from 'electron';

// Mark renderer as running in Electron (for routing detection in React)
(window as any).__ELECTRON_RENDERER__ = true;

const electronAPI = {
    db: {
        stats: () => ipcRenderer.invoke('db:stats'),
        backup: (name?: string) => ipcRenderer.invoke('db:backup', name),
        restore: (backupPath: string) => ipcRenderer.invoke('db:restore', backupPath),
    },

    backup: {
        list: () => ipcRenderer.invoke('backup:list'),
        create: () => ipcRenderer.invoke('backup:create'),
        export: (path: string) => ipcRenderer.invoke('backup:export', path),
    },

    vehicles: {
        list: () => ipcRenderer.invoke('vehicles:list'),
        getById: (id: string) => ipcRenderer.invoke('vehicles:getById', id),
        search: (term: string) => ipcRenderer.invoke('vehicles:search', term),
        create: (data: any) => ipcRenderer.invoke('vehicles:create', data),
        update: (id: string, data: any) => ipcRenderer.invoke('vehicles:update', id, data),
        softDelete: (id: string) => ipcRenderer.invoke('vehicles:softDelete', id),
        listByStatus: (status: string) => ipcRenderer.invoke('vehicles:listByStatus', status),
        getNextCode: () => ipcRenderer.invoke('vehicles:getNextCode'),
    },

    trips: {
        list: () => ipcRenderer.invoke('trips:list'),
        getById: (id: string) => ipcRenderer.invoke('trips:getById', id),
        listByDateRange: (startDate: string, endDate: string) =>
            ipcRenderer.invoke('trips:listByDateRange', startDate, endDate),
        listByStatus: (status: string) => ipcRenderer.invoke('trips:listByStatus', status),
        search: (term: string) => ipcRenderer.invoke('trips:search', term),
        create: (data: any) => ipcRenderer.invoke('trips:create', data),
        update: (id: string, data: any) => ipcRenderer.invoke('trips:update', id, data),
        confirm: (id: string) => ipcRenderer.invoke('trips:confirm', id),
        close: (id: string, forceOverride?: boolean) => ipcRenderer.invoke('trips:close', id, forceOverride),
        dispatched: (id: string) => ipcRenderer.invoke('trips:dispatched', id),
        start: (id: string, actualDepartureTime: string) => ipcRenderer.invoke('trips:start', { id, actualDepartureTime }),
        complete: (id: string, actualArrivalTime: string, actualDistanceKm: number) =>
            ipcRenderer.invoke('trips:complete', { id, actualArrivalTime, actualDistanceKm }),
        cancel: (id: string) => ipcRenderer.invoke('trips:cancel', id),
        softDelete: (id: string) => ipcRenderer.invoke('trips:softDelete', id),
        getNextCode: () => ipcRenderer.invoke('trips:getNextCode'),
    },

    drivers: {
        list: () => ipcRenderer.invoke('drivers:list'),
        getById: (id: string) => ipcRenderer.invoke('drivers:getById', id),
        search: (term: string) => ipcRenderer.invoke('drivers:search', term),
        create: (data: any) => ipcRenderer.invoke('drivers:create', data),
        update: (id: string, data: any) => ipcRenderer.invoke('drivers:update', id, data),
        softDelete: (id: string) => ipcRenderer.invoke('drivers:softDelete', id),
        listByStatus: (status: string) => ipcRenderer.invoke('drivers:listByStatus', status),
        getNextCode: () => ipcRenderer.invoke('drivers:getNextCode'),
    },

    routes: {
        list: () => ipcRenderer.invoke('routes:list'),
        getById: (id: string) => ipcRenderer.invoke('routes:getById', id),
        search: (term: string) => ipcRenderer.invoke('routes:search', term),
        create: (data: any) => ipcRenderer.invoke('routes:create', data),
        update: (id: string, data: any) => ipcRenderer.invoke('routes:update', id, data),
        softDelete: (id: string) => ipcRenderer.invoke('routes:softDelete', id),
        getNextCode: () => ipcRenderer.invoke('routes:getNextCode'),
    },

    customers: {
        list: () => ipcRenderer.invoke('customers:list'),
        getById: (id: string) => ipcRenderer.invoke('customers:getById', id),
        search: (term: string) => ipcRenderer.invoke('customers:search', term),
        create: (data: any) => ipcRenderer.invoke('customers:create', data),
        update: (id: string, data: any) => ipcRenderer.invoke('customers:update', id, data),
        softDelete: (id: string) => ipcRenderer.invoke('customers:softDelete', id),
        getNextCode: () => ipcRenderer.invoke('customers:getNextCode'),
    },

    expenses: {
        list: () => ipcRenderer.invoke('expenses:list'),
        getById: (id: string) => ipcRenderer.invoke('expenses:getById', id),
        listByTrip: (tripId: string) => ipcRenderer.invoke('expenses:listByTrip', tripId),
        listByStatus: (status: string) => ipcRenderer.invoke('expenses:listByStatus', status),
        search: (term: string) => ipcRenderer.invoke('expenses:search', term),
        create: (data: any) => ipcRenderer.invoke('expenses:create', data),
        update: (id: string, data: any) => ipcRenderer.invoke('expenses:update', id, data),
        confirm: (id: string) => ipcRenderer.invoke('expenses:confirm', id),
        softDelete: (id: string) => ipcRenderer.invoke('expenses:softDelete', id),
        listAllocations: (expenseId: string) => ipcRenderer.invoke('expenses:listAllocations', expenseId),
        createAllocation: (data: any) => ipcRenderer.invoke('expenses:createAllocation', data),
        deleteAllocation: (id: string) => ipcRenderer.invoke('expenses:deleteAllocation', id),
        getNextCode: () => ipcRenderer.invoke('expenses:getNextCode'),
    },

    expenseCategories: {
        list: () => ipcRenderer.invoke('expenseCategories:list'),
    },

    maintenance: {
        list: () => ipcRenderer.invoke('maintenance:list'),
        getById: (id: string) => ipcRenderer.invoke('maintenance:getById', id),
        listByVehicle: (vehicleId: string) => ipcRenderer.invoke('maintenance:listByVehicle', vehicleId),
        listByStatus: (status: string) => ipcRenderer.invoke('maintenance:listByStatus', status),
        create: (data: any) => ipcRenderer.invoke('maintenance:create', data),
        update: (id: string, data: any, reason?: string) => ipcRenderer.invoke('maintenance:update', id, data, reason),
        softDelete: (id: string, reason?: string) => ipcRenderer.invoke('maintenance:softDelete', id, reason),
        getNextCode: () => ipcRenderer.invoke('maintenance:getNextCode'),
    },

    auth: {
        login: (email: string, password: string) => ipcRenderer.invoke('auth:login', { email, password }),
        verifyUser: (email: string, password: string) => ipcRenderer.invoke('auth:verify-user', { email, password }),
        createUser: (email: string, password: string, fullName: string, role?: string) =>
            ipcRenderer.invoke('auth:create-user', { email, password, fullName, role }),
        getUser: (userId: string) => ipcRenderer.invoke('auth:get-user', userId),
        listUsers: () => ipcRenderer.invoke('auth:list-users'),
        updatePassword: (userId: string, newPassword: string) => ipcRenderer.invoke('auth:update-password', userId, newPassword),
        changePassword: (userId: string, currentPassword: string, newPassword: string) =>
            ipcRenderer.invoke('auth:changePassword', { userId, currentPassword, newPassword }),
        updateUserRole: (userId: string, role: string) => ipcRenderer.invoke('auth:update-user-role', userId, role),
        deleteUser: (userId: string) => ipcRenderer.invoke('auth:delete-user', userId),
        logout: () => ipcRenderer.invoke('auth:logout'),
        saveSession: (userId: string, role: string) => ipcRenderer.invoke('auth:saveSession', userId, role),
    },

    companySettings: {
        getSettings: () => ipcRenderer.invoke('company:getSettings'),
        updateSettings: (settings: any) => ipcRenderer.invoke('company:updateSettings', settings),
    },

    transportOrders: {
        list: () => ipcRenderer.invoke('transportOrders:list'),
        getById: (id: string) => ipcRenderer.invoke('transportOrders:getById', id),
        listByCustomer: (customerId: string) => ipcRenderer.invoke('transportOrders:listByCustomer', customerId),
        listByStatus: (status: string) => ipcRenderer.invoke('transportOrders:listByStatus', status),
        listByDateRange: (startDate: string, endDate: string) =>
            ipcRenderer.invoke('transportOrders:listByDateRange', startDate, endDate),
        search: (term: string) => ipcRenderer.invoke('transportOrders:search', term),
        count: () => ipcRenderer.invoke('transportOrders:count'),
        create: (data: any) => ipcRenderer.invoke('transportOrders:create', data),
        update: (id: string, data: any) => ipcRenderer.invoke('transportOrders:update', id, data),
        softDelete: (id: string) => ipcRenderer.invoke('transportOrders:softDelete', id),
        confirm: (id: string) => ipcRenderer.invoke('transportOrders:confirm', id),
        startProgress: (id: string) => ipcRenderer.invoke('transportOrders:startProgress', id),
        complete: (id: string) => ipcRenderer.invoke('transportOrders:complete', id),
        cancel: (id: string) => ipcRenderer.invoke('transportOrders:cancel', id),
        getStats: () => ipcRenderer.invoke('transportOrders:getStats'),
        getNextCode: () => ipcRenderer.invoke('transportOrders:getNextCode'),
    },

    config: {
        get: () => ipcRenderer.invoke('config:get'),
        save: (config: any) => ipcRenderer.invoke('config:save', config),
    },

    debug: {
        healthCheck: () => ipcRenderer.invoke('debug:health-check'),
    },

    reports: {
        vehicleProfitability: (startDate?: string, endDate?: string) =>
            ipcRenderer.invoke('reports:vehicle-profitability', startDate, endDate),
        customerDebt: () => ipcRenderer.invoke('reports:customer-debt'),
        unusualExpenses: () => ipcRenderer.invoke('reports:unusual-expenses'),
    },

    database: {
        validateIntegrity: () => ipcRenderer.invoke('database:validate-integrity'),
        purgeAll: () => ipcRenderer.invoke('database:purge-all'),
    },

    safeStorage: {
        isAvailable: () => ipcRenderer.invoke('safeStorage:isAvailable'),
        store: (key: string, value: string) => ipcRenderer.invoke('safeStorage:store', key, value),
        retrieve: (key: string) => ipcRenderer.invoke('safeStorage:retrieve', key),
        delete: (key: string) => ipcRenderer.invoke('safeStorage:delete', key),
    },

    gdrive: {
        getAuthUrl: (clientId: string, clientSecret: string) => ipcRenderer.invoke('gdrive:getAuthUrl', clientId, clientSecret),
        authenticate: (code: string, clientId: string, clientSecret: string) => ipcRenderer.invoke('gdrive:authenticate', code, clientId, clientSecret),
        saveFolderId: (folderId: string) => ipcRenderer.invoke('gdrive:saveFolderId', folderId),
        getStatus: () => ipcRenderer.invoke('gdrive:getStatus'),
        testUpload: (testFilePath: string, testFileName: string) => ipcRenderer.invoke('gdrive:testUpload', testFilePath, testFileName),
    },

    alerts: {
        getSummary: () => ipcRenderer.invoke('alerts:getSummary'),
    },

    inventory: {
        listItems: (params?: any) => ipcRenderer.invoke('inventory:listItems', params),
        getItemById: (id: string) => ipcRenderer.invoke('inventory:getItemById', id),
        createItem: (data: any) => ipcRenderer.invoke('inventory:createItem', data),
        updateItem: (id: string, data: any) => ipcRenderer.invoke('inventory:updateItem', id, data),
        deleteItem: (id: string) => ipcRenderer.invoke('inventory:deleteItem', id),
        createTransaction: (data: any) => ipcRenderer.invoke('inventory:createTransaction', data),
        listTransactions: (itemId?: string) => ipcRenderer.invoke('inventory:listTransactions', itemId),
        listTires: (params?: any) => ipcRenderer.invoke('tires:list', params),
        getTireById: (id: string) => ipcRenderer.invoke('tires:getById', id),
        createTire: (data: any) => ipcRenderer.invoke('tires:create', data),
        updateTire: (id: string, data: any) => ipcRenderer.invoke('tires:update', id, data),
        listPOs: () => ipcRenderer.invoke('inventory:listPOs'),
        createPO: (data: any) => ipcRenderer.invoke('inventory:createPO', data),
        updatePO: (id: string, data: any) => ipcRenderer.invoke('inventory:updatePO', id, data),
    },

    partners: {
        getAll: () => ipcRenderer.invoke('partners:getAll'),
        create: (data: any) => ipcRenderer.invoke('partners:create', data),
        importExcel: (partnerId: string, filePath: string, colMapping: any) => ipcRenderer.invoke('partners:importExcel', partnerId, filePath, colMapping),
    },

    openExternal: (url: string) => ipcRenderer.invoke('app:openExternal', url)
};

contextBridge.exposeInMainWorld('__ELECTRON_RENDERER__', true);
contextBridge.exposeInMainWorld('electronAPI', electronAPI);

export type ElectronAPI = typeof electronAPI;
