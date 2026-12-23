import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import MachineCard from '../components/MachineCard';
import PageHero from '../components/PageHero';
import { useShortlist } from '../context/ShortlistContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getBookings } from '../services/bookingService';
import { getMachines } from '../services/machineService';

export default function Favorites() {
  usePageTitle('Saved Machinery');
  const { favorites } = useShortlist();
  const machines = useMemo(() => getMachines(), []);
  const bookings = useMemo(() => getBookings(), []);
  const saved = favorites
    .map((id) => machines.find((machine) => machine.id === id))
    .filter((machine): machine is NonNullable<typeof machine> => Boolean(machine));

  return (
    <>
      <PageHero
        eyebrow="Your Shortlist"
        title="Saved Machinery"
        subtitle="Machines you marked with the heart button. Your list stays in this browser, so you can come back to it later."
      />
      <section className="section section--tight">
        <div className="container">
          {saved.length === 0 ? (
            <div className="surface-card">
              <EmptyState
                icon={Heart}
                title="No saved machines yet"
                message="Tap the heart button on any machine card to save it here for quick access."
                action={
                  <Link to="/machinery" className="btn btn-brand">
                    Browse Machinery <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="row g-4">
              {saved.map((machine) => (
                <div className="col-xxl-4 col-md-6" key={machine.id}>
                  <MachineCard machine={machine} bookings={bookings} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
