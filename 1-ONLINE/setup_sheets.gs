/**
 * FleetPro V3 — Sheets Setup Script
 * Creates required worksheets and writes header rows based on the
 * import-templates CSV headers. Run once after creating a new
 * spreadsheet or when resetting sheet structure.
 */

// Script property key for stored Spreadsheet ID
const SPREADSHEET_ID_PROP = 'SPREADSHEET_ID';

/**
 * Get the configured Spreadsheet ID.
 * Falls back to the placeholder if not set.
 */
function getSpreadsheetId() {
  const id = PropertiesService.getScriptProperties().getProperty(SPREADSHEET_ID_PROP);
  // Fallback to embedded spreadsheet ID if script property not set
  return id || '1SFXH7xwlMAGxjh-Y5PCglkadgxVVe5xRaEZZeewJv_o';
}

// Mapping of sheet (tab) name -> headers (order matters)
const SHEET_CONFIG = {
  'vehicles': ['Mã xe','Biển số','Loại xe','Hãng xe','Model','Năm SX','Tải trọng (tấn)','Dung tích (m³)','Loại nhiên liệu','Trạng thái','Ghi chú'],
  'drivers': ['Mã tài xế','Họ tên','Email','Điện thoại','CMND/CCCD','Số GPLX','Hạng GPLX','Ngày hết hạn GPLX','Địa chỉ','Trạng thái','Ghi chú'],
  'trips': ['Mã chuyến','Xe','Tài xế','Tuyến','Khách hàng','Ngày đi','Cước vận chuyển','Trạng thái','Ghi chú'],
  'routes': ['Mã tuyến','Tên tuyến','Điểm đi','Điểm đến','Khoảng cách (km)','Thời gian (giờ)','Phí cầu đường','Cước chuẩn','Ghi chú'],
  'maintenance': ['Mã lệnh','Xe','Loại bảo trì','Ngày dự kiến','Chi phí công','Chi phí phụ tùng','Trạng thái','Ghi chú'],
  'expenses': ['Mã chi phí','Ngày chi','Loại chi phí','Chuyến','Xe','Mô tả','Số tiền','Trạng thái','Ghi chú'],
  'customers': ['Mã KH','Tên khách hàng','Mã số thuế','Địa chỉ','Điện thoại','Email','Người liên hệ','Hạn thanh toán','Hạn mức tín dụng','Ghi chú']
};

/**
 * Create or reset all sheets defined in SHEET_CONFIG.
 * If a sheet exists it will be cleared before headers are written.
 */
function setupSheets() {
  const ssId = getSpreadsheetId();
  if (!ssId || ssId === 'YOUR_SPREADSHEET_ID_HERE') {
    throw new Error('Please set the Spreadsheet ID first. Use setSpreadsheetId(id) or setSpreadsheetIdFromUrl(url)');
  }

  const ss = SpreadsheetApp.openById(ssId);

  for (const key in SHEET_CONFIG) {
    const sheetName = key; // use key as tab name
    let sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      // If spreadsheet had only the default sheet and it was blank, remove it
      removeDefaultBlankSheetIfNeeded_(ss);
    } else {
      // Clear contents but keep formatting; remove all rows beyond header
      sheet.clearContents();
    }

    const headers = SHEET_CONFIG[key];
    if (headers && headers.length) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      // Auto-resize columns to fit header text
      for (let c = 1; c <= headers.length; c++) {
        sheet.autoResizeColumn(c);
      }
    }
  }

  Logger.log('setupSheets: Completed creating/updating %s sheets', Object.keys(SHEET_CONFIG).length);
}

/**
 * Set the Spreadsheet ID into Script Properties.
 */
function setSpreadsheetId(id) {
  if (!id) throw new Error('setSpreadsheetId: invalid id');
  PropertiesService.getScriptProperties().setProperty(SPREADSHEET_ID_PROP, id);
  return { status: 'ok', spreadsheetId: id };
}

