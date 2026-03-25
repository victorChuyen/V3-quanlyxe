import { getDatabaseManager } from './database/index';

export interface AlertItem {
    id: string;
    type: 'vehicle_registration' | 'vehicle_insurance_civil' | 'vehicle_insurance_body' | 'driver_license' | 'driver_health' | 'trip_low_profit' | 'maintenance_overdue';
    severity: 'critical' | 'warning' | 'info';
    title: string;
    description: string;
    entityId: string;
    entityName: string;
    daysRemaining?: number;
    profitMargin?: number;
}

export interface AlertsSummary {
    totalAlerts: number;
    criticalCount: number;
    warningCount: number;
    items: AlertItem[];
}

export function getSystemAlerts(): AlertsSummary {
    const dbManager = getDatabaseManager();
    const db = dbManager.getDatabase();
    const items: AlertItem[] = [];
    const today = new Date().toISOString().split('T')[0];

    // --- 1. Xe sắp hết hạn Đăng kiểm (30 ngày) ---
    try {
        const regExpiring = db.prepare(`
            SELECT id, license_plate, vehicle_code, registration_expiry_date,
                   CAST(julianday(registration_expiry_date) - julianday(?) AS INTEGER) AS days_remaining
            FROM vehicles
            WHERE is_deleted = 0 AND status = 'active'
              AND registration_expiry_date IS NOT NULL
              AND registration_expiry_date != ''
              AND julianday(registration_expiry_date) - julianday(?) <= 30
            ORDER BY days_remaining ASC
        `).all(today, today) as any[];

        for (const v of regExpiring) {
            items.push({
                id: `reg_${v.id}`,
                type: 'vehicle_registration',
                severity: v.days_remaining <= 7 ? 'critical' : 'warning',
                title: `Đăng kiểm sắp hết hạn`,
                description: `Xe ${v.license_plate} hết hạn đăng kiểm ${v.days_remaining <= 0 ? 'đã quá hạn' : `còn ${v.days_remaining} ngày`} (${v.registration_expiry_date})`,
                entityId: v.id,
                entityName: v.license_plate,
                daysRemaining: v.days_remaining,
            });
        }
    } catch (e) { console.error('[Alerts] Registration query error:', e); }

    // --- 2. Xe sắp hết hạn Bảo hiểm Dân sự (30 ngày) ---
    try {
        const civilExpiring = db.prepare(`
            SELECT id, license_plate, vehicle_code, insurance_civil_expiry,
                   CAST(julianday(insurance_civil_expiry) - julianday(?) AS INTEGER) AS days_remaining
            FROM vehicles
            WHERE is_deleted = 0 AND status = 'active'
              AND insurance_civil_expiry IS NOT NULL
              AND insurance_civil_expiry != ''
              AND julianday(insurance_civil_expiry) - julianday(?) <= 30
            ORDER BY days_remaining ASC
        `).all(today, today) as any[];

        for (const v of civilExpiring) {
            items.push({
                id: `ins_civil_${v.id}`,
                type: 'vehicle_insurance_civil',
                severity: v.days_remaining <= 7 ? 'critical' : 'warning',
                title: `Bảo hiểm dân sự sắp hết hạn`,
                description: `Xe ${v.license_plate} hết hạn BH dân sự ${v.days_remaining <= 0 ? 'đã quá hạn' : `còn ${v.days_remaining} ngày`}`,
                entityId: v.id,
                entityName: v.license_plate,
                daysRemaining: v.days_remaining,
            });
        }
    } catch (e) { console.error('[Alerts] Insurance civil query error:', e); }

    // --- 3. Xe sắp hết hạn Bảo hiểm Thân vỏ (30 ngày) ---
    try {
        const bodyExpiring = db.prepare(`
            SELECT id, license_plate, vehicle_code, insurance_body_expiry,
                   CAST(julianday(insurance_body_expiry) - julianday(?) AS INTEGER) AS days_remaining
            FROM vehicles
            WHERE is_deleted = 0 AND status = 'active'
              AND insurance_body_expiry IS NOT NULL
              AND insurance_body_expiry != ''
              AND julianday(insurance_body_expiry) - julianday(?) <= 30
            ORDER BY days_remaining ASC
        `).all(today, today) as any[];

        for (const v of bodyExpiring) {
            items.push({
                id: `ins_body_${v.id}`,
                type: 'vehicle_insurance_body',
                severity: v.days_remaining <= 7 ? 'critical' : 'warning',
                title: `Bảo hiểm thân vỏ sắp hết hạn`,
                description: `Xe ${v.license_plate} hết hạn BH thân vỏ ${v.days_remaining <= 0 ? 'đã quá hạn' : `còn ${v.days_remaining} ngày`}`,
                entityId: v.id,
                entityName: v.license_plate,
                daysRemaining: v.days_remaining,
            });
        }
    } catch (e) { console.error('[Alerts] Insurance body query error:', e); }

    // --- 4. Tài xế GPLX sắp hết hạn (30 ngày) ---
    try {
        const licExpiring = db.prepare(`
            SELECT id, full_name, driver_code, license_expiry,
                   CAST(julianday(license_expiry) - julianday(?) AS INTEGER) AS days_remaining
            FROM drivers
            WHERE is_deleted = 0 AND status = 'active'
              AND license_expiry IS NOT NULL
              AND license_expiry != ''
              AND julianday(license_expiry) - julianday(?) <= 30
            ORDER BY days_remaining ASC
        `).all(today, today) as any[];

        for (const d of licExpiring) {
            items.push({
                id: `lic_${d.id}`,
                type: 'driver_license',
                severity: d.days_remaining <= 7 ? 'critical' : 'warning',
                title: `GPLX sắp hết hạn`,
                description: `Tài xế ${d.full_name} hết hạn GPLX ${d.days_remaining <= 0 ? 'đã quá hạn' : `còn ${d.days_remaining} ngày`} (${d.license_expiry})`,
                entityId: d.id,
                entityName: d.full_name,
                daysRemaining: d.days_remaining,
            });
        }
    } catch (e) { console.error('[Alerts] License query error:', e); }

    // --- 5. Tài xế hết hạn Khám sức khỏe (30 ngày) ---
    try {
        const healthExpiring = db.prepare(`
            SELECT id, full_name, driver_code, health_check_expiry,
                   CAST(julianday(health_check_expiry) - julianday(?) AS INTEGER) AS days_remaining
            FROM drivers
            WHERE is_deleted = 0 AND status = 'active'
              AND health_check_expiry IS NOT NULL
              AND health_check_expiry != ''
              AND julianday(health_check_expiry) - julianday(?) <= 30
            ORDER BY days_remaining ASC
        `).all(today, today) as any[];

        for (const d of healthExpiring) {
            items.push({
                id: `health_${d.id}`,
                type: 'driver_health',
                severity: d.days_remaining <= 7 ? 'critical' : 'warning',
                title: `Khám sức khỏe sắp hết hạn`,
                description: `Tài xế ${d.full_name} hết hạn khám SK ${d.days_remaining <= 0 ? 'đã quá hạn' : `còn ${d.days_remaining} ngày`}`,
                entityId: d.id,
                entityName: d.full_name,
                daysRemaining: d.days_remaining,
            });
        }
    } catch (e) { console.error('[Alerts] Health check query error:', e); }

    // --- 6. Chuyến hàng lợi nhuận thấp (< 10%) trong 30 ngày gần nhất ---
    try {
        const lowProfitTrips = db.prepare(`
            SELECT id, trip_code, license_plate, driver_name, customer_name,
                   total_revenue, total_expense, profit, profit_margin_pct
            FROM trip_financials
            WHERE is_deleted = 0
              AND status IN ('completed', 'closed')
              AND total_revenue > 0
              AND profit_margin_pct < 10
              AND departure_date >= date(?, '-30 days')
            ORDER BY profit_margin_pct ASC
            LIMIT 20
        `).all(today) as any[];

        for (const t of lowProfitTrips) {
            items.push({
                id: `profit_${t.id}`,
                type: 'trip_low_profit',
                severity: t.profit_margin_pct < 0 ? 'critical' : 'warning',
                title: t.profit_margin_pct < 0 ? `Chuyến hàng BỊ LỖ` : `Chuyến hàng lợi nhuận thấp`,
                description: `${t.trip_code} (${t.license_plate}): Margin ${(t.profit_margin_pct || 0).toFixed(1)}% - Lãi ${((t.profit || 0) / 1000000).toFixed(1)}tr`,
                entityId: t.id,
                entityName: t.trip_code,
                profitMargin: t.profit_margin_pct,
            });
        }
    } catch (e) { console.error('[Alerts] Low profit query error:', e); }

    // --- 7. Bảo dưỡng quá hạn (scheduled nhưng chưa bắt đầu) ---
    try {
         const overdueMaint = db.prepare(`
            SELECT mo.id, mo.order_code, mo.scheduled_date, v.license_plate,
                   CAST(julianday(?) - julianday(mo.scheduled_date) AS INTEGER) AS overdue_days
            FROM maintenance_orders mo
            JOIN vehicles v ON v.id = mo.vehicle_id
            WHERE mo.is_deleted = 0
              AND mo.status = 'scheduled'
              AND mo.scheduled_date IS NOT NULL
              AND julianday(?) > julianday(mo.scheduled_date)
            ORDER BY overdue_days DESC
            LIMIT 20
        `).all(today, today) as any[];

        for (const m of overdueMaint) {
            items.push({
                id: `maint_${m.id}`,
                type: 'maintenance_overdue',
                severity: m.overdue_days > 14 ? 'critical' : 'warning',
                title: `Bảo dưỡng quá hạn`,
                description: `${m.order_code} - Xe ${m.license_plate}: Quá hạn ${m.overdue_days} ngày (lịch ${m.scheduled_date})`,
                entityId: m.id,
                entityName: m.license_plate,
                daysRemaining: -m.overdue_days,
            });
        }
    } catch (e) { console.error('[Alerts] Maintenance overdue query error:', e); }

    // Sort: critical first, then warning
    items.sort((a, b) => {
        const severityOrder = { critical: 0, warning: 1, info: 2 };
        return severityOrder[a.severity] - severityOrder[b.severity];
    });

    return {
        totalAlerts: items.length,
        criticalCount: items.filter(i => i.severity === 'critical').length,
        warningCount: items.filter(i => i.severity === 'warning').length,
        items,
    };
}
