// Attachments library data layer — a repository of reference files (technical
// sheets, spec PDFs, Excel price lists, etc.) tagged by category, subcategory
// and vendor so they are easy to find and filter.
//
// Files live in the private `attachments` storage bucket; downloads use signed
// URLs. Metadata (title, tags, uploader) lives in public.attachments.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';

const BUCKET = 'attachments';

export interface AttachmentFilters {
  categoryId: string | null;
  subcategoryId: string | null;
  vendor: string | null;
  search: string;
}

export interface Attachment {
  id: string;
  title: string;
  description: string | null;
  storage_path: string;
  file_name: string;
  mime_type: string | null;
  size_bytes: number | null;
  category_id: string | null;
  subcategory_id: string | null;
  brand_id: string | null;
  vendor: string | null;
  uploaded_by: string | null;
  created_at: string;
  category?: { name: string } | null;
  subcategory?: { name: string } | null;
  brand?: { name: string } | null;
}

export interface NewAttachment {
  title: string;
  description?: string;
  categoryId?: string | null;
  subcategoryId?: string | null;
  brandId?: string | null;
  vendor?: string | null;
  file: File;
}

export const attachmentsKeys = {
  all: ['attachments'] as const,
  list: (f: AttachmentFilters) =>
    ['attachments', 'list', f.categoryId ?? 'all', f.subcategoryId ?? 'all', f.vendor ?? 'all', f.search.trim().toLowerCase()] as const,
};

const SELECT =
  '*, category:categories(name), subcategory:subcategories(name), brand:brands(name)';

export function useAttachments(filters: AttachmentFilters) {
  return useQuery({
    queryKey: attachmentsKeys.list(filters),
    queryFn: async (): Promise<Attachment[]> => {
      let q = supabase.from('attachments').select(SELECT).order('created_at', { ascending: false });
      if (filters.categoryId) q = q.eq('category_id', filters.categoryId);
      if (filters.subcategoryId) q = q.eq('subcategory_id', filters.subcategoryId);
      if (filters.vendor) q = q.eq('vendor', filters.vendor);
      const term = filters.search.trim();
      if (term) q = q.or(`title.ilike.%${term}%,file_name.ilike.%${term}%,description.ilike.%${term}%`);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as Attachment[];
    },
  });
}

function sanitizeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function useUploadAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewAttachment): Promise<Attachment> => {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) throw new Error('Not authenticated');

      const path = `${crypto.randomUUID()}/${sanitizeName(input.file.name)}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, input.file, {
        contentType: input.file.type || undefined,
        upsert: false,
      });
      if (upErr) throw upErr;

      const { data, error } = await supabase
        .from('attachments')
        .insert({
          title: input.title.trim(),
          description: input.description?.trim() || null,
          storage_path: path,
          file_name: input.file.name,
          mime_type: input.file.type || null,
          size_bytes: input.file.size,
          category_id: input.categoryId || null,
          subcategory_id: input.subcategoryId || null,
          brand_id: input.brandId || null,
          vendor: input.vendor?.trim() || null,
          uploaded_by: uid,
        })
        .select(SELECT)
        .single();
      if (error) {
        // Roll back the orphaned file if the metadata insert fails.
        await supabase.storage.from(BUCKET).remove([path]);
        throw error;
      }
      return data as unknown as Attachment;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: attachmentsKeys.all }),
  });
}

export function useDeleteAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (att: Attachment): Promise<void> => {
      const { error } = await supabase.from('attachments').delete().eq('id', att.id);
      if (error) throw error;
      await supabase.storage.from(BUCKET).remove([att.storage_path]);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: attachmentsKeys.all }),
  });
}

/** Create a short-lived signed URL to view/download a private file. */
export async function getAttachmentUrl(storagePath: string, download = false): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, 60, download ? { download: true } : undefined);
  if (error) throw error;
  return data.signedUrl;
}
