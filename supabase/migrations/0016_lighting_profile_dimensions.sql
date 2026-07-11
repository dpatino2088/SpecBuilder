-- 0016_lighting_profile_dimensions.sql
-- Linear tracks & aluminum profiles are described by a cross-section + length,
-- e.g. "9 x 13 x 2000mm" (width × height × length). Add Width and Height number
-- fields to Lighting → Product identity (Length already exists) and place them
-- right after Track/Profile. The description composer combines width/height/
-- length into a single "W x H x Lmm" token when a Track or Profile is selected.

insert into public.form_fields (section_id, field_key, label, type, unit, required, include_in_description, sort_order, active) values
  ('a3ca05f6-490e-4355-aad2-53008a6d3cc2', 'width', 'Width', 'number', 'mm', false, false, 7, true),
  ('a3ca05f6-490e-4355-aad2-53008a6d3cc2', 'height', 'Height', 'number', 'mm', false, false, 8, true);

-- Move the existing Length field to sit after Width/Height.
update public.form_fields set sort_order = 9 where field_key = 'length'
  and section_id = 'a3ca05f6-490e-4355-aad2-53008a6d3cc2';
