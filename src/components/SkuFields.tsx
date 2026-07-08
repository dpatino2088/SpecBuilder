import { useMemo, type ReactNode } from 'react';
import { Field, Select, TextField } from './ui';
import {
  buildSku,
  CCT_OPTIONS,
  COLOR_OPTIONS,
  CRI_OPTIONS,
  CTRL_OPTIONS,
  DIM_OPTIONS,
  DRIVER_OPTIONS,
  DRIVER_V_OPTIONS,
  OPTIC_OPTIONS,
  SHAPE_OPTIONS,
  SOCKET_OPTIONS,
  SOURCE_OPTIONS,
  TRIM_OPTIONS,
  VERSION_OPTIONS,
  WATTS_OPTIONS,
  type SkuState,
} from '../lib/skuRules';

interface Props {
  state: SkuState;
  onChange: (next: SkuState) => void;
  /** Commercial name shown at the top of the result block (e.g. "Orion 65R GU10 WH"). */
  name?: string;
}

export type ScopeTone = 'both' | 'short-end' | 'long' | 'sheet';

const SCOPE_STYLES: Record<ScopeTone, string> = {
  both: 'bg-purple-100 text-purple-700',
  'short-end': 'bg-blue-100 text-blue-700',
  long: 'bg-green-100 text-green-700',
  sheet: 'bg-neutral-200 text-neutral-600',
};

function ScopeBadge({ tone, children }: { tone: ScopeTone; children: ReactNode }) {
  return (
    <span className={'rounded-full px-2.5 py-1 text-[11px] font-semibold ' + SCOPE_STYLES[tone]}>
      {children}
    </span>
  );
}

/** Numbered card used by the SKU generator (and reused for Mounting = section 7). */
export function Section({
  n,
  title,
  scope = 'sheet',
  scopeLabel,
  children,
}: {
  n: number;
  title: string;
  scope?: ScopeTone;
  scopeLabel?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[var(--color-line)] bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900 text-[11px] font-bold text-white">
            {n}
          </span>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-800">{title}</h3>
        </div>
        {scopeLabel && <ScopeBadge tone={scope}>{scopeLabel}</ScopeBadge>}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
    </section>
  );
}

const req = { text: 'required', tone: 'req' as const };
const opt = { text: 'if applicable', tone: 'opt' as const };

