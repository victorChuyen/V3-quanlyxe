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

function doGet(e) {
	try {
		var params = (e && e.parameter) || {};
		var action = String(params.action || '').trim();

		if (action === 'tenant-config') {
			return jsonOutput(handleTenantConfig(params));
		}

		if (LEGACY_LIST_ALIASES[action]) {
			params.action = 'list';
			params.resource = LEGACY_LIST_ALIASES[action];
			if (action === 'getExpenses' && params.tripId && !params['Chuyến']) {
				params['Chuyến'] = params.tripId;
			}
			action = 'list';
		}

		if (action !== 'list' && action !== 'get') {
			return jsonOutput(errorResult('Unknown action', { action: action || '(empty)' }));
		}

		var context = resolveTenantContext(params);
		if (!context.ok) {
			return jsonOutput(errorResult(context.error || 'Tenant resolution failed', {
				code: context.code || 'tenant_error',
				fallback: context.code === 'tenant_not_found' ? 'not-found' : 'error'
			}));
		}

		var auth = resolveRoleContext(params.token || '', context);
		if (!auth.ok) {
			return jsonOutput(errorResult(auth.error, { code: auth.code }));
		}

		if (action === 'list') {
			return jsonOutput(handleList(params, context));
		}
		return jsonOutput(handleGet(params, context));
	} catch (error) {
		return jsonOutput(errorResult(error.message || 'Unexpected error in doGet'));
	}
}

function doPost(e) {
	try {
		var payload = parsePostPayload(e);
		var type = String(payload.type || payload.action || '').trim();

		if (!type) {
			return jsonOutput(errorResult('Missing POST type/action'));
		}

		if (type === 'setSpreadsheetId') {
			return jsonOutput(handleSetSpreadsheetId(payload));
		}

		var context = resolveTenantContext(payload);
		if (!context.ok) {
			return jsonOutput(errorResult(context.error || 'Tenant resolution failed', {
				code: context.code || 'tenant_error',
				fallback: context.code === 'tenant_not_found' ? 'not-found' : 'error'
			}));
		}

		var auth = resolveRoleContext(payload.token || '', context);
		if (!auth.ok) {
			return jsonOutput(errorResult(auth.error, { code: auth.code }));
		}

		if (type === 'delete') {
			assertWriteRole(type, auth);
			return jsonOutput(handleDelete(payload, context, auth));
		}

		if (type === 'upsert') {
			assertWriteRole(type, auth);
			return jsonOutput(handleUpsert(payload, context, auth));
		}

		if (type === 'importCsv') {
			assertWriteRole(type, auth);
			return jsonOutput(handleImportCsv(payload, context, auth));
		}

		if (type === 'createTrip' || type === 'updateTrip' || type === 'confirmTrip' || type === 'closeTrip') {
			assertWriteRole(type, auth);
			return jsonOutput(handleTripMutation(type, payload, context, auth));
		}

		return jsonOutput(errorResult('Unknown POST type', { type: type }));
	} catch (error) {
		return jsonOutput(errorResult(error.message || 'Unexpected error in doPost'));
	}
}

function handleTenantConfig(params) {
	var context = resolveTenantContext(params, true);
	if (!context.ok) {
		return {
			status: 'error',
			fallback: context.code === 'tenant_not_found' ? 'not-found' : 'error',
			message: context.error
		};
	}
	return {
		status: 'ok',
		tenant_id: context.tenant.tenant_id,
		domain: context.tenant.domain,
		app_name: context.tenant.app_name || 'FleetPro',
		support_email: context.tenant.support_email || '',
		primary_color: context.tenant.primary_color || '#2563eb',
		spreadsheet_id: context.tenant.spreadsheet_id || context.bridgeSpreadsheetId,
		feature_flags: parseJsonSafe(context.tenant.feature_flags_json || '{}', {}),
		plan_code: context.tenant.plan_code || 'default'
	};
}

