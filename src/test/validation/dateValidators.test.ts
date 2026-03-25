import { describe, it, expect } from 'vitest';
import { dateStringSchema, validateDateRange, validateActualVsPlanned } from '../../domain/validators/dateValidators';

describe('Date Validators', () => {
    describe('dateStringSchema', () => {
        it('should pass valid dates', () => {
            expect(() => dateStringSchema.parse('2026-05-10')).not.toThrow();
            expect(() => dateStringSchema.parse('2000-01-01')).not.toThrow();
            expect(() => dateStringSchema.parse('2030-12-31')).not.toThrow();
        });

        it('should fail invalid formats', () => {
            expect(() => dateStringSchema.parse('2026/05/10')).toThrow(/Định dạng ngày không hợp lệ/);
            expect(() => dateStringSchema.parse('10-05-2026')).toThrow(/Định dạng ngày không hợp lệ/);
            expect(() => dateStringSchema.parse('random_string')).toThrow(/Định dạng ngày không hợp lệ/);
        });

        it('should fail dates out of logical bounds', () => {
            expect(() => dateStringSchema.parse('1999-12-31')).toThrow(/Ngày không được trước/);
            expect(() => dateStringSchema.parse('2031-01-01')).toThrow(/Ngày không được sau/);
        });
    });

    describe('validateDateRange', () => {
        it('should pass when end date is after or equal to start date', () => {
            expect(validateDateRange('2026-05-10', '2026-05-11').isValid).toBe(true);
            expect(validateDateRange('2026-05-10', '2026-05-10').isValid).toBe(true);
        });

        it('should fail when end date is before start date', () => {
            const result = validateDateRange('2026-05-10', '2026-05-09');
            expect(result.isValid).toBe(false);
            expect(result.error).toMatch(/Ngày kết thúc không được trước ngày bắt đầu/);
        });

        it('should pass if one or both dates are missing', () => {
            expect(validateDateRange(null, '2026-05-10').isValid).toBe(true);
            expect(validateDateRange('2026-05-10', undefined).isValid).toBe(true);
            expect(validateDateRange(null, null).isValid).toBe(true);
        });
    });

    describe('validateActualVsPlanned', () => {
        it('should pass when actual is after planned', () => {
            expect(validateActualVsPlanned('2026-05-10T10:00:00', '2026-05-10T11:00:00').isValid).toBe(true);
        });

        it('should fail when actual is before planned', () => {
            const result = validateActualVsPlanned('2026-05-10T10:00:00', '2026-05-10T09:00:00');
            expect(result.isValid).toBe(false);
            expect(result.error).toMatch(/Thời gian kết thúc không được trước thời gian bắt đầu/);
        });
    });
});
