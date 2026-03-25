import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// Supabase removed for offline mode
import { useToast } from '@/hooks/use-toast';
import { isElectron } from '@/lib/data-adapter';
import { googleSheetsService } from '@/services/googleSheetsService';

type CompanySettings = {
  id?: string;
  company_name?: string | null;
  tax_code?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  metadata?: any;
};

export const useCompanySettings = () => {
  return useQuery({
    queryKey: ['company_settings'],
    queryFn: async () => {
      if (isElectron()) {
        // @ts-ignore
        const response = await window.electronAPI.companySettings.getSettings();
        if (!response.success) throw new Error(response.error);
        return response.data;
      }

      const tenantCfg = await googleSheetsService.fetchTenantConfig();
      const draft = localStorage.getItem('online_company_settings_draft');
      const draftObj = draft ? JSON.parse(draft) : {};

      return {
        company_name: draftObj.company_name || tenantCfg?.app_name || '',
        email: draftObj.email || tenantCfg?.support_email || '',
        tax_code: draftObj.tax_code || '',
        address: draftObj.address || '',
        phone: draftObj.phone || '',
        website: draftObj.website || '',
      };
    },
  });
};

export const useSaveCompanySettings = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (payload: CompanySettings) => {
      if (isElectron()) {
        // @ts-ignore
        const response = await window.electronAPI.companySettings.updateSettings(payload);
        if (!response.success) throw new Error(response.error);
        return response.data;
      }

      localStorage.setItem('online_company_settings_draft', JSON.stringify(payload));
      return payload;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company_settings'] });
      if (isElectron()) {
        toast({ title: 'Lưu thành công', description: 'Thông tin công ty đã được cập nhật.' });
      } else {
        toast({
          title: 'Đã lưu cấu hình online',
          description: 'Đã lưu bản nháp cục bộ. Để đồng bộ gốc lên Google Sheets, chạy script service-account sync.',
        });
      }
    },
    onError: (error: Error) => {
      const msg = String(error.message || error);
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('forbid') || msg.toLowerCase().includes('not authorized')) {
        toast({ title: 'Không có quyền', description: 'Bạn cần quyền Admin để cập nhật thông tin công ty.', variant: 'destructive' });
      } else {
        toast({ title: 'Lỗi khi lưu', description: msg, variant: 'destructive' });
      }
    },
  });
};
