-- 0013_attachments.sql
-- Technical-sheet library: a private storage bucket + a metadata table so users
-- can upload/download reference files (PDF, Excel, etc.) filtered by category,
-- subcategory and vendor.
--
-- Reads: any authenticated user. Insert: any authenticated user (must own the
-- row). Update/Delete: the uploader or an admin (public.is_admin()).

create extension if not exists pgcrypto;

-- ── Metadata table ──────────────────────────────────────────────────────────
create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  storage_path text not null unique,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  category_id uuid references public.categories(id) on delete set null,
  subcategory_id uuid references public.subcategories(id) on delete set null,
  brand_id uuid references public.brands(id) on delete set null,
  vendor text,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists attachments_category_idx on public.attachments (category_id);
create index if not exists attachments_subcategory_idx on public.attachments (subcategory_id);
create index if not exists attachments_vendor_idx on public.attachments (vendor);
create index if not exists attachments_created_idx on public.attachments (created_at desc);

alter table public.attachments enable row level security;

drop policy if exists attachments_read on public.attachments;
create policy attachments_read on public.attachments
  for select to authenticated using (true);

drop policy if exists attachments_insert on public.attachments;
create policy attachments_insert on public.attachments
  for insert to authenticated with check (uploaded_by = auth.uid());

drop policy if exists attachments_update on public.attachments;
create policy attachments_update on public.attachments
  for update to authenticated
  using (uploaded_by = auth.uid() or public.is_admin())
  with check (uploaded_by = auth.uid() or public.is_admin());

drop policy if exists attachments_delete on public.attachments;
create policy attachments_delete on public.attachments
  for delete to authenticated
  using (uploaded_by = auth.uid() or public.is_admin());

-- ── Storage bucket (private; downloads via signed URLs) ─────────────────────
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false)
on conflict (id) do nothing;

drop policy if exists "attachments_obj_read" on storage.objects;
create policy "attachments_obj_read" on storage.objects
  for select to authenticated using (bucket_id = 'attachments');

drop policy if exists "attachments_obj_insert" on storage.objects;
create policy "attachments_obj_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'attachments');

drop policy if exists "attachments_obj_delete" on storage.objects;
create policy "attachments_obj_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'attachments' and (owner = auth.uid() or public.is_admin()));