function handleSetSpreadsheetId(payload) {
	var props = PropertiesService.getScriptProperties();
	var adminToken = String(payload.adminToken || payload.token || '').trim();
	var expected = String(props.getProperty('ADMIN_TOKEN') || '').trim();
	if (!expected || adminToken !== expected) {
		return errorResult('Unauthorized admin action', { code: 'unauthorized' });
	}

	var spreadsheetId = String(payload.spreadsheetId || '').trim();
	if (!spreadsheetId && payload.spreadsheetUrl) {
		spreadsheetId = extractSpreadsheetId(String(payload.spreadsheetUrl));
	}
	if (!spreadsheetId) {
		return errorResult('Missing spreadsheetId/spreadsheetUrl');
	}

	props.setProperty('SPREADSHEET_ID', spreadsheetId);
	return okResult({ message: 'SPREADSHEET_ID updated', spreadsheetId: spreadsheetId });
}

function handleList(params, context) {
	var resource = normalizeResource(params.resource);
	var cfg = getResourceConfig(resource);
	requireTenantIfNeeded(cfg, context);

	var sheet = getSheetForResource(cfg, context);
	if (!sheet) {
		return [];
	}

	var rows = sheetToObjects(sheet);
	rows = applyTenantFilter(rows, cfg, context);
	rows = applyParamFilters(rows, params);
	return rows;
}

function handleGet(params, context) {
	var resource = normalizeResource(params.resource);
	var cfg = getResourceConfig(resource);
	requireTenantIfNeeded(cfg, context);

	var sheet = getSheetForResource(cfg, context);
	if (!sheet) {
		return errorResult('Resource sheet not found', { resource: resource });
	}

	var keyColumn = params.keyColumn || cfg.keyColumn;
	var keyValue = String(params.keyValue || '').trim();
	if (!keyColumn || !keyValue) {
		return errorResult('Missing keyColumn/keyValue');
	}

	var rows = applyTenantFilter(sheetToObjects(sheet), cfg, context);
	for (var i = 0; i < rows.length; i++) {
		if (String(rows[i][keyColumn] || '') === keyValue) {
			return rows[i];
		}
	}
	return errorResult('Record not found', { resource: resource, keyColumn: keyColumn, keyValue: keyValue });
}

function handleUpsert(payload, context, auth) {
	var resource = normalizeResource(payload.resource);
	var cfg = getResourceConfig(resource);
	requireTenantIfNeeded(cfg, context);

	var sheet = getOrCreateSheetForResource(cfg, context, payload.headers || []);
	ensureMetaColumns(sheet);

	var rows = payload.rows || [];
	if (!Array.isArray(rows) || rows.length === 0) {
		return errorResult('rows must be a non-empty array');
	}

	var keyColumn = String(payload.keyColumn || cfg.keyColumn || '').trim();
	if (!keyColumn) {
		return errorResult('Missing keyColumn');
	}

	var data = sheet.getDataRange().getValues();
	var headers = data.length ? data[0].map(asString) : [];
	if (headers.length === 0) {
		headers = mergeHeaders([], rows);
		ensureHeaderColumn(headers, keyColumn);
		REQUIRED_META_COLUMNS.forEach(function (col) { ensureHeaderColumn(headers, col); });
		sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
		data = sheet.getDataRange().getValues();
	}

	var headerIndex = indexMap(headers);
	var existingByKey = {};
	for (var r = 1; r < data.length; r++) {
		var rowObj = toObject(headers, data[r]);
		if (!allowRowForTenant(rowObj, cfg, context)) {
			continue;
		}
		var existingKey = asString(rowObj[keyColumn]);
		if (existingKey) {
			existingByKey[existingKey] = r + 1;
		}
	}

	var updated = 0;
	var appended = 0;
	var actor = getActor(auth, payload);
	var now = isoNow();

	for (var i = 0; i < rows.length; i++) {
		var record = shallowClone(rows[i]);
		applyMeta(record, context, actor, now);
		if (!record.record_id) {
			record.record_id = buildRecordId(context.tenant.tenant_id, resource, i);
		}

		var keyValue = asString(record[keyColumn]);
		if (!keyValue) {
			throw new Error('Missing key value for keyColumn: ' + keyColumn);
		}

		var rowArray = objectToRow(headers, record);
		var existingRow = existingByKey[keyValue];

		if (existingRow) {
			var beforeObj = toObject(headers, sheet.getRange(existingRow, 1, 1, headers.length).getValues()[0]);
			assertTenantOwnership(beforeObj, cfg, context);
			sheet.getRange(existingRow, 1, 1, headers.length).setValues([rowArray]);
			updated += 1;
			writeAuditLog(context, actor, 'upsert:update', resource, keyValue, beforeObj, record, 'ok');
		} else {
			sheet.appendRow(rowArray);
			appended += 1;
			writeAuditLog(context, actor, 'upsert:append', resource, keyValue, null, record, 'ok');
		}
	}

	return okResult({ updated: updated, appended: appended, resource: resource });
}

