// Form templates data layer — categories, subcategories and the per-category /
// per-subcategory question sets (sections → fields → options). Reads for any
// authenticated user; writes are admin-only (enforced by RLS via is_admin()).

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';

export type FieldType = 'select' | 'boolean' | 'text' | 'number' | 'textarea';

export interface Category {
  id: string;
  name: string;
  active: boolean;
  sort_order: number;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  active: boolean;
  sort_order: number;
}

export interface FieldOption {
  id: string;
  field_id: string;
  value: string;
  label: string;
  sort_order: number;
}

export interface FormField {
  id: string;
  section_id: string;
  field_key: string;
  label: string;
  help: string;
  type: FieldType;
  unit: string;
  required: boolean;
  include_in_description: boolean;
  sort_order: number;
  active: boolean;
  options: FieldOption[];
}

export interface FormSection {
  id: string;
  category_id: string;
  subcategory_id: string | null;
  title: string;
  sort_order: number;
  active: boolean;
  fields: FormField[];
}

export interface TechPreset {
  id: string;
  category_id: string;
  subcategory_id: string | null;
  field: string;
  default_value: string;
  unit: string;
  sort_order: number;
  active: boolean;
}

export const templateKeys = {
  all: ['form_templates'] as const,
  categories: (includeInactive: boolean) => ['form_templates', 'categories', includeInactive] as const,
  subcategories: (categoryId: string, includeInactive: boolean) =>
    ['form_templates', 'subcategories', categoryId, includeInactive] as const,
  template: (categoryId: string | null, subcategoryId: string | null) =>
    ['form_templates', 'resolved', categoryId ?? 'none', subcategoryId ?? 'none'] as const,
  adminSections: (categoryId: string) => ['form_templates', 'admin_sections', categoryId] as const,
  techPresets: (categoryId: string | null, subcategoryId: string | null) =>
    ['form_templates', 'tech_presets', categoryId ?? 'none', subcategoryId ?? 'none'] as const,
  adminTechPresets: (categoryId: string) => ['form_templates', 'admin_tech_presets', categoryId] as const,
};

const SECTION_SELECT = '*, fields:form_fields(*, options:form_field_options(*))';

function sortSection(s: FormSection): FormSection {
  const fields = [...(s.fields ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((f) => ({ ...f, options: [...(f.options ?? [])].sort((a, b) => a.sort_order - b.sort_order) }));
  return { ...s, fields };
}

// ── Categories ────────────────────────────────────────────────────────────
export function useCategories(includeInactive = false) {
  return useQuery({
    queryKey: templateKeys.categories(includeInactive),
    queryFn: async (): Promise<Category[]> => {
      let q = supabase.from('categories').select('*').order('sort_order').order('name');
      if (!includeInactive) q = q.eq('active', true);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Category[];
    },
  });
}

export function useSubcategories(categoryId: string | null, includeInactive = false) {
  return useQuery({
    queryKey: templateKeys.subcategories(categoryId ?? 'none', includeInactive),
    enabled: Boolean(categoryId),
    queryFn: async (): Promise<Subcategory[]> => {
      let q = supabase
        .from('subcategories')
        .select('*')
        .eq('category_id', categoryId as string)
        .order('sort_order')
        .order('name');
      if (!includeInactive) q = q.eq('active', true);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Subcategory[];
    },
  });
}

// ── Resolved template used by the builder ───────────────────────────────────
// Sections can be shared at category level (subcategory_id null) or scoped to a
// subcategory. Subcategories are optional — categories like Lighting use only
// category-level sections.
export function useFormTemplate(categoryId: string | null, subcategoryId: string | null) {
  return useQuery({
    queryKey: templateKeys.template(categoryId, subcategoryId),
    enabled: Boolean(categoryId),
    queryFn: async (): Promise<FormSection[]> => {
      let q = supabase
        .from('form_sections')
        .select(SECTION_SELECT)
        .eq('category_id', categoryId as string)
        .eq('active', true);
      q = subcategoryId
        ? q.or(`subcategory_id.is.null,subcategory_id.eq.${subcategoryId}`)
        : q.is('subcategory_id', null);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? [])
        .map((s) => sortSection(s as unknown as FormSection))
        .map((s) => ({ ...s, fields: s.fields.filter((f) => f.active) }))
        .sort((a, b) => a.sort_order - b.sort_order);
    },
  });
}

// ── Technical-data presets (resolved for the builder) ───────────────────────
export function useTechPresets(categoryId: string | null, subcategoryId: string | null) {
  return useQuery({
    queryKey: templateKeys.techPresets(categoryId, subcategoryId),
    enabled: Boolean(categoryId),
    queryFn: async (): Promise<TechPreset[]> => {
      let q = supabase
        .from('form_tech_presets')
        .select('*')
        .eq('category_id', categoryId as string)
        .eq('active', true);
      q = subcategoryId
        ? q.or(`subcategory_id.is.null,subcategory_id.eq.${subcategoryId}`)
        : q.is('subcategory_id', null);
      const { data, error } = await q.order('sort_order');
      if (error) throw error;
      return (data ?? []) as TechPreset[];
    },
  });
}

// ── Admin: all tech presets for a category (incl. inactive) ─────────────────
export function useAdminTechPresets(categoryId: string | null) {
  return useQuery({
    queryKey: templateKeys.adminTechPresets(categoryId ?? 'none'),
    enabled: Boolean(categoryId),
    queryFn: async (): Promise<TechPreset[]> => {
      const { data, error } = await supabase
        .from('form_tech_presets')
        .select('*')
        .eq('category_id', categoryId as string)
        .order('sort_order');
      if (error) throw error;
      return (data ?? []) as TechPreset[];
    },
  });
}

// ── Admin: full section tree for a category (incl. inactive) ─────────────────
export function useAdminSections(categoryId: string | null) {
  return useQuery({
    queryKey: templateKeys.adminSections(categoryId ?? 'none'),
    enabled: Boolean(categoryId),
    queryFn: async (): Promise<FormSection[]> => {
      const { data, error } = await supabase
        .from('form_sections')
        .select(SECTION_SELECT)
        .eq('category_id', categoryId as string);
      if (error) throw error;
      return (data ?? []).map((s) => sortSection(s as unknown as FormSection)).sort((a, b) => a.sort_order - b.sort_order);
    },
  });
}

// ── Generic mutation helpers (admin) ────────────────────────────────────────
function useTableInsert<T>(table: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: Record<string, unknown>): Promise<T> => {
      const { data, error } = await supabase.from(table).insert(row).select('*').single();
      if (error) throw error;
      return data as T;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: templateKeys.all }),
  });
}

