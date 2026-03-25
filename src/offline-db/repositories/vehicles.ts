import { openDatabase } from '../db';

export type Vehicle = {
  id: string;
  reg_number?: string;
  model?: string;
  created_at?: string;
};

export function listVehicles(): Vehicle[] {
  const db = openDatabase();
  const rows = db.prepare('SELECT id, reg_number, model, created_at FROM vehicles ORDER BY created_at DESC').all();
  return rows as Vehicle[];
}

export function getVehicle(id: string): Vehicle | null {
  const db = openDatabase();
  return db.prepare('SELECT id, reg_number, model, created_at FROM vehicles WHERE id = ?').get(id) || null;
}

export function createVehicle(v: Vehicle) {
  const db = openDatabase();
  db.prepare('INSERT INTO vehicles (id, reg_number, model, created_at) VALUES (?, ?, ?, ?)')
    .run(v.id, v.reg_number || null, v.model || null, v.created_at || new Date().toISOString());
}

export function updateVehicle(id: string, v: Partial<Vehicle>) {
  const db = openDatabase();
  db.prepare('UPDATE vehicles SET reg_number = coalesce(?, reg_number), model = coalesce(?, model), updated_at = datetime(\'now\') WHERE id = ?')
    .run(v.reg_number || null, v.model || null, id);
}

export function deleteVehicle(id: string) {
  const db = openDatabase();
  db.prepare('DELETE FROM vehicles WHERE id = ?').run(id);
}

export default { listVehicles, getVehicle, createVehicle, updateVehicle, deleteVehicle };