/** Embeddable SKU generator fields + live result. Reused inside the spec sheet editor. */
export function SkuFields({ state, onChange, name }: Props) {
  const set = <K extends keyof SkuState>(key: K, value: SkuState[K]) =>
    onChange({ ...state, [key]: value });

  const result = useMemo(() => buildSku(state), [state]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-2xl bg-neutral-900 p-4 text-white">
        <div className="border-b border-white/10 pb-3">
          <div className="text-[10px] font-semibold tracking-wide text-amber-300">NAME</div>
          <div className="text-sm font-semibold break-words">{name?.trim() || '—'}</div>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <div className="text-[10px] font-semibold tracking-wide text-blue-300">SHORT SKU</div>
            <div className="font-mono text-sm font-bold break-all">{result.shortCode || '—'}</div>
            {result.shortDesc && <div className="mt-1 text-[11px] text-neutral-400">{result.shortDesc}</div>}
          </div>
          <div>
            <div className="text-[10px] font-semibold tracking-wide text-green-300">LONG SKU</div>
            <div className="font-mono text-sm font-bold break-all">{result.longCode || '—'}</div>
            {result.longDesc && <div className="mt-1 text-[11px] text-neutral-400">{result.longDesc}</div>}
          </div>
        </div>
      </div>

      <Section n={1} title="Product identity" scope="both" scopeLabel="Short & Long">
        <Field label="Series code" badge={req}>
          <TextField
            value={state.series}
            onChange={(v) => set('series', v)}
            maxLength={5}
            placeholder="ORI, DRC…"
            transform={(raw) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '')}
          />
        </Field>
        <Field label="Fixture size / type" badge={req}>
          <Select value={state.dim} onChange={(v) => set('dim', v)} options={DIM_OPTIONS} placeholder="— choose —" />
        </Field>
        {state.dim === 'CUSTOM' && (
          <Field label="Custom dimension" badge={{ text: 'mm format', tone: 'opt' }}>
            <TextField
              value={state.dimCustom}
              onChange={(v) => set('dimCustom', v)}
              placeholder="50X100, 65"
              transform={(raw) => raw.toUpperCase()}
            />
          </Field>
        )}
        <Field label="Shape" badge={opt}>
          <Select value={state.shape} onChange={(v) => set('shape', v)} options={SHAPE_OPTIONS} />
        </Field>
        {state.shape === 'L' && (
          <Field label="Length (mm)" badge={{ text: 'linear only', tone: 'opt' }}>
            <TextField
              value={state.length}
              onChange={(v) => set('length', v)}
              placeholder="600, 1200"
              transform={(raw) => raw.replace(/[^0-9]/g, '')}
            />
          </Field>
        )}
      </Section>

      <Section n={2} title="Light source" scope="both" scopeLabel="Short & Long">
        <Field label="Source type" badge={req}>
          <Select value={state.source} onChange={(v) => set('source', v)} options={SOURCE_OPTIONS} placeholder="— choose —" />
        </Field>
        <Field label="Socket" badge={opt}>
          <Select value={state.socket} onChange={(v) => set('socket', v)} options={SOCKET_OPTIONS} />
        </Field>
      </Section>

      <Section n={3} title="Trim & finish" scope="short-end" scopeLabel="Short SKU ends here">
        <Field label="Trim type" badge={opt}>
          <Select value={state.trim} onChange={(v) => set('trim', v)} options={TRIM_OPTIONS} />
        </Field>
        <Field label="Color / finish" badge={opt}>
          <Select value={state.color} onChange={(v) => set('color', v)} options={COLOR_OPTIONS} />
        </Field>
      </Section>

      <Section n={4} title="Light quality" scope="long" scopeLabel="Long SKU only">
        <Field label="CRI" badge={opt}>
          <Select value={state.cri} onChange={(v) => set('cri', v)} options={CRI_OPTIONS} />
        </Field>
        <Field label="CCT" badge={opt}>
          <Select value={state.cct} onChange={(v) => set('cct', v)} options={CCT_OPTIONS} />
        </Field>
        <Field label="Beam / optic" badge={opt}>
          <Select value={state.optic} onChange={(v) => set('optic', v)} options={OPTIC_OPTIONS} />
        </Field>
        <Field label="Wattage" badge={opt}>
          <Select value={state.watts} onChange={(v) => set('watts', v)} options={WATTS_OPTIONS} />
        </Field>
      </Section>

      <Section n={5} title="Driver & control" scope="long" scopeLabel="Long SKU only">
        <Field label="Driver type" badge={opt}>
          <Select value={state.driver} onChange={(v) => set('driver', v)} options={DRIVER_OPTIONS} />
        </Field>
        <Field label="Voltage / current" badge={opt}>
          <Select value={state.driverV} onChange={(v) => set('driverV', v)} options={DRIVER_V_OPTIONS} />
        </Field>
        <Field label="Dimming / control" badge={opt}>
          <Select value={state.ctrl} onChange={(v) => set('ctrl', v)} options={CTRL_OPTIONS} />
        </Field>
      </Section>

      <Section n={6} title="Version" scope="long" scopeLabel="Long SKU only">
        <Field label="Version" badge={{ text: 'only if V2 or later', tone: 'opt' }}>
          <Select
            value={state.version}
            onChange={(v) => set('version', v)}
            options={VERSION_OPTIONS}
            placeholder="— none (first generation) —"
          />
        </Field>
      </Section>
    </div>
  );
}
