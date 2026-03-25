/**
 * BUSINESS VALIDATORS
 * Date, Numeric, Odometer, and Conflict validation
 * Used by both UI forms and service layer
 */

// ==========================================
// DATE VALIDATORS
// ==========================================

export interface DateValidationResult {
    valid: boolean;
    error?: string;
}

/**
 * Validate that end date >= start date
 */
export function validateDateRange(startDate: string | null | undefined, endDate: string | null | undefined, fieldNames: { start: string; end: string } = { start: 'Ngày bắt đầu', end: 'Ngày kết thúc' }): DateValidationResult {
    if (!startDate || !endDate) return { valid: true }; // Optional fields
    if (endDate < startDate) {
        return { valid: false, error: `${fieldNames.end} (${endDate}) phải sau hoặc bằng ${fieldNames.start} (${startDate})` };
    }
    return { valid: true };
}

/**
 * Validate that actual time >= planned time
 */
export function validateActualVsPlanned(planned: string | null | undefined, actual: string | null | undefined): DateValidationResult {
    if (!planned || !actual) return { valid: true };
    if (actual < planned) {
        return { valid: false, error: `Thời gian thực tế (${actual}) không thể trước thời gian dự kiến (${planned})` };
    }
    return { valid: true };
}

/**
 * Validate date is not unreasonably in the future (max N years)
 */
export function validateNotFarFuture(date: string | null | undefined, maxYearsAhead: number = 5, fieldName: string = 'Ngày'): DateValidationResult {
    if (!date) return { valid: true };
    const d = new Date(date);
    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() + maxYearsAhead);
    if (d > maxDate) {
        return { valid: false, error: `${fieldName} không được vượt quá ${maxYearsAhead} năm trong tương lai` };
    }
    return { valid: true };
}

/**
 * Validate departure date is not too far in the past (for new entries)
 */
export function validateNotFarPast(date: string | null | undefined, maxYearsBack: number = 2, fieldName: string = 'Ngày'): DateValidationResult {
    if (!date) return { valid: true };
    const d = new Date(date);
    const minDate = new Date();
    minDate.setFullYear(minDate.getFullYear() - maxYearsBack);
    if (d < minDate) {
        return { valid: false, error: `${fieldName} không được quá ${maxYearsBack} năm trong quá khứ` };
    }
    return { valid: true };
}

// ==========================================
// NUMERIC VALIDATORS
// ==========================================

export interface NumericValidationResult {
    valid: boolean;
    error?: string;
}

/**
 * Validate non-negative number
 */
export function validateNonNegative(value: number | null | undefined, fieldName: string = 'Giá trị'): NumericValidationResult {
    if (value === null || value === undefined) return { valid: true };
    if (value < 0) {
        return { valid: false, error: `${fieldName} không được âm (hiện tại: ${value})` };
    }
    return { valid: true };
}

/**
 * Validate positive number (> 0)
 */
export function validatePositive(value: number | null | undefined, fieldName: string = 'Giá trị'): NumericValidationResult {
    if (value === null || value === undefined) return { valid: true };
    if (value <= 0) {
        return { valid: false, error: `${fieldName} phải lớn hơn 0 (hiện tại: ${value})` };
    }
    return { valid: true };
}

/**
 * Validate year of manufacture
 */
export function validateYearManufactured(year: number | null | undefined): NumericValidationResult {
    if (year === null || year === undefined) return { valid: true };
    const currentYear = new Date().getFullYear();
    if (year < 1990 || year > currentYear + 1) {
        return { valid: false, error: `Năm sản xuất phải từ 1990 đến ${currentYear + 1} (hiện tại: ${year})` };
    }
    return { valid: true };
}

/**
 * Validate amount in range
 */
export function validateRange(value: number | null | undefined, min: number, max: number, fieldName: string = 'Giá trị'): NumericValidationResult {
    if (value === null || value === undefined) return { valid: true };
    if (value < min || value > max) {
        return { valid: false, error: `${fieldName} phải từ ${min} đến ${max} (hiện tại: ${value})` };
    }
    return { valid: true };
}