function handleDelete(payload, context, auth) {
	var resource = normalizeResource(payload.resource);
	var cfg = getResourceConfig(resource);
	requireTenantIfNeeded(cfg, context);

	var sheet = getSheetForResource(cfg, context);
	if (!sheet) {
		return errorResult('Resource sheet not found', { resource: resource });
	}

	var keyColumn = String(payload.keyColumn || cfg.keyColumn || '').trim();
	var keyValue = String(payload.keyValue || payload.id || '').trim();
	if (!keyColumn || !keyValue) {
		return errorResult('Missing keyColumn/keyValue');
	}

	var data = sheet.getDataRange().getValues();
	if (data.length < 2) {
		return okResult({ deleted: 0 });
	}

	var headers = data[0].map(asString);
	var actor = getActor(auth, payload);
	var deleted = 0;

	for (var r = data.length - 1; r >= 1; r--) {
		var rowObj = toObject(headers, data[r]);
		if (asString(rowObj[keyColumn]) !== keyValue) {
			continue;
		}
		assertTenantOwnership(rowObj, cfg, context);
		sheet.deleteRow(r + 1);
		deleted += 1;
		writeAuditLog(context, actor, 'delete', resource, keyValue, rowObj, null, 'ok');
	}

	return okResult({ deleted: deleted, resource: resource, keyValue: keyValue });
}

function handleImportCsv(payload, context, auth) {
	var resource = normalizeResource(payload.resource);
	var rows = payload.rows || [];
	return handleUpsert({
		resource: resource,
		keyColumn: payload.keyColumn,
		rows: rows,
		actor: payload.actor || auth.subject,
		headers: payload.headers
	}, context, auth);
}

function handleTripMutation(type, payload, context, auth) {
	var tripsCfg = getResourceConfig('trips');
	var tripsSheet = getOrCreateSheetForResource(tripsCfg, context, ['Mã chuyến', 'Trạng thái']);
	ensureMetaColumns(tripsSheet);

	var tripId = String(payload.id || payload.tripId || payload['Mã chuyến'] || '').trim();
	var actor = getActor(auth, payload);
	var now = isoNow();
	var data = tripsSheet.getDataRange().getValues();
	var headers = data.length ? data[0].map(asString) : [];
	var keyColumn = tripsCfg.keyColumn;

	if (type === 'createTrip') {
		var record = shallowClone(payload);
		var generatedTripId = tripId || buildHumanCode('CD', context);
		record[keyColumn] = generatedTripId;
		record['Trạng thái'] = record['Trạng thái'] || 'Mới';
		applyMeta(record, context, actor, now);
		if (!record.record_id) {
			record.record_id = buildRecordId(context.tenant.tenant_id, 'trips', generatedTripId);
		}
		var appended = handleUpsert({ resource: 'trips', keyColumn: keyColumn, rows: [record] }, context, auth);
		if (appended.status === 'error') {
			return appended;
		}
		return okResult({ tripId: generatedTripId, created: true });
	}

	if (!tripId) {
		return errorResult('Missing trip id');
	}

	if (data.length < 2) {
		return errorResult('Trip not found', { id: tripId });
	}

	var rowIndex = -1;
	var rowObj = null;
	for (var r = 1; r < data.length; r++) {
		var obj = toObject(headers, data[r]);
		if (asString(obj[keyColumn]) === tripId) {
			assertTenantOwnership(obj, tripsCfg, context);
			rowIndex = r + 1;
			rowObj = obj;
			break;
		}
	}

	if (rowIndex < 0) {
		return errorResult('Trip not found', { id: tripId });
	}

	var before = shallowClone(rowObj);
	if (type === 'updateTrip') {
		var updates = payload.updates || {};
		for (var key in updates) {
			if (updates.hasOwnProperty(key)) {
				rowObj[key] = updates[key];
			}
		}
	} else if (type === 'confirmTrip') {
		rowObj['Trạng thái'] = 'Đã xác nhận';
	} else if (type === 'closeTrip') {
		var guard = validateTripCloseGuard(context, tripId, payload.forceOverride === true || payload.forceOverride === 'true');
		if (!guard.ok) {
			return errorResult(guard.message, { code: 'trip_close_guard', details: guard.details });
		}
		rowObj['Trạng thái'] = 'Đã đóng';
		rowObj['Ngày đóng'] = now;
	}

	applyMeta(rowObj, context, actor, now);
	var rowArray = objectToRow(headers, rowObj);
	tripsSheet.getRange(rowIndex, 1, 1, headers.length).setValues([rowArray]);
	writeAuditLog(context, actor, type, 'trips', tripId, before, rowObj, 'ok');

	return okResult({ id: tripId, status: rowObj['Trạng thái'] || '', action: type });
}

