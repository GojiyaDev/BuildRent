import { useMemo, useState, type FormEvent } from 'react';
import { assetUrl } from '../utils/asset';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import PageHero from '../components/PageHero';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  changePassword,
  updateProfile,
  type ProfileInput,
} from '../services/authService';
import { getBookingsForCustomer } from '../services/bookingService';
import { INDIAN_STATES } from '../data/constants';
import { formatDate, formatINR, initials } from '../utils/format';
import {
  PASSWORD_RULES,
  getPasswordChecks,
  isValidMobile,
  isValidPostalCode,
} from '../utils/validation';

function toProfileForm(user: {
  firstName: string;
  lastName: string;
  mobile: string;
  companyName: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}): ProfileInput {
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    mobile: user.mobile,
    companyName: user.companyName,
    address: user.address,
    city: user.city,
    state: user.state,
    postalCode: user.postalCode,
    country: user.country || 'India',
  };
}

export default function Profile() {
  usePageTitle('My Profile');
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const userId = user?.id ?? '';
  const bookings = useMemo(() => (userId ? getBookingsForCustomer(userId) : []), [userId]);

  const [form, setForm] = useState<ProfileInput>(() => (user ? toProfileForm(user) : {
    firstName: '', lastName: '', mobile: '', companyName: '', address: '', city: '', state: '', postalCode: '', country: 'India',
  }));
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileMessage, setProfileMessage] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [changingPassword, setChangingPassword] = useState(false);

  const checks = getPasswordChecks(newPassword);

  if (!user) return null;

  const fullName = `${user.firstName} ${user.lastName}`.trim();
  const totalPaid = bookings.reduce((sum, b) => sum + (b.status === 'Cancelled' ? 0 : b.amountPaid), 0);
  const recentBookings = bookings.slice(0, 5);

  const updateField = (key: keyof ProfileInput, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (profileErrors[key] || profileMessage) {
      setProfileErrors((prev) => ({ ...prev, [key]: '' }));
      setProfileMessage('');
    }
  };

  const startEditing = () => {
    setForm(toProfileForm(user));
    setProfileErrors({});
    setProfileMessage('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setForm(toProfileForm(user));
    setProfileErrors({});
    setProfileMessage('');
    setEditing(false);
  };

  const handleProfileSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.firstName.trim().length < 2) next.firstName = 'Enter your first name (at least 2 characters).';
    if (form.lastName.trim().length < 2) next.lastName = 'Enter your last name (at least 2 characters).';
    if (!isValidMobile(form.mobile)) next.mobile = 'Enter a valid 10-digit mobile number.';
    if (form.address.trim().length < 10) next.address = 'Enter your full address (at least 10 characters).';
    if (form.city.trim().length < 2) next.city = 'Enter your city.';
    if (form.state.trim().length < 2) next.state = 'Select or enter your state.';
    if (!isValidPostalCode(form.postalCode)) next.postalCode = 'Enter a valid 6-digit postal code.';
    if (form.country.trim().length < 2) next.country = 'Enter your country.';
    setProfileErrors(next);
    if (Object.keys(next).length > 0) {
      setProfileMessage('Please fix the highlighted profile fields.');
      return;
    }
    setSaving(true);
    setProfileMessage('');
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      const updated = updateProfile(user.id, form);
      refreshUser();
      setForm(toProfileForm(updated));
      setEditing(false);
      toast('Your profile has been updated.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Your profile could not be saved. Please try again.';
      setProfileMessage(message);
      toast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!currentPassword) next.current = 'Enter your current password.';
    if (!newPassword) next.new = 'Enter a new password.';
    else if (!Object.values(checks).every(Boolean)) next.new = 'Your new password must meet all five requirements.';
    if (!confirmPassword) next.confirm = 'Confirm your new password.';
    else if (confirmPassword !== newPassword) next.confirm = 'The new passwords do not match.';
    setPasswordErrors(next);
    if (Object.keys(next).length > 0) return;
    setChangingPassword(true);
    try {
      await changePassword(user.id, currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordErrors({});
      toast('Your password has been changed successfully.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Your password could not be changed.';
      if (message.toLowerCase().includes('current password')) setPasswordErrors({ current: message });
      else setPasswordErrors({ new: message });
      toast(message, 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Customer Account"
        title="My Profile"
        subtitle="Keep your contact and billing details current so bookings, invoices and delivery updates reach you without delay."
      >
        <div className="page-hero__actions">
          <Link to="/my-bookings" className="btn btn-brand">
            My Bookings
          </Link>
        </div>
      </PageHero>

      <section className="section section--tight">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-8">
              <div className="booking-card">
                <div className="booking-card__head">
                  <div>
                    <span className="eyebrow">Personal &amp; Billing Information</span>
                    <h2>Profile details</h2>
                  </div>
                  {!editing ? (
                    <button type="button" className="btn btn-outline-ink btn-sm" onClick={startEditing}>
                      <Pencil size={15} aria-hidden="true" /> Edit Profile
                    </button>
                  ) : null}
                </div>

                {profileMessage ? (
                  <div className="form-alert form-alert--error" role="alert">
                    <AlertCircle size={18} aria-hidden="true" /> <span>{profileMessage}</span>
                  </div>
                ) : null}

                {!editing ? (
                  <>
                    <div className="profile-identity">
                      <span className="avatar avatar--lg">{initials(fullName)}</span>
                      <div>
                        <h3>{fullName}</h3>
                        <p>{user.companyName || 'Individual customer'}</p>
                        <div className="profile-identity__meta">
                          <span>
                            <Mail size={15} aria-hidden="true" /> {user.email}
                          </span>
                          <span>
                            <Phone size={15} aria-hidden="true" /> +91 {user.mobile}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="profile-grid">
                      <div className="profile-block">
                        <h4>
                          <UserRound size={17} aria-hidden="true" /> Personal information
                        </h4>
                        <dl>
                          <div>
                            <dt>First name</dt>
                            <dd>{user.firstName}</dd>
                          </div>
                          <div>
                            <dt>Last name</dt>
                            <dd>{user.lastName}</dd>
                          </div>
                          <div>
                            <dt>Email address</dt>
                            <dd>{user.email}</dd>
                          </div>
                          <div>
                            <dt>Mobile number</dt>
                            <dd>+91 {user.mobile}</dd>
                          </div>
                        </dl>
                      </div>
                      <div className="profile-block">
                        <h4>
                          <Building2 size={17} aria-hidden="true" /> Company information
                        </h4>
                        <dl>
                          <div>
                            <dt>Company name</dt>
                            <dd>{user.companyName || 'Not provided'}</dd>
                          </div>
                          <div>
                            <dt>Customer since</dt>
                            <dd>{formatDate(user.createdAt, 'long')}</dd>
                          </div>
                          <div>
                            <dt>Account ID</dt>
                            <dd className="mono">{user.id}</dd>
                          </div>
                        </dl>
                      </div>
                      <div className="profile-block profile-block--wide">
                        <h4>
                          <MapPin size={17} aria-hidden="true" /> Billing address
                        </h4>
                        <p className="profile-address">
                          {user.address}
                          <br />
                          {user.city}, {user.state} – {user.postalCode}
                          <br />
                          {user.country}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <form onSubmit={handleProfileSubmit} noValidate>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="profile-firstName">
                          First name <span className="req">*</span>
                        </label>
                        <input
                          id="profile-firstName"
                          className={`form-control${profileErrors.firstName ? ' is-invalid' : ''}`}
                          value={form.firstName}
                          onChange={(event) => updateField('firstName', event.target.value)}
                        />
                        {profileErrors.firstName ? <span className="field-error">{profileErrors.firstName}</span> : null}
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="profile-lastName">
                          Last name <span className="req">*</span>
                        </label>
                        <input
                          id="profile-lastName"
                          className={`form-control${profileErrors.lastName ? ' is-invalid' : ''}`}
                          value={form.lastName}
                          onChange={(event) => updateField('lastName', event.target.value)}
                        />
                        {profileErrors.lastName ? <span className="field-error">{profileErrors.lastName}</span> : null}
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="profile-email">
                          Email address
                        </label>
                        <input id="profile-email" className="form-control" value={user.email} disabled readOnly />
                        <small className="form-hint">Your sign-in email cannot be changed here.</small>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="profile-mobile">
                          Mobile number <span className="req">*</span>
                        </label>
                        <input
                          id="profile-mobile"
                          type="tel"
                          inputMode="numeric"
                          className={`form-control${profileErrors.mobile ? ' is-invalid' : ''}`}
                          value={form.mobile}
                          onChange={(event) => updateField('mobile', event.target.value)}
                        />
                        {profileErrors.mobile ? <span className="field-error">{profileErrors.mobile}</span> : null}
                      </div>
                      <div className="col-12">
                        <label className="form-label" htmlFor="profile-company">
                          Company name <span className="optional">(optional)</span>
                        </label>
                        <input
                          id="profile-company"
                          className="form-control"
                          value={form.companyName}
                          onChange={(event) => updateField('companyName', event.target.value)}
                        />
                      </div>
                      <div className="col-12">
                        <label className="form-label" htmlFor="profile-address">
                          Billing address <span className="req">*</span>
                        </label>
                        <textarea
                          id="profile-address"
                          rows={2}
                          className={`form-control${profileErrors.address ? ' is-invalid' : ''}`}
                          value={form.address}
                          onChange={(event) => updateField('address', event.target.value)}
                        />
                        {profileErrors.address ? <span className="field-error">{profileErrors.address}</span> : null}
                      </div>
                      <div className="col-md-4">
                        <label className="form-label" htmlFor="profile-city">
                          City <span className="req">*</span>
                        </label>
                        <input
                          id="profile-city"
                          className={`form-control${profileErrors.city ? ' is-invalid' : ''}`}
                          value={form.city}
                          onChange={(event) => updateField('city', event.target.value)}
                        />
                        {profileErrors.city ? <span className="field-error">{profileErrors.city}</span> : null}
                      </div>
                      <div className="col-md-4">
                        <label className="form-label" htmlFor="profile-state">
                          State <span className="req">*</span>
                        </label>
                        <select
                          id="profile-state"
                          className={`form-select${profileErrors.state ? ' is-invalid' : ''}`}
                          value={form.state}
                          onChange={(event) => updateField('state', event.target.value)}
                        >
                          <option value="">Select state</option>
                          {Array.from(new Set([...INDIAN_STATES, form.state].filter(Boolean))).map((stateName) => (
                            <option key={stateName} value={stateName}>
                              {stateName}
                            </option>
                          ))}
                        </select>
                        {profileErrors.state ? <span className="field-error">{profileErrors.state}</span> : null}
                      </div>
                      <div className="col-md-4">
                        <label className="form-label" htmlFor="profile-postal">
                          Postal code <span className="req">*</span>
                        </label>
                        <input
                          id="profile-postal"
                          inputMode="numeric"
                          className={`form-control${profileErrors.postalCode ? ' is-invalid' : ''}`}
                          value={form.postalCode}
                          onChange={(event) => updateField('postalCode', event.target.value.replace(/\D/g, '').slice(0, 6))}
                        />
                        {profileErrors.postalCode ? <span className="field-error">{profileErrors.postalCode}</span> : null}
                      </div>
                      <div className="col-md-4">
                        <label className="form-label" htmlFor="profile-country">
                          Country <span className="req">*</span>
                        </label>
                        <input
                          id="profile-country"
                          className={`form-control${profileErrors.country ? ' is-invalid' : ''}`}
                          value={form.country}
                          onChange={(event) => updateField('country', event.target.value)}
                        />
                        {profileErrors.country ? <span className="field-error">{profileErrors.country}</span> : null}
                      </div>
                    </div>
                    <div className="booking-actions">
                      <button type="button" className="btn btn-ghost" onClick={cancelEditing} disabled={saving}>
                        <X size={17} aria-hidden="true" /> Cancel
                      </button>
                      <button type="submit" className="btn btn-brand" disabled={saving}>
                        {saving ? (
                          <>
                            <LoaderCircle size={17} className="spin" aria-hidden="true" /> Saving…
                          </>
                        ) : (
                          <>
                            <Save size={17} aria-hidden="true" /> Save Changes
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="booking-card">
                <div className="booking-card__head">
                  <div>
                    <span className="eyebrow">Account Security</span>
                    <h2>Change password</h2>
                  </div>
                  <span className="pill-soft">
                    <KeyRound size={13} aria-hidden="true" /> Keep it private
                  </span>
                </div>
                <form onSubmit={handlePasswordSubmit} noValidate>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label" htmlFor="pwd-current">
                        Current password <span className="req">*</span>
                      </label>
                      <input
                        id="pwd-current"
                        type="password"
                        autoComplete="current-password"
                        className={`form-control${passwordErrors.current ? ' is-invalid' : ''}`}
                        value={currentPassword}
                        onChange={(event) => {
                          setCurrentPassword(event.target.value);
                          setPasswordErrors((prev) => ({ ...prev, current: '' }));
                        }}
                      />
                      {passwordErrors.current ? <span className="field-error">{passwordErrors.current}</span> : null}
                    </div>
                    <div className="col-md-4">
                      <label className="form-label" htmlFor="pwd-new">
                        New password <span className="req">*</span>
                      </label>
                      <input
                        id="pwd-new"
                        type="password"
                        autoComplete="new-password"
                        className={`form-control${passwordErrors.new ? ' is-invalid' : ''}`}
                        value={newPassword}
                        onChange={(event) => {
                          setNewPassword(event.target.value);
                          setPasswordErrors((prev) => ({ ...prev, new: '' }));
                        }}
                      />
                      {passwordErrors.new ? <span className="field-error">{passwordErrors.new}</span> : null}
                    </div>
                    <div className="col-md-4">
                      <label className="form-label" htmlFor="pwd-confirm">
                        Confirm new password <span className="req">*</span>
                      </label>
                      <input
                        id="pwd-confirm"
                        type="password"
                        autoComplete="new-password"
                        className={`form-control${passwordErrors.confirm ? ' is-invalid' : ''}`}
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value);
                          setPasswordErrors((prev) => ({ ...prev, confirm: '' }));
                        }}
                      />
                      {passwordErrors.confirm ? <span className="field-error">{passwordErrors.confirm}</span> : null}
                    </div>
                  </div>
                  <div className="password-rules password-rules--inline" aria-label="Password requirements">
                    {PASSWORD_RULES.map((rule, index) => {
                      const key = ['length', 'upper', 'lower', 'digit', 'special'][index] as keyof typeof checks;
                      return (
                        <span key={rule} className={checks[key] ? 'is-met' : ''}>
                          <Check size={13} aria-hidden="true" /> {rule}
                        </span>
                      );
                    })}
                  </div>
                  <div className="booking-actions">
                    <button type="submit" className="btn btn-brand" disabled={changingPassword}>
                      {changingPassword ? (
                        <>
                          <LoaderCircle size={17} className="spin" aria-hidden="true" /> Updating password…
                        </>
                      ) : (
                        <>
                          <KeyRound size={17} aria-hidden="true" /> Update Password
                        </>
                      )}
                    </button>
                  </div>
                </form>
                <div className="security-note">
                  <ShieldCheck size={19} aria-hidden="true" />
                  <p>
                    <strong>Security note:</strong> This account is handled in your browser for the frontend-only
                    implementation. Use a unique password that you do not use for banking or email.
                  </p>
                </div>
              </div>
            </div>

            <div className="col-lg-4">
              <aside className="sticky-summary">
                <div className="booking-side-card profile-summary">
                  <span className="avatar avatar--xl">{initials(fullName)}</span>
                  <h3>{fullName}</h3>
                  <p className="muted-note">{user.companyName || 'Individual customer'}</p>
                  <dl className="side-meta">
                    <div>
                      <dt>
                        <CalendarDays size={14} aria-hidden="true" /> Customer since
                      </dt>
                      <dd>{formatDate(user.createdAt, 'long')}</dd>
                    </div>
                    <div>
                      <dt>Total bookings</dt>
                      <dd>{bookings.length}</dd>
                    </div>
                    <div>
                      <dt>Total paid</dt>
                      <dd>{formatINR(totalPaid)}</dd>
                    </div>
                  </dl>
                </div>

                <div className="booking-side-card">
                  <span className="eyebrow">Booking History</span>
                  <h3>Recent rentals</h3>
                  {recentBookings.length === 0 ? (
                    <p className="muted-note">You have not booked any equipment yet.</p>
                  ) : (
                    <ul className="history-list">
                      {recentBookings.map((booking) => (
                        <li key={booking.id}>
                          <Link to={`/my-bookings/${booking.id}`}>
                            <img src={assetUrl(booking.machine.image)} alt="" />
                            <span>
                              <strong>{booking.machine.name}</strong>
                              <small>
                                {booking.bookingNumber} · {formatDate(booking.rental.startDate)}
                              </small>
                              <span className="history-list__meta">
                                {formatINR(booking.pricing.total)} <StatusBadge status={booking.status} />
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link to="/my-bookings" className="btn btn-outline-ink w-100">
                    View All Bookings <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  {recentBookings.length === 0 ? (
                    <Link to="/machinery" className="btn btn-ghost w-100">
                      Explore Machinery
                    </Link>
                  ) : null}
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
