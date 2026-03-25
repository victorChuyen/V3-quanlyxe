/**
 * Base Repository - Common CRUD operations
 */

import type Database from 'better-sqlite3';
import { withRetrySync } from '@/utils/dbRetry';

export abstract class BaseRepository<T extends { id: string; is_deleted: number }> {
  protected tableName: string;

  constructor(protected db: Database.Database, tableName: string) {
    this.tableName = tableName;
  }

  /**
   * Find by ID (only active records)
   */
  findById(id: string): T | null {
    return withRetrySync(() => 
      this.db
        .prepare(`SELECT * FROM ${this.tableName} WHERE id = ? AND is_deleted = 0`)
        .get(id) as T | null
    );
  }

  /**
   * Find all (only active records)
   */
  findAll(limit = 100, offset = 0): T[] {
    return this.db
      .prepare(
        `SELECT * FROM ${this.tableName} WHERE is_deleted = 0 
         ORDER BY created_at DESC LIMIT ? OFFSET ?`
      )
      .all(limit, offset) as T[];
  }

  /**
   * Count active records
   */
  count(): number {
    const result = this.db
      .prepare(`SELECT COUNT(*) as count FROM ${this.tableName} WHERE is_deleted = 0`)
      .get() as { count: number };
    return result.count;
  }

  /**
   * Soft delete (mark as deleted)
   */
  softDelete(id: string): void {
    withRetrySync(() => 
      this.db
        .prepare(
          `UPDATE ${this.tableName} SET is_deleted = 1, updated_at = datetime('now') WHERE id = ?`
        )
        .run(id)
    );
  }

  /**
   * Hard delete (permanent)
   */
  hardDelete(id: string): void {
    withRetrySync(() => this.db.prepare(`DELETE FROM ${this.tableName} WHERE id = ?`).run(id));
  }

  /**
   * Restore soft-deleted record
   */
  restore(id: string): void {
    this.db
      .prepare(`UPDATE ${this.tableName} SET is_deleted = 0, updated_at = datetime('now') WHERE id = ?`)
      .run(id);
  }

  /**
   * Find all including deleted (admin only)
   */
  findAllIncludingDeleted(limit = 100, offset = 0): T[] {
    return this.db
      .prepare(`SELECT * FROM ${this.tableName} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .all(limit, offset) as T[];
  }

  /**
   * Find deleted records
   */
  findDeleted(limit = 100, offset = 0): T[] {
    return this.db
      .prepare(
        `SELECT * FROM ${this.tableName} WHERE is_deleted = 1 
         ORDER BY updated_at DESC LIMIT ? OFFSET ?`
      )
      .all(limit, offset) as T[];
  }
}
