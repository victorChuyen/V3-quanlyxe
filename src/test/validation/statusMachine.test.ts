import { describe, it, expect } from 'vitest';
import { 
    canTransition, 
    getAllowedTransitions, 
    validateTransition, 
    isTerminal, 
    isEditable, 
    isFinanciallyLocked,
    canTransitionExpense,
    canTransitionMaintenance
} from '../../domain/workflow/statusMachine';

describe('Status Machine', () => {
    describe('Trip Transitions', () => {
        it('should allow forward-only progress', () => {
            expect(canTransition('draft', 'confirmed')).toBe(true);
            expect(canTransition('confirmed', 'dispatched')).toBe(true);
            expect(canTransition('dispatched', 'in_progress')).toBe(true);
            expect(canTransition('in_progress', 'completed')).toBe(true);
            expect(canTransition('completed', 'closed')).toBe(true);
        });

        it('should allow cancellation from active states', () => {
            expect(canTransition('draft', 'cancelled')).toBe(true);
            expect(canTransition('confirmed', 'cancelled')).toBe(true);
            expect(canTransition('in_progress', 'cancelled')).toBe(true);
        });

        it('should block moving backwards or modifying closed/cancelled terminal states', () => {
            expect(canTransition('completed', 'draft')).toBe(false);
            expect(canTransition('in_progress', 'draft')).toBe(false);
            expect(canTransition('closed', 'completed')).toBe(false); // terminal
            expect(canTransition('cancelled', 'draft')).toBe(false); // terminal
        });

        it('validateTransition should throw appropriately', () => {
            expect(() => validateTransition('draft', 'confirmed')).not.toThrow();
            expect(() => validateTransition('closed', 'draft')).toThrow(/Không thể chuyển/);
        });
    });

    describe('Expense Transitions', () => {
        it('should allow confirming or cancelling drafts', () => {
            expect(canTransitionExpense('draft', 'confirmed')).toBe(true);
            expect(canTransitionExpense('draft', 'cancelled')).toBe(true);
        });

        it('should block changes from confirmed/cancelled terminal states', () => {
            expect(canTransitionExpense('confirmed', 'draft')).toBe(false);
            expect(canTransitionExpense('cancelled', 'draft')).toBe(false);
            expect(canTransitionExpense('confirmed', 'cancelled')).toBe(false);
        });
    });

    describe('Maintenance Transitions', () => {
         it('should progress properly', () => {
            expect(canTransitionMaintenance('scheduled', 'in_progress')).toBe(true);
            expect(canTransitionMaintenance('in_progress', 'completed')).toBe(true);
        });

        it('should block terminal manipulations', () => {
            expect(canTransitionMaintenance('completed', 'in_progress')).toBe(false);
            expect(canTransitionMaintenance('cancelled', 'scheduled')).toBe(false);
        });
    });
});
