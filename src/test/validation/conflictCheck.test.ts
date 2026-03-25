import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TripService } from '../../offline-db/services/TripService';
import { RepositoryFactory } from '../../offline-db/repositories/RepositoryFactory';

// Mock validateDateRange, validateOdometer to bypass pure validation rules
vi.mock('../../domain/validators/dateValidators', () => ({
  validateDateRange: vi.fn(() => ({ isValid: true })),
  validateActualVsPlanned: vi.fn(() => ({ isValid: true })),
}));
vi.mock('../../domain/validators/metricValidators', () => ({
  validateOdometer: vi.fn(() => ({ isValid: true })),
}));

describe('Trip Conflict Checks', () => {
    let mockFindOverlappingTrips: any;
    
    beforeEach(() => {
        vi.clearAllMocks();
        
        // Setup mock repository method
        mockFindOverlappingTrips = vi.fn();

        // Spy on RepositoryFactory.getInstance
        vi.spyOn(RepositoryFactory, 'getInstance').mockReturnValue({
            trips: {
                findOverlappingTrips: mockFindOverlappingTrips,
                create: vi.fn((trip) => ({ id: 'new-id', ...trip })),
                update: vi.fn((id, trip) => ({ id, ...trip })),
                findById: vi.fn((id) => ({ 
                    id, 
                    status: 'draft',
                    vehicle_id: 'v1',
                    driver_id: 'd1', 
                    departure_date: '2026-05-10', 
                    planned_arrival_date: '2026-05-12' 
                })),
                findAll: vi.fn(() => []), // For generateTripCode
            },
            vehicles: {
                findById: vi.fn(() => ({ id: 'v1', status: 'active', license_plate: '51C-12345' }))
            },
            drivers: {
                findById: vi.fn(() => ({ id: 'd1', status: 'active', full_name: 'Nguyen Van A' }))
            }
        } as any);
    });

    describe('Trip Creation Constraints', () => {
        it('should allow creation if no conflicts exist', () => {
            mockFindOverlappingTrips.mockReturnValue([]);
            
            expect(() => TripService.create({
                vehicle_id: 'v1',
                driver_id: 'd1',
                departure_date: '2026-05-10',
                planned_arrival_date: '2026-05-12',
                status: 'confirmed'
            } as any)).not.toThrow();
            
            expect(mockFindOverlappingTrips).toHaveBeenCalledWith('v1', 'd1', '2026-05-10', '2026-05-12', undefined);
        });

        it('should block creation if vehicle is booked for another trip', () => {
            mockFindOverlappingTrips.mockReturnValue([{
                id: 't2',
                trip_code: 'TRIP-002',
                vehicle_id: 'v1',
                driver_id: 'd2',
                departure_date: '2026-05-11'
            }]);
            
            expect(() => TripService.create({
                vehicle_id: 'v1',
                driver_id: 'd1',
                departure_date: '2026-05-10',
                planned_arrival_date: '2026-05-12',
                status: 'confirmed'
            } as any)).toThrow(/Xe đã được phân công chuyến TRIP-002/);
        });

        it('should block creation if driver is booked for another trip', () => {
            mockFindOverlappingTrips.mockReturnValue([{
                id: 't2',
                trip_code: 'TRIP-002',
                vehicle_id: 'v2',
                driver_id: 'd1',
                departure_date: '2026-05-11'
            }]);
            
            expect(() => TripService.create({
                vehicle_id: 'v1',
                driver_id: 'd1',
                departure_date: '2026-05-10',
                planned_arrival_date: '2026-05-12',
                status: 'confirmed'
            } as any)).toThrow(/Tài xế đã được phân công chuyến TRIP-002/);
        });
    });

    describe('Trip Update Constraints', () => {
        it('should allow promotion from draft to confirmed without conflicts', () => {
             mockFindOverlappingTrips.mockReturnValue([]);
             
             expect(() => TripService.update('t1', {
                 status: 'confirmed'
             })).not.toThrow();
        });

        it('should block promotion from draft to confirmed if conflicts exist', () => {
             mockFindOverlappingTrips.mockReturnValue([{
                 id: 't2',
                 trip_code: 'TRIP-002',
                 vehicle_id: 'v1',
                 driver_id: 'd1',
                 departure_date: '2026-05-11'
             }]);
             
             expect(() => TripService.update('t1', {
                 status: 'confirmed'
             })).toThrow(/Xe đã được phân công chuyến TRIP-002/);
             
             // Check that exclusion of current trip ID is passed
             expect(mockFindOverlappingTrips).toHaveBeenCalledWith('v1', 'd1', '2026-05-10', '2026-05-12', 't1');
        });
    });
});
