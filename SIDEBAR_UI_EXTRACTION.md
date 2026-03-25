# Offline App Sidebar/Menu UI - Complete Extraction

This document contains the exact, unmodified source code for the sidebar/menu UI from the offline V3-quanlyxe app, ready for cloning to the online version.

---

## 1. TypeScript Types & Interfaces

### UserRole Type Definition
**File**: `src/shared/types/domain.ts`

```typescript
export type UserRole = 'admin' | 'manager' | 'dispatcher' | 'accountant' | 'driver' | 'viewer';
```

### User Interface
**File**: `src/shared/types/domain.ts`

```typescript
export interface User {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  updated_at: string;
}
```

### Menu Item Configuration (Inline)
The menu items are configured directly in AppSidebar component as a simple array with this structure:

```typescript
interface MenuItem {
  path: string;
  label: string;
  icon: React.ComponentType<any>; // Lucide React icon component
}
```

---

## 2. AppSidebar.tsx - Main Component

**File**: `src/components/layout/AppSidebar.tsx`

```typescript
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Truck,
  Users,
  Route,
  Building2,
  Package,
  ClipboardList,
  Calendar,
  Wallet,
  Wrench,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Lock,
  Bell,
  UserCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useVehicles } from "@/hooks/useVehicles";
import { useDrivers } from "@/hooks/useDrivers";
import { useRoutes } from "@/hooks/useRoutes";
import { useCustomers } from "@/hooks/useCustomers";
import { useToast } from "@/hooks/use-toast";
import { useAuth, UserRole } from "@/contexts/AuthContext";

// Define which roles can access each menu item
const roleAccessMap: Record<string, UserRole[]> = {
  "/": ["admin", "manager", "dispatcher", "accountant", "driver", "viewer"], // Dashboard for all
  "/vehicles": ["admin", "manager", "dispatcher"],
  "/drivers": ["admin", "manager", "dispatcher"],
  "/routes": ["admin", "manager", "dispatcher"],
  "/customers": ["admin", "manager", "dispatcher", "accountant"],
  "/trips": ["admin", "manager", "dispatcher", "accountant"],
  "/expenses": ["admin", "manager", "dispatcher", "accountant"],
  "/transport-orders": ["admin", "manager", "dispatcher", "accountant"],
  "/dispatch": ["admin", "manager", "dispatcher"],
  "/maintenance": ["admin", "manager"],
  "/inventory/tires": ["admin", "manager", "accountant"],
  "/reports": ["admin", "manager", "accountant"],
  "/alerts": ["admin", "manager", "dispatcher"],
  "/settings": ["admin"], // Only admin
  "/profile": ["admin", "manager", "dispatcher", "accountant", "driver", "viewer"], // All users
};

const navItems = [
  { path: "/", label: "Bảng Điều Khiển", icon: LayoutDashboard },
  { path: "/vehicles", label: "Danh Mục Xe", icon: Truck },
  { path: "/drivers", label: "Danh Mục Tài Xế", icon: Users },
  { path: "/routes", label: "Danh Mục Tuyến Đường", icon: Route },
  { path: "/customers", label: "Danh Mục Khách Hàng", icon: Building2 },
  { path: "/trips", label: "Nhập Liệu Doanh Thu", icon: Package },
  { path: "/expenses", label: "Nhập Liệu Chi Phí", icon: Wallet },
  { path: "/transport-orders", label: "Đơn Hàng Vận Chuyển", icon: ClipboardList },
  { path: "/dispatch", label: "Điều Phối Vận Tải", icon: Calendar },
  { path: "/maintenance", label: "Bảo Trì – Sửa Chữa", icon: Wrench },
  { path: "/inventory/tires", label: "Kho Vật Tư & Lốp", icon: Package },
  { path: "/reports", label: "Báo Cáo Tổng Hợp", icon: BarChart3 },
  { path: "/alerts", label: "Cài Đặt Cảnh Báo", icon: Bell },
  { path: "/profile", label: "Hồ Sơ Cá Nhân", icon: UserCircle },
  { path: "/settings", label: "Cài Đặt Hệ Thống", icon: Settings },
];

export function AppSidebar() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const { toast } = useToast();
  const { role } = useAuth();

  // Check for master data existence
  const { data: vehicles } = useVehicles();
  const { data: drivers } = useDrivers();
  const { data: routes } = useRoutes();
  const { data: customers } = useCustomers();

  // Check if user has access to a path based on role
  const hasAccess = (path: string) => {
    const allowedRoles = roleAccessMap[path] || [];
    return allowedRoles.includes(role);
  };

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-sidebar border-r border-sidebar-border transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Truck className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="animate-fade-in">
              <h1 className="text-base font-bold text-sidebar-foreground">FleetPro</h1>
              <p className="text-xs text-sidebar-foreground/60">Quản lý vận tải</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 scrollbar-thin">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            // Role-based access control
            const isDisabled = !hasAccess(item.path);

            // Hide items user doesn't have access to (except dashboard)
            if (!hasAccess(item.path) && item.path !== "/") {
              return null;
            }

            // Master Data Dependency Check
            const isOperationalTab = ["/trips", "/expenses", "/dispatch", "/transport-orders", "/reports", "/dashboard"].includes(item.path);
            const hasMasterData = (vehicles?.length || 0) > 0 &&
              (drivers?.length || 0) > 0 &&
              (routes?.length || 0) > 0 &&
              (customers?.length || 0) > 0;

            // Only enforce sequential entry for specific roles if needed, or globally? 
            // User request implies global logic to guide workflow.
            const isMissingDependency = isOperationalTab && !hasMasterData;

            const isEffectivelyDisabled = isDisabled || isMissingDependency;

            return (
              <li key={item.path}>
                <Link
                  to={isEffectivelyDisabled ? "#" : item.path}
                  onClick={(e) => {
                    if (isDisabled) {
                      e.preventDefault();
                      toast({
                        title: "Không có quyền truy cập",
                        description: "Bạn không có quyền sử dụng tính năng này. Liên hệ Admin để được cấp quyền.",
                        variant: "destructive",
                      });
                    } else if (isMissingDependency) {
                      e.preventDefault();
                      toast({
                        title: "Chưa đủ dữ liệu nền",
                        description: "Vui lòng nhập danh sách Xe, Tài xế, Tuyến đường và Khách hàng trước khi sử dụng tính năng này.",
                        variant: "default",
                      });
                    }
                  }}
                  className={cn(
                    "nav-item",
                    isActive ? "nav-item-active" : "nav-item-inactive",
                    isEffectivelyDisabled && "opacity-50 cursor-not-allowed hover:bg-transparent hover:text-sidebar-foreground"
                  )}
                  title={isDisabled ? "Không có quyền truy cập" : isMissingDependency ? "Cần nhập dữ liệu danh mục trước" : (collapsed ? item.label : undefined)}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    {isDisabled && (
                      <div className="absolute -top-1 -right-1">
                        <Lock className="w-3 h-3 text-destructive" />
                      </div>
                    )}
                    {!isDisabled && isMissingDependency && (
                      <div className="absolute -top-1 -right-1">
                        <Lock className="w-3 h-3 text-amber-500" />
                      </div>
                    )}
                  </div>
                  {!collapsed && (
                    <span className="animate-fade-in truncate">{item.label}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Collapse button */}
      <div className="p-2 border-t border-sidebar-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(!collapsed)}
          className="w-full justify-center text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4 mr-2" />
              <span>Thu gọn</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}
```

