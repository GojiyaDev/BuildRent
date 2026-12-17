import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  FileText,
  Printer,
  Save,
  ShieldCheck,
} from 'lucide-react';
import BookingSummary from '../components/BookingSummary';
import EmptyState from '../components/EmptyState';
import PriceBreakdownView from '../components/PriceBreakdownView';
import StatusBadge from '../components/StatusBadge';
import { useConfirm } from '../context/ConfirmContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  adminUpdateBookingStatus,
  adminUpdatePaymentStatus,
  getAllowedNextStatuses,
  getBookingById,
  getOutstandingBalance,
} from '../services/bookingService';
import { getInvoiceByBookingId } from '../services/invoiceService';
import { getTransactionsForBooking } from '../services/transactionService';
import type { BookingStatus, PaymentStatus } from '../types';
import { formatDate, formatDateTime, formatINR } from '../utils/format';

export default function AdminBookingDetails() {
  const { bookingId } = useParams<{ bookingId: string }>();
  usePageTitle('Booking Details');
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [version, setVersion] = useState(0);
  const [statusValue, setStatusValue] = useState<BookingStatus | ''>('');
  const [paymentAction, setPaymentAction] = useState<PaymentStatus | ''>('');
  const [busy, setBusy] = useState<'status' | 'payment' | null>(null);

  const booking = useMemo(() => (bookingId ? getBookingById(bookingId) : undefined), [bookingId, version]);
  const transactions = useMemo(
    () => (booking ? getTransactionsForBooking(booking.id) : []),
    [booking, version],
  );
  const invoice = useMemo(() => (booking ? getInvoiceByBookingId(booking.id) : undefined), [booking, version]);

  if (!booking) {
    return (
      <div className="admin-page">
        <div className="admin-card">
          <EmptyState
            icon={AlertCircle}
            title="Booking not found"
            message="This booking record does not exist in this browser."
            action={
              <Link to="/admin/bookings" className="btn btn-brand">
                Back to Bookings
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const outstanding = getOutstandingBalance(booking);
  const nextStatuses = getAllowedNextStatuses(booking.status);
  const statusOptions: BookingStatus[] = [booking.status, ...nextStatuses];
  const selectedStatus = statusValue || booking.status;
  const isCancelled = booking.status === 'Cancelled';

  const paymentOptions: { value: PaymentStatus; label: string }[] = [];
  if (!isCancelled) {
    if (booking.paymentStatus !== 'Paid' || booking.amountPaid < booking.pricing.total) {
      paymentOptions.push({
        value: 'Paid',
        label:
          booking.amountPaid > 0
            ? `Mark balance as paid in full (${formatINR(booking.pricing.total - booking.amountPaid)})`
            : 'Mark as paid in full',
      });
    }
    if (booking.amountPaid === 0) {
      paymentOptions.push({
        value: 'Partially Paid',
        label: `Record 30% advance (${formatINR(Math.round(booking.pricing.total * 0.3))})`,
      });
      paymentOptions.push({ value: 'Pending', label: 'Mark payment as pending' });
      paymentOptions.push({ value: 'Failed', label: 'Mark payment as failed' });
    }
  }

  const handleStatusUpdate = async () => {
    if (selectedStatus === booking.status) {
      toast('Select a different status to update this booking.', 'info');
      return;
    }
    if (selectedStatus === 'Cancelled') {
      const ok = await confirm({
        title: `Cancel booking ${booking.bookingNumber}?`,
        message:
          'The machine dates will be released. Any payment already recorded stays on the invoice and is handled as per the Cancellation Policy.',
        confirmLabel: 'Cancel Booking',
        cancelLabel: 'Keep Booking',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setBusy('status');
    try {
      const updated = adminUpdateBookingStatus(booking.id, selectedStatus);
      toast(`Booking ${updated.bookingNumber} is now marked “${updated.status}”.`);
      setStatusValue('');
      setVersion((value) => value + 1);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The booking status could not be updated.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handlePaymentUpdate = async () => {
    if (!paymentAction) {
      toast('Choose a payment update first.', 'info');
      return;
    }
    const label = paymentOptions.find((option) => option.value === paymentAction)?.label ?? paymentAction;
    const ok = await confirm({
      title: 'Apply this payment update?',
      message: `${label}. A manual settlement transaction will be recorded if money is added. The invoice will be updated to match the booking.`,
      confirmLabel: 'Apply Update',
      cancelLabel: 'Cancel',
      tone: 'primary',
    });
    if (!ok) return;
    setBusy('payment');
    try {
      const updated = adminUpdatePaymentStatus(booking.id, paymentAction);
      toast(`Payment status updated to “${updated.paymentStatus}”. The invoice is in sync.`);
      setPaymentAction('');
      setVersion((value) => value + 1);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The payment status could not be updated.', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <Link to="/admin/bookings" className="back-link back-link--inline">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Bookings
          </Link>
          <h1>Booking {booking.bookingNumber}</h1>
          <p>
            Created on {formatDateTime(booking.createdAt)} · Last updated {formatDateTime(booking.updatedAt)}
          </p>
          <div className="admin-page-head__badges">
            <StatusBadge status={booking.status} />
            <StatusBadge status={booking.paymentStatus} />
          </div>
        </div>
        <div className="admin-page-head__actions">
          <Link to={`/invoice/${booking.id}`} className="btn btn-brand">
            <FileText size={17} aria-hidden="true" /> View Invoice
          </Link>
          <Link to={`/invoice/${booking.id}?print=1`} className="btn btn-outline-ink">
            <Printer size={17} aria-hidden="true" /> Print Invoice
          </Link>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-xl-8">
          <div className="admin-card">
            <div className="admin-card__head">
              <div>
                <h2>Booking details</h2>
                <p>Machine, rental, delivery and customer information saved with this booking.</p>
              </div>
            </div>
            <BookingSummary machine={booking.machine} rental={booking.rental} customer={booking.customer} />
          </div>

          <div className="admin-card">
            <div className="admin-card__head">
              <div>
                <h2>Price breakdown and payments</h2>
                <p>Invoice totals always match these booking values.</p>
              </div>
            </div>
            <PriceBreakdownView
              pricing={booking.pricing}
              amountPaid={booking.amountPaid}
              outstanding={outstanding}
            />
          </div>

          <div className="admin-card">
            <div className="admin-card__head">
              <div>
                <h2>Transaction records</h2>
                <p>Every payment attempt, settlement and failed attempt linked to this booking.</p>
              </div>
            </div>
            {transactions.length === 0 ? (
              <p className="muted-note">No payment transactions have been recorded for this booking.</p>
            ) : (
              <div className="table-responsive">
                <table className="table-custom admin-table">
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
                        <td>
                          <strong className="mono">{transaction.reference}</strong>
                          <small>{transaction.note}</small>
                        </td>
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

        <div className="col-xl-4">
          <div className="admin-card admin-manage-card">
            <div className="admin-card__head">
              <div>
                <h2>Manage booking</h2>
                <p>Update the rental status and record payment changes.</p>
              </div>
            </div>

            <div className="admin-manage-block">
              <label className="form-label" htmlFor="admin-booking-status">
                Booking status
              </label>
              <select
                id="admin-booking-status"
                className="form-select"
                value={selectedStatus}
                onChange={(event) => setStatusValue(event.target.value as BookingStatus)}
                disabled={nextStatuses.length === 0}
              >
                {statusOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                    {item === booking.status ? ' (current)' : ''}
                  </option>
                ))}
              </select>
              <small className="form-hint">
                {nextStatuses.length > 0
                  ? `Allowed next statuses: ${nextStatuses.join(', ')}.`
                  : 'This booking is in a final status and cannot be moved to another status.'}
              </small>
              <button
                type="button"
                className="btn btn-ink w-100"
                onClick={handleStatusUpdate}
                disabled={busy !== null || nextStatuses.length === 0 || selectedStatus === booking.status}
              >
                <Save size={16} aria-hidden="true" /> {busy === 'status' ? 'Updating…' : 'Save Booking Status'}
              </button>
            </div>

            <hr className="admin-divider" />

            <div className="admin-manage-block">
              <label className="form-label" htmlFor="admin-payment-status">
                Payment status update
              </label>
              {paymentOptions.length > 0 ? (
                <>
                  <select
                    id="admin-payment-status"
                    className="form-select"
                    value={paymentAction}
                    onChange={(event) => setPaymentAction(event.target.value as PaymentStatus | '')}
                  >
                    <option value="">Choose an update</option>
                    {paymentOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <small className="form-hint">
                    Paid and Partially Paid updates add a manual settlement transaction for the difference.
                    Pending and Failed are allowed only when no payment is recorded.
                  </small>
                  <button
                    type="button"
                    className="btn btn-brand w-100"
                    onClick={handlePaymentUpdate}
                    disabled={busy !== null || !paymentAction}
                  >
                    <CreditCard size={16} aria-hidden="true" /> {busy === 'payment' ? 'Applying…' : 'Apply Payment Update'}
                  </button>
                </>
              ) : (
                <p className="muted-note">
                  {isCancelled
                    ? 'Payments are locked because this booking is cancelled.'
                    : 'This booking is paid in full. No further payment update is needed.'}
                </p>
              )}
            </div>

            <div className="admin-manage-summary">
              <div>
                <span>Total</span>
                <strong>{formatINR(booking.pricing.total)}</strong>
              </div>
              <div>
                <span>Paid</span>
                <strong>{formatINR(booking.amountPaid)}</strong>
              </div>
              <div>
                <span>Outstanding</span>
                <strong>{formatINR(outstanding)}</strong>
              </div>
            </div>
            <p className="booking-panel__note">
              <ShieldCheck size={15} aria-hidden="true" /> Payment credentials are never stored. Only transaction
              references, methods, amounts, statuses and timestamps are kept.
            </p>
          </div>

          <div className="admin-card">
            <div className="admin-card__head">
              <div>
                <h2>Linked invoice</h2>
                <p>Generated from this booking record.</p>
              </div>
            </div>
            {invoice ? (
              <dl className="side-meta">
                <div>
                  <dt>Invoice number</dt>
                  <dd className="mono">{invoice.invoiceNumber}</dd>
                </div>
                <div>
                  <dt>Invoice date</dt>
                  <dd>{formatDate(invoice.invoiceDate)}</dd>
                </div>
                <div>
                  <dt>Payment reference</dt>
                  <dd className="mono">{invoice.paymentReference || '—'}</dd>
                </div>
                <div>
                  <dt>Payment status</dt>
                  <dd>
                    <StatusBadge status={invoice.paymentStatus} />
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="muted-note">No invoice is linked to this booking yet.</p>
            )}
            <Link to={`/invoice/${booking.id}`} className="btn btn-outline-ink w-100">
              <FileText size={16} aria-hidden="true" /> Open Invoice
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
