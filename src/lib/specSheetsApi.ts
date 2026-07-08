// ──────────────────────────────────────────────────────────────────────────
//  Spec Sheets data layer — Supabase CRUD + React Query hooks.
//  Soft delete via `deleted_at`. List queries select light columns only;
//  the heavy `data` (incl. inline images) is fetched on demand per sheet.
// ──────────────────────────────────────────────────────────────────────────

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';
import { cloneSpecSheet, normalizeSpecSheet, type SpecSheetData } from './specSheet';

export interface SpecSheetListItem {
  id: string;
  product_name: string;
  code: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SpecSheetRow extends SpecSheetListItem {
  data: SpecSheetData;
  created_by: string | null;
}

const LIST_COLUMNS = 'id, product_name, code, created_at, updated_at, deleted_at';

export const sheetsKeys = {
  all: ['spec_sheets'] as const,
  list: (trashed: boolean) => ['spec_sheets', 'list', trashed] as const,
  detail: (id: string) => ['spec_sheets', 'detail', id] as const,
};

// ── Queries ─────────────────────────────────────────────────────────────────

export function useSpecSheetsList(trashed = false) {
  return useQuery({
    queryKey: sheetsKeys.list(trashed),
    queryFn: async (): Promise<SpecSheetListItem[]> => {
      let query = supabase
        .from('spec_sheets')
        .select(LIST_COLUMNS)
        .order('updated_at', { ascending: false });

      query = trashed ? query.not('deleted_at', 'is', null) : query.is('deleted_at', null);

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as SpecSheetListItem[];
    },
  });
}

export function useSpecSheet(id: string | null) {
  return useQuery({
    queryKey: id ? sheetsKeys.detail(id) : ['spec_sheets', 'detail', 'none'],
    enabled: Boolean(id),
    queryFn: async (): Promise<SpecSheetRow> => {
      const { data, error } = await supabase
        .from('spec_sheets')
        .select('*')
        .eq('id', id as string)
        .single();
      if (error) throw error;
      return { ...data, data: normalizeSpecSheet(data.data) } as SpecSheetRow;
    },
  });
}

// ── Mutations ─────────────────────────────────────────────────────────────────

export interface SaveSpecSheetInput {
  id?: string | null;
  data: SpecSheetData;
}

export function useSaveSpecSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: SaveSpecSheetInput): Promise<SpecSheetRow> => {
      const payload = {
        product_name: data.productName ?? '',
        code: data.code ?? '',
        data,
      };

      if (id) {
        const { data: row, error } = await supabase
          .from('spec_sheets')
          .update(payload)
          .eq('id', id)
          .select('*')
          .single();
        if (error) throw error;
        return { ...row, data: normalizeSpecSheet(row.data) } as SpecSheetRow;
      }

      const { data: userData } = await supabase.auth.getUser();
      const { data: row, error } = await supabase
        .from('spec_sheets')
        .insert({ ...payload, created_by: userData.user?.id ?? null })
        .select('*')
        .single();
      if (error) throw error;
      return { ...row, data: normalizeSpecSheet(row.data) } as SpecSheetRow;
    },
    onSuccess: (row) => {
      qc.setQueryData(sheetsKeys.detail(row.id), row);
      qc.invalidateQueries({ queryKey: sheetsKeys.all });
    },
  });
}

export function useSoftDeleteSpecSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('spec_sheets')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: sheetsKeys.all }),
  });
}

export function useRestoreSpecSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('spec_sheets')
        .update({ deleted_at: null })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: sheetsKeys.all }),
  });
}

export function useHardDeleteSpecSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('spec_sheets').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: sheetsKeys.all }),
  });
}

export function useDuplicateSpecSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<SpecSheetRow> => {
      const { data: src, error: srcErr } = await supabase
        .from('spec_sheets')
        .select('*')
        .eq('id', id)
        .single();
      if (srcErr) throw srcErr;

      const cloned = cloneSpecSheet(normalizeSpecSheet(src.data));
      cloned.productName = `${cloned.productName || 'Spec sheet'} (copy)`;

      const { data: userData } = await supabase.auth.getUser();
      const { data: row, error } = await supabase
        .from('spec_sheets')
        .insert({
          product_name: cloned.productName,
          code: cloned.code ?? '',
          data: cloned,
          created_by: userData.user?.id ?? null,
        })
        .select('*')
        .single();
      if (error) throw error;
      return { ...row, data: normalizeSpecSheet(row.data) } as SpecSheetRow;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: sheetsKeys.all }),
  });
}
