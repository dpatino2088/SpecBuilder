import type { RequestStatus } from '../lib/requestsApi';

const STATUS_META: Record<RequestStatus, { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'bg-amber-100 text-amber-800' },
  in_progress: { label: 'In progress', cls: 'bg-blue-100 text-blue-700' },
  completed: { label: 'Completed', cls: 'bg-green-100 text-green-700' },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.pending;
  return (
    <span className={'rounded-full px-2.5 py-1 text-[11px] font-semibold ' + meta.cls}>{meta.label}</span>
  );
}
