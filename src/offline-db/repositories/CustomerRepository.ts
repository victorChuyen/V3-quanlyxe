/**
 * Customer Repository
 */

import type Database from 'better-sqlite3';
import type { Customer } from '@/shared/types/domain';
import { BaseRepository } from './BaseRepository';

export class CustomerRepository extends BaseRepository<Customer> {
  constructor(db: Database.Database) {
    super(db, 'customers');
  }

  findByCode(code: string): Customer | null {
    return this.db
      .prepare('SELECT * FROM customers WHERE customer_code = ? AND is_deleted = 0')
      .get(code) as Customer | null;
  }

  search(term: string, limit = 50): Customer[] {
    const pattern = `%${term}%`;
    return this.db
      .prepare(
        `SELECT * FROM customers WHERE is_deleted = 0 AND (
          customer_name LIKE ? OR customer_code LIKE ? OR phone LIKE ? OR email LIKE ?
        ) ORDER BY created_at DESC LIMIT ?`
      )
      .all(pattern, pattern, pattern, pattern, limit) as Customer[];
  }

  create(customer: Omit<Customer, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>): Customer {
    // Convert Vietnamese customer_type to English if needed
    let customerType: string = (customer.customer_type as string) || 'business';
    if (customerType === 'Doanh nghiệp') customerType = 'business';
    if (customerType === 'Cá nhân') customerType = 'individual';

    const stmt = this.db.prepare(
      `INSERT INTO customers (
        customer_code, customer_name, customer_type, short_name, tax_code,
        phone, email, address, contact_person, contact_phone,
        credit_limit, payment_terms, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const result = stmt.run(
      customer.customer_code,
      customer.customer_name,
      customerType,
      customer.short_name || null,
      customer.tax_code || null,
      customer.phone || null,
      customer.email || null,
      customer.address || null,
      customer.contact_person || null,
      customer.contact_phone || null,
      customer.credit_limit || 0,
      customer.payment_terms || 30,
      customer.notes || null
    );

    return this.db.prepare('SELECT * FROM customers WHERE rowid = ?').get(result.lastInsertRowid) as Customer;
  }

  update(id: string, updates: Partial<Omit<Customer, 'id' | 'is_deleted' | 'created_at' | 'updated_at'>>): Customer {
    const fields = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(', ');

    const values = Object.values(updates);
    values.push(id);

    this.db
      .prepare(`UPDATE customers SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...values);

    return this.findById(id) as Customer;
  }
  /**
   * Soft delete customer and update code to allow reuse
   */
  softDelete(id: string): void {
    this.db
      .prepare(
        "UPDATE customers SET is_deleted = 1, customer_code = customer_code || '_deleted_' || strftime('%s', 'now'), updated_at = datetime('now') WHERE id = ?"
      )
      .run(id);
  }

  /**
   * Get next customer code in format KH0000 (4 digits)
   * Uses centralized codegen module
   */
  getNextCode(): string {
    const allCodes = this.db
      .prepare(`SELECT customer_code FROM customers WHERE is_deleted = 0`)
      .all() as { customer_code: string }[];

    const existingCodes = allCodes.map(row => row.customer_code);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { customerCode } = require('@/utils/codegen');
    return customerCode.getNext(null, existingCodes);
  }
}