/**
 * Parse a Google Sheets edit URL and store the Spreadsheet ID.
 * Example URL: https://docs.google.com/spreadsheets/d/1SFXH7xwlMAGxjh-Y5PCglkadgxVVe5xRaEZZeewJv_o/edit?usp=sharing
 */
function setSpreadsheetIdFromUrl(url) {
  const id = parseSpreadsheetIdFromUrl(url);
  if (!id) throw new Error('Could not parse Spreadsheet ID from URL');
  return setSpreadsheetId(id);
}

function parseSpreadsheetIdFromUrl(url) {
  if (!url) return null;
  const m = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return m ? m[1] : null;
}

/**
 * Remove default blank sheet (usually 'Sheet1') if it is empty and there
 * are other sheets present. This keeps the spreadsheet tidy after inserts.
 */
function removeDefaultBlankSheetIfNeeded_(ss) {
  const sheets = ss.getSheets();
  if (sheets.length <= 1) return;

  for (let i = 0; i < sheets.length; i++) {
    const sh = sheets[i];
    const name = sh.getName();
    if ((name === 'Sheet1' || name === 'Sheet') && sh.getDataRange().getValues().flat().every(v => v === '' || v === null)) {
      ss.deleteSheet(sh);
      return;
    }
  }
}

// ------------------ Sample Data (seed) ------------------
// Sample rows drawn from import-templates CSVs. Adjust or extend as needed.
const SAMPLE_DATA = {
  'vehicles': [
    ['XE00001','51C-123.45','Xe tải thùng','Hino','FC9J','2022','8','45','Diesel','active','Xe mới'],
    ['XE00002','51C-234.56','Xe container','Isuzu','FVR','2021','15','60','Diesel','active','']
  ],
  'drivers': [
    ['TX00001','Nguyễn Văn An','an.nguyen@email.com','0909123456','079090012345','B2-123456','C','2028-12-31','123 Nguyễn Huệ Q1 HCM','active','Tài xế chính'],
    ['TX00002','Trần Văn Bình','binh.tran@email.com','0909234567','079090023456','FC-234567','FC','2029-06-30','456 Lê Lợi Q3 HCM','active','Chạy container']
  ],
  'trips': [
    ['CD26010001','51C-123.45','TX00001','TD00001','KH00001','2026-01-05','25000000','completed','Chuyến TP.HCM - Hà Nội'],
    ['CD26010002','51C-234.56','TX00002','TD00002','KH00002','2026-01-10','12000000','completed','Chuyến đi Đà Nẵng']
  ],
  'routes': [
    ['TD00001','HCM - Hà Nội','TP.HCM','Hà Nội','1730','36','800000','25000000','Tuyến Bắc Nam'],
    ['TD00002','HCM - Đà Nẵng','TP.HCM','Đà Nẵng','850','18','400000','12000000','Tuyến miền Trung']
  ],
  'maintenance': [
    ['BT26010001','51C-123.45','Bảo dưỡng định kỳ','2026-01-20','500000','1500000','completed','Thay nhớt định kỳ']
  ],
  'expenses': [
    ['CP26010001','2026-01-05','FUEL','CD26010001','','Đổ dầu chuyến HN','2500000','confirmed','Xăng dầu']
  ],
  'customers': [
    ['KH00001','Công ty TNHH ABC Trading','0312345678','123 Nguyễn Văn Linh Q7 HCM','02839001234','sales@abctrading.vn','Nguyễn Văn Minh','30','100000000','Khách hàng VIP']
  ]
};

/**
 * Seed sample rows into each sheet. By default it appends the sample rows
 * after the header. If `overwrite` is true, existing data rows (below header)
 * will be cleared before seeding.
 */
