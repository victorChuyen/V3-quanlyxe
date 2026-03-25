import React, { createContext, useContext, useEffect, useState } from 'react';
import { googleSheetsService, TenantApiFallback, TenantConfigResponse } from '../services/googleSheetsService';

interface TenantContextValue {
  tenant: TenantConfigResponse | null;
  loading: boolean;
  fallback: TenantApiFallback;
  error: string | null;
}

const TenantContext = createContext<TenantContextValue>({
  tenant: null,
  loading: true,
  fallback: false,
  error: null,
});

export const TenantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tenant, setTenant] = useState<TenantConfigResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fallback, setFallback] = useState<TenantApiFallback>(false);

  useEffect(() => {
    let isMounted = true;

    const loadTenant = async () => {
      const response = await googleSheetsService.fetchTenantConfig();
      if (!isMounted) return;

      if (!response) {
        setError('Tenant API unavailable');
        setFallback('error');
        setLoading(false);
        return;
      }

      setTenant(response);
      setFallback(response.fallback || false);
      if (response.status === 'error') {
        setError(response.message || 'Tenant resolution failed');
      }
      setLoading(false);
    };

    loadTenant();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <TenantContext.Provider value={{ tenant, loading, fallback, error }}>
      {children}
    </TenantContext.Provider>
  );
};

export const useTenant = () => useContext(TenantContext);
