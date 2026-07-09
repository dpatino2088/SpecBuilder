import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Download, Plus } from 'lucide-react';
import { toast, useConfirm } from '../components/feedback';
import { useRequest, useUpdateRequest, type RequestStatus } from '../lib/requestsApi';
import {
  useDeleteRequestItem,
  useDuplicateRequestItem,
  useRequestItems,
  type RequestItemRow,
} from '../lib/itemsApi';
import { downloadRequestPdf } from '../lib/requestPdf';
import { StatusBadge } from '../components/StatusBadge';
import { Icon, IconButton } from '../components/icons';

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

const btnPrimary =
  'inline-flex items-center justify-center gap-2 bg-gray-900 px-4 py-2 text-xs font-medium uppercase tracking-wide text-white transition-colors hover:bg-gray-800';
const btnSecondary =
  'inline-flex items-center justify-center gap-2 border border-gray-300 bg-white px-4 py-2 text-xs font-medium uppercase tracking-wide text-gray-900 transition-colors hover:bg-gray-50';

export function RequestDetailPage() {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const confirm = useConfirm();

  const requestQuery = useRequest(requestId ?? null);
  const itemsQuery = useRequestItems(requestId ?? null);
  const update = useUpdateRequest();
  const deleteItem = useDeleteRequestItem();
  const duplicateItem = useDuplicateRequestItem();

  const request = requestQuery.data;
  const items = itemsQuery.data ?? [];

  const [noteDraft, setNoteDraft] = useState<string | null>(null);

  if (requestQuery.isLoading || !request) {
    return <div className="py-20 text-center text-sm text-gray-500">Loading request…</div>;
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
    const ok = await confirm({
      title: 'Remove product',
      message: 'Remove this product from the request?',
      confirmLabel: 'Remove',
      danger: true,
    });
    if (!ok) return;
    await deleteItem.mutateAsync(id);
    toast.success('Product removed');
  }

  async function handleDuplicate(id: string) {
    const row = await duplicateItem.mutateAsync(id);
    navigate(`/requests/${requestId}/items/${row.id}`);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-gray-200 pb-3">
        <button
          onClick={() => navigate('/requests')}
          className="mb-2 inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to Requests
        </button>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-3xl font-light tracking-widest text-gray-900">{reqLabel(request.req_no)}</h1>
            <StatusBadge status={request.status} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={request.status}
              onChange={(e) => setStatus(e.target.value as RequestStatus)}
              className="border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => downloadRequestPdf({ req_no: request.req_no, note: request.note, created_at: request.created_at }, items)}
              className={btnSecondary}
            >
              <Download className="h-4 w-4" /> Download PDF
            </button>
            {request.status !== 'completed' && (
              <button onClick={() => setStatus('completed')} className={btnPrimary}>
                <Check className="h-4 w-4" /> Mark completed
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Note */}
      <div className="border border-gray-200 bg-white p-4">
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500">Note</label>
        <div className="flex items-start gap-2">
          <textarea
            value={note}
            onChange={(e) => setNoteDraft(e.target.value)}
            onBlur={saveNote}
            rows={2}
            placeholder="Context for purchasing (optional)…"
            className="w-full resize-y border border-gray-300 bg-white px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
          {noteDirty && (
            <button onClick={saveNote} className={btnPrimary + ' shrink-0'}>
              Save
            </button>
          )}
        </div>
      </div>

      {/* Products */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">
          Products <span className="ml-1 font-normal text-gray-400">({items.length})</span>
        </h2>
        <button onClick={() => navigate(`/requests/${requestId}/items/new`)} className={btnPrimary}>
          <Plus className="h-4 w-4" /> Add product
        </button>
      </div>

      <div className="border border-gray-200 bg-white">
        <div className="overflow-x-auto">
          {itemsQuery.isLoading ? (
            <div className="py-12 text-center text-xs text-gray-500">Loading products…</div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-500">
              No products yet. Add the first one with “Add product”.
            </div>
          ) : (
            <table className="w-full">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="w-12 px-2 py-2"></th>
                  <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Product</th>
                  <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Brand</th>
                  <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Mfr. SKU</th>
                  <th className="px-3 py-2 text-right text-[10px] font-medium uppercase tracking-wider text-gray-500">List price</th>
                  <th className="px-3 py-2 text-right text-[10px] font-medium uppercase tracking-wider text-gray-500">Net</th>
                  <th className="w-24 px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="cursor-pointer transition-colors hover:bg-gray-50"
                    onClick={() => navigate(`/requests/${requestId}/items/${item.id}`)}
                  >
                    <td className="px-2 py-1.5">
                      {item.data.photoDataUrl ? (
                        <img src={item.data.photoDataUrl} alt="" className="h-10 w-10 border border-gray-200 object-cover" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center border border-gray-200 bg-gray-100 text-gray-400">
                          <Icon name="box" size={16} />
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-1.5">
                      <p className="text-xs font-medium leading-tight text-gray-900">
                        {item.product_name || <span className="text-gray-400">(no name)</span>}
                      </p>
                      {(item.category || item.subcategory) && (
                        <p className="text-[10px] text-gray-400">
                          {[item.category, item.subcategory].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-xs text-gray-500">{item.brand?.name || item.data.brand || '—'}</td>
                    <td className="px-3 py-1.5 font-mono text-xs text-gray-500">{item.manufacturer_sku || '—'}</td>
                    <td className="px-3 py-1.5 text-right text-xs tabular-nums text-gray-600">{money(item.list_price, item.currency || 'USD')}</td>
                    <td className="px-3 py-1.5 text-right text-xs tabular-nums text-gray-600">
                      {item.discount_pct !== null ? money(netPrice(item), item.currency || 'USD') : '—'}
                    </td>
                    <td className="px-3 py-1.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <IconButton icon="eye" title="Open" onClick={() => navigate(`/requests/${requestId}/items/${item.id}`)} />
                        <IconButton icon="copy" title="Duplicate" onClick={() => handleDuplicate(item.id)} />
                        <IconButton icon="trash" title="Remove" danger onClick={() => handleDeleteItem(item.id)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
