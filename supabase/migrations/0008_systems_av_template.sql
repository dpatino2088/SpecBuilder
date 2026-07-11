-- "Systems" category: integration / AV / networking gear. Subcategories classify
-- the item (Lighting Control, Networks, Sound System) while the questions are a
-- single shared set (subcategory_id null) common to all system products.
-- Single-item oriented: single choice / text / number only, no multi-select.
-- Idempotent: skips if a 'Systems' category already exists.

do $$
declare
  v_cat uuid;
  v_sec uuid;
  v_f uuid;
begin
  if exists (select 1 from public.categories where name = 'Systems') then
    return;
  end if;

  insert into public.categories (name, sort_order) values ('Systems', 2) returning id into v_cat;

  -- Subcategories (classification only; questions are shared)
  insert into public.subcategories (category_id, name, sort_order) values
    (v_cat, 'Lighting Control', 0),
    (v_cat, 'Networks', 1),
    (v_cat, 'Sound System', 2);

  -- 1 Identity
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Identity',1) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'system_series','Series / model line','text',1);
  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description) values (v_sec,'form_factor','Form factor','select',2,true) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values
    (v_f,'standalone','Standalone device',1),(v_f,'controller','Controller / processor',2),(v_f,'rack','Rack unit',3),
    (v_f,'module','Module',4),(v_f,'in_wall','In-wall',5),(v_f,'keypad','Keypad',6),(v_f,'speaker','Speaker',7),
    (v_f,'access_point','Access point',8);

  -- 2 Ecosystem & Compatibility
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Ecosystem & Compatibility',2) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description) values (v_sec,'ecosystem','Ecosystem / platform','select',1,true) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values
    (v_f,'lutron','Lutron',1),(v_f,'control4','Control4',2),(v_f,'crestron','Crestron',3),(v_f,'savant','Savant',4),
    (v_f,'knx','KNX',5),(v_f,'sonos','Sonos',6),(v_f,'denon','Denon / HEOS',7),(v_f,'ubiquiti','Ubiquiti',8),
    (v_f,'cisco','Cisco',9),(v_f,'aruba','Aruba',10),(v_f,'other','Other',11);
  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description) values (v_sec,'connectivity','Connectivity','select',2,true) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values
    (v_f,'ethernet','Wired Ethernet',1),(v_f,'wifi','Wi-Fi',2),(v_f,'poe','PoE',3),(v_f,'zigbee','Zigbee',4),
    (v_f,'zwave','Z-Wave',5),(v_f,'bluetooth','Bluetooth',6),(v_f,'rf','RF (433/868 MHz)',7),(v_f,'dali','DALI',8),
    (v_f,'optical','Optical / Toslink',9);
  insert into public.form_fields (section_id, field_key, label, type, help, sort_order) values (v_sec,'integration_notes','Integration / protocol notes','text','e.g. native Control4 driver, RS-232, API',3);

  -- 3 Power
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Power',3) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'power_source','Power source','select',1) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values
    (v_f,'poe','PoE',1),(v_f,'ac','AC mains',2),(v_f,'dc','DC adapter',3),(v_f,'battery','Battery',4),(v_f,'bus','Bus-powered',5);
  insert into public.form_fields (section_id, field_key, label, type, unit, sort_order) values (v_sec,'power_w','Power consumption','number','W',2);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'voltage','Voltage','select',3) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values
    (v_f,'120','120 V',1),(v_f,'230','230 V',2),(v_f,'24dc','24 V DC',3),(v_f,'12dc','12 V DC',4),(v_f,'poe','PoE',5);

  -- 4 Installation
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Installation',4) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, sort_order, include_in_description) values (v_sec,'mounting','Mounting','select',1,true) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values
    (v_f,'rack','Rack (19 in)',1),(v_f,'wall','Wall',2),(v_f,'ceiling','Ceiling',3),(v_f,'din','DIN rail',4),
    (v_f,'surface','Surface',5),(v_f,'in_wall','In-wall',6),(v_f,'desktop','Desktop',7),(v_f,'outdoor','Outdoor enclosure',8);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'location','Location','select',2) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values (v_f,'indoor','Indoor',1),(v_f,'outdoor','Outdoor',2);
  insert into public.form_fields (section_id, field_key, label, type, sort_order) values (v_sec,'ip_rating','IP rating','select',3) returning id into v_f;
  insert into public.form_field_options (field_id,value,label,sort_order) values
    (v_f,'ip20','IP20',1),(v_f,'ip44','IP44',2),(v_f,'ip54','IP54',3),(v_f,'ip65','IP65',4),(v_f,'ip67','IP67',5);

  -- 5 Capacity & Ports
  insert into public.form_sections (category_id, title, sort_order) values (v_cat,'Capacity & Ports',5) returning id into v_sec;
  insert into public.form_fields (section_id, field_key, label, type, help, sort_order) values (v_sec,'ports_channels','Ports / channels / zones','text','e.g. 8x RJ45 PoE + 2x SFP, or 4 audio zones',1);
  insert into public.form_fields (section_id, field_key, label, type, help, sort_order) values (v_sec,'capacity','Capacity / load','text','e.g. 16 dimmer channels 300W each, or 150W/ch @ 8 ohm',2);
end $$;
