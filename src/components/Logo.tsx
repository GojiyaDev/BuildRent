interface LogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

export default function Logo({ variant = 'light', compact = false, className = '' }: LogoProps) {
  return (
    <span className={`brand-logo brand-logo--${variant} ${className}`.trim()}>
      <svg className="brand-logo__mark" viewBox="0 0 48 48" aria-hidden="true">
        <rect width="48" height="48" rx="9" fill="#f7a81b" />
        <path d="M8 35.5h32V41H8z" fill="#131c26" />
        <path d="M11 31V18.5l7.5-5.2H37v5.6H22.3L16.6 22v9z" fill="#131c26" />
        <path d="M27.5 19h13.2v5H35v7H27.5z" fill="#131c26" />
        <circle cx="16.5" cy="36" r="4.2" fill="#f7a81b" stroke="#131c26" strokeWidth="2.6" />
        <circle cx="35.5" cy="36" r="4.2" fill="#f7a81b" stroke="#131c26" strokeWidth="2.6" />
      </svg>
      <span className="brand-logo__text">
        <strong>
          Build<span>Rent</span>
        </strong>
        {!compact ? <small>Equipment Solutions</small> : null}
      </span>
    </span>
  );
}
