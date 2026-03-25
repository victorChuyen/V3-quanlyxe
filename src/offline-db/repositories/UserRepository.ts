/**
 * User Repository - CRUD operations for users table
 */

import type Database from 'better-sqlite3';
import type { User } from '@/shared/types/domain';

export class UserRepository {
  constructor(private db: Database.Database) {}

  /**
   * Find user by email
   */
  findByEmail(email: string): User | null {
    return (
      this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as User | null
    );
  }

  /**
   * Find user by ID
   */
  findById(id: string): User | null {
    return this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | null;
  }

  /**
   * Get all users (admin only)
   */
  findAll(limit = 100, offset = 0): User[] {
    return this.db
      .prepare('SELECT * FROM users WHERE status != ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
      .all('locked', limit, offset) as User[];
  }

  /**
   * Count active users
   */
  count(): number {
    const result = this.db
      .prepare('SELECT COUNT(*) as count FROM users WHERE status != ?')
      .get('locked') as { count: number };
    return result.count;
  }

  /**
   * Create new user
   */
  create(user: Omit<User, 'created_at' | 'updated_at'>): User {
    const stmt = this.db.prepare(
      `INSERT INTO users (id, email, password_hash, full_name, role, status)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    stmt.run(user.id, user.email, user.password_hash, user.full_name, user.role, user.status);

    return this.findById(user.id) as User;
  }

  /**
   * Update user
   */
  update(id: string, updates: Partial<Omit<User, 'id' | 'created_at' | 'updated_at'>>): User {
    const fields = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(', ');

    const values = Object.values(updates);
    values.push(id);

    this.db
      .prepare(`UPDATE users SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...values);

    return this.findById(id) as User;
  }

  /**
   * Change password
   */
  changePassword(id: string, newPasswordHash: string): void {
    this.db
      .prepare(
        `UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`
      )
      .run(newPasswordHash, id);
  }

  /**
   * Lock user (mark as locked)
   */
  lock(id: string): void {
    this.db
      .prepare(`UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?`)
      .run('locked', id);
  }

  /**
   * Unlock user
   */
  unlock(id: string): void {
    this.db
      .prepare(`UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?`)
      .run('active', id);
  }

  /**
   * Deactivate user
   */
  deactivate(id: string): void {
    this.db
      .prepare(`UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?`)
      .run('inactive', id);
  }

  /**
   * Delete user (hard delete - admin only)
   */
  delete(id: string): void {
    this.db.prepare('DELETE FROM users WHERE id = ?').run(id);
  }
}
