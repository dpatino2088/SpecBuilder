import { Section } from './SkuFields';
import { Field, Select } from './ui';
import type { FormField, FormSection } from '../lib/formTemplatesApi';

const controlClass =
  'w-full px-3 py-2 border border-gray-300 rounded-none bg-white text-sm text-gray-900 ' +
  'focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent ' +
  'placeholder:text-gray-400 transition-colors';

const BOOL_OPTIONS = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

function FieldControl({
  field,
  value,
  onChange,
}: {
  field: FormField;
  value: string;
  onChange: (v: string) => void;
}) {
  switch (field.type) {
    case 'select':
      return (
        <Select
          value={value}
          onChange={onChange}
          options={field.options.map((o) => ({ value: o.value, label: o.label }))}
          placeholder="— choose —"
          allowCustom
        />
      );
    case 'boolean':
      return <Select value={value} onChange={onChange} options={BOOL_OPTIONS} placeholder="— choose —" />;
    case 'number':
      return (
        <input
          type="number"
          className={controlClass}
          value={value}
          placeholder={field.unit ? field.unit : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'textarea':
      return (
        <textarea
          rows={3}
          className={controlClass + ' resize-y'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    default:
      return (
        <input type="text" className={controlClass} value={value} onChange={(e) => onChange(e.target.value)} />
      );
  }
}

export function DynamicFields({
  sections,
  attributes,
  onChange,
}: {
  sections: FormSection[];
  attributes: Record<string, string>;
  onChange: (fieldKey: string, value: string) => void;
}) {
  if (sections.length === 0) {
    return (
      <div className="border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
        This category has no configured questions yet. An admin can add sections and fields in{' '}
        <span className="font-medium">Settings → Categories &amp; forms</span>.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {sections.map((section) => (
        <Section key={section.id} title={section.title}>
          {section.fields.map((field) => (
            <Field
              key={field.id}
              label={field.unit && field.type === 'number' ? `${field.label} (${field.unit})` : field.label}
              badge={field.required ? { text: 'required', tone: 'req' } : { text: 'if applicable', tone: 'opt' }}
            >
              <FieldControl
                field={field}
                value={attributes[field.field_key] ?? ''}
                onChange={(v) => onChange(field.field_key, v)}
              />
            </Field>
          ))}
        </Section>
      ))}
    </div>
  );
}
