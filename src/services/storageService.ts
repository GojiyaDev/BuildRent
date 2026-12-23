const PREFIX = 'buildrent:v1:';
export const STORAGE_CHANGE_EVENT = 'buildrent:changed';

export const KEYS = {
  users: 'users',
  admins: 'admins',
  categories: 'categories',
  machines: 'machines',
  bookings: 'bookings',
  invoices: 'invoices',
  transactions: 'transactions',
  inquiries: 'inquiries',
  settings: 'settings',
  seedMarker: 'seed_marker',
  session: 'session',
  adminSession: 'admin_session',
  bookingDraft: 'booking_draft',
  selectedMachine: 'selected_machine',
  checkoutBooking: 'checkout_booking',
  favorites: 'favorites',
  compare: 'compare',
} as const;

export type StorageKey = (typeof KEYS)[keyof typeof KEYS];

function notifyChange(key: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STORAGE_CHANGE_EVENT, { detail: { key } }));
  }
}

function isQuotaError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  );
}

export function readLocal<T>(key: StorageKey, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return JSON.parse(JSON.stringify(fallback)) as T;
    return JSON.parse(raw) as T;
  } catch {
    return JSON.parse(JSON.stringify(fallback)) as T;
  }
}

export function writeLocal<T>(key: StorageKey, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    notifyChange(key);
  } catch (error) {
    if (isQuotaError(error)) {
      throw new Error('Browser storage is full. Use a smaller image or remove an older record.');
    }
    throw new Error('Could not save data in this browser. Check that site storage is enabled.');
  }
}

export function removeLocal(key: StorageKey): void {
  localStorage.removeItem(PREFIX + key);
  notifyChange(key);
}

export function readList<T>(key: StorageKey): T[] {
  return readLocal<T[]>(key, []);
}

export function writeList<T>(key: StorageKey, list: T[]): void {
  writeLocal(key, list);
}

export function readSession<T>(key: StorageKey, fallback: T | null = null): T | null {
  try {
    const raw = sessionStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeSession<T>(key: StorageKey, value: T): void {
  try {
    sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Session storage may be unavailable in private browsing modes. The flow still works in memory.
  }
}

export function removeSession(key: StorageKey): void {
  try {
    sessionStorage.removeItem(PREFIX + key);
  } catch {
    // Ignore storage restrictions.
  }
}

/** Remove every BuildRent record from this browser and reload with the original demo data. */
export function resetAllData(): void {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Ignore storage restrictions.
  }
  window.location.reload();
}

export function uid(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${randomPart}`;
}

export function randomToken(length = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let output = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const values = new Uint32Array(length);
    crypto.getRandomValues(values);
    for (let i = 0; i < length; i += 1) output += chars[values[i] % chars.length];
    return output;
  }
  for (let i = 0; i < length; i += 1) output += chars[Math.floor(Math.random() * chars.length)];
  return output;
}

export function dateStamp(value: string | Date = new Date()): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}
