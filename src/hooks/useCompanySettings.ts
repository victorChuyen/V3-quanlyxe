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
      const draft = localStorage.getItem('online_company_settings_draft');
      const draftObj = draft ? JSON.parse(draft) : {};

      return {
        company_name: draftObj.company_name || '',
        email: draftObj.email || '',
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
      localStorage.setItem('online_company_settings_draft', JSON.stringify(payload));
      return payload;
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
