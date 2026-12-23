import { useEffect, useMemo, useState } from 'react';
import { assetUrl } from '../utils/asset';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import BookingSummary from '../components/BookingSummary';
import PageHero from '../components/PageHero';
import PriceBreakdownView from '../components/PriceBreakdownView';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { ADDITIONAL_SERVICES, GST_RATE, MAX_RENTAL_DAYS } from '../data/constants';
import { customerDetailsFromUser } from '../services/authService';
import { createBooking, getBookings, validateCustomerForBooking } from '../services/bookingService';
import {
  checkMachineAvailability,
  getMachines,
  getOperationalStatus,
} from '../services/machineService';
import { calculatePricing } from '../services/pricingService';
import { KEYS, readSession, writeSession } from '../services/storageService';
import type { BookingDraft, CustomerDetails, Machine, RentalDetails, User } from '../types';
import {
  addDaysISO,
  formatDate,
  formatINR,
  isValidISODate,
  rentalDaysInclusive,
  todayISO,
} from '../utils/format';
import { isValidEmail, isValidMobile, isValidPostalCode } from '../utils/validation';

const STEP_META = [
  { n: 1, label: 'Machine' },
  { n: 2, label: 'Rental Details' },
  { n: 3, label: 'Customer Details' },
  { n: 4, label: 'Price Breakdown' },
  { n: 5, label: 'Booking Summary' },
];

function emptyCustomer(): CustomerDetails {
  return {
    fullName: '',
    email: '',
    mobile: '',
    companyName: '',
    billingAddress: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  };
}

function customerFromUser(user: User | null): CustomerDetails {
  return user ? customerDetailsFromUser(user) : emptyCustomer();
}

function baseDraft(user: User | null): BookingDraft {
  const today = todayISO();
  return {
    machineId: '',
    startDate: addDaysISO(today, 1),
    endDate: addDaysISO(today, 3),
    deliveryAddress: '',
    city: user?.city ?? '',
    state: user?.state ?? '',
    postalCode: user?.postalCode ?? '',
    deliveryInstructions: '',
    operatorRequired: false,
    additionalServiceIds: [],
    customer: customerFromUser(user),
    step: 1,
    updatedAt: new Date().toISOString(),
  };
}

