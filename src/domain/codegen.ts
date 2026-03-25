/**
 * VN CODE GENERATOR — Single Source of Truth
 * All entity code generation MUST go through this module
 *
 * Formats:
 * - XE + 5 digits (vehicles)   → XE00001
 * - TX + 5 digits (drivers)    → TX00001
 * - KH + 5 digits (customers)  → KH00001
 * - TD + 5 digits (routes)     → TD00001
 * - CD + YYMM + 4 digits (trips)       → CD26020001
 * - DT + YYMM + 4 digits (revenues)    → DT26020001
 * - CP + YYMM + 4 digits (expenses)    → CP26020001
 * - BT + YYMM + 4 digits (maintenance) → BT26020001
 */

export type EntityType = 'vehicle' | 'driver' | 'customer' | 'route' | 'trip' | 'revenue' | 'expense' | 'maintenance';

interface CodeConfig {
    prefix: string;
    hasDate: boolean;       // If true, format includes YYMM
    digitCount: number;     // Number of sequential digits
    tableName: string;      // Table to query for next code
    codeColumn: string;     // Column name for the code
}

const CODE_CONFIGS: Record<EntityType, CodeConfig> = {
    vehicle: { prefix: 'XE', hasDate: false, digitCount: 5, tableName: 'vehicles', codeColumn: 'vehicle_code' },
    driver: { prefix: 'TX', hasDate: false, digitCount: 5, tableName: 'drivers', codeColumn: 'driver_code' },
    customer: { prefix: 'KH', hasDate: false, digitCount: 5, tableName: 'customers', codeColumn: 'customer_code' },
    route: { prefix: 'TD', hasDate: false, digitCount: 5, tableName: 'routes', codeColumn: 'route_code' },
    trip: { prefix: 'CD', hasDate: true, digitCount: 4, tableName: 'trips', codeColumn: 'trip_code' },
    revenue: { prefix: 'DT', hasDate: true, digitCount: 4, tableName: 'trips', codeColumn: 'trip_code' }, // Revenue uses trip table
    expense: { prefix: 'CP', hasDate: true, digitCount: 4, tableName: 'expenses', codeColumn: 'expense_code' },
    maintenance: { prefix: 'BT', hasDate: true, digitCount: 4, tableName: 'maintenance_orders', codeColumn: 'order_code' },
};

/**
 * Get the YYMM string for current date
 */
function getYYMM(date?: Date): string {
    const d = date || new Date();
    const yy = String(d.getFullYear()).slice(-2);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${yy}${mm}`;
}

/**
 * Generate next code for an entity by querying the database for max existing code
 */
export function generateNextCode(
    db: { prepare: (sql: string) => { get: (...args: unknown[]) => { max_code: string | null } | undefined } },
    entityType: EntityType,
    date?: Date
): string {
    const config = CODE_CONFIGS[entityType];
    if (!config) throw new Error(`Unknown entity type: ${entityType}`);

    const yymm = config.hasDate ? getYYMM(date) : '';
    const fullPrefix = config.prefix + yymm;

    // Query max existing code with this prefix
    const result = db.prepare(
        `SELECT MAX(${config.codeColumn}) as max_code FROM ${config.tableName} WHERE ${config.codeColumn} LIKE ?`
    ).get(`${fullPrefix}%`);

    let nextSeq = 1;
    if (result?.max_code) {
        const seqPart = result.max_code.slice(fullPrefix.length);
        const parsed = parseInt(seqPart, 10);
        if (!isNaN(parsed)) {
            nextSeq = parsed + 1;
        }
    }

    return fullPrefix + String(nextSeq).padStart(config.digitCount, '0');
}

/**
 * Get prefix for an entity type
 */
export function getPrefix(entityType: EntityType): string {
    return CODE_CONFIGS[entityType]?.prefix || '';
}

/**
 * Validate a code format matches expected pattern
 */
export function validateCodeFormat(code: string, entityType: EntityType): { valid: boolean; error?: string } {
    const config = CODE_CONFIGS[entityType];
    if (!config) return { valid: false, error: `Unknown entity type: ${entityType}` };

    if (!code.startsWith(config.prefix)) {
        return { valid: false, error: `Mã phải bắt đầu bằng "${config.prefix}" (nhận: "${code}")` };
    }

    const expectedLength = config.prefix.length + (config.hasDate ? 4 : 0) + config.digitCount;
    if (code.length !== expectedLength) {
        return { valid: false, error: `Mã phải có ${expectedLength} ký tự (nhận: ${code.length})` };
    }

    // Check digits portion
    const digitStart = config.prefix.length + (config.hasDate ? 4 : 0);
    const digits = code.slice(digitStart);
    if (!/^\d+$/.test(digits)) {
        return { valid: false, error: `Phần số của mã phải là chữ số (nhận: "${digits}")` };
    }

    if (config.hasDate) {
        const datePart = code.slice(config.prefix.length, config.prefix.length + 4);
        if (!/^\d{4}$/.test(datePart)) {
            return { valid: false, error: `Phần ngày YYMM không hợp lệ: "${datePart}"` };
        }
    }

    return { valid: true };
}

/**
 * Old → New prefix mapping for migration
 */
export const MIGRATION_MAP: Record<string, string> = {
    'VEH': 'XE',
    'DRV': 'TX',
    'CUS': 'KH',
    'RTE': 'TD',
    'TRP': 'CD',
    'REV': 'DT',
    'EXP': 'CP',
    'MNT': 'BT',
};
