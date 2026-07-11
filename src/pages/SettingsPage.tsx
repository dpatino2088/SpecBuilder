import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, GripVertical, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast, useConfirm } from '../components/feedback';
import { roleAtLeast, useProfile } from '../lib/profileApi';
import {
  useAdminSections,
  useAdminTechPresets,
  useCategories,
  useCreateCategory,
  useCreateField,
  useCreateOption,
  useCreateSection,
  useCreateSubcategory,
  useCreateTechPreset,
  useDeleteCategory,
  useDeleteField,
  useDeleteOption,
  useDeleteSection,
  useDeleteSubcategory,
  useDeleteTechPreset,
  useDuplicateCategory,
  useSubcategories,
  useUpdateCategory,
  useUpdateField,
  useUpdateOption,
  useUpdateSubcategory,
  useUpdateTechPreset,
  type FieldType,
  type FormField,
  type FormSection,
  type Subcategory,
  type TechPreset,
} from '../lib/formTemplatesApi';

const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: 'select', label: 'Single choice' },
  { value: 'boolean', label: 'Yes / No' },
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'textarea', label: 'Long text' },
];
const typeLabel = (t: string) => FIELD_TYPES.find((x) => x.value === t)?.label ?? t;

const input =
  'w-full border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900';
const labelCls = 'mb-1 block text-[11px] font-medium uppercase tracking-wide text-gray-500';
const btnDark =
  'inline-flex items-center justify-center gap-1.5 bg-gray-900 px-4 py-2 text-xs font-medium uppercase tracking-wide text-white transition-colors hover:bg-gray-800 disabled:opacity-50';
const btnGhost =
  'inline-flex items-center justify-center gap-1.5 border border-gray-300 px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-600 transition-colors hover:border-gray-400';

