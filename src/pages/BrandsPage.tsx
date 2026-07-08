import { useState } from 'react';
import { useBrands, useCreateBrand, useToggleBrand } from '../lib/brandsApi';

export function BrandsPage() {
  const list = useBrands(true);
  const create = useCreateBrand();
  const toggle = useToggleBrand();
  const [name, setName] = useState('');

  const brands = list.data ?? [];

  async function handleCreate() {
    const trimmed = name.trim();
    if (!trimmed) return;
    await create.mutateAsync(trimmed);
    setName('');
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Brands</h1>
        <p className="text-xs text-neutral-500">Catalog used by the Brand dropdown in the product builder.</p>
      </div>

      <div className="rounded-2xl border border-[var(--color-line)] bg-white p-5">
        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Add brand</label>
        <div className="flex items-center gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            placeholder="e.g. Delta Light"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none hover:border-neutral-400 focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
          />
          <button
            onClick={handleCreate}
            disabled={create.isPending || !name.trim()}
            className="shrink-0 rounded-lg bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
          >
            Add
          </button>
        </div>
        {create.isError && (
          <p className="mt-2 text-xs text-red-600">Could not add: {(create.error as Error).message}</p>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--color-line)] bg-white">
        {list.isLoading ? (
          <div className="p-10 text-center text-sm text-neutral-500">Loading…</div>
        ) : brands.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">No brands yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--color-line)] bg-neutral-50 text-left text-[11px] uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Brand</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {brands.map((b) => (
                <tr key={b.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                  <td className="px-4 py-3 font-medium text-neutral-900">{b.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        'rounded-full px-2.5 py-1 text-[11px] font-semibold ' +
                        (b.active ? 'bg-green-100 text-green-700' : 'bg-neutral-200 text-neutral-500')
                      }
                    >
                      {b.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <button
                        onClick={() => toggle.mutate({ id: b.id, active: !b.active })}
                        className="rounded-md border border-neutral-300 px-2.5 py-1 text-[11px] font-medium text-neutral-600 hover:border-neutral-400 hover:text-neutral-900"
                      >
                        {b.active ? 'Deactivate' : 'Activate'}
                      </button>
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
