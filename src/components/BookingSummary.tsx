import { Pencil } from 'lucide-react';
import { ADDITIONAL_SERVICES } from '../data/constants';
import type { CustomerDetails, Machine, MachineSnapshot, RentalDetails } from '../types';
import { assetUrl } from '../utils/asset';
import { formatDate, formatINR } from '../utils/format';

interface BookingSummaryProps {
  machine: Machine | MachineSnapshot;
  rental: RentalDetails;
  customer: CustomerDetails;
  onEdit?: (step: number) => void;
}

function isFullMachine(machine: Machine | MachineSnapshot): machine is Machine {
  return 'images' in machine;
}

export default function BookingSummary({ machine, rental, customer, onEdit }: BookingSummaryProps) {
  const image = isFullMachine(machine) ? machine.images[0] : machine.image;
  const serviceNames = ADDITIONAL_SERVICES.filter((service) =>
    rental.additionalServiceIds.includes(service.id),
  ).map((service) => service.name);

  return (
    <div className="summary-grid">
      <section className="summary-block">
        <header className="summary-block__header">
          <h3>Selected machinery</h3>
          {onEdit ? (
            <button type="button" className="link-btn" onClick={() => onEdit(1)}>
              <Pencil size={14} aria-hidden="true" /> Change
            </button>
          ) : null}
        </header>
        <div className="summary-machine">
          <img src={assetUrl(image)} alt={machine.name} loading="lazy" />
          <div>
            <strong>{machine.name}</strong>
            <span>
              {machine.id} · {machine.category}
            </span>
            <span>
              {machine.brand} {machine.model}
            </span>
            <span className="summary-machine__price">{formatINR(machine.dailyPrice)}/day</span>
          </div>
        </div>
      </section>

      <section className="summary-block">
        <header className="summary-block__header">
          <h3>Rental and delivery</h3>
          {onEdit ? (
            <button type="button" className="link-btn" onClick={() => onEdit(2)}>
              <Pencil size={14} aria-hidden="true" /> Edit
            </button>
          ) : null}
        </header>
        <dl className="summary-list">
          <div>
            <dt>Rental period</dt>
            <dd>
              {formatDate(rental.startDate)} – {formatDate(rental.endDate)} ({rental.rentalDays}{' '}
              {rental.rentalDays === 1 ? 'day' : 'days'})
            </dd>
          </div>
          <div>
            <dt>Operator</dt>
            <dd>{rental.operatorRequired ? 'Required (certified operator)' : 'Not required'}</dd>
          </div>
          <div>
            <dt>Delivery address</dt>
            <dd>
              {rental.deliveryAddress}, {rental.city}, {rental.state} – {rental.postalCode}
            </dd>
          </div>
          {rental.deliveryInstructions ? (
            <div>
              <dt>Delivery instructions</dt>
              <dd>{rental.deliveryInstructions}</dd>
            </div>
          ) : null}
          <div>
            <dt>Additional services</dt>
            <dd>{serviceNames.length ? serviceNames.join(', ') : 'None selected'}</dd>
          </div>
        </dl>
      </section>

      <section className="summary-block">
        <header className="summary-block__header">
          <h3>Customer and billing</h3>
          {onEdit ? (
            <button type="button" className="link-btn" onClick={() => onEdit(3)}>
              <Pencil size={14} aria-hidden="true" /> Edit
            </button>
          ) : null}
        </header>
        <dl className="summary-list">
          <div>
            <dt>Customer name</dt>
            <dd>{customer.fullName}</dd>
          </div>
          {customer.companyName ? (
            <div>
              <dt>Company</dt>
              <dd>{customer.companyName}</dd>
            </div>
          ) : null}
          <div>
            <dt>Email</dt>
            <dd>{customer.email}</dd>
          </div>
          <div>
            <dt>Mobile</dt>
            <dd>+91 {customer.mobile}</dd>
          </div>
          <div>
            <dt>Billing address</dt>
            <dd>
              {customer.billingAddress}, {customer.city}, {customer.state} – {customer.postalCode},{' '}
              {customer.country}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
