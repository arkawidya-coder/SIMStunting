import { PRIORITY_BADGE_MAP, REVIEW_STATUS_MAP, USER_STATUS_MAP } from '../constants/statusMaps';

const VARIANT_CLASSES = {
  primary: 'bg-primary-subtle text-on-primary-subtle border border-primary/20',
  success: 'bg-success-subtle text-on-success-subtle border border-success/20',
  warning: 'bg-warning-subtle text-on-warning-subtle border border-warning/20',
  danger: 'bg-danger-subtle text-on-danger-subtle border border-danger/20',
  info: 'bg-info-subtle text-on-info-subtle border border-info/20',
  neutral: 'bg-surface-muted text-text-secondary border border-border',
};

export function StatusBadge({ variant = 'neutral', children, className = '' }) {
  const style = VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${style} ${className}`}
    >
      {children}
    </span>
  );
}

export function PriorityBadge({ level }) {
  const entry = PRIORITY_BADGE_MAP[level] || PRIORITY_BADGE_MAP.Nol;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${entry.className}`}
    >
      {entry.label}
    </span>
  );
}

export function ReviewStatusBadge({ status }) {
  const entry = REVIEW_STATUS_MAP[status] || {
    label: status || '-',
    className: 'bg-surface-muted text-text-secondary border border-border',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${entry.className}`}
    >
      {entry.label}
    </span>
  );
}

export function UserStatusBadge({ status }) {
  const entry = USER_STATUS_MAP[status] || USER_STATUS_MAP.Nonaktif;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${entry.className}`}
    >
      {entry.label}
    </span>
  );
}
