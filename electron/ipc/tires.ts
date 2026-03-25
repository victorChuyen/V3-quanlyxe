import { ipcMain } from 'electron';
import { inventoryHandlers } from '../services';

export function setupTiresIPC() {
  console.log('[IPC] Setting up Inventory & Tires handlers...');

  // --- Mảng Vật Tư (Items) ---
  ipcMain.handle('inventory:listItems', async (_event, params) => {
    try { return { success: true, data: inventoryHandlers.listItems(params) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });
  ipcMain.handle('inventory:getItemById', async (_event, id) => {
    try { return { success: true, data: inventoryHandlers.getItemById(id) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });
  ipcMain.handle('inventory:createItem', async (_event, data) => {
    try { return { success: true, data: inventoryHandlers.createItem(data) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });
  ipcMain.handle('inventory:updateItem', async (_event, id, data) => {
    try { return { success: true, data: inventoryHandlers.updateItem(id, data) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });
  ipcMain.handle('inventory:deleteItem', async (_event, id) => {
    try { return { success: true, data: inventoryHandlers.deleteItem(id) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });

  // --- Mảng Giao Dịch Kho (Transactions) ---
  ipcMain.handle('inventory:createTransaction', async (_event, data) => {
    try { return { success: true, data: inventoryHandlers.createTransaction(data) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });
  ipcMain.handle('inventory:listTransactions', async (_event, itemId) => {
    try { return { success: true, data: inventoryHandlers.listTransactions(itemId) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });

  // --- Mảng Lốp Xe (Tires) ---
  ipcMain.handle('tires:list', async (_event, params) => {
    try { return { success: true, data: inventoryHandlers.listTires(params) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });
  ipcMain.handle('tires:getById', async (_event, id) => {
    try { return { success: true, data: inventoryHandlers.getTireById(id) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });
  ipcMain.handle('tires:create', async (_event, data) => {
    try { return { success: true, data: inventoryHandlers.createTire(data) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });
  ipcMain.handle('tires:update', async (_event, id, data) => {
    try { return { success: true, data: inventoryHandlers.updateTire(id, data) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });

  // --- Mảng Đơn Mua Sắm (Purchase Orders) ---
  ipcMain.handle('inventory:listPOs', async () => {
    try { return { success: true, data: inventoryHandlers.listPOs() }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });
  ipcMain.handle('inventory:createPO', async (_event, data) => {
    try { return { success: true, data: inventoryHandlers.createPO(data) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });
  ipcMain.handle('inventory:updatePO', async (_event, id, data) => {
    try { return { success: true, data: inventoryHandlers.updatePO(id, data) }; } 
    catch (e: any) { return { success: false, error: e.message }; }
  });

  console.log('[IPC] Inventory & Tires handlers registered');
}
