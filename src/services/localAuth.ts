// Local type definitions for Auth
interface User {
    id: string;
    email?: string;
    created_at: string;
    app_metadata: { [key: string]: any };
    user_metadata: { [key: string]: any };
    aud: string;
    role?: string;
}

interface Session {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    token_type: string;
    user: User;
    loginAt?: number;
}

const LOCAL_STORAGE_KEY = "fleetpro_local_session";

// Call electron IPC to verify password against database
async function verifyPasswordWithDatabase(email: string, password: string): Promise<{ success: boolean; user?: any; error?: string }> {
    try {
        const ipcRenderer = (window as any).ipcRenderer;
        if (!ipcRenderer) {
            return { success: false, error: "Không thể kết nối dịch vụ xác thực" };
        }

        const result = await ipcRenderer.invoke('auth:verify-user', { email, password });
        return result;
    } catch (error) {
        return { success: false, error: String(error) };
    }
}

// Call electron IPC to create new user
async function createUserInDatabase(email: string, password: string, fullName: string): Promise<{ success: boolean; user?: any; error?: string }> {
    try {
        const ipcRenderer = (window as any).ipcRenderer;
        if (!ipcRenderer) {
            return { success: false, error: "Không thể kết nối dịch vụ xác thực" };
        }

        const result = await ipcRenderer.invoke('auth:create-user', { email, password, fullName });
        return result;
    } catch (error) {
        return { success: false, error: String(error) };
    }
}

export const localAuthService = {
    async signIn(email: string, password: string): Promise<{ data: { session: Session | null }; error: any }> {
        try {
            // Verify user in database
            const result = await verifyPasswordWithDatabase(email, password);

            if (!result.success) {
                return {
                    data: { session: null },
                    error: result.error || "Email hoặc mật khẩu không đúng"
                };
            }

            const dbUser = result.user;

            const user: User = {
                id: dbUser.id,
                email: dbUser.email,
                created_at: dbUser.created_at,
                aud: "authenticated",
                role: "authenticated",
                app_metadata: { provider: "email", user_role: dbUser.role },
                user_metadata: { full_name: dbUser.full_name },
                identities: [],
                factor_id: "",
                updated_at: dbUser.updated_at,
            } as unknown as User;

            const session: Session = {
                access_token: dbUser.id,
                token_type: "local",
                user: user,
                loginAt: Date.now()
            };

            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(session));

            return { data: { session }, error: null };
        } catch (error) {
            const message = error instanceof Error ? error.message : "Xác thực thất bại";
            return { data: { session: null }, error: message };
        }
    },

    async signUp(email: string, password: string, FullName: string): Promise<{ data: { session: Session | null; user: User | null }; error: any }> {
        try {
            // Create user in database
            const result = await createUserInDatabase(email, password, FullName);

            if (!result.success) {
                return {
                    data: { session: null, user: null },
                    error: result.error || "Tạo tài khoản thất bại"
                };
            }

            const dbUser = result.user;

            const user: User = {
                id: dbUser.id,
                email: dbUser.email,
                created_at: dbUser.created_at,
                aud: "authenticated",
                role: "authenticated",
                app_metadata: { provider: "email", user_role: dbUser.role },
                user_metadata: { full_name: dbUser.full_name },
                identities: [],
                factor_id: "",
                updated_at: dbUser.updated_at,
            } as unknown as User;

            const session: Session = {
                access_token: dbUser.id,
                token_type: "local",
                user: user,
                loginAt: Date.now()
            };

            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(session));

            return { data: { session, user }, error: null };
        } catch (error) {
            const message = error instanceof Error ? error.message : "Đăng ký thất bại";
            return { data: { session: null, user: null }, error: message };
        }
    },

    async signOut(): Promise<{ error: any }> {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        return { error: null };
    },

    async getSession(): Promise<{ data: { session: Session | null }; error: any }> {
        const json = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!json) {
            return { data: { session: null }, error: null };
        }
        try {
            const session = JSON.parse(json) as Session;
            return { data: { session }, error: null };
        } catch {
            return { data: { session: null }, error: null };
        }
    },
};
