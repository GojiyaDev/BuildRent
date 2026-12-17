import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, LoaderCircle, Lock, ShieldCheck } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { INDIAN_STATES } from '../data/constants';
import {
  PASSWORD_RULES,
  getPasswordChecks,
  isValidEmail,
  isValidMobile,
  isValidPassword,
  isValidPostalCode,
} from '../utils/validation';

interface LocationState {
  from?: string;
}

interface SignupForm {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  companyName: string;
  password: string;
  confirmPassword: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  agree: boolean;
}

type SignupErrors = Partial<Record<keyof SignupForm | 'form', string>>;

const INITIAL_FORM: SignupForm = {
  firstName: '',
  lastName: '',
  email: '',
  mobile: '',
  companyName: '',
  password: '',
  confirmPassword: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  agree: false,
};

export default function Signup() {
  usePageTitle('Create an Account');
  const { user, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;
  const from = state.from && state.from.startsWith('/') && !state.from.startsWith('/signup') ? state.from : '/';

  const [form, setForm] = useState<SignupForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const checks = getPasswordChecks(form.password);

  const setField = <K extends keyof SignupForm>(key: K, value: SignupForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key] || errors.form) setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  };

  const validate = (): SignupErrors => {
    const next: SignupErrors = {};
    if (form.firstName.trim().length < 2) next.firstName = 'Enter your first name (at least 2 characters).';
    if (form.lastName.trim().length < 2) next.lastName = 'Enter your last name (at least 2 characters).';
    if (!form.email.trim()) next.email = 'Email address is required.';
    else if (!isValidEmail(form.email)) next.email = 'Enter a valid email address, for example name@company.com.';
    if (!form.mobile.trim()) next.mobile = 'Mobile number is required.';
    else if (!isValidMobile(form.mobile)) next.mobile = 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    if (!form.password) next.password = 'Create a password.';
    else if (!isValidPassword(form.password)) next.password = 'Your password must meet all five requirements listed below.';
    if (!form.confirmPassword) next.confirmPassword = 'Confirm your password.';
    else if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match.';
    if (form.address.trim().length < 10) next.address = 'Enter your full address (at least 10 characters).';
    if (form.city.trim().length < 2) next.city = 'Enter your city.';
    if (!form.state) next.state = 'Select your state.';
    if (!isValidPostalCode(form.postalCode)) next.postalCode = 'Enter a valid 6-digit postal code.';
    if (form.country.trim().length < 2) next.country = 'Enter your country.';
    if (!form.agree) next.agree = 'Please accept the Terms & Conditions and Privacy Policy.';
    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstKey = Object.keys(nextErrors)[0];
      document.getElementById(firstKey === 'agree' ? 'signup-agree' : `signup-${firstKey}`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const created = await register({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        mobile: form.mobile,
        companyName: form.companyName,
        password: form.password,
        address: form.address,
        city: form.city,
        state: form.state,
        postalCode: form.postalCode,
        country: form.country,
      });
      toast(`Welcome to BuildRent, ${created.firstName}. Your account is ready.`);
      navigate(from, { replace: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Registration failed. Please try again.';
      if (message.toLowerCase().includes('already exists')) {
        setErrors({ email: message, form: 'Please sign in with this email or use a different email address.' });
      } else {
        setErrors({ form: message });
      }
      toast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="New Customer"
      title="Create your BuildRent account"
      subtitle="Register once to book equipment, track rentals and access every invoice."
    >
      <form onSubmit={handleSubmit} noValidate className="auth-form auth-form--signup">
        {errors.form ? (
          <div className="form-alert form-alert--error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{errors.form}</span>
          </div>
        ) : null}

        <h2 className="form-section-title">Personal details</h2>
        <div className="row g-3">
          <div className="col-sm-6">
            <label className="form-label" htmlFor="signup-firstName">
              First name <span className="req">*</span>
            </label>
            <input
              id="signup-firstName"
              className={`form-control${errors.firstName ? ' is-invalid' : ''}`}
              autoComplete="given-name"
              value={form.firstName}
              onChange={(event) => setField('firstName', event.target.value)}
              aria-invalid={Boolean(errors.firstName)}
            />
            {errors.firstName ? <span className="field-error">{errors.firstName}</span> : null}
          </div>
          <div className="col-sm-6">
            <label className="form-label" htmlFor="signup-lastName">
              Last name <span className="req">*</span>
            </label>
            <input
              id="signup-lastName"
              className={`form-control${errors.lastName ? ' is-invalid' : ''}`}
              autoComplete="family-name"
              value={form.lastName}
              onChange={(event) => setField('lastName', event.target.value)}
              aria-invalid={Boolean(errors.lastName)}
            />
            {errors.lastName ? <span className="field-error">{errors.lastName}</span> : null}
          </div>
          <div className="col-sm-6">
            <label className="form-label" htmlFor="signup-email">
              Email address <span className="req">*</span>
            </label>
            <input
              id="signup-email"
              type="email"
              className={`form-control${errors.email ? ' is-invalid' : ''}`}
              placeholder="name@company.com"
              autoComplete="email"
              value={form.email}
              onChange={(event) => setField('email', event.target.value)}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email ? <span className="field-error">{errors.email}</span> : null}
          </div>
          <div className="col-sm-6">
            <label className="form-label" htmlFor="signup-mobile">
              Mobile number <span className="req">*</span>
            </label>
            <input
              id="signup-mobile"
              type="tel"
              inputMode="numeric"
              className={`form-control${errors.mobile ? ' is-invalid' : ''}`}
              placeholder="10-digit mobile number"
              autoComplete="tel-national"
              value={form.mobile}
              onChange={(event) => setField('mobile', event.target.value)}
              aria-invalid={Boolean(errors.mobile)}
            />
            {errors.mobile ? <span className="field-error">{errors.mobile}</span> : null}
          </div>
          <div className="col-12">
            <label className="form-label" htmlFor="signup-companyName">
              Company name <span className="optional">(optional)</span>
            </label>
            <input
              id="signup-companyName"
              className="form-control"
              placeholder="Your firm or company"
              autoComplete="organization"
              value={form.companyName}
              onChange={(event) => setField('companyName', event.target.value)}
            />
          </div>
        </div>

        <h2 className="form-section-title">Account security</h2>
        <div className="row g-3">
          <div className="col-sm-6">
            <label className="form-label" htmlFor="signup-password">
              Password <span className="req">*</span>
            </label>
            <div className="password-field">
              <Lock size={17} aria-hidden="true" className="password-field__icon" />
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                className={`form-control${errors.password ? ' is-invalid' : ''}`}
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => setField('password', event.target.value)}
                aria-invalid={Boolean(errors.password)}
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
            {errors.password ? <span className="field-error">{errors.password}</span> : null}
          </div>
          <div className="col-sm-6">
            <label className="form-label" htmlFor="signup-confirmPassword">
              Confirm password <span className="req">*</span>
            </label>
            <div className="password-field password-field--plain">
              <input
                id="signup-confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                className={`form-control${errors.confirmPassword ? ' is-invalid' : ''}`}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(event) => setField('confirmPassword', event.target.value)}
                aria-invalid={Boolean(errors.confirmPassword)}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirm((show) => !show)}
                aria-label={showConfirm ? 'Hide password confirmation' : 'Show password confirmation'}
                aria-pressed={showConfirm}
              >
                {showConfirm ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            {errors.confirmPassword ? <span className="field-error">{errors.confirmPassword}</span> : null}
          </div>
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

        <h2 className="form-section-title">Billing address</h2>
        <div className="row g-3">
          <div className="col-12">
            <label className="form-label" htmlFor="signup-address">
              Address <span className="req">*</span>
            </label>
            <textarea
              id="signup-address"
              className={`form-control${errors.address ? ' is-invalid' : ''}`}
              rows={2}
              placeholder="Building, street, area"
              autoComplete="street-address"
              value={form.address}
              onChange={(event) => setField('address', event.target.value)}
              aria-invalid={Boolean(errors.address)}
            />
            {errors.address ? <span className="field-error">{errors.address}</span> : null}
          </div>
          <div className="col-sm-6">
            <label className="form-label" htmlFor="signup-city">
              City <span className="req">*</span>
            </label>
            <input
              id="signup-city"
              className={`form-control${errors.city ? ' is-invalid' : ''}`}
              autoComplete="address-level2"
              value={form.city}
              onChange={(event) => setField('city', event.target.value)}
              aria-invalid={Boolean(errors.city)}
            />
            {errors.city ? <span className="field-error">{errors.city}</span> : null}
          </div>
          <div className="col-sm-6">
            <label className="form-label" htmlFor="signup-state">
              State <span className="req">*</span>
            </label>
            <select
              id="signup-state"
              className={`form-select${errors.state ? ' is-invalid' : ''}`}
              autoComplete="address-level1"
              value={form.state}
              onChange={(event) => setField('state', event.target.value)}
              aria-invalid={Boolean(errors.state)}
            >
              <option value="">Select state</option>
              {INDIAN_STATES.map((stateName) => (
                <option key={stateName} value={stateName}>
                  {stateName}
                </option>
              ))}
            </select>
            {errors.state ? <span className="field-error">{errors.state}</span> : null}
          </div>
          <div className="col-sm-6">
            <label className="form-label" htmlFor="signup-postalCode">
              Postal code <span className="req">*</span>
            </label>
            <input
              id="signup-postalCode"
              inputMode="numeric"
              className={`form-control${errors.postalCode ? ' is-invalid' : ''}`}
              placeholder="6-digit PIN code"
              autoComplete="postal-code"
              value={form.postalCode}
              onChange={(event) => setField('postalCode', event.target.value.replace(/\D/g, '').slice(0, 6))}
              aria-invalid={Boolean(errors.postalCode)}
            />
            {errors.postalCode ? <span className="field-error">{errors.postalCode}</span> : null}
          </div>
          <div className="col-sm-6">
            <label className="form-label" htmlFor="signup-country">
              Country <span className="req">*</span>
            </label>
            <input
              id="signup-country"
              className={`form-control${errors.country ? ' is-invalid' : ''}`}
              autoComplete="country-name"
              value={form.country}
              onChange={(event) => setField('country', event.target.value)}
              aria-invalid={Boolean(errors.country)}
            />
            {errors.country ? <span className="field-error">{errors.country}</span> : null}
          </div>
        </div>

        <div className="terms-check">
          <input
            id="signup-agree"
            type="checkbox"
            className={`form-check-input${errors.agree ? ' is-invalid' : ''}`}
            checked={form.agree}
            onChange={(event) => setField('agree', event.target.checked)}
            aria-invalid={Boolean(errors.agree)}
          />
          <label htmlFor="signup-agree">
            I agree to the{' '}
            <Link to="/terms" target="_blank" rel="noopener noreferrer" className="text-link">
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="text-link">
              Privacy Policy
            </Link>
            , and I confirm that the details above are correct.
          </label>
        </div>
        {errors.agree ? <span className="field-error">{errors.agree}</span> : null}

        <button type="submit" className="btn btn-brand btn-lg w-100" disabled={submitting}>
          {submitting ? (
            <>
              <LoaderCircle size={19} className="spin" aria-hidden="true" /> Creating your account…
            </>
          ) : (
            <>
              Create Account <ArrowRight size={19} aria-hidden="true" />
            </>
          )}
        </button>

        <p className="auth-switch">
          Already have an account?{' '}
          <Link to="/login" state={state} className="text-link text-link--strong">
            Sign in
          </Link>
        </p>
      </form>

      <div className="security-note">
        <ShieldCheck size={19} aria-hidden="true" />
        <p>
          <strong>Security note:</strong> This registration runs in your browser for the frontend-only version of
          BuildRent. Passwords are stored as one-way hashes, but client-side accounts are not a substitute for a
          secured server. Do not reuse a banking or email password.
        </p>
      </div>
    </AuthLayout>
  );
}
