import { forwardRef, useLayoutEffect, useRef, useState, type Ref } from 'react';
import type { SpecSheetData } from '../lib/specSheet';
import { skuColorName, skuDriverControlText } from '../lib/skuRules';

// Faithful port of the `.sheet` styles from portal-fichas-tecnicas.html so the
// preview (and the PDF capture) match the original Letter-sized document.
const SHEET_CSS = `
.specsheet-scope {
  --page-width: 21.59cm;
  --page-height: 27.94cm;
  --page-margin: 1.5cm;
  --render-size: calc((var(--page-width) - var(--page-margin) * 2) * 0.245);
  --meta-height: calc(4mm + 2mm);
  font-family: "Helvetica Neue", Arial, sans-serif;
  color: #222;
  display: flex;
  justify-content: center;
}
.specsheet-scope *, .specsheet-scope *::before, .specsheet-scope *::after { box-sizing: border-box; }
.specsheet-scope .sheet {
  width: var(--page-width);
  min-height: var(--page-height);
  margin: 0 auto;
  background: #fff;
  padding: var(--page-margin);
  box-shadow: 0px 8px 30px rgba(0, 0, 0, 0.12);
  border-radius: 4px;
  font-size: 0.92rem;
  line-height: 1.4;
}
.specsheet-scope .sheet-header {
  display: grid;
  grid-template-columns: max(180px, calc((var(--page-width) - var(--page-margin) * 2) / 3)) 1fr;
  grid-template-rows: 1fr auto;
  align-items: stretch;
  margin-bottom: 24px;
}
.specsheet-scope .photo-wrapper {
  width: 100%;
  max-width: var(--render-size);
  aspect-ratio: 1 / 1;
  background: #e0e0e0;
  border: 1px solid #bcbcbc;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  justify-self: flex-start;
  color: #8a8a8a;
  font-size: 0.8rem;
}
.specsheet-scope .photo-wrapper img { width: 100%; height: 100%; object-fit: cover; }
.specsheet-scope .header-right { display: flex; flex-direction: column; justify-content: space-between; gap: 12px; }
.specsheet-scope .logo-wrapper { display: flex; justify-content: flex-end; align-items: flex-start; }
.specsheet-scope .meta-bar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.6cm;
  background: #111;
  color: #fff;
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  padding: 0 0.8cm;
  min-height: var(--meta-height);
  text-transform: uppercase;
  border-top: 1px solid #111;
  grid-column: 1 / -1;
  grid-row: 2 / 3;
  align-self: start;
  width: calc(100% - var(--render-size));
  margin-left: var(--render-size);
  margin-top: calc(-1 * var(--meta-height));
}
.specsheet-scope .meta-bar span { display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; }
.specsheet-scope .meta-code { margin-left: auto; }
.specsheet-scope .logo-block { width: 152px; height: 102px; display: flex; align-items: center; justify-content: center; margin-left: auto; background: #fff; }
.specsheet-scope .logo-block img { max-width: 100%; max-height: 100%; object-fit: contain; }
.specsheet-scope .product-name { font-size: 1.3rem; font-weight: 600; margin: 2px 0; }
.specsheet-scope .product-brand { font-size: 0.95rem; color: #555; margin-bottom: 4px; }
.specsheet-scope .last-update, .specsheet-scope .code-box, .specsheet-scope .description,
.specsheet-scope .split, .specsheet-scope .sheet table:not(.print-frame), .specsheet-scope .icon-row,
.specsheet-scope .diagram, .specsheet-scope .notes { margin-bottom: 14px; }
.specsheet-scope .description { text-align: justify; line-height: 1.45; white-space: pre-wrap; }
.specsheet-scope .code-box { background: #f6f6f6; padding: 10px 12px; border-radius: 4px; }
.specsheet-scope .split { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; }
.specsheet-scope .sheet h2 {
  font-size: 0.85rem; letter-spacing: 0.04em; color: #111;
  margin: 16px 0 6px; padding-bottom: 3px; border-bottom: 2px solid #111;
}
.specsheet-scope .sheet table:not(.print-frame) { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.specsheet-scope .sheet table:not(.print-frame) th, .specsheet-scope .sheet table:not(.print-frame) td {
  border-bottom: 1px solid #e2e2e2; padding: 7px 4px; text-align: left;
}
.specsheet-scope .sheet table:not(.print-frame) th { text-transform: uppercase; font-size: 0.72rem; color: #222; font-weight: 600; }
.specsheet-scope .sheet table:not(.print-frame) td { font-size: 0.82rem; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Print page-frame: a wrapper table whose thead/tfoot become repeating top/bottom
   margins on every printed page (so we can use @page margin:0 and drop the
   browser's URL/date header & footer). On screen it collapses to plain blocks so
   the Viewer is unchanged. The print activation lives in the print pageStyle. */
.specsheet-scope .print-frame,
.specsheet-scope .print-frame > thead,
.specsheet-scope .print-frame > tbody,
.specsheet-scope .print-frame > tfoot,
.specsheet-scope .print-frame > thead > tr,
.specsheet-scope .print-frame > tbody > tr,
.specsheet-scope .print-frame > tfoot > tr,
.specsheet-scope .print-frame > thead > tr > td,
.specsheet-scope .print-frame > tbody > tr > td,
.specsheet-scope .print-frame > tfoot > tr > td {
  display: block; width: auto; margin: 0; padding: 0; border: 0; font-size: inherit;
}
.specsheet-scope .print-frame > thead, .specsheet-scope .print-frame > tfoot { display: none; }
.specsheet-scope .print-vspace { height: 0; }
.specsheet-scope .summary-table td { white-space: normal; overflow: visible; text-overflow: unset; }
.specsheet-scope .summary-table tr + tr td { border-top: 1px solid #e2e2e2; padding-top: 6px; }
.specsheet-scope .tech-grid { display: flex; gap: 20px; flex-wrap: nowrap; align-items: flex-start; margin-bottom: 14px; }
.specsheet-scope .tech-grid table { width: calc(50% - 10px); font-size: 0.9rem; min-width: 0; }
.specsheet-scope .tech-table { width: 100%; table-layout: fixed; }
.specsheet-scope .tech-table col.col-field { width: 50%; }
.specsheet-scope .tech-table col.col-value { width: 30%; }
.specsheet-scope .tech-table col.col-unit { width: 20%; }
.specsheet-scope .tech-grid table.full-width { width: 100%; }
.specsheet-scope .icon-row { display: flex; gap: 16px; flex-wrap: wrap; border-bottom: 1px solid #e2e2e2; padding: 12px 0 18px; }
.specsheet-scope .icon { width: 60px; height: 50px; border: 1px solid #999; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 0.78rem; text-align: center; }
.specsheet-scope .diagram { display: flex; justify-content: flex-start; padding: 8px 0 4px; }
.specsheet-scope .diagram img { max-width: calc((var(--page-width) - var(--page-margin) * 2) * 0.2333); width: 100%; height: auto; object-fit: contain; }
.specsheet-scope .notes { font-size: 0.82rem; color: #444; }
.specsheet-scope .footer-note { font-size: 0.72rem; color: #777; margin-top: 8px; }
`;

