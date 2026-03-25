/**
 * Electron IPC Service Adapter
 * Maps IPC handlers to offline-db services
 * 
 * This file runs in the Electron main process and bridges:
 * - IPC calls from renderer (React)
 * - Services from src/offline-db
 */

import Database from 'better-sqlite3';
import { RepositoryFactory } from '../src/offline-db/repositories/RepositoryFactory';
import { AuthService } from '../src/offline-db/services/AuthService';
import { VehicleService } from '../src/offline-db/services/VehicleService';
import { DriverService } from '../src/offline-db/services/DriverService';
import { TripService } from '../src/offline-db/services/TripService';
import { RouteService } from '../src/offline-db/services/RouteService';
import { CustomerService } from '../src/offline-db/services/CustomerService';
import { TripExpenseService } from '../src/offline-db/services/TripExpenseService';
import { ExpenseService } from '../src/offline-db/services/ExpenseService';
import { MaintenanceService } from '../src/offline-db/services/MaintenanceService';
import { ExpenseCategoryService } from '../src/offline-db/services/ExpenseCategoryService';
import { CompanySettingsService } from '../src/offline-db/services/CompanySettingsService';
import { TransportOrderService } from '../src/offline-db/services/TransportOrderService';

/**
 * Initialize all IPC services with database connection
 */
export function initializeServices(db: Database.Database): void {
  console.log('[Services] Initializing repositories and services...');
  RepositoryFactory.initialize(db);
  console.log('[Services] Ready');
}

/**
 * RBAC Session Management (Server-Side)
 */
let currentSession: { userId: string; role: string } | null = null;

function checkPermission(requiredRoles: string[] = []) {
  if (!currentSession) {
    throw new Error('Unauthorized: No active session');
  }
  if (requiredRoles.length > 0 && !requiredRoles.includes(currentSession.role) && currentSession.role !== 'admin') {
    throw new Error(`Forbidden: Role '${currentSession.role}' denied access`);
  }
  return true;
}

/**
 * AUTH HANDLERS
 */
export const authHandlers = {
  async login(email: string, password: string) {
    const result = await AuthService.login(email, password);
    if (result.success && result.user) {
      currentSession = { userId: result.user.id, role: result.user.role };
      console.log('[Auth] Session started for:', email, 'Role:', result.user.role);
    }
    return result;
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    // Users can only change their own password unless admin
    if (currentSession?.userId !== userId && currentSession?.role !== 'admin') {
      throw new Error('Unauthorized');
    }
    return AuthService.changePassword(userId, currentPassword, newPassword);
  },

  async createUser(email: string, password: string, fullName: string, role: string) {
    checkPermission(['admin']);
    return AuthService.createUser(email, password, fullName, role);
  },

  getCurrentSession() {
    return currentSession; // Return memory session
  },

  async saveSession(userId: string, role: string) {
    // Verify user exists in DB with matching role before restoring session
    const userResult = await AuthService.getUser(userId);
    if (userResult.success && userResult.user && userResult.user.status === 'active') {
      // Use DB role, not client-provided role (prevent escalation)
      currentSession = { userId, role: userResult.user.role };
    } else {
      console.warn('[Auth] Session restore failed: user not found or inactive:', userId);
      currentSession = null;
    }
  },

  clearSession() {
    currentSession = null;
    AuthService.clearSession();
  },

  verifySession(userId: string) {
    return AuthService.verifySession(userId);
  },

  async getUser(userId: string) {
    return AuthService.getUser(userId);
  },

  async updateUserRole(userId: string, role: string) {
    checkPermission(['admin']); // Only admin can change roles
    // Prevent admin from demoting themselves
    if (currentSession?.userId === userId) {
      throw new Error('Không thể thay đổi vai trò của chính mình');
    }
    return AuthService.updateUserRole(userId, role);
  },

  async deleteUser(userId: string) {
    checkPermission(['admin']); // Only admin can delete users
    // Prevent admin from deleting themselves
    if (currentSession?.userId === userId) {
      throw new Error('Không thể xóa tài khoản của chính mình');
    }
    return AuthService.deleteUser(userId);
  },

  async listUsers() {
    checkPermission(['admin', 'manager']);
    return AuthService.listUsers();
  },
};

/**
 * VEHICLE HANDLERS
 */
