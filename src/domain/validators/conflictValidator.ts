/**
 * CONFLICT VALIDATOR
 * Check vehicle/driver availability for scheduling
 * Prevents double-booking
 */
import type Database from 'better-sqlite3';

export interface ConflictCheckResult {
    hasConflict: boolean;
    conflictDetails?: string;
    conflictingTripCode?: string;
}

/**
 * Check if a vehicle is already assigned to another active trip
 * during the given date range
 */
export function checkVehicleConflict(
    db: Database.Database,
    vehicleId: string,
    departureDate: string,
    arrivalDate: string | null | undefined,
    excludeTripId?: string
): ConflictCheckResult {
    const effectiveArrival = arrivalDate || departureDate;

    let query = `
    SELECT trip_code, departure_date, planned_arrival_date, status
    FROM trips
    WHERE vehicle_id = ?
      AND is_deleted = 0
      AND status IN ('confirmed', 'dispatched', 'in_progress')
      AND departure_date <= ?
      AND COALESCE(planned_arrival_date, departure_date) >= ?
  `;
    const params: (string | undefined)[] = [vehicleId, effectiveArrival, departureDate];

    if (excludeTripId) {
        query += ' AND id != ?';
        params.push(excludeTripId);
    }

    const conflict = db.prepare(query).get(...params) as { trip_code: string; departure_date: string; planned_arrival_date: string; status: string } | undefined;

    if (conflict) {
        return {
            hasConflict: true,
            conflictDetails: `Xe đã được gán cho chuyến ${conflict.trip_code} (${conflict.departure_date} → ${conflict.planned_arrival_date || conflict.departure_date}, trạng thái: ${conflict.status})`,
            conflictingTripCode: conflict.trip_code,
        };
    }
    return { hasConflict: false };
}

/**
 * Check if a driver is already assigned to another active trip
 * during the given date range
 */
export function checkDriverConflict(
    db: Database.Database,
    driverId: string,
    departureDate: string,
    arrivalDate: string | null | undefined,
    excludeTripId?: string
): ConflictCheckResult {
    const effectiveArrival = arrivalDate || departureDate;

    let query = `
    SELECT trip_code, departure_date, planned_arrival_date, status
    FROM trips
    WHERE driver_id = ?
      AND is_deleted = 0
      AND status IN ('confirmed', 'dispatched', 'in_progress')
      AND departure_date <= ?
      AND COALESCE(planned_arrival_date, departure_date) >= ?
  `;
    const params: (string | undefined)[] = [driverId, effectiveArrival, departureDate];

    if (excludeTripId) {
        query += ' AND id != ?';
        params.push(excludeTripId);
    }

    const conflict = db.prepare(query).get(...params) as { trip_code: string; departure_date: string; planned_arrival_date: string; status: string } | undefined;

    if (conflict) {
        return {
            hasConflict: true,
            conflictDetails: `Tài xế đã được gán cho chuyến ${conflict.trip_code} (${conflict.departure_date} → ${conflict.planned_arrival_date || conflict.departure_date}, trạng thái: ${conflict.status})`,
            conflictingTripCode: conflict.trip_code,
        };
    }
    return { hasConflict: false };
}

/**
 * Check both vehicle and driver conflicts at once
 */
export function checkScheduleConflicts(
    db: Database.Database,
    vehicleId: string,
    driverId: string,
    departureDate: string,
    arrivalDate: string | null | undefined,
    excludeTripId?: string
): { vehicleConflict: ConflictCheckResult; driverConflict: ConflictCheckResult; hasAnyConflict: boolean } {
    const vehicleConflict = checkVehicleConflict(db, vehicleId, departureDate, arrivalDate, excludeTripId);
    const driverConflict = checkDriverConflict(db, driverId, departureDate, arrivalDate, excludeTripId);
    return {
        vehicleConflict,
        driverConflict,
        hasAnyConflict: vehicleConflict.hasConflict || driverConflict.hasConflict,
    };
}
