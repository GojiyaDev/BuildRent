import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  MessageSquare,
  Plus,
  TrendingUp,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  getBookingNetRevenue,
  getBookings,
  getOutstandingBalance,
} from '../services/bookingService';
import { getInquiries } from '../services/inquiryService';
import { getMachines, getOperationalStatus } from '../services/machineService';
import { getUsers } from '../services/authService';
import { formatDate, formatINR } from '../utils/format';

export default function AdminDashboard() {
  usePageTitle('Admin Dashboard');
  const machines = useMemo(() => getMachines(), []);
  const bookings = useMemo(() => getBookings(), []);
  const users = useMemo(() => getUsers(), []);
  const inquiries = useMemo(() => getInquiries(), []);
  const [rangeMonths, setRangeMonths] = useState(6);

  const statusCounts = useMemo(() => {
    const counts = { Available: 0, Rented: 0, 'Under Maintenance': 0 };
    machines.forEach((machine) => {
      counts[getOperationalStatus(machine, bookings)] += 1;
    });
    return counts;
  }, [machines, bookings]);

  const totalRevenue = bookings.reduce((sum, booking) => sum + getBookingNetRevenue(booking), 0);
  const pendingPayments = bookings.reduce((sum, booking) => sum + getOutstandingBalance(booking), 0);
  const pendingBookings = bookings.filter((booking) => booking.status === 'Pending').length;
  const completedBookings = bookings.filter((booking) => booking.status === 'Completed').length;

  const monthly = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: rangeMonths }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (rangeMonths - 1 - index), 1);
      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleDateString('en-IN', { month: 'short' }),
        year: date.getFullYear(),
        revenue: 0,
        bookings: 0,
      };
    });
    bookings.forEach((booking) => {
      if (booking.status === 'Cancelled') return;
      const date = new Date(booking.createdAt);
      const month = months.find((item) => item.key === `${date.getFullYear()}-${date.getMonth()}`);
      if (month) {
        month.revenue += booking.amountPaid;
        month.bookings += 1;
      }
    });
    const max = Math.max(...months.map((item) => item.revenue), 1);
    return { months, max };
  }, [bookings, rangeMonths]);

  const recentBookings = bookings.slice(0, 5);
  const pendingList = bookings
    .filter((booking) => booking.status !== 'Cancelled' && getOutstandingBalance(booking) > 0)
    .slice(0, 5);
  const recentInquiries = inquiries.slice(0, 4);

  const stats = [
    { label: 'Total Machines', value: String(machines.length), hint: 'Across all categories', icon: Truck, tone: 'ink' },
    { label: 'Available Machines', value: String(statusCounts.Available), hint: 'Ready for deployment', icon: CheckCircle2, tone: 'green' },
    { label: 'Rented Machines', value: String(statusCounts.Rented), hint: 'On rent today', icon: Wrench, tone: 'amber' },
    { label: 'Total Bookings', value: String(bookings.length), hint: 'All time records', icon: CalendarCheck, tone: 'ink' },
    { label: 'Pending Bookings', value: String(pendingBookings), hint: 'Awaiting confirmation', icon: Clock, tone: 'amber' },
    { label: 'Completed Bookings', value: String(completedBookings), hint: 'Successfully closed', icon: CheckCircle2, tone: 'green' },
    { label: 'Total Revenue', value: formatINR(totalRevenue), hint: 'Collected on active records', icon: CircleDollarSign, tone: 'green' },
    { label: 'Pending Payments', value: formatINR(pendingPayments), hint: 'Outstanding balance', icon: AlertCircle, tone: 'red' },
  ];

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Overview</span>
          <h1>Dashboard</h1>
          <p>Live snapshot of your fleet, bookings, revenue and customer enquiries.</p>
        </div>
        <div className="admin-page-head__actions">
          <Link to="/admin/machines/new" className="btn btn-brand">
            <Plus size={17} aria-hidden="true" /> Add Machine
          </Link>
          <Link to="/admin/bookings" className="btn btn-outline-ink">
            View Bookings <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="admin-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className={`admin-stat admin-stat--${stat.tone}`} key={stat.label}>
              <span className="admin-stat__icon" aria-hidden="true">
                <Icon size={21} />
              </span>
              <div>
                <span className="admin-stat__label">{stat.label}</span>
                <strong>{stat.value}</strong>
                <small>{stat.hint}</small>
              </div>
            </div>
          );
        })}
      </div>

      <div className="row g-4">
        <div className="col-xl-8">
          <div className="admin-card h-100">
            <div className="admin-card__head">
              <div>
                <h2>Revenue — last {rangeMonths} months</h2>
                <p>Collected amount on bookings created in each month, excluding cancelled bookings.</p>
              </div>
              <div className="admin-range">
                <label htmlFor="revenue-range">Range</label>
                <select
                  id="revenue-range"
                  className="form-select form-select-sm"
                  value={rangeMonths}
                  onChange={(event) => setRangeMonths(Number(event.target.value))}
                >
                  <option value={3}>3 months</option>
                  <option value={6}>6 months</option>
                  <option value={12}>12 months</option>
                </select>
                <span className="pill-soft">
                  <TrendingUp size={14} aria-hidden="true" /> {formatINR(monthly.months.reduce((sum, m) => sum + m.revenue, 0))}
                </span>
              </div>
            </div>
            <div className="chart" role="img" aria-label="Bar chart of collected revenue for the last six months">
              {monthly.months.map((month) => (
                <div className="chart__col" key={month.key}>
                  <span className="chart__value">{month.revenue > 0 ? formatINR(month.revenue) : ''}</span>
                  <div className="chart__track">
                    <div
                      className="chart__bar"
                      style={{ height: `${Math.max(month.revenue > 0 ? 6 : 2, (month.revenue / monthly.max) * 100)}%` }}
                      title={`${month.label} ${month.year}: ${formatINR(month.revenue)} from ${month.bookings} ${month.bookings === 1 ? 'booking' : 'bookings'}`}
                    />
                  </div>
                  <span className="chart__label">
                    {month.label}
                    <small>
                      {month.bookings} {month.bookings === 1 ? 'booking' : 'bookings'}
                    </small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-xl-4">
          <div className="admin-card h-100">
            <div className="admin-card__head">
              <div>
                <h2>Fleet status</h2>
                <p>Current operational position of all machines.</p>
              </div>
            </div>
            <div className="fleet-status">
              <div className="fleet-row">
                <div>
                  <span>Available</span>
                  <strong>{statusCounts.Available}</strong>
                </div>
                <div className="fleet-bar">
                  <span style={{ width: `${machines.length ? (statusCounts.Available / machines.length) * 100 : 0}%` }} className="fleet-bar__fill fleet-bar__fill--green" />
                </div>
              </div>
              <div className="fleet-row">
                <div>
                  <span>On rent today</span>
                  <strong>{statusCounts.Rented}</strong>
                </div>
                <div className="fleet-bar">
                  <span style={{ width: `${machines.length ? (statusCounts.Rented / machines.length) * 100 : 0}%` }} className="fleet-bar__fill fleet-bar__fill--amber" />
                </div>
              </div>
              <div className="fleet-row">
                <div>
                  <span>Under maintenance</span>
                  <strong>{statusCounts['Under Maintenance']}</strong>
                </div>
                <div className="fleet-bar">
                  <span style={{ width: `${machines.length ? (statusCounts['Under Maintenance'] / machines.length) * 100 : 0}%` }} className="fleet-bar__fill fleet-bar__fill--red" />
                </div>
              </div>
            </div>
            <div className="admin-mini-list">
              <div>
                <Users size={17} aria-hidden="true" />
                <span>Registered customers</span>
                <strong>{users.length}</strong>
              </div>
              <div>
                <MessageSquare size={17} aria-hidden="true" />
                <span>Open inquiries</span>
                <strong>{inquiries.filter((item) => item.status !== 'Resolved').length}</strong>
              </div>
            </div>
            <Link to="/admin/machines" className="btn btn-outline-ink w-100">
              Manage Fleet <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <div className="row g-4 mt-1">
        <div className="col-xl-8">
          <div className="admin-card h-100">
            <div className="admin-card__head">
              <div>
                <h2>Recent bookings</h2>
                <p>The five latest rental bookings across all customers.</p>
              </div>
              <Link to="/admin/bookings" className="link-btn">
                View all <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <p className="muted-note">No bookings have been created yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="table-custom admin-table">
                  <thead>
                    <tr>
                      <th>Booking</th>
                      <th>Customer</th>
                      <th>Machine</th>
                      <th>Rental period</th>
                      <th className="text-end">Total</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {recentBookings.map((booking) => (
                      <tr key={booking.id}>
                        <td>
                          <strong>{booking.bookingNumber}</strong>
                          <small>{formatDate(booking.createdAt)}</small>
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
                          <small>to {formatDate(booking.rental.endDate)}</small>
                        </td>
                        <td className="text-end">{formatINR(booking.pricing.total)}</td>
                        <td>
                          <StatusBadge status={booking.status} />
                        </td>
                        <td className="text-end">
                          <Link to={`/admin/bookings/${booking.id}`} className="icon-btn" aria-label={`Manage booking ${booking.bookingNumber}`}>
                            <ArrowRight size={17} aria-hidden="true" />
                          </Link>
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
          <div className="admin-card h-100">
            <div className="admin-card__head">
              <div>
                <h2>Pending payments</h2>
                <p>Bookings with an outstanding balance.</p>
              </div>
            </div>
            {pendingList.length === 0 ? (
              <p className="muted-note">No outstanding payments. Every active booking is fully paid.</p>
            ) : (
              <ul className="admin-pending-list">
                {pendingList.map((booking) => (
                  <li key={booking.id}>
                    <div>
                      <strong>{booking.bookingNumber}</strong>
                      <span>
                        {booking.customer.fullName} · {booking.machine.name}
                      </span>
                    </div>
                    <div className="text-end">
                      <strong>{formatINR(getOutstandingBalance(booking))}</strong>
                      <Link to={`/admin/bookings/${booking.id}`} className="link-btn">
                        Manage <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="admin-card mt-4">
        <div className="admin-card__head">
          <div>
            <h2>Recent customer inquiries</h2>
            <p>Latest messages from the Contact Us form.</p>
          </div>
          <Link to="/admin/inquiries" className="link-btn">
            View all <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {recentInquiries.length === 0 ? (
          <p className="muted-note">No customer inquiries yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table-custom admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Subject</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recentInquiries.map((inquiry) => (
                  <tr key={inquiry.id}>
                    <td>
                      <strong>{inquiry.fullName}</strong>
                      <small>{inquiry.email}</small>
                    </td>
                    <td>{inquiry.subject}</td>
                    <td>{formatDate(inquiry.createdAt)}</td>
                    <td>
                      <StatusBadge status={inquiry.status} />
                    </td>
                    <td className="text-end">
                      <Link to="/admin/inquiries" className="link-btn">
                        Open <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
