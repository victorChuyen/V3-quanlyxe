import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, Cloud, Link2 } from "lucide-react";

export function GDriveSettingsForm() {
    const { toast } = useToast();
    const [webappUrl, setWebappUrl] = useState(localStorage.getItem('sync_webapp_url') || '');
    const [spreadsheetUrl, setSpreadsheetUrl] = useState(localStorage.getItem('sync_spreadsheet_url') || '');
    const [serviceAccountEmail, setServiceAccountEmail] = useState(localStorage.getItem('service_account_email') || '');
    const [editorToken, setEditorToken] = useState(localStorage.getItem('sync_editor_token') || '');

    const isConfigured = useMemo(() => {
        return Boolean(webappUrl && spreadsheetUrl && serviceAccountEmail);
    }, [webappUrl, spreadsheetUrl, serviceAccountEmail]);

    const handleSaveCloudProfile = () => {
        localStorage.setItem('service_account_email', serviceAccountEmail);
        localStorage.setItem('sync_webapp_url', webappUrl);
        localStorage.setItem('sync_spreadsheet_url', spreadsheetUrl);
        localStorage.setItem('sync_editor_token', editorToken);
        toast({ title: "Đã lưu cấu hình cloud", description: "Cấu hình online đã được lưu trên trình duyệt hiện tại." });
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
                        Luồng online-first: Apps Script Webhook + Google Sheets + Service Account.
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
                            <Label htmlFor="editorToken">Tenant Editor Token (tuỳ chọn)</Label>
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
                                <p className="font-semibold mb-1">Hướng dẫn online chuẩn:</p>
                                <ol className="list-decimal pl-5 space-y-1">
                                    <li>Share quyền Editor cho Service Account vào Google Sheet.</li>
                                    <li>Cấu hình Webhook URL và Spreadsheet URL ở trên.</li>
                                    <li>Lưu cấu hình, sau đó chạy sync service-account để đẩy dữ liệu.</li>
                                    <li>Sử dụng token editor_tenant cho các tác vụ chỉnh sửa dữ liệu online.</li>
                                </ol>
                            </div>
                            <Button onClick={handleSaveCloudProfile} className="w-full bg-blue-600 hover:bg-blue-700">
                                <Link2 className="w-4 h-4 mr-2" />
                                Lưu cấu hình online
                            </Button>

                            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 flex items-center gap-2">
                                <CheckCircle className="w-4 h-4" />
                                Trạng thái cấu hình: {isConfigured ? 'READY' : 'MISSING REQUIRED FIELDS'}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