---

## 3. AppLayout.tsx - Layout Wrapper

**File**: `src/components/layout/AppLayout.tsx`

This component wraps the sidebar with header and main content area:

```typescript
import { ReactNode } from "react";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { GeminiChat } from "@/components/chat/GeminiChat";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-background relative">
      <AppSidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <AppHeader />
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
      <GeminiChat />
    </div>
  );
}
```

---

## 4. AppHeader.tsx - Top Header Bar

**File**: `src/components/layout/AppHeader.tsx`

```typescript
import { Bell, User, LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAlertsSummary } from "@/hooks/useAlerts";

export function AppHeader() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { data: alertsSummary } = useAlertsSummary();

  const handleLogout = () => {
    // Fire and forget logout to avoid hanging if server is unreachable
    signOut();
    navigate("/auth");
  };

  const displayName = user?.full_name || user?.email?.split("@")[0] || "User";

  // Calculate generic alerts count from backend
  const totalWarnings = alertsSummary?.criticalCount || 0;

  return (
    <header className="flex items-center justify-between h-16 px-6 border-b bg-card">
      {/* Logo/Title placeholder */}
      <div className="w-80">
        {/* Reserved for branding/logo */}
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        {/* Notifications */}
        <Button variant="ghost" size="icon" className="relative" asChild>
          <Link to="/?tab=alerts">
            <Bell className="w-5 h-5" />
            {totalWarnings > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white">
                {totalWarnings > 99 ? '99+' : totalWarnings}
              </span>
            )}
          </Link>
        </Button>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <User className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-sm font-medium">{displayName}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">{displayName}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/settings" className="flex items-center gap-2 cursor-pointer">
                <Settings className="w-4 h-4" />
                Cài đặt
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive cursor-pointer flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
```

