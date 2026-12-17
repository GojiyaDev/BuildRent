import type {
  AdminSession,
  AdminUser,
  BookingDraft,
  CustomerDetails,
  CustomerSession,
  User,
} from '../types';
import { isValidEmail, isValidMobile, isValidPassword, isValidPostalCode } from '../utils/validation';
import { KEYS, readList, readSession, removeSession, uid, writeList, writeSession } from './storageService';

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  companyName: string;
  password: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface ProfileInput {
  firstName: string;
  lastName: string;
  mobile: string;
  companyName: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Passwords are hashed with SHA-256 before they are kept in localStorage.
 * This is suitable for a frontend-only implementation. A production system
 * must use server-side authentication with a slow password hashing algorithm.
 */
export async function hashPassword(email: string, password: string): Promise<string> {
  const input = `buildrent::v1::${normalizeEmail(email)}::${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback for browsers without Web Crypto. It is only used in this local implementation.
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + code, 0x85ebca6b) >>> 0;
  }
  return `fallback-${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function getUsers(): User[] {
  return readList<User>(KEYS.users);
}

export function customerDetailsFromUser(user: User): CustomerDetails {
  return {
    fullName: `${user.firstName} ${user.lastName}`.trim(),
    email: user.email,
    mobile: user.mobile,
    companyName: user.companyName,
    billingAddress: user.address,
    city: user.city,
    state: user.state,
    postalCode: user.postalCode,
    country: user.country || 'India',
  };
}

export function getCurrentUser(): User | null {
  const session = readSession<CustomerSession>(KEYS.session);
  if (!session?.userId) return null;
  const user = getUsers().find((item) => item.id === session.userId);
  if (!user) {
    removeSession(KEYS.session);
    return null;
  }
  return user;
}

export function getCurrentAdmin(): AdminUser | null {
  const session = readSession<AdminSession>(KEYS.adminSession);
  if (!session?.adminId) return null;
  const admin = readList<AdminUser>(KEYS.admins).find((item) => item.id === session.adminId);
  if (!admin) {
    removeSession(KEYS.adminSession);
    return null;
  }
  return admin;
}

export async function loginUser(email: string, password: string): Promise<User> {
  const normalized = normalizeEmail(email);
  const users = getUsers();
  const user = users.find((item) => normalizeEmail(item.email) === normalized);
  if (!user) throw new Error('Incorrect email or password. Please check your details and try again.');
  const hash = await hashPassword(user.email, password);
  if (hash !== user.passwordHash) {
    throw new Error('Incorrect email or password. Please check your details and try again.');
  }

  const session: CustomerSession = {
    userId: user.id,
    email: user.email,
    role: 'customer',
    loggedInAt: new Date().toISOString(),
  };
  writeSession(KEYS.session, session);

  const draft = readSession<BookingDraft>(KEYS.bookingDraft);
  if (draft) {
    if (draft.customer.email && normalizeEmail(draft.customer.email) !== normalizeEmail(user.email)) {
      removeSession(KEYS.bookingDraft);
      removeSession(KEYS.selectedMachine);
      removeSession(KEYS.checkoutBooking);
    } else {
      writeSession(KEYS.bookingDraft, { ...draft, customer: customerDetailsFromUser(user) });
    }
  }
  return user;
}

export async function registerUser(input: RegisterInput): Promise<User> {
  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) throw new Error('Enter a valid email address.');
  if (!isValidPassword(input.password)) throw new Error('Your password does not meet all the requirements.');
  if (!isValidMobile(input.mobile)) throw new Error('Enter a valid 10-digit mobile number.');
  if (!isValidPostalCode(input.postalCode)) throw new Error('Enter a valid 6-digit postal code.');

  const existingUsers = getUsers();
  const admins = readList<AdminUser>(KEYS.admins);
  if (
    existingUsers.some((item) => normalizeEmail(item.email) === email) ||
    admins.some((item) => normalizeEmail(item.email) === email)
  ) {
    throw new Error('An account already exists with this email address. Please sign in instead.');
  }

  const now = new Date().toISOString();
  const user: User = {
    id: uid('usr'),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email,
    mobile: input.mobile.replace(/\D/g, '').slice(-10),
    companyName: input.companyName.trim(),
    passwordHash: await hashPassword(email, input.password),
    address: input.address.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    postalCode: input.postalCode.trim(),
    country: input.country.trim() || 'India',
    createdAt: now,
    updatedAt: now,
  };
  writeList(KEYS.users, [...existingUsers, user]);

  const session: CustomerSession = {
    userId: user.id,
    email: user.email,
    role: 'customer',
    loggedInAt: now,
  };
  writeSession(KEYS.session, session);

  const draft = readSession<BookingDraft>(KEYS.bookingDraft);
  if (draft) {
    writeSession(KEYS.bookingDraft, { ...draft, customer: customerDetailsFromUser(user) });
  }
  return user;
}

export function logoutUser(): void {
  removeSession(KEYS.session);
  removeSession(KEYS.bookingDraft);
  removeSession(KEYS.selectedMachine);
  removeSession(KEYS.checkoutBooking);
}

export function accountExists(email: string): boolean {
  const normalized = normalizeEmail(email);
  return getUsers().some((item) => normalizeEmail(item.email) === normalized);
}

export async function resetPassword(email: string, newPassword: string): Promise<void> {
  const normalized = normalizeEmail(email);
  const users = getUsers();
  const index = users.findIndex((item) => normalizeEmail(item.email) === normalized);
  if (index === -1) throw new Error('No registered account was found with this email address.');
  if (!isValidPassword(newPassword)) throw new Error('Your new password does not meet all the requirements.');
  const updated: User = {
    ...users[index],
    passwordHash: await hashPassword(users[index].email, newPassword),
    updatedAt: new Date().toISOString(),
  };
  const next = [...users];
  next[index] = updated;
  writeList(KEYS.users, next);
}

export function updateProfile(userId: string, input: ProfileInput): User {
  const users = getUsers();
  const index = users.findIndex((item) => item.id === userId);
  if (index === -1) throw new Error('Your account could not be found. Please sign in again.');
  if (!isValidMobile(input.mobile)) throw new Error('Enter a valid 10-digit mobile number.');
  if (!isValidPostalCode(input.postalCode)) throw new Error('Enter a valid 6-digit postal code.');
  const updated: User = {
    ...users[index],
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    mobile: input.mobile.replace(/\D/g, '').slice(-10),
    companyName: input.companyName.trim(),
    address: input.address.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    postalCode: input.postalCode.trim(),
    country: input.country.trim() || 'India',
    updatedAt: new Date().toISOString(),
  };
  const next = [...users];
  next[index] = updated;
  writeList(KEYS.users, next);
  return updated;
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  const users = getUsers();
  const index = users.findIndex((item) => item.id === userId);
  if (index === -1) throw new Error('Your account could not be found. Please sign in again.');
  const currentHash = await hashPassword(users[index].email, currentPassword);
  if (currentHash !== users[index].passwordHash) throw new Error('Your current password is incorrect.');
  if (!isValidPassword(newPassword)) throw new Error('Your new password does not meet all the requirements.');
  const nextHash = await hashPassword(users[index].email, newPassword);
  if (nextHash === currentHash) throw new Error('Choose a new password that is different from your current password.');
  const next = [...users];
  next[index] = { ...users[index], passwordHash: nextHash, updatedAt: new Date().toISOString() };
  writeList(KEYS.users, next);
}

export async function adminLogin(email: string, password: string): Promise<AdminUser> {
  const normalized = normalizeEmail(email);
  const admins = readList<AdminUser>(KEYS.admins);
  const admin = admins.find((item) => normalizeEmail(item.email) === normalized);
  if (!admin) throw new Error('Incorrect administrator email or password.');
  const hash = await hashPassword(admin.email, password);
  if (hash !== admin.passwordHash) throw new Error('Incorrect administrator email or password.');
  const session: AdminSession = {
    adminId: admin.id,
    email: admin.email,
    name: admin.name,
    role: 'admin',
    loggedInAt: new Date().toISOString(),
  };
  writeSession(KEYS.adminSession, session);
  return admin;
}

export function adminLogout(): void {
  removeSession(KEYS.adminSession);
}
