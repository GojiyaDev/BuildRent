import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CreditCard,
  FileText,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import EmptyState from '../components/EmptyState';
import PageHero from '../components/PageHero';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getBookingById, getOutstandingBalance } from '../services/bookingService';
import { getTransactionsForBooking } from '../services/transactionService';
import { formatDateTime, formatINR } from '../utils/format';

export default function PaymentFailed() {
  usePageTitle('Payment Failed');
  const { bookingId } = useParams<{ bookingId: string }>();
  const [searchParams] = useSearchParams();
  const failedRef = searchParams.get('ref');
  const { user } = useAuth();

  const booking = useMemo(() => (bookingId ? getBookingById(bookingId) : undefined), [bookingId]);
  const transaction = useMemo(() => {
    if (!booking) return undefined;
    const all = getTransactionsForBooking(booking.id);
    return (
      all.find((item) => failedRef && item.reference === failedRef) ??
      all.find((item) => item.status === 'Failed')
    );
  }, [booking, failedRef]);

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

  const outstanding = getOutstandingBalance(booking);
  const isPaid = booking.paymentStatus === 'Paid' && outstanding === 0;
  const isCancelled = booking.status === 'Cancelled';

  return (
    <>
      <PageHero
        eyebrow="Payment Not Completed"
        title={isPaid ? 'Payment Status' : 'Payment Failed'}
        subtitle={`Booking ${booking.bookingNumber}`}
      />

      <section className="section section--tight">
        <div className="container">
          {isPaid ? (
            <div className="result-card result-card--success">
              <span className="result-card__icon" aria-hidden="true">
                <ShieldCheck size={38} />
              </span>
              <h2>This booking is now paid in full</h2>
              <p className="result-card__lead">
                A later payment attempt for booking {booking.bookingNumber} was completed successfully. You can
                open the invoice or view your booking.
              </p>
              <div className="result-badges">
                <StatusBadge status={booking.status} />
                <StatusBadge status={booking.paymentStatus} />
              </div>
              <div className="result-actions">
                <Link to={`/invoice/${booking.id}`} className="btn btn-brand btn-lg">
                  <FileText size={19} aria-hidden="true" /> View Invoice
                </Link>
                <Link to={`/my-bookings/${booking.id}`} className="btn btn-outline-ink btn-lg">
                  <CalendarDays size={19} aria-hidden="true" /> View Booking
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="result-card result-card--danger">
                <span className="result-card__icon" aria-hidden="true">
                  <XCircle size={40} />
                </span>
                <h2>The payment could not be completed</h2>
                <p className="result-card__lead">
                  Your bank or payment provider declined this attempt in the local payment simulation. No money
                  was transferred and your booking has not been marked as paid.
                </p>
                <div className="result-badges">
                  <StatusBadge status={booking.status} />
                  <StatusBadge status={booking.paymentStatus} />
                </div>

                <div className="result-grid">
                  <div>
                    <span>Booking number</span>
                    <strong>{booking.bookingNumber}</strong>
                  </div>
                  <div>
                    <span>Machine</span>
                    <strong>{booking.machine.name}</strong>
                  </div>
                  {transaction ? (
                    <>
                      <div>
                        <span>Failed transaction reference</span>
                        <strong className="mono">{transaction.reference}</strong>
                      </div>
                      <div>
                        <span>Attempted amount</span>
                        <strong>{formatINR(transaction.amount)}</strong>
                      </div>
                      <div>
                        <span>Payment method</span>
                        <strong>{transaction.method}</strong>
                      </div>
                      <div>
                        <span>Attempt date and time</span>
                        <strong>{formatDateTime(transaction.createdAt)}</strong>
                      </div>
                    </>
                  ) : null}
                  <div>
                    <span>Amount still due</span>
                    <strong>{formatINR(outstanding)}</strong>
                  </div>
                  <div>
                    <span>Booking status</span>
                    <strong>{isCancelled ? 'Cancelled' : 'Held for payment retry'}</strong>
                  </div>
                </div>

                {isCancelled ? (
                  <div className="result-note result-note--warning">
                    <AlertCircle size={18} aria-hidden="true" />
                    <p>
                      {booking.cancellationReason ?? 'This booking was cancelled.'} It can no longer be paid
                      online. Please create a new booking or contact our rental team.
                    </p>
                  </div>
                ) : (
                  <div className="result-note result-note--info">
                    <ShieldCheck size={18} aria-hidden="true" />
                    <p>
                      Your booking is still available for another attempt. We hold your machine until{' '}
                      <strong>{formatDateTime(booking.paymentDueAt)}</strong>. Choose a payment method and try
                      again, or try the “Payment succeeds” option to complete the payment.
                    </p>
                  </div>
                )}

                <div className="result-actions">
                  {!isCancelled ? (
                    <Link to={`/payment/${booking.id}`} className="btn btn-brand btn-lg">
                      <RefreshCw size={19} aria-hidden="true" /> Retry Payment
                    </Link>
                  ) : null}
                  <Link to="/my-bookings" className="btn btn-outline-ink btn-lg">
                    <ArrowLeft size={19} aria-hidden="true" /> Back to My Bookings
                  </Link>
                  {!isCancelled ? (
                    <Link to={`/my-bookings/${booking.id}`} className="btn btn-ghost btn-lg">
                      <CalendarDays size={19} aria-hidden="true" /> View Booking
                    </Link>
                  ) : (
                    <Link to="/machinery" className="btn btn-ghost btn-lg">
                      Explore Machinery
                    </Link>
                  )}
                </div>
              </div>
              <div className="surface-card next-step-card mt-4">
                <CreditCard size={22} aria-hidden="true" />
                <div>
                  <h3>Why did the payment fail?</h3>
                  <p>
                    This page shows a simulated decline chosen on the payment screen. No card, UPI, bank or wallet
                    credentials were stored. Failed attempts are recorded with a reference, method, amount, status
                    and time so you can retry safely.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
