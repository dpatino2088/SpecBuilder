import { useMemo, useRef, useState } from 'react';
import { toast, useConfirm } from '../components/feedback';
import { Field, Select } from '../components/ui';
import { SectionCard } from '../components/formControls';
import { Icon, IconButton } from '../components/icons';
import { useCategories, useSubcategories } from '../lib/formTemplatesApi';
import { useBrands } from '../lib/brandsApi';
import {
  getAttachmentUrl,
  useAttachments,
  useDeleteAttachment,
  useUploadAttachment,
  type Attachment,
} from '../lib/attachmentsApi';

const btnPrimary =
  'inline-flex items-center justify-center gap-2 bg-gray-900 px-4 py-2 text-xs font-medium uppercase tracking-wide text-white transition-colors hover:bg-gray-800 disabled:opacity-50';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en', { dateStyle: 'medium' });
  } catch {
    return iso;
  }
}

function formatBytes(n: number | null): string {
  if (!n && n !== 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentsPage() {
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);

  const categoriesQuery = useCategories();
  const brandsQuery = useBrands();

  // ── Upload form state ──
  const [title, setTitle] = useState('');
  const [catId, setCatId] = useState('');
  const [subId, setSubId] = useState('');
  const [vendor, setVendor] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const uploadSubs = useSubcategories(catId || null);
  const upload = useUploadAttachment();
  const del = useDeleteAttachment();

  // ── Filters state ──
  const [fCatId, setFCatId] = useState('');
  const [fSubId, setFSubId] = useState('');
  const [fVendor, setFVendor] = useState('');
  const [search, setSearch] = useState('');
  const filterSubs = useSubcategories(fCatId || null);

  const list = useAttachments({
    categoryId: fCatId || null,
    subcategoryId: fSubId || null,
    vendor: fVendor || null,
    search,
  });

  const categoryOptions = useMemo(
    () => (categoriesQuery.data ?? []).map((c) => ({ value: c.id, label: c.name })),
    [categoriesQuery.data],
  );
  const vendorOptions = useMemo(() => {
    const set = new Set<string>();
    for (const b of brandsQuery.data ?? []) if (b.vendor) set.add(b.vendor);
    return Array.from(set)
      .sort((a, b) => a.localeCompare(b))
      .map((v) => ({ value: v, label: v }));
  }, [brandsQuery.data]);

  const canUpload = Boolean(title.trim() && file);

  function resetForm() {
    setTitle('');
    setCatId('');
    setSubId('');
    setVendor('');
    setFile(null);
    if (fileRef.current) fileRef.current.value = '';
  }

  async function handleUpload() {
    if (!file || !title.trim()) return;
    try {
      await upload.mutateAsync({
        title,
        categoryId: catId || null,
        subcategoryId: subId || null,
        vendor: vendor || null,
        file,
      });
      resetForm();
      toast.success('File uploaded');
    } catch (e) {
      toast.error(`Upload failed: ${(e as Error).message}`);
    }
  }

  async function handleOpen(att: Attachment, download: boolean) {
    try {
      const url = await getAttachmentUrl(att.storage_path, download);
      window.open(url, '_blank', 'noopener');
    } catch (e) {
      toast.error(`Could not open file: ${(e as Error).message}`);
    }
  }

  async function handleDelete(att: Attachment) {
    const ok = await confirm({
      title: 'Delete file',
      message: `Delete "${att.title}"? This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await del.mutateAsync(att);
      toast.success('File deleted');
    } catch (e) {
      toast.error(`Could not delete: ${(e as Error).message}`);
    }
  }

  const rows = list.data ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="mb-2 text-3xl font-light uppercase tracking-widest text-gray-900">Attachments</h1>
        <p className="text-gray-600">Technical-sheet library — upload and find reference files (PDF, Excel…).</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        {/* ── Upload ── */}
        <SectionCard title="Upload file">
          <Field label="Title">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Ypsilon 4 — base spec"
              className="w-full border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </Field>
          <Field label="Category">
            <Select
              value={catId}
              onChange={(v) => {
                setCatId(v);
                setSubId('');
              }}
              options={categoryOptions}
              placeholder="— none —"
            />
          </Field>
          <Field label="Subcategory">
            <Select
              value={subId}
              onChange={setSubId}
              options={(uploadSubs.data ?? []).map((s) => ({ value: s.id, label: s.name }))}
              placeholder={catId ? '— none —' : 'Choose a category first'}
            />
          </Field>
          <Field label="Vendor">
            <Select
              value={vendor}
              onChange={setVendor}
              options={vendorOptions}
              placeholder="— none —"
              allowCustom
            />
          </Field>
          <Field label="File">
            <input
              ref={fileRef}
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-gray-600 file:mr-3 file:border-0 file:bg-gray-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:uppercase file:tracking-wide file:text-white hover:file:bg-gray-800"
            />
            {file && <span className="mt-1 block text-[11px] text-gray-500">{file.name} · {formatBytes(file.size)}</span>}
          </Field>
          <button onClick={handleUpload} disabled={!canUpload || upload.isPending} className={btnPrimary}>
            <Icon name="download" size={14} />
            {upload.isPending ? 'Uploading…' : 'Upload'}
          </button>
        </SectionCard>

        {/* ── Library ── */}
        <div className="flex flex-col gap-3">
          {/* Filters */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <Icon name="search" size={14} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="w-full border border-gray-300 py-2 pl-9 pr-3 text-xs focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
            <Select
              value={fCatId}
              onChange={(v) => {
                setFCatId(v);
                setFSubId('');
              }}
              options={categoryOptions}
              placeholder="All categories"
            />
            <Select
              value={fSubId}
              onChange={setFSubId}
              options={(filterSubs.data ?? []).map((s) => ({ value: s.id, label: s.name }))}
              placeholder={fCatId ? 'All subcategories' : 'All subcategories'}
            />
            <Select value={fVendor} onChange={setFVendor} options={vendorOptions} placeholder="All vendors" allowCustom />
          </div>

          {(fCatId || fSubId || fVendor || search) && (
            <button
              onClick={() => {
                setFCatId('');
                setFSubId('');
                setFVendor('');
                setSearch('');
              }}
              className="self-start text-xs text-gray-500 underline hover:text-gray-800"
            >
              Clear filters
            </button>
          )}

          {/* Table */}
          <div className="border border-gray-200 bg-white">
            <div className="overflow-x-auto">
              {list.isLoading ? (
                <div className="py-12 text-center text-xs text-gray-500">Loading…</div>
              ) : rows.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-500">
                  {search || fCatId || fSubId || fVendor ? 'No files match your filters.' : 'No files yet. Upload the first one.'}
                </div>
              ) : (
                <table className="w-full">
                  <thead className="border-b border-gray-200 bg-gray-50">
                    <tr>
                      <th className="w-12 px-2 py-2"></th>
                      <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">File</th>
                      <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Category</th>
                      <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Vendor</th>
                      <th className="px-3 py-2 text-right text-[10px] font-medium uppercase tracking-wider text-gray-500">Size</th>
                      <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wider text-gray-500">Added</th>
                      <th className="w-20 px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {rows.map((att) => (
                      <tr
                        key={att.id}
                        className="cursor-pointer transition-colors hover:bg-gray-50"
                        onClick={() => handleOpen(att, false)}
                      >
                        <td className="px-2 py-1.5">
                          <div className="flex h-10 w-10 items-center justify-center border border-gray-200 bg-gray-100 text-gray-400">
                            <Icon name="file" size={16} />
                          </div>
                        </td>
                        <td className="px-3 py-1.5">
                          <p className="text-xs font-medium text-gray-900">{att.title}</p>
                          <p className="truncate text-[11px] text-gray-400">{att.file_name}</p>
                        </td>
                        <td className="px-3 py-1.5 text-xs text-gray-500">
                          {att.category?.name || '—'}
                          {att.subcategory?.name ? <span className="text-gray-400"> · {att.subcategory.name}</span> : null}
                        </td>
                        <td className="px-3 py-1.5 text-xs text-gray-500">{att.vendor || '—'}</td>
                        <td className="px-3 py-1.5 text-right text-xs tabular-nums text-gray-600">{formatBytes(att.size_bytes)}</td>
                        <td className="px-3 py-1.5 text-xs text-gray-500">{formatDate(att.created_at)}</td>
                        <td className="px-3 py-1.5" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <IconButton icon="download" title="Download" onClick={() => handleOpen(att, true)} />
                            <IconButton icon="trash" title="Delete" danger onClick={() => handleDelete(att)} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          <span className="text-xs text-gray-500">
            {rows.length} file{rows.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>
    </div>
  );
}