function seedSampleData(limitPerSheet = 5, overwrite = false) {
  const ssId = getSpreadsheetId();
  if (!ssId || ssId === 'YOUR_SPREADSHEET_ID_HERE') {
    throw new Error('Please set Spreadsheet ID first. Use setSpreadsheetId(id) or setSpreadsheetIdFromUrl(url)');
  }

  const ss = SpreadsheetApp.openById(ssId);

  for (const sheetName in SHEET_CONFIG) {
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      Logger.log('seedSampleData: sheet %s not found, skipping', sheetName);
      continue;
    }

    if (overwrite) {
      // Clear all rows except header
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) sheet.deleteRows(2, lastRow - 1);
    }

    const rows = SAMPLE_DATA[sheetName] || [];
    const toInsert = rows.slice(0, limitPerSheet);
    if (toInsert.length === 0) continue;

    // Find first empty row after header
    const startRow = Math.max(2, sheet.getLastRow() + 1);
    sheet.getRange(startRow, 1, toInsert.length, toInsert[0].length).setValues(toInsert);
  }

  Logger.log('seedSampleData: Completed seeding sample data');
}

// ------------------ One-click setup for non-technical users ------------------
// Chỉ cần sửa 2 dòng bên dưới rồi chạy quickSetupOnline()
const APP_SCRIPT_CONFIG = {
  WEBAPP_URL: 'https://script.google.com/macros/s/AKfycbzxU8JI_q47JuZxjXoDPuZubYKIY3VJlso6ivcDgcaytIJy9a9H6mZKR0yU_93DsAv2/exec',
  SPREADSHEET_ID: '1SFXH7xwlMAGxjh-Y5PCglkadgxVVe5xRaEZZeewJv_o',
  TENANT_A: 'internal-tenant-1',
  TENANT_B: 'internal-tenant-2'
};

/**
 * Chạy 1 lần để cấu hình toàn bộ:
 * 1) Lưu Spreadsheet ID vào Script Properties
 * 2) Tạo toàn bộ sheet + header
 * 3) Seed dữ liệu mẫu
 * 4) In block .env để copy về local
 */
function quickSetupOnline() {
  if (!APP_SCRIPT_CONFIG.SPREADSHEET_ID) {
    throw new Error('Thiếu APP_SCRIPT_CONFIG.SPREADSHEET_ID');
  }

  setSpreadsheetId(APP_SCRIPT_CONFIG.SPREADSHEET_ID);
  setupSheets();
  seedSampleData(5, false);

  var props = PropertiesService.getScriptProperties();
  props.setProperty('DEFAULT_TENANT_ID', APP_SCRIPT_CONFIG.TENANT_A || 'internal-tenant-1');

  var envText = buildEnvTemplate();
  Logger.log('=== COPY VAO FILE 1-ONLINE/.env ===\n' + envText);

  return {
    status: 'ok',
    message: 'Quick setup hoàn tất. Xem Execution Log để copy .env',
    spreadsheetId: APP_SCRIPT_CONFIG.SPREADSHEET_ID,
    webappUrl: APP_SCRIPT_CONFIG.WEBAPP_URL,
    env: envText
  };
}

/**
 * Trả về nội dung .env chuẩn dựa trên cấu hình ở trên.
 */
function buildEnvTemplate() {
  return [
    'VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL=' + (APP_SCRIPT_CONFIG.WEBAPP_URL || ''),
    'TENANT_A=' + (APP_SCRIPT_CONFIG.TENANT_A || 'internal-tenant-1'),
    'TENANT_B=' + (APP_SCRIPT_CONFIG.TENANT_B || 'internal-tenant-2'),
    'TENANT_USER_TOKEN=',
    'TENANT_EDITOR_TOKEN='
  ].join('\n');
}

/**
 * Hàm hỗ trợ: chỉ in .env ra log để copy.
 */
function printEnvTemplate() {
  var envText = buildEnvTemplate();
  Logger.log('=== FILE 1-ONLINE/.env ===\n' + envText);
  return envText;
}

