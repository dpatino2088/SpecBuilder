import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  useBrands,
  useCreateBrand,
  useSetBrandCategories,
  useToggleBrand,
  useUpdateBrand,
} from '../lib/brandsApi';
import { useCategories } from '../lib/formTemplatesApi';
import { toast } from '../components/feedback';

export function BrandsPage() {
  const list = useBrands(true);
  const categoriesQuery = useCategories();
  const create = useCreateBrand();
  const toggle = useToggleBrand();
  const setCats = useSetBrandCategories();
  const updateBrand = useUpdateBrand();

  const [name, setName] = useState('');
  const [vendor, setVendor] = useState('');
  const [newCatIds, setNewCatIds] = useState<string[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftVendor, setDraftVendor] = useState('');
  const [draftCatIds, setDraftCatIds] = useState<string[]>([]);

  const brands = list.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const catName = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.id, c.name));
    return m;
  }, [categories]);

  const toggleIn = (arr: string[], id: string) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  async function handleCreate() {
    const trimmed = name.trim();
    if (!trimmed) return;
    await create.mutateAsync({ name: trimmed, vendor: vendor.trim(), categoryIds: newCatIds });
    setName('');
    setVendor('');
    setNewCatIds([]);
    toast.success(`Brand "${trimmed}" added`);
  }

  function startEdit(brandId: string, currentVendor: string, currentCats: string[]) {
    setEditingId(brandId);
    setDraftVendor(currentVendor);
    setDraftCatIds(currentCats);
  }

  async function saveEdit(brandId: string) {
    await updateBrand.mutateAsync({ id: brandId, patch: { vendor: draftVendor } });
    await setCats.mutateAsync({ brandId, categoryIds: draftCatIds });
    setEditingId(null);
    toast.success('Brand updated');
  }

  const chipBtn = (on: boolean) =>
    'inline-flex items-center gap-1 border px-2.5 py-1 text-xs transition-colors ' +
    (on ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-100');

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <div>
        <h1 className="mb-2 text-3xl font-light uppercase tracking-widest text-gray-900">Brands</h1>
        <p className="text-gray-600">
          Catalog used by the Brand dropdown in the product builder. Each brand can have a vendor (who we buy it from)
          and the categories it sells in — a brand with no categories is available everywhere.
        </p>
      </div>

      {/* Add brand */}
      <div className="border border-gray-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500">Brand</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="e.g. Flos Decorative"
              className="w-full border border-gray-300 bg-white px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500">
              Vendor <span className="normal-case text-gray-400">(who sells it — optional)</span>
            </label>
            <input
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="e.g. Flos Spa"
              className="w-full border border-gray-300 bg-white px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>
        </div>

        {categories.length > 0 && (
          <div className="mt-3">
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-gray-400">
              Categories (optional)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => {
                const on = newCatIds.includes(c.id);
                return (
                  <button key={c.id} type="button" onClick={() => setNewCatIds((arr) => toggleIn(arr, c.id))} className={chipBtn(on)}>
                    {on && <Check className="h-3 w-3" />}
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={handleCreate}
            disabled={create.isPending || !name.trim()}
            className="bg-gray-900 px-4 py-2 text-xs font-medium uppercase tracking-wide text-white hover:bg-gray-800 disabled:opacity-50"
          >
            Add brand
          </button>
          {create.isError && <p className="text-xs text-red-600">Could not add: {(create.error as Error).message}</p>}
        </div>
      </div>

      {/* List */}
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
                <th className="px-4 py-2.5 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Vendor</th>
                <th className="px-4 py-2.5 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Categories</th>
                <th className="px-4 py-2.5 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Status</th>
                <th className="px-4 py-2.5 text-right text-[10px] font-medium uppercase tracking-wider text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {brands.map((b) => {
                const isEditing = editingId === b.id;
                return (
                  <tr key={b.id} className="align-top hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{b.name}</td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          value={draftVendor}
                          onChange={(e) => setDraftVendor(e.target.value)}
                          placeholder="Vendor"
                          className="w-40 border border-gray-300 bg-white px-2 py-1 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
                        />
                      ) : b.vendor ? (
                        <span className="text-sm text-gray-700">{b.vendor}</span>
                      ) : (
                        <span className="text-xs italic text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <div className="flex flex-wrap gap-1.5">
                          {categories.length === 0 && (
                            <span className="text-xs text-gray-400">No categories defined yet.</span>
                          )}
                          {categories.map((c) => {
                            const on = draftCatIds.includes(c.id);
                            return (
                              <button key={c.id} type="button" onClick={() => setDraftCatIds((arr) => toggleIn(arr, c.id))} className={chipBtn(on)}>
                                {on && <Check className="h-3 w-3" />}
                                {c.name}
                              </button>
                            );
                          })}
                        </div>
                      ) : b.categoryIds.length === 0 ? (
                        <span className="text-xs italic text-gray-400">All categories</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {b.categoryIds.map((id) => (
                            <span key={id} className="inline-flex bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                              {catName.get(id) ?? '—'}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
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
                      <div className="flex justify-end gap-2">
                        {isEditing ? (
                          <>
                            <button
                              onClick={() => setEditingId(null)}
                              className="border border-gray-300 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-gray-600 hover:border-gray-400 hover:text-gray-900"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => saveEdit(b.id)}
                              disabled={setCats.isPending || updateBrand.isPending}
                              className="bg-gray-900 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-white hover:bg-gray-800 disabled:opacity-50"
                            >
                              Save
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => startEdit(b.id, b.vendor, b.categoryIds)}
                              className="border border-gray-300 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-gray-600 hover:border-gray-400 hover:text-gray-900"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => toggle.mutate({ id: b.id, active: !b.active })}
                              className="border border-gray-300 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-gray-600 hover:border-gray-400 hover:text-gray-900"
                            >
                              {b.active ? 'Deactivate' : 'Activate'}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
