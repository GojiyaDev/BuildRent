import type {
  Booking,
  Category,
  Machine,
  MachineFilters,
  OperationalStatus,
} from '../types';
import { addDaysISO, formatDate, isValidISODate, rentalDaysInclusive, todayISO } from '../utils/format';
import { KEYS, readList, uid, writeList } from './storageService';

export type MachineInput = Omit<Machine, 'id' | 'createdAt'>;
export type CategoryInput = Omit<Category, 'id' | 'slug'>;

export function getMachines(): Machine[] {
  return readList<Machine>(KEYS.machines);
}

export function getMachineById(id: string): Machine | undefined {
  return getMachines().find((machine) => machine.id === id);
}

export function getCategories(): Category[] {
  return readList<Category>(KEYS.categories);
}

export function isPendingHoldActive(booking: Booking): boolean {
  return (
    booking.status === 'Pending' &&
    booking.amountPaid === 0 &&
    new Date(booking.paymentDueAt).getTime() > Date.now()
  );
}

/** A pending unpaid booking holds its dates while the payment window is open. */
export function holdsMachineForRange(booking: Booking): boolean {
  if (booking.status === 'Confirmed' || booking.status === 'In Progress') return true;
  return isPendingHoldActive(booking);
}

export function getOperationalStatus(
  machine: Machine,
  bookings: Booking[],
  today: string = todayISO(),
): OperationalStatus {
  if (machine.availability === 'Under Maintenance') return 'Under Maintenance';
  const onRentNow = bookings.some(
    (booking) =>
      booking.machineId === machine.id &&
      (booking.status === 'Confirmed' || booking.status === 'In Progress') &&
      booking.rental.startDate <= today &&
      booking.rental.endDate >= today,
  );
  return onRentNow ? 'Rented' : 'Available';
}

export interface BookingConflict {
  bookingNumber: string;
  startDate: string;
  endDate: string;
  status: Booking['status'];
}

