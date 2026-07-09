import type { RequestStatus } from '../lib/requestsApi';

const STATUS_META: Record<RequestStatus, { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'bg-amber-50 text-amber-700' },
  in_progress: { label: 'In progress', cls: 'bg-blue-50 text-blue-700' },
  completed: { label: 'Completed', cls: 'bg-green-50 text-green-700' },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.pending;
  return (
    <span className={'inline-flex px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide leading-tight ' + meta.cls}>
      {meta.label}
    </span>
  );
}
