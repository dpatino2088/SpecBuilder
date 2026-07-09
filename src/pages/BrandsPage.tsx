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
        <h1 className="mb-2 text-3xl font-light uppercase tracking-widest text-gray-900">Brands</h1>
        <p className="text-gray-600">Catalog used by the Brand dropdown in the product builder.</p>
      </div>

      <div className="border border-gray-200 bg-white p-5">
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500">Add brand</label>
        <div className="flex items-center gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            placeholder="e.g. Delta Light"
            className="w-full border border-gray-300 bg-white px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
          <button
            onClick={handleCreate}
            disabled={create.isPending || !name.trim()}
            className="shrink-0 bg-gray-900 px-4 py-2 text-xs font-medium uppercase tracking-wide text-white hover:bg-gray-800 disabled:opacity-50"
          >
            Add
          </button>
        </div>
        {create.isError && (
          <p className="mt-2 text-xs text-red-600">Could not add: {(create.error as Error).message}</p>
        )}
      </div>

      <div className="border border-gray-200 bg-white">
        {list.isLoading ? (
          <div className="p-10 text-center text-sm text-gray-500">Loading…</div>
        ) : brands.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">No brands yet.</div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="px-4 py-2.5 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Brand</th>
                <th className="px-4 py-2.5 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Status</th>
                <th className="px-4 py-2.5 text-right text-[10px] font-medium uppercase tracking-wider text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {brands.map((b) => (
                <tr key={b.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{b.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        'inline-flex px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide leading-tight ' +
                        (b.active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500')
                      }
                    >
                      {b.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <button
                        onClick={() => toggle.mutate({ id: b.id, active: !b.active })}
                        className="border border-gray-300 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-gray-600 hover:border-gray-400 hover:text-gray-900"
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
