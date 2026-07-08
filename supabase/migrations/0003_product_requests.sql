-- Product Requests: converts SpecBuilder into a purchasing-request tool.
--   brands                  catalog for the Brand dropdown
--   product_requests        a request/batch (groups several product lines)
--   product_request_items   each product line (was spec_sheets; reuses the
--                           Builder jsonb payload + commercial columns)
-- Shared team tool: any authenticated user can read/write. Soft delete via deleted_at.

-- ── Brands catalog ──────────────────────────────────────────────────────────
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.brands enable row level security;

drop policy if exists brands_select on public.brands;
create policy brands_select on public.brands for select to authenticated using (true);

drop policy if exists brands_insert on public.brands;
create policy brands_insert on public.brands for insert to authenticated with check (true);

drop policy if exists brands_update on public.brands;
create policy brands_update on public.brands for update to authenticated using (true) with check (true);

insert into public.brands (name) values
  ('Luken Lighting'),
  ('Flos Architectural'),
  ('Arquiluz')
on conflict (name) do nothing;

-- ── Product requests (batch) ────────────────────────────────────────────────
create sequence if not exists public.product_requests_no_seq;

create table if not exists public.product_requests (
  id uuid primary key default gen_random_uuid(),
  req_no bigint not null default nextval('public.product_requests_no_seq'),
  note text not null default '',
  status text not null default 'pending' check (status in ('pending','in_progress','completed')),
  requested_by uuid references public.profiles(id) on delete set null,
  completed_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists product_requests_deleted_at_idx on public.product_requests (deleted_at);
create index if not exists product_requests_updated_at_idx on public.product_requests (updated_at desc);

drop trigger if exists trg_product_requests_updated_at on public.product_requests;
create trigger trg_product_requests_updated_at
  before update on public.product_requests
  for each row execute function public.set_updated_at();

alter table public.product_requests enable row level security;

drop policy if exists product_requests_select on public.product_requests;
create policy product_requests_select on public.product_requests for select to authenticated using (true);

drop policy if exists product_requests_insert on public.product_requests;
create policy product_requests_insert on public.product_requests for insert to authenticated with check (true);

drop policy if exists product_requests_update on public.product_requests;
create policy product_requests_update on public.product_requests for update to authenticated using (true) with check (true);

drop policy if exists product_requests_delete on public.product_requests;
create policy product_requests_delete on public.product_requests for delete to authenticated using (true);

-- ── Convert spec_sheets -> product_request_items ────────────────────────────
-- Reuses the existing jsonb Builder payload table as the per-product line.
do $$
begin
  if exists (select 1 from information_schema.tables
             where table_schema = 'public' and table_name = 'spec_sheets')
     and not exists (select 1 from information_schema.tables
             where table_schema = 'public' and table_name = 'product_request_items') then
    alter table public.spec_sheets rename to product_request_items;
  end if;
end $$;

alter table public.product_request_items
  add column if not exists request_id uuid references public.product_requests(id) on delete cascade,
  add column if not exists brand_id uuid references public.brands(id) on delete set null,
  add column if not exists manufacturer_sku text not null default '',
  add column if not exists list_price numeric,
  add column if not exists currency text not null default 'USD',
  add column if not exists discount_pct numeric,
  add column if not exists category text not null default '',
  add column if not exists subcategory text not null default '';

create index if not exists product_request_items_request_id_idx
  on public.product_request_items (request_id);
