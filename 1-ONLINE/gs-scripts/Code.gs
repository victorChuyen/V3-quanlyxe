/**
 * FleetPro V3 Online Backend (Google Apps Script)
 * Pattern tham chiếu từ Coach.io.vn nhưng đã tối ưu cho nghiệp vụ vận tải.
 *
 * Deploy Web App:
 * - Execute as: Me
 * - Access: Anyone (hoặc theo policy nội bộ)
 */

var TRANSPORT_APP_NAME = 'FleetPro V3 Online';

// MVP_MAP: xác định mục tiêu web app và đối tượng phục vụ (để tránh lệch scope)
var MVP_MAP = {
	goal: 'Số hoá vận tải cho doanh nghiệp nhỏ-vừa bằng Google Sheets + Web App, thao tác đơn giản cho người không rành công nghệ',
	target_users: [
		'Chủ doanh nghiệp vận tải',
		'Điều phối/dispatch',
		'Kế toán vận tải',
		'Quản lý đội xe'
	],
	mvp_modules: ['tenants', 'vehicles', 'drivers', 'customers', 'routes', 'trips', 'expenses', 'maintenance', 'auditlog'],
	non_goal: ['Không làm CRM/marketing automation phức tạp', 'Không làm tính năng SaaS giáo dục của Coach']
};

var RESOURCE_MAP = {
	tenants: { sheet: 'Tenants', keyColumn: 'tenant_id', tier: 'bridge', requiresTenant: false },
	featureflags: { sheet: 'FeatureFlags', keyColumn: 'flag_key', tier: 'bridge', requiresTenant: false },
	planlimits: { sheet: 'PlanLimits', keyColumn: 'plan_code', tier: 'bridge', requiresTenant: false },
	auditlog: { sheet: 'AuditLog', keyColumn: 'record_id', tier: 'bridge', requiresTenant: false },
	vehicles: { sheet: 'vehicles', keyColumn: 'Mã xe', tier: 'row', requiresTenant: true },
	drivers: { sheet: 'drivers', keyColumn: 'Mã tài xế', tier: 'row', requiresTenant: true },
	customers: { sheet: 'customers', keyColumn: 'Mã KH', tier: 'row', requiresTenant: true },
	routes: { sheet: 'routes', keyColumn: 'Mã tuyến', tier: 'row', requiresTenant: true },
	trips: { sheet: 'trips', keyColumn: 'Mã chuyến', tier: 'silo', requiresTenant: true },
	expenses: { sheet: 'expenses', keyColumn: 'Mã chi phí', tier: 'silo', requiresTenant: true },
	maintenance: { sheet: 'maintenance', keyColumn: 'Mã lệnh', tier: 'silo', requiresTenant: true }
};

var LEGACY_LIST_ALIASES = {
	getTrips: 'trips',
	getVehicles: 'vehicles',
	getDrivers: 'drivers',
	getCustomers: 'customers',
	getRoutes: 'routes',
	getExpenses: 'expenses'
};

// Aliases kiểu Coach để frontend cũ/mới có thể dùng chung.
var GET_ACTION_ALIASES = {
	config: 'config',
	getConfig: 'config',
	getTrip: 'get',
	getVehicle: 'get',
	getDriver: 'get',
	getCustomer: 'get',
	getRoute: 'get',
	getExpense: 'get'
};

var MUTATION_ROLES = {
	upsert: ['admin_global', 'admin_tenant', 'editor_tenant'],
	del: ['admin_global', 'admin_tenant', 'editor_tenant'],
	importCsv: ['admin_global', 'admin_tenant', 'editor_tenant'],
	createTrip: ['admin_global', 'admin_tenant', 'editor_tenant'],
	updateTrip: ['admin_global', 'admin_tenant', 'editor_tenant'],
	confirmTrip: ['admin_global', 'admin_tenant', 'editor_tenant'],
	closeTrip: ['admin_global', 'admin_tenant', 'editor_tenant']
};

var REQUIRED_META_COLUMNS = ['tenant_id', 'record_id', 'created_at', 'updated_at', 'updated_by'];

