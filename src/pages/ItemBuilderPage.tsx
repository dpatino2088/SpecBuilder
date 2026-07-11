import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { toast } from '../components/feedback';
import { Field, Select } from '../components/ui';
import { FileInput, LabeledText, LabeledTextarea, SectionCard } from '../components/formControls';
import { DynamicFields } from '../components/DynamicFields';
import { ProductOverview } from '../components/ProductOverview';
import {
  createDefaultSpecSheet,
  type SpecSheetData,
  type TechRow,
} from '../lib/specSheet';
import { useBrands } from '../lib/brandsApi';
import {
  composeDescriptionFromTemplate,
  useCategories,
  useFormTemplate,
  useSubcategories,
} from '../lib/formTemplatesApi';
import { useRequestItem, useSaveRequestItem } from '../lib/itemsApi';

type TabId =
  | 'general'
  | 'imagenes'
  | 'tecnicos'
  | 'certificaciones'
  | 'notas'
  | 'overview';

const TABS: { id: TabId; label: string }[] = [
  { id: 'general', label: 'General data' },
  { id: 'imagenes', label: 'Images' },
  { id: 'tecnicos', label: 'Technical data' },
  { id: 'certificaciones', label: 'Certifications' },
  { id: 'notas', label: 'Final notes' },
  { id: 'overview', label: 'Overview' },
];