export function SettingsPage() {
  const profileQuery = useProfile();
  const isAdmin = roleAtLeast(profileQuery.data?.role, 'admin');

  const confirm = useConfirm();
  const catsQuery = useCategories(true);
  const cats = catsQuery.data ?? [];
  const [selected, setSelected] = useState<string | null>(null);
  const activeCat = selected ?? cats[0]?.id ?? null;

  const [newCat, setNewCat] = useState('');
  const createCat = useCreateCategory();
  const updateCat = useUpdateCategory();
  const deleteCat = useDeleteCategory();
  const duplicateCat = useDuplicateCategory();

  if (profileQuery.isLoading) {
    return <div className="py-20 text-center text-sm text-gray-500">Loading…</div>;
  }
  if (!isAdmin) {
    return (
      <div className="border border-amber-200 bg-amber-50 p-8 text-center">
        <h1 className="text-base font-semibold text-amber-900">Access restricted</h1>
        <p className="mt-1 text-sm text-amber-700">Only administrators can manage form templates.</p>
      </div>
    );
  }

  async function addCategory() {
    const name = newCat.trim();
    if (!name) return;
    const row = await createCat.mutateAsync({ name, sort_order: cats.length });
    setNewCat('');
    setSelected((row as { id: string }).id);
  }

  const current = cats.find((c) => c.id === activeCat);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="mb-2 text-3xl font-light uppercase tracking-widest text-gray-900">Categories &amp; forms</h1>
        <p className="text-gray-600">
          Each category asks its own set of questions. Choose a category on the left, then add sections and questions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
        {/* Category list */}
        <div className="space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Categories</div>
          <div className="space-y-1">
            {cats.length === 0 && <div className="py-4 text-center text-xs text-gray-400">No categories yet.</div>}
            {cats.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelected(c.id)}
                className={
                  'flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition-colors ' +
                  (activeCat === c.id ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100')
                }
              >
                <span className={'flex-1 truncate ' + (c.active ? '' : 'line-through opacity-60')}>{c.name}</span>
                {!c.active && <span className="text-[10px] uppercase opacity-60">off</span>}
              </button>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <input
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCategory()}
              placeholder="New category"
              className={input}
            />
            <button onClick={addCategory} disabled={createCat.isPending || !newCat.trim()} className={btnDark} title="Add category">
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Selected category detail */}
        <div>
          {activeCat && current ? (
            <CategoryDetail
              key={activeCat}
              categoryId={activeCat}
              categoryName={current.name}
              categoryActive={current.active}
              duplicating={duplicateCat.isPending}
              onRename={async (name) => {
                try {
                  await updateCat.mutateAsync({ id: activeCat, patch: { name } });
                  toast.success('Category renamed');
                } catch (e) {
                  toast.error(`Could not rename: ${(e as Error).message}`);
                }
              }}
              onToggle={(active) => updateCat.mutate({ id: activeCat, patch: { active } })}
              onDuplicate={async () => {
                const row = await duplicateCat.mutateAsync({ sourceId: activeCat, name: `Copy of ${current.name}` });
                setSelected((row as { id: string }).id);
                toast.success('Template duplicated');
              }}
              onDelete={async () => {
                const ok = await confirm({
                  title: 'Delete category',
                  message: `Delete "${current.name}" and all its subcategories, sections and questions? This cannot be undone.`,
                  confirmLabel: 'Delete',
                  danger: true,
                });
                if (!ok) return;
                await deleteCat.mutateAsync(activeCat);
                setSelected(null);
                toast.success('Category deleted');
              }}
            />
          ) : (
            <div className="border border-dashed border-gray-300 bg-gray-50 px-4 py-16 text-center text-sm text-gray-500">
              Create or select a category to configure its form.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CategoryDetail({
  categoryId,
  categoryName,
  categoryActive,
  duplicating,
  onRename,
  onToggle,
  onDuplicate,
  onDelete,
}: {
  categoryId: string;
  categoryName: string;
  categoryActive: boolean;
  duplicating: boolean;
  onRename: (name: string) => void;
  onToggle: (active: boolean) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const subsQuery = useSubcategories(categoryId, true);
  const subs = subsQuery.data ?? [];
  const sectionsQuery = useAdminSections(categoryId);
  const sections = sectionsQuery.data ?? [];

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(categoryName);

  const startRename = () => {
    setDraftName(categoryName);
    setEditingName(true);
  };
  const commitRename = () => {
    const next = draftName.trim();
    if (next && next !== categoryName) onRename(next);
    setEditingName(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
        {editingName ? (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <input
              autoFocus
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') setEditingName(false);
              }}
              className="min-w-0 flex-1 border border-gray-300 bg-white px-3 py-1.5 text-2xl font-light uppercase tracking-widest text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
            <button onClick={commitRename} className={btnDark} title="Save name">
              <Check className="h-4 w-4" />
            </button>
            <button onClick={() => setEditingName(false)} className={btnGhost} title="Cancel">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={startRename}
            title="Rename category"
            className="group flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <span className="truncate text-2xl font-light uppercase tracking-widest text-gray-900">{categoryName}</span>
            <Pencil className="h-4 w-4 shrink-0 text-gray-300 transition-colors group-hover:text-gray-600" />
          </button>
        )}
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-gray-600">
            <input type="checkbox" checked={categoryActive} onChange={(e) => onToggle(e.target.checked)} />
            Active
          </label>
          <button onClick={onDuplicate} disabled={duplicating} className={btnGhost}>
            <Copy className="h-3.5 w-3.5" /> {duplicating ? 'Duplicating…' : 'Duplicate'}
          </button>
          <button onClick={onDelete} className={btnGhost + ' text-red-600 hover:border-red-300'}>
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </div>

      <SubcategoryManager categoryId={categoryId} subs={subs} />
      <SectionsPanel categoryId={categoryId} subs={subs} sections={sections} />
      <TechPresetsPanel categoryId={categoryId} subs={subs} />
    </div>
  );
}

function TechPresetsPanel({ categoryId, subs }: { categoryId: string; subs: Subcategory[] }) {
  const confirm = useConfirm();
  const presetsQuery = useAdminTechPresets(categoryId);
  const presets = presetsQuery.data ?? [];
  const create = useCreateTechPreset();
  const update = useUpdateTechPreset();
  const remove = useDeleteTechPreset();

  const [field, setField] = useState('');
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState('');
  const [scope, setScope] = useState('');

  const subName = (id: string | null) => (id ? subs.find((s) => s.id === id)?.name ?? '—' : 'Shared');

  async function add() {
    const f = field.trim();
    if (!f) return;
    await create.mutateAsync({
      category_id: categoryId,
      subcategory_id: scope || null,
      field: f,
      default_value: value.trim(),
      unit: unit.trim(),
      sort_order: presets.length,
    });
    setField('');
    setValue('');
    setUnit('');
  }

  async function del(p: TechPreset) {
    const ok = await confirm({ title: 'Delete row', message: `Delete technical field "${p.field}"?`, confirmLabel: 'Delete', danger: true });
    if (ok) remove.mutate(p.id);
  }

  const cols = 'grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,90px)_minmax(0,150px)_40px] items-center gap-2';

  return (
    <section className="space-y-3">
      <div>
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-gray-900">Technical data presets</h2>
        <p className="text-xs text-gray-500">
          Rows that pre-fill the product&apos;s Technical data tab when this category is chosen. Leave empty for none.
        </p>
      </div>

      <div className="border border-gray-200 bg-white">
        <div className={cols + ' border-b border-gray-100 bg-gray-50 px-3 py-2 text-[10px] font-medium uppercase tracking-wider text-gray-500'}>
          <span>Field</span>
          <span>Default value</span>
          <span>Unit</span>
          <span>Applies to</span>
          <span />
        </div>

        <div className="divide-y divide-gray-100">
          {presets.length === 0 && <div className="px-3 py-4 text-center text-xs text-gray-400">No presets yet.</div>}
          {presets.map((p) => (
            <div key={p.id} className={cols + ' px-3 py-2'}>
              <input
                defaultValue={p.field}
                onBlur={(e) => e.target.value.trim() && e.target.value !== p.field && update.mutate({ id: p.id, patch: { field: e.target.value.trim() } })}
                className={input}
              />
              <input
                defaultValue={p.default_value}
                onBlur={(e) => e.target.value !== p.default_value && update.mutate({ id: p.id, patch: { default_value: e.target.value } })}
                className={input}
              />
              <input
                defaultValue={p.unit}
                onBlur={(e) => e.target.value !== p.unit && update.mutate({ id: p.id, patch: { unit: e.target.value } })}
                className={input}
              />
              {subs.length > 0 ? (
                <select
                  value={p.subcategory_id ?? ''}
                  onChange={(e) => update.mutate({ id: p.id, patch: { subcategory_id: e.target.value || null } })}
                  className={input}
                >
                  <option value="">Shared</option>
                  {subs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs text-gray-500">{subName(p.subcategory_id)}</span>
              )}
              <button onClick={() => del(p)} className="flex items-center justify-center text-gray-400 hover:text-red-600" title="Delete row">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Add row */}
        <div className={cols + ' border-t border-gray-200 bg-gray-50 px-3 py-2.5'}>
          <input value={field} onChange={(e) => setField(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="e.g. System lumens" className={input} />
          <input value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="default" className={input} />
          <input value={unit} onChange={(e) => setUnit(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="lm" className={input} />
          {subs.length > 0 ? (
            <select value={scope} onChange={(e) => setScope(e.target.value)} className={input}>
              <option value="">Shared</option>
              {subs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs text-gray-400">Shared</span>
          )}
          <button onClick={add} disabled={create.isPending || !field.trim()} className={btnDark + ' !px-0'} title="Add row">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

function SubcategoryManager({ categoryId, subs }: { categoryId: string; subs: Subcategory[] }) {
  const confirm = useConfirm();
  const [name, setName] = useState('');
  const create = useCreateSubcategory();
  const update = useUpdateSubcategory();
  const remove = useDeleteSubcategory();

  async function add() {
    const n = name.trim();
    if (!n) return;
    await create.mutateAsync({ category_id: categoryId, name: n, sort_order: subs.length });
    setName('');
  }

  async function del(s: Subcategory) {
    const ok = await confirm({ title: 'Delete subcategory', message: `Delete subcategory "${s.name}"?`, confirmLabel: 'Delete', danger: true });
    if (ok) remove.mutate(s.id);
  }

  return (
    <section>
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-gray-900">Subcategories</h2>
      <p className="mb-3 text-xs text-gray-500">
        Optional. A section can be shared by all subcategories or shown only for one (e.g. Chair vs Desk).
      </p>
      {subs.length === 0 ? (
        <p className="mb-3 text-xs text-gray-400">None yet.</p>
      ) : (
        <div className="mb-3 grid grid-cols-1 gap-x-8 border-t border-gray-100 sm:grid-cols-2 lg:grid-cols-3">
          {subs.map((s) => (
            <div
              key={s.id}
              className="group flex items-center justify-between gap-2 border-b border-gray-100 py-1.5"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gray-300" aria-hidden />
                <span className={'truncate text-sm ' + (s.active ? 'text-gray-700' : 'text-gray-400 line-through')}>
                  {s.name}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <button
                  onClick={() => update.mutate({ id: s.id, patch: { active: !s.active } })}
                  title={s.active ? 'Deactivate' : 'Activate'}
                  className={
                    'text-[10px] uppercase tracking-wide ' +
                    (s.active ? 'text-gray-300 hover:text-gray-600' : 'text-amber-500 hover:text-amber-700')
                  }
                >
                  {s.active ? 'on' : 'off'}
                </button>
                <button
                  onClick={() => del(s)}
                  title="Delete"
                  className="text-gray-300 opacity-0 transition-opacity hover:text-red-600 group-hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="New subcategory (e.g. Chair)"
          className={input + ' max-w-xs'}
        />
        <button onClick={add} disabled={create.isPending || !name.trim()} className={btnGhost}>
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>
    </section>
  );
}

function SectionsPanel({
  categoryId,
  subs,
  sections,
}: {
  categoryId: string;
  subs: Subcategory[];
  sections: FormSection[];
}) {
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState('');
  const create = useCreateSection();

  async function addSection() {
    const t = title.trim();
    if (!t) return;
    await create.mutateAsync({ category_id: categoryId, subcategory_id: scope || null, title: t, sort_order: sections.length });
    setTitle('');
  }

  const groups: { key: string; label: string; items: FormSection[] }[] = [
    { key: 'shared', label: 'Shared — all subcategories', items: sections.filter((s) => !s.subcategory_id) },
    ...subs.map((sub) => ({
      key: sub.id,
      label: `${sub.name} only`,
      items: sections.filter((s) => s.subcategory_id === sub.id),
    })),
  ];

  return (
    <section className="space-y-5">
      <div>
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-gray-900">Sections &amp; questions</h2>
        <p className="text-xs text-gray-500">Group questions into sections. Each question feeds the product form for this category.</p>
      </div>

      {/* Add section */}
      <div className="flex flex-wrap items-end gap-3 border border-gray-200 bg-gray-50 p-4">
        <div className="min-w-[200px] flex-1">
          <label className={labelCls}>New section title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Identity, Comfort…" className={input} />
        </div>
        <div>
          <label className={labelCls}>Applies to</label>
          <select value={scope} onChange={(e) => setScope(e.target.value)} className={input + ' min-w-[200px]'}>
            <option value="">Shared (all subcategories)</option>
            {subs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} only
              </option>
            ))}
          </select>
        </div>
        <button onClick={addSection} disabled={create.isPending || !title.trim()} className={btnDark}>
          <Plus className="h-4 w-4" /> Add section
        </button>
      </div>

      {sections.length === 0 && (
        <div className="border border-dashed border-gray-300 bg-gray-50 px-4 py-10 text-center text-sm text-gray-500">
          No sections yet. Add the first one above.
        </div>
      )}

      {groups.map((g) =>
        g.items.length === 0 ? null : (
          <div key={g.key} className="space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{g.label}</div>
            {g.items.map((section) => (
              <SectionCard key={section.id} section={section} />
            ))}
          </div>
        ),
      )}
    </section>
  );
}

function SectionCard({ section }: { section: FormSection }) {
  const confirm = useConfirm();
  const remove = useDeleteSection();
  const createField = useCreateField();
  const [openField, setOpenField] = useState<string | null>(null);

  async function del() {
    const ok = await confirm({
      title: 'Delete section',
      message: `Delete section "${section.title}" and its questions?`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (ok) remove.mutate(section.id);
  }

  async function addQuestion() {
    const row = await createField.mutateAsync({
      section_id: section.id,
      field_key: `q_${Math.random().toString(36).slice(2, 8)}`,
      label: 'New question',
      type: 'select',
      sort_order: section.fields.length,
    });
    setOpenField((row as { id: string }).id);
  }

  return (
    <div className="border border-gray-200 bg-white">
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3">
        <span className="text-sm font-semibold uppercase tracking-wide text-gray-900">{section.title}</span>
        <button onClick={del} className="text-gray-400 hover:text-red-600" title="Delete section">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="divide-y divide-gray-100">
        {section.fields.length === 0 && <div className="px-4 py-5 text-center text-xs text-gray-400">No questions yet.</div>}
        {section.fields.map((field) => (
          <FieldRow
            key={field.id}
            field={field}
            open={openField === field.id}
            onToggle={() => setOpenField((cur) => (cur === field.id ? null : field.id))}
          />
        ))}
      </div>

      <div className="border-t border-gray-100 p-3">
        <button onClick={addQuestion} disabled={createField.isPending} className={btnGhost}>
          <Plus className="h-3.5 w-3.5" /> Add question
        </button>
      </div>
    </div>
  );
}

function FieldRow({ field, open, onToggle }: { field: FormField; open: boolean; onToggle: () => void }) {
  const confirm = useConfirm();
  const update = useUpdateField();
  const remove = useDeleteField();

  async function del() {
    const ok = await confirm({ title: 'Delete question', message: `Delete question "${field.label}"?`, confirmLabel: 'Delete', danger: true });
    if (ok) remove.mutate(field.id);
  }

  const meta: string[] = [typeLabel(field.type)];
  if (field.type === 'select') meta.push(`${field.options.length} option${field.options.length === 1 ? '' : 's'}`);
  if (field.required) meta.push('Required');
  if (field.include_in_description) meta.push('In description');

  return (
    <div>
      {/* Collapsed summary row */}
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
        <button onClick={onToggle} className="text-gray-400 hover:text-gray-700">
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        <GripVertical className="h-4 w-4 text-gray-200" />
        <button onClick={onToggle} className="min-w-0 flex-1 text-left">
          <div className="truncate text-sm font-medium text-gray-900">{field.label}</div>
          <div className="truncate text-[11px] text-gray-400">{meta.join(' · ')}</div>
        </button>
        <button onClick={del} className="text-gray-400 hover:text-red-600" title="Delete question">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Expanded editor */}
      {open && (
        <div className="space-y-4 border-t border-gray-100 bg-gray-50 px-4 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Question label</label>
              <input
                defaultValue={field.label}
                onBlur={(e) =>
                  e.target.value.trim() && e.target.value !== field.label && update.mutate({ id: field.id, patch: { label: e.target.value.trim() } })
                }
                className={input}
              />
            </div>
            <div>
              <label className={labelCls}>Answer type</label>
              <select
                value={field.type}
                onChange={(e) => update.mutate({ id: field.id, patch: { type: e.target.value } })}
                className={input}
              >
                {FIELD_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field.type === 'number' && (
              <div>
                <label className={labelCls}>Unit (optional)</label>
                <input
                  defaultValue={field.unit}
                  placeholder="e.g. mm, kg, W"
                  onBlur={(e) => e.target.value !== field.unit && update.mutate({ id: field.id, patch: { unit: e.target.value } })}
                  className={input}
                />
              </div>
            )}
            <div>
              <label className={labelCls}>Help text (optional)</label>
              <input
                defaultValue={field.help}
                placeholder="Shown under the question"
                onBlur={(e) => e.target.value !== field.help && update.mutate({ id: field.id, patch: { help: e.target.value } })}
                className={input}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={field.required}
                onChange={(e) => update.mutate({ id: field.id, patch: { required: e.target.checked } })}
              />
              Required
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={field.include_in_description}
                onChange={(e) => update.mutate({ id: field.id, patch: { include_in_description: e.target.checked } })}
              />
              Include in auto description
            </label>
          </div>

          {field.type === 'select' && <OptionsEditor field={field} />}
        </div>
      )}
    </div>
  );
}

function OptionsEditor({ field }: { field: FormField }) {
  const create = useCreateOption();
  const update = useUpdateOption();
  const remove = useDeleteOption();
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');

  async function add() {
    const l = label.trim();
    if (!l) return;
    await create.mutateAsync({ field_id: field.id, value: value.trim() || l, label: l, sort_order: field.options.length });
    setLabel('');
    setValue('');
  }

  return (
    <div className="border border-gray-200 bg-white">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,160px)_40px] items-center gap-2 border-b border-gray-100 bg-gray-50 px-3 py-2 text-[10px] font-medium uppercase tracking-wider text-gray-500">
        <span>Option (shown to user)</span>
        <span>Value / code</span>
        <span />
      </div>

      <div className="divide-y divide-gray-100">
        {field.options.length === 0 && <div className="px-3 py-4 text-center text-xs text-gray-400">No options yet.</div>}
        {field.options.map((o) => (
          <div key={o.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,160px)_40px] items-center gap-2 px-3 py-2">
            <input
              defaultValue={o.label}
              onBlur={(e) => e.target.value.trim() && e.target.value !== o.label && update.mutate({ id: o.id, patch: { label: e.target.value.trim() } })}
              className={input}
            />
            <input
              defaultValue={o.value}
              onBlur={(e) => e.target.value.trim() && e.target.value !== o.value && update.mutate({ id: o.id, patch: { value: e.target.value.trim() } })}
              className={input + ' font-mono text-xs'}
            />
            <button
              onClick={() => remove.mutate(o.id)}
              className="flex items-center justify-center text-gray-400 hover:text-red-600"
              title="Delete option"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Add option */}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,160px)_40px] items-center gap-2 border-t border-gray-200 bg-gray-50 px-3 py-2.5">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Add an option…"
          className={input}
        />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="auto"
          className={input + ' font-mono text-xs'}
        />
        <button onClick={add} disabled={create.isPending || !label.trim()} className={btnDark + ' !px-0'} title="Add option">
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
