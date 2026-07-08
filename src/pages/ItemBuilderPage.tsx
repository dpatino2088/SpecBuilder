import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print';
import { FittedSheetPreview, SpecSheetPreview } from '../components/SpecSheetPreview';
import { Section, SkuFields } from '../components/SkuFields';
import { Field, Select } from '../components/ui';
import {
  FileInput,
  LabeledText,
  LabeledTextarea,
  SectionCard,
} from '../components/formControls';
import type { SkuState } from '../lib/skuRules';
import {
  composeDescription,
  createDefaultSpecSheet,
  MONTAJE_OPTIONS,
  type ConfigRow,
  type SpecSheetData,
  type TechRow,
} from '../lib/specSheet';
import { useBrands } from '../lib/brandsApi';
import { useRequestItem, useSaveRequestItem } from '../lib/itemsApi';

type TabId =
  | 'preview'
  | 'general'
  | 'imagenes'
  | 'configuraciones'
  | 'tecnicos'
  | 'certificaciones'
  | 'notas';

const TABS: { id: TabId; label: string }[] = [
  { id: 'preview', label: 'Preview' },
  { id: 'general', label: 'General data' },
  { id: 'imagenes', label: 'Images' },
  { id: 'configuraciones', label: 'Configurations' },
  { id: 'tecnicos', label: 'Technical data' },
  { id: 'certificaciones', label: 'Certifications' },
  { id: 'notas', label: 'Final notes' },
];

