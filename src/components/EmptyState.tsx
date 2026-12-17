import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  action?: ReactNode;
  tone?: 'neutral' | 'danger' | 'success';
}

export default function EmptyState({ icon: Icon, title, message, action, tone = 'neutral' }: EmptyStateProps) {
  return (
    <div className={`empty-state empty-state--${tone}`}>
      <span className="empty-state__icon" aria-hidden="true">
        <Icon size={30} />
      </span>
      <h3>{title}</h3>
      <p>{message}</p>
      {action ? <div className="empty-state__action">{action}</div> : null}
    </div>
  );
}