function useTableUpdate<T>(table: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Record<string, unknown> }): Promise<T> => {
      const { data, error } = await supabase.from(table).update(patch).eq('id', id).select('*').single();
      if (error) throw error;
      return data as T;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: templateKeys.all }),
  });
}

function useTableDelete(table: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: templateKeys.all }),
  });
}

export const useCreateCategory = () => useTableInsert<Category>('categories');
export const useUpdateCategory = () => useTableUpdate<Category>('categories');
export const useDeleteCategory = () => useTableDelete('categories');

export const useCreateSubcategory = () => useTableInsert<Subcategory>('subcategories');
export const useUpdateSubcategory = () => useTableUpdate<Subcategory>('subcategories');
export const useDeleteSubcategory = () => useTableDelete('subcategories');

export const useCreateSection = () => useTableInsert<FormSection>('form_sections');
export const useUpdateSection = () => useTableUpdate<FormSection>('form_sections');
export const useDeleteSection = () => useTableDelete('form_sections');

export const useCreateField = () => useTableInsert<FormField>('form_fields');
export const useUpdateField = () => useTableUpdate<FormField>('form_fields');
export const useDeleteField = () => useTableDelete('form_fields');

export const useCreateOption = () => useTableInsert<FieldOption>('form_field_options');
export const useUpdateOption = () => useTableUpdate<FieldOption>('form_field_options');
export const useDeleteOption = () => useTableDelete('form_field_options');

export const useCreateTechPreset = () => useTableInsert<TechPreset>('form_tech_presets');
export const useUpdateTechPreset = () => useTableUpdate<TechPreset>('form_tech_presets');
export const useDeleteTechPreset = () => useTableDelete('form_tech_presets');

