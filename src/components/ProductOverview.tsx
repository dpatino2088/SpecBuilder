import type { SpecSheetData } from '../lib/specSheet';
import type { FormSection } from '../lib/formTemplatesApi';
import { Icon } from './icons';

const dash = (v: string) => (v && v.trim() ? v.trim() : '—');

function dims(w: string, h: string, d: string, weight: string): string {
  const size = [w, h, d].map((v) => (v && v.trim() ? v.trim() : '-')).join(' × ');
  const base = `${size} mm`;
  return weight && weight.trim() ? `${base} · ${weight.trim()} kg` : base;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-gray-100 py-2 last:border-0 sm:flex-row sm:items-baseline sm:gap-4">
      <div className="w-40 shrink-0 text-[11px] font-medium uppercase tracking-wide text-gray-500">{label}</div>
      <div className="text-sm text-gray-800">{value}</div>
    </div>
  );
}

/** Resolve the human display value for a stored attribute answer. */
function attrDisplay(sections: FormSection[], fieldKey: string, raw: string): { label: string; value: string } | null {
  for (const section of sections) {
    const field = section.fields.find((f) => f.field_key === fieldKey);
    if (!field) continue;
    if (!raw.trim()) return null;
    if (field.type === 'select') {
      const opt = field.options.find((o) => o.value === raw);
      return { label: field.label, value: opt?.label ?? raw };
    }
    if (field.type === 'boolean') {
      return { label: field.label, value: raw === 'yes' || raw === 'true' ? 'Yes' : 'No' };
    }
    return { label: field.label, value: field.unit ? `${raw} ${field.unit}` : raw };
  }
  return null;
}

/**
 * Read-only overview of the product as it will be created in the ERP (Plan Drive):
 * image, SKU, Brand, Name, Description + internal details (pricing, dimensions)
 * and the answered attributes resolved via the form template.
 */
export function ProductOverview({ data, sections = [] }: { data: SpecSheetData; sections?: FormSection[] }) {
  const brand = data.brand;
  const list = data.listPrice.trim() === '' ? null : Number(data.listPrice);
  const disc = data.discountPct.trim() === '' ? null : Number(data.discountPct);
  const net = list !== null && disc !== null && !Number.isNaN(list) ? list * (1 - disc / 100) : null;
  const money = (v: number) => `${data.currency || 'USD'} ${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const attrRows = sections
    .flatMap((s) => s.fields.map((f) => attrDisplay(sections, f.field_key, data.attributes[f.field_key] ?? '')))
    .filter((r): r is { label: string; value: string } => r !== null);

  const specRows = data.datosTecnicos.filter((t) => t.campo && (t.valor || t.unidad));
  const certs = (data.iconList || '').split(',').map((s) => s.trim()).filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-4 flex items-center gap-2 border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700">
        <Icon name="box" />
        Overview of the product ready to be created in the ERP catalog (Plan Drive).
      </div>

      <div className="border border-gray-200 bg-white p-6">
        {/* Image + identity */}
        <div className="flex flex-col gap-5 sm:flex-row">
          <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden border border-gray-200 bg-gray-50">
            {data.photoDataUrl ? (
              <img src={data.photoDataUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-gray-300"><Icon name="box" size={28} /></span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="mt-0.5 divide-y divide-gray-100">
              <Row label="SKU" value={<span className="font-mono">{dash(data.manufacturerSku)}</span>} />
              <Row label="Brand" value={dash(brand)} />
              {data.vendor && <Row label="Vendor" value={dash(data.vendor)} />}
              <Row label="Name" value={<span className="font-medium">{dash(data.productName)}</span>} />
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-gray-500">Description</div>
          <p className="whitespace-pre-wrap border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800">
            {data.description.trim() || <span className="text-gray-400">No description</span>}
          </p>
        </div>

        {/* Internal details */}
        <div className="mt-6">
          <div className="mb-2 border-t border-gray-100 pt-4 text-center text-[11px] font-medium uppercase tracking-[0.15em] text-gray-500">
            Internal details
          </div>
          <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            <div>
              <Row label="Category" value={dash([data.category, data.subcategory].filter(Boolean).join(' · '))} />
              <Row label="List price" value={list !== null && !Number.isNaN(list) ? money(list) : '—'} />
              <Row label="Discount" value={disc !== null ? `${disc}%` : '—'} />
              <Row label="Purchase price" value={net !== null ? money(net) : '—'} />
            </div>
            <div>
              <Row label="Product dims" value={dims(data.ancho, data.alto, data.fondo, data.peso)} />
              <Row label="Shipping dims" value={dims(data.shipAncho, data.shipAlto, data.shipFondo, data.shipPeso)} />
            </div>
          </div>
        </div>

        {/* Attributes (from the category template) */}
        {attrRows.length > 0 && (
          <div className="mt-6">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-gray-500">Attributes</div>
            <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              {attrRows.map((r, i) => (
                <Row key={i} label={r.label} value={r.value} />
              ))}
            </div>
          </div>
        )}

        {/* Specs */}
        {specRows.length > 0 && (
          <div className="mt-6">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-gray-500">Specifications</div>
            <div className="overflow-hidden border border-gray-200">
              <table className="w-full text-sm">
                <tbody>
                  {specRows.map((t, i) => (
                    <tr key={i} className="border-b border-gray-100 last:border-0">
                      <td className="w-1/2 bg-gray-50 px-3 py-2 text-xs font-medium text-gray-500">{t.campo}</td>
                      <td className="px-3 py-2 text-gray-800">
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
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-gray-500">Certifications</div>
            <div className="flex flex-wrap gap-2">
              {certs.map((c, i) => (
                <span key={i} className="border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700">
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