export const vehicleHandlers = {
  list(limit?: number, offset?: number) {
    return VehicleService.getAll(limit, offset);
  },

  getById(id: string) {
    return VehicleService.getById(id);
  },

  search(term: string, limit?: number) {
    return VehicleService.search(term, limit);
  },

  listByStatus(status: string, limit?: number) {
    return VehicleService.getByStatus(status, limit);
  },

  count() {
    return VehicleService.count();
  },

  create(vehicle: any) {
    checkPermission(['admin', 'manager']);
    return VehicleService.create(vehicle);
  },

  update(id: string, updates: any) {
    checkPermission(['admin', 'manager']);
    return VehicleService.update(id, updates);
  },

  delete(id: string) {
    checkPermission(['admin']);
    VehicleService.delete(id);
  },

  getDashboardStats() {
    return VehicleService.getDashboardStats();
  },

  getNextCode() {
    return VehicleService.getNextCode();
  },
};

/**
 * DRIVER HANDLERS
 */
export const driverHandlers = {
  list(limit?: number, offset?: number) {
    return DriverService.getAll(limit, offset);
  },

  getById(id: string) {
    return DriverService.getById(id);
  },

  search(term: string) {
    return DriverService.search(term);
  },

  listByStatus(status: string) {
    return DriverService.getByStatus(status);
  },

  count() {
    return DriverService.count();
  },

  create(driver: any) {
    checkPermission(['admin', 'manager']);
    return DriverService.create(driver);
  },

  update(id: string, updates: any) {
    checkPermission(['admin', 'manager']);
    return DriverService.update(id, updates);
  },

  delete(id: string) {
    checkPermission(['admin']);
    DriverService.delete(id);
  },

  assignVehicle(driverId: string, vehicleId: string | null) {
    checkPermission(['admin', 'manager', 'dispatcher']);
    DriverService.assignVehicle(driverId, vehicleId);
  },

  getDashboardStats() {
    return DriverService.getDashboardStats();
  },

  getNextCode() {
    return DriverService.getNextCode();
  },
};

/**
 * TRIP HANDLERS
 */
export const tripHandlers = {
  list(limit?: number, offset?: number) {
    return TripService.getAll(limit, offset);
  },

  getById(id: string) {
    return TripService.getById(id);
  },

  listByVehicle(vehicleId: string, limit?: number) {
    return TripService.getByVehicle(vehicleId, limit);
  },

  listByDriver(driverId: string, limit?: number) {
    return TripService.getByDriver(driverId, limit);
  },

  listByStatus(status: string, limit?: number) {
    return TripService.getByStatus(status, limit);
  },

  listByCustomer(customerId: string, limit?: number) {
    return TripService.getByCustomer(customerId, limit);
  },

  listByDateRange(startDate: string, endDate: string) {
    return TripService.getByDateRange(startDate, endDate);
  },

  search(term: string) {
    return TripService.search(term);
  },

  count() {
    return TripService.count();
  },

  create(trip: any) {
    checkPermission(['admin', 'manager', 'dispatcher']);
    return TripService.create(trip);
  },

  update(id: string, updates: any) {
    checkPermission(['admin', 'manager', 'dispatcher']);
    return TripService.update(id, updates);
  },

  delete(id: string) {
    checkPermission(['admin']);
    TripService.delete(id);
  },

  confirm(id: string) {
    checkPermission(['admin', 'manager']);
    return TripService.confirm(id);
  },

  close(id: string) {
    checkPermission(['admin', 'manager', 'accountant']);
    return TripService.close(id);
  },

  dispatched(id: string) {
    checkPermission(['admin', 'manager', 'dispatcher']);
    return TripService.dispatched(id);
  },

  start(id: string, actualDepartureTime: string) {
    checkPermission(['admin', 'manager', 'dispatcher']);
    return TripService.start(id, actualDepartureTime);
  },

  complete(id: string, actualArrivalTime: string, actualDistanceKm: number) {
    checkPermission(['admin', 'manager', 'dispatcher']);
    return TripService.complete(id, actualArrivalTime, actualDistanceKm);
  },

  cancel(id: string) {
    checkPermission(['admin', 'manager']);
    return TripService.cancel(id);
  },

  getStats(dateFrom?: string, dateTo?: string) {
    return TripService.getStats(dateFrom, dateTo);
  },

  getDashboardStats() {
    return TripService.getDashboardStats();
  },

  getNextCode() {
    return TripService.getNextCode();
  },
};

/**
 * ROUTE HANDLERS
 */
export const routeHandlers = {
  list(limit?: number, offset?: number) {
    return RouteService.getAll(limit, offset);
  },

  getById(id: string) {
    return RouteService.getById(id);
  },

  search(term: string, limit?: number) {
    return RouteService.search(term, limit);
  },

  listByStatus(status: string) {
    return RouteService.getByStatus(status);
  },

  count() {
    return RouteService.count();
  },

  create(route: any) {
    checkPermission(['admin', 'manager']);
    return RouteService.create(route);
  },

  update(id: string, updates: any) {
    checkPermission(['admin', 'manager']);
    return RouteService.update(id, updates);
  },

  delete(id: string) {
    checkPermission(['admin']);
    RouteService.delete(id);
  },

  getNextCode() {
    return RouteService.getNextCode();
  },
};

