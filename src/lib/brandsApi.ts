// Brands catalog data layer — feeds the Brand dropdown in the Builder and the
// admin Brands page. Any authenticated user can read; create/toggle follow the
// same permissive team-tool policy as the rest of the app.
//
// Brands can be linked to one or more categories (brand_categories). When a
// category is selected in the builder, only its brands are offered. A brand with
// no category links is treated as global (available everywhere).

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';

export interface Brand {
  id: string;
  name: string;
  /** Who Arquiluz buys this brand from (supplier / rep). Optional. */
  vendor: string;
  active: boolean;
  created_at: string;
  categoryIds: string[];
}

export const brandsKeys = {
  all: ['brands'] as const,
  list: (includeInactive: boolean) => ['brands', 'list', includeInactive] as const,
};

interface BrandRow {
  id: string;
  name: string;
  vendor: string | null;
  active: boolean;
  created_at: string;
  brand_categories: { category_id: string }[] | null;
}

export function useBrands(includeInactive = false) {
  return useQuery({
    queryKey: brandsKeys.list(includeInactive),
    queryFn: async (): Promise<Brand[]> => {
      let query = supabase
        .from('brands')
        .select('id,name,vendor,active,created_at,brand_categories(category_id)')
        .order('name', { ascending: true });
      if (!includeInactive) query = query.eq('active', true);
      const { data, error } = await query;
      if (error) throw error;
      return ((data ?? []) as BrandRow[]).map((r) => ({
        id: r.id,
        name: r.name,
        vendor: r.vendor ?? '',
        active: r.active,
        created_at: r.created_at,
        categoryIds: (r.brand_categories ?? []).map((bc) => bc.category_id),
      }));
    },
  });
}

export function useCreateBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      name,
      vendor = '',
      categoryIds = [],
    }: {
      name: string;
      vendor?: string;
      categoryIds?: string[];
    }): Promise<Brand> => {
      const { data, error } = await supabase
        .from('brands')
        .insert({ name: name.trim(), vendor: vendor.trim() || null })
        .select('id,name,vendor,active,created_at')
        .single();
      if (error) throw error;
      const row = data as { id: string; name: string; vendor: string | null; active: boolean; created_at: string };
      if (categoryIds.length > 0) {
        const { error: linkErr } = await supabase
          .from('brand_categories')
          .insert(categoryIds.map((category_id) => ({ brand_id: row.id, category_id })));
        if (linkErr) throw linkErr;
      }
      return { ...row, vendor: row.vendor ?? '', categoryIds };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: brandsKeys.all }),
  });
}

/** Update a brand's editable scalar fields (name / vendor). */
export function useUpdateBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: { name?: string; vendor?: string } }): Promise<void> => {
      const clean: Record<string, unknown> = {};
      if (patch.name !== undefined) clean.name = patch.name.trim();
      if (patch.vendor !== undefined) clean.vendor = patch.vendor.trim() || null;
      const { error } = await supabase.from('brands').update(clean).eq('id', id);
      if (error) throw error;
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

/** Replace the full set of categories a brand belongs to. */
export function useSetBrandCategories() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ brandId, categoryIds }: { brandId: string; categoryIds: string[] }): Promise<void> => {
      const { error: delErr } = await supabase.from('brand_categories').delete().eq('brand_id', brandId);
      if (delErr) throw delErr;
      if (categoryIds.length > 0) {
        const { error: insErr } = await supabase
          .from('brand_categories')
          .insert(categoryIds.map((category_id) => ({ brand_id: brandId, category_id })));
        if (insErr) throw insErr;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: brandsKeys.all }),
  });
}