/**
 * One-click setup config (sửa theo tenant thực tế trước khi chạy setupTransportCustom)
 */
var SETUP_CONFIG = {
	SPREADSHEET_ID: '1SFXH7xwlMAGxjh-Y5PCglkadgxVVe5xRaEZZeewJv_o',
	TENANT_ID: 'internal-tenant-1',
	TENANT_DOMAIN: 'internal.fleetpro.vn',
	APP_NAME: 'FleetPro V3',
	PRIMARY_COLOR: '#2563eb',
	TENANT_STATUS: 'active',
	ADMIN_TOKEN: 'change_me_admin_token'
};

function onOpen() {
	try {
		var ui = SpreadsheetApp.getUi();
		ui.createAddonMenu()
			.addItem('Mở bảng điều khiển Setup', 'openFleetProV3SetupPanel')
			.addSeparator()
			.addItem('Bước 1 - Nhập ID Sheet', 'STEP_1_Nhap_ID_SHEET')
			.addItem('Bước 2 - Seed Data mẫu', 'STEP_2_Seed_Data_Mau')
			.addItem('Bước 3 - Xóa all data mẫu', 'STEP_3_Xoa_All_Data_Mau')
			.addSeparator()
			.addItem('Chạy ALL IN ONE', 'STEP_4_ALL_IN_ONE')
			.addToUi();
		// Mở sidebar tự động
		openFleetProV3SetupPanel();
	} catch (_err) {
	}
}

function openFleetProV3SetupPanel() {
	var html = HtmlService.createHtmlOutputFromFile('FleetProV3SetupUI')
		.setTitle('FleetPro Setup Pro')
		.setWidth(380);
	SpreadsheetApp.getUi().showSidebar(html);
}

function STEP_1_Nhap_ID_SHEET() {
	var ui = SpreadsheetApp.getUi();
	var response = ui.prompt(
		'FleetPro Setup - Bước 1',
		'Dán Spreadsheet ID hoặc full URL Google Sheet',
		ui.ButtonSet.OK_CANCEL
	);

	if (response.getSelectedButton() !== ui.Button.OK) {
		return errorResult('Đã huỷ nhập SPREADSHEET_ID');
	}

	var raw = asString(response.getResponseText());
	if (!raw) {
		ui.alert('Bạn chưa nhập ID/URL.');
		return errorResult('Thiếu Spreadsheet ID/URL');
	}

	var result = setSetupSpreadsheetId(raw);
	ui.alert('Đã lưu SPREADSHEET_ID: ' + result.spreadsheetId);
	return result;
}

function STEP_2_Seed_Data_Mau() {
	return setupTransportCustom();
}

function STEP_3_Xoa_All_Data_Mau() {
	return clearTransportSampleData_();
}

function STEP_4_ALL_IN_ONE() {
	return setupTransportCustom();
}

function explainMvpMap() {
	var out = {
		status: 'ok',
		app_name: TRANSPORT_APP_NAME,
		mvp_map: MVP_MAP,
		run_button: 'setupTransportCustom'
	};
	return out;
}

function uiGetSetupSnapshot() {
	var props = PropertiesService.getScriptProperties();
	return okResult({
		spreadsheetId: String(props.getProperty('SPREADSHEET_ID') || SETUP_CONFIG.SPREADSHEET_ID || ''),
		tenantId: String(props.getProperty('DEFAULT_TENANT_ID') || SETUP_CONFIG.TENANT_ID || ''),
		domain: String(SETUP_CONFIG.TENANT_DOMAIN || ''),
		appName: String(SETUP_CONFIG.APP_NAME || TRANSPORT_APP_NAME || 'FleetPro'),
		menuFlow: [
			'1) Nhập ID Sheet',
			'2) Seed data mẫu',
			'3) Xóa data mẫu (reset)'
		]
	});
}

function uiSetSpreadsheetId(inputValue) {
	return setSetupSpreadsheetId(inputValue);
}

function uiSeedSampleData() {
	return STEP_2_Seed_Data_Mau();
}

