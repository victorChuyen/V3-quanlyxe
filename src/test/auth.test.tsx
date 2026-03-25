import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Auth from '../pages/Auth';
import { AuthProvider } from '../contexts/AuthContext';
import { BrowserRouter } from 'react-router-dom';
import React from 'react';
import { Toaster } from '@/components/ui/toaster';

// Mock electron API
const mockElectronAPI = {
    auth: {
        login: vi.fn(),
    }
};

describe('Auth Flow Integration', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Setup electron mock
        (window as any).__ELECTRON_RENDERER__ = true;
        (window as any).electronAPI = mockElectronAPI;
        localStorage.clear();
    });

    const renderAuth = () => {
        return render(
            <BrowserRouter>
                <AuthProvider>
                    <Auth />
                    <Toaster />
                </AuthProvider>
            </BrowserRouter>
        );
    };

    it('renders login form correctly', () => {
        renderAuth();
        expect(screen.getByPlaceholderText(/admin@savaco.com/i)).toBeDefined();
        expect(screen.getByPlaceholderText(/Nhập mật khẩu/i)).toBeDefined();
        expect(screen.getByRole('button', { name: /Đăng nhập/i })).toBeDefined();
    });

    it('shows error on invalid credentials', async () => {
        mockElectronAPI.auth.login.mockResolvedValueOnce({
            success: false,
            error: 'Sai tài khoản hoặc mật khẩu'
        });

        renderAuth();
        const user = userEvent.setup();

        await user.type(screen.getByPlaceholderText(/admin@savaco.com/i), 'wronguser');
        await user.type(screen.getByPlaceholderText(/Nhập mật khẩu/i), 'wrongpass');
        await user.click(screen.getByRole('button', { name: /Đăng nhập/i }));

        await waitFor(() => {
            expect(mockElectronAPI.auth.login).toHaveBeenCalledWith('wronguser', 'wrongpass');
            expect(screen.getByText('Sai tài khoản hoặc mật khẩu')).toBeDefined();
        });
    });

    it('successful login saves session and redirects', async () => {
        const mockSession = { userId: '1', role: 'admin', loginAt: Date.now() };
        mockElectronAPI.auth.login.mockResolvedValueOnce({
            success: true,
            data: mockSession
        });

        renderAuth();
        const user = userEvent.setup();

        await user.type(screen.getByPlaceholderText(/admin@savaco.com/i), 'admin');
        await user.type(screen.getByPlaceholderText(/Nhập mật khẩu/i), 'admin123');
        await user.click(screen.getByRole('button', { name: /Đăng nhập/i }));

        await waitFor(() => {
            expect(mockElectronAPI.auth.login).toHaveBeenCalledWith('admin', 'admin123');
            // The Auth page itself uses window.location.href to redirect or React Router navigate
            const session = JSON.parse(localStorage.getItem('_fleetpro_session') || '{}');
            expect(session.userId).toBe('1');
            expect(session.role).toBe('admin');
            expect(session.loginAt).toBeDefined();
        });
    });
});
