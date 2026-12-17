import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Headset } from 'lucide-react';
import Logo from '../components/Logo';
import { getSettings } from '../services/settingsService';

interface AuthLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

const POINTS = [
  'Book excavators, cranes, loaders and compactors online',
  'See the complete price breakdown before you confirm',
  'Track bookings, payments and invoices in one account',
];

export default function AuthLayout({ eyebrow, title, subtitle, children }: AuthLayoutProps) {
  const settings = getSettings();
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div className="auth-aside__overlay" aria-hidden="true" />
        <div className="auth-aside__inner">
          <Link to="/" aria-label="BuildRent Equipment Solutions home" className="auth-aside__logo">
            <Logo />
          </Link>
          <div className="auth-aside__content">
            <span className="eyebrow eyebrow--on-dark">BuildRent Customer Portal</span>
            <h2>Powering every project with the right equipment.</h2>
            <p>One account for machinery booking, delivery details, payments and rental invoices.</p>
            <ul>
              {POINTS.map((point) => (
                <li key={point}>
                  <CheckCircle2 size={18} aria-hidden="true" /> {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="auth-aside__foot">
            <Headset size={18} aria-hidden="true" />
            <div>
              <span>Need help with a booking?</span>
              <a href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a>
            </div>
          </div>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-main__top">
          <Link to="/" className="back-link">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Home
          </Link>
        </div>
        <div className="auth-card">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p className="auth-card__subtitle">{subtitle}</p>
          {children}
        </div>
        <p className="auth-main__copy">
          © {new Date().getFullYear()} {settings.legalName}
        </p>
      </main>
    </div>
  );
}
