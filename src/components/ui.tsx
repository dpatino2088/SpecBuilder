import type { ReactNode } from 'react';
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
}

export function Select({ value, onChange, options, placeholder = '— none —' }: SelectProps) {
  const grouped = options.some((o) => o.group);

  return (
    <select className={controlClass} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {grouped
        ? Array.from(new Set(options.map((o) => o.group ?? ''))).map((group) => (
            <optgroup key={group || 'default'} label={group || ''}>
              {options
                .filter((o) => (o.group ?? '') === group)
                .map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
            </optgroup>
          ))
        : options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
    </select>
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
