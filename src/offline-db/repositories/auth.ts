import { openDatabase } from '../db';
import bcrypt from 'bcryptjs';

export type User = {
  id: string;
  email: string;
  password_hash: string;
  full_name?: string;
  role?: string;
  created_at?: string;
};

export function findUserByEmail(email: string): User | null {
  const db = openDatabase();
  return db.prepare('SELECT id, email, password_hash, full_name, role, created_at FROM users WHERE email = ?').get(email) || null;
}

export function verifyPassword(email: string, plain: string): boolean {
  const user = findUserByEmail(email);
  if (!user) return false;
  return bcrypt.compareSync(plain, user.password_hash);
}

export function createUser(u: User) {
  const db = openDatabase();
  db.prepare('INSERT INTO users (id, email, password_hash, full_name, role, created_at) VALUES (?,?,?,?,?,?)')
    .run(u.id, u.email, u.password_hash, u.full_name || '', u.role || 'user', u.created_at || new Date().toISOString());
}

export default { findUserByEmail, verifyPassword, createUser };
