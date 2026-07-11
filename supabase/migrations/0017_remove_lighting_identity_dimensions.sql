-- 0017_remove_lighting_identity_dimensions.sql
-- Reverses 0016: the physical measurements live only in the item-level
-- "Dimensions" section (width/height/depth), not in the Lighting → Product
-- identity template. The description composer builds the dimension token from
-- those product dimensions, gated by the fixture type:
--   • Track / Profile → "W x H x D mm"  (e.g. 9 x 13 x 2000mm)
--   • Linear (shape)  → length only     (e.g. 2000mm, from Depth)

delete from public.form_fields
where section_id = 'a3ca05f6-490e-4355-aad2-53008a6d3cc2'
  and field_key in ('width', 'height', 'length');
