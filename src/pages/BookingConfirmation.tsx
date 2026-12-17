import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import BookingSummary from '../components/BookingSummary';
import EmptyState from '../components/EmptyState';
import PageHero from '../components/PageHero';
import PriceBreakdownView from '../components/PriceBreakdownView';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getBookingById, getOutstandingBalance } from '../services/bookingService';
import { formatDateTime, formatINR } from '../utils/format';

export default function BookingConfirmation() {
  usePageTitle('Booking Confirmation');
  const { bookingId } = useParams<{ bookingId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const booking = useMemo(() => (bookingId ? getBookingById(bookingId) : undefined), [bookingId]);

  if (!booking || !user || booking.customerId !== user.id) {
    return (
      <section className="section">
        <div className="container">
          <div className="surface-card">
            <EmptyState
              icon={AlertCircle}
              title="Booking not found"
              message="We could not find this booking in your account. Open My Bookings to see your confirmed rentals."
              action={
                <Link to="/my-bookings" className="btn btn-brand">
                  Go to My Bookings
                </Link>
              }
            />
          </div>
        </div>
      </section>
    );
  }

  const outstanding = getOutstandingBalance(booking);
  const isCancelled = booking.status === 'Cancelled';
  const paymentDone = booking.paymentStatus === 'Paid';
  const needsPayment = outstanding > 0 && !isCancelled;
  const dispatchStarted = booking.status === 'In Progress' || booking.status === 'Completed';

  return (
    <>
      <PageHero
        eyebrow="Booking Created"
        title="Booking Confirmation"
        subtitle={`Booking ${booking.bookingNumber} is saved to your account. Review the details below and continue to payment to lock in your rental.`}
      />

      <section className="section section--tight">
        <div className="container">
          <div className={`confirm-banner${isCancelled ? ' confirm-banner--cancelled' : ''}`}>
            <span className="confirm-banner__icon" aria-hidden="true">
              {isCancelled ? <AlertCircle size={32} /> : <CheckCircle2 size={32} />}
            </span>
            <div className="confirm-banner__text">
              <h2>
                {isCancelled
                  ? 'This booking has been cancelled'
                  : `Thank you, ${booking.customer.fullName.split(' ')[0]}. Your machine is reserved.`}
              </h2>
              <p>
                Booking number <strong>{booking.bookingNumber}</strong> · Created on{' '}
                {formatDateTime(booking.createdAt)}
              </p>
              {isCancelled ? (
                <p>{booking.cancellationReason ?? 'This booking is no longer active.'}</p>
              ) : needsPayment ? (
                <p>
                  Complete the payment to confirm your rental. We hold your dates until{' '}
                  <strong>{formatDateTime(booking.paymentDueAt)}</strong>.
                </p>
              ) : (
                <p>Your payment is complete. We will contact you before the rental start date to confirm delivery.</p>
              )}
            </div>
            <div className="confirm-banner__badges">
              <StatusBadge status={booking.status} />
              <StatusBadge status={booking.paymentStatus} />
            </div>
          </div>

          <ol className="status-timeline" aria-label="Booking progress">
            <li className="is-done">
              <span className="status-timeline__dot">
                <Check size={15} aria-hidden="true" />
              </span>
              <div>
                <strong>Booking created</strong>
                <span>{formatDateTime(booking.createdAt)}</span>
              </div>
            </li>
            <li className={isCancelled ? '' : paymentDone ? 'is-done' : 'is-active'}>
              <span className="status-timeline__dot">{paymentDone ? <Check size={15} aria-hidden="true" /> : '2'}</span>
              <div>
                <strong>{paymentDone ? 'Payment received' : booking.paymentStatus === 'Partially Paid' ? 'Balance due' : 'Payment pending'}</strong>
                <span>
                  {booking.amountPaid > 0
                    ? `${formatINR(booking.amountPaid)} paid of ${formatINR(booking.pricing.total)}`
                    : 'Pay online to confirm your rental'}
                </span>
              </div>
            </li>
            <li className={dispatchStarted ? 'is-done' : paymentDone ? 'is-active' : ''}>
              <span className="status-timeline__dot">{dispatchStarted ? <Check size={15} aria-hidden="true" /> : '3'}</span>
              <div>
                <strong>Delivery and dispatch</strong>
                <span>Scheduled for {booking.rental.startDate ? formatDateTime(`${booking.rental.startDate}T08:00:00`) : '—'}</span>
              </div>
            </li>
          </ol>

          <div className="row g-4">
            <div className="col-lg-8">
              <div className="booking-card">
                <div className="booking-card__head">
                  <div>
                    <span className="eyebrow">Booking Details</span>
                    <h2>Rental summary</h2>
                  </div>
                </div>
                <BookingSummary machine={booking.machine} rental={booking.rental} customer={booking.customer} />
              </div>
              <div className="booking-card">
                <div className="booking-card__head">
                  <div>
                    <span className="eyebrow">Billing</span>
                    <h2>Price breakdown</h2>
                  </div>
                </div>
                <PriceBreakdownView
                  pricing={booking.pricing}
                  amountPaid={booking.amountPaid}
                  outstanding={outstanding}
                />
              </div>
            </div>

            <div className="col-lg-4">
              <aside className="sticky-summary">
                <div className="booking-side-card booking-side-card--action">
                  <span className="eyebrow">Next Step</span>
                  <h3>{isCancelled ? 'Booking cancelled' : needsPayment ? 'Complete your payment' : 'You are all set'}</h3>
                  {needsPayment ? (
                    <>
                      <div className="side-total">{formatINR(outstanding)}</div>
                      <p className="muted-note">
                        {booking.amountPaid > 0 ? 'Balance due' : 'Total payable'} for booking{' '}
                        {booking.bookingNumber}. Pay the full amount or a 30% advance.
                      </p>
                      <button
                        type="button"
                        className="btn btn-brand btn-lg w-100"
                        onClick={() => navigate(`/payment/${booking.id}`)}
                      >
                        <CreditCard size={19} aria-hidden="true" /> Proceed to Payment
                      </button>
                      <p className="booking-panel__note">
                        <Clock size={15} aria-hidden="true" /> Payment window closes on{' '}
                        {formatDateTime(booking.paymentDueAt)}.
                      </p>
                    </>
                  ) : isCancelled ? (
                    <>
                      <p className="muted-note">
                        No further payment is needed for this booking. You can review the invoice or book another
                        machine.
                      </p>
                      <Link to="/machinery" className="btn btn-brand w-100">
                        Explore Machinery <ArrowRight size={17} aria-hidden="true" />
                      </Link>
                    </>
                  ) : (
                    <>
                      <p className="muted-note">
                        Your payment is complete and the machine is scheduled for delivery on{' '}
                        {booking.rental.startDate ? booking.rental.startDate.split('-').reverse().join('/') : '—'}.
                      </p>
                      <Link to={`/invoice/${booking.id}`} className="btn btn-brand w-100">
                        <FileText size={17} aria-hidden="true" /> View Invoice
                      </Link>
                    </>
                  )}
                  <Link to={`/invoice/${booking.id}`} className="btn btn-outline-ink w-100">
                    <FileText size={17} aria-hidden="true" /> View Invoice
                  </Link>
                  <Link to={`/my-bookings/${booking.id}`} className="btn btn-ghost w-100">
                    <CalendarDays size={17} aria-hidden="true" /> View Booking Details
                  </Link>
                  <Link to="/my-bookings" className="btn btn-ghost w-100">
                    Go to My Bookings
                  </Link>
                  <p className="booking-panel__note">
                    <ShieldCheck size={15} aria-hidden="true" /> Payments on this website run as a local browser
                    simulation. No real money is transferred.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
