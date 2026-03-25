import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, Cloud, Link2, Unlink } from "lucide-react";

export function GDriveSettingsForm() {
    const { toast } = useToast();
    const [clientId, setClientId] = useState("");
    const [clientSecret, setClientSecret] = useState("");
    const [folderId, setFolderId] = useState("");
    const [isConnected, setIsConnected] = useState(false);
    const [authCode, setAuthCode] = useState("");
    const [isAuthenticating, setIsAuthenticating] = useState(false);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            // @ts-ignore
            const res = await window.electronAPI.gdrive.getStatus();
            if (res.success) {
                setClientId(res.data.clientId);
                setClientSecret(res.data.clientSecret);
                setFolderId(res.data.folderId);
                setIsConnected(res.data.isConnected);
            }
        } catch (error) {
            console.error("Failed to load GDrive settings:", error);
        }
    };

    const handleGetAuthUrl = async () => {
        if (!clientId || !clientSecret) {
            toast({ title: "Thiếu thông tin", description: "Vui lòng nhập Client ID và Client Secret trước.", variant: "destructive" });
            return;
        }

        try {
            // @ts-ignore
            const res = await window.electronAPI.gdrive.getAuthUrl(clientId, clientSecret);
            if (res.success && res.url) {
                // @ts-ignore
                window.electronAPI.openExternal(res.url); // Requires an exposed method, or we just tell the user in a prompt.
                setIsAuthenticating(true);
                toast({ title: "Đang mở trình duyệt", description: "Hãy đăng nhập và copy mã (code) dán vào đây." });
                // We will fall back to showing the link if openExternal is not available
                console.log("Auth URL:", res.url);
            } else {
                toast({ title: "Lỗi", description: res.error, variant: "destructive" });
            }
        } catch (error: any) {
            toast({ title: "Lỗi", description: error.message, variant: "destructive" });
        }
    };

    const handleAuthenticate = async () => {
        if (!authCode) {
            toast({ title: "Thiếu mã xác thực", description: "Vui lòng nhập mã code từ Google.", variant: "destructive" });
            return;
        }

        try {
            // @ts-ignore
            const res = await window.electronAPI.gdrive.authenticate(authCode, clientId, clientSecret);
            if (res.success) {
                setIsConnected(true);
                setIsAuthenticating(false);
                setAuthCode("");
                toast({ title: "Thành công", description: "Đã liên kết Google Drive thành công!" });
            } else {
                toast({ title: "Lỗi kết nối", description: res.error, variant: "destructive" });
            }
        } catch (error: any) {
            toast({ title: "Lỗi kết nối", description: error.message, variant: "destructive" });
        }
    };

    const handleSaveFolderId = async () => {
        try {
            // @ts-ignore
            const res = await window.electronAPI.gdrive.saveFolderId(folderId);
            if (res.success) {
                toast({ title: "Thành công", description: "Đã lưu thông tin thư mục" });
            }
        } catch (error: any) {
            toast({ title: "Lỗi lưu thư mục", description: error.message, variant: "destructive" });
        }
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Cloud className="w-5 h-5 text-blue-500" />
                        Đồng bộ Google Drive
                    </CardTitle>
                    <CardDescription>
                        Thiết lập đồng bộ file sao lưu tự động lên Google Drive.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="clientId">Google OAuth Client ID</Label>
                            <Input
                                id="clientId"
                                value={clientId}
                                onChange={(e) => setClientId(e.target.value)}
                                placeholder="Nhập Client ID..."
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="clientSecret">Google OAuth Client Secret</Label>
                            <Input
                                id="clientSecret"
                                type="password"
                                value={clientSecret}
                                onChange={(e) => setClientSecret(e.target.value)}
                                placeholder="Nhập Client Secret..."
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="folderId">ID Thư mục Google Drive lưu trữ</Label>
                            <div className="flex gap-2">
                                <Input
                                    id="folderId"
                                    value={folderId}
                                    onChange={(e) => setFolderId(e.target.value)}
                                    placeholder="Ví dụ: 1aB2c3D4e5F6g7..."
                                />
                                <Button onClick={handleSaveFolderId} variant="outline">Lưu Thư mục</Button>
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 border-t">
                        {isConnected ? (
                            <div className="flex flex-col gap-4">
                                <div className="flex items-center gap-2 text-green-600 font-semibold bg-green-50 p-3 rounded-md border border-green-200">
                                    <CheckCircle className="w-5 h-5" />
                                    Đã kết nối tài khoản Google Drive thành công! Hệ thống sẽ tự động upload bản sao lưu.
                                </div>
                                <Button variant="destructive" onClick={() => setIsConnected(false)}>
                                    <Unlink className="w-4 h-4 mr-2" />
                                    Ngắt kết nối
                                </Button>
                            </div>
                        ) : (
                                <div className="space-y-4">
                                    <div className="bg-amber-50 p-3 rounded-md border border-amber-200">
                                        <p className="text-sm text-amber-800">
                                            <span className="font-semibold block mb-1">⚠️ Lưu ý Quan Trọng: Lỗi 401 (invalid_client)</span>
                                            Khi tạo OAuth 2.0 Client ID trên Google Cloud Console, bạn <strong>bắt buộc phải chọn loại ứng dụng là "Desktop app" (Ứng dụng cho máy tính để bàn)</strong>.
                                            Nếu bạn chọn "Ứng dụng web" (Web application), nền tảng sẽ chặn URL và báo lỗi 401.
                                        </p>
                                    </div>

                                    {!isAuthenticating ? (
                                        <Button onClick={handleGetAuthUrl} className="w-full bg-blue-600 hover:bg-blue-700">
                                            <Link2 className="w-4 h-4 mr-2" />
                                            1. Đăng nhập và Kết nối Google
                                        </Button>
                                    ) : (
                                        <div className="space-y-4 bg-blue-50 p-4 border border-blue-200 rounded-md">
                                        <div>
                                            <Label className="text-blue-900">2. Nhập Mã Xác thực (Google Authorization Code)</Label>
                                            <p className="text-sm text-blue-700 mb-2">
                                                Một trình duyệt / liên kết vừa được mở. Hãy cấp quyền và copy mã xác thực từ Google dán vào đây:
                                            </p>
                                            <div className="flex gap-2">
                                                <Input
                                                    value={authCode}
                                                    onChange={(e) => setAuthCode(e.target.value)}
                                                    placeholder="Dán mã code vào đây..."
                                                />
                                                <Button onClick={handleAuthenticate} className="shrink-0 bg-green-600 hover:bg-green-700">Xác nhận Kết nối</Button>
                                            </div>
                                        </div>
                                        <Button variant="ghost" size="sm" onClick={() => setIsAuthenticating(false)}>Hủy bỏ</Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