/**
 * CUSTOMER HANDLERS
 */
export const customerHandlers = {
  list(limit?: number, offset?: number) {
    return CustomerService.getAll(limit, offset);
  },

  getById(id: string) {
    return CustomerService.getById(id);
  },

  search(term: string, limit?: number) {
    return CustomerService.search(term, limit);
  },

  count() {
    return CustomerService.count();
  },

  create(customer: any) {
    checkPermission(['admin', 'manager']);
    return CustomerService.create(customer);
  },

  update(id: string, updates: any) {
    checkPermission(['admin', 'manager']);
    return CustomerService.update(id, updates);
  },

  delete(id: string) {
    checkPermission(['admin']);
    CustomerService.delete(id);
  },

  getNextCode() {
    return CustomerService.getNextCode();
  },
};

/**
 * TRIP EXPENSE HANDLERS
 */
export const tripExpenseHandlers = {
  list(limit?: number, offset?: number) {
    return TripExpenseService.getAll(limit, offset);
  },

  getById(id: string) {
    return TripExpenseService.getById(id);
  },

  listByTrip(tripId: string) {
    return TripExpenseService.getByTrip(tripId);
  },

  listByType(type: string, limit?: number) {
    return TripExpenseService.getByType(type, limit);
  },

  getTotalByTrip(tripId: string) {
    return TripExpenseService.getTotalByTrip(tripId);
  },

  getTotalByType(tripId: string, type: string) {
    return TripExpenseService.getTotalByType(tripId, type);
  },

  count() {
    return TripExpenseService.count();
  },

  create(expense: any) {
    checkPermission(['admin', 'manager', 'accountant']);
    return TripExpenseService.create(expense);
  },

  update(id: string, updates: any) {
    checkPermission(['admin', 'manager', 'accountant']);
    return TripExpenseService.update(id, updates);
  },

  delete(id: string) {
    checkPermission(['admin']);
    TripExpenseService.delete(id);
  },
};

/**
 * EXPENSE HANDLERS
 */
export const expenseHandlers = {
  list(limit?: number, offset?: number) {
    return ExpenseService.getAll(limit, offset);
  },

  getById(id: string) {
    return ExpenseService.getById(id);
  },

  listByTrip(tripId: string) {
    return ExpenseService.getByTrip(tripId);
  },

  listByStatus(status: string, limit?: number) {
    return ExpenseService.getByStatus(status, limit);
  },

  listByCategory(categoryId: string, limit?: number) {
    return ExpenseService.getByCategory(categoryId, limit);
  },

  search(term: string) {
    return ExpenseService.search(term);
  },

  count() {
    return ExpenseService.count();
  },

  create(expense: any) {
    checkPermission(['admin', 'manager', 'accountant']);
    return ExpenseService.create(expense);
  },

  update(id: string, updates: any) {
    checkPermission(['admin', 'manager', 'accountant']);
    return ExpenseService.update(id, updates);
  },

  softDelete(id: string) {
    checkPermission(['admin']);
    ExpenseService.softDelete(id);
  },

  confirm(id: string) {
    checkPermission(['admin', 'manager', 'accountant']);
    return ExpenseService.confirm(id);
  },

  listAllocations(expenseId: string) {
    return ExpenseService.listAllocations(expenseId);
  },

  createAllocation(allocation: any) {
    checkPermission(['admin', 'manager', 'accountant']);
    return ExpenseService.createAllocation(allocation);
  },

  deleteAllocation(id: string) {
    checkPermission(['admin']);
    return ExpenseService.deleteAllocation(id);
  },

  getNextCode() {
    return ExpenseService.getNextCode();
  },
};

/**
 * MAINTENANCE HANDLERS
 */
export const maintenanceHandlers = {
  list(limit?: number, offset?: number) {
    return MaintenanceService.getAll(limit, offset);
  },

  getById(id: string) {
    return MaintenanceService.getById(id);
  },

  listByVehicle(vehicleId: string) {
    return MaintenanceService.getByVehicle(vehicleId);
  },

  listByStatus(status: string, limit?: number) {
    return MaintenanceService.getByStatus(status, limit);
  },

  getUpcoming(limit?: number) {
    return MaintenanceService.getUpcoming(limit);
  },

  count() {
    return MaintenanceService.count();
  },

  create(order: any) {
    checkPermission(['admin', 'manager']);
    return MaintenanceService.create(order);
  },

  update(id: string, updates: any, reason?: string) {
    checkPermission(['admin', 'manager']);
    const overrideOptions = (currentSession?.role === 'admin' && reason)
      ? { adminOverride: true, reason, userId: currentSession.userId }
      : undefined;
    return MaintenanceService.update(id, updates, overrideOptions);
  },

  softDelete(id: string, reason?: string) {
    checkPermission(['admin']);
    const overrideOptions = (currentSession?.role === 'admin' && reason)
      ? { adminOverride: true, reason, userId: currentSession.userId }
      : undefined;
    MaintenanceService.softDelete(id, overrideOptions);
  },

  getNextCode() {
    return MaintenanceService.getNextCode();
  },
};

