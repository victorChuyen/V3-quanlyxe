import { app } from 'electron';
import * as path from 'path';
import { initializeDatabase, getDatabaseManager } from '../electron/database';
import { initAuthManager, getAuthManager } from '../electron/auth';

// Mock Electron app if not running in Electron
if (!app) {
    console.error('This script must be run with electron');
    process.exit(1);
}

// We need to wait for app to be ready to use database
app.whenReady().then(async () => {
    try {
        console.log('--- QA: USERS TAB (Source) ---');

        // Setup database
        const dbPath = path.join(app.getPath('userData'), 'database.sqlite');
        console.log(`Database path: ${dbPath}`);

        initializeDatabase(dbPath);
        const dbManager = getDatabaseManager();

        // Setup Auth Service
        initAuthManager(dbManager.getDb());
        const auth = getAuthManager();

        // 1. LIST USERS
        console.log('\n[1] Listing existing users...');
        const listResult = await auth.listUsers();
        if (!listResult.success) {
            console.error('FAILED to list users:', listResult.error);
        } else {
            console.log(`Found ${listResult.users?.length || 0} users.`);
            listResult.users?.forEach((u: any) => console.log(` - ${u.email} (${u.role})`));
        }

        // 2. CREATE NEW USER
        const testUser = {
            email: `qa_test_${Date.now()}@example.com`,
            password: 'password123',
            full_name: 'QA Test User',
            role: 'viewer'
        };

        console.log(`\n[2] Creating new user: ${testUser.email}...`);
        const createResult = await auth.createUser(testUser.email, testUser.password, testUser.full_name, testUser.role);

        if (!createResult.success) {
            console.error('❌ FAILED to create user:', createResult.error);
        } else {
            console.log('✅ User created successfully:', createResult.user.id);

            // 3. EDIT USER (Update Status/Role)
            console.log('\n[3] Updating user status...');
            const updateResult = await auth.updateUserStatus(createResult.user.id, 'active');
            if (updateResult.success) console.log('✅ User status updated');
            else console.error('❌ Failed to update status:', updateResult.error);

            // 4. DELETE USER
            console.log('\n[4] Deleting test user...');
            const deleteResult = await auth.deleteUser(createResult.user.id); // Check if this exists in interface
            // If deleteUser is not in interface, we might need to check source. 
            // In auth.ts, deleteUser IS defined.
            if (deleteResult.success) console.log('✅ User deleted successfully');
            else console.error('❌ Failed to delete user:', deleteResult.error);
        }

        console.log('\n--- QA COMPLETED ---');
        process.exit(0);

    } catch (error) {
        console.error('FATAL ERROR:', error);
        process.exit(1);
    }
});
