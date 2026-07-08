import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  requestItemCount,
  useCreateRequest,
  useHardDeleteRequest,
  useRequestsList,
  useRestoreRequest,
  useSoftDeleteRequest,
  type RequestListItem,
} from '../lib/requestsApi';
import { fetchRequestItems } from '../lib/itemsApi';
import { downloadRequestPdf } from '../lib/requestPdf';
import { StatusBadge } from '../components/StatusBadge';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

function reqLabel(n: number) {
  return `REQ-${String(n).padStart(4, '0')}`;
}

export function RequestsListPage() {
  const navigate = useNavigate();
  const [trashed, setTrashed] = useState(false);
  const [pdfBusy, setPdfBusy] = useState<string | null>(null);
  const list = useRequestsList(trashed);

  const create = useCreateRequest();
  const softDelete = useSoftDeleteRequest();
  const restore = useRestoreRequest();
  const hardDelete = useHardDeleteRequest();

  const rows = list.data ?? [];

  async function handleNew() {
    const row = await create.mutateAsync('');
    navigate(`/requests/${row.id}`);
  }

  async function handleHardDelete(id: string) {
    if (!window.confirm('Permanently delete this request and its products? This cannot be undone.')) return;
    await hardDelete.mutateAsync(id);
  }

  async function handlePdf(row: RequestListItem) {
    setPdfBusy(row.id);
    try {
      const items = await fetchRequestItems(row.id);
      downloadRequestPdf({ req_no: row.req_no, note: row.note, created_at: row.created_at }, items);
    } finally {
      setPdfBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Product requests</h1>
          <p className="text-xs text-neutral-500">
            {trashed ? 'Trash — deleted requests' : 'Requests to create products in the ERP catalog'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-neutral-300 p-0.5">
            <button
              onClick={() => setTrashed(false)}
              className={'rounded-md px-3 py-1 text-xs font-medium transition ' + (!trashed ? 'bg-neutral-900 text-white' : 'text-neutral-600')}
            >
              Active
            </button>
            <button
              onClick={() => setTrashed(true)}
              className={'rounded-md px-3 py-1 text-xs font-medium transition ' + (trashed ? 'bg-neutral-900 text-white' : 'text-neutral-600')}
            >
              Trash
            </button>
          </div>
          {!trashed && (
            <button
              onClick={handleNew}
              disabled={create.isPending}
              className="rounded-lg bg-neutral-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
            >
              {create.isPending ? 'Creating…' : '+ New request'}
            </button>
          )}
        </div>
      </div>

      {list.isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          Failed to load: {(list.error as Error).message}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[var(--color-line)] bg-white">
        {list.isLoading ? (
          <div className="p-10 text-center text-sm text-neutral-500">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">
            {trashed ? 'Trash is empty.' : 'No requests yet. Create the first one with “+ New request”.'}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--color-line)] bg-neutral-50 text-left text-[11px] uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Request</th>
                <th className="px-4 py-2.5 font-semibold">Requested by</th>
                <th className="px-4 py-2.5 font-semibold">Created</th>
                <th className="px-4 py-2.5 font-semibold">Products</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-neutral-900">{reqLabel(row.req_no)}</td>
                  <td className="px-4 py-3 text-xs text-neutral-600">
                    {row.requester?.full_name || row.requester?.email || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-500">{formatDate(row.created_at)}</td>
                  <td className="px-4 py-3 text-xs text-neutral-600">{requestItemCount(row)}</td>
                  <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      {trashed ? (
                        <>
                          <ActionBtn onClick={() => restore.mutateAsync(row.id)}>Restore</ActionBtn>
                          <ActionBtn danger onClick={() => handleHardDelete(row.id)}>Delete</ActionBtn>
                        </>
                      ) : (
                        <>
                          <ActionBtn onClick={() => navigate(`/requests/${row.id}`)}>Open</ActionBtn>
                          <ActionBtn onClick={() => handlePdf(row)}>
                            {pdfBusy === row.id ? 'PDF…' : 'PDF'}
                          </ActionBtn>
                          <ActionBtn danger onClick={() => softDelete.mutateAsync(row.id)}>Delete</ActionBtn>
                        </>
                      )}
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