function validateTripCloseGuard(context, tripId, forceOverride) {
	var trip = getTripById(context, tripId);
	if (!trip) {
		return { ok: false, message: 'Trip not found for close guard', details: { tripId: tripId } };
	}

	var revenue = parseNumber(trip['Cước vận chuyển']);
	if (!revenue || revenue <= 0) {
		return { ok: true };
	}

	var expenses = listExpensesByTrip(context, tripId);
	var totalExpense = 0;
	for (var i = 0; i < expenses.length; i++) {
		totalExpense += parseNumber(expenses[i]['Số tiền']);
	}

	var ratio = totalExpense / revenue;
	if (ratio > 1.2 && !forceOverride) {
		return {
			ok: false,
			message: 'Cannot close trip: expenses exceed 120% revenue',
			details: { revenue: revenue, totalExpense: totalExpense, ratio: ratio }
		};
	}

	return { ok: true, details: { revenue: revenue, totalExpense: totalExpense, ratio: ratio } };
}

function resolveTenantContext(input, allowRootFallback) {
	var props = PropertiesService.getScriptProperties();
	var bridgeSpreadsheetId = String(props.getProperty('SPREADSHEET_ID') || '').trim();
	if (!bridgeSpreadsheetId) {
		return { ok: false, code: 'config_error', error: 'SPREADSHEET_ID is not configured' };
	}

	var bridgeSs = SpreadsheetApp.openById(bridgeSpreadsheetId);
	var hint = String((input && (input.tenant_id || input.tenantId || input.domain)) || '').trim().toLowerCase();
	var tenantRows = [];
	var tenantsSheet = bridgeSs.getSheetByName('Tenants');
	if (tenantsSheet) {
		tenantRows = sheetToObjects(tenantsSheet);
	}

	var tenant = null;
	var active = filterActiveTenants(tenantRows);
	for (var i = 0; i < active.length; i++) {
		var row = active[i];
		var candidateTenantId = String(row.tenant_id || '').toLowerCase();
		var candidateDomain = String(row.domain || '').toLowerCase();
		if (hint && (hint === candidateTenantId || hint === candidateDomain)) {
			tenant = row;
			break;
		}
	}

	if (!tenant && allowRootFallback) {
		var rootDomain = String(props.getProperty('DEFAULT_TENANT_DOMAIN') || '').toLowerCase();
		var rootTenantId = String(props.getProperty('DEFAULT_TENANT_ID') || '').toLowerCase();
		for (var j = 0; j < active.length; j++) {
			var t = active[j];
			if ((rootDomain && String(t.domain || '').toLowerCase() === rootDomain) ||
					(rootTenantId && String(t.tenant_id || '').toLowerCase() === rootTenantId) ||
					String(t.is_default || '').toLowerCase() === 'true') {
				tenant = t;
				break;
			}
		}
		if (!tenant && active.length > 0) {
			tenant = active[0];
		}
	}

	if (!tenant) {
		return {
			ok: false,
			code: 'tenant_not_found',
			error: 'Tenant not found',
			bridgeSpreadsheetId: bridgeSpreadsheetId
		};
	}

	var tenantId = String(tenant.tenant_id || '').trim();
	if (!tenantId) {
		return { ok: false, code: 'tenant_invalid', error: 'Tenant row missing tenant_id' };
	}

	var siloSpreadsheetId = String(tenant.spreadsheet_id || '').trim() || bridgeSpreadsheetId;
	var siloSs = SpreadsheetApp.openById(siloSpreadsheetId);

	return {
		ok: true,
		tenant: tenant,
		tenantId: tenantId,
		bridgeSpreadsheetId: bridgeSpreadsheetId,
		bridgeSs: bridgeSs,
		siloSpreadsheetId: siloSpreadsheetId,
		siloSs: siloSs
	};
}

