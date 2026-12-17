import type { PriceBreakdown } from '../types';
import { formatINR } from '../utils/format';

interface PriceBreakdownViewProps {
  pricing: PriceBreakdown;
  amountPaid?: number;
  outstanding?: number;
  compact?: boolean;
}

export default function PriceBreakdownView({
  pricing,
  amountPaid,
  outstanding,
  compact = false,
}: PriceBreakdownViewProps) {
  const showPayments = amountPaid !== undefined && outstanding !== undefined;
  return (
    <div className={`price-breakdown ${compact ? 'price-breakdown--compact' : ''}`.trim()}>
      <div className="price-row">
        <span>
          Base rental cost
          <small>{pricing.billingNote}</small>
        </span>
        <strong>{formatINR(pricing.baseRentalCost)}</strong>
      </div>
      <div className="price-row">
        <span>
          Transportation charges
          <small>Round-trip mobilisation to your site</small>
        </span>
        <strong>{formatINR(pricing.transportationCharges)}</strong>
      </div>
      {pricing.operatorRequired ? (
        <div className="price-row">
          <span>
            Operator charges
            <small>
              {pricing.rentalDays} {pricing.rentalDays === 1 ? 'day' : 'days'} with a certified operator
            </small>
          </span>
          <strong>{formatINR(pricing.operatorCharges)}</strong>
        </div>
      ) : null}
      {pricing.additionalServices.map((service) => (
        <div className="price-row" key={service.id}>
          <span>{service.name}</span>
          <strong>{formatINR(service.amount)}</strong>
        </div>
      ))}
      <div className="price-row price-row--subtotal">
        <span>Subtotal</span>
        <strong>{formatINR(pricing.subtotal)}</strong>
      </div>
      <div className="price-row">
        <span>
          Security deposit
          <span className="chip-refundable">Refundable</span>
        </span>
        <strong>{formatINR(pricing.securityDeposit)}</strong>
      </div>
      <div className="price-row price-row--tax">
        <span>
          GST @ {pricing.gstRate}%
          <small>On rental, transport, operator and additional services</small>
        </span>
        <strong>{formatINR(pricing.gstAmount)}</strong>
      </div>
      <div className="price-row price-row--total">
        <span>Total payable</span>
        <strong>{formatINR(pricing.total)}</strong>
      </div>
      {showPayments ? (
        <>
          <div className="price-row price-row--paid">
            <span>Amount paid</span>
            <strong>{formatINR(amountPaid ?? 0)}</strong>
          </div>
          <div className="price-row price-row--due">
            <span>Outstanding balance</span>
            <strong>{formatINR(outstanding ?? 0)}</strong>
          </div>
        </>
      ) : null}
    </div>
  );
}