function uiClearSampleData() {
	return STEP_3_Xoa_All_Data_Mau();
}

function uiRunAllInOne() {
	return STEP_4_ALL_IN_ONE();
}

function uiExplainMvpMap() {
	return explainMvpMap();
}

function setSetupSpreadsheetId(spreadsheetIdOrUrl) {
	var raw = asString(spreadsheetIdOrUrl);
	if (!raw) {
		throw new Error('Thiếu tham số spreadsheetIdOrUrl');
	}
	var spreadsheetId = raw;
	if (raw.indexOf('http') === 0) {
		spreadsheetId = extractSpreadsheetId(raw);
	}
	if (!spreadsheetId) {
		throw new Error('Không parse được Spreadsheet ID từ giá trị truyền vào');
	}
	PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', spreadsheetId);
	return okResult({ message: 'Đã lưu SPREADSHEET_ID', spreadsheetId: spreadsheetId });
}

function setupTransportCustom() {
	var props = PropertiesService.getScriptProperties();
	var spreadsheetId = asString(SETUP_CONFIG.SPREADSHEET_ID) || asString(props.getProperty('SPREADSHEET_ID'));
	if (!spreadsheetId) {
		throw new Error('Thiếu SPREADSHEET_ID. Hãy điền SETUP_CONFIG.SPREADSHEET_ID hoặc chạy setSetupSpreadsheetId("SPREADSHEET_ID_OR_URL") trước.');
	}

	props.setProperty('SPREADSHEET_ID', spreadsheetId);
	props.setProperty('DEFAULT_TENANT_ID', SETUP_CONFIG.TENANT_ID);

	var ss = SpreadsheetApp.openById(spreadsheetId);
	var tenantId = SETUP_CONFIG.TENANT_ID;

	ensureSheetWithHeaders_(ss, 'Tenants', [
		'tenant_id', 'domain', 'app_name', 'primary_color', 'support_email', 'status', 'spreadsheet_id', 'feature_flags_json', 'plan_code'
	]);
	ensureSheetWithSeed_(ss, 'FeatureFlags', ['flag_key', 'flag_value', 'description'], [
		['trip_close_guard_ratio', '1.2', 'Khoá đóng chuyến nếu chi phí > 120% doanh thu'],
		['enable_maintenance_alert', 'true', 'Bật cảnh báo bảo trì']
	]);
	ensureSheetWithSeed_(ss, 'PlanLimits', ['plan_code', 'metric_key', 'metric_value'], [
		['default', 'max_vehicles', '500'],
		['default', 'max_drivers', '1000']
	]);
	ensureSheetWithHeaders_(ss, 'AuditLog', ['timestamp', 'tenant_id', 'actor', 'action', 'resource', 'key_value', 'before_json', 'after_json', 'result']);

	ensureSheetWithSeed_(ss, 'vehicles', ['tenant_id', 'Mã xe', 'Biển số', 'Loại xe', 'Trạng thái'], [
		[tenantId, 'XE001', '79C-123.45', 'Tải 8 tấn', 'active'],
		[tenantId, 'XE002', '79H-456.78', 'Container', 'active'],
		[tenantId, 'XE003', '79C-888.99', 'Tải 5 tấn', 'inactive']
	]);
	ensureSheetWithSeed_(ss, 'drivers', ['tenant_id', 'Mã tài xế', 'Họ tên', 'Điện thoại', 'Trạng thái'], [
		[tenantId, 'TX001', 'Nguyễn Văn A', '0909000001', 'active'],
		[tenantId, 'TX002', 'Trần Văn B', '0909000002', 'active'],
		[tenantId, 'TX003', 'Lê Văn C', '0909000003', 'inactive']
	]);
	ensureSheetWithSeed_(ss, 'customers', ['tenant_id', 'Mã KH', 'Tên khách hàng', 'Điện thoại', 'Trạng thái'], [
		[tenantId, 'KH001', 'Công ty Xây Dựng Bình Minh', '02583888888', 'active'],
		[tenantId, 'KH002', 'CTY TM An Phát', '02583777777', 'active'],
		[tenantId, 'KH003', 'Nhà máy Gạch ABC', '02583666666', 'active']
	]);
	ensureSheetWithSeed_(ss, 'routes', ['tenant_id', 'Mã tuyến', 'Tên tuyến', 'Điểm đi', 'Điểm đến'], [
		[tenantId, 'TD001', 'Nha Trang - TP.HCM', 'Nha Trang', 'TP.HCM'],
		[tenantId, 'TD002', 'Nha Trang - Đà Nẵng', 'Nha Trang', 'Đà Nẵng'],
		[tenantId, 'TD003', 'Nha Trang - Buôn Ma Thuột', 'Nha Trang', 'Buôn Ma Thuột']
	]);
	ensureSheetWithSeed_(ss, 'trips', ['tenant_id', 'Mã chuyến', 'Xe', 'Tài xế', 'Tuyến', 'Khách hàng', 'Ngày đi', 'Cước vận chuyển', 'Trạng thái'], [
		[tenantId, 'CD26030001', 'XE001', 'TX001', 'TD001', 'KH001', '2026-03-20', 18000000, 'Đã xác nhận'],
		[tenantId, 'CD26030002', 'XE002', 'TX002', 'TD002', 'KH002', '2026-03-21', 26000000, 'Mới'],
		[tenantId, 'CD26030003', 'XE001', 'TX001', 'TD003', 'KH003', '2026-03-22', 12000000, 'Đã đóng']
	]);
	ensureSheetWithSeed_(ss, 'expenses', ['tenant_id', 'Mã chi phí', 'Ngày chi', 'Loại chi phí', 'Chuyến', 'Số tiền', 'Trạng thái'], [
		[tenantId, 'CP26030001', '2026-03-20', 'FUEL', 'CD26030001', 3500000, 'confirmed'],
		[tenantId, 'CP26030002', '2026-03-20', 'TOLL', 'CD26030001', 1200000, 'confirmed'],
		[tenantId, 'CP26030003', '2026-03-22', 'LOADING', 'CD26030003', 900000, 'confirmed']
	]);
	ensureSheetWithSeed_(ss, 'maintenance', ['tenant_id', 'Mã lệnh', 'Xe', 'Loại bảo trì', 'Ngày dự kiến', 'Trạng thái'], [
		[tenantId, 'BT26030001', 'XE001', 'Bảo dưỡng định kỳ', '2026-03-28', 'planned'],
		[tenantId, 'BT26030002', 'XE002', 'Thay lốp', '2026-03-30', 'planned']
	]);

	ensureSheetWithHeaders_(ss, 'Danh Muc Xe', ['tenant_id', 'Mã xe', 'Biển số', 'Loại xe', 'Trạng thái']);
	ensureSheetWithHeaders_(ss, 'Tai Xe', ['tenant_id', 'Mã tài xế', 'Họ tên', 'Điện thoại', 'Trạng thái']);
	ensureSheetWithHeaders_(ss, 'Tuyen Duong', ['tenant_id', 'Mã tuyến', 'Tên tuyến', 'Điểm đi', 'Điểm đến']);
	ensureSheetWithHeaders_(ss, 'Khach Hang', ['tenant_id', 'Mã KH', 'Tên khách hàng', 'Điện thoại', 'Trạng thái']);

	upsertTenantRow_(ss, {
		tenant_id: SETUP_CONFIG.TENANT_ID,
		domain: SETUP_CONFIG.TENANT_DOMAIN,
		app_name: SETUP_CONFIG.APP_NAME,
		primary_color: SETUP_CONFIG.PRIMARY_COLOR,
		support_email: '',
		status: SETUP_CONFIG.TENANT_STATUS,
		spreadsheet_id: spreadsheetId,
		feature_flags_json: '{}',
		plan_code: 'default'
	});

	return okResult({
		message: 'Setup hoàn tất',
		spreadsheetId: spreadsheetId,
		tenantId: SETUP_CONFIG.TENANT_ID,
		createdSheets: ['Tenants', 'FeatureFlags', 'PlanLimits', 'AuditLog', 'vehicles', 'drivers', 'customers', 'routes', 'trips', 'expenses', 'maintenance']
	});
}

