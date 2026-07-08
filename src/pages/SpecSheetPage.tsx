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
import { buildSku, type SkuState } from '../lib/skuRules';
import {
  createDefaultSpecSheet,
  MONTAJE_OPTIONS,
  type ConfigRow,
  type SpecSheetData,
  type TechRow,
} from '../lib/specSheet';
import { useSaveSpecSheet, useSpecSheet } from '../lib/specSheetsApi';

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

interface LinkFlags {
  name: boolean;
  code: boolean;
  codeDescription: boolean;
  description: boolean;
}

/** "Orion" → "ORI": first 3 alphanumerics, uppercased. */
const derive3 = (name: string) =>
  name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();

const MOUNTING_SELECT_OPTIONS = MONTAJE_OPTIONS.map((o) => ({ value: o, label: o }));

// Native browser print: the sheet is rendered by the real browser engine, so
// Grid / aspect-ratio / gap match the on-screen Viewer exactly. @page margin is
// 0 because the .sheet already carries its own 1.5cm padding (Letter geometry).
const PRINT_PAGE_STYLE = `
  /* @page margin is 0 so the browser draws NO header/footer (URL, date, page #).
     The 1.5cm margins are recreated by code instead:
       - left/right: horizontal padding on .sheet (constant on every page)
       - top/bottom: the .print-frame table's thead/tfoot spacers, which the
         browser repeats at the top & bottom of every printed page.
     Content area = 21.59 - 2*1.5 = 18.59cm — identical to the Viewer. */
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

    /* Activate the page-frame: its thead/tfoot repeat on every page as the
       top & bottom margins, replacing the (removed) browser header/footer. */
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

    /* Clean pagination: never cut a row, heading, or small block across pages.
       Exclude the frame's own row/cell (it holds ALL content and must split). */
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

export function SpecSheetPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id;

  const detailQuery = useSpecSheet(id ?? null);
  const save = useSaveSpecSheet();

  const [data, setData] = useState<SpecSheetData>(() => createDefaultSpecSheet());
  const [tab, setTab] = useState<TabId>('general');
  const [link, setLink] = useState<LinkFlags>({
    name: true,
    code: true,
    codeDescription: true,
    description: true,
  });
  const [seriesLinked, setSeriesLinked] = useState(true);
  const [exporting, setExporting] = useState(false);
  const loadedRef = useRef<string | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  // Load an existing sheet once when its row arrives.
  useEffect(() => {
    if (id && detailQuery.data && loadedRef.current !== id) {
      loadedRef.current = id;
      const loaded = detailQuery.data.data;
      setData(loaded);

      // Re-link any field whose saved value still matches what the SKU would
      // generate; fields edited by hand (diverged) stay "manual" so we never
      // clobber curated values, but in-sync fields keep following the SKU.
      const r = buildSku(loaded.sku);
      const derivedName = [loaded.productName.trim(), r.shortBody].filter(Boolean).join(' ');
      setLink({
        name: loaded.name === derivedName,
        code: loaded.code === r.shortCode,
        codeDescription: loaded.codeDescription === r.shortDesc,
        description: loaded.description === r.longDesc,
      });
      setSeriesLinked(loaded.sku.series === derive3(loaded.productName));
    }
  }, [id, detailQuery.data]);

  // Auto-derive the 3-letter SKU series from the product name (while linked).
  useEffect(() => {
    if (!seriesLinked) return;
    const derived = derive3(data.productName);
    setData((prev) =>
      prev.sku.series === derived ? prev : { ...prev, sku: { ...prev.sku, series: derived } },
    );
  }, [data.productName, seriesLinked]);

  // Auto-fill the derived fields (Name, code, descriptions) from the SKU +
  // product name while they stay "linked".
  useEffect(() => {
    const r = buildSku(data.sku);
    setData((prev) => {
      const next = { ...prev };
      if (link.name) next.name = [prev.productName.trim(), r.shortBody].filter(Boolean).join(' ');
      if (link.code) next.code = r.shortCode;
      if (link.codeDescription) next.codeDescription = r.shortDesc;
      if (link.description) next.description = r.longDesc;
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.sku, data.productName, link]);

  const set = <K extends keyof SpecSheetData>(key: K, value: SpecSheetData[K]) =>
    setData((prev) => ({ ...prev, [key]: value }));

  const setLinkedField = (key: keyof LinkFlags, value: string) => {
    setLink((prev) => (prev[key] ? { ...prev, [key]: false } : prev));
    set(key, value);
  };

  // Editing the Series by hand (to something other than the name-derived value) unlinks it.
  const setSku = (sku: SkuState) => {
    if (sku.series !== data.sku.series && sku.series !== derive3(data.productName)) {
      setSeriesLinked(false);
    }
    set('sku', sku);
  };

  const relinkAll = () => {
    const derived = derive3(data.productName);
    const nextSku = { ...data.sku, series: derived };
    const r = buildSku(nextSku);
    setSeriesLinked(true);
    setLink({ name: true, code: true, codeDescription: true, description: true });
    setData((prev) => ({
      ...prev,
      sku: nextSku,
      name: [prev.productName.trim(), r.shortBody].filter(Boolean).join(' '),
      code: r.shortCode,
      codeDescription: r.shortDesc,
      description: r.longDesc,
    }));
  };

  // ── repeaters ──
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
    const row = await save.mutateAsync({ id: id ?? null, data });
    if (isNew) navigate(`/specs/${row.id}`, { replace: true });
  }

  const handlePrint = useReactToPrint({
    contentRef: sheetRef as unknown as RefObject<Element | Text | null | undefined>,
    documentTitle: (data.productName || data.name || 'spec-sheet').trim() || 'spec-sheet',
    pageStyle: PRINT_PAGE_STYLE,
    onBeforePrint: async () => {
      setExporting(true);
    },
    onAfterPrint: () => setExporting(false),
    onPrintError: () => setExporting(false),
  });

  const skuPreview = useMemo(() => buildSku(data.sku), [data.sku]);
  const loading = Boolean(id) && detailQuery.isLoading && loadedRef.current !== id;

  if (loading) {
    return <div className="py-20 text-center text-sm text-neutral-500">Loading sheet…</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Sticky header: actions + tabs */}
      <div className="sticky top-16 z-10 -mx-6 border-b border-[var(--color-line)] bg-[var(--color-paper)]/95 px-6 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-semibold tracking-tight">
              {isNew ? 'New spec sheet' : data.productName || 'Spec sheet'}
            </h1>
            <p className="text-xs text-neutral-500">
              {skuPreview.shortCode ? `SKU: ${skuPreview.shortCode}` : 'Complete the SKU generator and the data'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/specs')}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:border-neutral-400"
            >
              ← List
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
        {/* Vista previa */}
        <div hidden={tab !== 'preview'}>
          <div className="rounded-2xl border border-[var(--color-line)] bg-neutral-100 p-4">
            <FittedSheetPreview data={data} />
          </div>
        </div>

        {/* General data — single source: drives the SKU and the sheet */}
        <div hidden={tab !== 'general'} className="flex flex-col gap-4">
          <SectionCard title="Product">
            <LabeledText label="Product name" value={data.productName} onChange={(v) => set('productName', v)} />
            <p className="-mt-2 text-[11px] text-neutral-500">
              The SKU <strong>Series code</strong> is generated from the first 3 letters of the name (Orion → ORI).
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <LabeledText label="Brand / Line" value={data.brand} onChange={(v) => set('brand', v)} />
              <LabeledText label="Last updated" value={data.lastUpdate} onChange={(v) => set('lastUpdate', v)} />
            </div>
          </SectionCard>

          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div>
              <h2 className="text-sm font-semibold tracking-tight">SKU generator</h2>
              <p className="mt-0.5 text-[11px] text-neutral-500">
                Code, short description and description are filled from the SKU. Editing those fields by hand
                stops the sync (use “Re-apply” to link them again).
              </p>
            </div>
            <button
              onClick={relinkAll}
              className="shrink-0 rounded-md border border-neutral-300 px-2.5 py-1 text-[11px] font-medium text-neutral-600 hover:border-neutral-400"
            >
              Re-apply to sheet
            </button>
          </div>

          <SkuFields state={data.sku} onChange={setSku} name={data.name} />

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

          <SectionCard title="Code & descriptions (auto, editable)">
            <LabeledText
              label={'Name' + (link.name ? ' (auto)' : ' (manual)')}
              value={data.name}
              onChange={(v) => setLinkedField('name', v)}
            />
            <LabeledText
              label={'Code / Reference' + (link.code ? ' (auto)' : ' (manual)')}
              value={data.code}
              onChange={(v) => setLinkedField('code', v)}
            />
            <LabeledText
              label={'Short description' + (link.codeDescription ? ' (auto)' : ' (manual)')}
              value={data.codeDescription}
              onChange={(v) => setLinkedField('codeDescription', v)}
            />
            <LabeledTextarea
              label={'Commercial / technical description' + (link.description ? ' (auto)' : ' (manual)')}
              value={data.description}
              onChange={(v) => setLinkedField('description', v)}
              rows={4}
            />
          </SectionCard>

          <SectionCard title="Physical specs">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <LabeledText label="Width (mm)" type="number" value={data.ancho} onChange={(v) => set('ancho', v)} placeholder="-" />
              <LabeledText label="Height (mm)" type="number" value={data.alto} onChange={(v) => set('alto', v)} placeholder="-" />
              <LabeledText label="Depth (mm)" type="number" value={data.fondo} onChange={(v) => set('fondo', v)} placeholder="-" />
              <LabeledText label="Weight (kg)" type="number" value={data.peso} onChange={(v) => set('peso', v)} placeholder="-" />
            </div>
            <p className="-mt-1 text-[11px] text-neutral-500">
              Colors and Driver / control are taken from the SKU above and shown in the sheet automatically.
            </p>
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

      {/* Always-mounted natural-size sheet used as the PDF source, so Download
          PDF works from any tab (kept off-screen). */}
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
