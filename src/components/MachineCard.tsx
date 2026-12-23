import { ArrowRight, GitCompareArrows, Heart, MapPin, Star } from 'lucide-react';
import { assetUrl } from '../utils/asset';
import { Link } from 'react-router-dom';
import type { Booking, Machine } from '../types';
import { formatINR } from '../utils/format';
import { getOperationalStatus } from '../services/machineService';
import { useShortlist } from '../context/ShortlistContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from './StatusBadge';

interface MachineCardProps {
  machine: Machine;
  bookings: Booking[];
}

export default function MachineCard({ machine, bookings }: MachineCardProps) {
  const status = getOperationalStatus(machine, bookings);
  const blocked = status === 'Under Maintenance';
  const detailPath = `/machinery/${machine.id}`;
  const { isFavorite, isCompared, toggleFavorite, toggleCompare } = useShortlist();
  const { toast } = useToast();
  const favorite = isFavorite(machine.id);
  const compared = isCompared(machine.id);

  const handleFavorite = () => {
    const added = toggleFavorite(machine.id);
    toast(added ? `${machine.name} saved to your list.` : `${machine.name} removed from your list.`, 'success');
  };

  const handleCompare = () => {
    const result = toggleCompare(machine.id);
    if (result === 'full') {
      toast('You can compare up to 3 machines. Remove one from the compare bar first.', 'info');
    }
  };

  return (
    <article className="machine-card h-100">
      <div className="machine-card__tools">
        <button
          type="button"
          className={`machine-card__tool${favorite ? ' is-active' : ''}`}
          onClick={handleFavorite}
          aria-pressed={favorite}
          aria-label={favorite ? `Remove ${machine.name} from saved machines` : `Save ${machine.name}`}
          title={favorite ? 'Remove from saved' : 'Save machine'}
        >
          <Heart size={17} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`machine-card__tool${compared ? ' is-active' : ''}`}
          onClick={handleCompare}
          aria-pressed={compared}
          aria-label={compared ? `Remove ${machine.name} from comparison` : `Add ${machine.name} to comparison`}
          title={compared ? 'Remove from compare' : 'Add to compare'}
        >
          <GitCompareArrows size={17} aria-hidden="true" />
        </button>
      </div>
      <Link to={detailPath} className="machine-card__media" aria-label={`View details for ${machine.name}`}>
        <img src={assetUrl(machine.images[0])} alt={`${machine.name} construction equipment`} loading="lazy" />
        <span className="machine-card__status">
          <StatusBadge status={status} />
        </span>
        <span className="machine-card__category">{machine.category}</span>
      </Link>
      <div className="machine-card__body">
        <div className="machine-card__topline">
          <span className="machine-card__id">{machine.id}</span>
          <span className="machine-card__rating">
            <Star size={15} fill="currentColor" aria-hidden="true" />
            {machine.rating.toFixed(1)}
            <small>({machine.reviewCount > 0 ? machine.reviewCount : 'New'})</small>
          </span>
        </div>
        <h3 className="machine-card__title">
          <Link to={detailPath}>{machine.name}</Link>
        </h3>
        <p className="machine-card__meta">
          {machine.brand} · {machine.model}
        </p>
        <p className="machine-card__location">
          <MapPin size={14} aria-hidden="true" /> {machine.city}, {machine.state}
        </p>
        <p className="machine-card__desc">{machine.description}</p>
        <div className="machine-card__rates">
          <div>
            <span>Daily</span>
            <strong>{formatINR(machine.dailyPrice)}</strong>
          </div>
          <div>
            <span>Weekly</span>
            <strong>{formatINR(machine.weeklyPrice)}</strong>
          </div>
          <div>
            <span>Monthly</span>
            <strong>{formatINR(machine.monthlyPrice)}</strong>
          </div>
        </div>
        <div className="machine-card__actions">
          <Link to={detailPath} className="btn btn-outline-ink btn-sm">
            View Details
          </Link>
          {blocked ? (
            <span className="btn btn-brand btn-sm is-disabled" aria-disabled="true">
              Under Maintenance
            </span>
          ) : (
            <Link to={`/booking?machine=${machine.id}`} className="btn btn-brand btn-sm">
              Book Now <ArrowRight size={15} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
