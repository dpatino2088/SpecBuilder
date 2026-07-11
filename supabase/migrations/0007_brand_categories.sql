-- Link brands to the categories they sell in (many-to-many). When a category is
-- chosen in the builder, only its brands are offered. A brand with no links is
-- treated as global (available in every category) so existing data keeps working.

create table if not exists public.brand_categories (
  brand_id uuid not null references public.brands(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (brand_id, category_id)
);

create index if not exists brand_categories_category_idx on public.brand_categories (category_id);

alter table public.brand_categories enable row level security;

drop policy if exists brand_categories_select on public.brand_categories;
create policy brand_categories_select on public.brand_categories for select to authenticated using (true);

drop policy if exists brand_categories_insert on public.brand_categories;
create policy brand_categories_insert on public.brand_categories for insert to authenticated with check (true);

drop policy if exists brand_categories_delete on public.brand_categories;
create policy brand_categories_delete on public.brand_categories for delete to authenticated using (true);
