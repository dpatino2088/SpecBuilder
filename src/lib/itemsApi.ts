// Product request items data layer — each item is one product line of a
// request. Reuses the Builder jsonb payload (`data`) plus commercial columns
// (brand, manufacturer SKU, price, discount, category) used by lists + the PDF.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';
import { cloneSpecSheet, normalizeSpecSheet, type SpecSheetData } from './specSheet';

export interface RequestItemRow {
  id: string;
  request_id: string | null;
  product_name: string;
  brand_id: string | null;
  brand: { name: string } | null;
  manufacturer_sku: string;
  list_price: number | null;
  currency: string;
  discount_pct: number | null;
  category: string;
  subcategory: string;
  data: SpecSheetData;
  created_at: string;
  updated_at: string;
}

export const itemsKeys = {
  all: ['request_items'] as const,
  listByRequest: (requestId: string) => ['request_items', 'list', requestId] as const,
  detail: (id: string) => ['request_items', 'detail', id] as const,
};

const SELECT = '*, brand:brands(name)';

function hydrate(row: Record<string, unknown>): RequestItemRow {
  return { ...(row as unknown as RequestItemRow), data: normalizeSpecSheet(row.data as Partial<SpecSheetData>) };
}

export function useRequestItems(requestId: string | null) {
  return useQuery({
    queryKey: requestId ? itemsKeys.listByRequest(requestId) : ['request_items', 'list', 'none'],
    enabled: Boolean(requestId),
    queryFn: async (): Promise<RequestItemRow[]> => {
      const { data, error } = await supabase
        .from('product_request_items')
        .select(SELECT)
        .eq('request_id', requestId as string)
        .is('deleted_at', null)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []).map((r) => hydrate(r as Record<string, unknown>));
    },
  });
}

/** One-off fetch (outside React Query) used by the PDF export. */
export async function fetchRequestItems(requestId: string): Promise<RequestItemRow[]> {
  const { data, error } = await supabase
    .from('product_request_items')
    .select(SELECT)
    .eq('request_id', requestId)
    .is('deleted_at', null)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((r) => hydrate(r as Record<string, unknown>));
}

export function useRequestItem(id: string | null) {
  return useQuery({
    queryKey: id ? itemsKeys.detail(id) : ['request_items', 'detail', 'none'],
    enabled: Boolean(id),
    queryFn: async (): Promise<RequestItemRow> => {
      const { data, error } = await supabase
        .from('product_request_items')
        .select(SELECT)
        .eq('id', id as string)
        .single();
      if (error) throw error;
      return hydrate(data as Record<string, unknown>);
    },
  });
}

const num = (v: string) => (v.trim() === '' ? null : Number(v));

/** Map the Builder payload to the persisted columns (denormalized for lists/PDF). */
function toColumns(requestId: string, data: SpecSheetData) {
  return {
    request_id: requestId,
    product_name: data.productName ?? '',
    // keep `code` in sync so the per-product spec sheet preview shows the SKU.
    code: data.manufacturerSku ?? '',
    brand_id: data.brandId || null,
    manufacturer_sku: data.manufacturerSku ?? '',
    list_price: num(data.listPrice),
    currency: data.currency || 'USD',
    discount_pct: num(data.discountPct),
    category: data.category ?? '',
    subcategory: data.subcategory ?? '',
    category_id: data.categoryId || null,
    subcategory_id: data.subcategoryId || null,
    data,
  };
}

export interface SaveItemInput {
  id?: string | null;
  requestId: string;
  data: SpecSheetData;
}

export function useSaveRequestItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, requestId, data }: SaveItemInput): Promise<RequestItemRow> => {
      const payload = toColumns(requestId, data);
      if (id) {
        const { data: row, error } = await supabase
          .from('product_request_items')
          .update(payload)
          .eq('id', id)
          .select(SELECT)
          .single();
        if (error) throw error;
        return hydrate(row as Record<string, unknown>);
      }
      const { data: userData } = await supabase.auth.getUser();
      const { data: row, error } = await supabase
        .from('product_request_items')
        .insert({ ...payload, created_by: userData.user?.id ?? null })
        .select(SELECT)
        .single();
      if (error) throw error;
      return hydrate(row as Record<string, unknown>);
    },
    onSuccess: (row) => {
      qc.setQueryData(itemsKeys.detail(row.id), row);
      qc.invalidateQueries({ queryKey: itemsKeys.all });
      qc.invalidateQueries({ queryKey: ['product_requests'] });
    },
  });
}

export function useDeleteRequestItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('product_request_items').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: itemsKeys.all });
      qc.invalidateQueries({ queryKey: ['product_requests'] });
    },
  });
}

export function useDuplicateRequestItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<RequestItemRow> => {
      const { data: src, error: srcErr } = await supabase
        .from('product_request_items')
        .select('*')
        .eq('id', id)
        .single();
      if (srcErr) throw srcErr;
      const cloned = cloneSpecSheet(normalizeSpecSheet((src as Record<string, unknown>).data as Partial<SpecSheetData>));
      cloned.productName = `${cloned.productName || 'Product'} (copy)`;
      const { data: userData } = await supabase.auth.getUser();
      const { data: row, error } = await supabase
        .from('product_request_items')
        .insert({ ...toColumns(src.request_id as string, cloned), created_by: userData.user?.id ?? null })
        .select(SELECT)
        .single();
      if (error) throw error;
      return hydrate(row as Record<string, unknown>);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: itemsKeys.all });
      qc.invalidateQueries({ queryKey: ['product_requests'] });
    },
  });
}
