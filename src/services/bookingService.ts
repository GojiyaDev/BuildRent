import {
  CANCELLATION_WINDOW_HOURS,
  GST_RATE,
  MAX_RENTAL_DAYS,
  PAYMENT_HOLD_HOURS,
} from '../data/constants';
import type {
  Booking,
  BookingStatus,
  CustomerDetails,
  Machine,
  PaymentStatus,
  RentalDetails,
} from '../types';
import {
  addDaysISO,
  formatDate,
  hoursUntil,
  isValidISODate,
  rentalDaysInclusive,
  todayISO,
} from '../utils/format';
import {
  cleanMobile,
  isValidEmail,
  isValidMobile,
  isValidPostalCode,
  sanitizeText,
} from '../utils/validation';
import { createInvoiceForBooking, syncInvoiceForBooking } from './invoiceService';
import {
  checkMachineAvailability,
  findBookingConflicts,
  getMachineById,
  getMachines,
} from './machineService';
import { calculatePricing } from './pricingService';
import {
  KEYS,
  readList,
  readSession,
  removeSession,
  uid,
  writeList,
  writeSession,
} from './storageService';
import { appendTransaction } from './transactionService';

export function getBookings(): Booking[] {
  return readList<Booking>(KEYS.bookings).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function getBookingById(id: string): Booking | undefined {
  return readList<Booking>(KEYS.bookings).find((booking) => booking.id === id);
}

export function getBookingsForCustomer(customerId: string): Booking[] {
  return getBookings().filter((booking) => booking.customerId === customerId);
}

export function getOutstandingBalance(booking: Booking): number {
  if (booking.status === 'Cancelled') return 0;
  return Math.max(0, booking.pricing.total - booking.amountPaid);
}

export function getActiveBookingsCount(machineId: string): number {
  return readList<Booking>(KEYS.bookings).filter(
    (booking) =>
      booking.machineId === machineId &&
      (booking.status === 'Confirmed' ||
        booking.status === 'In Progress' ||
        (booking.status === 'Pending' && booking.amountPaid === 0 && booking.paymentDueAt > new Date().toISOString())),
  ).length;
}

export function getCancelBlockReason(booking: Booking): string {
  if (booking.status !== 'Pending' && booking.status !== 'Confirmed') {
    return 'Only pending or confirmed bookings can be cancelled online.';
  }
  const hours = hoursUntil(`${booking.rental.startDate}T00:00:00`);
  if (hours < CANCELLATION_WINDOW_HOURS) {
    return 'Online cancellation closes 48 hours before the rental start date. Please contact support.';
  }
  return '';
}

export function canCancelBooking(booking: Booking): boolean {
  return getCancelBlockReason(booking) === '';
}

export function nextBookingNumber(): string {
  const year = new Date().getFullYear();
  const prefix = `BR-${year}-`;
  const max = readList<Booking>(KEYS.bookings).reduce((highest, booking) => {
    if (!booking.bookingNumber.startsWith(prefix)) return highest;
    const value = Number(booking.bookingNumber.slice(prefix.length));
    return Number.isFinite(value) && value > highest ? value : highest;
  }, 0);
  return `${prefix}${String(max + 1).padStart(4, '0')}`;
}

/**
 * Releases date holds for unpaid pending bookings whose payment window has closed.
 * Called at start-up and before booking or payment actions.
 */
export function expireStaleBookings(): number {
  const all = readList<Booking>(KEYS.bookings);
  const now = Date.now();
  let changed = 0;
  const next = all.map((booking) => {
    if (
      booking.status === 'Pending' &&
      booking.amountPaid === 0 &&
      new Date(booking.paymentDueAt).getTime() <= now
    ) {
      changed += 1;
      return {
        ...booking,
        status: 'Cancelled' as BookingStatus,
        cancelledAt: new Date(now).toISOString(),
        cancellationReason: 'Payment window expired before payment was completed.',
        updatedAt: new Date(now).toISOString(),
      };
    }
    return booking;
  });
  if (changed > 0) writeList(KEYS.bookings, next);
  return changed;
}

export interface CreateBookingInput {
  customerId: string;
  machineId: string;
  rental: Omit<RentalDetails, 'rentalDays'>;
  customer: CustomerDetails;
}

function normalizeCustomer(input: CustomerDetails): CustomerDetails {
  return {
    fullName: sanitizeText(input.fullName),
    email: input.email.trim().toLowerCase(),
    mobile: cleanMobile(input.mobile),
    companyName: sanitizeText(input.companyName),
    billingAddress: sanitizeText(input.billingAddress),
    city: sanitizeText(input.city),
    state: sanitizeText(input.state),
    postalCode: input.postalCode.trim(),
    country: sanitizeText(input.country) || 'India',
  };
}

export function validateCustomerForBooking(customer: CustomerDetails): string | null {
  if (customer.fullName.trim().length < 3) return 'Enter the customer’s full name.';
  if (!isValidEmail(customer.email)) return 'Enter a valid customer email address.';
  if (!isValidMobile(customer.mobile)) return 'Enter a valid 10-digit customer mobile number.';
  if (customer.billingAddress.trim().length < 10) return 'Enter the complete billing address.';
  if (customer.city.trim().length < 2) return 'Enter the billing city.';
  if (customer.state.trim().length < 2) return 'Enter the billing state.';
  if (!isValidPostalCode(customer.postalCode)) return 'Enter a valid 6-digit billing postal code.';
  return null;
}

export function validateRentalForMachine(machine: Machine, rental: Omit<RentalDetails, 'rentalDays'>): string | null {
  const today = todayISO();
  if (!rental.startDate || !isValidISODate(rental.startDate)) return 'Select a valid rental start date.';
  if (!rental.endDate || !isValidISODate(rental.endDate)) return 'Select a valid rental end date.';
  if (rental.startDate < today) return 'The rental start date cannot be in the past.';
  if (rental.endDate < rental.startDate) return 'The rental end date must be on or after the start date.';
  const days = rentalDaysInclusive(rental.startDate, rental.endDate);
  if (days < 1) return 'Select a valid rental period.';
  if (days > MAX_RENTAL_DAYS) return `Rental periods can be up to ${MAX_RENTAL_DAYS} days online. Contact us for longer terms.`;
  if (days < machine.minRentalDays) {
    return `${machine.name} has a minimum rental period of ${machine.minRentalDays} ${machine.minRentalDays === 1 ? 'day' : 'days'}.`;
  }
  if (rental.deliveryAddress.trim().length < 10) return 'Enter the complete delivery address (at least 10 characters).';
  if (rental.city.trim().length < 2) return 'Enter the delivery city.';
  if (rental.state.trim().length < 2) return 'Enter the delivery state.';
  if (!isValidPostalCode(rental.postalCode)) return 'Enter a valid 6-digit delivery postal code.';
  return null;
}

export function createBooking(input: CreateBookingInput): Booking {
  expireStaleBookings();
  const bookings = readList<Booking>(KEYS.bookings);
  const machine = getMachineById(input.machineId);
  if (!machine) throw new Error('The selected machine is no longer available in our inventory.');
  const user = readList<{ id: string; email: string }>(KEYS.users).find((item) => item.id === input.customerId);
  if (!user) throw new Error('Please sign in again before confirming your booking.');

  const rentalError = validateRentalForMachine(machine, input.rental);
  if (rentalError) throw new Error(rentalError);
  const customer = normalizeCustomer(input.customer);
  const customerError = validateCustomerForBooking(customer);
  if (customerError) throw new Error(customerError);

  const availability = checkMachineAvailability(machine, input.rental.startDate, input.rental.endDate, bookings);
  if (!availability.available) throw new Error(availability.reason);

  const days = rentalDaysInclusive(input.rental.startDate, input.rental.endDate);
  const pricing = calculatePricing(
    machine,
    input.rental.startDate,
    input.rental.endDate,
    input.rental.operatorRequired,
    input.rental.additionalServiceIds,
    GST_RATE,
  );
  if (!pricing) throw new Error('The rental period is not valid. Please check the dates and try again.');

  const now = new Date();
  const bookingNumber = nextBookingNumber();
  const booking: Booking = {
    id: uid('bkg'),
    bookingNumber,
    customerId: input.customerId,
    machineId: machine.id,
    machine: {
      id: machine.id,
      name: machine.name,
      category: machine.category,
      brand: machine.brand,
      model: machine.model,
      year: machine.year,
      image: machine.images[0],
      dailyPrice: machine.dailyPrice,
      weeklyPrice: machine.weeklyPrice,
      monthlyPrice: machine.monthlyPrice,
      hourlyPrice: machine.hourlyPrice,
      securityDeposit: machine.securityDeposit,
      transportationCharge: machine.transportationCharge,
      operatorChargePerDay: machine.operatorChargePerDay,
      minRentalDays: machine.minRentalDays,
    },
    rental: {
      startDate: input.rental.startDate,
      endDate: input.rental.endDate,
      rentalDays: days,
      deliveryAddress: sanitizeText(input.rental.deliveryAddress),
      city: sanitizeText(input.rental.city),
      state: sanitizeText(input.rental.state),
      postalCode: input.rental.postalCode.trim(),
      deliveryInstructions: sanitizeText(input.rental.deliveryInstructions),
      operatorRequired: input.rental.operatorRequired,
      additionalServiceIds: ADDITIONAL_SAFE_IDS(input.rental.additionalServiceIds, pricing.additionalServices.map((s) => s.id)),
    },
    customer,
    pricing,
    status: 'Pending',
    paymentStatus: 'Pending',
    amountPaid: 0,
    paymentDueAt: new Date(now.getTime() + PAYMENT_HOLD_HOURS * 3_600_000).toISOString(),
    latestPaymentReference: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  writeList(KEYS.bookings, [...bookings, booking]);
  try {
    createInvoiceForBooking(booking);
  } catch (error) {
    writeList(KEYS.bookings, bookings);
    throw error;
  }
  removeSession(KEYS.bookingDraft);
  removeSession(KEYS.selectedMachine);
  writeSession(KEYS.checkoutBooking, booking.id);
  return booking;
}

function ADDITIONAL_SAFE_IDS(requested: string[], allowed: string[]): string[] {
  return requested.filter((id) => allowed.includes(id));
}

export function persistBookings(bookings: Booking[]): void {
  writeList(KEYS.bookings, bookings);
}

export function cancelBooking(bookingId: string, customerId: string): Booking {
  const bookings = readList<Booking>(KEYS.bookings);
  const index = bookings.findIndex((booking) => booking.id === bookingId);
  if (index === -1) throw new Error('Booking not found.');
  const booking = bookings[index];
  if (booking.customerId !== customerId) throw new Error('You can only manage your own bookings.');
  const blockReason = getCancelBlockReason(booking);
  if (blockReason) throw new Error(blockReason);
  const now = new Date().toISOString();
  const updated: Booking = {
    ...booking,
    status: 'Cancelled',
    cancelledAt: now,
    cancellationReason: 'Cancelled by customer.',
    updatedAt: now,
  };
  const next = [...bookings];
  next[index] = updated;
  writeList(KEYS.bookings, next);
  syncInvoiceForBooking(updated);
  return updated;
}

const ALLOWED_STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['In Progress', 'Completed', 'Cancelled'],
  'In Progress': ['Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
};

export function getAllowedNextStatuses(status: BookingStatus): BookingStatus[] {
  return ALLOWED_STATUS_TRANSITIONS[status] ?? [];
}

export function adminUpdateBookingStatus(bookingId: string, newStatus: BookingStatus): Booking {
  const bookings = readList<Booking>(KEYS.bookings);
  const index = bookings.findIndex((booking) => booking.id === bookingId);
  if (index === -1) throw new Error('Booking not found.');
  const booking = bookings[index];
  if (booking.status === newStatus) return booking;
  if (!ALLOWED_STATUS_TRANSITIONS[booking.status].includes(newStatus)) {
    throw new Error(
      `A booking marked "${booking.status}" cannot be changed to "${newStatus}". Allowed next statuses: ${
        ALLOWED_STATUS_TRANSITIONS[booking.status].join(', ') || 'none'
      }.`,
    );
  }

  // A cancelled booking cannot be reopened from this screen, so active ranges never need rechecking.
  if (newStatus === 'Confirmed' || newStatus === 'In Progress') {
    const machine = getMachines().find((item) => item.id === booking.machineId);
    if (machine && machine.availability === 'Under Maintenance') {
      throw new Error('This machine is marked Under Maintenance. Set it to Available before confirming the booking.');
    }
    const conflicts = findBookingConflicts(
      booking.machineId,
      booking.rental.startDate,
      booking.rental.endDate,
      bookings,
      booking.id,
    );
    if (conflicts.length > 0) {
      throw new Error(
        `Another active booking (${conflicts[0].bookingNumber}) overlaps these rental dates. Resolve it first.`,
      );
    }
  }

  const now = new Date().toISOString();
  const updated: Booking = {
    ...booking,
    status: newStatus,
    updatedAt: now,
    cancelledAt: newStatus === 'Cancelled' ? now : booking.cancelledAt,
    cancellationReason: newStatus === 'Cancelled' ? 'Cancelled by administrator.' : booking.cancellationReason,
    completedAt: newStatus === 'Completed' ? now : booking.completedAt,
  };
  const next = [...bookings];
  next[index] = updated;
  writeList(KEYS.bookings, next);
  syncInvoiceForBooking(updated);
  return updated;
}

/**
 * Administrator payment updates. Paid and Partially Paid add a manual settlement
 * transaction for the difference. Pending and Failed are allowed only when no
 * payment has been recorded, so the invoice ledger always matches the booking.
 */
export function adminUpdatePaymentStatus(bookingId: string, target: PaymentStatus): Booking {
  const bookings = readList<Booking>(KEYS.bookings);
  const index = bookings.findIndex((booking) => booking.id === bookingId);
  if (index === -1) throw new Error('Booking not found.');
  const booking = bookings[index];
  if (booking.status === 'Cancelled') {
    throw new Error('Payments cannot be changed on a cancelled booking.');
  }
  const total = booking.pricing.total;
  const paid = booking.amountPaid;
  let amountPaid = paid;
  let paymentStatus: PaymentStatus = booking.paymentStatus;
  let status: BookingStatus = booking.status;
  let paymentReference = booking.latestPaymentReference;
  let settlementAmount = 0;

  if (target === 'Paid') {
    if (paymentStatus === 'Paid' && paid >= total) return booking;
    settlementAmount = Math.max(0, total - paid);
    amountPaid = total;
    paymentStatus = 'Paid';
  } else if (target === 'Partially Paid') {
    if (paid >= total) throw new Error('This booking is already paid in full.');
    const desired = paid > 0 ? paid : Math.round(total * 0.3);
    settlementAmount = desired - paid;
    if (settlementAmount < 0) throw new Error('Recorded payments cannot be reduced from this screen.');
    if (desired <= 0 || desired >= total) {
      throw new Error('A partial payment must be more than zero and less than the total amount.');
    }
    amountPaid = desired;
    paymentStatus = 'Partially Paid';
  } else {
    if (paid > 0) {
      throw new Error(
        'This booking already has recorded payments. Keep it as Paid or Partially Paid. Handle any refund through the cancellation process.',
      );
    }
    amountPaid = 0;
    paymentStatus = target;
  }

  if (paymentStatus === 'Paid' || paymentStatus === 'Partially Paid') {
    if (status === 'Pending') status = 'Confirmed';
  }

  const now = new Date().toISOString();
  const draftBooking: Booking = {
    ...booking,
    amountPaid,
    paymentStatus,
    status,
    updatedAt: now,
    paymentDueAt: new Date(Date.now() + PAYMENT_HOLD_HOURS * 3_600_000).toISOString(),
  };

  if (settlementAmount > 0) {
    const transaction = appendTransaction({
      booking: draftBooking,
      method: 'Manual Settlement',
      amount: settlementAmount,
      status: 'Successful',
      note:
        target === 'Paid'
          ? 'Payment recorded by administrator. Settlement received outside the online payment page.'
          : 'Advance payment recorded by administrator.',
      createdAt: now,
    });
    paymentReference = transaction.reference;
  } else if (paymentStatus === 'Pending' || paymentStatus === 'Failed') {
    paymentReference = null;
  }

  const updated: Booking = { ...draftBooking, latestPaymentReference: paymentReference };
  const next = [...bookings];
  next[index] = updated;
  writeList(KEYS.bookings, next);
  syncInvoiceForBooking(updated);
  return updated;
}

/** Helper used by dashboards, shown here so all revenue calculations share one rule. */
export function getBookingNetRevenue(booking: Booking): number {
  return booking.status === 'Cancelled' ? 0 : booking.amountPaid;
}

export { addDaysISO, formatDate };
