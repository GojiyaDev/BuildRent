import { ADDITIONAL_SERVICES, GST_RATE, MAX_RENTAL_DAYS } from '../data/constants';
import type { Machine, PriceBreakdown } from '../types';
import { formatINR, rentalDaysInclusive } from '../utils/format';

type PricedMachine = Pick<
  Machine,
  | 'dailyPrice'
  | 'weeklyPrice'
  | 'monthlyPrice'
  | 'securityDeposit'
  | 'transportationCharge'
  | 'operatorChargePerDay'
>;

export interface RentalBilling {
  days: number;
  months: number;
  weeks: number;
  extraDays: number;
  baseCost: number;
  note: string;
}

/**
 * Chooses the most economical combination of monthly, weekly and daily rates.
 * A 30-day block uses the monthly rate, a 7-day block uses the weekly rate,
 * and any remaining days use the daily rate.
 */
export function getRentalBilling(machine: PricedMachine, days: number): RentalBilling {
  if (days <= 0) {
    return { days: 0, months: 0, weeks: 0, extraDays: 0, baseCost: 0, note: 'Select rental dates' };
  }
  const months = Math.floor(days / 30);
  const afterMonths = days % 30;
  const weeks = Math.floor(afterMonths / 7);
  const extraDays = afterMonths % 7;
  const baseCost =
    months * machine.monthlyPrice + weeks * machine.weeklyPrice + extraDays * machine.dailyPrice;

  const parts: string[] = [];
  if (months) parts.push(`${months} ${months === 1 ? 'month' : 'months'}`);
  if (weeks) parts.push(`${weeks} ${weeks === 1 ? 'week' : 'weeks'}`);
  if (extraDays) parts.push(`${extraDays} ${extraDays === 1 ? 'day' : 'days'}`);

  let note: string;
  if (days < 7) {
    note = `${days} ${days === 1 ? 'day' : 'days'} × ${formatINR(machine.dailyPrice)}/day`;
  } else if (months === 0) {
    note = parts.join(' + ');
  } else {
    note = `${days} days: ${parts.join(' + ')}`;
  }
  return { days, months, weeks, extraDays, baseCost, note };
}

export function calculatePricing(
  machine: PricedMachine,
  startDate: string,
  endDate: string,
  operatorRequired: boolean,
  serviceIds: string[],
  gstRate: number = GST_RATE,
): PriceBreakdown | null {
  const days = rentalDaysInclusive(startDate, endDate);
  if (days <= 0 || days > MAX_RENTAL_DAYS) return null;

  const billing = getRentalBilling(machine, days);
  const selectedServices = ADDITIONAL_SERVICES.filter((service) => serviceIds.includes(service.id)).map(
    (service) => ({ id: service.id, name: service.name, amount: service.price }),
  );
  const additionalTotal = selectedServices.reduce((sum, service) => sum + service.amount, 0);
  const operatorCharges = operatorRequired ? machine.operatorChargePerDay * days : 0;
  const transportationCharges = machine.transportationCharge;
  const securityDeposit = machine.securityDeposit;
  const taxableAmount = billing.baseCost + transportationCharges + operatorCharges + additionalTotal;
  const subtotal = taxableAmount + securityDeposit;
  const gstAmount = Math.round((taxableAmount * gstRate) / 100);
  const total = subtotal + gstAmount;

  return {
    dailyRate: machine.dailyPrice,
    weeklyRate: machine.weeklyPrice,
    monthlyRate: machine.monthlyPrice,
    rentalDays: days,
    baseRentalCost: billing.baseCost,
    billingNote: billing.note,
    transportationCharges,
    operatorRequired,
    operatorCharges,
    additionalServices: selectedServices,
    additionalTotal,
    securityDeposit,
    subtotal,
    taxableAmount,
    gstRate,
    gstAmount,
    total,
  };
}
