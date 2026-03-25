import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, HashRouter, Routes, Route, Outlet } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthProvider } from "@/contexts/AuthContext";
import Auth from "@/pages/Auth";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Suspense, lazy } from "react";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { PageSkeleton } from "@/components/shared/PageSkeleton";

// Lazy Loaded Pages
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Vehicles = lazy(() => import("./pages/Vehicles"));
const Drivers = lazy(() => import("./pages/Drivers"));
const RoutesPage = lazy(() => import("./pages/Routes"));
const Customers = lazy(() => import("./pages/Customers"));
const Trips = lazy(() => import("./pages/Trips"));
const Dispatch = lazy(() => import("./pages/Dispatch"));
const Expenses = lazy(() => import("./pages/Expenses"));
const Maintenance = lazy(() => import("./pages/Maintenance"));
const Reports = lazy(() => import("./pages/Reports"));
const Settings = lazy(() => import("./pages/Settings"));
const Alerts = lazy(() => import("./pages/Alerts"));
const TransportOrders = lazy(() => import("./pages/TransportOrders"));
const TiresInventory = lazy(() => import("./pages/inventory/TireInventory"));
const NotFound = lazy(() => import("./pages/NotFound"));
const UserProfilePage = lazy(() => import("./pages/UserProfilePage"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,       // 30s - data stays fresh, no refetch when navigating back
      gcTime: 5 * 60_000,      // 5min - keep data in cache for quick restore
      retry: 1,                // Retry once on failure
      refetchOnWindowFocus: false, // Don't refetch when user clicks back to app
    },
  },
});

const App = () => {
  // Use HashRouter for Electron (file:// protocol), BrowserRouter for web
  const isElectron = !!(window as any).__ELECTRON_RENDERER__;
  const Router = isElectron ? HashRouter : BrowserRouter;

  useEffect(() => {
    // FIX: If running in Electron, force-clear 'app_mode' to prevent
    // the data-adapter from trying to use LanClient (fetch) which causes failure.
    if (isElectron) {
      localStorage.removeItem('app_mode');
    }
  }, [isElectron]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Router>
            <ErrorBoundary>
              <Routes>
                <Route path="/auth" element={<Auth />} />

                <Route
                  element={
                    <ProtectedRoute>
                      <AppLayout>
                        <Suspense fallback={<PageSkeleton />}>
                          <Outlet />
                        </Suspense>
                      </AppLayout>
                    </ProtectedRoute>
                  }
                >
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/vehicles" element={<Vehicles />} />
                  <Route path="/drivers" element={<Drivers />} />
                  <Route path="/routes" element={<RoutesPage />} />
                  <Route path="/customers" element={<Customers />} />
                  <Route path="/trips" element={<Trips />} />
                  <Route path="/dispatch" element={<Dispatch />} />
                  <Route path="/expenses" element={<Expenses />} />
                  <Route path="/transport-orders" element={<TransportOrders />} />
                  <Route path="/maintenance" element={<Maintenance />} />
                  <Route path="/inventory/tires" element={<TiresInventory />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/alerts" element={<Alerts />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/profile" element={<UserProfilePage />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </ErrorBoundary>
          </Router>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
