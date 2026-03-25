/**
 * Authentication module for Electron
 * Handles user authentication with SQLite database
 */

import crypto from 'crypto';
import type Database from 'better-sqlite3';

export class AuthManager {
    private db: any;

    constructor(database: any) {
        this.db = database;
        this.ensureUsersTable();
    }

    /**
     * Ensure users table exists
     */
    private ensureUsersTable() {
        try {
            this.db.exec(`
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    full_name TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'admin' CHECK(role IN ('admin', 'manager', 'dispatcher', 'accountant', 'driver', 'viewer')),
                    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'locked')),
                    created_at TEXT NOT NULL DEFAULT (datetime('now')),
                    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
                
                CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
                CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
            `);
        } catch (error: any) {
            console.error('Error creating users table:', error.message);
        }
    }

    /**
     * Hash password using PBKDF2
     */
    private hashPassword(password: string): string {
        const salt = crypto.randomBytes(16);
        const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512');

        // Return salt + hash in format: salt:hash
        return salt.toString('hex') + ':' + hash.toString('hex');
    }

    /**
     * Verify password against hash
     */
    private verifyPassword(password: string, hash: string): boolean {
        try {
            const [saltHex, hashHex] = hash.split(':');
            if (!saltHex || !hashHex) return false;

            const salt = Buffer.from(saltHex, 'hex');
            const testHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512');

            return testHash.toString('hex') === hashHex;
        } catch (error) {
            console.error('Error verifying password:', error);
            return false;
        }
    }

    /**
     * Verify user credentials
     */
    async verifyUser(email: string, password: string): Promise<{ success: boolean; user?: any; error?: string }> {
        try {
            const stmt = this.db.prepare('SELECT id, email, password_hash, full_name, role, status FROM users WHERE email = ?');
            const user = stmt.get(email) as any;

            if (!user) {
                return { success: false, error: 'User not found' };
            }

            if (user.status !== 'active') {
                return { success: false, error: 'User account is not active' };
            }

            if (!this.verifyPassword(password, user.password_hash)) {
                return { success: false, error: 'Invalid password' };
            }

            return {
                success: true,
                user: {
                    id: user.id,
                    email: user.email,
                    full_name: user.full_name,
                    role: user.role,
                    status: user.status,
                    created_at: user.created_at,
                    updated_at: user.updated_at
                }
            };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Create new user
     */
    async createUser(email: string, password: string, fullName: string, role: string = 'admin'): Promise<{ success: boolean; user?: any; error?: string }> {
        try {
            // Check if user already exists
            const existingUser = this.db.prepare('SELECT id FROM users WHERE email = ?').get(email);
            if (existingUser) {
                return { success: false, error: 'User with this email already exists' };
            }

            const passwordHash = this.hashPassword(password);

            const stmt = this.db.prepare(`
                INSERT INTO users (email, password_hash, full_name, role, status)
                VALUES (?, ?, ?, ?, 'active')
            `);

            const result = stmt.run(email, passwordHash, fullName, role) as any;

            // Get created user
            const newUser = this.db.prepare('SELECT id, email, full_name, role, status, created_at, updated_at FROM users WHERE rowid = ?').get(result.lastInsertRowid);

            return {
                success: true,
                user: newUser
            };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Get user by ID
     */
    async getUser(userId: string): Promise<{ success: boolean; user?: any; error?: string }> {
        try {
            const stmt = this.db.prepare('SELECT id, email, full_name, role, status, created_at, updated_at FROM users WHERE id = ?');
            const user = stmt.get(userId);

            if (!user) {
                return { success: false, error: 'User not found' };
            }

            return { success: true, user };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * List all users
     */
    async listUsers(): Promise<{ success: boolean; users?: any[]; error?: string }> {
        try {
            const stmt = this.db.prepare('SELECT id, email, full_name, role, status, created_at, updated_at FROM users ORDER BY created_at DESC');
            const users = stmt.all();

            return { success: true, users };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Update user password
     */
    async updatePassword(userId: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
        try {
            const passwordHash = this.hashPassword(newPassword);

            const stmt = this.db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime("now") WHERE id = ?');
            stmt.run(passwordHash, userId);

            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Change user password (with old password verification)
     */
    async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
        try {
            // Get user with password hash
            const stmt = this.db.prepare('SELECT id, email, password_hash FROM users WHERE id = ?');
            const user = stmt.get(userId) as any;

            if (!user) {
                return { success: false, error: 'User not found' };
            }

            // Verify old password
            if (!this.verifyPassword(oldPassword, user.password_hash)) {
                return { success: false, error: 'Mật khẩu hiện tại không đúng' };
            }

            // Check if new password is same as old
            if (this.verifyPassword(newPassword, user.password_hash)) {
                return { success: false, error: 'Mật khẩu mới phải khác mật khẩu hiện tại' };
            }

            // Update to new password
            const passwordHash = this.hashPassword(newPassword);
            const updateStmt = this.db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime("now") WHERE id = ?');
            updateStmt.run(passwordHash, userId);

            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Update user status
     */
    async updateUserStatus(userId: string, status: 'active' | 'inactive' | 'locked'): Promise<{ success: boolean; error?: string }> {
        try {
            const stmt = this.db.prepare('UPDATE users SET status = ?, updated_at = datetime("now") WHERE id = ?');
            stmt.run(status, userId);

            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }
}

let authManager: AuthManager | null = null;

export function initAuthManager(database: any): AuthManager {
    if (!authManager) {
        authManager = new AuthManager(database);
    }
    return authManager;
}

export function getAuthManager(): AuthManager {
    if (!authManager) {
        throw new Error('AuthManager not initialized');
    }
    return authManager;
}
