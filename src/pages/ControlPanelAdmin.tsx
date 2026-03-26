import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Database, ShieldCheck, SatelliteDish, Building2 } from "lucide-react";

const defaultWebhook =
  localStorage.getItem("sync_webapp_url") ||
  import.meta.env.VITE_GOOGLE_APPS_SCRIPT_WEBHOOK_URL ||
  "";

const defaultAdminToken = localStorage.getItem("admin_api_token") || "";

const detectTenant = () => {
  try {
    const override = new URLSearchParams(window.location.search).get("test_domain");
    if (override) return override;
  } catch (_error) {
  }

  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") return "internal-tenant-1";
  return host;
};

type JsonRecord = Record<string, any>;

export default function ControlPanelAdmin() {
  const { toast } = useToast();
  const { role } = useAuth();

  const [webappUrl, setWebappUrl] = useState(defaultWebhook);
  const [adminToken, setAdminToken] = useState(defaultAdminToken);
  const [tenantId, setTenantId] = useState(detectTenant());

  const [tenantConfig, setTenantConfig] = useState<JsonRecord | null>(null);
  const [liveRows, setLiveRows] = useState<JsonRecord[]>([]);
  const [liveResource, setLiveResource] = useState("trips");
  const [accountRows, setAccountRows] = useState<JsonRecord[]>([]);
  const [editingUserId, setEditingUserId] = useState<string>("");
  const [accountForm, setAccountForm] = useState({
    user_id: "",
    email: "",
    display_name: "",
    role: "user_tenant",
    status: "active",
    api_token: "",
  });
  const [logs, setLogs] = useState<string[]>([
    "Control Panel sẵn sàng. Cấu hình GAS URL và tenant trước khi chạy.",
  ]);

  const canAccess = role === "admin";

  const liveColumns = useMemo(() => {
    const first = liveRows[0] || {};
    return Object.keys(first).slice(0, 8);
  }, [liveRows]);

  const accountColumns = useMemo(() => {
    const first = accountRows[0] || {};
    return Object.keys(first).slice(0, 8);
  }, [accountRows]);

  const pushLog = (line: string) => {
    setLogs((prev) => [`[${new Date().toLocaleTimeString("vi-VN")}] ${line}`, ...prev].slice(0, 60));
  };

  const buildUrl = (params: Record<string, string>) => {
    const url = new URL(webappUrl);
    Object.keys(params).forEach((key) => {
      const value = params[key];
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, value);
      }
    });
    return url.toString();
  };

  const ensureConfig = () => {
    if (!webappUrl) {
      toast({ title: "Thiếu GAS URL", description: "Vui lòng nhập Apps Script Web App URL", variant: "destructive" });
      return false;
    }
    if (!tenantId) {
      toast({ title: "Thiếu tenant", description: "Vui lòng nhập tenant_id", variant: "destructive" });
      return false;
    }
    return true;
  };

  const saveLocalConfig = () => {
    localStorage.setItem("sync_webapp_url", webappUrl);
    localStorage.setItem("admin_api_token", adminToken);
    localStorage.setItem("test_domain", tenantId);
    toast({ title: "Đã lưu cấu hình", description: "Control Panel config đã lưu cục bộ." });
  };

  const pingApi = async () => {
    if (!ensureConfig()) return;
    try {
      pushLog("Đang ping API...");
      const res = await fetch(buildUrl({ action: "config", tenant_id: tenantId }));
      const data = await res.json();
      if (data?.status === "ok") {
        pushLog(`Ping OK · tenant=${tenantId}`);
        toast({ title: "Kết nối thành công", description: `API hoạt động cho tenant ${tenantId}` });
      } else {
        pushLog(`Ping lỗi: ${JSON.stringify(data)}`);
        toast({ title: "Ping thất bại", description: data?.message || "Không ping được API", variant: "destructive" });
      }
    } catch (error: any) {
      pushLog(`Ping exception: ${error?.message || "unknown"}`);
      toast({ title: "Lỗi mạng", description: error?.message || "Không thể ping API", variant: "destructive" });
    }
  };

  const loadTenantConfig = async () => {
    if (!ensureConfig()) return;
    try {
      pushLog("Đang tải tenant-config...");
      const res = await fetch(buildUrl({ action: "tenant-config", tenant_id: tenantId }));
      const data = await res.json();
      setTenantConfig(data);
      if (data?.status === "ok") {
        pushLog(`Tenant config OK · ${data.tenant_id}`);
      } else {
        pushLog(`Tenant config lỗi: ${JSON.stringify(data)}`);
      }
    } catch (error: any) {
      pushLog(`Tenant config exception: ${error?.message || "unknown"}`);
    }
  };

  const loadLiveData = async (resource: string) => {
    if (!ensureConfig()) return;
    setLiveResource(resource);
    try {
      pushLog(`Đang load data ${resource}...`);
      const res = await fetch(buildUrl({ action: "list", resource, tenant_id: tenantId }));
      const data = await res.json();
      if (Array.isArray(data)) {
        setLiveRows(data);
        pushLog(`Data ${resource}: ${data.length} dòng`);
      } else {
        setLiveRows([]);
        pushLog(`Data ${resource} lỗi: ${JSON.stringify(data)}`);
      }
    } catch (error: any) {
      pushLog(`Live data exception (${resource}): ${error?.message || "unknown"}`);
    }
  };

  const loadTenantAccounts = async () => {
    if (!ensureConfig()) return;
    if (!adminToken) {
      toast({ title: "Thiếu admin token", description: "Cần token admin để đọc User Account", variant: "destructive" });
      return;
    }

    try {
      pushLog("Đang tải User Account theo tenant...");
      const res = await fetch(
        buildUrl({
          action: "list",
          resource: "useraccounts",
          tenant_id: tenantId,
          token: adminToken,
        })
      );
      const data = await res.json();
      if (Array.isArray(data)) {
        setAccountRows(data);
        pushLog(`User Account: ${data.length} dòng`);
      } else {
        setAccountRows([]);
        pushLog(`User Account lỗi: ${JSON.stringify(data)}`);
      }
    } catch (error: any) {
      pushLog(`User Account exception: ${error?.message || "unknown"}`);
    }
  };

  const postPayload = async (payload: JsonRecord) => {
    const response = await fetch(webappUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({
        ...payload,
        tenant_id: tenantId,
        token: adminToken,
      }),
    });
    return response.json();
  };

  const randomToken = () => {
    const token = `tok_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    setAccountForm((prev) => ({ ...prev, api_token: token }));
  };

  const resetAccountForm = () => {
    setEditingUserId("");
    setAccountForm({
      user_id: "",
      email: "",
      display_name: "",
      role: "user_tenant",
      status: "active",
      api_token: "",
    });
  };

  const onEditAccount = (row: JsonRecord) => {
    setEditingUserId(String(row.user_id || ""));
    setAccountForm({
      user_id: String(row.user_id || ""),
      email: String(row.email || ""),
      display_name: String(row.display_name || ""),
      role: String(row.role || "user_tenant"),
      status: String(row.status || "active"),
      api_token: String(row.api_token || ""),
    });
  };

  const saveAccount = async () => {
    if (!ensureConfig()) return;
    if (!adminToken) {
      toast({ title: "Thiếu admin token", description: "Cần token admin để ghi User Account", variant: "destructive" });
      return;
    }

    if (!accountForm.user_id || !accountForm.role) {
      toast({ title: "Thiếu dữ liệu", description: "Cần user_id và role", variant: "destructive" });
      return;
    }

    try {
      pushLog(`Đang lưu account ${accountForm.user_id}...`);
      const now = new Date().toISOString();
      const payload = await postPayload({
        type: "upsert",
        resource: "useraccounts",
        keyColumn: "user_id",
        rows: [{
          tenant_id: tenantId,
          user_id: accountForm.user_id,
          email: accountForm.email,
          display_name: accountForm.display_name,
          role: accountForm.role,
          status: accountForm.status,
          api_token: accountForm.api_token,
          updated_at: now,
          ...(editingUserId ? {} : { created_at: now }),
        }],
      });

      if (payload?.status === "ok") {
        pushLog(`Lưu account thành công: ${accountForm.user_id}`);
        toast({ title: "Đã lưu account", description: accountForm.user_id });
        await loadTenantAccounts();
        resetAccountForm();
      } else {
        pushLog(`Lưu account lỗi: ${JSON.stringify(payload)}`);
        toast({ title: "Lưu account thất bại", description: payload?.message || "unknown", variant: "destructive" });
      }
    } catch (error: any) {
      pushLog(`Lưu account exception: ${error?.message || "unknown"}`);
      toast({ title: "Lỗi", description: error?.message || "Không lưu được account", variant: "destructive" });
    }
  };

  const deactivateAccount = async (userId: string) => {
    if (!ensureConfig()) return;
    if (!adminToken) return;

    try {
      pushLog(`Khoá account ${userId}...`);
      const payload = await postPayload({
        type: "upsert",
        resource: "useraccounts",
        keyColumn: "user_id",
        rows: [{
          tenant_id: tenantId,
          user_id: userId,
          status: "inactive",
          updated_at: new Date().toISOString(),
        }],
      });
      if (payload?.status === "ok") {
        await loadTenantAccounts();
        toast({ title: "Đã khoá account", description: userId });
      } else {
        toast({ title: "Khoá account thất bại", description: payload?.message || "unknown", variant: "destructive" });
      }
    } catch (error: any) {
      toast({ title: "Lỗi", description: error?.message || "Không khoá được account", variant: "destructive" });
    }
  };

  const deleteAccount = async (userId: string) => {
    if (!ensureConfig()) return;
    if (!adminToken) return;

    try {
      pushLog(`Xoá account ${userId}...`);
      const payload = await postPayload({
        type: "delete",
        resource: "useraccounts",
        keyColumn: "user_id",
        keyValue: userId,
      });
      if (payload?.status === "ok") {
        await loadTenantAccounts();
        toast({ title: "Đã xoá account", description: userId });
      } else {
        toast({ title: "Xoá account thất bại", description: payload?.message || "unknown", variant: "destructive" });
      }
    } catch (error: any) {
      toast({ title: "Lỗi", description: error?.message || "Không xoá được account", variant: "destructive" });
    }
  };

  if (!canAccess) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle>Control Panel Admin</CardTitle>
            <CardDescription>Bạn không có quyền truy cập trang này.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Control Panel Admin</h1>
        <p className="text-muted-foreground">Quản trị tenant + dữ liệu live trực tiếp trong app vận tải.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SatelliteDish className="w-5 h-5 text-blue-600" />
            Cấu hình kết nối
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>GAS WebApp URL</Label>
            <Input value={webappUrl} onChange={(e) => setWebappUrl(e.target.value)} placeholder="https://script.google.com/macros/s/.../exec" />
          </div>
          <div className="space-y-2">
            <Label>Tenant ID / Domain</Label>
            <Input value={tenantId} onChange={(e) => setTenantId(e.target.value)} placeholder="internal-tenant-1" />
          </div>
          <div className="space-y-2">
            <Label>Admin Token (đọc User Account)</Label>
            <Input value={adminToken} onChange={(e) => setAdminToken(e.target.value)} placeholder="admin_global hoặc admin_tenant token" />
          </div>
          <div className="md:col-span-3 flex flex-wrap gap-2">
            <Button onClick={saveLocalConfig} variant="outline">Lưu cấu hình</Button>
            <Button onClick={pingApi}>Ping API</Button>
            <Button onClick={loadTenantConfig} variant="secondary">Xem Tenant Config</Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="live" className="space-y-4">
        <TabsList>
          <TabsTrigger value="live">Dữ liệu live</TabsTrigger>
          <TabsTrigger value="accounts">User Account</TabsTrigger>
          <TabsTrigger value="logs">Activity Log</TabsTrigger>
        </TabsList>

        <TabsContent value="live" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Database className="w-5 h-5 text-emerald-600" /> Dữ liệu nghiệp vụ</CardTitle>
              <CardDescription>Kiểm tra dữ liệu theo từng tab chức năng mà không cần mở Google Sheet.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {[
                  ["vehicles", "Xe"],
                  ["drivers", "Tài xế"],
                  ["customers", "Khách hàng"],
                  ["routes", "Tuyến"],
                  ["trips", "Chuyến"],
                  ["expenses", "Chi phí"],
                  ["maintenance", "Bảo trì"],
                ].map(([key, label]) => (
                  <Button key={key} variant={liveResource === key ? "default" : "outline"} onClick={() => loadLiveData(key)}>
                    {label}
                  </Button>
                ))}
              </div>

              <div className="rounded-md border overflow-auto max-h-[380px]">
                <table className="w-full text-sm">
                  <thead className="bg-muted">
                    <tr>
                      {liveColumns.length === 0 ? (
                        <th className="p-2 text-left">Chưa có dữ liệu</th>
                      ) : (
                        liveColumns.map((column) => <th key={column} className="p-2 text-left">{column}</th>)
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {liveRows.slice(0, 50).map((row, idx) => (
                      <tr key={idx} className="border-t">
                        {liveColumns.map((column) => (
                          <td key={column} className="p-2">{String(row[column] ?? "")}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="accounts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-amber-600" /> Quản lý account tenant</CardTitle>
              <CardDescription>Admin tạo/sửa/khoá/xoá account theo sheet `User Account` ngay trong app.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>User ID</Label>
                  <Input value={accountForm.user_id} onChange={(e) => setAccountForm((p) => ({ ...p, user_id: e.target.value }))} placeholder="driver01" />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={accountForm.email} onChange={(e) => setAccountForm((p) => ({ ...p, email: e.target.value }))} placeholder="user@company.com" />
                </div>
                <div className="space-y-2">
                  <Label>Tên hiển thị</Label>
                  <Input value={accountForm.display_name} onChange={(e) => setAccountForm((p) => ({ ...p, display_name: e.target.value }))} placeholder="Nguyễn Văn A" />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Input value={accountForm.role} onChange={(e) => setAccountForm((p) => ({ ...p, role: e.target.value }))} placeholder="admin_tenant|editor_tenant|user_tenant" />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Input value={accountForm.status} onChange={(e) => setAccountForm((p) => ({ ...p, status: e.target.value }))} placeholder="active|inactive" />
                </div>
                <div className="space-y-2">
                  <Label>API Token</Label>
                  <Input value={accountForm.api_token} onChange={(e) => setAccountForm((p) => ({ ...p, api_token: e.target.value }))} placeholder="tok_xxx" />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={loadTenantAccounts} variant="outline">Tải User Account</Button>
                <Button onClick={randomToken} variant="secondary">Sinh token</Button>
                <Button onClick={saveAccount}>{editingUserId ? "Cập nhật account" : "Tạo account"}</Button>
                <Button onClick={resetAccountForm} variant="outline">Làm mới form</Button>
              </div>

              <div className="rounded-md border overflow-auto max-h-[320px]">
                <table className="w-full text-sm">
                  <thead className="bg-muted">
                    <tr>
                      {accountColumns.length === 0 ? (
                        <th className="p-2 text-left">Chưa có dữ liệu</th>
                      ) : (
                        <>
                          {accountColumns.map((column) => <th key={column} className="p-2 text-left">{column}</th>)}
                          <th className="p-2 text-left">Hành động</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {accountRows.slice(0, 100).map((row, idx) => (
                      <tr key={idx} className="border-t">
                        {accountColumns.map((column) => (
                          <td key={column} className="p-2">{String(row[column] ?? "")}</td>
                        ))}
                        <td className="p-2 whitespace-nowrap">
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" onClick={() => onEditAccount(row)}>Sửa</Button>
                            <Button size="sm" variant="secondary" onClick={() => deactivateAccount(String(row.user_id || ""))}>Khoá</Button>
                            <Button size="sm" variant="destructive" onClick={() => deleteAccount(String(row.user_id || ""))}>Xoá</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Building2 className="w-5 h-5 text-indigo-600" /> Activity Log</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border bg-slate-950 text-emerald-300 text-xs p-3 space-y-1 max-h-[380px] overflow-auto">
                {logs.map((line, index) => (
                  <div key={`${line}-${index}`}>{line}</div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {tenantConfig && (
        <Card>
          <CardHeader>
            <CardTitle>Tenant Profile Snapshot</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs bg-muted rounded-md p-3 overflow-auto">{JSON.stringify(tenantConfig, null, 2)}</pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
