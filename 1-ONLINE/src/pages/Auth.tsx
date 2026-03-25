import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Truck, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function Auth() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { refreshAuth } = useAuth();
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState("admin@savaco.com");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const isElectron = typeof window !== 'undefined' && !!(window as any).electronAPI;

    // Redirect if already logged in
    useEffect(() => {
        const session = localStorage.getItem('_fleetpro_session');
        if (session) {
            navigate("/");
        }
    }, [navigate]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // Dev mode auto-login enabled
            if (import.meta.env.VITE_DEV_AUTO_LOGIN === 'true') {
                // CRITICAL: Refresh AuthContext state before navigating
                await refreshAuth();

                toast({
                    title: "Đăng nhập thành công (Dev Mode)",
                    description: "Chào mừng Development Admin!",
                });

                // Redirect to dashboard
                navigate("/");
                return;
            }

            // Electron/offline mode
            if (!isElectron) {
                throw new Error('Ứng dụng này chỉ hoạt động ở chế độ Electron (offline)');
            }

            const electronAPI = (window as any).electronAPI;
            if (!electronAPI) {
                throw new Error('Không thể kết nối Electron API');
            }

            const result = await electronAPI.auth.login(email, password);

            if (!result.success) {
                throw new Error(result.error || 'Đăng nhập thất bại');
            }

            // Save session to localStorage with login timestamp for TTL
            localStorage.setItem('_fleetpro_session', JSON.stringify({
                userId: result.user.id,
                role: result.user.role,
                loginAt: Date.now(),
            }));

            // CRITICAL: Refresh AuthContext state before navigating
            await refreshAuth();

            toast({
                title: "Đăng nhập thành công",
                description: `Chào mừng ${result.user.full_name}!`,
            });

            // Redirect to dashboard
            navigate("/");
        } catch (error) {
            const message = error instanceof Error ? error.message : "Đã xảy ra lỗi";
            toast({
                title: "Đăng nhập thất bại",
                description: message,
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-50 p-4">
            <Card className="w-full max-w-md shadow-lg">
                <CardHeader className="text-center space-y-1">
                    <div className="flex justify-center mb-4">
                        <div className="bg-primary/10 p-3 rounded-full">
                            <Truck className="w-10 h-10 text-primary" />
                        </div>
                    </div>
                    <CardTitle className="text-xl font-bold text-primary">Công ty cổ phần Sao Vàng</CardTitle>
                    <CardDescription>
                        Hệ thống quản lý đội xe chuyên nghiệp
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div className="bg-blue-50 border border-blue-200 rounded p-3 text-sm text-blue-700">
                            <p className="font-semibold mb-1">⏱️ Tài khoản Demo Admin</p>
                            <p>Email: admin@savaco.com</p>
                            <p>Mật khẩu: Admin@123</p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="admin@savaco.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password">Mật khẩu</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="Nhập mật khẩu"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>

                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                        </Button>

                        <div className="text-xs text-gray-500 text-center mt-4">
                            <p>🔒 Ứng dụng Offline 100% - Dữ liệu lưu trên máy</p>
                            <p>📁 Electron Mode Active</p>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