function resolveRoleContext(token, context) {
	var map = parseApiKeys();
	var raw = map[token || ''];
	if (!raw) {
		return { ok: true, role: 'public', scope: context.tenantId, subject: 'anonymous' };
	}

	var role = raw.role;
	if (role === 'admin') role = 'admin_global';
	if (role === 'editor') role = 'editor_tenant';
	if (role === 'user') role = 'user_tenant';

	var scope = raw.scope || context.tenantId;
	if ((role === 'admin_tenant' || role === 'editor_tenant' || role === 'user_tenant') && String(scope) !== String(context.tenantId)) {
		return { ok: false, code: 'tenant_scope_violation', error: 'Token tenant scope mismatch' };
	}

	return { ok: true, role: role, scope: scope, subject: raw.subject || 'token_user' };
}

function assertWriteRole(action, auth) {
	var allowed = MUTATION_ROLES[action] || [];
	if (allowed.indexOf(auth.role) < 0) {
		throw new Error('Forbidden action for role: ' + auth.role + ' on ' + action);
	}
}

function requireTenantIfNeeded(cfg, context) {
	if (cfg.requiresTenant && (!context || !context.tenantId)) {
		throw new Error('Tenant is required for this resource');
	}
}

function getResourceConfig(resource) {
	var cfg = RESOURCE_MAP[resource];
	if (!cfg) {
		throw new Error('Unknown resource: ' + resource);
	}
	return cfg;
}

function getSheetForResource(cfg, context) {
	var ss = (cfg.tier === 'bridge') ? context.bridgeSs : context.siloSs;
	return ss.getSheetByName(cfg.sheet);
}

function getOrCreateSheetForResource(cfg, context, seedHeaders) {
	var ss = (cfg.tier === 'bridge') ? context.bridgeSs : context.siloSs;
	var sheet = ss.getSheetByName(cfg.sheet);
	if (!sheet) {
		sheet = ss.insertSheet(cfg.sheet);
	}
	var currentData = sheet.getDataRange().getValues();
	if (currentData.length === 0) {
		var headers = mergeHeaders(seedHeaders || [], []);
		if (cfg.keyColumn) ensureHeaderColumn(headers, cfg.keyColumn);
		REQUIRED_META_COLUMNS.forEach(function (col) { ensureHeaderColumn(headers, col); });
		if (headers.length > 0) {
			sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
		}
	}
	return sheet;
}

function applyTenantFilter(rows, cfg, context) {
	if (!cfg.requiresTenant) {
		return rows;
	}

	if (cfg.tier === 'silo') {
		return rows.filter(function (row) {
			var rowTenant = asString(row.tenant_id);
			return !rowTenant || rowTenant === context.tenantId;
		});
	}

	return rows.filter(function (row) {
		return asString(row.tenant_id) === context.tenantId;
	});
}

