import { z } from 'zod';

/**
 * Validates amounts that must be strictly positive (e.g. weight, volume)
 */
export const strictlyPositiveNumberSchema = z.number()
  .positive({ message: 'Giá trị phải lớn hơn 0' });

/**
 * Validates amounts that can be zero but not negative (e.g. price, revenue, quantity)
 */
export const nonNegativeNumberSchema = z.number()
  .min(0, { message: 'Giá trị không được âm' });

/**
 * Validates year of manufacture (1990 to current_year + 1)
 */
export const manufacturingYearSchema = z.number()
  .int()
  .min(1990, { message: 'Năm sản xuất phải từ 1990 trở về sau' })
  .max(new Date().getFullYear() + 1, { message: 'Năm sản xuất không hợp lệ (quá xa tương lai)' });

/**
 * Validates Odometer readings (end >= start)
 */
export function validateOdometer(startOdo: number | null | undefined, endOdo: number | null | undefined): { isValid: boolean, error?: string } {
    if (startOdo == null || endOdo == null) return { isValid: true };
    
    if (startOdo < 0 || endOdo < 0) {
        return { isValid: false, error: 'Số ODO không được âm' };
    }

    if (endOdo < startOdo) {
        return { isValid: false, error: 'Số ODO kết thúc không được nhỏ hơn số ODO bắt đầu' };
    }

    return { isValid: true };
}

/**
 * Vietnamese License Plate format: 51A-123.45, 29C-012.34, 30H-1234, etc.
 * Supports both old format (XX-XXXX) and new format (XXA-XXX.XX)
 */
export const vietnamLicensePlateSchema = z.string()
  .regex(
    /^\d{2}[A-Z]\d?[-\s]?\d{3,4}\.?\d{0,2}$/,
    { message: 'Biển số xe không đúng định dạng Việt Nam (VD: 51A-123.45)' }
  );

/**
 * Vietnamese Phone Number: 09x, 03x, 07x, 08x, 05x (10 digits) or +84 prefix
 */
export const vietnamPhoneSchema = z.string()
  .regex(
    /^(\+84|0)(3[2-9]|5[2689]|7[06-9]|8[1-9]|9[0-9])\d{7}$/,
    { message: 'Số điện thoại không đúng định dạng Việt Nam (VD: 0912345678)' }
  );

/**
 * Validates stock quantity (must be non-negative integer)
 */
export const stockQuantitySchema = z.number()
  .int({ message: 'Số lượng phải là số nguyên' })
  .min(0, { message: 'Số lượng không được âm' });
