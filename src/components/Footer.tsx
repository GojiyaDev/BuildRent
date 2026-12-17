import { Link } from 'react-router-dom';
import {
  Clock,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Youtube,
} from 'lucide-react';
import { SOCIAL_LINKS } from '../data/constants';
import { getCategories } from '../services/machineService';
import { getSettings } from '../services/settingsService';
import Logo from './Logo';

const QUICK_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Machinery', to: '/machinery' },
  { label: 'Categories', to: '/categories' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
  { label: 'FAQs', to: '/faq' },
  { label: 'My Bookings', to: '/my-bookings' },
];

const SOCIAL_ICONS = {
  LinkedIn: Linkedin,
  Instagram: Instagram,
  Facebook: Facebook,
  YouTube: Youtube,
};

export default function Footer() {
  const settings = getSettings();
  const categories = getCategories();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer no-print">
      <div className="container">
        <div className="row g-4 footer-grid">
          <div className="col-lg-4">
            <Logo />
            <p className="footer-about">
              BuildRent Equipment Solutions helps contractors, developers and project owners hire
              well-maintained construction machinery with transparent pricing, certified operators and
              dependable site support.
            </p>
            <p className="footer-tagline">{settings.tagline}</p>
            <div className="footer-socials" aria-label="Social media">
              {SOCIAL_LINKS.map((social) => {
                const Icon = SOCIAL_ICONS[social.label as keyof typeof SOCIAL_ICONS];
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`BuildRent on ${social.label}`}
                  >
                    <Icon size={18} aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>

          <div className="col-sm-6 col-lg-2">
            <h3 className="footer-heading">Quick Links</h3>
            <ul className="footer-links">
              {QUICK_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-sm-6 col-lg-3">
            <h3 className="footer-heading">Equipment Categories</h3>
            <ul className="footer-links footer-links--two-col">
              {categories.slice(0, 8).map((category) => (
                <li key={category.id}>
                  <Link to={`/machinery?category=${encodeURIComponent(category.name)}`}>{category.name}</Link>
                </li>
              ))}
              <li>
                <Link to="/categories">View all categories</Link>
              </li>
            </ul>
          </div>

          <div className="col-lg-3">
            <h3 className="footer-heading">Get in Touch</h3>
            <ul className="footer-contact">
              <li>
                <MapPin size={17} aria-hidden="true" />
                <span>
                  {settings.address}, {settings.city}, {settings.state} – {settings.postalCode},{' '}
                  {settings.country}
                </span>
              </li>
              <li>
                <Phone size={17} aria-hidden="true" />
                <a href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a>
              </li>
              <li>
                <Mail size={17} aria-hidden="true" />
                <a href={`mailto:${settings.email}`}>{settings.email}</a>
              </li>
              <li>
                <Clock size={17} aria-hidden="true" />
                <span>
                  {settings.hours}
                  <br />
                  {settings.supportHours}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {year} {settings.legalName}. All rights reserved. · GSTIN: {settings.gstin}
          </p>
          <div className="footer-bottom__links">
            <Link to="/terms">Terms &amp; Conditions</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/rental-policy">Rental Policy</Link>
            <Link to="/cancellation-policy">Cancellation Policy</Link>
            <Link to="/admin/login">Admin Portal</Link>
          </div>
        </div>
        <p className="footer-disclaimer">
          Payments on this website run as a local browser simulation. No real money is transferred. Account and
          booking records are stored in this browser.
        </p>
      </div>
    </footer>
  );
}
