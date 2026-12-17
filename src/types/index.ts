export type AvailabilityState = 'Available' | 'Under Maintenance';
export type OperationalStatus = 'Available' | 'Rented' | 'Under Maintenance';
export type BookingStatus = 'Pending' | 'Confirmed' | 'In Progress' | 'Completed' | 'Cancelled';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Partially Paid';
export type PaymentMethod = 'Credit Card' | 'Debit Card' | 'UPI' | 'Net Banking' | 'Wallet' | 'Manual Settlement';
export type TransactionStatus = 'Successful' | 'Failed';
export type InquiryStatus = 'New' | 'In Progress' | 'Resolved';
export type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'newest';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  companyName: string;
  passwordHash: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'admin';
  passwordHash: string;
  createdAt: string;
}

export interface CustomerSession {
  userId: string;
  email: string;
  role: 'customer';
  loggedInAt: string;
}

export interface AdminSession {
  adminId: string;
  email: string;
  name: string;
  role: 'admin';
  loggedInAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
}

export interface MachineSpec {
  label: string;
  value: string;
}

export interface Machine {
  id: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  year: number;
  description: string;
  images: string[];
  city: string;
  state: string;
  hourlyPrice: number;
  dailyPrice: number;
  weeklyPrice: number;
  monthlyPrice: number;
  securityDeposit: number;
  transportationCharge: number;
  operatorChargePerDay: number;
  minRentalDays: number;
  availability: AvailabilityState;
  operatingCapacity: string;
  fuelType: string;
  weight: string;
  dimensions: string;
  operatingHours: string;
  specs: MachineSpec[];
  rating: number;
  reviewCount: number;
  featured: boolean;
  createdAt: string;
}

export interface AdditionalService {
  id: string;
  name: string;
  description: string;
  price: number;
}

export interface CustomerDetails {
  fullName: string;
  email: string;
  mobile: string;
  companyName: string;
  billingAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface RentalDetails {
  startDate: string;
  endDate: string;
  rentalDays: number;
  deliveryAddress: string;
  city: string;
  state: string;
  postalCode: string;
  deliveryInstructions: string;
  operatorRequired: boolean;
  additionalServiceIds: string[];
}

export interface MachineSnapshot {
  id: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  year: number;
  image: string;
  dailyPrice: number;
  weeklyPrice: number;
  monthlyPrice: number;
  hourlyPrice: number;
  securityDeposit: number;
  transportationCharge: number;
  operatorChargePerDay: number;
  minRentalDays: number;
}

export interface PriceLineItem {
  id: string;
  name: string;
  amount: number;
}

export interface PriceBreakdown {
  dailyRate: number;
  weeklyRate: number;
  monthlyRate: number;
  rentalDays: number;
  baseRentalCost: number;
  billingNote: string;
  transportationCharges: number;
  operatorRequired: boolean;
  operatorCharges: number;
  additionalServices: PriceLineItem[];
  additionalTotal: number;
  securityDeposit: number;
  subtotal: number;
  taxableAmount: number;
  gstRate: number;
  gstAmount: number;
  total: number;
}

export interface Booking {
  id: string;
  bookingNumber: string;
  customerId: string;
  machineId: string;
  machine: MachineSnapshot;
  rental: RentalDetails;
  customer: CustomerDetails;
  pricing: PriceBreakdown;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  amountPaid: number;
  paymentDueAt: string;
  latestPaymentReference: string | null;
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string;
  cancellationReason?: string;
  completedAt?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  bookingId: string;
  bookingNumber: string;
  customerId: string;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  reference: string;
  bookingId: string;
  bookingNumber: string;
  customerId: string;
  customerName: string;
  method: PaymentMethod;
  amount: number;
  status: TransactionStatus;
  note: string;
  createdAt: string;
}

export interface Inquiry {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CompanySettings {
  name: string;
  legalName: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  altPhone: string;
  email: string;
  supportEmail: string;
  hours: string;
  supportHours: string;
  gstin: string;
  cin: string;
  foundedYear: number;
  latitude: number;
  longitude: number;
}

export interface BookingDraft {
  machineId: string;
  startDate: string;
  endDate: string;
  deliveryAddress: string;
  city: string;
  state: string;
  postalCode: string;
  deliveryInstructions: string;
  operatorRequired: boolean;
  additionalServiceIds: string[];
  customer: CustomerDetails;
  step: number;
  updatedAt: string;
}

export interface MachineFilters {
  q: string;
  category: string;
  brand: string;
  city: string;
  minPrice: number | null;
  maxPrice: number | null;
  availability: 'all' | 'available' | 'rented' | 'maintenance';
  days: number | null;
  sort: SortOption;
}
