import { z } from 'zod';
import moment from 'moment';

const DATE_FORMAT = 'YYYY-MM-DD';
const MIN_DATE = '2000-01-01';
const MAX_DATE = '2030-12-31'; // Prevent future extremes

// Utility to check if string is valid YYYY-MM-DD
const isValidDateStr = (dateStr: string) => moment(dateStr, DATE_FORMAT, true).isValid();

/**
 * Validates a single date string (YYYY-MM-DD)
 */
export const dateStringSchema = z.string()
  .refine(isValidDateStr, { message: 'Định dạng ngày không hợp lệ (yêu cầu YYYY-MM-DD)' })
  .refine(val => moment(val).isSameOrAfter(MIN_DATE), { message: `Ngày không được trước ${MIN_DATE}` })
  .refine(val => moment(val).isSameOrBefore(MAX_DATE), { message: `Ngày không được sau ${MAX_DATE}` });

/**
 * Validates a date range where end >= start
 */
export function validateDateRange(start: string | null | undefined, end: string | null | undefined): { isValid: boolean, error?: string } {
    if (!start || !end) return { isValid: true }; // Only validate if both are provided

    if (!isValidDateStr(start) || !isValidDateStr(end)) {
        return { isValid: false, error: 'Định dạng ngày bắt đầu hoặc kết thúc không hợp lệ' };
    }

    if (moment(end).isBefore(moment(start))) {
        return { isValid: false, error: 'Ngày kết thúc không được trước ngày bắt đầu' };
    }

    return { isValid: true };
}

/**
 * Validates actual vs planned timestamps/dates
 */
export function validateActualVsPlanned(planned: string | null | undefined, actual: string | null | undefined): { isValid: boolean, error?: string } {
    if (!planned || !actual) return { isValid: true };

    // Instead we check actual_arrival >= actual_departure 
    if (moment(actual).isBefore(moment(planned))) {
        return { isValid: false, error: 'Thời gian kết thúc không được trước thời gian bắt đầu' };
    }

    return { isValid: true };
}
