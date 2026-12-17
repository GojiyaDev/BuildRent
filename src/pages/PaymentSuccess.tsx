import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileText,
  Home,
  ReceiptText,
  ShieldCheck,
} from 'lucide-react';
import EmptyState from '../components/EmptyState';
import PageHero from '../components/PageHero';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getBookingById, getOutstandingBalance } from '../services/bookingService';
import { getTransactionsForBooking } from '../services/transactionService';
import { formatDate, formatDateTime, formatINR } from '../utils/format';

export default function PaymentSuccess() {
  usePageTitle('Payment Successful');
  const { bookingId } = useParams<{ bookingId: string }>();
  const { user } = useAuth();

  const booking = useMemo(() => (bookingId ? getBookingById(bookingId) : undefined), [bookingId]);
  const transaction = useMemo(
    () =>
      booking
        ? getTransactionsForBooking(booking.id).find(
            (item) => item.status === 'Successful' && item.reference === booking.latestPaymentReference,
          ) ?? getTransactionsForBooking(booking.id).find((item) => item.status === 'Successful')
        : undefined,
    [booking],
  );

  if (!booking || !user || booking.customerId !== user.id) {
    return (
      <section className="section">
        <div className="container">
          <div className="surface-card">
            <EmptyState
              icon={AlertCircle}
              title="Booking not found"
              message="We could not find this booking in your account."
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

  if (booking.amountPaid <= 0 || !transaction) {
    return (
      <section className="section">
        <div className="container">
          <div className="surface-card">
            <EmptyState
              icon={CreditCard}
              title="No successful payment found"
              message="This booking does not have a completed payment yet. You can continue to the payment page to complete it."
              action={
                booking.status === 'Cancelled' ? (
                  <Link to="/my-bookings" className="btn btn-brand">
                    Go to My Bookings
                  </Link>
                ) : (
                  <Link to={`/payment/${booking.id}`} className="btn btn-brand">
                    Proceed to Payment
                  </Link>
                )
              }
            />
          </div>
        </div>
      </section>
    );
  }

  const outstanding = getOutstandingBalance(booking);
  const fullyPaid = booking.paymentStatus === 'Paid';
  const isCancelled = booking.status === 'Cancelled';

  return (
    <>
      <PageHero
        eyebrow="Payment Complete"
        title={fullyPaid ? 'Payment Successful' : 'Advance Payment Received'}
        subtitle={`Payment for booking ${booking.bookingNumber} has been recorded in this browser.`}
      />

      <section className="section section--tight">
        <div className="container">
          <div className="result-card result-card--success">
            <span className="result-card__icon" aria-hidden="true">
              <CheckCircle2 size={40} />
            </span>
            <h2>{fullyPaid ? 'Your payment was successful' : 'Your advance payment was successful'}</h2>
            <p className="result-card__lead">
              {isCancelled
                ? 'This booking was later cancelled. Any refund due is handled as per the Cancellation Policy.'
                : fullyPaid
                  ? `Booking ${booking.bookingNumber} is confirmed and paid in full. Your machine is scheduled for delivery on ${formatDate(booking.rental.startDate)}.`
                  : `Booking ${booking.bookingNumber} is confirmed with an advance payment. The balance of ${formatINR(outstanding)} is due before dispatch.`}
            </p>
            <div className="result-badges">
              <StatusBadge status={booking.status} />
              <StatusBadge status={booking.paymentStatus} />
            </div>

            <div className="result-grid">
              <div>
                <span>Transaction reference</span>
                <strong className="mono">{transaction.reference}</strong>
              </div>
              <div>
                <span>Amount paid in this transaction</span>
                <strong>{formatINR(transaction.amount)}</strong>
              </div>
              <div>
                <span>Payment method</span>
                <strong>{transaction.method}</strong>
              </div>
              <div>
                <span>Payment date and time</span>
                <strong>{formatDateTime(transaction.createdAt)}</strong>
              </div>
              <div>
                <span>Booking number</span>
                <strong>{booking.bookingNumber}</strong>
              </div>
              <div>
                <span>Machine</span>
                <strong>{booking.machine.name}</strong>
              </div>
              <div>
                <span>Rental period</span>
                <strong>
                  {formatDate(booking.rental.startDate)} – {formatDate(booking.rental.endDate)}
                </strong>
              </div>
              <div>
                <span>Total paid / balance due</span>
                <strong>
                  {formatINR(booking.amountPaid)} / {formatINR(outstanding)}
                </strong>
              </div>
            </div>

            <div className="result-actions">
              {outstanding > 0 && !isCancelled ? (
                <Link to={`/payment/${booking.id}`} className="btn btn-brand btn-lg">
                  <CreditCard size={19} aria-hidden="true" /> Pay Balance {formatINR(outstanding)}
                </Link>
              ) : null}
              <Link to={`/invoice/${booking.id}`} className="btn btn-brand btn-lg">
                <FileText size={19} aria-hidden="true" /> View &amp; Download Invoice
              </Link>
              <Link to={`/my-bookings/${booking.id}`} className="btn btn-outline-ink btn-lg">
                <CalendarDays size={19} aria-hidden="true" /> View Booking
              </Link>
              <Link to="/" className="btn btn-ghost btn-lg">
                <Home size={19} aria-hidden="true" /> Back to Home
              </Link>
            </div>

            <div className="result-note">
              <ShieldCheck size={18} aria-hidden="true" />
              <p>
                This payment was completed in the local browser simulation. No real money was transferred. Only
                the transaction reference, method, amount, status and time are stored.
              </p>
            </div>
          </div>

          <div className="row g-4 mt-4">
            <div className="col-md-6">
              <div className="surface-card next-step-card">
                <ReceiptText size={22} aria-hidden="true" />
                <div>
                  <h3>Your invoice is ready</h3>
                  <p>
                    Invoice totals match this booking and payment. Print it directly or download a PDF copy for
                    your accounts team.
                  </p>
                  <Link to={`/invoice/${booking.id}`} className="text-link text-link--strong">
                    Open Invoice <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="surface-card next-step-card">
                <CalendarDays size={22} aria-hidden="true" />
                <div>
                  <h3>What happens next?</h3>
                  <p>
                    Our delivery coordinator will contact you on {booking.customer.mobile ? `+91 ${booking.customer.mobile}` : 'your registered number'} before the rental start date to confirm site access and delivery time.
                  </p>
                  <Link to="/contact" className="text-link text-link--strong">
                    Contact Rental Support <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