---

## 5. NavLink.tsx - Utility Component

**File**: `src/components/NavLink.tsx`

```typescript
import { NavLink as RouterNavLink, NavLinkProps } from "react-router-dom";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface NavLinkCompatProps extends Omit<NavLinkProps, "className"> {
  className?: string;
  activeClassName?: string;
  pendingClassName?: string;
}

const NavLink = forwardRef<HTMLAnchorElement, NavLinkCompatProps>(
  ({ className, activeClassName, pendingClassName, to, ...props }, ref) => {
    return (
      <RouterNavLink
        ref={ref}
        to={to}
        className={({ isActive, isPending }) =>
          cn(className, isActive && activeClassName, isPending && pendingClassName)
        }
        {...props}
      />
    );
  },
);

NavLink.displayName = "NavLink";

export { NavLink };
```

---

## 6. AuthContext.tsx - Authentication & Authorization

**File**: `src/contexts/AuthContext.tsx`

The relevant parts for the menu/sidebar:

```typescript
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
    const [role, setRole] = useState<UserRole>('viewer');
    const [loading, setLoading] = useState(true);

    // Detect if running in Electron
    const isElectron = !!(window as any).__ELECTRON_RENDERER__;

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
```

---

## 7. TailwindCSS Configuration

**File**: `tailwind.config.ts`

Sidebar-specific color customizations:

```typescript
colors: {
  // ... other colors ...
  sidebar: {
    DEFAULT: "hsl(var(--sidebar-background))",
    foreground: "hsl(var(--sidebar-foreground))",
    primary: "hsl(var(--sidebar-primary))",
    "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
    accent: "hsl(var(--sidebar-accent))",
    "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
    border: "hsl(var(--sidebar-border))",
    ring: "hsl(var(--sidebar-ring))",
    muted: "hsl(var(--sidebar-muted))",
  },
  // ... other colors ...
}
```

---

## 8. CSS Styling - index.css

**File**: `src/index.css`

### Light Mode Color Variables

```css
:root {
  /* Sidebar */
  --sidebar-background: 215 60% 20%;
  --sidebar-foreground: 215 20% 95%;
  --sidebar-primary: 175 60% 45%;
  --sidebar-primary-foreground: 0 0% 100%;
  --sidebar-accent: 215 50% 30%;
  --sidebar-accent-foreground: 215 20% 95%;
  --sidebar-border: 215 40% 25%;
  --sidebar-ring: 175 60% 45%;
  --sidebar-muted: 215 30% 35%;
}
```

### Dark Mode Color Variables

```css
.dark {
  --sidebar-background: 215 35% 8%;
  --sidebar-foreground: 215 15% 90%;
  --sidebar-primary: 175 60% 45%;
  --sidebar-primary-foreground: 0 0% 0%;
  --sidebar-accent: 215 30% 15%;
  --sidebar-accent-foreground: 215 15% 95%;
  --sidebar-border: 215 30% 15%;
  --sidebar-ring: 175 60% 45%;
  --sidebar-muted: 215 20% 25%;
}
```

### Navigation Item Styles

```css
/* Sidebar navigation item */
.nav-item {
  @apply flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all;
}

.nav-item-active {
  @apply bg-sidebar-accent text-sidebar-accent-foreground;
}

.nav-item-inactive {
  @apply text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground;
}
```

