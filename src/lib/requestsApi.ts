// Product requests (batches) data layer — Supabase CRUD + React Query hooks.
// A request groups several product lines (product_request_items). Status lives
// on the request. Soft delete via `deleted_at`.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';

export type RequestStatus = 'pending' | 'in_progress' | 'completed';

export interface RequesterRef {
  email: string | null;
  full_name: string | null;
}

export interface RequestListItem {
  id: string;
  req_no: number;
  note: string;
  status: RequestStatus;
  requested_by: string | null;
  completed_by: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  requester: RequesterRef | null;
  items: { count: number }[];
}

export type RequestRow = Omit<RequestListItem, 'items'>;

export const requestsKeys = {
  all: ['product_requests'] as const,
  list: (trashed: boolean) => ['product_requests', 'list', trashed] as const,
  detail: (id: string) => ['product_requests', 'detail', id] as const,
};

const LIST_SELECT =
  'id, req_no, note, status, requested_by, completed_by, completed_at, created_at, updated_at, deleted_at,' +
  ' requester:profiles!product_requests_requested_by_fkey(email, full_name),' +
  ' items:product_request_items(count)';

const DETAIL_SELECT =
  'id, req_no, note, status, requested_by, completed_by, completed_at, created_at, updated_at, deleted_at,' +
  ' requester:profiles!product_requests_requested_by_fkey(email, full_name)';

/** Number of product lines from the embedded aggregate count. */
export function requestItemCount(row: Pick<RequestListItem, 'items'>): number {
  return row.items?.[0]?.count ?? 0;
}

export function useRequestsList(trashed = false) {
  return useQuery({
    queryKey: requestsKeys.list(trashed),
    queryFn: async (): Promise<RequestListItem[]> => {
      let query = supabase
        .from('product_requests')
        .select(LIST_SELECT)
        .order('created_at', { ascending: false });
      query = trashed ? query.not('deleted_at', 'is', null) : query.is('deleted_at', null);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as RequestListItem[];
    },
  });
}

export function useRequest(id: string | null) {
  return useQuery({
    queryKey: id ? requestsKeys.detail(id) : ['product_requests', 'detail', 'none'],
    enabled: Boolean(id),
    queryFn: async (): Promise<RequestRow> => {
      const { data, error } = await supabase
        .from('product_requests')
        .select(DETAIL_SELECT)
        .eq('id', id as string)
        .single();
      if (error) throw error;
      return data as unknown as RequestRow;
    },
  });
}

export function useCreateRequest() {
  const qc = useQueryClient();
  return useMutation<RequestRow, Error, string>({
    mutationFn: async (note): Promise<RequestRow> => {
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('product_requests')
        .insert({ note, requested_by: userData.user?.id ?? null })
        .select(DETAIL_SELECT)
        .single();
      if (error) throw error;
      return data as unknown as RequestRow;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: requestsKeys.all }),
  });
}

export function useUpdateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      note,
      status,
    }: {
      id: string;
      note?: string;
      status?: RequestStatus;
    }): Promise<RequestRow> => {
      const patch: Record<string, unknown> = {};
      if (note !== undefined) patch.note = note;
      if (status !== undefined) {
        patch.status = status;
        if (status === 'completed') {
          const { data: userData } = await supabase.auth.getUser();
          patch.completed_at = new Date().toISOString();
          patch.completed_by = userData.user?.id ?? null;
        } else {
          patch.completed_at = null;
          patch.completed_by = null;
        }
      }
      const { data, error } = await supabase
        .from('product_requests')
        .update(patch)
        .eq('id', id)
        .select(DETAIL_SELECT)
        .single();
      if (error) throw error;
      return data as unknown as RequestRow;
    },
    onSuccess: (row) => {
      qc.setQueryData(requestsKeys.detail(row.id), row);
      qc.invalidateQueries({ queryKey: requestsKeys.all });
    },
  });
}

export function useSoftDeleteRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('product_requests')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: requestsKeys.all }),
  });
}

export function useRestoreRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('product_requests')
        .update({ deleted_at: null })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: requestsKeys.all }),
  });
}

export function useHardDeleteRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('product_requests').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: requestsKeys.all }),
  });
}