// ── Duplicate a whole category template (subs → sections → fields → options) ──
export function useDuplicateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ sourceId, name }: { sourceId: string; name: string }): Promise<Category> => {
      const { data: srcCat, error: e1 } = await supabase.from('categories').select('*').eq('id', sourceId).single();
      if (e1) throw e1;

      const { data: newCat, error: e2 } = await supabase
        .from('categories')
        .insert({ name, active: true, sort_order: (srcCat.sort_order ?? 0) + 1 })
        .select('*')
        .single();
      if (e2) throw e2;

      // Subcategories (keep old→new id map so sections can be re-pointed)
      const { data: subs, error: e3 } = await supabase.from('subcategories').select('*').eq('category_id', sourceId);
      if (e3) throw e3;
      const subMap = new Map<string, string>();
      for (const s of subs ?? []) {
        const { data: ns, error } = await supabase
          .from('subcategories')
          .insert({ category_id: newCat.id, name: s.name, active: s.active, sort_order: s.sort_order })
          .select('id')
          .single();
        if (error) throw error;
        subMap.set(s.id, ns.id);
      }

      // Sections with their fields and options
      const { data: sections, error: e4 } = await supabase.from('form_sections').select(SECTION_SELECT).eq('category_id', sourceId);
      if (e4) throw e4;
      for (const sec of (sections ?? []) as unknown as FormSection[]) {
        const { data: nsec, error } = await supabase
          .from('form_sections')
          .insert({
            category_id: newCat.id,
            subcategory_id: sec.subcategory_id ? subMap.get(sec.subcategory_id) ?? null : null,
            title: sec.title,
            sort_order: sec.sort_order,
            active: sec.active,
          })
          .select('id')
          .single();
        if (error) throw error;

        for (const f of sec.fields ?? []) {
          const { data: nf, error: ef } = await supabase
            .from('form_fields')
            .insert({
              section_id: nsec.id,
              field_key: f.field_key,
              label: f.label,
              help: f.help,
              type: f.type,
              unit: f.unit,
              required: f.required,
              include_in_description: f.include_in_description,
              sort_order: f.sort_order,
              active: f.active,
            })
            .select('id')
            .single();
          if (ef) throw ef;

          if (f.options?.length) {
            const rows = f.options.map((o) => ({ field_id: nf.id, value: o.value, label: o.label, sort_order: o.sort_order }));
            const { error: eo } = await supabase.from('form_field_options').insert(rows);
            if (eo) throw eo;
          }
        }
      }

      // Technical-data presets
      const { data: presets, error: e5 } = await supabase.from('form_tech_presets').select('*').eq('category_id', sourceId);
      if (e5) throw e5;
      if (presets?.length) {
        const rows = (presets as TechPreset[]).map((p) => ({
          category_id: newCat.id,
          subcategory_id: p.subcategory_id ? subMap.get(p.subcategory_id) ?? null : null,
          field: p.field,
          default_value: p.default_value,
          unit: p.unit,
          sort_order: p.sort_order,
          active: p.active,
        }));
        const { error: ep } = await supabase.from('form_tech_presets').insert(rows);
        if (ep) throw ep;
      }
      return newCat as Category;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: templateKeys.all }),
  });
}

/** Physical product measurements (mm) used to build the dimension token. */
export interface ProductDimensions {
  width?: string;
  height?: string;
  depth?: string;
}

/**
 * Build the linear-product dimension token from the product measurements,
 * gated by the fixture type (mutually exclusive: Track | Profile | Linear):
 *   • Track / Profile → "W x H x D mm" (e.g. "9 x 13 x 2000mm")
 *   • Linear (shape = 'L') → length only, taken from Depth (e.g. "2000mm")
 * Returns '' when it does not apply or no measurements are present.
 */
function buildDimensionToken(
  attributes: Record<string, string>,
  dimensions?: ProductDimensions,
): string {
  const isTrackOrProfile = Boolean(
    (attributes.track ?? '').trim() || (attributes.profile ?? '').trim(),
  );
  const isLinear = (attributes.shape ?? '').trim() === 'L';
  const w = (dimensions?.width ?? '').trim();
  const h = (dimensions?.height ?? '').trim();
  const d = (dimensions?.depth ?? '').trim();

  if (isTrackOrProfile) {
    const nums = [w, h, d].filter(Boolean);
    return nums.length ? `${nums.join(' x ')}mm` : '';
  }
  if (isLinear) {
    return d ? `${d}mm` : '';
  }
  return '';
}

// ── Description composer (generic, from template + answers) ──────────────────
/**
 * Build the "/"-separated description from the fields flagged
 * include_in_description, in section/field order, using the option label for
 * selects, "Yes"→field label for booleans, and the raw value (+unit) otherwise.
 *
 * For linear products (Track / Profile / Linear shape) a single dimension token
 * built from the product measurements is injected right after the type field.
 */
export function composeDescriptionFromTemplate(
  sections: FormSection[],
  attributes: Record<string, string>,
  dimensions?: ProductDimensions,
): string {
  const dimensionToken = buildDimensionToken(attributes, dimensions);
  const isTrackOrProfile = Boolean(
    (attributes.track ?? '').trim() || (attributes.profile ?? '').trim(),
  );

  const parts: string[] = [];
  let dimensionEmitted = false;
  const emitDimension = () => {
    if (!dimensionEmitted && dimensionToken) {
      parts.push(dimensionToken);
      dimensionEmitted = true;
    }
  };

  for (const section of sections) {
    for (const field of section.fields) {
      if (!field.include_in_description) {
        // Linear fixtures (shape = 'L') expose no visible type label, so inject
        // the length token at the shape field's position.
        if (field.field_key === 'shape' && !isTrackOrProfile) emitDimension();
        continue;
      }
      const raw = (attributes[field.field_key] ?? '').trim();
      if (!raw) continue;
      if (field.type === 'select') {
        const opt = field.options.find((o) => o.value === raw);
        parts.push(opt?.label ?? raw);
      } else if (field.type === 'boolean') {
        if (raw === 'yes' || raw === 'true') parts.push(field.label);
      } else {
        parts.push(field.unit ? `${raw} ${field.unit}` : raw);
      }
      // Track / Profile: append the "W x H x D mm" token right after the type.
      if (field.field_key === 'track' || field.field_key === 'profile') emitDimension();
    }
  }
  return parts.join(' / ');
}
