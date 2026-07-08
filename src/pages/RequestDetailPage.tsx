import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  useRequest,
  useUpdateRequest,
  type RequestStatus,
} from '../lib/requestsApi';
import {
  useDeleteRequestItem,
  useDuplicateRequestItem,
  useRequestItems,
  type RequestItemRow,
} from '../lib/itemsApi';
import { downloadRequestPdf } from '../lib/requestPdf';
import { StatusBadge } from '../components/StatusBadge';

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

function reqLabel(n: number) {
  return `REQ-${String(n).padStart(4, '0')}`;
}

function money(value: number | null, currency: string): string {
  if (value === null || Number.isNaN(value)) return '—';
  return `${currency} ${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function netPrice(item: RequestItemRow): number | null {
  if (item.list_price === null || item.discount_pct === null) return null;
  return item.list_price * (1 - item.discount_pct / 100);
}

export function RequestDetailPage() {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();

  const requestQuery = useRequest(requestId ?? null);
  const itemsQuery = useRequestItems(requestId ?? null);
  const update = useUpdateRequest();
  const deleteItem = useDeleteRequestItem();
  const duplicateItem = useDuplicateRequestItem();

  const request = requestQuery.data;
  const items = itemsQuery.data ?? [];

  // `null` = follow the server value; a string = local unsaved edit.
  const [noteDraft, setNoteDraft] = useState<string | null>(null);

  if (requestQuery.isLoading || !request) {
    return <div className="py-20 text-center text-sm text-neutral-500">Loading request…</div>;
  }

  const note = noteDraft ?? request.note ?? '';
  const noteDirty = noteDraft !== null && noteDraft !== (request.note ?? '');

  function saveNote() {
    if (requestId && noteDirty) update.mutate({ id: requestId, note });
  }

  function setStatus(status: RequestStatus) {
    if (requestId) update.mutate({ id: requestId, status });
  }

  async function handleDeleteItem(id: string) {
    if (!window.confirm('Remove this product from the request?')) return;
    await deleteItem.mutateAsync(id);
  }

  async function handleDuplicate(id: string) {
    const row = await duplicateItem.mutateAsync(id);
    navigate(`/requests/${requestId}/items/${row.id}`);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[var(--color-line)] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <button
              onClick={() => navigate('/requests')}
              className="mb-1 text-xs font-medium text-neutral-500 hover:text-neutral-900"
            >
              ← All requests
            </button>
            <div className="flex items-center gap-3">
              <h1 className="font-mono text-lg font-semibold tracking-tight">{reqLabel(request.req_no)}</h1>
              <StatusBadge status={request.status} />
            </div>
            <p className="mt-0.5 text-xs text-neutral-500">
              {items.length} product{items.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={request.status}
              onChange={(e) => setStatus(e.target.value as RequestStatus)}
              className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 outline-none hover:border-neutral-400"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => downloadRequestPdf({ req_no: request.req_no, note: request.note, created_at: request.created_at }, items)}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-400"
            >
              Download PDF
            </button>
            {request.status !== 'completed' && (
              <button
                onClick={() => setStatus('completed')}
                className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-700"
              >
                Mark completed
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Note</label>
          <div className="flex items-start gap-2">
            <textarea
              value={note}
              onChange={(e) => setNoteDraft(e.target.value)}
              onBlur={saveNote}
              rows={2}
              placeholder="Context for purchasing (optional)…"
              className="w-full resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none hover:border-neutral-400 focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
            />
            {noteDirty && (
              <button
                onClick={saveNote}
                className="shrink-0 rounded-lg bg-neutral-900 px-3 py-2 text-xs font-semibold text-white hover:bg-neutral-700"
              >
                Save
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Products */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight">Products</h2>
        <button
          onClick={() => navigate(`/requests/${requestId}/items/new`)}
          className="rounded-lg bg-neutral-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-neutral-700"
        >
          + Add product
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--color-line)] bg-white">
        {itemsQuery.isLoading ? (
          <div className="p-10 text-center text-sm text-neutral-500">Loading products…</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">
            No products yet. Add the first one with “+ Add product”.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--color-line)] bg-neutral-50 text-left text-[11px] uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Image</th>
                <th className="px-4 py-2.5 font-semibold">Brand</th>
                <th className="px-4 py-2.5 font-semibold">Product</th>
                <th className="px-4 py-2.5 font-semibold">SKU</th>
                <th className="px-4 py-2.5 text-right font-semibold">List price</th>
                <th className="px-4 py-2.5 text-right font-semibold">Net</th>
                <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    {item.data.photoDataUrl ? (
                      <img src={item.data.photoDataUrl} alt="" className="h-10 w-10 rounded-md border border-neutral-200 object-cover" />
                    ) : (
                      <div className="h-10 w-10 rounded-md border border-dashed border-neutral-300 bg-neutral-50" />
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-600">{item.brand?.name || item.data.brand || '—'}</td>
                  <td className="px-4 py-3 font-medium text-neutral-900">
                    {item.product_name || <span className="text-neutral-400">(no name)</span>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-neutral-600">{item.manufacturer_sku || '—'}</td>
                  <td className="px-4 py-3 text-right text-xs text-neutral-700">{money(item.list_price, item.currency || 'USD')}</td>
                  <td className="px-4 py-3 text-right text-xs text-neutral-700">
                    {item.discount_pct !== null ? money(netPrice(item), item.currency || 'USD') : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <ActionBtn onClick={() => navigate(`/requests/${requestId}/items/${item.id}`)}>Open</ActionBtn>
                      <ActionBtn onClick={() => handleDuplicate(item.id)}>Duplicate</ActionBtn>
                      <ActionBtn danger onClick={() => handleDeleteItem(item.id)}>Remove</ActionBtn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function ActionBtn({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={
        'rounded-md border px-2.5 py-1 text-[11px] font-medium transition ' +
        (danger
          ? 'border-red-200 bg-red-50 text-red-600 hover:border-red-300'
          : 'border-neutral-300 text-neutral-600 hover:border-neutral-400 hover:text-neutral-900')
      }
    >
      {children}
    </button>
  );
}