export function findBookingConflicts(
  machineId: string,
  startDate: string,
  endDate: string,
  bookings: Booking[],
  excludeBookingId?: string,
): BookingConflict[] {
  if (!isValidISODate(startDate) || !isValidISODate(endDate) || endDate < startDate) return [];
  return bookings
    .filter(
      (booking) =>
        booking.machineId === machineId &&
        booking.id !== excludeBookingId &&
        holdsMachineForRange(booking) &&
        booking.rental.startDate <= endDate &&
        booking.rental.endDate >= startDate,
    )
    .map((booking) => ({
      bookingNumber: booking.bookingNumber,
      startDate: booking.rental.startDate,
      endDate: booking.rental.endDate,
      status: booking.status,
    }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export interface AvailabilityResult {
  available: boolean;
  reason: string;
  conflicts: BookingConflict[];
}

export function checkMachineAvailability(
  machine: Machine,
  startDate: string,
  endDate: string,
  bookings: Booking[] = readList<Booking>(KEYS.bookings),
  excludeBookingId?: string,
): AvailabilityResult {
  if (machine.availability === 'Under Maintenance') {
    return {
      available: false,
      reason: 'This machine is under maintenance and cannot be booked right now.',
      conflicts: [],
    };
  }
  const conflicts = findBookingConflicts(machine.id, startDate, endDate, bookings, excludeBookingId);
  if (conflicts.length > 0) {
    const first = conflicts[0];
    return {
      available: false,
      reason: `This machine is already reserved from ${formatDate(first.startDate)} to ${formatDate(
        first.endDate,
      )}. Choose different rental dates or another machine.`,
      conflicts,
    };
  }
  return { available: true, reason: '', conflicts: [] };
}

export function getReservedRanges(
  machineId: string,
  bookings: Booking[] = readList<Booking>(KEYS.bookings),
): { startDate: string; endDate: string }[] {
  const today = todayISO();
  return bookings
    .filter(
      (booking) =>
        booking.machineId === machineId && holdsMachineForRange(booking) && booking.rental.endDate >= today,
    )
    .map((booking) => ({ startDate: booking.rental.startDate, endDate: booking.rental.endDate }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function filterMachines(
  machines: Machine[],
  bookings: Booking[],
  filters: MachineFilters,
): Machine[] {
  const today = todayISO();
  const query = filters.q.trim().toLowerCase();
  const result = machines.filter((machine) => {
    const status = getOperationalStatus(machine, bookings, today);
    if (query) {
      const haystack = `${machine.name} ${machine.id} ${machine.brand} ${machine.model} ${machine.category}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (filters.category && machine.category !== filters.category) return false;
    if (filters.brand && machine.brand !== filters.brand) return false;
    if (filters.city && machine.city !== filters.city) return false;
    if (filters.minPrice !== null && machine.dailyPrice < filters.minPrice) return false;
    if (filters.maxPrice !== null && machine.dailyPrice > filters.maxPrice) return false;
    if (filters.availability === 'available' && status !== 'Available') return false;
    if (filters.availability === 'rented' && status !== 'Rented') return false;
    if (filters.availability === 'maintenance' && status !== 'Under Maintenance') return false;
    if (filters.days !== null && filters.days > 0) {
      if (machine.availability === 'Under Maintenance') return false;
      if (machine.minRentalDays > filters.days) return false;
      const end = addDaysISO(today, filters.days - 1);
      if (findBookingConflicts(machine.id, today, end, bookings).length > 0) return false;
    }
    return true;
  });

  const sorted = [...result];
  switch (filters.sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.dailyPrice - b.dailyPrice || a.name.localeCompare(b.name));
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.dailyPrice - a.dailyPrice || a.name.localeCompare(b.name));
      break;
    case 'newest':
      sorted.sort((a, b) => b.year - a.year || b.createdAt.localeCompare(a.createdAt));
      break;
    case 'popular':
    default:
      sorted.sort(
        (a, b) =>
          b.rating * Math.log(b.reviewCount + 2) - a.rating * Math.log(a.reviewCount + 2) ||
          b.reviewCount - a.reviewCount,
      );
      break;
  }
  return sorted;
}

export function getBrands(machines: Machine[] = getMachines()): string[] {
  return Array.from(new Set(machines.map((machine) => machine.brand))).sort((a, b) => a.localeCompare(b));
}

export function getCities(machines: Machine[] = getMachines()): string[] {
  return Array.from(new Set(machines.map((machine) => machine.city))).sort((a, b) => a.localeCompare(b));
}

export function getNextMachineId(): string {
  const max = getMachines().reduce((highest, machine) => {
    const match = /^BR-M-(\d+)$/.exec(machine.id);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  return `BR-M-${String(max + 1).padStart(3, '0')}`;
}

export function addMachine(input: MachineInput): Machine {
  const machines = getMachines();
  if (machines.some((machine) => machine.name.toLowerCase() === input.name.trim().toLowerCase())) {
    throw new Error('A machine with this name already exists. Use a different name or edit the existing record.');
  }
  const machine: Machine = {
    ...input,
    name: input.name.trim(),
    id: getNextMachineId(),
    createdAt: new Date().toISOString(),
  };
  writeList(KEYS.machines, [...machines, machine]);
  return machine;
}

export function updateMachine(id: string, input: MachineInput): Machine {
  const machines = getMachines();
  const index = machines.findIndex((machine) => machine.id === id);
  if (index === -1) throw new Error('Machine record was not found.');
  if (
    machines.some(
      (machine) => machine.id !== id && machine.name.toLowerCase() === input.name.trim().toLowerCase(),
    )
  ) {
    throw new Error('Another machine already uses this name. Choose a different name.');
  }
  const updated: Machine = {
    ...machines[index],
    ...input,
    name: input.name.trim(),
    id,
    createdAt: machines[index].createdAt,
  };
  const next = [...machines];
  next[index] = updated;
  writeList(KEYS.machines, next);
  return updated;
}

export function deleteMachine(id: string): void {
  const machines = getMachines();
  const machine = machines.find((item) => item.id === id);
  if (!machine) throw new Error('Machine record was not found.');
  const bookings = readList<Booking>(KEYS.bookings);
  const hasActiveBooking = bookings.some(
    (booking) =>
      booking.machineId === id &&
      (booking.status === 'Confirmed' || booking.status === 'In Progress' || isPendingHoldActive(booking)),
  );
  if (hasActiveBooking) {
    throw new Error(
      'This machine has an active or upcoming booking. Complete or cancel those bookings before deleting it.',
    );
  }
  writeList(KEYS.machines, machines.filter((item) => item.id !== id));
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function uniqueSlug(base: string, categories: Category[], ignoreId?: string): string {
  let slug = base || 'category';
  let suffix = 2;
  while (categories.some((category) => category.id !== ignoreId && category.slug === slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

export function getNextCategoryId(): string {
  const max = getCategories().reduce((highest, category) => {
    const match = /^BR-CAT-(\d+)$/.exec(category.id);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  return `BR-CAT-${String(max + 1).padStart(2, '0')}`;
}

export function addCategory(input: CategoryInput): Category {
  const categories = getCategories();
  const name = input.name.trim();
  if (categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
    throw new Error('A category with this name already exists.');
  }
  const category: Category = {
    id: getNextCategoryId(),
    name,
    slug: uniqueSlug(slugify(name), categories),
    description: input.description.trim(),
    image: input.image || '/images/site/workshop.webp',
  };
  writeList(KEYS.categories, [...categories, category]);
  return category;
}

export function updateCategory(id: string, input: CategoryInput): Category {
  const categories = getCategories();
  const index = categories.findIndex((category) => category.id === id);
  if (index === -1) throw new Error('Category was not found.');
  const name = input.name.trim();
  if (
    categories.some((category) => category.id !== id && category.name.toLowerCase() === name.toLowerCase())
  ) {
    throw new Error('Another category already uses this name.');
  }
  const old = categories[index];
  const updated: Category = {
    ...old,
    name,
    slug: uniqueSlug(slugify(name), categories, id),
    description: input.description.trim(),
    image: input.image || old.image || '/images/site/workshop.webp',
  };
  const next = [...categories];
  next[index] = updated;
  writeList(KEYS.categories, next);

  // Machine records store the category name, so rename them together with the category.
  if (old.name !== updated.name) {
    const machines = getMachines();
    const renamed = machines.map((machine) =>
      machine.category === old.name ? { ...machine, category: updated.name } : machine,
    );
    if (renamed.some((machine, i) => machine !== machines[i])) {
      writeList(KEYS.machines, renamed);
    }
  }
  return updated;
}

export function deleteCategory(id: string): void {
  const categories = getCategories();
  const category = categories.find((item) => item.id === id);
  if (!category) throw new Error('Category was not found.');
  const inUse = getMachines().filter((machine) => machine.category === category.name).length;
  if (inUse > 0) {
    throw new Error(
      `This category has ${inUse} ${inUse === 1 ? 'machine' : 'machines'}. Move or delete those machines before removing the category.`,
    );
  }
  writeList(
    KEYS.categories,
    categories.filter((item) => item.id !== id),
  );
}

export function getCategoryCount(categoryName: string, machines: Machine[] = getMachines()): number {
  return machines.filter((machine) => machine.category === categoryName).length;
}

export function getStartingPrice(categoryName: string, machines: Machine[] = getMachines()): number {
  const prices = machines.filter((machine) => machine.category === categoryName).map((m) => m.dailyPrice);
  return prices.length ? Math.min(...prices) : 0;
}

export function describeRange(startDate: string, endDate: string): string {
  const days = rentalDaysInclusive(startDate, endDate);
  return `${formatDate(startDate)} – ${formatDate(endDate)} (${days} ${days === 1 ? 'day' : 'days'})`;
}
