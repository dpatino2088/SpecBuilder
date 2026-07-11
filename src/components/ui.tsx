import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Pencil } from 'lucide-react';
import type { SkuOption } from '../lib/skuRules';

interface FieldProps {
  label: string;
  badge?: { text: string; tone: 'req' | 'opt' };
  children: ReactNode;
}

export function Field({ label, badge, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
        {badge && (
          <span
            className={
              'rounded-none px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal ' +
              (badge.tone === 'req' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-500')
            }
          >
            {badge.text}
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

const controlClass =
  'w-full px-3 py-2 border border-gray-300 rounded-none bg-white text-sm text-gray-900 ' +
  'focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent ' +
  'placeholder:text-gray-400 transition-colors';

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SkuOption[];
  placeholder?: string;
  /** When true, users can type a value that is not in the list. */
  allowCustom?: boolean;
}

export function Select({ value, onChange, options, placeholder = '— none —', allowCustom = false }: SelectProps) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);
  // A non-empty value with no matching option is treated as a custom entry.
  const isCustomValue = allowCustom && value !== '' && !selected;
  const showCustomInput = allowCustom && (custom || isCustomValue);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (showCustomInput) {
    return (
      <div className="relative">
        <input
          type="text"
          autoFocus={custom}
          className={controlClass + ' pr-9'}
          value={value}
          placeholder="Type a custom value"
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          title="Choose from the list"
          onClick={() => {
            setCustom(false);
            onChange('');
            setOpen(true);
          }}
          className="absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400 transition-colors hover:text-gray-700"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const grouped = options.some((o) => o.group);
  const groups = grouped ? Array.from(new Set(options.map((o) => o.group ?? ''))) : [];

  const renderOption = (o: SkuOption) => (
    <button
      key={o.value}
      type="button"
      onClick={() => {
        onChange(o.value);
        setOpen(false);
      }}
      className={
        'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-gray-100 ' +
        (o.value === value ? 'bg-gray-50 font-medium text-gray-900' : 'text-gray-700')
      }
    >
      <span className="truncate">{o.label}</span>
      {o.value === value && <Check className="h-4 w-4 shrink-0 text-gray-900" />}
    </button>
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={
          'flex w-full items-center justify-between gap-2 rounded-none border bg-white px-3 py-2 text-left text-sm transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 ' +
          (open ? 'border-transparent ring-2 ring-gray-900' : 'border-gray-300')
        }
      >
        <span className={'truncate ' + (selected ? 'text-gray-900' : 'text-gray-400')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className={'h-4 w-4 shrink-0 text-gray-400 transition-transform ' + (open ? 'rotate-180' : '')} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 max-h-64 overflow-auto border border-gray-200 bg-white shadow-lg">
          <button
            type="button"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            className="flex w-full items-center px-3 py-2 text-left text-sm text-gray-400 transition-colors hover:bg-gray-100"
          >
            {placeholder}
          </button>
          {grouped
            ? groups.map((g) => (
                <div key={g || 'default'}>
                  {g && (
                    <div className="bg-gray-50 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                      {g}
                    </div>
                  )}
                  {options.filter((o) => (o.group ?? '') === g).map(renderOption)}
                </div>
              ))
            : options.map(renderOption)}
          {allowCustom && (
            <>
              <div className="border-t border-gray-100" />
              <button
                type="button"
                onClick={() => {
                  setCustom(true);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
              >
                <Pencil className="h-3.5 w-3.5 text-gray-400" />
                Custom value…
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

interface TextFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  transform?: (raw: string) => string;
}

export function TextField({ value, onChange, placeholder, maxLength, transform }: TextFieldProps) {
  return (
    <input
      type="text"
      className={controlClass}
      value={value}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(e) => onChange(transform ? transform(e.target.value) : e.target.value)}
    />
  );
}
