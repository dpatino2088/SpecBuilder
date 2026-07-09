import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AlertTriangle, Check, Info, X } from 'lucide-react';

// ──────────────────────────────────────────────────────────────────────────
//  Toasts — global store (usable outside React via `toast.success(...)`).
// ──────────────────────────────────────────────────────────────────────────
type ToastKind = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

let toasts: ToastItem[] = [];
const listeners = new Set<() => void>();
let seq = 0;

function emit() {
  listeners.forEach((l) => l());
}
function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}
function pushToast(kind: ToastKind, message: string) {
  const id = ++seq;
  toasts = [...toasts, { id, kind, message }];
  emit();
  window.setTimeout(() => dismissToast(id), 4000);
}

// eslint-disable-next-line react-refresh/only-export-components
export const toast = {
  success: (message: string) => pushToast('success', message),
  error: (message: string) => pushToast('error', message),
  info: (message: string) => pushToast('info', message),
};

const TOAST_STYLE: Record<ToastKind, { cls: string; icon: ReactNode }> = {
  success: { cls: 'border-green-200 bg-green-50 text-green-800', icon: <Check className="h-4 w-4 text-green-600" /> },
  error: { cls: 'border-red-200 bg-red-50 text-red-800', icon: <AlertTriangle className="h-4 w-4 text-red-600" /> },
  info: { cls: 'border-gray-200 bg-white text-gray-800', icon: <Info className="h-4 w-4 text-gray-500" /> },
};

function Toaster() {
  const items = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => toasts,
  );

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2">
      {items.map((t) => {
        const s = TOAST_STYLE[t.kind];
        return (
          <div
            key={t.id}
            className={'pointer-events-auto flex items-start gap-2.5 border px-3.5 py-2.5 shadow-md ' + s.cls}
          >
            <span className="mt-0.5 shrink-0">{s.icon}</span>
            <p className="flex-1 text-sm leading-snug">{t.message}</p>
            <button onClick={() => dismissToast(t.id)} className="shrink-0 text-current opacity-50 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
//  Confirm dialog — promise based via useConfirm().
// ──────────────────────────────────────────────────────────────────────────
export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

type ConfirmFn = (opts: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<ConfirmFn | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within <FeedbackProvider>');
  return ctx;
}

interface ConfirmState extends ConfirmOptions {
  open: boolean;
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConfirmState>({ open: false, message: '' });
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    setState({ ...opts, open: true });
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = useCallback((result: boolean) => {
    resolver.current?.(result);
    resolver.current = null;
    setState((s) => ({ ...s, open: false }));
  }, []);

  useEffect(() => {
    if (!state.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(false);
      if (e.key === 'Enter') close(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.open, close]);

  const value = useMemo(() => confirm, [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Toaster />
      {state.open && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4" onClick={() => close(false)}>
          <div
            className="w-full max-w-md border border-gray-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="px-6 py-5">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">
                {state.title ?? 'Confirm'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{state.message}</p>
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-200 bg-gray-50 px-6 py-3">
              <button
                onClick={() => close(false)}
                className="inline-flex items-center justify-center border border-gray-300 bg-white px-4 py-2 text-xs font-medium uppercase tracking-wide text-gray-700 transition-colors hover:bg-gray-100"
              >
                {state.cancelLabel ?? 'Cancel'}
              </button>
              <button
                onClick={() => close(true)}
                autoFocus
                className={
                  'inline-flex items-center justify-center px-4 py-2 text-xs font-medium uppercase tracking-wide text-white transition-colors ' +
                  (state.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-900 hover:bg-gray-800')
                }
              >
                {state.confirmLabel ?? 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
