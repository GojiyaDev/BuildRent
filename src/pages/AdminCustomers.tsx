import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Download, Eye, Mail, MapPin, Phone, Search, Users } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getUsers } from '../services/authService';
import { getBookings } from '../services/bookingService';
import type { User } from '../types';
import { downloadCsv } from '../utils/csv';
import { formatDate, formatINR, initials } from '../utils/format';

export default function AdminCustomers() {
  usePageTitle('Manage Customers');
  const users = useMemo(() => getUsers(), []);
  const bookings = useMemo(() => getBookings(), []);
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<User | null>(null);

  const rows = users
    .map((user) => {
      const customerBookings = bookings.filter((booking) => booking.customerId === user.id);
      const totalSpent = customerBookings.reduce(
        (sum, booking) => sum + (booking.status === 'Cancelled' ? 0 : booking.amountPaid),
        0,
      );
      return { user, bookings: customerBookings, totalSpent };
    })
    .filter(({ user }) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return `${user.firstName} ${user.lastName} ${user.email} ${user.companyName} ${user.mobile} ${user.city}`
        .toLowerCase()
        .includes(q);
    })
    .sort((a, b) => new Date(b.user.createdAt).getTime() - new Date(a.user.createdAt).getTime());

  const selectedBookings = selected
    ? bookings.filter((booking) => booking.customerId === selected.id)
    : [];

  const handleExport = () => {
    downloadCsv(`buildrent-customers-${new Date().toISOString().slice(0, 10)}.csv`, [
      ['Name', 'Email', 'Mobile', 'Company', 'City', 'State', 'Joined', 'Bookings', 'Total spent (INR)'],
      ...rows.map(({ user, bookings: customerBookings, totalSpent }) => [
        `${user.firstName} ${user.lastName}`,
        user.email,
        user.mobile,
        user.companyName,
        user.city,
        user.state,
        user.createdAt.slice(0, 10),
        customerBookings.length,
        totalSpent,
      ]),
    ]);
    toast(`Exported ${rows.length} ${rows.length === 1 ? 'customer' : 'customers'} to CSV.`, 'success');
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Accounts</span>
          <h1>Customer Management</h1>
          <p>View registered customers, their contact details, total business and complete booking history.</p>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="input-with-icon admin-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              className="form-control"
              placeholder="Search by name, email, company, mobile or city"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search customers"
            />
          </div>
          <button
            type="button"
            className="btn btn-outline-ink btn-sm"
            onClick={handleExport}
            disabled={rows.length === 0}
          >
            <Download size={15} aria-hidden="true" /> Export CSV
          </button>
          <span className="admin-toolbar__count">
            {rows.length} of {users.length} customers
          </span>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers match this search"
            message="Try a different name, email address or company."
            action={
              <button type="button" className="btn btn-outline-ink" onClick={() => setQuery('')}>
                Clear Search
              </button>
            }
          />
        ) : (
          <>
            <p className="mobile-scroll-hint">Swipe sideways to see all columns. The customer column stays in place.</p>
            <div className="table-responsive">
              <table className="table-custom admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Company</th>
                  <th>Mobile</th>
                  <th>City</th>
                  <th className="text-end">Bookings</th>
                  <th className="text-end">Total spent</th>
                  <th>Joined</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ user, bookings: customerBookings, totalSpent }) => (
                  <tr key={user.id}>
                    <td>
                      <div className="admin-customer-cell">
                        <span className="avatar avatar--sm">{initials(`${user.firstName} ${user.lastName}`)}</span>
                        <div>
                          <strong>
                            {user.firstName} {user.lastName}
                          </strong>
                          <small>{user.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{user.companyName || '—'}</td>
                    <td>+91 {user.mobile}</td>
                    <td>{user.city}</td>
                    <td className="text-end">{customerBookings.length}</td>
                    <td className="text-end">{formatINR(totalSpent)}</td>
                    <td>{formatDate(user.createdAt)}</td>
                    <td className="text-end">
                      <button type="button" className="btn btn-outline-ink btn-sm" onClick={() => setSelected(user)}>
                        <Eye size={14} aria-hidden="true" /> View History
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Customer History — ${selected.firstName} ${selected.lastName}` : 'Customer History'}
        size="lg"
        footer={
          <button type="button" className="btn btn-outline-ink" onClick={() => setSelected(null)}>
            Close
          </button>
        }
      >
        {selected ? (
          <>
            <div className="customer-profile-grid">
              <div>
                <span>
                  <Mail size={15} aria-hidden="true" /> Email
                </span>
                <strong>{selected.email}</strong>
              </div>
              <div>
                <span>
                  <Phone size={15} aria-hidden="true" /> Mobile
                </span>
                <strong>+91 {selected.mobile}</strong>
              </div>
              <div>
                <span>Company</span>
                <strong>{selected.companyName || 'Individual customer'}</strong>
              </div>
              <div>
                <span>
                  <CalendarDays size={15} aria-hidden="true" /> Customer since
                </span>
                <strong>{formatDate(selected.createdAt, 'long')}</strong>
              </div>
              <div className="customer-profile-grid__wide">
                <span>
                  <MapPin size={15} aria-hidden="true" /> Billing address
                </span>
                <strong>
                  {selected.address}, {selected.city}, {selected.state} – {selected.postalCode}, {selected.country}
                </strong>
              </div>
            </div>

            <h3 className="modal-subtitle">Booking history ({selectedBookings.length})</h3>
            {selectedBookings.length === 0 ? (
              <p className="muted-note">This customer has not created any bookings yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="table-custom admin-table">
                  <thead>
                    <tr>
                      <th>Booking</th>
                      <th>Machine</th>
                      <th>Rental period</th>
                      <th className="text-end">Total</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {selectedBookings.map((booking) => (
                      <tr key={booking.id}>
                        <td>
                          <strong>{booking.bookingNumber}</strong>
                          <small>{formatDate(booking.createdAt)}</small>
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
                          <small className="admin-cell-note">{booking.paymentStatus}</small>
                        </td>
                        <td className="text-end">
                          <Link
                            to={`/admin/bookings/${booking.id}`}
                            className="link-btn"
                            onClick={() => setSelected(null)}
                          >
                            Manage
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}
      </Modal>
    </div>
  );
}