/**
 * EXPENSE CATEGORY HANDLERS
 */
export const expenseCategoryHandlers = {
  list(limit?: number, offset?: number) {
    return ExpenseCategoryService.getAll(limit, offset);
  },

  getById(id: string) {
    return ExpenseCategoryService.getById(id);
  },
};

/**
 * COMPANY SETTINGS HANDLERS
 */
export const companySettingsHandlers = {
  getSettings() {
    return CompanySettingsService.getSettings();
  },

  updateSettings(settings: any) {
    checkPermission(['admin']);
    return CompanySettingsService.updateSettings(settings);
  },
};

/**
 * TRANSPORT ORDER HANDLERS
 */
export const transportOrderHandlers = {
  list(limit?: number, offset?: number) {
    return TransportOrderService.getAll(limit, offset);
  },

  getById(id: string) {
    return TransportOrderService.getById(id);
  },

  listByCustomer(customerId: string, limit?: number) {
    return TransportOrderService.getByCustomer(customerId, limit);
  },

  listByStatus(status: string, limit?: number) {
    return TransportOrderService.getByStatus(status, limit);
  },

  listByDateRange(startDate: string, endDate: string) {
    return TransportOrderService.getByDateRange(startDate, endDate);
  },

  search(term: string) {
    return TransportOrderService.search(term);
  },

  count() {
    return TransportOrderService.count();
  },

  create(order: any) {
    checkPermission(['admin', 'manager']);
    return TransportOrderService.create(order);
  },

  update(id: string, updates: any) {
    checkPermission(['admin', 'manager']);
    return TransportOrderService.update(id, updates);
  },

  softDelete(id: string) {
    checkPermission(['admin']);
    TransportOrderService.softDelete(id);
  },

  confirm(id: string) {
    checkPermission(['admin', 'manager']);
    return TransportOrderService.confirm(id);
  },

  startProgress(id: string) {
    checkPermission(['admin', 'manager', 'dispatcher']);
    return TransportOrderService.startProgress(id);
  },

  complete(id: string) {
    checkPermission(['admin', 'manager', 'dispatcher']);
    return TransportOrderService.complete(id);
  },

  cancel(id: string) {
    checkPermission(['admin', 'manager']);
    return TransportOrderService.cancel(id);
  },

  getStats() {
    return TransportOrderService.getStats();
  },

  getNextCode() {
    return TransportOrderService.getNextCode();
  },
};

/**
 * INVENTORY HANDLERS
 */
import { InventoryService } from '../src/offline-db/services/InventoryService';

export const inventoryHandlers = {
  listItems(params?: any) { return InventoryService.listItems(params); },
  getItemById(id: string) { return InventoryService.getItemById(id); },
  createItem(data: any) { checkPermission(['admin', 'manager', 'dispatcher']); return InventoryService.createItem(data); },
  updateItem(id: string, data: any) { checkPermission(['admin', 'manager', 'dispatcher']); return InventoryService.updateItem(id, data); },
  deleteItem(id: string) { checkPermission(['admin', 'manager']); return InventoryService.deleteItem(id); },

  createTransaction(data: any) { checkPermission(['admin', 'manager', 'dispatcher', 'accountant']); return InventoryService.createTransaction(data); },
  listTransactions(itemId?: string) { return InventoryService.listTransactions(itemId); },

  listTires(params?: any) { return InventoryService.listTires(params); },
  getTireById(id: string) { return InventoryService.getTireById(id); },
  createTire(data: any) { checkPermission(['admin', 'manager', 'dispatcher']); return InventoryService.createTire(data); },
  updateTire(id: string, data: any) { checkPermission(['admin', 'manager', 'dispatcher']); return InventoryService.updateTire(id, data); },

  // Purchase Orders
  listPOs() { return InventoryService.listPOs(); },
  createPO(data: any) { checkPermission(['admin', 'manager', 'dispatcher']); return InventoryService.createPO(data); },
  updatePO(id: string, data: any) { checkPermission(['admin', 'manager']); return InventoryService.updatePO(id, data); },
};
