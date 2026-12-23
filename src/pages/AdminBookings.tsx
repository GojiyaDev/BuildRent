import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarX2, Download, Search } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getBookings, getOutstandingBalance } from '../services/bookingService';
import type { BookingStatus, PaymentStatus } from '../types';
import { downloadCsv } from '../utils/csv';
import { formatDate, formatINR } from '../utils/format';

const BOOKING_STATUSES: BookingStatus[] = ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'];
const PAYMENT_STATUSES: PaymentStatus[] = ['Pending', 'Paid', 'Failed', 'Partially Paid'];

export default function AdminBookings() {
  usePageTitle('Manage Bookings');
  const bookings = useMemo(() => getBookings(), []);
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [payment, setPayment] = useState('');

  const filtered = bookings.filter((booking) => {
    const q = query.trim().toLowerCase();
    if (
      q &&
      !`${booking.bookingNumber} ${booking.customer.fullName} ${booking.customer.email} ${booking.machine.name} ${booking.machine.id}`
        .toLowerCase()
        .includes(q)
    ) {
      return false;
    }
    if (status && booking.status !== status) return false;
    if (payment && booking.paymentStatus !== payment) return false;
    return true;
  });

  const handleExport = () => {
    downloadCsv(`buildrent-bookings-${new Date().toISOString().slice(0, 10)}.csv`, [
      [
        'Booking number',
        'Booked on',
        'Customer',
        'Email',
        'Company',
        'Machine',
        'Machine ID',
        'Start date',
        'End date',
        'Days',
        'Total (INR)',
        'Paid (INR)',
        'Outstanding (INR)',
        'Payment status',
        'Booking status',
      ],
      ...filtered.map((booking) => [
        booking.bookingNumber,
        booking.createdAt.slice(0, 10),
        booking.customer.fullName,
        booking.customer.email,
        booking.customer.companyName,
        booking.machine.name,
        booking.machine.id,
        booking.rental.startDate,
        booking.rental.endDate,
        booking.rental.rentalDays,
        booking.pricing.total,
        booking.amountPaid,
        getOutstandingBalance(booking),
        booking.paymentStatus,
        booking.status,
      ]),
    ]);
    toast(`Exported ${filtered.length} ${filtered.length === 1 ? 'booking' : 'bookings'} to CSV.`, 'success');
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Rentals</span>
          <h1>Booking Management</h1>
          <p>View every rental booking, open full details, update booking or payment status and access linked invoices.</p>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="input-with-icon admin-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              className="form-control"
              placeholder="Search booking number, customer or machine"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search bookings"
            />
          </div>
          <select
            className="form-select"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by booking status"
          >
            <option value="">All booking statuses</option>
            {BOOKING_STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={payment}
            onChange={(event) => setPayment(event.target.value)}
            aria-label="Filter by payment status"
          >
            <option value="">All payment statuses</option>
            {PAYMENT_STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-outline-ink btn-sm"
            onClick={handleExport}
            disabled={filtered.length === 0}
          >
            <Download size={15} aria-hidden="true" /> Export CSV
          </button>
          <span className="admin-toolbar__count">
            {filtered.length} of {bookings.length} bookings
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title="No bookings match this view"
            message="Try a different search term or clear the status filters."
            action={
              <button
                type="button"
                className="btn btn-outline-ink"
                onClick={() => {
                  setQuery('');
                  setStatus('');
                  setPayment('');
                }}
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <>
            <p className="mobile-scroll-hint">Swipe sideways to see all columns. The booking column stays in place.</p>
            <div className="table-responsive">
              <table className="table-custom admin-table admin-bookings-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Machine</th>
                  <th>Rental period</th>
                  <th className="text-end">Total</th>
                  <th>Payment</th>
                  <th>Booking status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((booking) => {
                  const outstanding = getOutstandingBalance(booking);
                  return (
                    <tr key={booking.id}>
                      <td>
                        <strong>{booking.bookingNumber}</strong>
                        <small>Booked {formatDate(booking.createdAt)}</small>
                      </td>
                      <td>
                        {booking.customer.fullName}
                        <small>{booking.customer.companyName || booking.customer.email}</small>
                      </td>
                      <td>
                        {booking.machine.name}
                        <small>{booking.machine.id}</small>
                      </td>
                      <td>
                        {formatDate(booking.rental.startDate)}
                        <small>
                          to {formatDate(booking.rental.endDate)} · {booking.rental.rentalDays}{' '}
                          {booking.rental.rentalDays === 1 ? 'day' : 'days'}
                        </small>
                      </td>
                      <td className="text-end">
                        <strong>{formatINR(booking.pricing.total)}</strong>
                        <small>
                          Paid {formatINR(booking.amountPaid)}
                          {outstanding > 0 ? ` · Due ${formatINR(outstanding)}` : ''}
                        </small>
                      </td>
                      <td>
                        <StatusBadge status={booking.paymentStatus} />
                      </td>
                      <td>
                        <StatusBadge status={booking.status} />
                      </td>
                      <td className="text-end">
                        <Link to={`/admin/bookings/${booking.id}`} className="btn btn-outline-ink btn-sm">
                          Manage <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
