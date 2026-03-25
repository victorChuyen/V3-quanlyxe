import { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { User } from "@/shared/types/domain";

import { UserRole } from "@/shared/types/domain";
export type { UserRole };

interface AuthContextType {
    user: User | null;
    role: UserRole;
    userId: string | null;
    signOut: () => void;
    refreshAuth: () => Promise<void>;
    loading: boolean;
    isElectron: boolean;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    role: 'viewer',
    userId: null,
    signOut: () => { },
    refreshAuth: async () => { },
    loading: true,
    isElectron: false,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [userId, setUserId] = useState<string | null>(null);
    const [role, setRole] = useState<UserRole>('admin');  // ← DEV DEFAULT: ADMIN
    const [loading, setLoading] = useState(true);

    // Detect if running in Electron
    const isElectron = typeof window !== 'undefined' && !!(window as any).electronAPI;

    const initAuth = useCallback(async () => {
        setLoading(true);
        try {
            // In development mode, provide a default admin user only when explicitly enabled
            if (import.meta.env.MODE === 'development' && import.meta.env.VITE_DEV_AUTO_LOGIN === 'true') {
                setUserId('dev-admin');
                setRole('admin');
                setUser({
                    id: 'dev-admin',
                    email: 'admin@dev.local',
                    password_hash: '',
                    full_name: 'Development Admin',
                    role: 'admin',
                    status: 'active',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                });
                setLoading(false);
                return;
            }

            if (isElectron) {
                const sessionStr = localStorage.getItem('_fleetpro_session');
                if (sessionStr) {
                    try {
                        const session = JSON.parse(sessionStr);

                        // SESSION TTL CHECK: Expire after 8 hours
                        const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 hours
                        const loginAt = session.loginAt || 0;
                        if (Date.now() - loginAt > SESSION_MAX_AGE_MS) {
                            console.log('[Auth] Session expired (older than 8 hours). Clearing.');
                            localStorage.removeItem('_fleetpro_session');
                            setUser(null);
                            setUserId(null);
                            setRole('viewer');
                            setLoading(false);
                            return;
                        }

                        setUserId(session.userId);
                        setRole(session.role as UserRole);

                        // Fetch user details
                        const electronAPI = (window as any).electronAPI;
                        if (electronAPI?.auth?.getUser) {
                            const userRes = await electronAPI.auth.getUser(session.userId);
                            if (userRes.success && userRes.user) {
                                setUser(userRes.user);
                                // CRITICAL: Restore session in backend memory for RBAC
                                if (electronAPI.auth.saveSession) {
                                    await electronAPI.auth.saveSession(session.userId, session.role);
                                    console.log('[Auth] Backend session restored for:', session.userId, 'Role:', session.role);
                                }
                            }
                        }
                    } catch (error) {
                        console.error('[Auth] Failed to restore session:', error);
                    }
                } else {
                    // Clear state if no session string found
                    setUser(null);
                    setUserId(null);
                    setRole('viewer');
                }
            }
        } catch (error) {
            console.error('[Auth] Error initializing auth:', error);
        } finally {
            setLoading(false);
        }
    }, [isElectron]);

    useEffect(() => {
        initAuth();
    }, [initAuth]);

    const signOut = () => {
        localStorage.removeItem('_fleetpro_session');
        setUser(null);
        setUserId(null);
        setRole('viewer');

        if (isElectron && (window as any).electronAPI?.auth?.logout) {
            (window as any).electronAPI.auth.logout();
        }
    };

    const value: AuthContextType = {
        user,
        userId,
        role,
        signOut,
        refreshAuth: initAuth,
        loading,
        isElectron,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};
