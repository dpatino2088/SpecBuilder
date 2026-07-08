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
  /** Brand catalog id (FK to brands) selected in the Builder dropdown. */
  brandId: string;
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

export const DEFAULT_TECH_ROWS: TechRow[] = [
  { campo: 'System lumens', valor: '0', unidad: 'lm', locked: true },
  { campo: 'Color temperature', valor: '0', unidad: 'K', locked: true },
  { campo: 'System wattage', valor: '0', unidad: 'W', locked: true },
  { campo: 'MacAdam step', valor: '0', unidad: 'SDCM', locked: true },
  { campo: 'Source lumens', valor: '0', unidad: 'lm', locked: true },
  { campo: 'LED lifespan', valor: '>50,000h L80 B10', unidad: 'h', locked: true },
  { campo: 'Source wattage', valor: '0', unidad: 'W', locked: true },
  { campo: 'Luminous efficacy', valor: '0', unidad: 'lm/W', locked: true },
  { campo: 'Emergency mode lumens', valor: '0', unidad: 'lm', locked: true },
  { campo: 'Emission flux > 90°', valor: '0', unidad: 'lm', locked: true },
  { campo: 'Light Output Ratio (L.O.R.)', valor: '0', unidad: '%', locked: true },
  { campo: 'Control', valor: 'On/Off', unidad: '-', locked: true },
  { campo: 'CRI (minimum)', valor: '0', unidad: 'Ra', locked: true },
];

export function createDefaultSpecSheet(): SpecSheetData {
  return {
    productName: '',
    name: '',
    brand: '',
    brandId: '',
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
