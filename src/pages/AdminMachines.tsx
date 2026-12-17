import { useMemo, useState } from 'react';
import { assetUrl } from '../utils/asset';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Plus, Search, Trash2, Truck } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { useConfirm } from '../context/ConfirmContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getBookings } from '../services/bookingService';
import {
  deleteMachine,
  getCategories,
  getMachines,
  getOperationalStatus,
} from '../services/machineService';
import { formatINR } from '../utils/format';

export default function AdminMachines() {
  usePageTitle('Manage Machines');
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [version, setVersion] = useState(0);
  const machines = useMemo(() => getMachines(), [version]);
  const bookings = useMemo(() => getBookings(), [version]);
  const categories = useMemo(() => getCategories(), [version]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = machines.filter((machine) => {
    const q = query.trim().toLowerCase();
    if (q && !`${machine.name} ${machine.id} ${machine.brand} ${machine.model}`.toLowerCase().includes(q)) {
      return false;
    }
    if (category && machine.category !== category) return false;
    if (status && getOperationalStatus(machine, bookings) !== status) return false;
    return true;
  });

  const handleDelete = async (id: string, name: string) => {
    const ok = await confirm({
      title: `Delete ${name}?`,
      message:
        'This removes the machine from the catalog. Past bookings keep their saved machine details. Machines with active or upcoming bookings cannot be deleted.',
      confirmLabel: 'Delete Machine',
      cancelLabel: 'Keep Machine',
      tone: 'danger',
    });
    if (!ok) return;
    setBusyId(id);
    try {
      deleteMachine(id);
      toast(`${name} has been removed from the fleet.`, 'info');
      setVersion((value) => value + 1);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The machine could not be deleted.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Fleet</span>
          <h1>Machine Management</h1>
          <p>Add, edit, price and retire machines. Availability status is calculated from maintenance flags and live bookings.</p>
        </div>
        <div className="admin-page-head__actions">
          <Link to="/admin/machines/new" className="btn btn-brand">
            <Plus size={17} aria-hidden="true" /> Add Machine
          </Link>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="input-with-icon admin-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              className="form-control"
              placeholder="Search by machine name, ID, brand or model"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search machines"
            />
          </div>
          <select
            className="form-select"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by availability"
          >
            <option value="">All availability</option>
            <option value="Available">Available</option>
            <option value="Rented">Rented</option>
            <option value="Under Maintenance">Under Maintenance</option>
          </select>
          <span className="admin-toolbar__count">
            {filtered.length} of {machines.length} machines
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No machines match this view"
            message="Clear the search or filters to see the full fleet."
            action={
              <button
                type="button"
                className="btn btn-outline-ink"
                onClick={() => {
                  setQuery('');
                  setCategory('');
                  setStatus('');
                }}
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table-custom admin-table admin-machines-table">
              <thead>
                <tr>
                  <th>Machine</th>
                  <th>Category</th>
                  <th>Brand / Model</th>
                  <th>Rental rates</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((machine) => {
                  const operational = getOperationalStatus(machine, bookings);
                  return (
                    <tr key={machine.id}>
                      <td>
                        <div className="admin-machine-cell">
                          <img src={assetUrl(machine.images[0])} alt="" />
                          <div>
                            <strong>{machine.name}</strong>
                            <small>
                              {machine.id} · {machine.city}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>{machine.category}</td>
                      <td>
                        {machine.brand}
                        <small>{machine.model}</small>
                      </td>
                      <td>
                        <strong>{formatINR(machine.dailyPrice)}/day</strong>
                        <small>
                          {formatINR(machine.weeklyPrice)}/wk · {formatINR(machine.monthlyPrice)}/mo
                        </small>
                      </td>
                      <td>
                        <StatusBadge status={operational} />
                        {machine.availability === 'Under Maintenance' ? (
                          <small className="admin-cell-note">Maintenance flag is on</small>
                        ) : null}
                      </td>
                      <td className="text-end">
                        <div className="admin-row-actions">
                          <Link to={`/machinery/${machine.id}`} target="_blank" rel="noopener noreferrer" className="icon-btn" aria-label={`View ${machine.name} on website`} title="View on website">
                            <Eye size={17} aria-hidden="true" />
                          </Link>
                          <Link to={`/admin/machines/${machine.id}/edit`} className="btn btn-outline-ink btn-sm">
                            <Pencil size={14} aria-hidden="true" /> Edit
                          </Link>
                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            onClick={() => handleDelete(machine.id, machine.name)}
                            disabled={busyId === machine.id}
                          >
                            <Trash2 size={14} aria-hidden="true" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
