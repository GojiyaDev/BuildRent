import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  RefreshCcw,
  ShieldCheck,
  Tags,
  Truck,
  Users,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from '../context/ConfirmContext';
import { useToast } from '../context/ToastContext';
import { resetAllData } from '../services/storageService';
import { initials } from '../utils/format';

const ADMIN_LINKS = [
  { label: 'Dashboard', to: '/admin', end: true, icon: LayoutDashboard },
  { label: 'Machines', to: '/admin/machines', end: false, icon: Truck },
  { label: 'Categories', to: '/admin/categories', end: false, icon: Tags },
  { label: 'Bookings', to: '/admin/bookings', end: false, icon: CalendarCheck },
  { label: 'Customers', to: '/admin/customers', end: false, icon: Users },
  { label: 'Inquiries', to: '/admin/inquiries', end: false, icon: MessageSquare },
];

export default function AdminLayout() {
  const { admin, adminLogout } = useAuth();
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  if (!admin) return null;

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Log out of the admin console?',
      message: 'You will need to enter your administrator credentials again to manage the platform.',
      confirmLabel: 'Log Out',
      cancelLabel: 'Stay Signed In',
      tone: 'primary',
    });
    if (!ok) return;
    adminLogout();
    toast('You have been logged out of the admin console.', 'info');
    navigate('/admin/login');
  };

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset demo data?',
      message:
        'This deletes all machines, categories, bookings, payments, customers and inquiries in this browser. The original demo data loads again after the page reloads.',
      confirmLabel: 'Reset Data',
      cancelLabel: 'Cancel',
      tone: 'danger',
    });
    if (!ok) return;
    resetAllData();
  };

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar no-print${sidebarOpen ? ' is-open' : ''}`} aria-label="Admin navigation">
        <div className="admin-sidebar__brand">
          <Logo />
          <span className="admin-sidebar__tag">Admin Console</span>
        </div>
        <nav className="admin-nav">
          <span className="admin-nav__label">Manage</span>
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `admin-nav__link${isActive ? ' is-active' : ''}`}
              >
                <Icon size={18} aria-hidden="true" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="admin-sidebar__foot">
          <div className="admin-sidebar__user">
            <span className="avatar avatar--sm">{initials(admin.name)}</span>
            <div>
              <strong>{admin.name}</strong>
              <span>Administrator</span>
            </div>
          </div>
          <p className="admin-sidebar__note">
            <ShieldCheck size={15} aria-hidden="true" /> Admin access is separate from customer accounts.
          </p>
        </div>
      </aside>

      {sidebarOpen ? (
        <button
          type="button"
          className="admin-overlay"
          aria-label="Close admin navigation"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <div className="admin-main">
        <header className="admin-topbar no-print">
          <div className="admin-topbar__left">
            <button
              type="button"
              className="icon-btn admin-menu-btn"
              aria-label={sidebarOpen ? 'Close admin navigation' : 'Open admin navigation'}
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((open) => !open)}
            >
              {sidebarOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
            </button>
            <div>
              <span className="admin-topbar__eyebrow">BuildRent Operations</span>
              <strong>Welcome back, {admin.name.split(' ')[0]}</strong>
            </div>
          </div>
          <div className="admin-topbar__right">
            <a href="/" target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
              <ExternalLink size={15} aria-hidden="true" /> View Website
            </a>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
              <RefreshCcw size={15} aria-hidden="true" /> Reset Demo
            </button>
            <button type="button" className="btn btn-outline-ink btn-sm" onClick={handleLogout}>
              <LogOut size={15} aria-hidden="true" /> Logout
            </button>
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
