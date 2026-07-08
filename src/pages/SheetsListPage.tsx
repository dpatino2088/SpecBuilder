import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useDuplicateSpecSheet,
  useHardDeleteSpecSheet,
  useRestoreSpecSheet,
  useSoftDeleteSpecSheet,
  useSpecSheetsList,
  type SpecSheetListItem,
} from '../lib/specSheetsApi';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

export function SheetsListPage() {
  const navigate = useNavigate();
  const [trashed, setTrashed] = useState(false);
  const list = useSpecSheetsList(trashed);

  const duplicate = useDuplicateSpecSheet();
  const softDelete = useSoftDeleteSpecSheet();
  const restore = useRestoreSpecSheet();
  const hardDelete = useHardDeleteSpecSheet();

  const rows = list.data ?? [];

  async function handleDuplicate(id: string) {
    const row = await duplicate.mutateAsync(id);
    navigate(`/specs/${row.id}`);
  }

  async function handleHardDelete(id: string) {
    if (!window.confirm('Permanently delete this sheet? This cannot be undone.')) return;
    await hardDelete.mutateAsync(id);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Spec sheets</h1>
          <p className="text-xs text-neutral-500">
            {trashed ? 'Trash — deleted sheets' : 'Saved sheets'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-neutral-300 p-0.5">
            <button
              onClick={() => setTrashed(false)}
              className={
                'rounded-md px-3 py-1 text-xs font-medium transition ' +
                (!trashed ? 'bg-neutral-900 text-white' : 'text-neutral-600')
              }
            >
              Active
            </button>
            <button
              onClick={() => setTrashed(true)}
              className={
                'rounded-md px-3 py-1 text-xs font-medium transition ' +
                (trashed ? 'bg-neutral-900 text-white' : 'text-neutral-600')
              }
            >
              Trash
            </button>
          </div>
          {!trashed && (
            <button
              onClick={() => navigate('/specs/new')}
              className="rounded-lg bg-neutral-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-neutral-700"
            >
              + New sheet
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
            {trashed ? 'Trash is empty.' : 'No sheets yet. Create the first one with “+ New sheet”.'}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--color-line)] bg-neutral-50 text-left text-[11px] uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Product</th>
                <th className="px-4 py-2.5 font-semibold">SKU / Code</th>
                <th className="px-4 py-2.5 font-semibold">Updated</th>
                <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row: SpecSheetListItem) => (
                <tr key={row.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                  <td className="px-4 py-3 font-medium text-neutral-900">
                    {row.product_name || <span className="text-neutral-400">(no name)</span>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-neutral-600">{row.code || '—'}</td>
                  <td className="px-4 py-3 text-xs text-neutral-500">{formatDate(row.updated_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      {trashed ? (
                        <>
                          <ActionBtn onClick={() => restore.mutateAsync(row.id)}>Restore</ActionBtn>
                          <ActionBtn danger onClick={() => handleHardDelete(row.id)}>
                            Delete
                          </ActionBtn>
                        </>
                      ) : (
                        <>
                          <ActionBtn onClick={() => navigate(`/specs/${row.id}`)}>Open</ActionBtn>
                          <ActionBtn onClick={() => handleDuplicate(row.id)}>Duplicate</ActionBtn>
                          <ActionBtn danger onClick={() => softDelete.mutateAsync(row.id)}>
                            Delete
                          </ActionBtn>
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

function ActionBtn({
  children,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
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
