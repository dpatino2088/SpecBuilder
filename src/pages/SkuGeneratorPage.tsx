import { useMemo, useState } from 'react';
import { Field, Select, TextField } from '../components/ui';
import {
  buildSku,
  CCT_OPTIONS,
  COLOR_OPTIONS,
  CRI_OPTIONS,
  CTRL_OPTIONS,
  DIM_OPTIONS,
  DRIVER_OPTIONS,
  DRIVER_V_OPTIONS,
  EMPTY_SKU_STATE,
  OPTIC_OPTIONS,
  SHAPE_OPTIONS,
  SOCKET_OPTIONS,
  SOURCE_OPTIONS,
  TRIM_OPTIONS,
  VERSION_OPTIONS,
  WATTS_OPTIONS,
  type SkuState,
} from '../lib/skuRules';

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const disabled = !text || text === '—';

  async function copy() {
    if (disabled) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      onClick={copy}
      disabled={disabled}
      className="rounded-md border border-neutral-300 px-2.5 py-1 text-[11px] font-medium text-neutral-600 transition hover:border-neutral-400 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {copied ? '✓ Copied' : label}
    </button>
  );
}

function Section({
  num,
  title,
  scope,
  children,
}: {
  num: number;
  title: string;
  scope: { text: string; tone: 'both' | 'short' | 'long' };
  children: React.ReactNode;
}) {
  const toneClass =
    scope.tone === 'both'
      ? 'bg-neutral-100 text-neutral-600'
      : scope.tone === 'short'
        ? 'bg-blue-50 text-blue-700'
        : 'bg-green-50 text-green-700';
  return (
    <section className="rounded-2xl border border-[var(--color-line)] bg-white p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white">
          {num}
        </span>
        <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
        <span className={'ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold ' + toneClass}>
          {scope.text}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}

export function SkuGeneratorPage() {
  const [state, setState] = useState<SkuState>(EMPTY_SKU_STATE);
  const set = <K extends keyof SkuState>(key: K, value: SkuState[K]) =>
    setState((prev) => ({ ...prev, [key]: value }));

  const result = useMemo(() => buildSku(state), [state]);
  const reset = () => setState(EMPTY_SKU_STATE);

  return (
    <div className="flex flex-col gap-6">
      {/* ── Sticky result panel ── */}
      <div className="sticky top-16 z-[5] rounded-2xl border border-[var(--color-line)] bg-neutral-900 p-5 text-white shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="text-sm font-semibold tracking-tight">SKU Generator — Lighting Fixtures</h1>
          <button
            onClick={reset}
            className="rounded-md border border-neutral-600 px-3 py-1 text-xs text-neutral-300 transition hover:border-neutral-400 hover:text-white"
          >
            ↺ Reset all
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <ResultBlock
            badge={{ text: 'SHORT', tone: 'short' }}
            sub="Up to color / finish"
            code={result.shortCode}
            desc={result.shortDesc}
          />
          <ResultBlock
            badge={{ text: 'LONG', tone: 'long' }}
            sub="Full specification"
            code={result.longCode}
            desc={result.longDesc}
          />
        </div>

        {/* Segment pills */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-xl bg-neutral-800/60 p-3">
          {result.segments.length === 0 ? (
            <span className="text-xs text-neutral-400">
              Fill in the fields below — segments appear here in real time
            </span>
          ) : (
            result.segments.map((s, i) => (
              <span key={`${s.val}-${i}`} className="flex items-center gap-1.5">
                {i > 0 && <span className="text-neutral-500">–</span>}
                <span
                  title={s.desc ?? ''}
                  className={
                    'rounded-md px-2 py-0.5 font-mono text-xs font-semibold ' +
                    (s.inShort ? 'bg-blue-500/20 text-blue-200' : 'bg-green-500/20 text-green-200')
                  }
                >
                  {s.val}
                </span>
              </span>
            ))
          )}
        </div>
      </div>

      {/* ── 1 · Product identity ── */}
      <Section num={1} title="Product identity" scope={{ text: 'Short & Long', tone: 'both' }}>
        <Field label="Series code" badge={{ text: 'required', tone: 'req' }}>
          <TextField
            value={state.series}
            onChange={(v) => set('series', v)}
            maxLength={5}
            placeholder="e.g. ORI, DRC, ATL"
            transform={(raw) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '')}
          />
        </Field>
        <Field label="Fixture size / type" badge={{ text: 'required', tone: 'req' }}>
          <Select
            value={state.dim}
            onChange={(v) => set('dim', v)}
            options={DIM_OPTIONS}
            placeholder="— select —"
          />
        </Field>
        {state.dim === 'CUSTOM' && (
          <Field label="Custom dimension" badge={{ text: 'mm format', tone: 'opt' }}>
            <TextField
              value={state.dimCustom}
              onChange={(v) => set('dimCustom', v)}
              placeholder="e.g. 50X100, 65"
              transform={(raw) => raw.toUpperCase()}
            />
          </Field>
        )}
        <Field label="Shape" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select value={state.shape} onChange={(v) => set('shape', v)} options={SHAPE_OPTIONS} />
        </Field>
        {state.shape === 'L' && (
          <Field label="Length (mm)" badge={{ text: 'linear only', tone: 'opt' }}>
            <TextField
              value={state.length}
              onChange={(v) => set('length', v)}
              placeholder="e.g. 600, 1200"
              transform={(raw) => raw.replace(/[^0-9]/g, '')}
            />
          </Field>
        )}
      </Section>

      {/* ── 2 · Light source ── */}
      <Section num={2} title="Light source" scope={{ text: 'Short & Long', tone: 'both' }}>
        <Field label="Source type" badge={{ text: 'required', tone: 'req' }}>
          <Select
            value={state.source}
            onChange={(v) => set('source', v)}
            options={SOURCE_OPTIONS}
            placeholder="— select —"
          />
        </Field>
        <Field label="Socket" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select value={state.socket} onChange={(v) => set('socket', v)} options={SOCKET_OPTIONS} />
        </Field>
      </Section>

      {/* ── 3 · Trim & finish ── */}
      <Section num={3} title="Trim & finish" scope={{ text: 'Short ends here', tone: 'short' }}>
        <Field label="Trim type" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select value={state.trim} onChange={(v) => set('trim', v)} options={TRIM_OPTIONS} />
        </Field>
        <Field label="Color / finish" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select value={state.color} onChange={(v) => set('color', v)} options={COLOR_OPTIONS} />
        </Field>
      </Section>

      {/* ── 4 · Light quality ── */}
      <Section num={4} title="Light quality" scope={{ text: 'Long only', tone: 'long' }}>
        <Field label="CRI" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select value={state.cri} onChange={(v) => set('cri', v)} options={CRI_OPTIONS} />
        </Field>
        <Field label="CCT" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select value={state.cct} onChange={(v) => set('cct', v)} options={CCT_OPTIONS} />
        </Field>
        <Field label="Beam / optic" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select value={state.optic} onChange={(v) => set('optic', v)} options={OPTIC_OPTIONS} />
        </Field>
        <Field label="Wattage" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select value={state.watts} onChange={(v) => set('watts', v)} options={WATTS_OPTIONS} />
        </Field>
      </Section>

      {/* ── 5 · Driver & control ── */}
      <Section num={5} title="Driver & control" scope={{ text: 'Long only', tone: 'long' }}>
        <Field label="Driver type" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select value={state.driver} onChange={(v) => set('driver', v)} options={DRIVER_OPTIONS} />
        </Field>
        <Field label="Voltage / current" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select
            value={state.driverV}
            onChange={(v) => set('driverV', v)}
            options={DRIVER_V_OPTIONS}
          />
        </Field>
        <Field label="Dimming / control" badge={{ text: 'if applicable', tone: 'opt' }}>
          <Select value={state.ctrl} onChange={(v) => set('ctrl', v)} options={CTRL_OPTIONS} />
        </Field>
      </Section>

      {/* ── 6 · Version ── */}
      <Section num={6} title="Version" scope={{ text: 'Long only', tone: 'long' }}>
        <Field label="Version" badge={{ text: 'only if V2+', tone: 'opt' }}>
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

function ResultBlock({
  badge,
  sub,
  code,
  desc,
}: {
  badge: { text: string; tone: 'short' | 'long' };
  sub: string;
  code: string;
  desc: string;
}) {
  const toneClass =
    badge.tone === 'short' ? 'bg-blue-500/30 text-blue-100' : 'bg-green-500/30 text-green-100';
  return (
    <div className="rounded-xl bg-neutral-800/60 p-4">
      <div className="mb-1.5 flex items-center gap-2 text-[11px] text-neutral-400">
        <span className={'rounded px-1.5 py-0.5 font-semibold ' + toneClass}>{badge.text}</span>
        {sub}
      </div>
      <div
        className={
          'font-mono text-lg font-bold break-all ' + (code ? 'text-white' : 'text-neutral-600')
        }
      >
        {code || '—'}
      </div>
      {desc && <div className="mt-1 text-xs text-neutral-400">{desc}</div>}
      <div className="mt-3 flex gap-2">
        <CopyButton text={code} label="Copy SKU" />
        <CopyButton text={desc} label="Copy description" />
      </div>
    </div>
  );
}
