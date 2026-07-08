import { useMemo, useState } from 'react';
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
import { Icon, IconButton } from '../components/icons';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en', { dateStyle: 'medium' });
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
  const [search, setSearch] = useState('');
  const [pdfBusy, setPdfBusy] = useState<string | null>(null);
  const list = useRequestsList(trashed);

  const create = useCreateRequest();
  const softDelete = useSoftDeleteRequest();
  const restore = useRestoreRequest();
  const hardDelete = useHardDeleteRequest();

  const rows = useMemo(() => {
    const all = list.data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all.filter((r) => {
      const who = (r.requester?.full_name || r.requester?.email || '').toLowerCase();
      return reqLabel(r.req_no).toLowerCase().includes(q) || who.includes(q) || (r.note ?? '').toLowerCase().includes(q);
    });
  }, [list.data, search]);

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
    <div className="flex flex-col gap-6">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold uppercase tracking-tight text-neutral-900">Product Requests</h1>
          <p className="mt-0.5 text-sm text-neutral-500">Requests to create products in the ERP catalog</p>
        </div>
        <button
          onClick={handleNew}
          disabled={create.isPending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
        >
          <Icon name="plus" /> {create.isPending ? 'Creating…' : 'New request'}
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
            <Icon name="search" />
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search REQ #, requester…"
            className="w-full rounded-lg border border-neutral-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
          />
        </div>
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
      </div>

      {list.isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          Failed to load: {(list.error as Error).message}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[var(--color-line)] bg-white">
        {list.isLoading ? (
          <div className="p-10 text-center text-sm text-neutral-500">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">
            {trashed ? 'Trash is empty.' : search ? 'No requests match your search.' : 'No requests yet. Create the first one with “New request”.'}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--color-line)] bg-neutral-50 text-left text-[11px] uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Request</th>
                <th className="px-4 py-3 font-semibold">Requested by</th>
                <th className="px-4 py-3 font-semibold">Created</th>
                <th className="px-4 py-3 font-semibold">Products</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="cursor-pointer border-b border-neutral-100 last:border-0 hover:bg-neutral-50"
                  onClick={() => !trashed && navigate(`/requests/${row.id}`)}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-neutral-100 text-neutral-500">
                        <Icon name="box" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-neutral-900">{reqLabel(row.req_no)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-600">
                    {row.requester?.full_name || row.requester?.email || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-500">{formatDate(row.created_at)}</td>
                  <td className="px-4 py-3 text-xs text-neutral-600">{requestItemCount(row)}</td>
                  <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end gap-1.5">
                      {trashed ? (
                        <>
                          <IconButton icon="restore" title="Restore" onClick={() => restore.mutateAsync(row.id)} />
                          <IconButton icon="trash" title="Delete permanently" danger onClick={() => handleHardDelete(row.id)} />
                        </>
                      ) : (
                        <>
                          <IconButton icon="eye" title="Open" onClick={() => navigate(`/requests/${row.id}`)} />
                          <IconButton
                            icon="download"
                            title={pdfBusy === row.id ? 'Generating PDF…' : 'Download PDF'}
                            disabled={pdfBusy === row.id}
                            onClick={() => handlePdf(row)}
                          />
                          <IconButton icon="trash" title="Delete" danger onClick={() => softDelete.mutateAsync(row.id)} />
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!list.isLoading && rows.length > 0 && (
          <div className="border-t border-[var(--color-line)] bg-neutral-50 px-4 py-2.5 text-right text-[11px] text-neutral-500">
            {rows.length} request{rows.length === 1 ? '' : 's'}
          </div>
        )}
      </div>
    </div>
  );
}
