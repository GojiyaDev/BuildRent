import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { accountExists, resetPassword } from '../services/authService';
import {
  PASSWORD_RULES,
  getPasswordChecks,
  isValidEmail,
  isValidPassword,
} from '../utils/validation';

type Step = 'email' | 'reset' | 'done';

export default function ForgotPassword() {
  usePageTitle('Forgot Password');
  const { toast } = useToast();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirm?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const checks = getPasswordChecks(newPassword);

  const handleEmailSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Enter your registered email address.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address, for example name@company.com.');
      return;
    }
    if (!accountExists(email)) {
      setError('No registered customer account was found with this email address.');
      return;
    }
    setVerifiedEmail(email.trim().toLowerCase());
    setStep('reset');
  };

  const handleResetSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: typeof fieldErrors = {};
    if (!isValidPassword(newPassword)) nextErrors.password = 'Your new password must meet all five requirements.';
    if (!confirmPassword) nextErrors.confirm = 'Confirm your new password.';
    else if (confirmPassword !== newPassword) nextErrors.confirm = 'Passwords do not match.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitting(true);
    try {
      await resetPassword(verifiedEmail, newPassword);
      setStep('done');
      setNewPassword('');
      setConfirmPassword('');
      toast('Your password has been updated. You can sign in now.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The password could not be updated. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const titles: Record<Step, { eyebrow: string; title: string; subtitle: string }> = {
    email: {
      eyebrow: 'Account Recovery',
      title: 'Forgot your password?',
      subtitle: 'Enter the email address linked to your BuildRent account to start a local password reset.',
    },
    reset: {
      eyebrow: 'Set a New Password',
      title: 'Choose a new password',
      subtitle: 'Your registered email is verified in this browser. Set a strong new password below.',
    },
    done: {
      eyebrow: 'Password Updated',
      title: 'Your password has been changed',
      subtitle: 'Use your new password to sign in to your BuildRent account.',
    },
  };

  return (
    <AuthLayout {...titles[step]}>
      {step === 'email' ? (
        <form onSubmit={handleEmailSubmit} noValidate className="auth-form">
          {error ? (
            <div className="form-alert form-alert--error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}
          <div className="form-field">
            <label className="form-label" htmlFor="forgot-email">
              Registered email address <span className="req">*</span>
            </label>
            <div className="input-with-icon">
              <Mail size={17} aria-hidden="true" />
              <input
                id="forgot-email"
                type="email"
                className={`form-control${error ? ' is-invalid' : ''}`}
                placeholder="name@company.com"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError('');
                }}
                aria-invalid={Boolean(error)}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-brand btn-lg w-100">
            Continue <ArrowRight size={19} aria-hidden="true" />
          </button>
          <p className="auth-switch">
            Remembered it?{' '}
            <Link to="/login" className="text-link text-link--strong">
              Back to Sign In
            </Link>
          </p>
        </form>
      ) : null}

      {step === 'reset' ? (
        <form onSubmit={handleResetSubmit} noValidate className="auth-form">
          <div className="info-panel">
            <Mail size={18} aria-hidden="true" />
            <p>
              Resetting the password for <strong>{verifiedEmail}</strong>. No email or SMS will be sent. This
              local process checks the account saved in this browser and updates it here only.
            </p>
          </div>
          {error ? (
            <div className="form-alert form-alert--error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}
          <div className="form-field">
            <label className="form-label" htmlFor="reset-password">
              New password <span className="req">*</span>
            </label>
            <div className="password-field">
              <Lock size={17} aria-hidden="true" className="password-field__icon" />
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                className={`form-control${fieldErrors.password ? ' is-invalid' : ''}`}
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  setError('');
                }}
                aria-invalid={Boolean(fieldErrors.password)}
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
            {fieldErrors.password ? <span className="field-error">{fieldErrors.password}</span> : null}
          </div>
          <div className="password-rules" aria-label="Password requirements">
            {PASSWORD_RULES.map((rule, index) => {
              const key = ['length', 'upper', 'lower', 'digit', 'special'][index] as keyof typeof checks;
              return (
                <span key={rule} className={checks[key] ? 'is-met' : ''}>
                  <Check size={13} aria-hidden="true" /> {rule}
                </span>
              );
            })}
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="reset-confirm">
              Confirm new password <span className="req">*</span>
            </label>
            <div className="password-field password-field--plain">
              <input
                id="reset-confirm"
                type={showPassword ? 'text' : 'password'}
                className={`form-control${fieldErrors.confirm ? ' is-invalid' : ''}`}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, confirm: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.confirm)}
              />
            </div>
            {fieldErrors.confirm ? <span className="field-error">{fieldErrors.confirm}</span> : null}
          </div>
          <button type="submit" className="btn btn-brand btn-lg w-100" disabled={submitting}>
            {submitting ? (
              <>
                <LoaderCircle size={19} className="spin" aria-hidden="true" /> Updating password…
              </>
            ) : (
              <>
                Update Password <ArrowRight size={19} aria-hidden="true" />
              </>
            )}
          </button>
          <button
            type="button"
            className="btn btn-ghost w-100"
            onClick={() => {
              setStep('email');
              setError('');
              setFieldErrors({});
            }}
          >
            <ArrowLeft size={16} aria-hidden="true" /> Use a different email
          </button>
        </form>
      ) : null}

      {step === 'done' ? (
        <div className="auth-success">
          <span className="auth-success__icon" aria-hidden="true">
            <CheckCircle2 size={34} />
          </span>
          <p>
            The password for <strong>{verifiedEmail}</strong> was updated in this browser. Sign in with your new
            password to continue.
          </p>
          <Link to="/login" className="btn btn-brand btn-lg w-100">
            Go to Sign In <ArrowRight size={19} aria-hidden="true" />
          </Link>
          <Link to="/" className="btn btn-ghost w-100">
            Back to Home
          </Link>
        </div>
      ) : null}

      <div className="security-note">
        <ShieldCheck size={19} aria-hidden="true" />
        <p>
          <strong>How this works:</strong> BuildRent runs without a backend server here, so no real reset email is
          sent. The new password is hashed and saved only in this browser.
        </p>
      </div>
    </AuthLayout>
  );
}