const topTabBtn = (active: boolean) =>
  'px-4 py-2 text-sm font-medium uppercase tracking-wide border-b-2 transition-colors ' +
  (active ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-400 hover:text-gray-600');

const btnPrimary =
  'inline-flex items-center justify-center gap-2 bg-gray-900 px-4 py-2 text-xs font-medium uppercase tracking-wide text-white transition-colors hover:bg-gray-800 disabled:opacity-50';

const CURRENCY_OPTIONS = ['USD', 'EUR', 'COP', 'MXN'].map((c) => ({ value: c, label: c }));

// Mutually-exclusive fixture-type fields (Lighting): a product is one of these.
const EXCLUSIVE_TYPE_KEYS = ['shape', 'track', 'profile'];

export function ItemBuilderPage() {
  const { requestId, itemId } = useParams<{ requestId: string; itemId: string }>();
  const navigate = useNavigate();
  const isNew = !itemId;

  const detailQuery = useRequestItem(itemId ?? null);
  const brandsQuery = useBrands();
  const categoriesQuery = useCategories();
  const save = useSaveRequestItem();

  const [data, setData] = useState<SpecSheetData>(() => createDefaultSpecSheet());
  const [tab, setTab] = useState<TabId>('general');
  const [descDirty, setDescDirty] = useState(false);
  const loadedRef = useRef<string | null>(null);

  const subcategoriesQuery = useSubcategories(data.categoryId || null);
  const templateQuery = useFormTemplate(data.categoryId || null, data.subcategoryId || null);
  const sections = useMemo(() => templateQuery.data ?? [], [templateQuery.data]);

  // Technical rows mirrored from the General data answers: same data, no re-typing.
  // Read-only here (the General data tab is the source of truth).
  const generalDataTechRows = useMemo(() => {
    const rows: { label: string; value: string; unit: string }[] = [];
    for (const section of sections) {
      for (const field of section.fields) {
        const raw = (data.attributes[field.field_key] ?? '').trim();
        if (!raw) continue;
        let value = raw;
        if (field.type === 'select') value = field.options.find((o) => o.value === raw)?.label ?? raw;
        else if (field.type === 'boolean') value = raw === 'yes' || raw === 'true' ? 'Yes' : 'No';
        rows.push({ label: field.label, value, unit: field.type === 'number' ? field.unit ?? '' : '' });
      }
    }
    return rows;
  }, [sections, data.attributes]);

  useEffect(() => {
    if (itemId && detailQuery.data && loadedRef.current !== itemId) {
      loadedRef.current = itemId;
      setData(detailQuery.data.data);
      // Keep a hand-written saved description; otherwise let it auto-compose.
      setDescDirty(Boolean(detailQuery.data.data.description?.trim()));
    }
  }, [itemId, detailQuery.data]);

  const set = <K extends keyof SpecSheetData>(key: K, value: SpecSheetData[K]) =>
    setData((prev) => ({ ...prev, [key]: value }));

  const setAttribute = (fieldKey: string, value: string) => {
    // Modifying an answer re-enables the live auto-description (client-side only;
    // nothing is persisted until Save). A hand-written description would be
    // rebuilt from the attributes here — attributes are the source of truth.
    setDescDirty(false);
    setData((prev) => {
      const attributes = { ...prev.attributes, [fieldKey]: value };
      // Fixture type is mutually exclusive: a product is EITHER a shaped fixture
      // (round/square/linear…) OR a track OR a profile. Picking one clears the
      // other two so you can never select all three at once.
      if (value && EXCLUSIVE_TYPE_KEYS.includes(fieldKey)) {
        for (const other of EXCLUSIVE_TYPE_KEYS) {
          if (other !== fieldKey) attributes[other] = '';
        }
      }
      return { ...prev, attributes };
    });
  };

  const setBrand = (brandId: string) => {
    const brand = brandsQuery.data?.find((b) => b.id === brandId);
    setData((prev) => ({ ...prev, brandId, brand: brand?.name ?? '', vendor: brand?.vendor ?? '' }));
  };

  const setCategory = (categoryId: string) => {
    const name = categoriesQuery.data?.find((c) => c.id === categoryId)?.name ?? '';
    setDescDirty(false);
    setData((prev) => {
      const brand = brandsQuery.data?.find((b) => b.id === prev.brandId);
      // A brand stays selected only if it is global or sold in the new category.
      const brandValid =
        !prev.brandId ||
        !categoryId ||
        (brand ? brand.categoryIds.length === 0 || brand.categoryIds.includes(categoryId) : false);
      return {
        ...prev,
        categoryId,
        category: name,
        subcategoryId: '',
        subcategory: '',
        ...(brandValid ? {} : { brandId: '', brand: '' }),
      };
    });
  };

  const setSubcategory = (subcategoryId: string) => {
    const name = subcategoriesQuery.data?.find((s) => s.id === subcategoryId)?.name ?? '';
    setDescDirty(false);
    setData((prev) => ({ ...prev, subcategoryId, subcategory: name }));
  };

  const brandOptions = useMemo(() => {
    const all = brandsQuery.data ?? [];
    // Once a category is chosen, only show brands sold in it (plus global brands
    // with no category links). Without a category, show every brand.
    const filtered = data.categoryId
      ? all.filter((b) => b.categoryIds.length === 0 || b.categoryIds.includes(data.categoryId))
      : all;
    return filtered.map((b) => ({ value: b.id, label: b.name }));
  }, [brandsQuery.data, data.categoryId]);
  const categoryOptions = useMemo(
    () => (categoriesQuery.data ?? []).map((c) => ({ value: c.id, label: c.name })),
    [categoriesQuery.data],
  );
  const subcategoryOptions = useMemo(
    () => (subcategoriesQuery.data ?? []).map((s) => ({ value: s.id, label: s.name })),
    [subcategoriesQuery.data],
  );

  // Description auto-composes from the template answers (derived at render time,
  // so it always reflects the current attributes). Once the user edits it by
  // hand, `descDirty` freezes it and their text wins.
  const autoDescription = useMemo(
    () =>
      composeDescriptionFromTemplate(sections, data.attributes, {
        width: data.ancho,
        height: data.alto,
        depth: data.fondo,
      }),
    [sections, data.attributes, data.ancho, data.alto, data.fondo],
  );
  const descriptionValue = descDirty ? data.description : autoDescription || data.description;

  const listNum = data.listPrice.trim() === '' ? null : Number(data.listPrice);
  const discNum = data.discountPct.trim() === '' ? null : Number(data.discountPct);
  const purchasePrice =
    listNum !== null && !Number.isNaN(listNum) && discNum !== null && !Number.isNaN(discNum)
      ? listNum * (1 - discNum / 100)
      : null;
  const fmtMoney = (v: number) =>
    `${data.currency || 'USD'} ${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const updateTech = (i: number, patch: Partial<TechRow>) =>
    setData((p) => ({ ...p, datosTecnicos: p.datosTecnicos.map((r, idx) => (idx === i ? { ...r, ...patch } : r)) }));
  const addTech = () =>
    setData((p) => ({ ...p, datosTecnicos: [...p.datosTecnicos, { campo: '', valor: '', unidad: '' }] }));
  const removeTech = (i: number) =>
    setData((p) => ({ ...p, datosTecnicos: p.datosTecnicos.filter((_, idx) => idx !== i) }));

  async function handleSave(close = false) {
    if (!requestId) return;
    // Persist the effective (possibly auto-composed) description.
    const payload = { ...data, description: descriptionValue };
    const row = await save.mutateAsync({ id: itemId ?? null, requestId, data: payload });
    toast.success('Product saved');
    if (close) {
      navigate(`/requests/${requestId}`);
      return;
    }
    if (isNew) navigate(`/requests/${requestId}/items/${row.id}`, { replace: true });
  }

  const loading = Boolean(itemId) && detailQuery.isLoading && !detailQuery.data;

  if (loading) {
    return <div className="py-20 text-center text-sm text-gray-500">Loading product…</div>;
  }

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="border-b border-gray-200 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <button
              onClick={() => navigate(`/requests/${requestId}`)}
              className="mb-2 inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back to request
            </button>
            <h1 className="text-3xl font-light uppercase tracking-widest text-gray-900">
              {isNew ? 'New Product' : data.productName || 'Product'}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => navigate(`/requests/${requestId}`)}
              disabled={save.isPending}
              className="px-4 py-2 text-xs font-medium uppercase tracking-wide text-gray-600 hover:text-gray-900 disabled:opacity-50"
            >
              Close
            </button>
            <button
              onClick={() => handleSave(false)}
              disabled={save.isPending}
              className="inline-flex items-center gap-2 border border-gray-300 px-4 py-2 text-xs font-medium uppercase tracking-wide text-gray-700 transition-colors hover:border-gray-400 hover:bg-gray-50 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {save.isPending ? 'Saving…' : 'Save'}
            </button>
            <button onClick={() => handleSave(true)} disabled={save.isPending} className={btnPrimary}>
              Save and close
            </button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={topTabBtn(tab === t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-6">
        {save.isError && (
          <div className="mb-4 border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            Could not save: {(save.error as Error).message}
          </div>
        )}

        <p className="mb-4 text-[11px] text-gray-500">
          Enter the product details to create it in the ERP catalog (Plan Drive). Choose a category to load its
          questions; the answers feed the specs and the auto-suggested description. The PDF is generated for the whole
          request, not per product.
        </p>

        {/* General data */}
        <div hidden={tab !== 'general'} className="flex flex-col gap-4">
          <SectionCard title="Product">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Category">
                <Select
                  value={data.categoryId}
                  onChange={setCategory}
                  options={categoryOptions}
                  placeholder={categoriesQuery.isLoading ? 'Loading…' : '— choose category —'}
                />
              </Field>
              <Field label="Subcategory">
                <Select
                  value={data.subcategoryId}
                  onChange={setSubcategory}
                  options={subcategoryOptions}
                  placeholder={
                    !data.categoryId
                      ? 'Choose a category first'
                      : subcategoryOptions.length === 0
                        ? 'No subcategories'
                        : '— choose subcategory —'
                  }
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Brand">
                <Select
                  value={data.brandId}
                  onChange={setBrand}
                  options={brandOptions}
                  placeholder={
                    brandsQuery.isLoading
                      ? 'Loading…'
                      : data.categoryId && brandOptions.length === 0
                        ? 'No brands for this category'
                        : '— choose brand —'
                  }
                />
                {data.vendor && (
                  <span className="mt-1 block text-[11px] text-gray-500">
                    Vendor: <span className="font-medium text-gray-700">{data.vendor}</span>
                  </span>
                )}
              </Field>
              <LabeledText
                label="Manufacturer SKU"
                value={data.manufacturerSku}
                onChange={(v) => set('manufacturerSku', v)}
                placeholder="e.g. 04.6002.20"
              />
            </div>
            <LabeledText label="Product name" value={data.productName} onChange={(v) => set('productName', v)} />
          </SectionCard>

          <div className="pt-1">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">Attributes</h2>
            <p className="mt-0.5 text-[11px] text-gray-500">
              {data.categoryId
                ? 'Questions for the selected category. They feed the specs and the auto-suggested description.'
                : 'Choose a category above to load its questions.'}
            </p>
          </div>

          {data.categoryId &&
            (templateQuery.isLoading ? (
              <div className="border border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-500">
                Loading questions…
              </div>
            ) : (
              <DynamicFields sections={sections} attributes={data.attributes} onChange={setAttribute} />
            ))}

          <SectionCard title="Description">
            <LabeledTextarea
              label="Commercial / technical description"
              value={descriptionValue}
              onChange={(v) => {
                setDescDirty(true);
                set('description', v);
              }}
              rows={4}
              placeholder="Auto-composed from the attributes above; you can edit it freely."
            />
          </SectionCard>

          <SectionCard title="Dimensions">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Product</p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <LabeledText label="Width (mm)" type="number" value={data.ancho} onChange={(v) => set('ancho', v)} />
                <LabeledText label="Height (mm)" type="number" value={data.alto} onChange={(v) => set('alto', v)} />
                <LabeledText label="Depth (mm)" type="number" value={data.fondo} onChange={(v) => set('fondo', v)} />
                <LabeledText label="Weight (kg)" type="number" value={data.peso} onChange={(v) => set('peso', v)} />
              </div>
            </div>
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Shipping (box)</p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <LabeledText label="Width (mm)" type="number" value={data.shipAncho} onChange={(v) => set('shipAncho', v)} />
                <LabeledText label="Height (mm)" type="number" value={data.shipAlto} onChange={(v) => set('shipAlto', v)} />
                <LabeledText label="Depth (mm)" type="number" value={data.shipFondo} onChange={(v) => set('shipFondo', v)} />
                <LabeledText label="Weight (kg)" type="number" value={data.shipPeso} onChange={(v) => set('shipPeso', v)} />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Pricing">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <LabeledText label="List price" type="number" value={data.listPrice} onChange={(v) => set('listPrice', v)} placeholder="0.00" />
              <Field label="Currency">
                <Select value={data.currency} onChange={(v) => set('currency', v)} options={CURRENCY_OPTIONS} placeholder="USD" />
              </Field>
              <LabeledText label="Discount %" type="number" value={data.discountPct} onChange={(v) => set('discountPct', v)} placeholder="optional" />
              <div>
                <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500">Purchase price</span>
                <div className="w-full border border-gray-200 bg-gray-50 px-3 py-2 text-sm tabular-nums text-gray-700">
                  {purchasePrice !== null ? fmtMoney(purchasePrice) : '—'}
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Images */}
        <div hidden={tab !== 'imagenes'}>
          <SectionCard title="Images">
            <FileInput label="Product image" hasValue={!!data.photoDataUrl} onFile={(d) => set('photoDataUrl', d)} onClear={() => set('photoDataUrl', '')} />
            {data.photoDataUrl && <img src={data.photoDataUrl} alt="" className="max-h-40 border border-gray-200 object-contain" />}
            <FileInput label="Photometry / diagram" hasValue={!!data.diagramDataUrl} onFile={(d) => set('diagramDataUrl', d)} onClear={() => set('diagramDataUrl', '')} />
            {data.diagramDataUrl && <img src={data.diagramDataUrl} alt="" className="max-h-40 border border-gray-200 object-contain" />}
          </SectionCard>
        </div>

        {/* Technical data */}
        <div hidden={tab !== 'tecnicos'} className="flex flex-col gap-4">
          {/* Section 1: mirrored from General data (read-only, same data) */}
          <SectionCard title="From general data">
            <p className="-mt-1 text-[11px] text-gray-500">
              These values come from the answers in the General data tab (CRI, CCT, wattage…). To change them, edit the
              General data tab — they stay in sync and are never duplicated here.
            </p>
            {generalDataTechRows.length === 0 ? (
              <div className="border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
                {data.categoryId
                  ? 'No attributes answered yet in General data.'
                  : 'Choose a category (General data tab) to load its fields.'}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {generalDataTechRows.map((r, i) => (
                  <div key={i} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-medium text-gray-700">{r.label}</div>
                    <div className="border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900">{r.value}</div>
                    <div className="border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500">{r.unit || '—'}</div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          {/* Section 2: additional specs not captured in General data */}
          <SectionCard
            title="Additional technical data"
            action={
              <button onClick={addTech} className="bg-gray-900 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-white hover:bg-gray-800">
                + Row
              </button>
            }
          >
            <p className="-mt-1 mb-1 text-[11px] text-gray-500">
              Extra specs from the manufacturer datasheet that are not in General data (lumens, lifespan, MacAdam…).
            </p>
            {data.datosTecnicos.length === 0 && (
              <div className="border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
                No extra specs yet. Use “+ Row” to add any datasheet value not covered in General data.
              </div>
            )}
            {data.datosTecnicos.map((t, i) => (
              <div key={i} className="flex items-end gap-2">
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                  <LabeledText label="Field" value={t.campo} onChange={(v) => updateTech(i, { campo: v })} />
                  <LabeledText label="Value" value={t.valor} onChange={(v) => updateTech(i, { valor: v })} />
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
          <ProductOverview data={{ ...data, description: descriptionValue }} sections={sections} />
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
      className="mb-0.5 shrink-0 border border-red-200 bg-red-50 px-2 py-2 text-[11px] font-medium text-red-600 hover:border-red-300"
    >
      Remove
    </button>
  );
}
