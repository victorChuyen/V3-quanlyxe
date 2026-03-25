import { describe, it, expect } from 'vitest';
import { strictlyPositiveNumberSchema, nonNegativeNumberSchema, manufacturingYearSchema, validateOdometer } from '../../domain/validators/metricValidators';

describe('Metric Validators', () => {
    describe('strictlyPositiveNumberSchema', () => {
        it('should pass positive numbers', () => {
            expect(() => strictlyPositiveNumberSchema.parse(10)).not.toThrow();
            expect(() => strictlyPositiveNumberSchema.parse(0.1)).not.toThrow();
        });

        it('should fail zero or negative numbers', () => {
            expect(() => strictlyPositiveNumberSchema.parse(0)).toThrow(/phải lớn hơn 0/);
            expect(() => strictlyPositiveNumberSchema.parse(-5)).toThrow(/phải lớn hơn 0/);
        });
    });

    describe('nonNegativeNumberSchema', () => {
        it('should pass zero and positive numbers', () => {
            expect(() => nonNegativeNumberSchema.parse(0)).not.toThrow();
            expect(() => nonNegativeNumberSchema.parse(100)).not.toThrow();
        });

        it('should fail negative numbers', () => {
            expect(() => nonNegativeNumberSchema.parse(-1)).toThrow(/không được âm/);
        });
    });

    describe('manufacturingYearSchema', () => {
        it('should pass valid years', () => {
            expect(() => manufacturingYearSchema.parse(1990)).not.toThrow();
            expect(() => manufacturingYearSchema.parse(2025)).not.toThrow();
        });

        it('should fail invalid years', () => {
            expect(() => manufacturingYearSchema.parse(1989)).toThrow(/phải từ 1990 trở về sau/);
            const futureYear = new Date().getFullYear() + 2;
            expect(() => manufacturingYearSchema.parse(futureYear)).toThrow(/không hợp lệ/);
        });
    });

    describe('validateOdometer', () => {
        it('should pass valid odometer logic', () => {
            expect(validateOdometer(1000, 1050).isValid).toBe(true);
            expect(validateOdometer(2000, 2000).isValid).toBe(true);
            expect(validateOdometer(null, null).isValid).toBe(true);
            expect(validateOdometer(1000, null).isValid).toBe(true);
        });

        it('should fail if odometer is negative', () => {
            const result = validateOdometer(-10, 10);
            expect(result.isValid).toBe(false);
            expect(result.error).toMatch(/không được âm/);
        });

        it('should fail if end odometer is less than start', () => {
            const result = validateOdometer(2000, 1999);
            expect(result.isValid).toBe(false);
            expect(result.error).toMatch(/không được nhỏ hơn số ODO bắt đầu/);
        });
    });
});
