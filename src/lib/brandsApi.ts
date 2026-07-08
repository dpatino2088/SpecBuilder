// Brands catalog data layer — feeds the Brand dropdown in the Builder and the
// admin Brands page. Any authenticated user can read; create/toggle follow the
// same permissive team-tool policy as the rest of the app.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';

export interface Brand {
  id: string;
  name: string;
  active: boolean;
  created_at: string;
}

export const brandsKeys = {
  all: ['brands'] as const,
  list: (includeInactive: boolean) => ['brands', 'list', includeInactive] as const,
};

export function useBrands(includeInactive = false) {
  return useQuery({
    queryKey: brandsKeys.list(includeInactive),
    queryFn: async (): Promise<Brand[]> => {
      let query = supabase.from('brands').select('*').order('name', { ascending: true });
      if (!includeInactive) query = query.eq('active', true);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Brand[];
    },
  });
}

export function useCreateBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string): Promise<Brand> => {
      const { data, error } = await supabase
        .from('brands')
        .insert({ name: name.trim() })
        .select('*')
        .single();
      if (error) throw error;
      return data as Brand;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: brandsKeys.all }),
  });
}

export function useToggleBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }): Promise<void> => {
      const { error } = await supabase.from('brands').update({ active }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: brandsKeys.all }),
  });
}
