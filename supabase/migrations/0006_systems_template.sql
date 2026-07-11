-- Seed the "Systems" (furniture) category form: sections -> questions -> options.
-- Derived from real furniture spec sheets (office chair + table base). Field
-- types are single choice (select), text, number and Yes/No (boolean) — no
-- multi-select, because each product request is a single unique item.
-- Finish/color options store code (value) + name (label) separately so they can
-- feed the configured SKU. Idempotent: only seeds if the 'Seat' section is absent.

do $$
declare
  v_cat uuid;
  v_sec uuid;
  v_f uuid;
begin
  select id into v_cat from public.categories where name = 'Systems';
  if v_cat is null then return; end if;
  if exists (select 1 from public.form_sections where category_id = v_cat and title = 'Seat') then
    return;
  end if;

  -- 1 Seat
  insert into public.form_sections (category_id, title, sort_order) values (v_cat, 'Seat', 1) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'seat_adjust','Seat height / depth adjustment','select',1) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values
    (v_f,'fixed','Fixed',1),(v_f,'height','Height adjustable',2),(v_f,'height_depth','Height + depth adjustable',3);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'seat_foam','Foam type','text',2);

  -- 2 Backrest
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Backrest',2) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description) values (v_sec,'back_material','Backrest material','select',1,true) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'mesh','Mesh',1),(v_f,'fabric','Upholstered fabric',2);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'back_lumbar','Lumbar support','select',2) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'none','None',1),(v_f,'fixed','Fixed',2),(v_f,'height','Height adjustable',3);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'back_headrest','Headrest','select',3) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'none','No headrest',1),(v_f,'opt1d','Optional 1D (height)',2);

  -- 3 Armrests
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Armrests',3) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description) values (v_sec,'arm_type','Armrests','select',1,true) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'fixed','Fixed',1),(v_f,'2d','2D adjustable',2),(v_f,'4d','4D adjustable',3);

  -- 4 Frame / Base
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Frame / Base',4) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description) values (v_sec,'frame_material','Frame material','select',1,true) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'polymer9005','Black polymer 9005',1),(v_f,'cast_alu','Cast aluminum',2),(v_f,'extruded_alu','Extruded aluminum',3);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'base_material','Base material (chairs)','select',2) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'polymer','Black polymer',1),(v_f,'polished_alu','Polished aluminum',2);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'casters','Casters (chairs)','select',3) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'hard','Hard casters',1),(v_f,'soft','Soft casters',2);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'base_diameter','Base diameter (tables)','select',4) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'d965','Dia 965',1),(v_f,'d1300','Dia 1300',2),(v_f,'900x900','900 x 900',3),(v_f,'1200x900','1200 x 900',4);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'feet','Feet','select',5) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'poly_adj','Adjustable polyethylene',1);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'spider_base','Spider base (tables)','select',6) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'cast_iron','Sandblasted cast iron',1);

  -- 5 Finish (code + name)
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Finish',5) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description) values (v_sec,'finish_color','Finish color / code','select',1,true) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values
    (v_f,'BI100','BI100',1),(v_f,'GA','GA',2),(v_f,'9007','9007',3),(v_f,'MG','MG',4),(v_f,'SA100','SA100',5),
    (v_f,'BI100E','BI100 (exterior)',6),(v_f,'GAE','GA (exterior)',7),(v_f,'9007E','9007 (exterior)',8),(v_f,'MGE','MG (exterior)',9),(v_f,'SA100E','SA100 (exterior)',10);
  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description) values (v_sec,'use','Use','select',2,true) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'interior','Interior',1),(v_f,'exterior','Exterior',2);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'upholstery','Upholstery (fabric / mesh)','select',3) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'fabric_black','Black stock fabric',1),(v_f,'mesh_black','Black mesh',2);

  -- 6 Dimensions
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Dimensions',6) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, unit, sort_order) values (v_sec,'dim_height','Height','number','mm',1);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'dim_wl','Width x Length','text',2);

  -- 7 Compliance (single item -> plain text, not multi-select)
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Compliance',7) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, help, sort_order) values (v_sec,'product_cert','Product certifications','text','e.g. UNE EN 1335-1, ISO 24496, BIFMA',1);
  insert into public.form_fields (section_id, field_key, label, type, help, sort_order) values (v_sec,'company_cert','Company certifications','text','e.g. ISO 14001, ISO 9001',2);

  -- 8 Sustainability
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Sustainability',8) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, unit, sort_order) values (v_sec,'recyclability','Material recyclability %','number','%',1);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'pvc_free','PVC free','boolean',2);
end $$;