function clearTransportSampleData_() {
	var props = PropertiesService.getScriptProperties();
	var spreadsheetId = asString(props.getProperty('SPREADSHEET_ID')) || asString(SETUP_CONFIG.SPREADSHEET_ID);
	if (!spreadsheetId) {
		throw new Error('Thiếu SPREADSHEET_ID. Chạy STEP_1_Nhap_ID_SHEET trước.');
	}

	var ss = SpreadsheetApp.openById(spreadsheetId);
	var targetSheets = [
		'vehicles',
		'drivers',
		'customers',
		'routes',
		'trips',
		'expenses',
		'maintenance',
		'Danh Muc Xe',
		'Tai Xe',
		'Tuyen Duong',
		'Khach Hang'
	];

	var cleared = [];
	for (var i = 0; i < targetSheets.length; i++) {
		var sheetName = targetSheets[i];
		var sheet = ss.getSheetByName(sheetName);
		if (!sheet) {
			continue;
		}

		var lastRow = sheet.getLastRow();
		var lastCol = sheet.getLastColumn();
		if (lastRow > 1 && lastCol > 0) {
			sheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
			cleared.push(sheetName);
		}
	}

	return okResult({
		message: 'Đã xóa dữ liệu mẫu (giữ header)',
		spreadsheetId: spreadsheetId,
		clearedSheets: cleared
	});
}

