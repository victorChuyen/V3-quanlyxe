
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import path from 'path';

// Mock Electron before imports
vi.mock('electron', () => ({
    app: {
        isPackaged: false,
        getPath: () => path.resolve(process.cwd(), 'offline-db'),
    },
}));

import { vehicleHandlers, initializeServices, authHandlers } from '../electron/services';
import { initializeDatabase, getDatabaseManager, closeDatabase } from '../electron/database';

describe('RBAC Security Verification', () => {
    beforeAll(() => {
        process.env.DEMO = '1';
        initializeDatabase();
        // Initialize services with the DEMO db
        const db = getDatabaseManager().getDatabase();
        initializeServices(db);
    });

    afterAll(() => {
        closeDatabase();
    });

    it('should REJECT creation when no user is logged in', async () => {
        authHandlers.clearSession();

        const vehicleData = {
            vehicle_code: 'RBAC_FAIL',
            license_plate: '99A-RBAC',
            vehicle_type: 'Test',
            status: 'active'
        };

        // Now that we added RBAC checks, this shout THROW 'Unauthorized'
        expect(() => vehicleHandlers.create(vehicleData)).toThrow(/Unauthorized/i);
    });

    it('should ALLOW creation when ADMIN is logged in', async () => {
        // Log in as admin (mock login or use real credentials from seed)
        // Seeding creates 'admin@fleetpro.local' / '...'
        // But for unit test, we can just "inject" session if we exposed a way?
        // We exposed `authHandlers.login`.

        // We need real credentials from demo/seed.
        // admin@fleetpro.local / Admin123! (Use seed password hash logic?)
        // Actually, we can just mock `checkPermission`? No, we are testing integration.
        // We can just set session directly using our new `authHandlers.saveSession` logic? 
        // No, saveSession sets memory session in our new implementation!

        // Let's use `authHandlers.login` with the seed credentials if possible.
        // Or just use `saveSession` since we modified it to set `currentSession = ...`?
        // Checking code in Step 1260:
        // saveSession(userId, role) { currentSession = {userId, role}; }  <-- YES!

        authHandlers.saveSession('admin_id', 'admin');

        const vehicleData = {
            vehicle_code: 'RBAC_PASS',
            license_plate: '99A-RBAC-PASS',
            vehicle_type: 'Test',
            status: 'active',
            brand: 'Hino',
            model: 'XZ',
            year_manufactured: 2020
        };

        const result = vehicleHandlers.create(vehicleData);
        expect(result).toBeDefined();
        // Clean up
        vehicleHandlers.delete(result.id);
    });
});
