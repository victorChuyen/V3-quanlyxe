import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// Supabase removed for offline mode
import { useToast } from '@/hooks/use-toast';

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
      // @ts-ignore
      const response = await window.electronAPI.companySettings.getSettings();
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
  });
};

export const useSaveCompanySettings = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (payload: CompanySettings) => {
      // @ts-ignore
      const response = await window.electronAPI.companySettings.updateSettings(payload);
      if (!response.success) throw new Error(response.error);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company_settings'] });
      toast({ title: 'Lưu thành công', description: 'Thông tin công ty đã được cập nhật.' });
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
