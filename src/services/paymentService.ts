import { ADVANCE_RATE } from '../data/constants';
import type { Booking, PaymentMethod, Transaction } from '../types';
import { expireStaleBookings, getBookingById, getOutstandingBalance } from './bookingService';
import { syncInvoiceForBooking } from './invoiceService';
import { KEYS, readList, writeList } from './storageService';
import { appendTransaction } from './transactionService';

export type OnlinePaymentMethod = Exclude<PaymentMethod, 'Manual Settlement'>;
export type PaymentOutcome = 'success' | 'failure';
export type PayMode = 'full' | 'advance';

export const ONLINE_PAYMENT_METHODS: OnlinePaymentMethod[] = [
  'Credit Card',
  'Debit Card',
  'UPI',
  'Net Banking',
  'Wallet',
];

export interface PaymentAmounts {
  total: number;
  paid: number;
  due: number;
  advance: number;
  advanceAvailable: boolean;
}

export function getPaymentAmounts(booking: Booking): PaymentAmounts {
  const total = booking.pricing.total;
  const paid = booking.amountPaid;
  const due = getOutstandingBalance(booking);
  const advance = Math.min(due, Math.max(1, Math.round(total * ADVANCE_RATE)));
  return {
    total,
    paid,
    due,
    advance,
    advanceAvailable: paid === 0 && due > 0 && advance < due,
  };
}

export function getPayableNow(booking: Booking, payMode: PayMode): number {
  const amounts = getPaymentAmounts(booking);
  return payMode === 'advance' && amounts.advanceAvailable ? amounts.advance : amounts.due;
}

export interface ProcessPaymentInput {
  bookingId: string;
  customerId: string;
  method: OnlinePaymentMethod;
  outcome: PaymentOutcome;
  payMode: PayMode;
}

export interface ProcessPaymentResult {
  outcome: PaymentOutcome;
  transaction: Transaction;
  booking: Booking;
}

/**
 * Runs a local payment simulation. No card, UPI, net-banking or wallet
 * credentials are accepted by this function and none are stored.
 */
export function processPayment(input: ProcessPaymentInput): ProcessPaymentResult {
  expireStaleBookings();
  const bookings = readList<Booking>(KEYS.bookings);
  const index = bookings.findIndex((booking) => booking.id === input.bookingId);
  if (index === -1) throw new Error('Booking not found. Please open My Bookings and try again.');
  const booking = bookings[index];
  if (booking.customerId !== input.customerId) {
    throw new Error('You can only pay for your own bookings.');
  }
  if (booking.status === 'Cancelled') {
    throw new Error('This booking was cancelled or its payment window expired. Please create a new booking.');
  }
  const amounts = getPaymentAmounts(booking);
  if (amounts.due <= 0) throw new Error('This booking is already paid in full.');
  const amount = input.payMode === 'advance' && amounts.advanceAvailable ? amounts.advance : amounts.due;
  const now = new Date().toISOString();

  if (input.outcome === 'failure') {
    const nextStatus = booking.amountPaid > 0 ? 'Partially Paid' : 'Failed';
    const failedBooking: Booking = {
      ...booking,
      paymentStatus: nextStatus,
      updatedAt: now,
    };
    const transaction = appendTransaction({
      booking: failedBooking,
      method: input.method,
      amount,
      status: 'Failed',
      note: 'Payment was declined in the local payment simulation. No money was transferred.',
      createdAt: now,
    });
    const next = [...bookings];
    next[index] = failedBooking;
    writeList(KEYS.bookings, next);
    syncInvoiceForBooking(failedBooking);
    return { outcome: 'failure', transaction, booking: failedBooking };
  }

  const newPaid = booking.amountPaid + amount;
  const isFullyPaid = newPaid >= booking.pricing.total;
  const draft: Booking = {
    ...booking,
    amountPaid: Math.min(newPaid, booking.pricing.total),
    paymentStatus: isFullyPaid ? 'Paid' : 'Partially Paid',
    status: booking.status === 'Pending' ? 'Confirmed' : booking.status,
    updatedAt: now,
  };
  const transaction = appendTransaction({
    booking: draft,
    method: input.method,
    amount,
    status: 'Successful',
    note: isFullyPaid
      ? 'Payment completed in the local payment simulation. No real money was transferred.'
      : 'Advance payment completed in the local payment simulation. Balance is due before dispatch.',
    createdAt: now,
  });
  const updated: Booking = { ...draft, latestPaymentReference: transaction.reference };
  const next = [...bookings];
  next[index] = updated;
  writeList(KEYS.bookings, next);
  syncInvoiceForBooking(updated);
  return { outcome: 'success', transaction, booking: updated };
}

export function refreshBookingForPayment(bookingId: string): Booking | undefined {
  expireStaleBookings();
  return getBookingById(bookingId);
}
