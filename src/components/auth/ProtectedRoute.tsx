import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

export const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    const { userId, loading } = useAuth();

    // Allow full access in development mode without authentication
    const isDevelopment = import.meta.env.MODE === 'development';

    if (loading && !isDevelopment) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-slate-50">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">Đang kiểm tra xác thực...</p>
                </div>
            </div>
        );
    }

    // In development mode, allow access without authentication
    if (isDevelopment) {
        return <>{children}</>;
    }

    // In production, require authentication
    if (!userId) {
        return <Navigate to="/auth" replace />;
    }

    return <>{children}</>;
};
