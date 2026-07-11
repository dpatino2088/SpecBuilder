import type { ReactNode } from 'react';

// Luken portal design tokens: square corners, gray borders, uppercase labels.
const controlClass =
  'w-full px-3 py-2 border border-gray-300 rounded-none bg-white text-sm text-gray-900 ' +
  'focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent ' +
  'placeholder:text-gray-400 transition-colors';

const labelClass = 'block text-xs font-medium uppercase tracking-wide text-gray-500 mb-1';

export function LabeledText({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: 'text' | 'number' | 'password';
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <input
        type={type}
        className={controlClass}
        value={value}
        placeholder={placeholder ?? ''}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function LabeledTextarea({
  label,
  value,
  onChange,
  rows = 4,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <textarea
        className={controlClass + ' resize-y'}
        rows={rows}
        value={value}
        placeholder={placeholder ?? ''}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function LabeledSelect({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <select className={controlClass} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FileInput({
  label,
  onFile,
  hasValue,
  onClear,
}: {
  label: string;
  onFile: (dataUrl: string) => void;
  hasValue: boolean;
  onClear: () => void;
}) {
  function handle(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => onFile(String(e.target?.result ?? ''));
    reader.readAsDataURL(file);
  }
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="file"
          accept="image/*"
          className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-none file:border-0 file:bg-gray-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:uppercase file:tracking-wide file:text-white hover:file:bg-gray-800"
          onChange={(e) => handle(e.target.files?.[0])}
        />
        {hasValue && (
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 rounded-none border border-gray-300 px-2 py-1 text-[11px] text-gray-600 hover:border-gray-400"
          >
            Remove
          </button>
        )}
      </div>
    </label>
  );
}

export function SectionCard({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border border-gray-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">{title}</h2>
        {action}
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}