function applyParamFilters(rows, params) {
	var skipKeys = { action: true, resource: true, tenant_id: true, tenantId: true, domain: true, token: true };
	return rows.filter(function (row) {
		for (var key in params) {
			if (!params.hasOwnProperty(key) || skipKeys[key]) continue;
			if (String(row[key] || '') !== String(params[key] || '')) {
				return false;
			}
		}
		return true;
	});
}

function allowRowForTenant(row, cfg, context) {
	if (!cfg.requiresTenant) {
		return true;
	}
	if (cfg.tier === 'silo') {
		return !row.tenant_id || asString(row.tenant_id) === context.tenantId;
	}
	return asString(row.tenant_id) === context.tenantId;
}

function assertTenantOwnership(row, cfg, context) {
	if (!cfg.requiresTenant) {
		return;
	}
	if (!allowRowForTenant(row, cfg, context)) {
		throw new Error('Cross-tenant access denied');
	}
}

function ensureMetaColumns(sheet) {
	var data = sheet.getDataRange().getValues();
	if (data.length === 0) {
		sheet.getRange(1, 1, 1, REQUIRED_META_COLUMNS.length).setValues([REQUIRED_META_COLUMNS]);
		return;
	}
	var headers = data[0].map(asString);
	var changed = false;
	REQUIRED_META_COLUMNS.forEach(function (col) {
		if (headers.indexOf(col) < 0) {
			headers.push(col);
			changed = true;
		}
	});
	if (changed) {
		sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
	}
}

function applyMeta(record, context, actor, now) {
	record.tenant_id = record.tenant_id || context.tenantId;
	record.updated_at = now;
	record.updated_by = actor;
	if (!record.created_at) {
		record.created_at = now;
	}
}

function getTripById(context, tripId) {
	var cfg = getResourceConfig('trips');
	var sheet = getSheetForResource(cfg, context);
	if (!sheet) return null;
	var rows = applyTenantFilter(sheetToObjects(sheet), cfg, context);
	for (var i = 0; i < rows.length; i++) {
		if (asString(rows[i]['Mã chuyến']) === tripId) {
			return rows[i];
		}
	}
	return null;
}

function listExpensesByTrip(context, tripId) {
	var cfg = getResourceConfig('expenses');
	var sheet = getSheetForResource(cfg, context);
	if (!sheet) return [];
	var rows = applyTenantFilter(sheetToObjects(sheet), cfg, context);
	return rows.filter(function (row) {
		return asString(row['Chuyến']) === tripId;
	});
}

function writeAuditLog(context, actor, action, resource, keyValue, beforeObj, afterObj, result) {
	try {
		var cfg = getResourceConfig('auditlog');
		var sheet = getOrCreateSheetForResource(cfg, context, ['timestamp', 'tenant_id', 'actor', 'action', 'resource', 'key_value', 'before_json', 'after_json', 'result']);
		var headers = sheet.getDataRange().getValues()[0].map(asString);
		var rowObj = {
			timestamp: isoNow(),
			tenant_id: context.tenantId,
			actor: actor || 'unknown',
			action: action,
			resource: resource,
			key_value: keyValue || '',
			before_json: JSON.stringify(slimSnapshot(beforeObj)),
			after_json: JSON.stringify(slimSnapshot(afterObj)),
			result: result || 'ok',
			record_id: buildRecordId(context.tenantId, 'auditlog', action),
			created_at: isoNow(),
			updated_at: isoNow(),
			updated_by: actor || 'unknown'
		};
		sheet.appendRow(objectToRow(headers, rowObj));
	} catch (error) {
	}
}

function filterActiveTenants(rows) {
	return rows.filter(function (row) {
		var status = String(row.status || 'active').toLowerCase();
		return status === 'active' || status === 'trial' || status === 'pilot';
	});
}

function parseApiKeys() {
	var raw = String(PropertiesService.getScriptProperties().getProperty('API_KEYS') || '').trim();
	if (!raw) return {};
	var map = {};
	raw.split(',').forEach(function (pair) {
		var tokenRole = pair.split(':');
		if (tokenRole.length < 2) return;
		var token = tokenRole[0].trim();
		if (!token) return;
		map[token] = {
			role: tokenRole[1].trim(),
			scope: (tokenRole[2] || '').trim(),
			subject: (tokenRole[3] || '').trim()
		};
	});
	return map;
}

