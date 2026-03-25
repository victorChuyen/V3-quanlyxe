/**
 * Repository Factory - Instantiate all repositories
 */

import type Database from 'better-sqlite3';
import { UserRepository } from './UserRepository';
import { VehicleRepository } from './VehicleRepository';
import { DriverRepository } from './DriverRepository';
import { TripRepository } from './TripRepository';
import { RouteRepository } from './RouteRepository';
import { CustomerRepository } from './CustomerRepository';
import { ExpenseRepository } from './ExpenseRepository';
import { ExpenseCategoryRepository } from './ExpenseCategoryRepository';
import { CompanySettingsRepository } from './CompanySettingsRepository';
import { InventoryItemRepository, TireRepository, PurchaseOrderRepository, InventoryTransactionRepository } from './InventoryRepository';

export class RepositoryFactory {
  private static instance: RepositoryFactory;
  private db: Database.Database;

  private _userRepository: UserRepository;
  private _vehicleRepository: VehicleRepository;
  private _driverRepository: DriverRepository;
  private _tripRepository: TripRepository;
  private _routeRepository: RouteRepository;
  private _customerRepository: CustomerRepository;
  private _expenseRepository: ExpenseRepository;
  private _expenseCategoryRepository: ExpenseCategoryRepository;
  private _companySettingsRepository: CompanySettingsRepository;
  
  private _inventoryItemRepository: InventoryItemRepository;
  private _tireRepository: TireRepository;
  private _purchaseOrderRepository: PurchaseOrderRepository;
  private _inventoryTransactionRepository: InventoryTransactionRepository;

  private constructor(db: Database.Database) {
    this.db = db;
    this._userRepository = new UserRepository(db);
    this._vehicleRepository = new VehicleRepository(db);
    this._driverRepository = new DriverRepository(db);
    this._tripRepository = new TripRepository(db);
    this._routeRepository = new RouteRepository(db);
    this._customerRepository = new CustomerRepository(db);
    this._expenseRepository = new ExpenseRepository(db);
    this._expenseCategoryRepository = new ExpenseCategoryRepository(db);
    this._companySettingsRepository = new CompanySettingsRepository(db);

    this._inventoryItemRepository = new InventoryItemRepository(db);
    this._tireRepository = new TireRepository(db);
    this._purchaseOrderRepository = new PurchaseOrderRepository(db);
    this._inventoryTransactionRepository = new InventoryTransactionRepository(db);
  }

  static initialize(db: Database.Database): void {
    RepositoryFactory.instance = new RepositoryFactory(db);
  }

  static getInstance(): RepositoryFactory {
    if (!RepositoryFactory.instance) {
      throw new Error('RepositoryFactory not initialized. Call initialize(db) first.');
    }
    return RepositoryFactory.instance;
  }

  get users(): UserRepository {
    return this._userRepository;
  }

  get vehicles(): VehicleRepository {
    return this._vehicleRepository;
  }

  get drivers(): DriverRepository {
    return this._driverRepository;
  }

  get trips(): TripRepository {
    return this._tripRepository;
  }

  get routes(): RouteRepository {
    return this._routeRepository;
  }

  get customers(): CustomerRepository {
    return this._customerRepository;
  }

  get expenses(): ExpenseRepository {
    return this._expenseRepository;
  }

  get expenseCategories(): ExpenseCategoryRepository {
    return this._expenseCategoryRepository;
  }

  get companySettings(): CompanySettingsRepository {
    return this._companySettingsRepository;
  }

  get inventoryItems(): InventoryItemRepository {
    return this._inventoryItemRepository;
  }

  get tires(): TireRepository {
    return this._tireRepository;
  }

  get purchaseOrders(): PurchaseOrderRepository {
    return this._purchaseOrderRepository;
  }

  get inventoryTransactions(): InventoryTransactionRepository {
    return this._inventoryTransactionRepository;
  }

  /**
   * Get raw database connection (for advanced queries)
   */
  getDb(): Database.Database {
    return this.db;
  }
}
