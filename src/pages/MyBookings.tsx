import { useMemo, useState } from 'react';
import { assetUrl } from '../utils/asset';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  Clock,
  CreditCard,
  Eye,
  FileText,
  IndianRupee,
  MapPin,
  Printer,
  Search,
  XCircle,
} from 'lucide-react';
import EmptyState from '../components/EmptyState';
import PageHero from '../components/PageHero';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from '../context/ConfirmContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  canCancelBooking,
  cancelBooking,
  getBookingsForCustomer,
  getCancelBlockReason,
  getOutstandingBalance,
} from '../services/bookingService';
import { formatDate, formatDateTime, formatINR } from '../utils/format';

type TabKey = 'all' | 'active' | 'completed' | 'cancelled';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: 'All Bookings' },
  { key: 'active', label: 'Active & Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function MyBookings() {
  usePageTitle('My Bookings');
  const { user } = useAuth();
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState(() => (user ? getBookingsForCustomer(user.id) : []));
  const [tab, setTab] = useState<TabKey>('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = () => {
    if (user) setBookings(getBookingsForCustomer(user.id));
  };

  const stats = useMemo(() => {
    const active = bookings.filter((b) => ['Pending', 'Confirmed', 'In Progress'].includes(b.status)).length;
    const paid = bookings.reduce((sum, b) => sum + (b.status === 'Cancelled' ? 0 : b.amountPaid), 0);
    const outstanding = bookings.reduce((sum, b) => sum + getOutstandingBalance(b), 0);
    return { total: bookings.length, active, paid, outstanding };
  }, [bookings]);

  const filtered = bookings.filter((booking) => {
    if (tab === 'active' && !['Pending', 'Confirmed', 'In Progress'].includes(booking.status)) return false;
    if (tab === 'completed' && booking.status !== 'Completed') return false;
    if (tab === 'cancelled' && booking.status !== 'Cancelled') return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${booking.bookingNumber} ${booking.machine.name} ${booking.machine.id} ${booking.rental.city}`
      .toLowerCase()
      .includes(q);
  });

  const handleCancel = async (bookingId: string, bookingNumber: string) => {
    const ok = await confirm({
      title: `Cancel booking ${bookingNumber}?`,
      message:
        'This releases the machine for the selected dates. Any payment already made is handled as per the Cancellation Policy. This action cannot be undone.',
      confirmLabel: 'Cancel Booking',
      cancelLabel: 'Keep Booking',
      tone: 'danger',
    });
    if (!ok || !user) return;
    setBusyId(bookingId);
    try {
      cancelBooking(bookingId, user.id);
      toast(`Booking ${bookingNumber} has been cancelled.`, 'info');
      reload();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The booking could not be cancelled.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Customer Account"
        title="My Bookings"
        subtitle="Track every rental, check payment status, pay a balance, download invoices or cancel an eligible booking."
      >
        <div className="page-hero__actions">
          <Link to="/machinery" className="btn btn-brand">
            Book New Equipment
          </Link>
        </div>
      </PageHero>

      <section className="section section--tight">
        <div className="container">
          <div className="account-stats">
            <div className="account-stat">
              <span className="account-stat__icon">
                <CalendarDays size={20} aria-hidden="true" />
              </span>
              <div>
                <span>Total bookings</span>
                <strong>{stats.total}</strong>
              </div>
            </div>
            <div className="account-stat">
              <span className="account-stat__icon">
                <Clock size={20} aria-hidden="true" />
              </span>
              <div>
                <span>Active and upcoming</span>
                <strong>{stats.active}</strong>
              </div>
            </div>
            <div className="account-stat">
              <span className="account-stat__icon">
                <IndianRupee size={20} aria-hidden="true" />
              </span>
              <div>
                <span>Total paid</span>
                <strong>{formatINR(stats.paid)}</strong>
              </div>
            </div>
            <div className="account-stat">
              <span className="account-stat__icon">
                <CreditCard size={20} aria-hidden="true" />
              </span>
              <div>
                <span>Outstanding balance</span>
                <strong>{formatINR(stats.outstanding)}</strong>
              </div>
            </div>
          </div>

          <div className="booking-toolbar">
            <div className="tab-row" role="tablist" aria-label="Filter bookings">
              {TABS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.key}
                  className={`tab-btn${tab === item.key ? ' is-active' : ''}`}
                  onClick={() => setTab(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="input-with-icon booking-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                className="form-control"
                placeholder="Search booking number or machine"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search bookings"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="surface-card">
              {bookings.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="No bookings yet"
                  message="When you book a machine, it will appear here with its rental dates, payment status and invoice."
                  action={
                    <Link to="/machinery" className="btn btn-brand">
                      Explore Machinery
                    </Link>
                  }
                />
              ) : (
                <EmptyState
                  icon={Search}
                  title="No bookings match this view"
                  message="Try another tab or clear the search to see all your bookings."
                  action={
                    <button
                      type="button"
                      className="btn btn-outline-ink"
                      onClick={() => {
                        setTab('all');
                        setQuery('');
                      }}
                    >
                      Clear Filters
                    </button>
                  }
                />
              )}
            </div>
          ) : (
            <div className="booking-list">
              {filtered.map((booking) => {
                const outstanding = getOutstandingBalance(booking);
                const cancellable = canCancelBooking(booking);
                const payable = outstanding > 0 && booking.status !== 'Cancelled';
                const blockReason = getCancelBlockReason(booking);
                return (
                  <article className="booking-item" key={booking.id}>
                    <Link
                      to={`/my-bookings/${booking.id}`}
                      className="booking-item__media"
                      aria-label={`View booking ${booking.bookingNumber}`}
                    >
                      <img src={assetUrl(booking.machine.image)} alt={booking.machine.name} loading="lazy" />
                    </Link>
                    <div className="booking-item__body">
                      <div className="booking-item__head">
                        <div>
                          <span className="booking-item__number">{booking.bookingNumber}</span>
                          <h2>
                            <Link to={`/my-bookings/${booking.id}`}>{booking.machine.name}</Link>
                          </h2>
                          <p>
                            {booking.machine.id} · {booking.machine.category} · {booking.rental.city},{' '}
                            {booking.rental.state}
                          </p>
                        </div>
                        <div className="booking-item__badges">
                          <StatusBadge status={booking.status} />
                          <StatusBadge status={booking.paymentStatus} />
                        </div>
                      </div>

                      <div className="booking-item__facts">
                        <div>
                          <span>
                            <CalendarDays size={15} aria-hidden="true" /> Rental period
                          </span>
                          <strong>
                            {formatDate(booking.rental.startDate)} – {formatDate(booking.rental.endDate)}
                          </strong>
                          <small>
                            {booking.rental.rentalDays} {booking.rental.rentalDays === 1 ? 'day' : 'days'}
                          </small>
                        </div>
                        <div>
                          <span>
                            <Clock size={15} aria-hidden="true" /> Booked on
                          </span>
                          <strong>{formatDate(booking.createdAt)}</strong>
                          <small>{formatDateTime(booking.createdAt).split(', ').slice(-1)[0]}</small>
                        </div>
                        <div>
                          <span>
                            <MapPin size={15} aria-hidden="true" /> Delivery city
                          </span>
                          <strong>
                            {booking.rental.city}, {booking.rental.state}
                          </strong>
                          <small>{booking.rental.postalCode}</small>
                        </div>
                        <div>
                          <span>
                            <IndianRupee size={15} aria-hidden="true" /> Total amount
                          </span>
                          <strong>{formatINR(booking.pricing.total)}</strong>
                          <small>
                            Paid {formatINR(booking.amountPaid)}
                            {outstanding > 0 ? ` · Balance ${formatINR(outstanding)}` : ''}
                          </small>
                        </div>
                      </div>

                      <div className="booking-item__actions">
                        <Link to={`/my-bookings/${booking.id}`} className="btn btn-outline-ink btn-sm">
                          <Eye size={15} aria-hidden="true" /> View Details
                        </Link>
                        <Link to={`/invoice/${booking.id}`} className="btn btn-outline-ink btn-sm">
                          <FileText size={15} aria-hidden="true" /> View Invoice
                        </Link>
                        <Link to={`/invoice/${booking.id}?print=1`} className="btn btn-outline-ink btn-sm">
                          <Printer size={15} aria-hidden="true" /> Print Invoice
                        </Link>
                        {payable ? (
                          <Link to={`/payment/${booking.id}`} className="btn btn-brand btn-sm">
                            <CreditCard size={15} aria-hidden="true" />{' '}
                            {booking.amountPaid > 0 ? 'Pay Balance' : 'Pay Now'}
                          </Link>
                        ) : null}
                        {cancellable ? (
                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            onClick={() => handleCancel(booking.id, booking.bookingNumber)}
                            disabled={busyId === booking.id}
                          >
                            <XCircle size={15} aria-hidden="true" /> Cancel Booking
                          </button>
                        ) : null}
                      </div>
                      {(booking.status === 'Pending' || booking.status === 'Confirmed') && blockReason ? (
                        <p className="booking-item__hint">
                          <AlertCircle size={14} aria-hidden="true" /> {blockReason}
                        </p>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