function parsePostPayload(e) {
	if (!e || !e.postData || !e.postData.contents) {
		return {};
	}
	var content = e.postData.contents;
	try {
		return JSON.parse(content);
	} catch (_err) {
		var obj = {};
		content.split('&').forEach(function (part) {
			var kv = part.split('=');
			if (!kv[0]) return;
			obj[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
		});
		return obj;
	}
}

function sheetToObjects(sheet) {
	var values = sheet.getDataRange().getValues();
	if (!values || values.length < 2) return [];
	var headers = values[0].map(asString);
	var rows = [];
	for (var i = 1; i < values.length; i++) {
		rows.push(toObject(headers, values[i]));
	}
	return rows;
}

function toObject(headers, row) {
	var obj = {};
	for (var i = 0; i < headers.length; i++) {
		obj[headers[i]] = row[i];
	}
	return obj;
}

function objectToRow(headers, obj) {
	return headers.map(function (header) {
		var value = obj[header];
		return value === undefined || value === null ? '' : value;
	});
}

function mergeHeaders(seedHeaders, rows) {
	var list = [];
	(seedHeaders || []).forEach(function (header) { ensureHeaderColumn(list, header); });
	(rows || []).forEach(function (row) {
		for (var key in row) {
			if (row.hasOwnProperty(key)) {
				ensureHeaderColumn(list, key);
			}
		}
	});
	return list;
}

function ensureHeaderColumn(headers, col) {
	if (!col) return;
	if (headers.indexOf(col) < 0) {
		headers.push(col);
	}
}

function indexMap(headers) {
	var map = {};
	for (var i = 0; i < headers.length; i++) {
		map[headers[i]] = i;
	}
	return map;
}

function buildRecordId(tenantId, resource, suffix) {
	return [tenantId, resource, suffix || new Date().getTime()].join('_');
}

function buildHumanCode(prefix, context) {
	var date = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'yyMM');
	var seed = ('' + new Date().getTime()).slice(-4);
	return prefix + date + seed;
}

function getActor(auth, payload) {
	return String(payload.actor || payload.updated_by || auth.subject || 'anonymous');
}

function normalizeResource(resource) {
	var name = String(resource || '').trim();
	if (!name) {
		throw new Error('Missing resource');
	}
	return name.toLowerCase();
}

function parseJsonSafe(value, fallback) {
	try {
		return JSON.parse(value);
	} catch (_err) {
		return fallback;
	}
}

function parseNumber(value) {
	if (value === null || value === undefined || value === '') {
		return 0;
	}
	var normalized = String(value).replace(/,/g, '').trim();
	var parsed = parseFloat(normalized);
	return isNaN(parsed) ? 0 : parsed;
}

function extractSpreadsheetId(url) {
	var match = String(url || '').match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
	return match ? match[1] : '';
}

function asString(value) {
	return value === null || value === undefined ? '' : String(value).trim();
}

function shallowClone(obj) {
	var target = {};
	if (!obj) return target;
	for (var key in obj) {
		if (obj.hasOwnProperty(key)) {
			target[key] = obj[key];
		}
	}
	return target;
}

function slimSnapshot(obj) {
	if (!obj) return null;
	var result = {};
	var allow = ['tenant_id', 'record_id', 'Mã chuyến', 'Mã xe', 'Mã tài xế', 'Mã KH', 'Mã tuyến', 'Mã chi phí', 'Trạng thái', 'updated_at', 'updated_by'];
	for (var i = 0; i < allow.length; i++) {
		var key = allow[i];
		if (obj[key] !== undefined) {
			result[key] = obj[key];
		}
	}
	return result;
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

function jsonOutput(data) {
	return ContentService
		.createTextOutput(JSON.stringify(data))
		.setMimeType(ContentService.MimeType.JSON);
}

function isoNow() {
	return new Date().toISOString();
}
