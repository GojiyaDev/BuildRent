import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, LoaderCircle, Lock, Mail, ShieldCheck } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { isValidEmail } from '../utils/validation';

interface LocationState {
  from?: string;
}

export default function Login() {
  usePageTitle('Customer Login');
  const { user, login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;
  const from = state.from && state.from.startsWith('/') && !state.from.startsWith('/login') ? state.from : '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const validate = () => {
    const next: typeof errors = {};
    if (!email.trim()) next.email = 'Email address is required.';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address, for example name@company.com.';
    if (!password) next.password = 'Password is required.';
    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitting(true);
    try {
      const loggedIn = await login(email, password);
      toast(`Welcome back, ${loggedIn.firstName}. You are signed in.`);
      navigate(from, { replace: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign in failed. Please try again.';
      setErrors({ form: message });
      toast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Customer Sign In"
      title="Welcome back to BuildRent"
      subtitle="Sign in to book machinery, check availability and manage your rentals."
    >
      <form onSubmit={handleSubmit} noValidate className="auth-form">
        {errors.form ? (
          <div className="form-alert form-alert--error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{errors.form}</span>
          </div>
        ) : null}

        <div className="form-field">
          <label className="form-label" htmlFor="login-email">
            Email address <span className="req">*</span>
          </label>
          <div className="input-with-icon">
            <Mail size={17} aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              className={`form-control${errors.email ? ' is-invalid' : ''}`}
              placeholder="name@company.com"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email || errors.form) setErrors((prev) => ({ ...prev, email: undefined, form: undefined }));
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              required
            />
          </div>
          {errors.email ? (
            <span className="field-error" id="login-email-error">
              {errors.email}
            </span>
          ) : null}
        </div>

        <div className="form-field">
          <div className="form-label-row">
            <label className="form-label" htmlFor="login-password">
              Password <span className="req">*</span>
            </label>
            <Link to="/forgot-password" className="text-link">
              Forgot Password?
            </Link>
          </div>
          <div className="password-field">
            <Lock size={17} aria-hidden="true" className="password-field__icon" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className={`form-control${errors.password ? ' is-invalid' : ''}`}
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password || errors.form) {
                  setErrors((prev) => ({ ...prev, password: undefined, form: undefined }));
                }
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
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
          {errors.password ? (
            <span className="field-error" id="login-password-error">
              {errors.password}
            </span>
          ) : null}
        </div>

        <button type="submit" className="btn btn-brand btn-lg w-100" disabled={submitting}>
          {submitting ? (
            <>
              <LoaderCircle size={19} className="spin" aria-hidden="true" /> Signing in…
            </>
          ) : (
            <>
              Sign In <ArrowRight size={19} aria-hidden="true" />
            </>
          )}
        </button>

        <p className="auth-switch">
          New to BuildRent?{' '}
          <Link to="/signup" state={state} className="text-link text-link--strong">
            Create an account
          </Link>
        </p>
      </form>

      <div className="security-note">
        <ShieldCheck size={19} aria-hidden="true" />
        <p>
          <strong>Security note:</strong> Accounts on this website are handled in your browser for this
          frontend-only implementation. Passwords are stored as one-way hashes. Use a unique password that you do
          not use for banking or email.
        </p>
      </div>
    </AuthLayout>
  );
}
