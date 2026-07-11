// ──────────────────────────────────────────────────────────────────────────
//  Spec Sheet model — ported from portal-fichas-tecnicas.html
//  Single source of truth for the technical data sheet shape, default data
//  and helpers shared by the editor, the live preview and the PDF export.
// ──────────────────────────────────────────────────────────────────────────

import type { SkuState } from './skuRules';
import { buildSku, EMPTY_SKU_STATE } from './skuRules';

export interface ConfigRow {
  codigo: string;
  descripcion: string;
  componente: string;
}

export interface ColorRow {
  nombre: string;
  codigo: string;
}

export interface TechRow {
  campo: string;
  valor: string;
  unidad: string;
  /** locked rows come from the default template (field/unit are readonly). */
  locked?: boolean;
}

export interface SpecSheetData {
  productName: string;
  /** Commercial name (kept for the per-product spec sheet preview). */
  name: string;
  /** Brand display name (mirrors brandId for the preview / PDF). */
  brand: string;
  /** Vendor / supplier snapshot (who sells the brand) at save time. */
  vendor: string;
  /** Brand catalog id (FK to brands) selected in the Builder dropdown. */
  brandId: string;
  /** Category / subcategory catalog ids (drive the dynamic form template). */
  categoryId: string;
  subcategoryId: string;
  /** Dynamic attribute answers keyed by form_fields.field_key. */
  attributes: Record<string, string>;
  /** Manufacturer SKU typed directly (the code already exists — we don't generate it). */
  manufacturerSku: string;
  /** Commercial fields consumed by purchasing (kept as strings in the form). */
  listPrice: string;
  currency: string;
  discountPct: string;
  category: string;
  subcategory: string;
  lastUpdate: string;
  code: string;
  codeDescription: string;
  description: string;
  montaje: string;
  equipo: string;
  ancho: string;
  alto: string;
  fondo: string;
  peso: string;
  /** Shipping (box) dimensions + weight. */
  shipAncho: string;
  shipAlto: string;
  shipFondo: string;
  shipPeso: string;
  iconList: string;
  controlNotes: string;
  footerNote: string;
  /** base64 data URLs (v1 stores images inline in the JSONB payload). */
  photoDataUrl: string;
  diagramDataUrl: string;
  logoDataUrl: string;
  configuraciones: ConfigRow[];
  colores: ColorRow[];
  datosTecnicos: TechRow[];
  /** Attribute state that feeds specs + the auto-suggested description. */
  sku: SkuState;
}

export const MONTAJE_OPTIONS = [
  'Recessed',
  'Surface mounted',
  'Suspended / Pendant',
  'Ceiling mounted',
  'Wall mounted',
  'Track mounted',
  'Linear / Trunking',
  'In-ground / In-grade',
  'Floor standing',
  'Table / Desk',
  'Portable',
  'Bollard / Post',
  'Pole mounted',
  'Step / Stair',
  'Underwater',
] as const;

// Technical-data rows are no longer hardcoded. They are configured per category
// / subcategory in Settings (table form_tech_presets) and loaded into a new
// product when a category is chosen. New sheets start with an empty list.
export const DEFAULT_TECH_ROWS: TechRow[] = [];

export function createDefaultSpecSheet(): SpecSheetData {
  return {
    productName: '',
    name: '',
    brand: '',
    vendor: '',
    brandId: '',
    categoryId: '',
    subcategoryId: '',
    attributes: {},
    manufacturerSku: '',
    listPrice: '',
    currency: 'USD',
    discountPct: '',
    category: '',
    subcategory: '',
    lastUpdate: '',
    code: '',
    codeDescription: '',
    description: '',
    montaje: '',
    equipo: '',
    ancho: '',
    alto: '',
    fondo: '',
    peso: '',
    shipAncho: '',
    shipAlto: '',
    shipFondo: '',
    shipPeso: '',
    iconList: '',
    controlNotes: '',
    footerNote: '',
    photoDataUrl: '',
    diagramDataUrl: '',
    logoDataUrl: '',
    configuraciones: [{ codigo: '', descripcion: '', componente: '' }],
    colores: [{ nombre: '', codigo: '' }],
    datosTecnicos: DEFAULT_TECH_ROWS.map((row) => ({ ...row })),
    sku: { ...EMPTY_SKU_STATE },
  };
}

/**
 * Build the "/"-separated attribute description used by the ERP catalog
 * (e.g. "Recessed / LED / GU10 socket / Trimmed / White / 3000K soft white").
 * Editable afterwards — this is only a suggestion helper.
 */
export function composeDescription(data: Pick<SpecSheetData, 'sku' | 'montaje'>): string {
  const parts: string[] = [];
  if (data.montaje.trim()) parts.push(data.montaje.trim());
  const long = buildSku(data.sku).longDesc;
  if (long) parts.push(long);
  return parts.join(' / ');
}

/** Deep clone for duplicating a sheet without shared references. */
export function cloneSpecSheet(data: SpecSheetData): SpecSheetData {
  return {
    ...data,
    attributes: { ...data.attributes },
    configuraciones: data.configuraciones.map((c) => ({ ...c })),
    colores: data.colores.map((c) => ({ ...c })),
    datosTecnicos: data.datosTecnicos.map((t) => ({ ...t })),
    sku: { ...data.sku },
  };
}

/**
 * Merge a possibly-partial stored payload (older sheets, missing keys) onto a
 * fresh default so the editor never crashes on undefined arrays/fields.
 */
export function normalizeSpecSheet(raw: Partial<SpecSheetData> | null | undefined): SpecSheetData {
  const base = createDefaultSpecSheet();
  if (!raw) return base;
  return {
    ...base,
    ...raw,
    attributes: raw.attributes && typeof raw.attributes === 'object' ? { ...raw.attributes } : base.attributes,
    configuraciones:
      raw.configuraciones && raw.configuraciones.length
        ? raw.configuraciones.map((c) => ({
            codigo: c?.codigo ?? '',
            descripcion: c?.descripcion ?? '',
            componente: c?.componente ?? '',
          }))
        : base.configuraciones,
    colores:
      raw.colores && raw.colores.length
        ? raw.colores.map((c) => ({ nombre: c?.nombre ?? '', codigo: c?.codigo ?? '' }))
        : base.colores,
    datosTecnicos:
      raw.datosTecnicos && raw.datosTecnicos.length
        ? raw.datosTecnicos.map((t) => ({
            campo: t?.campo ?? '',
            valor: t?.valor ?? '',
            unidad: t?.unidad ?? '',
            locked: t?.locked,
          }))
        : base.datosTecnicos,
    sku: { ...base.sku, ...(raw.sku ?? {}) },
  };
}
