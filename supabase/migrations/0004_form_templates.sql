-- Form templates: configurable per-category / per-subcategory question sets.
--   categories          top-level rubro (Lighting, Automation, Furniture…)
--   subcategories       Chair, Desk, Spotlight… (belong to a category)
--   form_sections       groups of questions (Identity, Light quality…). A section
--                       is either category-level (shared by all subcategories) when
--                       subcategory_id is null, or subcategory-specific.
--   form_fields         a question inside a section (select / boolean / text /
--                       number / textarea). include_in_description feeds the auto
--                       description composer.
--   form_field_options  options for select fields (value + human label).
-- Reads: any authenticated user. Writes: admins only (public.is_admin()).

-- ── Categories ──────────────────────────────────────────────────────────────
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ── Subcategories ───────────────────────────────────────────────────────────
create table if not exists public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (category_id, name)
);
create index if not exists subcategories_category_id_idx on public.subcategories (category_id);

-- ── Form sections ───────────────────────────────────────────────────────────
create table if not exists public.form_sections (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  subcategory_id uuid references public.subcategories(id) on delete cascade,
  title text not null,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists form_sections_category_id_idx on public.form_sections (category_id);
create index if not exists form_sections_subcategory_id_idx on public.form_sections (subcategory_id);

-- ── Form fields ─────────────────────────────────────────────────────────────
create table if not exists public.form_fields (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.form_sections(id) on delete cascade,
  field_key text not null,
  label text not null,
  help text not null default '',
  type text not null default 'select'
    check (type in ('select','boolean','text','number','textarea')),
  unit text not null default '',
  required boolean not null default false,
  include_in_description boolean not null default false,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (section_id, field_key)
);
create index if not exists form_fields_section_id_idx on public.form_fields (section_id);

-- ── Field options (for select fields) ───────────────────────────────────────
create table if not exists public.form_field_options (
  id uuid primary key default gen_random_uuid(),
  field_id uuid not null references public.form_fields(id) on delete cascade,
  value text not null,
  label text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists form_field_options_field_id_idx on public.form_field_options (field_id);

-- ── Link product lines to catalog category/subcategory (keep text cols too) ──
alter table public.product_request_items
  add column if not exists category_id uuid references public.categories(id) on delete set null,
  add column if not exists subcategory_id uuid references public.subcategories(id) on delete set null;

-- ── RLS: read = authenticated, write = admin ─────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['categories','subcategories','form_sections','form_fields','form_field_options']
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists %I on public.%I;', t||'_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (true);', t||'_select', t);
    execute format('drop policy if exists %I on public.%I;', t||'_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin());', t||'_write', t);
  end loop;
end $$;

-- ── Seed: Lighting template (idempotent — only if not already present) ───────
do $$
declare
  v_cat uuid;
  v_sec uuid;
  v_field uuid;
begin
  insert into public.categories (name, sort_order)
  values ('Lighting', 0)
  on conflict (name) do nothing;

  select id into v_cat from public.categories where name = 'Lighting';

  -- Only seed sections/fields once.
  if exists (select 1 from public.form_sections where category_id = v_cat) then
    return;
  end if;

  -- 1 · Product identity
  insert into public.form_sections (category_id, title, sort_order)
  values (v_cat, 'Product identity', 1) returning id into v_sec;

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'dim', 'Fixture size / type', 'select', 1, false) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'MR16','MR16',1),(v_field,'MR11','MR11',2),(v_field,'A19','A19',3),(v_field,'A21','A21',4),
    (v_field,'PAR16','PAR16',5),(v_field,'PAR20','PAR20',6),(v_field,'PAR30','PAR30',7),(v_field,'PAR38','PAR38',8),
    (v_field,'BR30','BR30',9),(v_field,'BR40','BR40',10),(v_field,'T8','T8',11),(v_field,'T5','T5',12);

  insert into public.form_fields (section_id, field_key, label, type, sort_order)
  values (v_sec, 'dimCustom', 'Custom size (mm)', 'text', 2);

  insert into public.form_fields (section_id, field_key, label, type, sort_order)
  values (v_sec, 'shape', 'Shape', 'select', 3) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'R','Round',1),(v_field,'S','Square',2),(v_field,'L','Linear',3),(v_field,'RT','Rectangular',4);

  insert into public.form_fields (section_id, field_key, label, type, unit, sort_order)
  values (v_sec, 'length', 'Length', 'number', 'mm', 4);

  -- 2 · Light source
  insert into public.form_sections (category_id, title, sort_order)
  values (v_cat, 'Light source', 2) returning id into v_sec;

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'source', 'Source type', 'select', 1, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'LED','LED',1),(v_field,'HAL','Halogen',2),(v_field,'RTF','Retrofit',3),(v_field,'MOD','Module',4);

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'socket', 'Socket', 'select', 2, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'MOD','Integrated module',1),(v_field,'GU10','GU10 socket',2),(v_field,'GU5.3','GU5.3 socket',3),
    (v_field,'E26','E26 socket',4),(v_field,'E27','E27 socket',5),(v_field,'G13','G13 (T8)',6),(v_field,'G5','G5 (T5)',7);

  -- 3 · Trim & finish
  insert into public.form_sections (category_id, title, sort_order)
  values (v_cat, 'Trim & finish', 3) returning id into v_sec;

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'trim', 'Trim type', 'select', 1, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'TRM','Trimmed',1),(v_field,'TRL','Trimless',2);

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'color', 'Color / finish', 'select', 2, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'WH','White',1),(v_field,'BK','Black',2),(v_field,'BZ','Bronze',3),(v_field,'GD','Gold',4),
    (v_field,'CH','Chrome',5),(v_field,'SN','Satin Nickel',6),(v_field,'GR','Gray',7),
    (v_field,'WH/BK','White trim / Black diffuser',8),(v_field,'BK/WH','Black trim / White diffuser',9),
    (v_field,'BZ/WH','Bronze trim / White diffuser',10),(v_field,'GD/WH','Gold trim / White diffuser',11);

  -- 4 · Light quality
  insert into public.form_sections (category_id, title, sort_order)
  values (v_cat, 'Light quality', 4) returning id into v_sec;

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'cri', 'CRI', 'select', 1, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'CR80','CRI 80+',1),(v_field,'CR90','CRI 90+',2),(v_field,'CR95','CRI 95+',3),(v_field,'CR100','CRI 100',4);

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'cct', 'CCT', 'select', 2, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'CT22','2200K warm amber',1),(v_field,'CT27','2700K warm white',2),(v_field,'CT30','3000K soft white',3),
    (v_field,'CT35','3500K neutral',4),(v_field,'CT40','4000K cool white',5),(v_field,'CT50','5000K daylight',6),
    (v_field,'CTUN','Tunable white',7);

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'optic', 'Beam / optic', 'select', 3, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'OP10','10 deg beam',1),(v_field,'OP15','15 deg beam',2),(v_field,'OP24','24 deg beam',3),(v_field,'OP25','25 deg beam',4),
    (v_field,'OP36','36 deg beam',5),(v_field,'OP50','50 deg beam',6),(v_field,'OP60','60 deg beam',7),(v_field,'OP90','90 deg beam',8),
    (v_field,'OP112','112 deg beam',9);

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'watts', 'Wattage', 'select', 4, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'WT3','3W',1),(v_field,'WT4','4W',2),(v_field,'WT6','6W',3),(v_field,'WT7','7W',4),(v_field,'WT9','9W',5),
    (v_field,'WT10','10W',6),(v_field,'WT12','12W',7),(v_field,'WT13','13W',8),(v_field,'WT15','15W',9),
    (v_field,'WT20','20W',10),(v_field,'WT30','30W',11),(v_field,'WT35','35W',12),(v_field,'WT50','50W',13);

  -- 5 · Driver & control
  insert into public.form_sections (category_id, title, sort_order)
  values (v_cat, 'Driver & control', 5) returning id into v_sec;

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'driver', 'Driver type', 'select', 1, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'INT','Integrated driver',1),(v_field,'EXT','External driver',2),
    (v_field,'RMCC','Remote CC driver',3),(v_field,'RMCV','Remote CV driver',4);

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'driverV', 'Voltage / current', 'select', 2, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'120V','120V',1),(v_field,'240V','240V',2),(v_field,'277V','277V',3),(v_field,'24V','24V DC',4),
    (v_field,'12V','12V DC',5),(v_field,'32V','32V AC',6),(v_field,'180MA','180mA',7),(v_field,'250MA','250mA',8),
    (v_field,'350MA','350mA',9),(v_field,'500MA','500mA',10),(v_field,'700MA','700mA',11),(v_field,'900MA','900mA',12);

  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'ctrl', 'Dimming / control', 'select', 3, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'ND','Non-dimmable',1),(v_field,'PHD','Phase dimmable',2),(v_field,'010','0-10V dimming',3),
    (v_field,'DALI','DALI',4),(v_field,'DMX','DMX',5),(v_field,'RFD','RF dimmable',6);

  -- 6 · Version
  insert into public.form_sections (category_id, title, sort_order)
  values (v_cat, 'Version', 6) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order)
  values (v_sec, 'version', 'Version', 'select', 1) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'V2','Version 2',1),(v_field,'V3','Version 3',2),(v_field,'V4','Version 4',3);

  -- 7 · Mounting
  insert into public.form_sections (category_id, title, sort_order)
  values (v_cat, 'Mounting', 7) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description)
  values (v_sec, 'montaje', 'Mounting type', 'select', 1, true) returning id into v_field;
  insert into public.form_field_options (field_id, value, label, sort_order) values
    (v_field,'Recessed','Recessed',1),(v_field,'Surface mounted','Surface mounted',2),
    (v_field,'Suspended / Pendant','Suspended / Pendant',3),(v_field,'Ceiling mounted','Ceiling mounted',4),
    (v_field,'Wall mounted','Wall mounted',5),(v_field,'Track mounted','Track mounted',6),
    (v_field,'Linear / Trunking','Linear / Trunking',7),(v_field,'In-ground / In-grade','In-ground / In-grade',8),
    (v_field,'Floor standing','Floor standing',9),(v_field,'Table / Desk','Table / Desk',10),
    (v_field,'Portable','Portable',11),(v_field,'Bollard / Post','Bollard / Post',12),
    (v_field,'Pole mounted','Pole mounted',13),(v_field,'Step / Stair','Step / Stair',14),
    (v_field,'Underwater','Underwater',15);
end $$;