// ==========================================
// ODOMETER VALIDATORS
// ==========================================

/**
 * Validate odometer: end >= start
 */
export function validateOdometer(startOdo: number | null | undefined, endOdo: number | null | undefined): NumericValidationResult {
    if (startOdo === null || startOdo === undefined || endOdo === null || endOdo === undefined) return { valid: true };
    if (endOdo < startOdo) {
        return { valid: false, error: `ODO kết thúc (${endOdo}) phải >= ODO bắt đầu (${startOdo})` };
    }
    return { valid: true };
}

/**
 * Validate odometer against vehicle's current odometer
 * New trip's start_odo should be reasonable relative to vehicle's current_odo
 */
export function validateOdometerVsVehicle(tripStartOdo: number | null | undefined, vehicleCurrentOdo: number | null | undefined): NumericValidationResult {
    if (tripStartOdo === null || tripStartOdo === undefined || vehicleCurrentOdo === null || vehicleCurrentOdo === undefined) return { valid: true };
    // Allow some tolerance (vehicle may have been driven a bit since last record)
    if (tripStartOdo < vehicleCurrentOdo * 0.9) {
        return { valid: false, error: `ODO bắt đầu (${tripStartOdo}) thấp hơn bất thường so với ODO hiện tại xe (${vehicleCurrentOdo})` };
    }
    return { valid: true };
}

// ==========================================
// TRIP VALIDATORS (composite)
// ==========================================

export interface TripValidationErrors {
    errors: string[];
    valid: boolean;
}

export function validateTrip(trip: {
    departure_date?: string | null;
    planned_arrival_date?: string | null;
    actual_departure_time?: string | null;
    actual_arrival_time?: string | null;
    start_odometer?: number | null;
    end_odometer?: number | null;
    freight_revenue?: number | null;
    additional_charges?: number | null;
    total_revenue?: number | null;
    cargo_weight_tons?: number | null;
}): TripValidationErrors {
    const errors: string[] = [];

    // Date checks
    const dateRange = validateDateRange(trip.departure_date, trip.planned_arrival_date, { start: 'Ngày xuất phát', end: 'Ngày dự kiến đến' });
    if (!dateRange.valid) errors.push(dateRange.error!);

    const actualRange = validateDateRange(trip.actual_departure_time, trip.actual_arrival_time, { start: 'Giờ xuất phát thực', end: 'Giờ đến thực' });
    if (!actualRange.valid) errors.push(actualRange.error!);

    // Odometer
    const odoCheck = validateOdometer(trip.start_odometer, trip.end_odometer);
    if (!odoCheck.valid) errors.push(odoCheck.error!);

    // Numerics
    const revCheck = validateNonNegative(trip.freight_revenue, 'Cước vận chuyển');
    if (!revCheck.valid) errors.push(revCheck.error!);

    const chargeCheck = validateNonNegative(trip.additional_charges, 'Phụ phí');
    if (!chargeCheck.valid) errors.push(chargeCheck.error!);

    const totalCheck = validateNonNegative(trip.total_revenue, 'Tổng doanh thu');
    if (!totalCheck.valid) errors.push(totalCheck.error!);

    const weightCheck = validateNonNegative(trip.cargo_weight_tons, 'Trọng lượng hàng');
    if (!weightCheck.valid) errors.push(weightCheck.error!);

    return { errors, valid: errors.length === 0 };
}

export function validateExpense(expense: {
    amount?: number | null;
    quantity?: number | null;
    unit_price?: number | null;
    expense_date?: string | null;
}): TripValidationErrors {
    const errors: string[] = [];

    const amountCheck = validateNonNegative(expense.amount, 'Số tiền');
    if (!amountCheck.valid) errors.push(amountCheck.error!);

    const qtyCheck = validatePositive(expense.quantity, 'Số lượng');
    if (!qtyCheck.valid) errors.push(qtyCheck.error!);

    const priceCheck = validateNonNegative(expense.unit_price, 'Đơn giá');
    if (!priceCheck.valid) errors.push(priceCheck.error!);

    return { errors, valid: errors.length === 0 };
}
