import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  ChevronDown,
  Clock,
  Heart,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Phone,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from '../context/ConfirmContext';
import { useToast } from '../context/ToastContext';
import { getSettings } from '../services/settingsService';
import { initials } from '../utils/format';
import Logo from './Logo';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Machinery', to: '/machinery' },
  { label: 'Categories', to: '/categories' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
  { label: 'My Bookings', to: '/my-bookings' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const settings = getSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Sign out of your account?',
      message: 'You will need to sign in again to see your bookings or continue a rental.',
      confirmLabel: 'Sign Out',
      cancelLabel: 'Stay Signed In',
      tone: 'primary',
    });
    if (!ok) return;
    logout();
    setMenuOpen(false);
    setMobileOpen(false);
    toast('You have been signed out.', 'info');
    navigate('/');
  };

  const fullName = user ? `${user.firstName} ${user.lastName}` : '';
  const linkClass = ({ isActive }: { isActive: boolean }) => `nav-link-custom${isActive ? ' is-active' : ''}`;

  return (
    <>
      <div className="topbar no-print">
        <div className="container topbar__inner">
          <span className="topbar__item">
            <MapPin size={14} aria-hidden="true" /> Serving Pune, Mumbai, Nashik, Nagpur, Bengaluru, Hyderabad and 10+ cities
          </span>
          <span className="topbar__contacts">
            <span className="topbar__item">
              <Clock size={14} aria-hidden="true" /> Mon–Sat: 8:00 AM – 7:00 PM
            </span>
            <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="topbar__item">
              <Phone size={14} aria-hidden="true" /> {settings.phone}
            </a>
            <a href={`mailto:${settings.email}`} className="topbar__item">
              <Mail size={14} aria-hidden="true" /> {settings.email}
            </a>
          </span>
        </div>
      </div>

      <header className="site-header no-print">
        <div className="container site-header__inner">
          <Link to="/" className="site-header__brand" aria-label="BuildRent Equipment Solutions home">
            <Logo />
          </Link>

          <nav className="desktop-nav" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === '/'} className={linkClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions header-actions__desktop">
            <Link to="/booking" className="btn btn-brand btn-sm">
              <CalendarDays size={16} aria-hidden="true" /> Book Equipment
            </Link>
            {user ? (
              <div className="user-menu" ref={menuRef}>
                <button
                  type="button"
                  className="user-menu__trigger"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                >
                  <span className="avatar avatar--sm">{initials(fullName)}</span>
                  <span className="user-menu__name">{user.firstName}</span>
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
                {menuOpen ? (
                  <div className="user-menu__panel" role="menu">
                    <div className="user-menu__header">
                      <strong>{fullName}</strong>
                      <span>{user.email}</span>
                    </div>
                    <Link to="/profile" className="user-menu__item" role="menuitem">
                      <UserRound size={16} aria-hidden="true" /> Profile
                    </Link>
                    <Link to="/favorites" className="user-menu__item" role="menuitem">
                      <Heart size={16} aria-hidden="true" /> Saved Machines
                    </Link>
                    <Link to="/my-bookings" className="user-menu__item" role="menuitem">
                      <CalendarDays size={16} aria-hidden="true" /> My Bookings
                    </Link>
                    <button type="button" className="user-menu__item" onClick={handleLogout} role="menuitem">
                      <LogOut size={16} aria-hidden="true" /> Logout
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <Link to="/login" className="btn btn-outline-light-soft btn-sm">
                Login / Sign Up
              </Link>
            )}
          </div>

          <button
            type="button"
            className="nav-toggle"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
          </button>
        </div>

        {mobileOpen ? (
          <div className="mobile-menu" id="mobile-menu">
            <div className="container">
              <nav className="mobile-menu__links" aria-label="Mobile navigation">
                {NAV_LINKS.map((link) => (
                  <NavLink key={link.to} to={link.to} end={link.to === '/'} className={linkClass}>
                    {link.label}
                  </NavLink>
                ))}
              </nav>
              <div className="mobile-menu__actions">
                <Link to="/booking" className="btn btn-brand w-100">
                  <CalendarDays size={17} aria-hidden="true" /> Book Equipment
                </Link>
                {user ? (
                  <>
                    <div className="mobile-menu__user">
                      <span className="avatar avatar--sm">{initials(fullName)}</span>
                      <div>
                        <strong>{fullName}</strong>
                        <span>{user.email}</span>
                      </div>
                    </div>
                    <div className="mobile-menu__row">
                      <Link to="/profile" className="btn btn-outline-light-soft">
                        Profile
                      </Link>
                      <Link to="/favorites" className="btn btn-outline-light-soft">
                        Saved Machines
                      </Link>
                      <Link to="/my-bookings" className="btn btn-outline-light-soft">
                        My Bookings
                      </Link>
                    </div>
                    <button type="button" className="btn btn-outline-light-soft w-100" onClick={handleLogout}>
                      <LogOut size={16} aria-hidden="true" /> Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" className="btn btn-outline-light-soft w-100">
                      Login
                    </Link>
                    <Link to="/signup" className="btn btn-outline-light-soft w-100">
                      Create an Account
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}