const tabBtn = (active: boolean) =>
  'rounded-lg px-3 py-1.5 text-xs font-medium transition ' +
  (active ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200');

const MOUNTING_SELECT_OPTIONS = MONTAJE_OPTIONS.map((o) => ({ value: o, label: o }));
const CURRENCY_OPTIONS = ['USD', 'EUR', 'COP', 'MXN'].map((c) => ({ value: c, label: c }));

// Native browser print: the sheet is rendered by the real browser engine, so
// Grid / aspect-ratio / gap match the on-screen Viewer exactly.
const PRINT_PAGE_STYLE = `
  @page { size: letter; margin: 0; }
  @media print {
    html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    .specsheet-scope { display: block !important; }
    .specsheet-scope .sheet {
      width: auto !important;
      min-height: 0 !important;
      padding: 0 1.5cm !important;
      margin: 0 !important;
      box-shadow: none !important;
      border-radius: 0 !important;
    }
    .specsheet-scope .print-frame { display: table !important; width: 100% !important; border-collapse: collapse !important; }
    .specsheet-scope .print-frame > thead { display: table-header-group !important; }
    .specsheet-scope .print-frame > tbody { display: table-row-group !important; }
    .specsheet-scope .print-frame > tfoot { display: table-footer-group !important; }
    .specsheet-scope .print-frame > thead > tr,
    .specsheet-scope .print-frame > tbody > tr,
    .specsheet-scope .print-frame > tfoot > tr { display: table-row !important; }
    .specsheet-scope .print-frame > thead > tr > td,
    .specsheet-scope .print-frame > tbody > tr > td,
    .specsheet-scope .print-frame > tfoot > tr > td { display: table-cell !important; }
    .specsheet-scope .print-vspace { height: 1.5cm !important; }

    .specsheet-scope .sheet-header { break-inside: avoid; }
    .specsheet-scope h2 { break-after: avoid; break-inside: avoid; }
    .specsheet-scope .sheet table:not(.print-frame) thead { display: table-header-group; }
    .specsheet-scope tr:not(.frame-row),
    .specsheet-scope th,
    .specsheet-scope td:not(.frame-cell) { break-inside: avoid; }
    .specsheet-scope .code-box,
    .specsheet-scope .icon-row,
    .specsheet-scope .diagram,
    .specsheet-scope .notes,
    .specsheet-scope .footer-note,
    .specsheet-scope .summary-table,
    .specsheet-scope .icon { break-inside: avoid; }
  }
`;

export function ItemBuilderPage() {
  const { requestId, itemId } = useParams<{ requestId: string; itemId: string }>();
  const navigate = useNavigate();
  const isNew = !itemId;

  const detailQuery = useRequestItem(itemId ?? null);
  const brandsQuery = useBrands();
  const save = useSaveRequestItem();

  const [data, setData] = useState<SpecSheetData>(() => createDefaultSpecSheet());
  const [tab, setTab] = useState<TabId>('general');
  const [exporting, setExporting] = useState(false);
  const loadedRef = useRef<string | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  // Load an existing item once when its row arrives.
  useEffect(() => {
    if (itemId && detailQuery.data && loadedRef.current !== itemId) {
      loadedRef.current = itemId;
      setData(detailQuery.data.data);
    }
  }, [itemId, detailQuery.data]);

  const set = <K extends keyof SpecSheetData>(key: K, value: SpecSheetData[K]) =>
    setData((prev) => ({ ...prev, [key]: value }));

  const setSku = (sku: SkuState) => set('sku', sku);

  const setBrand = (brandId: string) => {
    const name = brandsQuery.data?.find((b) => b.id === brandId)?.name ?? '';
    setData((prev) => ({ ...prev, brandId, brand: name }));
  };

  const suggestDescription = () => set('description', composeDescription(data));

  const brandOptions = useMemo(
    () => (brandsQuery.data ?? []).map((b) => ({ value: b.id, label: b.name })),
    [brandsQuery.data],
  );

  // repeaters
  const updateConfig = (i: number, patch: Partial<ConfigRow>) =>
    setData((p) => ({
      ...p,
      configuraciones: p.configuraciones.map((r, idx) => (idx === i ? { ...r, ...patch } : r)),
    }));
  const addConfig = () =>
    setData((p) => ({ ...p, configuraciones: [...p.configuraciones, { codigo: '', descripcion: '', componente: '' }] }));
  const removeConfig = (i: number) =>
    setData((p) => ({ ...p, configuraciones: p.configuraciones.filter((_, idx) => idx !== i) }));

  const updateTech = (i: number, patch: Partial<TechRow>) =>
    setData((p) => ({ ...p, datosTecnicos: p.datosTecnicos.map((r, idx) => (idx === i ? { ...r, ...patch } : r)) }));
  const addTech = () =>
    setData((p) => ({ ...p, datosTecnicos: [...p.datosTecnicos, { campo: '', valor: '', unidad: '' }] }));
  const removeTech = (i: number) =>
    setData((p) => ({ ...p, datosTecnicos: p.datosTecnicos.filter((_, idx) => idx !== i) }));

  async function handleSave() {
    if (!requestId) return;
    const row = await save.mutateAsync({ id: itemId ?? null, requestId, data });
    if (isNew) navigate(`/requests/${requestId}/items/${row.id}`, { replace: true });
  }

  const handlePrint = useReactToPrint({
    contentRef: sheetRef as unknown as RefObject<Element | Text | null | undefined>,
    documentTitle: (data.productName || data.name || 'product').trim() || 'product',
    pageStyle: PRINT_PAGE_STYLE,
    onBeforePrint: async () => {
      setExporting(true);
    },
    onAfterPrint: () => setExporting(false),
    onPrintError: () => setExporting(false),
  });

  const loading = Boolean(itemId) && detailQuery.isLoading && !detailQuery.data;

  if (loading) {
    return <div className="py-20 text-center text-sm text-neutral-500">Loading product…</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Sticky header: actions + tabs */}
      <div className="sticky top-16 z-10 -mx-6 border-b border-[var(--color-line)] bg-white/95 px-6 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-semibold tracking-tight">
              {isNew ? 'New product' : data.productName || 'Product'}
            </h1>
            <p className="text-xs text-neutral-500">
              {data.manufacturerSku ? `SKU: ${data.manufacturerSku}` : 'Enter the product details'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(`/requests/${requestId}`)}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:border-neutral-400"
            >
              ← Back to request
            </button>
            <button
              onClick={() => handlePrint()}
              disabled={exporting}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-400 disabled:opacity-50"
            >
              {exporting ? 'Preparing…' : 'Print / PDF'}
            </button>
            <button
              onClick={handleSave}
              disabled={save.isPending}
              className="rounded-lg bg-neutral-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
            >
              {save.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={tabBtn(tab === t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {save.isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          Could not save: {(save.error as Error).message}
        </div>
      )}

      <div className="mx-auto w-full max-w-4xl">
        {/* Preview */}
        <div hidden={tab !== 'preview'}>
          <div className="rounded-2xl border border-[var(--color-line)] bg-neutral-100 p-4">
            <FittedSheetPreview data={data} />
          </div>
        </div>

        {/* General data */}
        <div hidden={tab !== 'general'} className="flex flex-col gap-4">
          <SectionCard title="Product">
            <LabeledText label="Product name" value={data.productName} onChange={(v) => set('productName', v)} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Brand">
                <Select
                  value={data.brandId}
                  onChange={setBrand}
                  options={brandOptions}
                  placeholder={brandsQuery.isLoading ? 'Loading…' : '— choose brand —'}
                />
              </Field>
              <LabeledText
                label="Manufacturer SKU"
                value={data.manufacturerSku}
                onChange={(v) => set('manufacturerSku', v)}
                placeholder="e.g. 04.6002.20"
              />
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <LabeledText label="List price" type="number" value={data.listPrice} onChange={(v) => set('listPrice', v)} placeholder="0.00" />
              <Field label="Currency">
                <Select value={data.currency} onChange={(v) => set('currency', v)} options={CURRENCY_OPTIONS} placeholder="USD" />
              </Field>
              <LabeledText label="Discount %" type="number" value={data.discountPct} onChange={(v) => set('discountPct', v)} placeholder="optional" />
              <div />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <LabeledText label="Category" value={data.category} onChange={(v) => set('category', v)} placeholder="Lighting" />
              <LabeledText label="Subcategory" value={data.subcategory} onChange={(v) => set('subcategory', v)} placeholder="Power & Control" />
            </div>
          </SectionCard>

          <div className="px-1">
            <h2 className="text-sm font-semibold tracking-tight">Attributes</h2>
            <p className="mt-0.5 text-[11px] text-neutral-500">
              Capture the product attributes; they feed the technical sheet and the auto-suggested description.
            </p>
          </div>

          <SkuFields state={data.sku} onChange={setSku} />

          <Section n={7} title="Mounting" scope="sheet" scopeLabel="Sheet only">
            <Field label="Mounting type" badge={{ text: 'if applicable', tone: 'opt' }}>
              <Select
                value={data.montaje}
                onChange={(v) => set('montaje', v)}
                options={MOUNTING_SELECT_OPTIONS}
                placeholder="— choose —"
              />
            </Field>
          </Section>

          <SectionCard
            title="Description"
            action={
              <button
                onClick={suggestDescription}
                className="rounded-md border border-neutral-300 px-2.5 py-1 text-[11px] font-medium text-neutral-600 hover:border-neutral-400"
              >
                Suggest description
              </button>
            }
          >
            <LabeledTextarea
              label="Commercial / technical description"
              value={data.description}
              onChange={(v) => set('description', v)}
              rows={4}
              placeholder="Recessed / LED / GU10 socket / Trimmed / White / 3000K…"
            />
          </SectionCard>

          <SectionCard title="Dimensions">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Product</p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <LabeledText label="Width (mm)" type="number" value={data.ancho} onChange={(v) => set('ancho', v)} placeholder="-" />
                <LabeledText label="Height (mm)" type="number" value={data.alto} onChange={(v) => set('alto', v)} placeholder="-" />
                <LabeledText label="Depth (mm)" type="number" value={data.fondo} onChange={(v) => set('fondo', v)} placeholder="-" />
                <LabeledText label="Weight (kg)" type="number" value={data.peso} onChange={(v) => set('peso', v)} placeholder="-" />
              </div>
            </div>
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Shipping (box)</p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <LabeledText label="Width (mm)" type="number" value={data.shipAncho} onChange={(v) => set('shipAncho', v)} placeholder="-" />
                <LabeledText label="Height (mm)" type="number" value={data.shipAlto} onChange={(v) => set('shipAlto', v)} placeholder="-" />
                <LabeledText label="Depth (mm)" type="number" value={data.shipFondo} onChange={(v) => set('shipFondo', v)} placeholder="-" />
                <LabeledText label="Weight (kg)" type="number" value={data.shipPeso} onChange={(v) => set('shipPeso', v)} placeholder="-" />
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Images */}
        <div hidden={tab !== 'imagenes'}>
          <SectionCard title="Images">
            <FileInput label="Main render" hasValue={!!data.photoDataUrl} onFile={(d) => set('photoDataUrl', d)} onClear={() => set('photoDataUrl', '')} />
            {data.photoDataUrl && <img src={data.photoDataUrl} alt="" className="max-h-40 rounded-lg border border-neutral-200 object-contain" />}
            <FileInput label="Logo" hasValue={!!data.logoDataUrl} onFile={(d) => set('logoDataUrl', d)} onClear={() => set('logoDataUrl', '')} />
            {data.logoDataUrl && <img src={data.logoDataUrl} alt="" className="max-h-24 rounded-lg border border-neutral-200 object-contain" />}
            <FileInput label="Photometry" hasValue={!!data.diagramDataUrl} onFile={(d) => set('diagramDataUrl', d)} onClear={() => set('diagramDataUrl', '')} />
            {data.diagramDataUrl && <img src={data.diagramDataUrl} alt="" className="max-h-40 rounded-lg border border-neutral-200 object-contain" />}
          </SectionCard>
        </div>

        {/* Configurations */}
        <div hidden={tab !== 'configuraciones'}>
          <SectionCard
            title="Configurations"
            action={
              <button onClick={addConfig} className="rounded-md bg-neutral-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-neutral-700">
                + Configuration
              </button>
            }
          >
            {data.configuraciones.map((c, i) => (
              <div key={i} className="flex items-end gap-2">
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                  <LabeledText label="Code" value={c.codigo} onChange={(v) => updateConfig(i, { codigo: v })} />
                  <LabeledText label="Description" value={c.descripcion} onChange={(v) => updateConfig(i, { descripcion: v })} />
                  <LabeledText label="Component" value={c.componente} onChange={(v) => updateConfig(i, { componente: v })} />
                </div>
                <RemoveBtn onClick={() => removeConfig(i)} />
              </div>
            ))}
          </SectionCard>
        </div>

        {/* Technical data */}
        <div hidden={tab !== 'tecnicos'}>
          <SectionCard
            title="Technical data"
            action={
              <button onClick={addTech} className="rounded-md bg-neutral-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-neutral-700">
                + Row
              </button>
            }
          >
            {data.datosTecnicos.map((t, i) => (
              <div key={i} className="flex items-end gap-2">
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                  <LabeledText label="Field" value={t.campo} onChange={(v) => updateTech(i, { campo: v })} />
                  <LabeledText label="Value" value={t.valor} onChange={(v) => updateTech(i, { valor: v })} placeholder="-" />
                  <LabeledText label="Unit" value={t.unidad} onChange={(v) => updateTech(i, { unidad: v })} />
                </div>
                <RemoveBtn onClick={() => removeTech(i)} />
              </div>
            ))}
          </SectionCard>
        </div>

        {/* Certifications */}
        <div hidden={tab !== 'certificaciones'}>
          <SectionCard title="Certifications">
            <LabeledText
              label="Each code separated by comma (IP20, IP40, CE…)"
              value={data.iconList}
              onChange={(v) => set('iconList', v)}
            />
          </SectionCard>
        </div>

        {/* Final notes */}
        <div hidden={tab !== 'notas'}>
          <SectionCard title="Final notes">
            <LabeledTextarea label="Control notes" value={data.controlNotes} onChange={(v) => set('controlNotes', v)} rows={3} />
            <LabeledText label="Legal note / footer" value={data.footerNote} onChange={(v) => set('footerNote', v)} />
          </SectionCard>
        </div>
      </div>

      {/* Off-screen natural-size sheet used as the PDF source. */}
      <div aria-hidden style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
        <SpecSheetPreview ref={sheetRef} data={data} />
      </div>
    </div>
  );
}

function RemoveBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-1 shrink-0 rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-[11px] font-medium text-red-600 hover:border-red-300"
    >
      Remove
    </button>
  );
}