const PLACEHOLDER = 'Enter value';
const fmt = (v: string) => (v && v.trim().length ? v : PLACEHOLDER);
const opt = (v: string) => (v && v.trim().length ? v.trim() : '');

interface PreviewTechRow {
  campo: string;
  valor: string;
  unidad: string;
}

function TechTable({ rows, fullWidth }: { rows: PreviewTechRow[]; fullWidth?: boolean }) {
  return (
    <table className={'tech-table' + (fullWidth ? ' full-width' : '')}>
      <colgroup>
        <col className="col-field" />
        <col className="col-value" />
        <col className="col-unit" />
      </colgroup>
      <thead>
        <tr>
          <th>Field</th>
          <th>Value</th>
          <th>Unit</th>
        </tr>
      </thead>
      <tbody>
        {rows.length ? (
          rows.map((row, i) => (
            <tr key={i}>
              <td>{row.campo}</td>
              <td>{row.valor}</td>
              <td>{row.unidad}</td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={3} />
          </tr>
        )}
      </tbody>
    </table>
  );
}

/**
 * Letter-proportioned preview that scales to fit the available column width.
 * The visual scale lives on a wrapper; `sheetRef` points to the natural-size
 * sheet so the PDF capture stays full resolution regardless of on-screen zoom.
 */
export function FittedSheetPreview({
  data,
  sheetRef,
}: {
  data: SpecSheetData;
  sheetRef?: Ref<HTMLDivElement>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const container = containerRef.current;
    const inner = innerRef.current;
    if (!container || !inner) return;

    const recompute = () => {
      const sheetW = inner.offsetWidth || 1;
      const sheetH = inner.offsetHeight || 1;
      const avail = container.clientWidth;
      const s = Math.min(1, avail / sheetW);
      setScale(s);
      setBox({ w: sheetW * s, h: sheetH * s });
    };

    const ro = new ResizeObserver(recompute);
    ro.observe(container);
    ro.observe(inner);
    recompute();
    return () => ro.disconnect();
  }, [data]);

  return (
    <div ref={containerRef} className="w-full">
      <div style={{ width: box.w || undefined, height: box.h || undefined, marginInline: 'auto' }}>
        <div ref={innerRef} style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          <SpecSheetPreview ref={sheetRef} data={data} />
        </div>
      </div>
    </div>
  );
}

export const SpecSheetPreview = forwardRef<HTMLDivElement, { data: SpecSheetData }>(
  function SpecSheetPreview({ data }, ref) {
    const configs = data.configuraciones.filter(
      (c) => c.codigo || c.descripcion || c.componente,
    );
    // Color and Driver / control are sourced directly from the SKU.
    const colorCode = data.sku.color.trim();
    const colorText = colorCode ? `${skuColorName(colorCode)} (${colorCode})` : '';
    const driverControlText = skuDriverControlText(data.sku);
    const techRows = data.datosTecnicos
      .filter((t) => t.campo || t.valor || t.unidad)
      .map((t) => ({ ...t, valor: t.valor.trim() === '' ? '-' : t.valor }));
    const iconos = (data.iconList || '')
      .split(',')
      .map((i) => i.trim())
      .filter(Boolean);

    const primaryCodeRaw = data.code ? data.code.split(' - ')[0] || data.code : '';
    const dimensionText = `${data.ancho || '-'} W × ${data.alto || '-'} H × ${data.fondo || '-'} D mm`;
    const weightText = data.peso ? `${data.peso} kg` : '-';
    const controlNoteText = opt(data.controlNotes);
    const footerNoteText = opt(data.footerNote);

    const techMid = Math.ceil(techRows.length / 2);
    const leftTech = techRows.slice(0, techMid);
    const rightTech = techRows.slice(techMid);

    return (
      <div className="specsheet-scope" ref={ref}>
        <style>{SHEET_CSS}</style>
        <div className="sheet preview-sheet">
          <table className="print-frame">
            <thead>
              <tr className="frame-row">
                <td className="frame-cell">
                  <div className="print-vspace" />
                </td>
              </tr>
            </thead>
            <tbody>
              <tr className="frame-row">
                <td className="frame-cell">
          <div className="sheet-header">
            <div className="photo-wrapper">
              {data.photoDataUrl ? (
                <img src={data.photoDataUrl} alt="Product image" />
              ) : (
                'Main render'
              )}
            </div>
            <div className="header-right">
              <div className="logo-wrapper">
                {data.logoDataUrl && (
                  <div className="logo-block">
                    <img src={data.logoDataUrl} alt="Logo" />
                  </div>
                )}
              </div>
            </div>
            <div className="meta-bar">
              <span className="meta-code">Code: {fmt(primaryCodeRaw)}</span>
            </div>
          </div>

          <div className="product-name">{fmt(data.name || data.productName)}</div>
          <div className="product-brand">{fmt(data.brand)}</div>
          <div className="last-update">Last updated: {fmt(data.lastUpdate)}</div>

          <h2>Product configurations</h2>
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Description</th>
                <th>Component</th>
              </tr>
            </thead>
            <tbody>
              {configs.length ? (
                configs.map((cfg, i) => (
                  <tr key={i}>
                    <td>{cfg.codigo}</td>
                    <td>{cfg.descripcion}</td>
                    <td>{cfg.componente || ''}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3}>No configurations</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="code-box">
            <div>
              <strong>Product code:</strong> {fmt(data.code)}
            </div>
            <div>
              <strong>Short description:</strong> {fmt(data.codeDescription)}
            </div>
          </div>

          <h2>Description</h2>
          <div className="description">{fmt(data.description)}</div>

          <h2>General data</h2>
          <div className="split data-summary">
            <table className="mini-table summary-table">
              <thead>
                <tr>
                  <th>Dimensions</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{dimensionText}</td>
                </tr>
                <tr>
                  <td>Weight: {weightText}</td>
                </tr>
              </tbody>
            </table>
            <table className="mini-table summary-table">
              <thead>
                <tr>
                  <th>Colors</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{fmt(colorText)}</td>
                </tr>
              </tbody>
            </table>
            <table className="mini-table summary-table">
              <thead>
                <tr>
                  <th>Mounting</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{fmt(data.montaje)}</td>
                </tr>
              </tbody>
            </table>
            <table className="mini-table summary-table">
              <thead>
                <tr>
                  <th>Driver / control</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{fmt(driverControlText)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2>Technical data</h2>
          <div className="tech-grid">
            <TechTable rows={leftTech} fullWidth={rightTech.length === 0} />
            {rightTech.length > 0 && <TechTable rows={rightTech} />}
          </div>
          {controlNoteText && <div className="notes">{controlNoteText}</div>}

          {data.diagramDataUrl && (
            <>
              <h2>Photometry</h2>
              <div className="diagram">
                <img src={data.diagramDataUrl} alt="Diagram" />
              </div>
            </>
          )}

          <h2>Certifications</h2>
          <div className="icon-row">
            {iconos.map((icon, i) => (
              <div className="icon" key={i}>
                {icon}
              </div>
            ))}
          </div>
          {footerNoteText && <div className="footer-note">{footerNoteText}</div>}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="frame-row">
                <td className="frame-cell">
                  <div className="print-vspace" />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  },
);
