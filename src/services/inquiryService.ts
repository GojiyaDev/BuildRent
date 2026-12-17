import type { Inquiry, InquiryStatus } from '../types';
import { sanitizeText } from '../utils/validation';
import { KEYS, readList, uid, writeList } from './storageService';

export interface InquiryInput {
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export function getInquiries(): Inquiry[] {
  return readList<Inquiry>(KEYS.inquiries).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function addInquiry(input: InquiryInput): Inquiry {
  const now = new Date().toISOString();
  const inquiry: Inquiry = {
    id: uid('inq'),
    fullName: sanitizeText(input.fullName),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.replace(/\D/g, '').slice(-10),
    subject: sanitizeText(input.subject),
    message: sanitizeText(input.message),
    status: 'New',
    createdAt: now,
    updatedAt: now,
  };
  writeList(KEYS.inquiries, [...readList<Inquiry>(KEYS.inquiries), inquiry]);
  return inquiry;
}

export function updateInquiryStatus(id: string, status: InquiryStatus): Inquiry {
  const inquiries = readList<Inquiry>(KEYS.inquiries);
  const index = inquiries.findIndex((inquiry) => inquiry.id === id);
  if (index === -1) throw new Error('Inquiry was not found.');
  const updated: Inquiry = { ...inquiries[index], status, updatedAt: new Date().toISOString() };
  const next = [...inquiries];
  next[index] = updated;
  writeList(KEYS.inquiries, next);
  return updated;
}
