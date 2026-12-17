import type { Booking, Invoice } from '../types';
import { KEYS, readList, uid, writeList } from './storageService';
import { getLatestSuccessfulTransaction } from './transactionService';

export function getInvoices(): Invoice[] {
  return readList<Invoice>(KEYS.invoices);
}

export function getInvoiceByBookingId(bookingId: string): Invoice | undefined {
  return getInvoices().find((item) => item.bookingId === bookingId);
}

export function getInvoiceByNumber(invoiceNumber: string): Invoice | undefined {
  return getInvoices().find((item) => item.invoiceNumber === invoiceNumber);
}

export function getNextInvoiceNumber(): string {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;
  const max = getInvoices().reduce((highest, invoice) => {
    if (!invoice.invoiceNumber.startsWith(prefix)) return highest;
    const value = Number(invoice.invoiceNumber.slice(prefix.length));
    return Number.isFinite(value) && value > highest ? value : highest;
  }, 0);
  return `${prefix}${String(max + 1).padStart(4, '0')}`;
}

export function createInvoiceForBooking(booking: Booking): Invoice {
  const existing = getInvoiceByBookingId(booking.id);
  if (existing) return syncInvoiceForBooking(booking) ?? existing;

  const now = new Date().toISOString();
  const invoice: Invoice = {
    id: uid('inv'),
    invoiceNumber: getNextInvoiceNumber(),
    invoiceDate: now,
    bookingId: booking.id,
    bookingNumber: booking.bookingNumber,
    customerId: booking.customerId,
    paymentStatus: booking.paymentStatus,
    paymentReference: booking.latestPaymentReference ?? '—',
    createdAt: now,
    updatedAt: now,
  };
  writeList(KEYS.invoices, [...getInvoices(), invoice]);
  return invoice;
}

/** Keeps the invoice's payment fields aligned with the linked booking and its transactions. */
export function syncInvoiceForBooking(booking: Booking): Invoice | undefined {
  const invoices = getInvoices();
  const index = invoices.findIndex((item) => item.bookingId === booking.id);
  if (index === -1) return undefined;
  const hasPaidAmount = booking.paymentStatus === 'Paid' || booking.paymentStatus === 'Partially Paid';
  const latestSuccess = getLatestSuccessfulTransaction(booking.id);
  const reference = hasPaidAmount ? latestSuccess?.reference ?? booking.latestPaymentReference ?? '—' : '—';
  const updated: Invoice = {
    ...invoices[index],
    paymentStatus: booking.paymentStatus,
    paymentReference: reference,
    updatedAt: new Date().toISOString(),
  };
  const next = [...invoices];
  next[index] = updated;
  writeList(KEYS.invoices, next);
  return updated;
}

export function ensureInvoiceForBooking(booking: Booking): Invoice {
  return getInvoiceByBookingId(booking.id) ?? createInvoiceForBooking(booking);
}
