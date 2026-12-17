import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CreditCard,
  FileText,
  Printer,
  XCircle,
} from 'lucide-react';
import BookingSummary from '../components/BookingSummary';
import EmptyState from '../components/EmptyState';
import PageHero from '../components/PageHero';
import PriceBreakdownView from '../components/PriceBreakdownView';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from '../context/ConfirmContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  canCancelBooking,
  cancelBooking,
  getBookingById,
  getCancelBlockReason,
  getOutstandingBalance,
} from '../services/bookingService';
import { getTransactionsForBooking } from '../services/transactionService';
import { formatDate, formatDateTime, formatINR } from '../utils/format';

export default function BookingDetails() {
  usePageTitle('Booking Details');
  const { bookingId } = useParams<{ bookingId: string }>();
  const { user } = useAuth();
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);

  const booking = useMemo(() => (bookingId ? getBookingById(bookingId) : undefined), [bookingId, version]);
  const transactions = useMemo(
    () => (booking ? getTransactionsForBooking(booking.id) : []),
    [booking, version],
  );

  if (!booking || !user || booking.customerId !== user.id) {
    return (
      <section className="section">
        <div className="container">
          <div className="surface-card">
            <EmptyState
              icon={AlertCircle}
              title="Booking not found"
              message="This booking does not exist in your account, or you do not have access to it."
              action={
                <Link to="/my-bookings" className="btn btn-brand">
                  Back to My Bookings
                </Link>
              }
            />
          </div>
        </div>
      </section>
    );
  }

  const outstanding = getOutstandingBalance(booking);
  const payable = outstanding > 0 && booking.status !== 'Cancelled';
  const cancellable = canCancelBooking(booking);
  const blockReason = getCancelBlockReason(booking);

  const handleCancel = async () => {
    const ok = await confirm({
      title: `Cancel booking ${booking.bookingNumber}?`,
      message:
        'This releases the machine for the selected dates. Any payment already made is handled as per the Cancellation Policy. This action cannot be undone.',
      confirmLabel: 'Cancel Booking',
      cancelLabel: 'Keep Booking',
      tone: 'danger',
    });
    if (!ok) return;
    setBusy(true);
    try {
      cancelBooking(booking.id, user.id);
      toast(`Booking ${booking.bookingNumber} has been cancelled.`, 'info');
      setVersion((value) => value + 1);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The booking could not be cancelled.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Booking Details"
        title={booking.bookingNumber}
        subtitle={`${booking.machine.name} · Booked on ${formatDate(booking.createdAt)}`}
      >
        <div className="page-hero__actions">
          <StatusBadge status={booking.status} />
          <StatusBadge status={booking.paymentStatus} />
        </div>
      </PageHero>

      <section className="section section--tight">
        <div className="container">
          <Link to="/my-bookings" className="back-link back-link--inline">
            <ArrowLeft size={16} aria-hidden="true" /> Back to My Bookings
          </Link>

          {booking.status === 'Cancelled' ? (
            <div className="form-alert form-alert--info" role="status">
              <AlertCircle size={18} aria-hidden="true" />
              <span>
                This booking was cancelled on {formatDateTime(booking.cancelledAt)}.{' '}
                {booking.cancellationReason}
              </span>
            </div>
          ) : null}

          <div className="row g-4">
            <div className="col-lg-8">
              <div className="booking-card">
                <div className="booking-card__head">
                  <div>
                    <span className="eyebrow">Booking Summary</span>
                    <h2>Machine, rental and customer</h2>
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

              <div className="booking-card">
                <div className="booking-card__head">
                  <div>
                    <span className="eyebrow">Payment History</span>
                    <h2>Transactions</h2>
                  </div>
                </div>
                {transactions.length === 0 ? (
                  <p className="muted-note">No payment has been attempted for this booking yet.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table-custom">
                      <thead>
                        <tr>
                          <th>Reference</th>
                          <th>Date</th>
                          <th>Method</th>
                          <th className="text-end">Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.map((transaction) => (
                          <tr key={transaction.id}>
                            <td className="mono">{transaction.reference}</td>
                            <td>{formatDateTime(transaction.createdAt)}</td>
                            <td>{transaction.method}</td>
                            <td className="text-end">{formatINR(transaction.amount)}</td>
                            <td>
                              <StatusBadge status={transaction.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="col-lg-4">
              <aside className="sticky-summary">
                <div className="booking-side-card booking-side-card--action">
                  <span className="eyebrow">Manage Booking</span>
                  <h3>{booking.status === 'Cancelled' ? 'Booking cancelled' : payable ? 'Payment due' : 'Booking active'}</h3>
                  {payable ? (
                    <>
                      <div className="side-total">{formatINR(outstanding)}</div>
                      <p className="muted-note">
                        {booking.amountPaid > 0 ? 'Balance due' : 'Total payable'} for this booking.
                      </p>
                      <Link to={`/payment/${booking.id}`} className="btn btn-brand btn-lg w-100">
                        <CreditCard size={19} aria-hidden="true" />{' '}
                        {booking.amountPaid > 0 ? 'Pay Balance' : 'Pay Now'}
                      </Link>
                    </>
                  ) : null}

                  <Link to={`/invoice/${booking.id}`} className="btn btn-outline-ink w-100">
                    <FileText size={17} aria-hidden="true" /> View Invoice
                  </Link>
                  <Link to={`/invoice/${booking.id}?print=1`} className="btn btn-outline-ink w-100">
                    <Printer size={17} aria-hidden="true" /> Print Invoice
                  </Link>
                  {cancellable ? (
                    <button
                      type="button"
                      className="btn btn-danger-soft w-100"
                      onClick={handleCancel}
                      disabled={busy}
                    >
                      <XCircle size={17} aria-hidden="true" /> {busy ? 'Cancelling…' : 'Cancel Booking'}
                    </button>
                  ) : null}
                  {(booking.status === 'Pending' || booking.status === 'Confirmed') && blockReason ? (
                    <p className="booking-panel__note">
                      <AlertCircle size={15} aria-hidden="true" /> {blockReason}
                    </p>
                  ) : null}

                  <dl className="side-meta">
                    <div>
                      <dt>
                        <CalendarDays size={14} aria-hidden="true" /> Booking date
                      </dt>
                      <dd>{formatDateTime(booking.createdAt)}</dd>
                    </div>
                    <div>
                      <dt>Payment reference</dt>
                      <dd className="mono">{booking.latestPaymentReference ?? '—'}</dd>
                    </div>
                    {booking.status === 'Pending' && booking.amountPaid === 0 ? (
                      <div>
                        <dt>Payment window closes</dt>
                        <dd>{formatDateTime(booking.paymentDueAt)}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
