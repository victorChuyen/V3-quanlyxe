import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, Cloud, Link2 } from "lucide-react";
import { googleSheetsService } from "@/services/googleSheetsService";

export function GDriveSettingsForm() {
    const { toast } = useToast();
    const [webappUrl, setWebappUrl] = useState(import.meta.env.VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL || "");
    const [spreadsheetUrl, setSpreadsheetUrl] = useState(import.meta.env.VITE_GOOGLE_SHEET_EDIT_URL || "");
    const [serviceAccountEmail, setServiceAccountEmail] = useState(localStorage.getItem('service_account_email') || "");
    const [editorToken, setEditorToken] = useState(import.meta.env.VITE_TENANT_EDITOR_TOKEN || "");
    const [lastHealth, setLastHealth] = useState<string>("");

    const isConfigured = useMemo(() => {
        return Boolean(webappUrl && spreadsheetUrl && serviceAccountEmail);
    }, [webappUrl, spreadsheetUrl, serviceAccountEmail]);

    const handleSaveCloudProfile = () => {
        localStorage.setItem('service_account_email', serviceAccountEmail);
        localStorage.setItem('sync_webapp_url', webappUrl);
        localStorage.setItem('sync_spreadsheet_url', spreadsheetUrl);
        localStorage.setItem('sync_editor_token_hint', editorToken ? 'configured' : 'missing');
        toast({ title: "Đã lưu cấu hình cloud", description: "Cấu hình đồng bộ online đã được lưu trên trình duyệt hiện tại." });
    };

    const handleCheckConnection = async () => {
        try {
            const tenantConfig = await googleSheetsService.fetchTenantConfig();
            if (tenantConfig?.status === 'ok') {
                setLastHealth(`Tenant OK: ${tenantConfig.tenant_id || 'n/a'} | App: ${tenantConfig.app_name || 'n/a'}`);
                toast({ title: "Kết nối online thành công", description: "Đã kết nối Apps Script + Google Sheets tenant." });
            } else {
                setLastHealth(`Lỗi tenant-config: ${tenantConfig?.message || 'unknown error'}`);
                toast({ title: "Kết nối online thất bại", description: tenantConfig?.message || 'Không lấy được tenant-config', variant: 'destructive' });
            }
        } catch (error: any) {
            setLastHealth(`Lỗi kết nối: ${error?.message || 'unknown'}`);
            toast({ title: "Lỗi kết nối", description: error?.message || 'Không thể kết nối backend', variant: 'destructive' });
        }
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Cloud className="w-5 h-5 text-blue-500" />
                        Cấu hình Online Cloud (Google Sheets)
                    </CardTitle>
                    <CardDescription>
                        Chế độ online chuẩn: Apps Script Webhook + Google Sheets + Service Account (thay cho OAuth Desktop/Electron).
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="webappUrl">Apps Script Webhook URL</Label>
                            <Input
                                id="webappUrl"
                                value={webappUrl}
                                onChange={(e) => setWebappUrl(e.target.value)}
                                placeholder="https://script.google.com/macros/s/.../exec"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="spreadsheetUrl">Google Sheet Edit URL</Label>
                            <Input
                                id="spreadsheetUrl"
                                value={spreadsheetUrl}
                                onChange={(e) => setSpreadsheetUrl(e.target.value)}
                                placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="serviceAccountEmail">Service Account Email</Label>
                            <Input
                                id="serviceAccountEmail"
                                value={serviceAccountEmail}
                                onChange={(e) => setServiceAccountEmail(e.target.value)}
                                placeholder="fleetpro-sync@project-id.iam.gserviceaccount.com"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="editorToken">Tenant Editor Token (tuỳ chọn cho mutation)</Label>
                            <Input
                                id="editorToken"
                                value={editorToken}
                                onChange={(e) => setEditorToken(e.target.value)}
                                placeholder="editor_tenant token"
                            />
                        </div>
                    </div>

                    <div className="pt-4 border-t">
                        <div className="space-y-4">
                            <div className="bg-blue-50 p-3 rounded-md border border-blue-200 text-sm text-blue-800">
                                <p className="font-semibold mb-1">Luồng online khuyến nghị (không dùng local OAuth desktop):</p>
                                <ol className="list-decimal pl-5 space-y-1">
                                    <li>Share quyền Editor cho Service Account vào Google Sheet nguồn/gốc.</li>
                                    <li>Set biến môi trường `VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL` + token role editor_tenant.</li>
                                    <li>Chạy seed/sync script để đồng bộ dữ liệu vận tải từ offline template sang online sheets.</li>
                                    <li>Chạy release-gate để kiểm tra isolation + RBAC trước khi go-live.</li>
                                </ol>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <Button onClick={handleSaveCloudProfile} variant="outline">
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Lưu hồ sơ cloud
                                </Button>
                                <Button onClick={handleCheckConnection} className="bg-blue-600 hover:bg-blue-700">
                                    <Link2 className="w-4 h-4 mr-2" />
                                    Kiểm tra kết nối tenant
                                </Button>
                            </div>

                            {lastHealth && (
                                <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                                    {lastHealth}
                                </div>
                            )}

                            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                                Trạng thái cấu hình: {isConfigured ? 'READY' : 'MISSING REQUIRED FIELDS'}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
