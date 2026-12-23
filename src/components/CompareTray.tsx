import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { GitCompareArrows, X } from 'lucide-react';
import { useShortlist } from '../context/ShortlistContext';
import { getMachines } from '../services/machineService';
import { assetUrl } from '../utils/asset';

export default function CompareTray() {
  const { compare, removeCompare, clearCompare } = useShortlist();
  const machines = useMemo(() => getMachines(), [compare]);
  const selected = compare
    .map((id) => machines.find((machine) => machine.id === id))
    .filter((machine): machine is NonNullable<typeof machine> => Boolean(machine));

  if (selected.length === 0) return null;

  return (
    <div className="compare-tray no-print" role="region" aria-label="Compare selected machines">
      <div className="compare-tray__thumbs">
        {selected.map((machine) => (
          <img key={machine.id} src={assetUrl(machine.images[0])} alt={machine.name} title={machine.name} />
        ))}
      </div>
      <span className="compare-tray__text">{selected.length} selected to compare</span>
      <div className="compare-tray__actions">
        <Link to="/compare" className="btn btn-brand btn-sm">
          <GitCompareArrows size={15} aria-hidden="true" /> Compare
        </Link>
        <button
          type="button"
          className="compare-tray__clear"
          onClick={clearCompare}
          aria-label="Clear compare list"
          title="Clear compare list"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
