-- Technical-data presets: per-category / per-subcategory rows that pre-fill the
-- "Technical data" tab of a new product. Like form_sections, a preset is shared
-- at category level when subcategory_id is null, or scoped to one subcategory.
-- Reads: any authenticated user; writes: admins only (public.is_admin()).

create table if not exists public.form_tech_presets (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  subcategory_id uuid references public.subcategories(id) on delete cascade,
  field text not null,
  default_value text not null default '',
  unit text not null default '',
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists form_tech_presets_category_id_idx on public.form_tech_presets (category_id);
create index if not exists form_tech_presets_subcategory_id_idx on public.form_tech_presets (subcategory_id);

alter table public.form_tech_presets enable row level security;
drop policy if exists form_tech_presets_select on public.form_tech_presets;
create policy form_tech_presets_select on public.form_tech_presets for select to authenticated using (true);
drop policy if exists form_tech_presets_write on public.form_tech_presets;
create policy form_tech_presets_write on public.form_tech_presets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Seed the classic lighting technical rows into the Lighting category so it keeps
-- its previous behaviour (idempotent: only if none exist yet).
do $$
declare v_cat uuid;
begin
  select id into v_cat from public.categories where name = 'Lighting';
  if v_cat is not null and not exists (select 1 from public.form_tech_presets where category_id = v_cat) then
    insert into public.form_tech_presets (category_id, field, default_value, unit, sort_order) values
      (v_cat, 'System lumens', '0', 'lm', 1),
      (v_cat, 'Color temperature', '0', 'K', 2),
      (v_cat, 'System wattage', '0', 'W', 3),
      (v_cat, 'MacAdam step', '0', 'SDCM', 4),
      (v_cat, 'Source lumens', '0', 'lm', 5),
      (v_cat, 'LED lifespan', '>50,000h L80 B10', 'h', 6),
      (v_cat, 'Source wattage', '0', 'W', 7),
      (v_cat, 'Luminous efficacy', '0', 'lm/W', 8),
      (v_cat, 'Emergency mode lumens', '0', 'lm', 9),
      (v_cat, 'Emission flux > 90 deg', '0', 'lm', 10),
      (v_cat, 'Light Output Ratio (L.O.R.)', '0', '%', 11),
      (v_cat, 'Control', 'On/Off', '-', 12),
      (v_cat, 'CRI (minimum)', '0', 'Ra', 13);
  end if;
end $$;