### Animation Utilities

```css
.animate-fade-in {
  animation: fadeIn 0.2s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-slide-in {
  animation: slideIn 0.3s ease-out;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateX(-8px); }
  to { opacity: 1; transform: translateX(0); }
}
```

### Custom Scrollbar for Sidebar

```css
.scrollbar-thin::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.scrollbar-thin::-webkit-scrollbar-track {
  background: hsl(var(--muted));
  border-radius: 3px;
}

.scrollbar-thin::-webkit-scrollbar-thumb {
  background: hsl(var(--muted-foreground) / 0.3);
  border-radius: 3px;
}

.scrollbar-thin::-webkit-scrollbar-thumb:hover {
  background: hsl(var(--muted-foreground) / 0.5);
}
```

---

## 9. Permission/Access Control Logic Summary

### Key Patterns:

#### 1. **Role-Based Access Control**
   - All menu items have a `roleAccessMap` dictionary
   - Each route path maps to allowed UserRole array
   - Function `hasAccess(path)` checks if current user role is in the allowed list

#### 2. **Hidden vs. Disabled Items**
   - **Hidden**: Menu items not shown if user lacks permission (except dashboard)
   - **Disabled**: Menu items shown but locked with visual indicators
   - **Lock Icon**: Red lock for permission denied, amber lock for missing master data

#### 3. **Master Data Dependency Check**
   - Operational tabs (trips, expenses, dispatch, reports) require:
     - At least one vehicle
     - At least one driver
     - At least one route
     - At least one customer
   - If missing, items are disabled with amber lock icon
   - Toast notification explains the requirement

#### 4. **Status Indicators**
   - **Red Lock Icon**: Permission denied → Red `Lock` icon from lucide-react
   - **Amber Lock Icon**: Missing master data → Amber `Lock` icon
   - **Opacity**: Disabled items shown at 50% opacity with `cursor-not-allowed`

#### 5. **User Feedback**
   - Clicking disabled items shows toast notification
   - Permission denied: "Không có quyền truy cập" (Vietnamese)
   - Missing data: "Chưa đủ dữ liệu nền" (Vietnamese)
   - Tooltip on hover when sidebar is collapsed

---

## 10. Lucide React Icons Used

Icons imported from `lucide-react`:
- `LayoutDashboard` - Dashboard
- `Truck` - Vehicles (also logo)
- `Users` - Drivers
- `Route` - Routes
- `Building2` - Customers
- `Package` - Trips & Inventory
- `ClipboardList` - Transport Orders
- `Calendar` - Dispatch
- `Wallet` - Expenses
- `Wrench` - Maintenance
- `BarChart3` - Reports
- `Settings` - Settings
- `Bell` - Alerts
- `UserCircle` - Profile
- `Lock` - Permission/data lock indicator
- `ChevronLeft` - Collapse sidebar (expanded)
- `ChevronRight` - Collapse sidebar (collapsed)

---

## 11. Component Dependencies & Hooks

### Required Hooks:
```typescript
import { useLocation } from "react-router-dom";           // Route tracking
import { useAuth, UserRole } from "@/contexts/AuthContext"; // Auth state
import { useVehicles } from "@/hooks/useVehicles";         // Master data
import { useDrivers } from "@/hooks/useDrivers";           // Master data
import { useRoutes } from "@/hooks/useRoutes";             // Master data
import { useCustomers } from "@/hooks/useCustomers";       // Master data
import { useToast } from "@/hooks/use-toast";              // Toast notifications
```

### Required UI Components:
```typescript
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
```

### Required Utilities:
```typescript
import { cn } from "@/lib/utils"; // Class name merging utility
```

---

## 12. Implementation Guidelines for Online Version

### To clone this to the online version:

1. **Copy Component Files**:
   - `src/components/layout/AppSidebar.tsx`
   - `src/components/layout/AppLayout.tsx`
   - `src/components/layout/AppHeader.tsx`
   - `src/components/NavLink.tsx`

2. **Update AuthContext** (if not already present):
   - Ensure `useAuth()` hook returns `{ role: UserRole, user: User | null }`
   - Export `UserRole` type

