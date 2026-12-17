import { useMemo, useState } from 'react';
import { Eye, Mail, MessageSquare, Phone, Search } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getInquiries, updateInquiryStatus } from '../services/inquiryService';
import type { Inquiry, InquiryStatus } from '../types';
import { formatDateTime } from '../utils/format';

const STATUSES: InquiryStatus[] = ['New', 'In Progress', 'Resolved'];

export default function AdminInquiries() {
  usePageTitle('Customer Inquiries');
  const { toast } = useToast();
  const [version, setVersion] = useState(0);
  const inquiries = useMemo(() => getInquiries(), [version]);
  const [tab, setTab] = useState<'All' | InquiryStatus>('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [statusValue, setStatusValue] = useState<InquiryStatus>('New');
  const [saving, setSaving] = useState(false);

  const counts = {
    All: inquiries.length,
    New: inquiries.filter((item) => item.status === 'New').length,
    'In Progress': inquiries.filter((item) => item.status === 'In Progress').length,
    Resolved: inquiries.filter((item) => item.status === 'Resolved').length,
  };

  const filtered = inquiries.filter((inquiry) => {
    if (tab !== 'All' && inquiry.status !== tab) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${inquiry.fullName} ${inquiry.email} ${inquiry.phone} ${inquiry.subject} ${inquiry.message}`
      .toLowerCase()
      .includes(q);
  });

  const openInquiry = (inquiry: Inquiry) => {
    setSelected(inquiry);
    setStatusValue(inquiry.status);
  };

  const handleUpdate = async () => {
    if (!selected) return;
    if (statusValue === selected.status) {
      toast('Choose a different status to update this inquiry.', 'info');
      return;
    }
    setSaving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      const updated = updateInquiryStatus(selected.id, statusValue);
      toast(`Inquiry from ${updated.fullName} is now marked “${updated.status}”.`);
      setSelected(null);
      setVersion((value) => value + 1);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The inquiry status could not be updated.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Support</span>
          <h1>Inquiry Management</h1>
          <p>Review messages from the Contact Us form, open full details and track each inquiry through to resolution.</p>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-toolbar admin-toolbar--wrap">
          <div className="tab-row" role="tablist" aria-label="Filter inquiries by status">
            {(['All', ...STATUSES] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={tab === item}
                className={`tab-btn${tab === item ? ' is-active' : ''}`}
                onClick={() => setTab(item)}
              >
                {item === 'All' ? 'All Inquiries' : item} ({counts[item]})
              </button>
            ))}
          </div>
          <div className="input-with-icon admin-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              className="form-control"
              placeholder="Search name, email, subject or message"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search inquiries"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No inquiries match this view"
            message="Try another status tab or clear the search."
            action={
              <button
                type="button"
                className="btn btn-outline-ink"
                onClick={() => {
                  setTab('All');
                  setQuery('');
                }}
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table-custom admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Subject</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inquiry) => (
                  <tr key={inquiry.id}>
                    <td>
                      <strong>{inquiry.fullName}</strong>
                      <small>
                        {inquiry.email} · +91 {inquiry.phone}
                      </small>
                    </td>
                    <td>
                      <strong>{inquiry.subject}</strong>
                      <small>{inquiry.message.length > 90 ? `${inquiry.message.slice(0, 90)}…` : inquiry.message}</small>
                    </td>
                    <td>{formatDateTime(inquiry.createdAt)}</td>
                    <td>
                      <StatusBadge status={inquiry.status} />
                    </td>
                    <td className="text-end">
                      <button type="button" className="btn btn-outline-ink btn-sm" onClick={() => openInquiry(inquiry)}>
                        <Eye size={14} aria-hidden="true" /> View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Inquiry — ${selected.subject}` : 'Inquiry'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)} disabled={saving}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-brand"
              onClick={handleUpdate}
              disabled={saving || !selected || statusValue === selected.status}
            >
              {saving ? 'Updating…' : 'Update Status'}
            </button>
          </>
        }
      >
        {selected ? (
          <>
            <div className="inquiry-meta">
              <div>
                <span>From</span>
                <strong>{selected.fullName}</strong>
              </div>
              <div>
                <span>
                  <Mail size={14} aria-hidden="true" /> Email
                </span>
                <a href={`mailto:${selected.email}`}>{selected.email}</a>
              </div>
              <div>
                <span>
                  <Phone size={14} aria-hidden="true" /> Phone
                </span>
                <a href={`tel:+91${selected.phone}`}>+91 {selected.phone}</a>
              </div>
              <div>
                <span>Received</span>
                <strong>{formatDateTime(selected.createdAt)}</strong>
              </div>
              <div>
                <span>Last updated</span>
                <strong>{formatDateTime(selected.updatedAt)}</strong>
              </div>
              <div>
                <span>Current status</span>
                <StatusBadge status={selected.status} />
              </div>
            </div>

            <h3 className="modal-subtitle">Message</h3>
            <div className="inquiry-message">{selected.message}</div>

            <div className="admin-manage-block mt-4">
              <label className="form-label" htmlFor="inquiry-status">
                Update inquiry status
              </label>
              <div className="d-flex flex-wrap gap-2">
                <select
                  id="inquiry-status"
                  className="form-select"
                  value={statusValue}
                  onChange={(event) => setStatusValue(event.target.value as InquiryStatus)}
                  style={{ maxWidth: 260 }}
                >
                  {STATUSES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-ink"
                  onClick={handleUpdate}
                  disabled={saving || statusValue === selected.status}
                >
                  {saving ? 'Updating…' : 'Update Status'}
                </button>
              </div>
              <small className="form-hint">
                New inquiries appear here as soon as a customer submits the Contact Us form.
              </small>
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
