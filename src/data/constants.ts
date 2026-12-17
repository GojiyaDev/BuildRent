import type { AdditionalService, CompanySettings } from '../types';

export const GST_RATE = 18;
export const ADVANCE_RATE = 0.3;
export const PAYMENT_HOLD_HOURS = 24;
export const CANCELLATION_WINDOW_HOURS = 48;
export const MAX_RENTAL_DAYS = 180;

export const DEFAULT_SETTINGS: CompanySettings = {
  name: 'BuildRent Equipment Solutions',
  legalName: 'BuildRent Equipment Solutions Pvt. Ltd.',
  tagline: 'Powering Every Project with the Right Equipment.',
  address: 'Plot 42, Sector 7, MIDC Bhosari',
  city: 'Pune',
  state: 'Maharashtra',
  postalCode: '411026',
  country: 'India',
  phone: '+91 98220 45180',
  altPhone: '+91 20 2712 4400',
  email: 'hello@buildrent.in',
  supportEmail: 'support@buildrent.in',
  hours: 'Monday – Saturday: 8:00 AM – 7:00 PM',
  supportHours: 'Equipment support: 24 × 7 for active rentals',
  gstin: '27AABCB9421R1ZP',
  cin: 'U60210PN2009PTC134287',
  foundedYear: 2009,
  latitude: 18.6298,
  longitude: 73.7997,
};

export const ADDITIONAL_SERVICES: AdditionalService[] = [
  {
    id: 'site-safety-kit',
    name: 'Site Safety Kit',
    description: 'Helmets, reflective vests, barricade tape and warning cones for the crew.',
    price: 1250,
  },
  {
    id: 'damage-protection',
    name: 'Equipment Damage Protection',
    description: 'Covers minor accidental damage up to ₹50,000, subject to policy terms.',
    price: 2800,
  },
  {
    id: 'fuel-support',
    name: 'On-Site Fuel Support',
    description: 'Scheduled diesel top-ups at your site for the full rental period.',
    price: 3600,
  },
  {
    id: 'extended-support',
    name: 'Priority Breakdown Support',
    description: 'Priority engineer dispatch within 6 hours in service cities.',
    price: 1800,
  },
];

export const EQUIPMENT_CITIES: { city: string; state: string }[] = [
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Navi Mumbai', state: 'Maharashtra' },
  { city: 'Nashik', state: 'Maharashtra' },
  { city: 'Nagpur', state: 'Maharashtra' },
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'New Delhi', state: 'Delhi' },
  { city: 'Chennai', state: 'Tamil Nadu' },
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const SOCIAL_LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com' },
  { label: 'Instagram', href: 'https://www.instagram.com' },
  { label: 'Facebook', href: 'https://www.facebook.com' },
  { label: 'YouTube', href: 'https://www.youtube.com' },
];

export const MACHINE_FALLBACK_IMAGES = ['/images/site/workshop.webp', '/images/site/delivery.webp'];