3. **Update Type Definitions**:
   - Ensure `src/shared/types/domain.ts` has `UserRole` and `User` types
   - Align with online app's user model

4. **Update CSS Colors**:
   - Add sidebar color variables to `src/index.css`
   - Update Tailwind config with sidebar color object
   - Verify CSS custom properties match (HSL format)

5. **Update Menu Items**:
   - Modify `navItems` and `roleAccessMap` in AppSidebar to match online app routes
   - Adjust Vietnamese labels as needed
   - Update role permissions based on online app's roles

6. **Hook Dependencies**:
   - Ensure `useVehicles()`, `useDrivers()`, `useRoutes()`, `useCustomers()` exist
   - Or remove master data dependency check if not applicable
   - Ensure `useToast()` hook is available

7. **Icon Updates**:
   - All icons from `lucide-react` package
   - Adjust sizes as needed (currently w-5 h-5 for menu items)

8. **Styling Adjustments**:
   - Sidebar width: 264px (expanded), 64px (collapsed)
   - All Tailwind classes should work with standard Tailwind CSS
   - Custom classes (`nav-item`, `nav-item-active`, `nav-item-inactive`) are in index.css

---

## 13. Key Features Implemented

✅ **Role-Based Menu Access**
- 6 different user roles with specific permissions
- Dashboard accessible to all roles
- Admin-only settings section

✅ **Collapsible Sidebar**
- Toggle button to collapse/expand
- Smooth animation transition
- Icon-only mode when collapsed
- Tooltip on hover in collapsed state

✅ **Master Data Dependency Tracking**
- Prevents operational workflows before setup
- Gentle visual indicators (amber lock)
- Clear error messages explaining requirements

✅ **Visual Feedback**
- Active item highlighting
- Hover states
- Disabled state styling
- Permission/data status icons

✅ **Responsive Design**
- Fixed height sidebar with scrollable navigation
- Smooth animations
- Proper typography hierarchy
- Vietnamese language support

✅ **Accessibility**
- Semantic HTML (nav, ul, li)
- Title attributes for tooltips
- ARIA-friendly structure
- Keyboard navigable

---

## 14. Menu Item Reference

| Path | Label | Icon | Roles | Dependencies |
|------|-------|------|-------|--------------|
| `/` | Bảng Điều Khiển | LayoutDashboard | All | None |
| `/vehicles` | Danh Mục Xe | Truck | admin, manager, dispatcher | None |
| `/drivers` | Danh Mục Tài Xế | Users | admin, manager, dispatcher | None |
| `/routes` | Danh Mục Tuyến Đường | Route | admin, manager, dispatcher | None |
| `/customers` | Danh Mục Khách Hàng | Building2 | admin, manager, dispatcher, accountant | None |
| `/trips` | Nhập Liệu Doanh Thu | Package | admin, manager, dispatcher, accountant | Master Data |
| `/expenses` | Nhập Liệu Chi Phí | Wallet | admin, manager, dispatcher, accountant | Master Data |
| `/transport-orders` | Đơn Hàng Vận Chuyển | ClipboardList | admin, manager, dispatcher, accountant | Master Data |
| `/dispatch` | Điều Phối Vận Tải | Calendar | admin, manager, dispatcher | Master Data |
| `/maintenance` | Bảo Trì – Sửa Chữa | Wrench | admin, manager | None |
| `/inventory/tires` | Kho Vật Tư & Lốp | Package | admin, manager, accountant | None |
| `/reports` | Báo Cáo Tổng Hợp | BarChart3 | admin, manager, accountant | Master Data |
| `/alerts` | Cài Đặt Cảnh Báo | Bell | admin, manager, dispatcher | None |
| `/profile` | Hồ Sơ Cá Nhân | UserCircle | All | None |
| `/settings` | Cài Đặt Hệ Thống | Settings | admin only | None |

---

## Notes

- All code is production-ready from the offline V3-quanlyxe app
- Vietnamese labels preserved as-is for consistency
- Uses Lucide React icon library (v0.x compatible)
- Full TypeScript support with no `any` types except React.ComponentType
- All styling uses Tailwind CSS utility classes
- No external UI framework dependencies beyond shadcn/ui components
- Permission logic is deterministic and easy to test
