import type { SpecSheetData } from '../lib/specSheet';
import { skuColorName, skuDriverControlText } from '../lib/skuRules';
import { Icon } from './icons';

const dash = (v: string) => (v && v.trim() ? v.trim() : '—');

function dims(w: string, h: string, d: string, weight: string): string {
  const size = [w, h, d].map((v) => (v && v.trim() ? v.trim() : '-')).join(' × ');
  const base = `${size} mm`;
  return weight && weight.trim() ? `${base} · ${weight.trim()} kg` : base;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-neutral-100 py-2 last:border-0 sm:flex-row sm:items-baseline sm:gap-4">
      <div className="w-40 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">{label}</div>
      <div className="text-sm text-neutral-800">{value}</div>
    </div>
  );
}

/**
 * Read-only overview of the product as it will be created in the ERP (Plan Drive):
 * image, SKU, Brand, Name, Description + internal details (pricing, dimensions,
 * specs). Not a technical sheet — a "ready to create" summary.
 */
export function ProductOverview({ data }: { data: SpecSheetData }) {
  const brand = data.brand;
  const list = data.listPrice.trim() === '' ? null : Number(data.listPrice);
  const disc = data.discountPct.trim() === '' ? null : Number(data.discountPct);
  const net = list !== null && disc !== null && !Number.isNaN(list) ? list * (1 - disc / 100) : null;
  const money = (v: number) => `${data.currency || 'USD'} ${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const colorCode = data.sku.color.trim();
  const colorText = colorCode ? `${skuColorName(colorCode)} (${colorCode})` : '';
  const driverControl = skuDriverControlText(data.sku);
  const specRows = data.datosTecnicos.filter((t) => t.campo && (t.valor || t.unidad));
  const certs = (data.iconList || '').split(',').map((s) => s.trim()).filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-4 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700">
        <Icon name="box" />
        Overview of the product ready to be created in the ERP catalog (Plan Drive).
      </div>

      <div className="rounded-2xl border border-[var(--color-line)] bg-white p-6">
        {/* Image + identity */}
        <div className="flex flex-col gap-5 sm:flex-row">
          <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50">
            {data.photoDataUrl ? (
              <img src={data.photoDataUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-neutral-300"><Icon name="box" size={28} /></span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="mt-0.5 divide-y divide-neutral-100">
              <Row label="SKU" value={<span className="font-mono">{dash(data.manufacturerSku)}</span>} />
              <Row label="Brand" value={dash(brand)} />
              <Row label="Name" value={<span className="font-medium">{dash(data.productName)}</span>} />
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Description</div>
          <p className="whitespace-pre-wrap rounded-lg bg-neutral-50 p-3 text-sm text-neutral-800">
            {data.description.trim() || <span className="text-neutral-400">No description</span>}
          </p>
        </div>

        {/* Internal details */}
        <div className="mt-6">
          <div className="mb-2 border-t border-neutral-100 pt-4 text-center text-[11px] font-semibold uppercase tracking-[0.15em] text-neutral-400">
            Internal details
          </div>
          <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            <div>
              <Row label="Category" value={dash([data.category, data.subcategory].filter(Boolean).join(' · '))} />
              <Row label="List price" value={list !== null && !Number.isNaN(list) ? money(list) : '—'} />
              <Row label="Discount" value={disc !== null ? `${disc}%` : '—'} />
              <Row label="Net price" value={net !== null ? money(net) : '—'} />
            </div>
            <div>
              <Row label="Product dims" value={dims(data.ancho, data.alto, data.fondo, data.peso)} />
              <Row label="Shipping dims" value={dims(data.shipAncho, data.shipAlto, data.shipFondo, data.shipPeso)} />
              {colorText && <Row label="Color / finish" value={colorText} />}
              {data.montaje && <Row label="Mounting" value={data.montaje} />}
              {driverControl && <Row label="Driver / control" value={driverControl} />}
            </div>
          </div>
        </div>

        {/* Specs */}
        {specRows.length > 0 && (
          <div className="mt-6">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Specifications</div>
            <div className="overflow-hidden rounded-lg border border-neutral-200">
              <table className="w-full text-sm">
                <tbody>
                  {specRows.map((t, i) => (
                    <tr key={i} className="border-b border-neutral-100 last:border-0">
                      <td className="w-1/2 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-500">{t.campo}</td>
                      <td className="px-3 py-2 text-neutral-800">
                        {t.valor}
                        {t.unidad ? ` ${t.unidad}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Certifications */}
        {certs.length > 0 && (
          <div className="mt-6">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Certifications</div>
            <div className="flex flex-wrap gap-2">
              {certs.map((c, i) => (
                <span key={i} className="rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700">
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
