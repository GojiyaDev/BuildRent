import { Link } from 'react-router-dom';
import { ArrowRight, HardHat, Home, Phone } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';
import { getSettings } from '../services/settingsService';

export default function NotFound() {
  usePageTitle('Page Not Found');
  const settings = getSettings();
  return (
    <section className="not-found">
      <div className="container not-found__inner">
        <span className="not-found__code">404</span>
        <span className="not-found__icon" aria-hidden="true">
          <HardHat size={42} />
        </span>
        <h1>This page has moved off site</h1>
        <p>
          The page you are looking for does not exist, or the link may be old. Let’s get you back to the right
          place.
        </p>
        <div className="not-found__actions">
          <Link to="/" className="btn btn-brand btn-lg">
            <Home size={19} aria-hidden="true" /> Back to Home
          </Link>
          <Link to="/machinery" className="btn btn-outline-ink btn-lg">
            Explore Machinery <ArrowRight size={19} aria-hidden="true" />
          </Link>
          <Link to="/contact" className="btn btn-ghost btn-lg">
            Contact Support
          </Link>
        </div>
        <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="not-found__phone">
          <Phone size={16} aria-hidden="true" /> Need help now? Call {settings.phone}
        </a>
      </div>
    </section>
  );
}
