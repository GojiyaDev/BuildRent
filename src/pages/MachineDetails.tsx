import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { assetUrl } from '../utils/asset';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Fuel,
  Gauge,
  MapPin,
  Link2,
  Ruler,
  Share2,
  ShieldCheck,
  Star,
  Timer,
  Weight,
  X,
} from 'lucide-react';
import AvailabilityCalendar from '../components/AvailabilityCalendar';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { customerDetailsFromUser } from '../services/authService';
import { getBookings } from '../services/bookingService';
import {
  checkMachineAvailability,
  getMachineById,
  getMachines,
  getOperationalStatus,
  getReservedRanges,
} from '../services/machineService';
import { calculatePricing } from '../services/pricingService';
import { KEYS, readSession, writeSession } from '../services/storageService';
import type { BookingDraft, CustomerDetails } from '../types';
import {
  addDaysISO,
  formatDate,
  formatINR,
  isValidISODate,
  rentalDaysInclusive,
  todayISO,
} from '../utils/format';

export default function MachineDetails() {
  const { machineId } = useParams<{ machineId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const machines = useMemo(() => getMachines(), []);
  const bookings = useMemo(() => getBookings(), []);
  const machine = machines.find((item) => item.id === machineId);
  usePageTitle(machine ? machine.name : 'Machine Not Found');

  const [activeImage, setActiveImage] = useState(0);
  const [startDate, setStartDate] = useState(() => addDaysISO(todayISO(), 1));
  const [endDate, setEndDate] = useState(() => addDaysISO(todayISO(), 3));
  const [operatorRequired, setOperatorRequired] = useState(false);
  const [deliveryLocation, setDeliveryLocation] = useState(user?.city ?? '');
  const [additionalRequirements, setAdditionalRequirements] = useState('');
  const [formError, setFormError] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!lightboxOpen || !machine) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxOpen(false);
      if (event.key === 'ArrowRight') setActiveImage((index) => (index + 1) % machine.images.length);
      if (event.key === 'ArrowLeft') setActiveImage((index) => (index - 1 + machine.images.length) % machine.images.length);
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [lightboxOpen, machine]);

  useEffect(() => {
    setLightboxOpen(false);
    setCopied(false);
    setActiveImage(0);
    setStartDate(addDaysISO(todayISO(), 1));
    setEndDate(addDaysISO(todayISO(), 3));
    setOperatorRequired(false);
    setDeliveryLocation(user?.city ?? '');
    setAdditionalRequirements('');
    setFormError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [machineId]);

  if (!machine) {
    return (
      <section className="section">
        <div className="container">
          <div className="surface-card">
            <EmptyState
              icon={AlertCircle}
              title="Machine not found"
              message="This machine may have been removed from our fleet or the link is incorrect."
              action={
                <Link to="/machinery" className="btn btn-brand">
                  Browse All Machinery
                </Link>
              }
            />
          </div>
        </div>
      </section>
    );
  }

  const today = todayISO();
  const status = getOperationalStatus(machine, bookings);
  const isUnderMaintenance = machine.availability === 'Under Maintenance';
  const days = rentalDaysInclusive(startDate, endDate);
  const datesValid = days > 0 && isValidISODate(startDate) && isValidISODate(endDate) && startDate >= today;
  const pricing = datesValid ? calculatePricing(machine, startDate, endDate, operatorRequired, []) : null;
  const availability = datesValid
    ? checkMachineAvailability(machine, startDate, endDate, bookings)
    : { available: false, reason: 'Select valid rental dates to check availability.', conflicts: [] };
  const reservedRanges = getReservedRanges(machine.id, bookings);
  const shareUrl = window.location.href;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('Could not copy the link. Copy it from the address bar.', 'error');
    }
  };

  const handleStartChange = (value: string) => {
    setStartDate(value);
    setFormError('');
    if (value && (!endDate || endDate < value)) setEndDate(addDaysISO(value, 2));
  };

  const handleProceed = (event: FormEvent) => {
    event.preventDefault();
    if (isUnderMaintenance) {
      setFormError('This machine is under maintenance and cannot be booked right now.');
      return;
    }
    if (!startDate || !endDate || !isValidISODate(startDate) || !isValidISODate(endDate)) {
      setFormError('Select a valid rental start date and end date.');
      return;
    }
    if (startDate < today) {
      setFormError('The rental start date cannot be in the past.');
      return;
    }
    if (endDate < startDate) {
      setFormError('The rental end date must be on or after the start date.');
      return;
    }
    if (days > 180) {
      setFormError('Online bookings can be up to 180 days. Contact us for longer rentals.');
      return;
    }
    if (days < machine.minRentalDays) {
      setFormError(
        `${machine.name} has a minimum rental period of ${machine.minRentalDays} ${
          machine.minRentalDays === 1 ? 'day' : 'days'
        }.`,
      );
      return;
    }
    if (!availability.available) {
      setFormError(availability.reason);
      return;
    }
    if (deliveryLocation.trim().length < 3) {
      setFormError('Enter the delivery location or site address.');
      return;
    }

    const existingDraft = readSession<BookingDraft>(KEYS.bookingDraft);
    const sameMachineDraft = existingDraft && existingDraft.machineId === machine.id ? existingDraft : null;
    const emptyCustomer: CustomerDetails = {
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
    const customer = user
      ? customerDetailsFromUser(user)
      : sameMachineDraft?.customer?.email
        ? sameMachineDraft.customer
        : emptyCustomer;

    const draft: BookingDraft = {
      machineId: machine.id,
      startDate,
      endDate,
      deliveryAddress: deliveryLocation.trim(),
      city: user?.city ?? sameMachineDraft?.city ?? '',
      state: user?.state ?? sameMachineDraft?.state ?? '',
      postalCode: user?.postalCode ?? sameMachineDraft?.postalCode ?? '',
      deliveryInstructions: additionalRequirements.trim(),
      operatorRequired,
      additionalServiceIds: sameMachineDraft?.additionalServiceIds ?? [],
      customer,
      step: 2,
      updatedAt: new Date().toISOString(),
    };
    writeSession(KEYS.bookingDraft, draft);
    writeSession(KEYS.selectedMachine, machine.id);
    navigate(`/booking?machine=${machine.id}`);
  };

  const quickFacts = [
    { icon: Gauge, label: 'Operating capacity', value: machine.operatingCapacity },
    { icon: Fuel, label: 'Fuel type', value: machine.fuelType },
    { icon: Weight, label: 'Weight', value: machine.weight },
    { icon: Ruler, label: 'Dimensions', value: machine.dimensions },
    { icon: Timer, label: 'Operating hours', value: machine.operatingHours },
  ];

  const specRows = [
    { label: 'Machine ID', value: machine.id },
    { label: 'Brand', value: machine.brand },
    { label: 'Model', value: machine.model },
    { label: 'Manufacturing year', value: String(machine.year) },
    { label: 'Category', value: machine.category },
    { label: 'Operating capacity', value: machine.operatingCapacity },
    { label: 'Fuel type', value: machine.fuelType },
    { label: 'Weight', value: machine.weight },
    { label: 'Dimensions', value: machine.dimensions },
    { label: 'Operating hours', value: machine.operatingHours },
    { label: 'Machine location', value: `${machine.city}, ${machine.state}` },
    ...machine.specs.map((spec) => ({ label: spec.label, value: spec.value })),
  ];

  return (
    <>
      <section className="detail-top">
        <div className="container">
          <Link to="/machinery" className="back-link">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Machinery
          </Link>
        </div>
      </section>

      <section className="section detail-section">
        <div className="container">
          <div className="machine-detail-top">
            <div className="machine-gallery">
              <div className="machine-gallery__main">
                <button
                  type="button"
                  className="machine-gallery__open"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`Open larger photo of ${machine.name}`}
                >
                  <img
                    src={assetUrl(machine.images[activeImage] ?? machine.images[0])}
                    alt={`${machine.name} — view ${activeImage + 1}`}
                  />
                </button>
                <span className="machine-gallery__status">
                  <StatusBadge status={status} />
                </span>
              </div>
              <div className="machine-gallery__thumbs" role="group" aria-label="Machine photos">
                {machine.images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    className={`machine-gallery__thumb${index === activeImage ? ' is-active' : ''}`}
                    onClick={() => setActiveImage(index)}
                    aria-label={`Show photo ${index + 1} of ${machine.images.length}`}
                    aria-pressed={index === activeImage}
                  >
                    <img src={assetUrl(image)} alt="" />
                  </button>
                ))}
              </div>
            </div>

            <div className="machine-info">
              <span className="eyebrow">{machine.category}</span>
              <h1>{machine.name}</h1>
              <div className="machine-info__meta">
                <span className="machine-info__id">{machine.id}</span>
                <span>
                  {machine.brand} · {machine.model} · {machine.year}
                </span>
              </div>
              <div className="machine-info__rating">
                <span className="rating-pill">
                  <Star size={15} fill="currentColor" aria-hidden="true" /> {machine.rating.toFixed(1)}
                </span>
                <span>
                  {machine.reviewCount > 0
                    ? `${machine.reviewCount} verified customer reviews`
                    : 'New addition to our fleet'}
                </span>
                <span className="machine-info__location">
                  <MapPin size={15} aria-hidden="true" /> {machine.city}, {machine.state}
                </span>
              </div>
              <p className="machine-info__desc">{machine.description}</p>

              <div className="share-row">
                <button type="button" className="btn btn-outline-ink btn-sm" onClick={handleCopyLink}>
                  <Link2 size={15} aria-hidden="true" /> {copied ? 'Link Copied' : 'Copy Link'}
                </button>
                <a
                  className="btn btn-outline-ink btn-sm"
                  href={`https://wa.me/?text=${encodeURIComponent(`${machine.name} for rent on BuildRent: ${shareUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Share2 size={15} aria-hidden="true" /> Share on WhatsApp
                </a>
              </div>

              <div className="rate-grid">
                {machine.hourlyPrice > 0 ? (
                  <div className="rate-box">
                    <span>Hourly</span>
                    <strong>{formatINR(machine.hourlyPrice)}</strong>
                    <small>minimum 4 hours</small>
                  </div>
                ) : null}
                <div className="rate-box rate-box--primary">
                  <span>Daily</span>
                  <strong>{formatINR(machine.dailyPrice)}</strong>
                  <small>per 8-hour shift</small>
                </div>
                <div className="rate-box">
                  <span>Weekly</span>
                  <strong>{formatINR(machine.weeklyPrice)}</strong>
                  <small>7 days</small>
                </div>
                <div className="rate-box">
                  <span>Monthly</span>
                  <strong>{formatINR(machine.monthlyPrice)}</strong>
                  <small>30 days</small>
                </div>
              </div>

              <div className="charge-list">
                <div>
                  <span>Security deposit</span>
                  <strong>{formatINR(machine.securityDeposit)}</strong>
                </div>
                <div>
                  <span>Transportation</span>
                  <strong>{formatINR(machine.transportationCharge)}</strong>
                </div>
                <div>
                  <span>Operator charge</span>
                  <strong>{formatINR(machine.operatorChargePerDay)}/day</strong>
                </div>
                <div>
                  <span>Minimum rental</span>
                  <strong>
                    {machine.minRentalDays} {machine.minRentalDays === 1 ? 'day' : 'days'}
                  </strong>
                </div>
              </div>
              <p className="rate-note">
                Weekly and monthly rates are applied automatically when they lower your total rental cost. The
                security deposit is refundable after return.
              </p>
            </div>
          </div>

          <div className="machine-detail-main">
            <div className="machine-detail-left">
              <section className="detail-card">
                <h2>Quick Overview</h2>
                <div className="quick-facts">
                  {quickFacts.map((fact) => {
                    const Icon = fact.icon;
                    return (
                      <div className="quick-fact" key={fact.label}>
                        <span className="quick-fact__icon" aria-hidden="true">
                          <Icon size={20} />
                        </span>
                        <div>
                          <span>{fact.label}</span>
                          <strong>{fact.value}</strong>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="detail-card">
                <h2>Technical Specifications</h2>
                <div className="table-responsive">
                  <table className="spec-table">
                    <tbody>
                      {specRows.map((row) => (
                        <tr key={row.label}>
                          <th scope="row">{row.label}</th>
                          <td>{row.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="detail-card">
                <h2>Rental Terms and Support</h2>
                <ul className="check-list">
                  <li>
                    <Check size={17} aria-hidden="true" /> Standard shift is 8 hours per day. Additional hours
                    are billed at the applicable hourly rate.
                  </li>
                  <li>
                    <Check size={17} aria-hidden="true" /> Diesel is not included unless you add On-Site Fuel
                    Support during booking.
                  </li>
                  <li>
                    <Check size={17} aria-hidden="true" /> Delivery and collection are included in the
                    transportation charge shown above.
                  </li>
                  <li>
                    <Check size={17} aria-hidden="true" /> Every machine is inspected before dispatch and backed
                    by 24 × 7 breakdown support.
                  </li>
                  <li>
                    <Check size={17} aria-hidden="true" /> Online cancellation is available up to 48 hours
                    before the rental start date.
                  </li>
                </ul>
              </section>
            </div>

            <aside className="machine-detail-right">
              <form className="booking-panel" onSubmit={handleProceed} noValidate>
                <div className="booking-panel__head">
                  <div>
                    <span className="eyebrow">Reserve This Machine</span>
                    <h2>Check price and availability</h2>
                  </div>
                  <StatusBadge status={status} />
                </div>

                {isUnderMaintenance ? (
                  <div className="form-alert form-alert--error" role="status">
                    <AlertCircle size={18} aria-hidden="true" />
                    <span>
                      This machine is currently under maintenance. Please choose another machine or contact our
                      team for availability.
                    </span>
                  </div>
                ) : null}

                {reservedRanges.length > 0 ? (
                  <div className="booking-panel__reserved">
                    <strong>Already reserved</strong>
                    <ul>
                      {reservedRanges.slice(0, 4).map((range) => (
                        <li key={`${range.startDate}-${range.endDate}`}>
                          {formatDate(range.startDate)} – {formatDate(range.endDate)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <AvailabilityCalendar reservedRanges={reservedRanges} underMaintenance={isUnderMaintenance} />

                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="form-label" htmlFor="detail-start">
                      Rental start date <span className="req">*</span>
                    </label>
                    <input
                      id="detail-start"
                      type="date"
                      className="form-control"
                      min={today}
                      value={startDate}
                      onChange={(event) => handleStartChange(event.target.value)}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label" htmlFor="detail-end">
                      Rental end date <span className="req">*</span>
                    </label>
                    <input
                      id="detail-end"
                      type="date"
                      className="form-control"
                      min={startDate || today}
                      value={endDate}
                      onChange={(event) => {
                        setEndDate(event.target.value);
                        setFormError('');
                      }}
                      required
                    />
                  </div>
                </div>

                <div className="booking-panel__duration">
                  <CalendarDays size={17} aria-hidden="true" />
                  {days > 0 ? (
                    <span>
                      Rental duration: <strong>{days} {days === 1 ? 'day' : 'days'}</strong> (both dates
                      included)
                    </span>
                  ) : (
                    <span>Select valid dates to see the rental duration.</span>
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="detail-location">
                    Delivery location <span className="req">*</span>
                  </label>
                  <input
                    id="detail-location"
                    type="text"
                    className="form-control"
                    placeholder="Site address, area or city"
                    value={deliveryLocation}
                    onChange={(event) => {
                      setDeliveryLocation(event.target.value);
                      setFormError('');
                    }}
                    required
                  />
                </div>

                <fieldset className="mb-3">
                  <legend className="form-label">Operator required?</legend>
                  <div className="choice-row">
                    <label className={`choice-pill${operatorRequired ? ' is-selected' : ''}`}>
                      <input
                        type="radio"
                        name="detail-operator"
                        checked={operatorRequired}
                        onChange={() => setOperatorRequired(true)}
                      />
                      Yes, with operator
                    </label>
                    <label className={`choice-pill${!operatorRequired ? ' is-selected' : ''}`}>
                      <input
                        type="radio"
                        name="detail-operator"
                        checked={!operatorRequired}
                        onChange={() => setOperatorRequired(false)}
                      />
                      No, bare rental
                    </label>
                  </div>
                </fieldset>

                <div className="mb-3">
                  <label className="form-label" htmlFor="detail-requirements">
                    Additional requirements
                  </label>
                  <textarea
                    id="detail-requirements"
                    className="form-control"
                    rows={2}
                    placeholder="Site access notes, working hours, extra services…"
                    value={additionalRequirements}
                    onChange={(event) => setAdditionalRequirements(event.target.value)}
                  />
                </div>

                {pricing ? (
                  <div className="estimate-box" aria-live="polite">
                    <div>
                      <span>Base rental ({pricing.billingNote})</span>
                      <strong>{formatINR(pricing.baseRentalCost)}</strong>
                    </div>
                    <div>
                      <span>Transportation</span>
                      <strong>{formatINR(pricing.transportationCharges)}</strong>
                    </div>
                    {operatorRequired ? (
                      <div>
                        <span>Operator charges</span>
                        <strong>{formatINR(pricing.operatorCharges)}</strong>
                      </div>
                    ) : null}
                    <div>
                      <span>Security deposit (refundable)</span>
                      <strong>{formatINR(pricing.securityDeposit)}</strong>
                    </div>
                    <div>
                      <span>GST @ {pricing.gstRate}%</span>
                      <strong>{formatINR(pricing.gstAmount)}</strong>
                    </div>
                    <div className="estimate-box__total">
                      <span>Estimated total</span>
                      <strong>{formatINR(pricing.total)}</strong>
                    </div>
                  </div>
                ) : (
                  <div className="estimate-box estimate-box--empty">Select valid rental dates to see your estimate.</div>
                )}

                {formError || (datesValid && !availability.available && !isUnderMaintenance) ? (
                  <div className="form-alert form-alert--error" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <span>{formError || availability.reason}</span>
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="btn btn-brand btn-lg w-100"
                  disabled={isUnderMaintenance || (datesValid && !availability.available)}
                >
                  Proceed to Booking <ArrowRight size={19} aria-hidden="true" />
                </button>
                <p className="booking-panel__note">
                  <ShieldCheck size={15} aria-hidden="true" /> You will confirm the full delivery address,
                  additional services and final price breakdown in the next step.
                </p>
              </form>
            </aside>
          </div>
        </div>
      </section>

      {lightboxOpen && machine.images.length > 0 ? (
        <div
          className="lightbox no-print"
          role="dialog"
          aria-modal="true"
          aria-label={`${machine.name} photo viewer`}
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            className="lightbox__close"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close photo"
          >
            <X size={22} aria-hidden="true" />
          </button>
          {machine.images.length > 1 ? (
            <button
              type="button"
              className="lightbox__nav lightbox__nav--prev"
              onClick={(event) => {
                event.stopPropagation();
                setActiveImage((index) => (index - 1 + machine.images.length) % machine.images.length);
              }}
              aria-label="Previous photo"
            >
              <ChevronLeft size={24} aria-hidden="true" />
            </button>
          ) : null}
          <img
            className="lightbox__img"
            src={assetUrl(machine.images[activeImage] ?? machine.images[0])}
            alt={`${machine.name} — view ${activeImage + 1}`}
            onClick={(event) => event.stopPropagation()}
          />
          {machine.images.length > 1 ? (
            <button
              type="button"
              className="lightbox__nav lightbox__nav--next"
              onClick={(event) => {
                event.stopPropagation();
                setActiveImage((index) => (index + 1) % machine.images.length);
              }}
              aria-label="Next photo"
            >
              <ChevronRight size={24} aria-hidden="true" />
            </button>
          ) : null}
          <span className="lightbox__caption">
            {machine.name} · Photo {activeImage + 1} of {machine.images.length}
          </span>
        </div>
      ) : null}
    </>
  );
}
