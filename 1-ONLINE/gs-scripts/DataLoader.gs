/**
 * GOOGLE APPS SCRIPT - SAVACO LOGISTICS DATA LOADER
 * Purpose: Load base entities (Routes, Customers, Vehicles, Drivers) from Google Sheets
 * into Web App for ONLINE frontend consumption
 * 
 * Setup:
 * 1. Create Google Sheets with tabs: "Routes", "Customers", "Vehicles", "Drivers"
 * 2. Deploy as Web App (Execute as: Service Account, accessible to: Anyone)
 * 3. Use sheet ID + API URL in frontend .env
 */

const CONFIG = {
  // Sheet IDs - replace with your actual Google Sheet ID
  SHEET_ID: PropertiesService.getScriptProperties().getProperty('SHEET_ID') || 'YOUR_SHEET_ID_HERE',
  
  // Deployed Web App endpoints
  API_ENDPOINT: ScriptApp.getService().getUrl(),
};

/**
 * Fetch Routes from Sheet
 * Sheet columns: [route_code, route_name, origin, destination, distance_km, estimated_duration_hours, toll_cost, standard_freight_rate]
 */
function getRoutes() {
  const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID).getSheetByName('Routes');
  if (!sheet) return { success: false, error: 'Routes sheet not found' };

  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const routes = [];

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === '') continue; // Skip empty rows

    const row = data[i];
    routes.push({
      id: generateId('rt'),
      route_code: row[0],
      route_name: row[1],
      origin: row[2],
      destination: row[3],
      distance_km: parseFloat(row[4]) || 0,
      estimated_duration_hours: parseFloat(row[5]) || 0,
      toll_cost: parseFloat(row[6]) || 0,
      standard_freight_rate: parseFloat(row[7]) || 0,
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  return { success: true, count: routes.length, data: routes };
}

/**
 * Fetch Customers from Sheet
 * Sheet columns: [customer_code, customer_name, short_name, tax_code, address, phone, email, payment_terms, credit_limit]
 */
function getCustomers() {
  const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID).getSheetByName('Customers');
  if (!sheet) return { success: false, error: 'Customers sheet not found' };

  const data = sheet.getDataRange().getValues();
  const customers = [];

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === '') continue;

    const row = data[i];
    customers.push({
      id: generateId('cust'),
      customer_code: row[0],
      customer_name: row[1],
      short_name: row[2],
      tax_code: row[3],
      address: row[4],
      phone: row[5],
      email: row[6],
      contact_person: row[7] || '',
      contact_phone: row[8] || '',
      payment_terms: row[9] || 30,
      credit_limit: parseFloat(row[10]) || 0,
      customer_type: 'business',
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  return { success: true, count: customers.length, data: customers };
}

/**
 * Fetch Vehicles from Sheet
 * Sheet columns: [vehicle_code, license_plate, vehicle_type, brand, model, year_manufactured, capacity_tons, fuel_type]
 */
function getVehicles() {
  const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID).getSheetByName('Vehicles');
  if (!sheet) return { success: false, error: 'Vehicles sheet not found' };

  const data = sheet.getDataRange().getValues();
  const vehicles = [];

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === '') continue;

    const row = data[i];
    vehicles.push({
      id: generateId('veh'),
      vehicle_code: row[0],
      license_plate: row[1],
      vehicle_type: row[2],
      brand: row[3],
      model: row[4],
      year_manufactured: parseInt(row[5]) || new Date().getFullYear(),
      capacity_tons: parseFloat(row[6]) || 0,
      capacity_cbm: parseFloat(row[7]) || 0,
      fuel_type: row[8] || 'Diesel',
      fuel_consumption_per_100km: parseFloat(row[9]) || 25,
      status: 'active',
      status_label: 'Hoạt động',
      current_odometer: parseFloat(row[10]) || 0,
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  return { success: true, count: vehicles.length, data: vehicles };
}

/**
 * Fetch Drivers from Sheet
 * Sheet columns: [driver_code, full_name, phone, id_card, license_number, license_class, address, date_of_birth]
 */
function getDrivers() {
  const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID).getSheetByName('Drivers');
  if (!sheet) return { success: false, error: 'Drivers sheet not found' };

  const data = sheet.getDataRange().getValues();
  const drivers = [];

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === '') continue;

    const row = data[i];
    drivers.push({
      id: generateId('drv'),
      driver_code: row[0],
      full_name: row[1],
      email: row[2] || '',
      phone: row[3],
      id_card: row[4],
      license_number: row[5],
      license_class: row[6] || 'C',
      license_expiry: row[7] || addYears(new Date(), 3).toISOString().split('T')[0],
      address: row[8],
      date_of_birth: row[9] || '1990-01-01',
      hire_date: row[10] || new Date().toISOString().split('T')[0],
      base_salary: parseFloat(row[11]) || 10000000,
      status: 'active',
      status_label: 'Đang làm việc',
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  return { success: true, count: drivers.length, data: drivers };
}

/**
 * Web App entry point - handle GET requests
 */
function doGet(e) {
  const action = e.parameter.action || 'health';

  const handlers = {
    health: () => ({ status: 'online', version: '1.0.0', timestamp: new Date().toISOString() }),
    routes: () => getRoutes(),
    customers: () => getCustomers(),
    vehicles: () => getVehicles(),
    drivers: () => getDrivers(),
    all: () => ({
      routes: getRoutes().data,
      customers: getCustomers().data,
      vehicles: getVehicles().data,
      drivers: getDrivers().data,
    }),
  };

  const response = handlers[action] ? handlers[action]() : { error: `Unknown action: ${action}` };

  return ContentService.createTextOutput(JSON.stringify(response)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * Utility: Generate unique ID
 */
function generateId(prefix) {
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase();
  return `${prefix}_${timestamp}${rand}`;
}

/**
 * Utility: Add years to date
 */
function addYears(date, years) {
  date.setFullYear(date.getFullYear() + years);
  return date;
}

/**
 * Test function - run in Script Editor to debug sheet connections
 */
function testDataLoader() {
  Logger.log('=== ROUTES ===');
  Logger.log(getRoutes());

  Logger.log('=== CUSTOMERS ===');
  Logger.log(getCustomers());

  Logger.log('=== VEHICLES ===');
  Logger.log(getVehicles());

  Logger.log('=== DRIVERS ===');
  Logger.log(getDrivers());
}
