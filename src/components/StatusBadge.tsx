type BadgeTone = 'success' | 'info' | 'accent' | 'warning' | 'danger' | 'neutral';

const TONE_MAP: Record<string, BadgeTone> = {
  Available: 'success',
  Paid: 'success',
  Completed: 'success',
  Resolved: 'success',
  Successful: 'success',
  Confirmed: 'info',
  'In Progress': 'accent',
  Rented: 'accent',
  'Partially Paid': 'warning',
  Pending: 'warning',
  New: 'info',
  Failed: 'danger',
  'Under Maintenance': 'danger',
  Cancelled: 'neutral',
  Refunded: 'neutral',
};

interface StatusBadgeProps {
  status: string;
  label?: string;
  className?: string;
}

export default function StatusBadge({ status, label, className = '' }: StatusBadgeProps) {
  const tone = TONE_MAP[status] ?? 'neutral';
  return (
    <span className={`status-badge status-badge--${tone} ${className}`.trim()}>
      <span className="status-badge__dot" aria-hidden="true" />
      {label ?? status}
    </span>
  );
}
