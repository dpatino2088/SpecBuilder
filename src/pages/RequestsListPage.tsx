import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { toast, useConfirm } from '../components/feedback';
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

const btnPrimary =
  'inline-flex items-center justify-center gap-2 bg-gray-900 px-6 py-3 text-sm font-medium uppercase tracking-wide text-white transition-colors hover:bg-gray-800 disabled:opacity-50';

export function RequestsListPage() {
  const navigate = useNavigate();
  const confirm = useConfirm();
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
    const ok = await confirm({
      title: 'Delete permanently',
      message: 'Permanently delete this request and its products? This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    await hardDelete.mutateAsync(id);
    toast.success('Request deleted');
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
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="mb-2 text-3xl font-light uppercase tracking-widest text-gray-900">Product Requests</h1>
          <p className="text-gray-600">Requests to create products in the ERP catalog</p>
        </div>
        <button onClick={handleNew} disabled={create.isPending} className={btnPrimary}>
          <Plus className="h-4 w-4" />
          {create.isPending ? 'Creating…' : 'New request'}
        </button>
      </div>

      {list.isError && (
        <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          Failed to load: {(list.error as Error).message}
        </div>
      )}

      {/* Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] max-w-sm flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <Icon name="search" size={14} />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search REQ #, requester…"
              className="w-full border border-gray-300 py-2 pl-9 pr-3 text-xs focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>
          <div className="flex border border-gray-300">
            <button
              onClick={() => setTrashed(false)}
              className={'px-3 py-2 text-xs font-medium uppercase tracking-wide transition-colors ' + (!trashed ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100')}
            >
              Active
            </button>
            <button
              onClick={() => setTrashed(true)}
              className={'px-3 py-2 text-xs font-medium uppercase tracking-wide transition-colors ' + (trashed ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100')}
            >
              Trash
            </button>
          </div>
          <span className="ml-auto text-xs text-gray-500">
            {rows.length} request{rows.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Table */}
        <div className="border border-gray-200 bg-white">
          <div className="overflow-x-auto">
            {list.isLoading ? (
              <div className="py-12 text-center text-xs text-gray-500">Loading…</div>
            ) : rows.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-500">
                {trashed ? 'Trash is empty.' : search ? 'No requests match your search.' : 'No requests yet. Create the first one with “New request”.'}
              </div>
            ) : (
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="w-12 px-2 py-2"></th>
                    <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Request</th>
                    <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Requested by</th>
                    <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Created</th>
                    <th className="px-3 py-2 text-right text-[10px] font-medium uppercase tracking-wider text-gray-500">Products</th>
                    <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Status</th>
                    <th className="w-24 px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      className="cursor-pointer transition-colors hover:bg-gray-50"
                      onClick={() => !trashed && navigate(`/requests/${row.id}`)}
                    >
                      <td className="px-2 py-1.5">
                        <div className="flex h-10 w-10 items-center justify-center border border-gray-200 bg-gray-100 text-gray-400">
                          <Icon name="box" size={16} />
                        </div>
                      </td>
                      <td className="px-3 py-1.5">
                        <p className="font-mono text-xs font-medium text-gray-900">{reqLabel(row.req_no)}</p>
                      </td>
                      <td className="px-3 py-1.5 text-xs text-gray-500">
                        {row.requester?.full_name || row.requester?.email || '—'}
                      </td>
                      <td className="px-3 py-1.5 text-xs text-gray-500">{formatDate(row.created_at)}</td>
                      <td className="px-3 py-1.5 text-right text-xs tabular-nums text-gray-600">{requestItemCount(row)}</td>
                      <td className="px-3 py-1.5">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-3 py-1.5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          {trashed ? (
                            <>
                              <IconButton
                                icon="restore"
                                title="Restore"
                                onClick={async () => {
                                  await restore.mutateAsync(row.id);
                                  toast.success('Request restored');
                                }}
                              />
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
                              <IconButton
                                icon="trash"
                                title="Move to trash"
                                danger
                                onClick={async () => {
                                  await softDelete.mutateAsync(row.id);
                                  toast.info('Moved to trash');
                                }}
                              />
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
      </div>
    </div>
  );
}