function ensureSheetWithHeaders_(ss, sheetName, headers) {
	var sheet = ss.getSheetByName(sheetName);
	if (!sheet) {
		sheet = ss.insertSheet(sheetName);
	}

	var values = sheet.getDataRange().getValues();
	if (!values || values.length === 0 || values[0].length === 0 || !values[0][0]) {
		sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
		sheet.setFrozenRows(1);
		sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
	}
}

function ensureSheetWithSeed_(ss, sheetName, headers, sampleRows) {
	ensureSheetWithHeaders_(ss, sheetName, headers);
	var sheet = ss.getSheetByName(sheetName);
	var values = sheet.getDataRange().getValues();

	if (!values || values.length <= 1) {
		if (sampleRows && sampleRows.length > 0) {
			sheet.getRange(2, 1, sampleRows.length, headers.length).setValues(sampleRows);
		}
	}
}

function upsertTenantRow_(ss, tenantObj) {
	var sheet = ss.getSheetByName('Tenants');
	if (!sheet) return;

	var data = sheet.getDataRange().getValues();
	if (!data || data.length < 1) return;

	var headers = data[0].map(asString);
	var tenantCol = headers.indexOf('tenant_id');
	if (tenantCol < 0) return;

	var rowArray = objectToRow(headers, tenantObj);
	for (var i = 1; i < data.length; i++) {
		if (asString(data[i][tenantCol]) === asString(tenantObj.tenant_id)) {
			sheet.getRange(i + 1, 1, 1, headers.length).setValues([rowArray]);
			return;
		}
	}

	sheet.appendRow(rowArray);
}

function objectToRow(headers, obj) {
	return headers.map(function (header) {
		var value = obj[header];
		return value === undefined || value === null ? '' : value;
	});
}

function asString(value) {
	return value === null || value === undefined ? '' : String(value).trim();
}

function extractSpreadsheetId(url) {
	var match = String(url || '').match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
	return match ? match[1] : '';
}

function okResult(data) {
	var out = { status: 'ok' };
	if (data) {
		for (var key in data) {
			if (data.hasOwnProperty(key)) {
				out[key] = data[key];
			}
		}
	}
	return out;
}

function errorResult(message, extra) {
	var out = { status: 'error', message: message || 'Unknown error' };
	if (extra) {
		for (var key in extra) {
			if (extra.hasOwnProperty(key)) {
				out[key] = extra[key];
			}
		}
	}
	return out;
}
