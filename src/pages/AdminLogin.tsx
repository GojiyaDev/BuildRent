import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { isValidEmail } from '../utils/validation';

interface LocationState {
  from?: string;
}

export default function AdminLogin() {
  usePageTitle('Admin Login');
  const { admin, adminLogin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;
  const from = state.from && state.from.startsWith('/admin') && state.from !== '/admin/login' ? state.from : '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (admin) return <Navigate to={from} replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!email.trim() || !isValidEmail(email)) {
      setError('Enter a valid administrator email address.');
      return;
    }
    if (!password) {
      setError('Enter your administrator password.');
      return;
    }
    setSubmitting(true);
    try {
      const loggedIn = await adminLogin(email, password);
      toast(`Welcome back, ${loggedIn.name}.`);
      navigate(from, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Admin sign in failed. Please try again.';
      setError(message);
      toast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login">
      <aside className="admin-login__aside">
        <div className="admin-login__overlay" aria-hidden="true" />
        <div className="admin-login__aside-inner">
          <Link to="/" aria-label="BuildRent home">
            <Logo />
          </Link>
          <div>
            <span className="eyebrow eyebrow--on-dark">Operations Console</span>
            <h1>Run the fleet. Support every customer.</h1>
            <p>Manage machines, rental bookings, payments, customers and inquiries from one secure admin area.</p>
            <ul>
              <li>
                <ShieldCheck size={18} aria-hidden="true" /> Separate access for administrators
              </li>
              <li>
                <ShieldCheck size={18} aria-hidden="true" /> Live fleet and revenue overview
              </li>
              <li>
                <ShieldCheck size={18} aria-hidden="true" /> Invoice and booking records in one place
              </li>
            </ul>
          </div>
          <span className="admin-login__note">BuildRent Equipment Solutions · Admin Console</span>
        </div>
      </aside>

      <main className="admin-login__main">
        <div className="admin-login__top">
          <Link to="/" className="back-link">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Main Website
          </Link>
        </div>
        <form className="admin-login__card" onSubmit={handleSubmit} noValidate>
          <span className="eyebrow">Administrator Access</span>
          <h2>Admin Sign In</h2>
          <p className="admin-login__subtitle">
            This area is for BuildRent operations staff. Customer accounts cannot access admin pages.
          </p>

          {error ? (
            <div className="form-alert form-alert--error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="form-field">
            <label className="form-label" htmlFor="admin-email">
              Administrator email <span className="req">*</span>
            </label>
            <div className="input-with-icon">
              <Mail size={17} aria-hidden="true" />
              <input
                id="admin-email"
                type="email"
                className="form-control"
                placeholder="admin@buildrent.in"
                autoComplete="username"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError('');
                }}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="admin-password">
              Password <span className="req">*</span>
            </label>
            <div className="password-field">
              <Lock size={17} aria-hidden="true" className="password-field__icon" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError('');
                }}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((show) => !show)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-brand btn-lg w-100" disabled={submitting}>
            {submitting ? (
              <>
                <LoaderCircle size={19} className="spin" aria-hidden="true" /> Signing in…
              </>
            ) : (
              <>
                Sign In to Admin Console <ArrowRight size={19} aria-hidden="true" />
              </>
            )}
          </button>

          <div className="security-note">
            <ShieldCheck size={19} aria-hidden="true" />
            <p>
              <strong>Security note:</strong> Administrator sign-in is handled in this browser for the
              frontend-only implementation. Use it on trusted devices only. Customer credentials do not work here.
            </p>
          </div>
        </form>
        <p className="admin-login__copy">© {new Date().getFullYear()} BuildRent Equipment Solutions Pvt. Ltd.</p>
      </main>
    </div>
  );
}
