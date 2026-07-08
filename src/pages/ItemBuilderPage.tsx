import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Section, SkuFields } from '../components/SkuFields';
import { Field, Select } from '../components/ui';
import { FileInput, LabeledText, LabeledTextarea, SectionCard } from '../components/formControls';
import { ProductOverview } from '../components/ProductOverview';
import { Icon } from '../components/icons';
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
  | 'general'
  | 'imagenes'
  | 'configuraciones'
  | 'tecnicos'
  | 'certificaciones'
  | 'notas'
  | 'overview';

const TABS: { id: TabId; label: string }[] = [
  { id: 'general', label: 'General data' },
  { id: 'imagenes', label: 'Images' },
  { id: 'configuraciones', label: 'Configurations' },
  { id: 'tecnicos', label: 'Technical data' },
  { id: 'certificaciones', label: 'Certifications' },
  { id: 'notas', label: 'Final notes' },
  { id: 'overview', label: 'Overview' },
];

const tabBtn = (active: boolean) =>
  'rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition ' +
  (active ? 'bg-neutral-900 text-white' : 'text-neutral-500 hover:bg-neutral-100');

const MOUNTING_SELECT_OPTIONS = MONTAJE_OPTIONS.map((o) => ({ value: o, label: o }));
const CURRENCY_OPTIONS = ['USD', 'EUR', 'COP', 'MXN'].map((c) => ({ value: c, label: c }));

export function ItemBuilderPage() {
  const { requestId, itemId } = useParams<{ requestId: string; itemId: string }>();
  const navigate = useNavigate();
  const isNew = !itemId;

  const detailQuery = useRequestItem(itemId ?? null);
  const brandsQuery = useBrands();
  const save = useSaveRequestItem();

  const [data, setData] = useState<SpecSheetData>(() => createDefaultSpecSheet());
  const [tab, setTab] = useState<TabId>('general');
  const loadedRef = useRef<string | null>(null);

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

  const loading = Boolean(itemId) && detailQuery.isLoading && !detailQuery.data;

  if (loading) {
    return <div className="py-20 text-center text-sm text-neutral-500">Loading product…</div>;
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate(`/requests/${requestId}`)}
          className="mb-2 text-xs font-medium text-neutral-500 hover:text-neutral-900"
        >
          ← Back to request
        </button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold uppercase tracking-tight text-neutral-900">
              {isNew ? 'New product' : data.productName || 'Product'}
            </h1>
            <p className="mt-0.5 text-xs text-neutral-500">
              {data.manufacturerSku ? `SKU: ${data.manufacturerSku}` : 'Enter the product details to create it in the ERP catalog'}
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={save.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-5 py-2 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
          >
            <Icon name="check" /> {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--color-line)] pb-3">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={tabBtn(tab === t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {save.isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          Could not save: {(save.error as Error).message}
        </div>
      )}

      <div className="mx-auto w-full max-w-4xl">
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
              Capture the product attributes; they feed the specs and the auto-suggested description.
            </p>
          </div>

          <SkuFields state={data.sku} onChange={setSku} />

          <Section n={7} title="Mounting" scope="sheet" scopeLabel="Product">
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
            <FileInput label="Product image" hasValue={!!data.photoDataUrl} onFile={(d) => set('photoDataUrl', d)} onClear={() => set('photoDataUrl', '')} />
            {data.photoDataUrl && <img src={data.photoDataUrl} alt="" className="max-h-40 rounded-lg border border-neutral-200 object-contain" />}
            <FileInput label="Photometry / diagram" hasValue={!!data.diagramDataUrl} onFile={(d) => set('diagramDataUrl', d)} onClear={() => set('diagramDataUrl', '')} />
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

        {/* Overview (ready to create in Plan Drive) */}
        <div hidden={tab !== 'overview'}>
          <ProductOverview data={data} />
        </div>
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
