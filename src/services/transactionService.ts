import type { Booking, PaymentMethod, Transaction, TransactionStatus } from '../types';
import { dateStamp, KEYS, randomToken, readList, uid, writeList } from './storageService';

export function getTransactions(): Transaction[] {
  return readList<Transaction>(KEYS.transactions).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function getTransactionsForBooking(bookingId: string): Transaction[] {
  return getTransactions().filter((item) => item.bookingId === bookingId);
}

export function getLatestSuccessfulTransaction(bookingId: string): Transaction | undefined {
  return getTransactionsForBooking(bookingId).find((item) => item.status === 'Successful');
}

export function generateTransactionReference(method: PaymentMethod, date: Date = new Date()): string {
  const prefix = method === 'Manual Settlement' ? 'BRMAN' : 'BRPAY';
  return `${prefix}-${dateStamp(date)}-${randomToken(6)}`;
}

export interface AppendTransactionInput {
  booking: Pick<Booking, 'id' | 'bookingNumber' | 'customerId' | 'customer'>;
  method: PaymentMethod;
  amount: number;
  status: TransactionStatus;
  note: string;
  createdAt?: string;
}

/** Adds one transaction. Card, UPI and bank credentials are never passed to this function. */
export function appendTransaction(input: AppendTransactionInput): Transaction {
  const createdAt = input.createdAt ?? new Date().toISOString();
  const transaction: Transaction = {
    id: uid('txn'),
    reference: generateTransactionReference(input.method, new Date(createdAt)),
    bookingId: input.booking.id,
    bookingNumber: input.booking.bookingNumber,
    customerId: input.booking.customerId,
    customerName: input.booking.customer.fullName,
    method: input.method,
    amount: input.amount,
    status: input.status,
    note: input.note,
    createdAt,
  };
  writeList(KEYS.transactions, [...readList<Transaction>(KEYS.transactions), transaction]);
  return transaction;
}
