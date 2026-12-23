import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitCompareArrows, Star, X } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import PageHero from '../components/PageHero';
import { useShortlist } from '../context/ShortlistContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getBookings } from '../services/bookingService';
import { getMachines, getOperationalStatus } from '../services/machineService';
import { assetUrl } from '../utils/asset';
import { formatINR } from '../utils/format';

export default function Compare() {
  usePageTitle('Compare Machinery');
  const { compare, removeCompare } = useShortlist();
  const machines = useMemo(() => getMachines(), []);
  const bookings = useMemo(() => getBookings(), []);
  const selected = compare
    .map((id) => machines.find((machine) => machine.id === id))
    .filter((machine): machine is NonNullable<typeof machine> => Boolean(machine));

  const bestDaily = selected.length > 1 ? Math.min(...selected.map((m) => m.dailyPrice)) : null;
  const bestRating = selected.length > 1 ? Math.max(...selected.map((m) => m.rating)) : null;
  const bestMonthly = selected.length > 1 ? Math.min(...selected.map((m) => m.monthlyPrice)) : null;

  return (
    <>
      <PageHero
        eyebrow="Side by Side"
        title="Compare Machinery"
        subtitle="Check rental rates, specifications and availability of up to three machines side by side. The best value in each row is highlighted in green."
      />
      <section className="section section--tight">
        <div className="container">
          {selected.length === 0 ? (
            <div className="surface-card">
              <EmptyState
                icon={GitCompareArrows}
                title="No machines selected for comparison"
                message="Add up to three machines to compare their rates and specifications. Use the compare button on any machine card."
                action={
                  <Link to="/machinery" className="btn btn-brand">
                    Browse Machinery <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                }
              />
            </div>
          ) : (
            <>
              <p className="mobile-scroll-hint">Swipe sideways on the table to see every machine. The first column stays in place.</p>
              <div className="compare-table-wrap">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th scope="row">Machine</th>
                      {selected.map((machine) => (
                        <th key={machine.id} scope="col">
                          <img
                            className="compare-table__img"
                            src={assetUrl(machine.images[0])}
                            alt={machine.name}
                            loading="lazy"
                          />
                          <div>
                            <Link to={`/machinery/${machine.id}`} className="fw-bold text-decoration-none">
                              {machine.name}
                            </Link>
                            <button
                              type="button"
                              className="link-btn ms-2"
                              onClick={() => removeCompare(machine.id)}
                              aria-label={`Remove ${machine.name} from comparison`}
                            >
                              <X size={14} aria-hidden="true" /> Remove
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Status today</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>{getOperationalStatus(machine, bookings)}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Daily rate</th>
                      {selected.map((machine) => (
                        <td key={machine.id} className={bestDaily === machine.dailyPrice ? 'compare-table__best' : undefined}>
                          {formatINR(machine.dailyPrice)}
                          {bestDaily === machine.dailyPrice ? ' · lowest' : ''}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Weekly rate</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>{formatINR(machine.weeklyPrice)}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Monthly rate</th>
                      {selected.map((machine) => (
                        <td key={machine.id} className={bestMonthly === machine.monthlyPrice ? 'compare-table__best' : undefined}>
                          {formatINR(machine.monthlyPrice)}
                          {bestMonthly === machine.monthlyPrice ? ' · lowest' : ''}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Rating</th>
                      {selected.map((machine) => (
                        <td key={machine.id} className={bestRating === machine.rating ? 'compare-table__best' : undefined}>
                          <Star size={14} fill="currentColor" aria-hidden="true" /> {machine.rating.toFixed(1)} ({machine.reviewCount})
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Category</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>{machine.category}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Brand / Model</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>
                          {machine.brand} · {machine.model}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Year</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>{machine.year}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Operating capacity</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>{machine.operatingCapacity}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Fuel type</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>{machine.fuelType}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Weight</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>{machine.weight}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Location</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>
                          {machine.city}, {machine.state}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Security deposit</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>{formatINR(machine.securityDeposit)}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Book</th>
                      {selected.map((machine) => (
                        <td key={machine.id}>
                          {machine.availability === 'Under Maintenance' ? (
                            <span className="text-muted">Unavailable</span>
                          ) : (
                            <Link to={`/booking?machine=${machine.id}`} className="btn btn-brand btn-sm">
                              Book Now
                            </Link>
                          )}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="catalog-count mt-3">
                Showing {selected.length} of {compare.length} selected machines (maximum 3).
              </p>
            </>
          )}
        </div>
      </section>
    </>
  );
}