function resolveInitialDraft(user: User | null, paramMachine: string): BookingDraft {
  const saved = readSession<BookingDraft>(KEYS.bookingDraft);
  const fresh = baseDraft(user);
  if (!saved) {
    return paramMachine ? { ...fresh, machineId: paramMachine, step: 2 } : fresh;
  }
  const savedCustomer = saved.customer ?? emptyCustomer();
  const customer = savedCustomer.email ? savedCustomer : customerFromUser(user);
  if (paramMachine && saved.machineId !== paramMachine) {
    return {
      ...fresh,
      customer,
      machineId: paramMachine,
      startDate: saved.startDate || fresh.startDate,
      endDate: saved.endDate || fresh.endDate,
      operatorRequired: saved.operatorRequired,
      deliveryInstructions: saved.deliveryInstructions ?? '',
      additionalServiceIds: [],
      step: 2,
    };
  }
  const normalized: BookingDraft = {
    ...fresh,
    ...saved,
    customer,
    additionalServiceIds: saved.additionalServiceIds ?? [],
  };
  if (paramMachine && normalized.step === 1) normalized.step = 2;
  if (!normalized.machineId) normalized.step = 1;
  return normalized;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export default function Booking() {
  usePageTitle('Book Equipment');
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paramMachine = searchParams.get('machine') ?? '';

  const [draft, setDraft] = useState<BookingDraft>(() => resolveInitialDraft(user, paramMachine));
  const [step, setStep] = useState<number>(() => {
    const initial = resolveInitialDraft(user, paramMachine);
    return initial.step >= 1 && initial.step <= 5 ? initial.step : initial.machineId ? 2 : 1;
  });
  const [showPicker, setShowPicker] = useState<boolean>(() => {
    const initial = resolveInitialDraft(user, paramMachine);
    return !initial.machineId;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  const machines = useMemo(() => getMachines(), []);
  const bookings = useMemo(() => getBookings(), []);
  const today = todayISO();

  const machine = machines.find((item) => item.id === draft.machineId);
  const days = rentalDaysInclusive(draft.startDate, draft.endDate);
  const pricing = useMemo(
    () =>
      machine
        ? calculatePricing(
            machine,
            draft.startDate,
            draft.endDate,
            draft.operatorRequired,
            draft.additionalServiceIds,
            GST_RATE,
          )
        : null,
    [machine, draft.startDate, draft.endDate, draft.operatorRequired, draft.additionalServiceIds],
  );

  useEffect(() => {
    writeSession(KEYS.bookingDraft, { ...draft, step, updatedAt: new Date().toISOString() });
  }, [draft, step]);

  useEffect(() => {
    if (draft.machineId) writeSession(KEYS.selectedMachine, draft.machineId);
  }, [draft.machineId]);

  const clearErrors = (...keys: string[]) => {
    if (keys.length === 0) {
      setErrors({});
      return;
    }
    setErrors((prev) => {
      const next = { ...prev };
      keys.forEach((key) => delete next[key]);
      return next;
    });
  };

  const goTo = (next: number) => {
    setStep(next);
    setErrors({});
    window.scrollTo(0, 0);
  };

  const updateDraft = <K extends keyof BookingDraft>(key: K, value: BookingDraft[K], ...clearKeys: string[]) => {
    setDraft((prev) => ({ ...prev, [key]: value, updatedAt: new Date().toISOString() }));
    clearErrors(...(clearKeys.length ? clearKeys : [key as string]));
  };

  const updateCustomer = (key: keyof CustomerDetails, value: string) => {
    setDraft((prev) => ({
      ...prev,
      customer: { ...prev.customer, [key]: value },
      updatedAt: new Date().toISOString(),
    }));
    clearErrors(key, 'general');
  };

  const validateRental = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!draft.startDate) next.startDate = 'Select a rental start date.';
    else if (!isValidISODate(draft.startDate)) next.startDate = 'Select a valid start date.';
    else if (draft.startDate < today) next.startDate = 'The rental start date cannot be in the past.';
    if (!draft.endDate) next.endDate = 'Select a rental end date.';
    else if (!isValidISODate(draft.endDate)) next.endDate = 'Select a valid end date.';
    else if (draft.startDate && draft.endDate < draft.startDate) {
      next.endDate = 'The end date must be on or after the start date.';
    }
    if (!next.startDate && !next.endDate) {
      if (days < 1) next.endDate = 'Select a valid rental period.';
      else if (days > MAX_RENTAL_DAYS) {
        next.endDate = `Online rentals can be up to ${MAX_RENTAL_DAYS} days. Contact us for a longer term.`;
      } else if (machine && days < machine.minRentalDays) {
        next.endDate = `Minimum rental for this machine is ${machine.minRentalDays} ${
          machine.minRentalDays === 1 ? 'day' : 'days'
        }.`;
      }
    }
    if (machine && Object.keys(next).length === 0) {
      const availability = checkMachineAvailability(machine, draft.startDate, draft.endDate, bookings);
      if (!availability.available) next.dates = availability.reason;
    }
    if (!draft.deliveryAddress.trim()) next.deliveryAddress = 'Enter the delivery address.';
    else if (draft.deliveryAddress.trim().length < 10) {
      next.deliveryAddress = 'Enter the complete delivery address (at least 10 characters).';
    }
    if (draft.city.trim().length < 2) next.city = 'Enter the delivery city.';
    if (draft.state.trim().length < 2) next.state = 'Enter the delivery state.';
    if (!isValidPostalCode(draft.postalCode)) next.postalCode = 'Enter a valid 6-digit delivery postal code.';
    if (draft.deliveryInstructions.length > 300) {
      next.deliveryInstructions = 'Delivery instructions can be up to 300 characters.';
    }
    return next;
  };

  const validateCustomer = (): Record<string, string> => {
    const next: Record<string, string> = {};
    const c = draft.customer;
    if (c.fullName.trim().length < 3) next.fullName = 'Enter the customer’s full name.';
    if (!c.email.trim()) next.email = 'Enter the customer email address.';
    else if (!isValidEmail(c.email)) next.email = 'Enter a valid email address.';
    if (!c.mobile.trim()) next.mobile = 'Enter the customer mobile number.';
    else if (!isValidMobile(c.mobile)) next.mobile = 'Enter a valid 10-digit mobile number.';
    if (c.billingAddress.trim().length < 10) next.billingAddress = 'Enter the complete billing address.';
    if (c.city.trim().length < 2) next.city = 'Enter the billing city.';
    if (c.state.trim().length < 2) next.state = 'Enter the billing state.';
    if (!isValidPostalCode(c.postalCode)) next.postalCode = 'Enter a valid 6-digit billing postal code.';
    if (c.country.trim().length < 2) next.country = 'Enter the billing country.';
    const overall = validateCustomerForBooking(c);
    if (overall && Object.keys(next).length === 0) next.general = overall;
    return next;
  };

  const handleSelectMachine = (selected: Machine) => {
    setDraft((prev) => ({
      ...prev,
      machineId: selected.id,
      additionalServiceIds: [],
      updatedAt: new Date().toISOString(),
    }));
    setShowPicker(false);
    writeSession(KEYS.selectedMachine, selected.id);
    goTo(2);
  };

  const handleStartChange = (value: string) => {
    setDraft((prev) => {
      let endDate = prev.endDate;
      if (value && (!endDate || endDate < value)) endDate = addDaysISO(value, 2);
      return { ...prev, startDate: value, endDate, updatedAt: new Date().toISOString() };
    });
    clearErrors('startDate', 'endDate', 'dates');
  };

  const continueFromStep2 = () => {
    const next = validateRental();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast('Please fix the highlighted rental details.', 'error');
      return;
    }
    goTo(3);
  };

  const continueFromStep3 = () => {
    const next = validateCustomer();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast('Please fix the highlighted customer details.', 'error');
      return;
    }
    goTo(4);
  };

  const toggleService = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      additionalServiceIds: prev.additionalServiceIds.includes(id)
        ? prev.additionalServiceIds.filter((item) => item !== id)
        : [...prev.additionalServiceIds, id],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleConfirm = async () => {
    if (!user) return;
    if (!machine) {
      setErrors({ general: 'Select a machine before confirming your booking.' });
      setShowPicker(true);
      goTo(1);
      return;
    }
    const rentalErrors = validateRental();
    const customerErrors = validateCustomer();
    if (Object.keys(rentalErrors).length > 0) {
      setErrors(rentalErrors);
      goTo(2);
      toast('Please check the rental dates and delivery details.', 'error');
      return;
    }
    if (Object.keys(customerErrors).length > 0) {
      setErrors(customerErrors);
      goTo(3);
      toast('Please check the customer and billing details.', 'error');
      return;
    }
    setSubmitting(true);
    setErrors({});
    try {
      await wait(650);
      const booking = createBooking({
        customerId: user.id,
        machineId: machine.id,
        rental: {
          startDate: draft.startDate,
          endDate: draft.endDate,
          deliveryAddress: draft.deliveryAddress,
          city: draft.city,
          state: draft.state,
          postalCode: draft.postalCode,
          deliveryInstructions: draft.deliveryInstructions,
          operatorRequired: draft.operatorRequired,
          additionalServiceIds: draft.additionalServiceIds,
        },
        customer: draft.customer,
      });
      toast(`Booking confirmed. Your booking number is ${booking.bookingNumber}.`);
      navigate(`/confirmation/${booking.id}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Your booking could not be confirmed. Please try again.';
      toast(message, 'error');
      if (machine && (!checkMachineAvailability(machine, draft.startDate, draft.endDate, bookings).available)) {
        setErrors({ dates: message, general: message });
        setStep(2);
      } else {
        setErrors({ general: message });
      }
      setSubmitting(false);
      window.scrollTo(0, 0);
    }
  };

  const rentalForSummary: RentalDetails = {
    startDate: draft.startDate,
    endDate: draft.endDate,
    rentalDays: days,
    deliveryAddress: draft.deliveryAddress,
    city: draft.city,
    state: draft.state,
    postalCode: draft.postalCode,
    deliveryInstructions: draft.deliveryInstructions,
    operatorRequired: draft.operatorRequired,
    additionalServiceIds: draft.additionalServiceIds,
  };

  const filteredPickerMachines = machines.filter((item) => {
    const query = pickerSearch.trim().toLowerCase();
    if (!query) return true;
    return `${item.name} ${item.category} ${item.brand} ${item.id} ${item.city}`.toLowerCase().includes(query);
  });
  const sortedPickerMachines = [...filteredPickerMachines].sort((a, b) => {
    const aBlocked = a.availability === 'Under Maintenance' ? 1 : 0;
    const bBlocked = b.availability === 'Under Maintenance' ? 1 : 0;
    return aBlocked - bBlocked || a.dailyPrice - b.dailyPrice;
  });

  const stepTitle: Record<number, string> = {
    1: 'Select your machine',
    2: 'Rental details',
    3: 'Customer details',
    4: 'Price breakdown',
    5: 'Review and confirm',
  };

  return (
    <>
      <PageHero
        eyebrow="Rental Booking"
        title="Book Construction Equipment"
        subtitle="Choose a machine, set your rental dates and complete your booking in a few clear steps. Your progress is saved in this browser tab."
      />

      <section className="section section--tight">
        <div className="container">
          <ol className="stepper" aria-label="Booking steps">
            {STEP_META.map((item) => {
              const state = item.n < step ? 'done' : item.n === step ? 'active' : 'todo';
              return (
                <li key={item.n} className={`stepper__item stepper__item--${state}`}>
                  {state === 'done' ? (
                    <button
                      type="button"
                      className="stepper__btn"
                      onClick={() => {
                        if (item.n === 1) setShowPicker(false);
                        goTo(item.n);
                      }}
                      aria-label={`Go back to step ${item.n}: ${item.label}`}
                    >
                      <span className="stepper__dot">
                        <Check size={15} aria-hidden="true" />
                      </span>
                      <span className="stepper__label">{item.label}</span>
                    </button>
                  ) : (
                    <span className="stepper__btn" aria-current={state === 'active' ? 'step' : undefined}>
                      <span className="stepper__dot">{item.n}</span>
                      <span className="stepper__label">{item.label}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          {Object.keys(errors).length > 0 && errors.general ? (
            <div className="form-alert form-alert--error" role="alert">
              <AlertCircle size={18} aria-hidden="true" /> <span>{errors.general}</span>
            </div>
          ) : null}

          {/* STEP 1 */}
          {step === 1 ? (
            <div className="booking-card">
              <div className="booking-card__head">
                <div>
                  <span className="eyebrow">Step 1 of 5</span>
                  <h2>Select your machine</h2>
                </div>
                {machine && !showPicker ? (
                  <button type="button" className="btn btn-outline-ink btn-sm" onClick={() => setShowPicker(true)}>
                    Change Machine
                  </button>
                ) : null}
              </div>

              {machine && !showPicker ? (
                <div className="selected-machine">
                  <img src={assetUrl(machine.images[0])} alt={machine.name} />
                  <div className="selected-machine__body">
                    <div className="selected-machine__badges">
                      <StatusBadge status={getOperationalStatus(machine, bookings)} />
                      <span className="pill-soft">{machine.category}</span>
                    </div>
                    <h3>{machine.name}</h3>
                    <p className="selected-machine__meta">
                      {machine.id} · {machine.brand} {machine.model} · {machine.year}
                    </p>
                    <p>
                      <MapPin size={15} aria-hidden="true" /> {machine.city}, {machine.state} · Minimum rental{' '}
                      {machine.minRentalDays} {machine.minRentalDays === 1 ? 'day' : 'days'}
                    </p>
                    <dl className="selected-machine__rates">
                      <div>
                        <dt>Daily rate</dt>
                        <dd>{formatINR(machine.dailyPrice)}</dd>
                      </div>
                      <div>
                        <dt>Weekly rate</dt>
                        <dd>{formatINR(machine.weeklyPrice)}</dd>
                      </div>
                      <div>
                        <dt>Monthly rate</dt>
                        <dd>{formatINR(machine.monthlyPrice)}</dd>
                      </div>
                      <div>
                        <dt>Security deposit</dt>
                        <dd>{formatINR(machine.securityDeposit)}</dd>
                      </div>
                    </dl>
                    {machine.availability === 'Under Maintenance' ? (
                      <div className="form-alert form-alert--error" role="alert">
                        <AlertCircle size={18} aria-hidden="true" />
                        <span>This machine is now under maintenance. Please choose another machine.</span>
                      </div>
                    ) : null}
                    <div className="booking-actions">
                      <button type="button" className="btn btn-brand" onClick={() => goTo(2)} disabled={machine.availability === 'Under Maintenance'}>
                        Continue to Rental Details <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <p className="booking-card__lead">
                    Pick a machine from our live fleet. Machines under maintenance cannot be selected. Availability
                    for your dates is checked in the next step.
                  </p>
                  <div className="picker-search">
                    <input
                      type="search"
                      className="form-control"
                      placeholder="Search by machine, category, brand or city"
                      value={pickerSearch}
                      onChange={(event) => setPickerSearch(event.target.value)}
                      aria-label="Search machines"
                    />
                  </div>
                  {sortedPickerMachines.length === 0 ? (
                    <div className="empty-state">
                      <h3>No machines match your search</h3>
                      <p>Try a different name, category or city.</p>
                    </div>
                  ) : (
                    <div className="row g-3 picker-grid">
                      {sortedPickerMachines.map((item) => {
                        const status = getOperationalStatus(item, bookings);
                        const blocked = status === 'Under Maintenance';
                        const selected = item.id === draft.machineId;
                        return (
                          <div className="col-md-6 col-xl-4" key={item.id}>
                            <article className={`picker-card${selected ? ' is-selected' : ''}${blocked ? ' is-blocked' : ''}`}>
                              <div className="picker-card__media">
                                <img src={assetUrl(item.images[0])} alt={item.name} loading="lazy" />
                                <StatusBadge status={status} />
                              </div>
                              <div className="picker-card__body">
                                <span className="picker-card__id">{item.id}</span>
                                <h3>{item.name}</h3>
                                <p>
                                  {item.category} · {item.city}
                                </p>
                                <div className="picker-card__foot">
                                  <span>
                                    <strong>{formatINR(item.dailyPrice)}</strong>/day
                                  </span>
                                  <button
                                    type="button"
                                    className="btn btn-brand btn-sm"
                                    onClick={() => handleSelectMachine(item)}
                                    disabled={blocked}
                                  >
                                    {blocked ? 'Unavailable' : selected ? 'Select Again' : 'Select Machine'}
                                  </button>
                                </div>
                              </div>
                            </article>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : null}

          {/* STEP 2 */}
          {step === 2 && machine ? (
            <div className="row g-4">
              <div className="col-lg-8">
                <div className="booking-card">
                  <div className="booking-card__head">
                    <div>
                      <span className="eyebrow">Step 2 of 5</span>
                      <h2>Rental details</h2>
                    </div>
                    <span className="pill-soft">{machine.name}</span>
                  </div>

                  <h3 className="form-section-title">Rental period</h3>
                  <div className="row g-3">
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="booking-start">
                        Rental start date <span className="req">*</span>
                      </label>
                      <input
                        id="booking-start"
                        type="date"
                        className={`form-control${errors.startDate ? ' is-invalid' : ''}`}
                        min={today}
                        value={draft.startDate}
                        onChange={(event) => handleStartChange(event.target.value)}
                        aria-invalid={Boolean(errors.startDate)}
                      />
                      {errors.startDate ? <span className="field-error">{errors.startDate}</span> : null}
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="booking-end">
                        Rental end date <span className="req">*</span>
                      </label>
                      <input
                        id="booking-end"
                        type="date"
                        className={`form-control${errors.endDate ? ' is-invalid' : ''}`}
                        min={draft.startDate || today}
                        value={draft.endDate}
                        onChange={(event) => updateDraft('endDate', event.target.value, 'endDate', 'dates')}
                        aria-invalid={Boolean(errors.endDate)}
                      />
                      {errors.endDate ? <span className="field-error">{errors.endDate}</span> : null}
                    </div>
                  </div>
                  <div className="duration-readout">
                    <CalendarDays size={18} aria-hidden="true" />
                    {days > 0 ? (
                      <span>
                        Rental duration: <strong>{days} {days === 1 ? 'day' : 'days'}</strong> · Start{' '}
                        {formatDate(draft.startDate)} · End {formatDate(draft.endDate)}
                      </span>
                    ) : (
                      <span>Select valid dates to calculate the rental duration.</span>
                    )}
                  </div>
                  {errors.dates ? (
                    <div className="form-alert form-alert--error" role="alert">
                      <AlertCircle size={18} aria-hidden="true" /> <span>{errors.dates}</span>
                    </div>
                  ) : null}

                  <h3 className="form-section-title">Delivery location</h3>
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label" htmlFor="booking-address">
                        Delivery address <span className="req">*</span>
                      </label>
                      <textarea
                        id="booking-address"
                        className={`form-control${errors.deliveryAddress ? ' is-invalid' : ''}`}
                        rows={2}
                        placeholder="Project name, plot or building, street, area"
                        value={draft.deliveryAddress}
                        onChange={(event) => updateDraft('deliveryAddress', event.target.value, 'deliveryAddress')}
                        aria-invalid={Boolean(errors.deliveryAddress)}
                      />
                      {errors.deliveryAddress ? <span className="field-error">{errors.deliveryAddress}</span> : null}
                    </div>
                    <div className="col-md-5">
                      <label className="form-label" htmlFor="booking-city">
                        City <span className="req">*</span>
                      </label>
                      <input
                        id="booking-city"
                        className={`form-control${errors.city ? ' is-invalid' : ''}`}
                        value={draft.city}
                        onChange={(event) => updateDraft('city', event.target.value, 'city')}
                        aria-invalid={Boolean(errors.city)}
                      />
                      {errors.city ? <span className="field-error">{errors.city}</span> : null}
                    </div>
                    <div className="col-md-4">
                      <label className="form-label" htmlFor="booking-state">
                        State <span className="req">*</span>
                      </label>
                      <input
                        id="booking-state"
                        className={`form-control${errors.state ? ' is-invalid' : ''}`}
                        value={draft.state}
                        onChange={(event) => updateDraft('state', event.target.value, 'state')}
                        aria-invalid={Boolean(errors.state)}
                      />
                      {errors.state ? <span className="field-error">{errors.state}</span> : null}
                    </div>
                    <div className="col-md-3">
                      <label className="form-label" htmlFor="booking-postal">
                        Postal code <span className="req">*</span>
                      </label>
                      <input
                        id="booking-postal"
                        inputMode="numeric"
                        className={`form-control${errors.postalCode ? ' is-invalid' : ''}`}
                        value={draft.postalCode}
                        onChange={(event) =>
                          updateDraft('postalCode', event.target.value.replace(/\D/g, '').slice(0, 6), 'postalCode')
                        }
                        aria-invalid={Boolean(errors.postalCode)}
                      />
                      {errors.postalCode ? <span className="field-error">{errors.postalCode}</span> : null}
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="booking-instructions">
                        Delivery instructions <span className="optional">(optional)</span>
                      </label>
                      <textarea
                        id="booking-instructions"
                        className={`form-control${errors.deliveryInstructions ? ' is-invalid' : ''}`}
                        rows={2}
                        maxLength={300}
                        placeholder="Site gate, reporting person, safe unloading area, working hours…"
                        value={draft.deliveryInstructions}
                        onChange={(event) =>
                          updateDraft('deliveryInstructions', event.target.value, 'deliveryInstructions')
                        }
                        aria-invalid={Boolean(errors.deliveryInstructions)}
                      />
                      <small className="form-hint">{draft.deliveryInstructions.length}/300 characters</small>
                      {errors.deliveryInstructions ? (
                        <span className="field-error">{errors.deliveryInstructions}</span>
                      ) : null}
                    </div>
                  </div>

                  <h3 className="form-section-title">Operator and additional services</h3>
                  <fieldset className="mb-3">
                    <legend className="form-label">Operator required?</legend>
                    <div className="choice-row">
                      <label className={`choice-pill${draft.operatorRequired ? ' is-selected' : ''}`}>
                        <input
                          type="radio"
                          name="booking-operator"
                          checked={draft.operatorRequired}
                          onChange={() => updateDraft('operatorRequired', true)}
                        />
                        Yes, with certified operator ({formatINR(machine.operatorChargePerDay)}/day)
                      </label>
                      <label className={`choice-pill${!draft.operatorRequired ? ' is-selected' : ''}`}>
                        <input
                          type="radio"
                          name="booking-operator"
                          checked={!draft.operatorRequired}
                          onChange={() => updateDraft('operatorRequired', false)}
                        />
                        No, bare rental
                      </label>
                    </div>
                  </fieldset>

                  <div className="service-options">
                    {ADDITIONAL_SERVICES.map((service) => {
                      const checked = draft.additionalServiceIds.includes(service.id);
                      return (
                        <label key={service.id} className={`service-option${checked ? ' is-selected' : ''}`}>
                          <input type="checkbox" checked={checked} onChange={() => toggleService(service.id)} />
                          <span className="service-option__body">
                            <strong>{service.name}</strong>
                            <small>{service.description}</small>
                          </span>
                          <span className="service-option__price">+ {formatINR(service.price)}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="booking-actions">
                    <button type="button" className="btn btn-ghost" onClick={() => goTo(1)}>
                      <ArrowLeft size={17} aria-hidden="true" /> Back
                    </button>
                    <button type="button" className="btn btn-brand" onClick={continueFromStep2}>
                      Continue to Customer Details <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="col-lg-4">
                <aside className="sticky-summary">
                  <div className="booking-side-card">
                    <span className="eyebrow">Live Estimate</span>
                    <div className="mini-machine">
                      <img src={assetUrl(machine.images[0])} alt={machine.name} />
                      <div>
                        <strong>{machine.name}</strong>
                        <span>{machine.id}</span>
                        <span>
                          {days > 0 ? `${days} ${days === 1 ? 'day' : 'days'}` : 'Select dates'}
                        </span>
                      </div>
                    </div>
                    {pricing ? (
                      <PriceBreakdownView pricing={pricing} compact />
                    ) : (
                      <p className="muted-note">Select valid rental dates to see the live estimate.</p>
                    )}
                    <p className="booking-panel__note">
                      <ShieldCheck size={15} aria-hidden="true" /> The final amount updates automatically when
                      you change dates, operator choice or services.
                    </p>
                  </div>
                </aside>
              </div>
            </div>
          ) : null}

          {/* STEP 3 */}
          {step === 3 ? (
            <div className="booking-card">
              <div className="booking-card__head">
                <div>
                  <span className="eyebrow">Step 3 of 5</span>
                  <h2>Customer details</h2>
                </div>
                <span className="pill-soft">
                  <UserRound size={14} aria-hidden="true" /> {user?.email}
                </span>
              </div>
              <div className="info-panel">
                <UserRound size={18} aria-hidden="true" />
                <p>
                  Your profile details are filled in automatically. You can edit them for this booking. Changes
                  here appear on the booking and invoice, and do not change your profile.
                </p>
              </div>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label" htmlFor="cust-fullName">
                    Customer full name <span className="req">*</span>
                  </label>
                  <input
                    id="cust-fullName"
                    className={`form-control${errors.fullName ? ' is-invalid' : ''}`}
                    value={draft.customer.fullName}
                    onChange={(event) => updateCustomer('fullName', event.target.value)}
                    aria-invalid={Boolean(errors.fullName)}
                  />
                  {errors.fullName ? <span className="field-error">{errors.fullName}</span> : null}
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="cust-company">
                    Company name <span className="optional">(optional)</span>
                  </label>
                  <input
                    id="cust-company"
                    className="form-control"
                    value={draft.customer.companyName}
                    onChange={(event) => updateCustomer('companyName', event.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="cust-email">
                    Email address <span className="req">*</span>
                  </label>
                  <input
                    id="cust-email"
                    type="email"
                    className={`form-control${errors.email ? ' is-invalid' : ''}`}
                    value={draft.customer.email}
                    onChange={(event) => updateCustomer('email', event.target.value)}
                    aria-invalid={Boolean(errors.email)}
                  />
                  {errors.email ? <span className="field-error">{errors.email}</span> : null}
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="cust-mobile">
                    Mobile number <span className="req">*</span>
                  </label>
                  <input
                    id="cust-mobile"
                    type="tel"
                    inputMode="numeric"
                    className={`form-control${errors.mobile ? ' is-invalid' : ''}`}
                    placeholder="10-digit mobile number"
                    value={draft.customer.mobile}
                    onChange={(event) => updateCustomer('mobile', event.target.value)}
                    aria-invalid={Boolean(errors.mobile)}
                  />
                  {errors.mobile ? <span className="field-error">{errors.mobile}</span> : null}
                </div>
                <div className="col-12">
                  <label className="form-label" htmlFor="cust-address">
                    Billing address <span className="req">*</span>
                  </label>
                  <textarea
                    id="cust-address"
                    className={`form-control${errors.billingAddress ? ' is-invalid' : ''}`}
                    rows={2}
                    value={draft.customer.billingAddress}
                    onChange={(event) => updateCustomer('billingAddress', event.target.value)}
                    aria-invalid={Boolean(errors.billingAddress)}
                  />
                  {errors.billingAddress ? <span className="field-error">{errors.billingAddress}</span> : null}
                </div>
                <div className="col-md-4">
                  <label className="form-label" htmlFor="cust-city">
                    City <span className="req">*</span>
                  </label>
                  <input
                    id="cust-city"
                    className={`form-control${errors.city ? ' is-invalid' : ''}`}
                    value={draft.customer.city}
                    onChange={(event) => updateCustomer('city', event.target.value)}
                    aria-invalid={Boolean(errors.city)}
                  />
                  {errors.city ? <span className="field-error">{errors.city}</span> : null}
                </div>
                <div className="col-md-4">
                  <label className="form-label" htmlFor="cust-state">
                    State <span className="req">*</span>
                  </label>
                  <input
                    id="cust-state"
                    className={`form-control${errors.state ? ' is-invalid' : ''}`}
                    value={draft.customer.state}
                    onChange={(event) => updateCustomer('state', event.target.value)}
                    aria-invalid={Boolean(errors.state)}
                  />
                  {errors.state ? <span className="field-error">{errors.state}</span> : null}
                </div>
                <div className="col-md-4">
                  <label className="form-label" htmlFor="cust-postal">
                    Postal code <span className="req">*</span>
                  </label>
                  <input
                    id="cust-postal"
                    inputMode="numeric"
                    className={`form-control${errors.postalCode ? ' is-invalid' : ''}`}
                    value={draft.customer.postalCode}
                    onChange={(event) =>
                      updateCustomer('postalCode', event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    aria-invalid={Boolean(errors.postalCode)}
                  />
                  {errors.postalCode ? <span className="field-error">{errors.postalCode}</span> : null}
                </div>
                <div className="col-md-4">
                  <label className="form-label" htmlFor="cust-country">
                    Country <span className="req">*</span>
                  </label>
                  <input
                    id="cust-country"
                    className={`form-control${errors.country ? ' is-invalid' : ''}`}
                    value={draft.customer.country}
                    onChange={(event) => updateCustomer('country', event.target.value)}
                    aria-invalid={Boolean(errors.country)}
                  />
                </div>
              </div>
              <div className="booking-actions">
                <button type="button" className="btn btn-ghost" onClick={() => goTo(2)}>
                  <ArrowLeft size={17} aria-hidden="true" /> Back to Rental Details
                </button>
                <button type="button" className="btn btn-brand" onClick={continueFromStep3}>
                  Continue to Price Breakdown <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}

          {/* STEP 4 */}
          {step === 4 && machine && pricing ? (
            <div className="row g-4">
              <div className="col-lg-8">
                <div className="booking-card">
                  <div className="booking-card__head">
                    <div>
                      <span className="eyebrow">Step 4 of 5</span>
                      <h2>Rental price calculation</h2>
                    </div>
                  </div>
                  <div className="breakdown-headline">
                    <div>
                      <span>Machine</span>
                      <strong>{machine.name}</strong>
                    </div>
                    <div>
                      <span>Rental duration</span>
                      <strong>
                        {pricing.rentalDays} {pricing.rentalDays === 1 ? 'Day' : 'Days'}
                      </strong>
                    </div>
                    <div>
                      <span>Rental period</span>
                      <strong>
                        {formatDate(draft.startDate)} – {formatDate(draft.endDate)}
                      </strong>
                    </div>
                  </div>
                  <PriceBreakdownView pricing={pricing} />
                  <div className="info-panel mt-4">
                    <ShieldCheck size={18} aria-hidden="true" />
                    <p>
                      GST at {pricing.gstRate}% is applied to the rental, transportation, operator and additional
                      service charges. The refundable security deposit is added after GST and is returned after
                      equipment collection, subject to the rental terms.
                    </p>
                  </div>
                  <div className="booking-actions">
                    <button type="button" className="btn btn-ghost" onClick={() => goTo(3)}>
                      <ArrowLeft size={17} aria-hidden="true" /> Back
                    </button>
                    <button type="button" className="btn btn-brand" onClick={() => goTo(5)}>
                      Continue to Booking Summary <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="col-lg-4">
                <aside className="sticky-summary">
                  <div className="booking-side-card">
                    <span className="eyebrow">Total Payable</span>
                    <div className="side-total">{formatINR(pricing.total)}</div>
                    <div className="mini-machine">
                      <img src={assetUrl(machine.images[0])} alt={machine.name} />
                      <div>
                        <strong>{machine.name}</strong>
                        <span>
                          {pricing.rentalDays} {pricing.rentalDays === 1 ? 'day' : 'days'} ·{' '}
                          {draft.operatorRequired ? 'With operator' : 'Bare rental'}
                        </span>
                      </div>
                    </div>
                    <p className="booking-panel__note">
                      You can pay the full amount or a 30% advance on the payment page. The remaining balance is
                      shown on your invoice.
                    </p>
                  </div>
                </aside>
              </div>
            </div>
          ) : null}

          {/* STEP 5 */}
          {step === 5 && machine && pricing ? (
            <div className="row g-4">
              <div className="col-lg-8">
                <div className="booking-card">
                  <div className="booking-card__head">
                    <div>
                      <span className="eyebrow">Step 5 of 5</span>
                      <h2>Booking summary</h2>
                    </div>
                    <span className="pill-soft">Review before you confirm</span>
                  </div>
                  <BookingSummary
                    machine={machine}
                    rental={rentalForSummary}
                    customer={draft.customer}
                    onEdit={(target) => {
                      if (target === 1) setShowPicker(false);
                      goTo(target);
                    }}
                  />
                  <div className="confirm-note">
                    <CheckCircle2 size={19} aria-hidden="true" />
                    <p>
                      When you confirm, we create your booking, reserve the machine for your dates and generate
                      your invoice. Your booking number appears on the confirmation page.
                    </p>
                  </div>
                  <div className="booking-actions">
                    <button type="button" className="btn btn-ghost" onClick={() => goTo(2)}>
                      <ArrowLeft size={17} aria-hidden="true" /> Edit Booking
                    </button>
                    <button type="button" className="btn btn-brand btn-lg" onClick={handleConfirm} disabled={submitting}>
                      {submitting ? (
                        <>
                          <LoaderCircle size={19} className="spin" aria-hidden="true" /> Confirming your booking…
                        </>
                      ) : (
                        <>
                          Confirm &amp; Proceed to Payment <ArrowRight size={19} aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
              <div className="col-lg-4">
                <aside className="sticky-summary">
                  <div className="booking-side-card">
                    <span className="eyebrow">Price Summary</span>
                    <PriceBreakdownView pricing={pricing} compact />
                    <p className="booking-panel__note">
                      <ShieldCheck size={15} aria-hidden="true" /> Secure your dates on the next screen. The
                      machine is held while your payment is pending.
                    </p>
                  </div>
                </aside>
              </div>
            </div>
          ) : null}

          {step === 3 && !machine ? (
            <div className="surface-card">
              <p>Select a machine to continue.</p>
              <button type="button" className="btn btn-brand" onClick={() => goTo(1)}>
                Choose a Machine
              </button>
            </div>
          ) : null}
        </div>
      </section>

      {machine && pricing ? (
        <div className="booking-sticky-bar no-print" role="status" aria-label="Booking total">
          <div>
            <span>Total payable · Step {step} of 5</span>
            <strong>{formatINR(pricing.total)}</strong>
          </div>
          <span className="pill-soft">
            {pricing.rentalDays} {pricing.rentalDays === 1 ? 'day' : 'days'}
          </span>
        </div>
      ) : null}
    </>
  );
}

