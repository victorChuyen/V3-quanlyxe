function onOpen(e) {
	buildFleetProV3SetupMenu_();
}

function buildFleetProV3SetupMenu_() {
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
	} catch (_err) {
	}
}

function openFleetProV3SetupPanel() {
	var html = HtmlService.createHtmlOutputFromFile('FleetProV3SetupUI')
		.setTitle('FleetPro Setup Pro')
		.setWidth(380);
	SpreadsheetApp.getUi().showSidebar(html);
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
			'3) ALL IN ONE (hoặc Xóa data mẫu nếu reset)'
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
