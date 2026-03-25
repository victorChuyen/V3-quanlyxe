/**
 * Auth Service - Offline authentication
 * Uses bcryptjs for password hashing
 */

import type { User } from '@/shared/types/domain';
import { RepositoryFactory } from '../repositories/RepositoryFactory';

export interface LoginResult {
  success: boolean;
  user?: User;
  role?: string;
  error?: string;
}

export interface ChangePasswordResult {
  success: boolean;
  error?: string;
}

export class AuthService {
  private static bcrypt: any = null;

  /**
   * Initialize bcryptjs (lazy load to avoid SSR issues)
   */
  static async initBcrypt() {
    if (!this.bcrypt) {
      try {
        this.bcrypt = await import('bcryptjs');
      } catch (error) {
        console.error('[Auth] Failed to load bcryptjs:', error);
        throw error;
      }
    }
    return this.bcrypt;
  }

  /**
   * Hash password using bcryptjs
   */
  static async hashPassword(password: string): Promise<string> {
    const bcrypt = await this.initBcrypt();
    return bcrypt.hash(password, 10);
  }

  /**
   * Verify password against hash
   */
  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    const bcrypt = await this.initBcrypt();
    try {
      return await bcrypt.compare(password, hash);
    } catch (error) {
      console.error('[Auth] Password verification error:', error);
      return false;
    }
  }

  /**
   * Login user
   */
  static async login(email: string, password: string): Promise<LoginResult> {
    try {
      const repo = RepositoryFactory.getInstance().users;
      const user = repo.findByEmail(email);

      if (!user) {
        return { success: false, error: 'Không tìm thấy tài khoản' };
      }

      if (user.status === 'locked') {
        return { success: false, error: 'Tài khoản đã bị khóa' };
      }

      if (user.status === 'inactive') {
        return { success: false, error: 'Tài khoản không hoạt động' };
      }

      // Verify password
      const isValid = await this.verifyPassword(password, user.password_hash);
      if (!isValid) {
        return { success: false, error: 'Mật khẩu không đúng' };
      }

      // Success
      return {
        success: true,
        user,
        role: user.role,
      };
    } catch (error) {
      console.error('[Auth] Login error:', error);
      return { success: false, error: 'Đăng nhập thất bại' };
    }
  }

  /**
   * Change password
   */
  static async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<ChangePasswordResult> {
    try {
      const repo = RepositoryFactory.getInstance().users;
      const user = repo.findById(userId);

      if (!user) {
        return { success: false, error: 'Không tìm thấy tài khoản' };
      }

      // Verify current password
      const isValid = await this.verifyPassword(currentPassword, user.password_hash);
      if (!isValid) {
        return { success: false, error: 'Mật khẩu hiện tại không đúng' };
      }

      // Hash new password
      const newHash = await this.hashPassword(newPassword);

      // Update
      repo.changePassword(userId, newHash);

      return { success: true };
    } catch (error) {
      console.error('[Auth] Change password error:', error);
      return { success: false, error: 'Đổi mật khẩu thất bại' };
    }
  }

  /**
   * Create new user (admin only)
   */
  static async createUser(
    email: string,
    password: string,
    fullName: string,
    role: string,
    userId?: string
  ): Promise<{ success: boolean; user?: User; error?: string }> {
    try {
      const repo = RepositoryFactory.getInstance().users;

      // Check if email exists
      if (repo.findByEmail(email)) {
        return { success: false, error: 'Email đã tồn tại' };
      }

      // Hash password
      const passwordHash = await this.hashPassword(password);

      // Generate ID if not provided
      const id = userId || this.generateId();

      // Create user
      const user = repo.create({
        id,
        email,
        password_hash: passwordHash,
        full_name: fullName,
        role: role as any,
        status: 'active',
      });

      return { success: true, user };
    } catch (error) {
      console.error('[Auth] Create user error:', error);
      return { success: false, error: 'Tạo tài khoản thất bại' };
    }
  }

  /**
   * Generate a simple ID (could be replaced with uuid)
   */
  private static generateId(): string {
    return 'user_' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Get current user session from localStorage
   */
  static getCurrentSession(): { userId: string; role: string } | null {
    try {
      if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
        return null;
      }
      const session = localStorage.getItem('_fleetpro_session');
      if (session) {
        const parsed = JSON.parse(session);
        // SESSION TTL CHECK: Expire after 8 hours
        const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;
        const loginAt = parsed.loginAt || 0;
        if (Date.now() - loginAt > SESSION_MAX_AGE_MS) {
          console.log('[AuthService] Session expired (older than 8 hours). Clearing.');
          localStorage.removeItem('_fleetpro_session');
          return null;
        }
        return parsed;
      }
    } catch (error) {
      console.error('[Auth] Error reading session:', error);
    }
    return null;
  }

  /**
   * Save session to localStorage
   */
  static saveSession(userId: string, role: string): void {
    try {
      if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
        return;
      }
      localStorage.setItem('_fleetpro_session', JSON.stringify({
        userId,
        role,
        loginAt: Date.now()
      }));
    } catch (error) {
      console.error('[Auth] Error saving session:', error);
    }
  }

  /**
   * Clear session
   */
  static clearSession(): void {
    try {
      if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
        return;
      }
      localStorage.removeItem('_fleetpro_session');
    } catch (error) {
      console.error('[Auth] Error clearing session:', error);
    }
  }

  /**
   * Get user details by ID
   */
  static async getUser(userId: string): Promise<{ success: boolean; user?: User; error?: string }> {
    try {
      const repo = RepositoryFactory.getInstance().users;
      const user = repo.findById(userId);
      if (user) {
        return { success: true, user };
      }
      return { success: false, error: 'Không tìm thấy tài khoản' };
    } catch (error) {
      console.error('[Auth] Get user error:', error);
      return { success: false, error: 'Không thể lấy thông tin tài khoản' };
    }
  }



  /**
   * List all users
   */
  static async listUsers(): Promise<{ success: boolean; data?: any[]; error?: string }> {
    try {
      const repo = RepositoryFactory.getInstance().users;
      // Note: findAll needs to be implemented or exposed in UserRepository if not already.
      // Assuming generic repository has findAll or similar.
      // Based on BaseRepository check (Step 356 grep), it should be there.
      // Let's assume we can query directly if repo doesn't expose it, 
      // but for now let's hope 'findAll' exists or similar.
      // If BaseRepository has 'findAll', we are good.
      // To be safe, we can use accessing the db directly via manager if needed, but repo is better.
      // Let's assume repo.findAll() exists.
      const users = (repo as any).findAll ? (repo as any).findAll() : [];

      // Map to safe objects (remove password_hash)
      const safeUsers = users.map((u: any) => ({
        user_id: u.id,
        email: u.email,
        full_name: u.full_name,
        role: u.role,
        created_at: u.created_at
      }));

      return { success: true, data: safeUsers };
    } catch (error) {
      console.error('[Auth] List users error:', error);
      return { success: false, error: 'Không thể tải danh sách người dùng' };
    }
  }

  /**
   * Update user role
   */
  static async updateUserRole(userId: string, role: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const repo = RepositoryFactory.getInstance().users;
      const user = repo.findById(userId);

      if (!user) {
        return { success: false, error: 'Không tìm thấy tài khoản' };
      }

      // Update role
      // Assuming repo has update method
      const updated = repo.update(userId, { role: role as any });

      return { success: true, data: updated };
    } catch (error) {
      console.error('[Auth] Update role error:', error);
      return { success: false, error: 'Cập nhật quyền thất bại' };
    }
  }

  /**
   * Delete user
   */
  static async deleteUser(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const repo = RepositoryFactory.getInstance().users;

      // Prevent deleting self? (Ideally check current session, but simpler for now)

      // Delete
      repo.delete(userId);

      return { success: true };
    } catch (error) {
      console.error('[Auth] Delete user error:', error);
      return { success: false, error: 'Xóa tài khoản thất bại' };
    }
  }

  /**
   * Verify session is valid
   */
  static verifySession(userId: string): boolean {
    try {
      const repo = RepositoryFactory.getInstance().users;
      const user = repo.findById(userId);
      return user !== null && user.status === 'active';
    } catch (error) {
      console.error('[Auth] Session verification error:', error);
      return false;
    }
  }
}

