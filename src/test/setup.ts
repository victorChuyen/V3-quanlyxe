import '@testing-library/jest-dom';

// Polyfill missing DOM APIs in jsdom
beforeAll(() => {
    // ResizeObserver
    global.ResizeObserver = class ResizeObserver {
        observe() { }
        unobserve() { }
        disconnect() { }
    };

    // PointerEvent
    if (typeof window !== 'undefined' && !window.PointerEvent) {
        class PointerEvent extends MouseEvent {
            pointerId: number;
            width: number;
            height: number;
            pressure: number;
            tiltX: number;
            tiltY: number;
            pointerType: string;
            isPrimary: boolean;

            constructor(type: string, params: PointerEventInit = {}) {
                super(type, params);
                this.pointerId = params.pointerId || 1;
                this.width = params.width || 1;
                this.height = params.height || 1;
                this.pressure = params.pressure || 0;
                this.tiltX = params.tiltX || 0;
                this.tiltY = params.tiltY || 0;
                this.pointerType = params.pointerType || 'mouse';
                this.isPrimary = params.isPrimary || true;
            }
        }
        (window as any).PointerEvent = PointerEvent as any;
    }

    // window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation(query => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: vi.fn(), // deprecated
            removeListener: vi.fn(), // deprecated
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            dispatchEvent: vi.fn(),
        })),
    });

    // Mock HTMLFormElement submit to prevent warnings
    HTMLFormElement.prototype.requestSubmit = function () {
        if (this.onsubmit) {
            (this as any).onsubmit({ preventDefault: () => { } } as Event);
        }
    };
});
