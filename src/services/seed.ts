import { DEFAULT_SETTINGS, GST_RATE, PAYMENT_HOLD_HOURS } from '../data/constants';
import type {
  AdminUser,
  Booking,
  BookingStatus,
  Category,
  CompanySettings,
  CustomerDetails,
  Inquiry,
  Invoice,
  Machine,
  PaymentMethod,
  PaymentStatus,
  RentalDetails,
  Transaction,
  User,
} from '../types';
import { hashPassword } from './authService';
import { expireStaleBookings } from './bookingService';
import { calculatePricing } from './pricingService';
import { addDaysISO } from '../utils/format';
import {
  KEYS,
  dateStamp,
  randomToken,
  readList,
  readLocal,
  writeList,
  writeLocal,
} from './storageService';

const SEED_VERSION = '2026.12.1';
const MACHINE_SCENES = ['/images/site/workshop.webp', '/images/site/delivery.webp'];

const CATEGORY_SEED: Category[] = [
  {
    id: 'BR-CAT-01',
    name: 'Excavators',
    slug: 'excavators',
    description: 'Tracked hydraulic excavators for trenching, earthwork, demolition and foundation digging.',
    image: '/images/machines/cat-320.webp',
  },
  {
    id: 'BR-CAT-02',
    name: 'Bulldozers',
    slug: 'bulldozers',
    description: 'Heavy crawler dozers for land clearing, bulk earthmoving, grading and site levelling.',
    image: '/images/machines/komatsu-d85.webp',
  },
  {
    id: 'BR-CAT-03',
    name: 'Cranes',
    slug: 'cranes',
    description: 'Crawler and tower cranes for structural steel, precast erection and heavy lifts.',
    image: '/images/machines/sany-scc800.webp',
  },
  {
    id: 'BR-CAT-04',
    name: 'Wheel Loaders',
    slug: 'wheel-loaders',
    description: 'Articulated loaders for aggregate handling, stockpile management and truck loading.',
    image: '/images/machines/volvo-l120h.webp',
  },
  {
    id: 'BR-CAT-05',
    name: 'Backhoe Loaders',
    slug: 'backhoe-loaders',
    description: 'Versatile backhoe loaders for digging, trenching, loading and site cleanup.',
    image: '/images/machines/jcb-3dx.webp',
  },
  {
    id: 'BR-CAT-06',
    name: 'Dump Trucks',
    slug: 'dump-trucks',
    description: 'Tipper trucks for hauling soil, aggregates, sand and construction debris.',
    image: '/images/machines/dump-truck.webp',
  },
  {
    id: 'BR-CAT-07',
    name: 'Road Rollers',
    slug: 'road-rollers',
    description: 'Single-drum vibratory rollers for road sub-base, embankment and asphalt compaction.',
    image: '/images/machines/ace-14xw.webp',
  },
  {
    id: 'BR-CAT-08',
    name: 'Concrete Mixers',
    slug: 'concrete-mixers',
    description: 'Transit mixers that deliver uniform, ready-mixed concrete to your pour location.',
    image: '/images/machines/concrete-mixer.webp',
  },
  {
    id: 'BR-CAT-09',
    name: 'Forklifts',
    slug: 'forklifts',
    description: 'Reliable forklifts for material handling in warehouses, yards and fabrication units.',
    image: '/images/machines/forklift.webp',
  },
  {
    id: 'BR-CAT-10',
    name: 'Compactors',
    slug: 'compactors',
    description: 'Tandem vibratory compactors for granular bases, pavements and confined site work.',
    image: '/images/machines/jcb-vmt860.webp',
  },
  {
    id: 'BR-CAT-11',
    name: 'Telehandlers',
    slug: 'telehandlers',
    description: 'Telescopic handlers that lift and place materials at height across busy sites.',
    image: '/images/machines/telehandler.webp',
  },
];

interface MachineSeed {
  id: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  year: number;
  description: string;
  image: string;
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
  availability: Machine['availability'];
  operatingCapacity: string;
  fuelType: string;
  weight: string;
  dimensions: string;
  operatingHours: string;
  specs: { label: string; value: string }[];
  rating: number;
  reviewCount: number;
  featured: boolean;
}

const MACHINE_SEED: MachineSeed[] = [
  {
    id: 'BR-M-001',
    name: 'Caterpillar 320 Excavator',
    category: 'Excavators',
    brand: 'Caterpillar',
    model: '320 (20-ton class)',
    year: 2023,
    description:
      'A dependable 20-ton tracked excavator for bulk earthwork, trenching and foundation digging. The Cat 320 pairs a fuel-efficient engine with precise hydraulic control, making it a strong choice for contractors who need consistent output across long shifts.',
    image: '/images/machines/cat-320.webp',
    city: 'Pune',
    state: 'Maharashtra',
    hourlyPrice: 1800,
    dailyPrice: 12000,
    weeklyPrice: 72000,
    monthlyPrice: 270000,
    securityDeposit: 10000,
    transportationCharge: 5000,
    operatorChargePerDay: 1200,
    minRentalDays: 2,
    availability: 'Available',
    operatingCapacity: '1.2 m³ bucket capacity',
    fuelType: 'Diesel (196 L fuel tank)',
    weight: '22,300 kg',
    dimensions: '9.7 × 2.8 × 3.0 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine power', value: '122 kW (164 hp) at 2,000 rpm' },
      { label: 'Max digging depth', value: '6,730 mm' },
      { label: 'Max reach at ground level', value: '9,860 mm' },
      { label: 'Bucket capacity', value: '1.2 m³' },
      { label: 'Ground clearance', value: '470 mm' },
    ],
    rating: 4.9,
    reviewCount: 146,
    featured: true,
  },
  {
    id: 'BR-M-002',
    name: 'JCB 3DX Backhoe Loader',
    category: 'Backhoe Loaders',
    brand: 'JCB',
    model: '3DX Super',
    year: 2022,
    description:
      'The all-rounder for urban sites and road projects. A JCB 3DX handles trenching, loading, pit digging and cleanup with one machine, which keeps fleet costs low and site movement simple.',
    image: '/images/machines/jcb-3dx.webp',
    city: 'Pune',
    state: 'Maharashtra',
    hourlyPrice: 900,
    dailyPrice: 6500,
    weeklyPrice: 38000,
    monthlyPrice: 140000,
    securityDeposit: 6000,
    transportationCharge: 3000,
    operatorChargePerDay: 900,
    minRentalDays: 1,
    availability: 'Available',
    operatingCapacity: '1.0 m³ front bucket / 0.27 m³ rear bucket',
    fuelType: 'Diesel (turbocharged, 4-cylinder)',
    weight: '8,050 kg',
    dimensions: '7.2 × 2.3 × 3.6 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine power', value: '55 kW turbo diesel' },
      { label: 'Max digging depth', value: '5,470 mm' },
      { label: 'Loader bucket capacity', value: '1.0 m³' },
      { label: 'Drive', value: '4 × 4 with power shuttle' },
    ],
    rating: 4.8,
    reviewCount: 212,
    featured: true,
  },
  {
    id: 'BR-M-003',
    name: 'Komatsu D85 Bulldozer',
    category: 'Bulldozers',
    brand: 'Komatsu',
    model: 'D85EX-18',
    year: 2021,
    description:
      'A 29-tonne class crawler dozer built for sustained earthmoving. The D85 delivers strong ripping and pushing performance for large grading, land development and mining support work.',
    image: '/images/machines/komatsu-d85.webp',
    city: 'Nagpur',
    state: 'Maharashtra',
    hourlyPrice: 2600,
    dailyPrice: 18500,
    weeklyPrice: 110000,
    monthlyPrice: 410000,
    securityDeposit: 18000,
    transportationCharge: 12000,
    operatorChargePerDay: 1500,
    minRentalDays: 3,
    availability: 'Available',
    operatingCapacity: 'Straight tilt dozer, 15.4 m³ blade',
    fuelType: 'Diesel',
    weight: '29,600 kg',
    dimensions: '8.8 × 4.1 × 3.7 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine power', value: '197 kW (264 hp)' },
      { label: 'Blade capacity', value: '15.4 m³ straight tilt' },
      { label: 'Ripper penetration', value: '865 mm' },
      { label: 'Ground pressure', value: '71 kPa' },
    ],
    rating: 4.7,
    reviewCount: 64,
    featured: true,
  },
  {
    id: 'BR-M-004',
    name: 'Tata Hitachi ZAXIS 220 Excavator',
    category: 'Excavators',
    brand: 'Tata Hitachi',
    model: 'ZAXIS 220 LC',
    year: 2022,
    description:
      'A rugged 22-tonne excavator for infrastructure, quarry and industrial projects. High breakout force and a comfortable cab make the ZAXIS 220 a reliable performer on demanding sites.',
    image: '/images/machines/tata-hitachi-zaxis220.webp',
    city: 'Mumbai',
    state: 'Maharashtra',
    hourlyPrice: 1900,
    dailyPrice: 13500,
    weeklyPrice: 81000,
    monthlyPrice: 305000,
    securityDeposit: 12000,
    transportationCharge: 6000,
    operatorChargePerDay: 1250,
    minRentalDays: 2,
    availability: 'Available',
    operatingCapacity: '1.0 m³ bucket capacity',
    fuelType: 'Diesel',
    weight: '21,500 kg',
    dimensions: '9.5 × 3.0 × 3.0 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine power', value: '116 kW' },
      { label: 'Max digging depth', value: '6,650 mm' },
      { label: 'Bucket capacity', value: '1.0 m³' },
      { label: 'Bucket breakout force', value: '137 kN' },
    ],
    rating: 4.8,
    reviewCount: 118,
    featured: true,
  },
  {
    id: 'BR-M-005',
    name: 'Volvo L120H Wheel Loader',
    category: 'Wheel Loaders',
    brand: 'Volvo',
    model: 'L120H',
    year: 2023,
    description:
      'A productive 20-tonne wheel loader for aggregate yards, ready-mix plants and large earthwork sites. The L120H offers fast cycle times, a comfortable operator environment and excellent fuel economy.',
    image: '/images/machines/volvo-l120h.webp',
    city: 'Pune',
    state: 'Maharashtra',
    hourlyPrice: 1600,
    dailyPrice: 11000,
    weeklyPrice: 66000,
    monthlyPrice: 248000,
    securityDeposit: 10000,
    transportationCharge: 6000,
    operatorChargePerDay: 1100,
    minRentalDays: 2,
    availability: 'Available',
    operatingCapacity: '3.4 m³ bucket, 6,000 kg payload',
    fuelType: 'Diesel',
    weight: '20,300 kg',
    dimensions: '8.0 × 3.0 × 3.4 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine power', value: '203 kW (276 hp)' },
      { label: 'Bucket capacity', value: '3.4 m³' },
      { label: 'Static tipping load', value: '13,500 kg' },
      { label: 'Dump height', value: '3,060 mm' },
    ],
    rating: 4.7,
    reviewCount: 87,
    featured: true,
  },
  {
    id: 'BR-M-006',
    name: 'SANY SCC800 Crane',
    category: 'Cranes',
    brand: 'SANY',
    model: 'SCC800',
    year: 2020,
    description:
      'An 80-tonne crawler crane for structural steel, precast elements and heavy industrial lifts. Our SCC800 rentals include a certified operator and lift plan support for complex picks.',
    image: '/images/machines/sany-scc800.webp',
    city: 'Navi Mumbai',
    state: 'Maharashtra',
    hourlyPrice: 3200,
    dailyPrice: 22000,
    weeklyPrice: 130000,
    monthlyPrice: 490000,
    securityDeposit: 25000,
    transportationCharge: 18000,
    operatorChargePerDay: 1800,
    minRentalDays: 3,
    availability: 'Available',
    operatingCapacity: '80-tonne maximum lifting capacity',
    fuelType: 'Diesel',
    weight: '70,000 kg (with basic boom and counterweight)',
    dimensions: '12.8 × 3.4 × 3.3 m (transport configuration)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Max lifting capacity', value: '80 tonnes' },
      { label: 'Main boom length', value: '13 – 52 m' },
      { label: 'Fixed jib length', value: '7 – 16 m' },
      { label: 'Engine power', value: '199 kW' },
    ],
    rating: 4.8,
    reviewCount: 39,
    featured: true,
  },
  {
    id: 'BR-M-007',
    name: 'ACE 14XW Road Roller',
    category: 'Road Rollers',
    brand: 'ACE',
    model: '14XW',
    year: 2021,
    description:
      'An 11-tonne single-drum vibratory roller for embankments, sub-base and asphalt layers. Dual amplitude settings let operators match compaction effort to the material.',
    image: '/images/machines/ace-14xw.webp',
    city: 'Nashik',
    state: 'Maharashtra',
    hourlyPrice: 900,
    dailyPrice: 6000,
    weeklyPrice: 35000,
    monthlyPrice: 128000,
    securityDeposit: 5000,
    transportationCharge: 4000,
    operatorChargePerDay: 850,
    minRentalDays: 1,
    availability: 'Available',
    operatingCapacity: '11,000 kg static weight',
    fuelType: 'Diesel',
    weight: '11,200 kg',
    dimensions: '6.1 × 2.3 × 3.1 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Vibration frequency', value: '30 / 45 Hz' },
      { label: 'Drum width', value: '2,240 mm' },
      { label: 'Engine', value: 'Ashok Leyland 6-cylinder, 76 kW' },
      { label: 'Amplitude', value: '0.8 / 1.8 mm' },
    ],
    rating: 4.6,
    reviewCount: 101,
    featured: false,
  },
  {
    id: 'BR-M-008',
    name: 'Ashok Leyland 10-Wheeler Dump Truck',
    category: 'Dump Trucks',
    brand: 'Ashok Leyland',
    model: '3118 (10 × 4)',
    year: 2022,
    description:
      'A 28-tonne payload tipper for hauling soil, sand, aggregate and debris. Its 18 m³ body and strong driveline keep material moving on large earthwork and road projects.',
    image: '/images/machines/dump-truck.webp',
    city: 'Nagpur',
    state: 'Maharashtra',
    hourlyPrice: 1100,
    dailyPrice: 8000,
    weeklyPrice: 47000,
    monthlyPrice: 172000,
    securityDeposit: 7500,
    transportationCharge: 4500,
    operatorChargePerDay: 900,
    minRentalDays: 1,
    availability: 'Available',
    operatingCapacity: '18 m³ body, 28-tonne payload',
    fuelType: 'Diesel',
    weight: '31,000 kg gross vehicle weight',
    dimensions: '9.6 × 2.6 × 3.2 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine power', value: '206 kW (280 hp)' },
      { label: 'Payload', value: '28 tonnes' },
      { label: 'Body volume', value: '18 m³' },
      { label: 'Gearbox', value: '9-speed manual' },
    ],
    rating: 4.6,
    reviewCount: 74,
    featured: false,
  },
  {
    id: 'BR-M-009',
    name: 'Schwing Stetter Concrete Mixer',
    category: 'Concrete Mixers',
    brand: 'Schwing Stetter',
    model: 'AM 8 C',
    year: 2022,
    description:
      'A reliable 8 m³ transit mixer for ready-mix concrete delivery. Uniform drum speed and hydraulic discharge help site teams place concrete quickly and consistently.',
    image: '/images/machines/concrete-mixer.webp',
    city: 'Pune',
    state: 'Maharashtra',
    hourlyPrice: 1300,
    dailyPrice: 9500,
    weeklyPrice: 56000,
    monthlyPrice: 205000,
    securityDeposit: 8000,
    transportationCharge: 5000,
    operatorChargePerDay: 1000,
    minRentalDays: 1,
    availability: 'Available',
    operatingCapacity: '8 m³ drum, 7 m³ output per batch',
    fuelType: 'Diesel',
    weight: '26,500 kg',
    dimensions: '9.2 × 2.6 × 3.9 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Drum capacity', value: '8 m³' },
      { label: 'Concrete output', value: '7 m³ per batch' },
      { label: 'Engine', value: '6-cylinder diesel' },
      { label: 'Discharge', value: 'Hydraulic chute with extension' },
    ],
    rating: 4.7,
    reviewCount: 69,
    featured: true,
  },
  {
    id: 'BR-M-010',
    name: 'Toyota Forklift',
    category: 'Forklifts',
    brand: 'Toyota',
    model: '8FG25',
    year: 2023,
    description:
      'A 2.5-tonne diesel forklift for yards, warehouses and fabrication units. Smooth hydraulics and a tight turning radius make it easy to handle pallets, pipes and steel sections.',
    image: '/images/machines/forklift.webp',
    city: 'Bengaluru',
    state: 'Karnataka',
    hourlyPrice: 550,
    dailyPrice: 3800,
    weeklyPrice: 22000,
    monthlyPrice: 80000,
    securityDeposit: 4000,
    transportationCharge: 2500,
    operatorChargePerDay: 650,
    minRentalDays: 1,
    availability: 'Available',
    operatingCapacity: '2,500 kg lifting capacity',
    fuelType: 'Diesel / LPG',
    weight: '4,050 kg',
    dimensions: '3.6 × 1.2 × 2.2 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Lift capacity', value: '2,500 kg' },
      { label: 'Max lift height', value: '4,500 mm' },
      { label: 'Load centre', value: '500 mm' },
      { label: 'Engine', value: 'Toyota 1ZS, 35 kW' },
    ],
    rating: 4.8,
    reviewCount: 93,
    featured: false,
  },
  {
    id: 'BR-M-011',
    name: 'JCB 540-170 Telehandler',
    category: 'Telehandlers',
    brand: 'JCB',
    model: '540-170',
    year: 2023,
    description:
      'A 17-metre telehandler that lifts up to 4,000 kg and places materials on upper floors. It replaces site hoists and cranes for many repetitive lifting tasks and improves site safety.',
    image: '/images/machines/telehandler.webp',
    city: 'Hyderabad',
    state: 'Telangana',
    hourlyPrice: 1500,
    dailyPrice: 10500,
    weeklyPrice: 62000,
    monthlyPrice: 230000,
    securityDeposit: 9000,
    transportationCharge: 6000,
    operatorChargePerDay: 1100,
    minRentalDays: 2,
    availability: 'Available',
    operatingCapacity: '4,000 kg max lift, 17 m lift height',
    fuelType: 'Diesel',
    weight: '11,700 kg',
    dimensions: '6.3 × 2.4 × 2.6 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Max lift capacity', value: '4,000 kg' },
      { label: 'Max lift height', value: '16.7 m' },
      { label: 'Max forward reach', value: '13 m' },
      { label: 'Engine power', value: '81 kW turbo diesel' },
    ],
    rating: 4.8,
    reviewCount: 52,
    featured: true,
  },
  {
    id: 'BR-M-012',
    name: 'CASE 1107EX Road Roller',
    category: 'Road Rollers',
    brand: 'CASE Construction',
    model: '1107EX',
    year: 2020,
    description:
      'A 10.5-tonne vibratory compactor for road and industrial pavement work. It delivers strong compaction on granular soils and crushed-rock base layers.',
    image: '/images/machines/case-1107ex.webp',
    city: 'Nagpur',
    state: 'Maharashtra',
    hourlyPrice: 950,
    dailyPrice: 6800,
    weeklyPrice: 40000,
    monthlyPrice: 148000,
    securityDeposit: 6000,
    transportationCharge: 4500,
    operatorChargePerDay: 850,
    minRentalDays: 2,
    availability: 'Available',
    operatingCapacity: '10,500 kg operating weight',
    fuelType: 'Diesel',
    weight: '10,500 kg',
    dimensions: '6.0 × 2.2 × 3.0 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine', value: 'FPT 4-cylinder, 93 kW' },
      { label: 'Drum width', value: '2,130 mm' },
      { label: 'Vibration frequency', value: '32 / 45 Hz' },
      { label: 'Gradeability', value: '30%' },
    ],
    rating: 4.5,
    reviewCount: 58,
    featured: false,
  },
  {
    id: 'BR-M-013',
    name: 'Kobelco SK220 Excavator',
    category: 'Excavators',
    brand: 'Kobelco',
    model: 'SK220XD',
    year: 2023,
    description:
      'A 22-tonne excavator with strong digging forces and low fuel consumption. The SK220XD is well suited to trenching, quarry loading and general site excavation.',
    image: '/images/machines/kobelco-sk220.webp',
    city: 'Hyderabad',
    state: 'Telangana',
    hourlyPrice: 2000,
    dailyPrice: 14000,
    weeklyPrice: 84000,
    monthlyPrice: 315000,
    securityDeposit: 12000,
    transportationCharge: 6500,
    operatorChargePerDay: 1300,
    minRentalDays: 2,
    availability: 'Available',
    operatingCapacity: '1.1 m³ bucket capacity',
    fuelType: 'Diesel',
    weight: '22,800 kg',
    dimensions: '9.7 × 3.0 × 3.1 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine power', value: 'Hino 118 kW' },
      { label: 'Max digging depth', value: '6,700 mm' },
      { label: 'Bucket capacity', value: '1.1 m³' },
      { label: 'Drawbar pulling force', value: '203 kN' },
    ],
    rating: 4.8,
    reviewCount: 66,
    featured: false,
  },
  {
    id: 'BR-M-014',
    name: 'Mahindra EarthMaster Backhoe Loader',
    category: 'Backhoe Loaders',
    brand: 'Mahindra',
    model: 'EarthMaster SX',
    year: 2022,
    description:
      'A fuel-efficient backhoe loader for municipal, rural and urban construction work. It offers a spacious operator station and strong hydraulics for daily trenching and loading.',
    image: '/images/machines/mahindra-earthmaster.webp',
    city: 'Nashik',
    state: 'Maharashtra',
    hourlyPrice: 850,
    dailyPrice: 6000,
    weeklyPrice: 35000,
    monthlyPrice: 130000,
    securityDeposit: 5500,
    transportationCharge: 3000,
    operatorChargePerDay: 850,
    minRentalDays: 1,
    availability: 'Under Maintenance',
    operatingCapacity: '1.0 m³ front bucket / 0.24 m³ rear bucket',
    fuelType: 'Diesel',
    weight: '7,800 kg',
    dimensions: '7.0 × 2.2 × 3.5 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine power', value: 'Mahindra 4-cylinder turbo, 56 kW' },
      { label: 'Max digging depth', value: '5,200 mm' },
      { label: 'Loader capacity', value: '1,100 kg' },
      { label: 'Drive', value: '4 × 4' },
    ],
    rating: 4.6,
    reviewCount: 124,
    featured: false,
  },
  {
    id: 'BR-M-015',
    name: 'XCMG Tower Crane',
    category: 'Cranes',
    brand: 'XCMG',
    model: 'QTZ125 (XGT6015)',
    year: 2021,
    description:
      'A 60-metre jib tower crane for high-rise and commercial construction. Rental includes erection, dismantling and a certified operator, with a minimum hire period of seven days.',
    image: '/images/machines/xcmg-tower-crane.webp',
    city: 'Bengaluru',
    state: 'Karnataka',
    hourlyPrice: 2400,
    dailyPrice: 16500,
    weeklyPrice: 98000,
    monthlyPrice: 360000,
    securityDeposit: 20000,
    transportationCharge: 22000,
    operatorChargePerDay: 1600,
    minRentalDays: 7,
    availability: 'Available',
    operatingCapacity: '8-tonne max load, 60 m jib',
    fuelType: 'Electric (415 V, 50 Hz)',
    weight: '42,000 kg erection mass',
    dimensions: 'Mast 1.8 × 1.8 m; 50 m free-standing height',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Max load', value: '8,000 kg' },
      { label: 'Tip load', value: '1,500 kg at 60 m' },
      { label: 'Jib length', value: '60 m' },
      { label: 'Power supply', value: '415 V, 50 Hz, 3-phase' },
    ],
    rating: 4.7,
    reviewCount: 31,
    featured: false,
  },
  {
    id: 'BR-M-016',
    name: 'JCB VMT860 Tandem Compactor',
    category: 'Compactors',
    brand: 'JCB',
    model: 'VMT 860',
    year: 2022,
    description:
      'A 9-tonne tandem vibratory compactor for asphalt and granular base work. Its 1,680 mm drums and dual-frequency vibration deliver a smooth, dense finish on roads and yards.',
    image: '/images/machines/jcb-vmt860.webp',
    city: 'Pune',
    state: 'Maharashtra',
    hourlyPrice: 900,
    dailyPrice: 6200,
    weeklyPrice: 36500,
    monthlyPrice: 134000,
    securityDeposit: 5500,
    transportationCharge: 4000,
    operatorChargePerDay: 850,
    minRentalDays: 1,
    availability: 'Available',
    operatingCapacity: '9,000 kg operating weight',
    fuelType: 'Diesel',
    weight: '9,000 kg',
    dimensions: '5.4 × 2.2 × 3.0 m (L × W × H)',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine power', value: 'JCB 4-cylinder, 74 kW' },
      { label: 'Drum width', value: '1,680 mm' },
      { label: 'Vibration frequency', value: '45 / 60 Hz' },
      { label: 'Water tank', value: '500 litres' },
    ],
    rating: 4.6,
    reviewCount: 47,
    featured: false,
  },
];

function buildMachines(): Machine[] {
  return MACHINE_SEED.map(({ image, ...seed }, index) => ({
    ...seed,
    images: [image, ...MACHINE_SCENES],
    createdAt: new Date(Date.UTC(2025, 8 + (index % 3), 4 + index, 6, 30)).toISOString(),
  }));
}

function atDay(offset: number, hour = 10, minute = 30): string {
  const date = addDaysISO(new Date().toISOString().slice(0, 10), offset);
  return new Date(`${date}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`).toISOString();
}

interface SeedBookingInput {
  index: number;
  customer: User;
  machine: Machine;
  startOffset: number;
  endOffset: number;
  createdAt: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  operatorRequired: boolean;
  serviceIds: string[];
  deliveryAddress: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryPostal: string;
  instructions?: string;
  method?: PaymentMethod;
  cancellationReason?: string;
  cancelledAt?: string;
  createdOffsetForCancelled?: number;
}

function seedBookings(users: User[], machines: Machine[]): {
  bookings: Booking[];
  invoices: Invoice[];
  transactions: Transaction[];
} {
  const year = new Date().getFullYear();
  const byEmail = (email: string) => {
    const user = users.find((item) => item.email === email);
    if (!user) throw new Error(`Seed user missing: ${email}`);
    return user;
  };
  const rajesh = byEmail('rajesh.kulkarni@meridianinfra.in');
  const priya = byEmail('priya.nair@skylinebuild.in');
  const arjun = byEmail('arjun.mehta@vardhmanrealty.com');
  const machine = (id: string) => {
    const item = machines.find((m) => m.id === id);
    if (!item) throw new Error(`Seed machine missing: ${id}`);
    return item;
  };
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();

  const definitions: SeedBookingInput[] = [
    {
      index: 1,
      customer: rajesh,
      machine: machine('BR-M-001'),
      startOffset: -38,
      endOffset: -34,
      createdAt: atDay(-42),
      status: 'Completed',
      paymentStatus: 'Paid',
      operatorRequired: true,
      serviceIds: ['damage-protection'],
      deliveryAddress: 'Meridian Infra Projects, Sr. No. 118, Baner–Balewadi Link Road',
      deliveryCity: 'Pune',
      deliveryState: 'Maharashtra',
      deliveryPostal: '411045',
      instructions: 'Site gate is on the service road. Report to site engineer before unloading.',
      method: 'Net Banking',
    },
    {
      index: 2,
      customer: priya,
      machine: machine('BR-M-002'),
      startOffset: -1,
      endOffset: 4,
      createdAt: atDay(-5),
      status: 'In Progress',
      paymentStatus: 'Paid',
      operatorRequired: true,
      serviceIds: [],
      deliveryAddress: 'Skyline Structures LLP, 18th Main Road, Indiranagar',
      deliveryCity: 'Bengaluru',
      deliveryState: 'Karnataka',
      deliveryPostal: '560038',
      instructions: 'Call the site supervisor 30 minutes before delivery.',
      method: 'UPI',
    },
    {
      index: 3,
      customer: rajesh,
      machine: machine('BR-M-006'),
      startOffset: 9,
      endOffset: 12,
      createdAt: atDay(-2),
      status: 'Confirmed',
      paymentStatus: 'Partially Paid',
      operatorRequired: true,
      serviceIds: ['site-safety-kit', 'damage-protection'],
      deliveryAddress: 'Meridian Infra Projects, Plot 7, Hinjawadi Phase II',
      deliveryCity: 'Pune',
      deliveryState: 'Maharashtra',
      deliveryPostal: '411057',
      instructions: 'Steel erection work starts at 7:00 AM. Crane pad will be ready.',
      method: 'Credit Card',
    },
    {
      index: 4,
      customer: arjun,
      machine: machine('BR-M-007'),
      startOffset: 14,
      endOffset: 17,
      createdAt: new Date(now - 2 * 3_600_000).toISOString(),
      status: 'Pending',
      paymentStatus: 'Failed',
      operatorRequired: false,
      serviceIds: [],
      deliveryAddress: 'Vardhman Realty & Infra, New Link Road, Andheri West',
      deliveryCity: 'Mumbai',
      deliveryState: 'Maharashtra',
      deliveryPostal: '400053',
      method: 'UPI',
    },
    {
      index: 5,
      customer: priya,
      machine: machine('BR-M-005'),
      startOffset: -62,
      endOffset: -56,
      createdAt: atDay(-68),
      status: 'Completed',
      paymentStatus: 'Paid',
      operatorRequired: true,
      serviceIds: [],
      deliveryAddress: 'Skyline Structures LLP, Whitefield Main Road, Kadugodi',
      deliveryCity: 'Bengaluru',
      deliveryState: 'Karnataka',
      deliveryPostal: '560066',
      method: 'Debit Card',
    },
    {
      index: 6,
      customer: rajesh,
      machine: machine('BR-M-003'),
      startOffset: -90,
      endOffset: -85,
      createdAt: atDay(-95),
      status: 'Completed',
      paymentStatus: 'Paid',
      operatorRequired: true,
      serviceIds: ['fuel-support'],
      deliveryAddress: 'Meridian Infra Projects, NH-44 Bypass, Kamptee Road',
      deliveryCity: 'Nagpur',
      deliveryState: 'Maharashtra',
      deliveryPostal: '440015',
      method: 'Net Banking',
    },
    {
      index: 7,
      customer: arjun,
      machine: machine('BR-M-011'),
      startOffset: -12,
      endOffset: -10,
      createdAt: atDay(-16),
      status: 'Cancelled',
      paymentStatus: 'Pending',
      operatorRequired: true,
      serviceIds: [],
      deliveryAddress: 'Vardhman Realty & Infra, Chandivali Farm Road, Powai',
      deliveryCity: 'Mumbai',
      deliveryState: 'Maharashtra',
      deliveryPostal: '400072',
      cancellationReason: 'Cancelled by customer. Site handover was delayed.',
      cancelledAt: atDay(-14, 16, 15),
    },
    {
      index: 8,
      customer: priya,
      machine: machine('BR-M-016'),
      startOffset: 25,
      endOffset: 29,
      createdAt: atDay(-1),
      status: 'Confirmed',
      paymentStatus: 'Paid',
      operatorRequired: false,
      serviceIds: ['damage-protection'],
      deliveryAddress: 'Skyline Structures LLP, Sarjapur Main Road, Doddakannelli',
      deliveryCity: 'Bengaluru',
      deliveryState: 'Karnataka',
      deliveryPostal: '560035',
      method: 'Wallet',
    },
    {
      index: 9,
      customer: arjun,
      machine: machine('BR-M-009'),
      startOffset: -20,
      endOffset: -17,
      createdAt: atDay(-25),
      status: 'Completed',
      paymentStatus: 'Paid',
      operatorRequired: true,
      serviceIds: [],
      deliveryAddress: 'Vardhman Realty & Infra, Ghodbunder Road, Thane West',
      deliveryCity: 'Thane',
      deliveryState: 'Maharashtra',
      deliveryPostal: '400615',
      method: 'Credit Card',
    },
    {
      index: 10,
      customer: rajesh,
      machine: machine('BR-M-010'),
      startOffset: 3,
      endOffset: 5,
      createdAt: atDay(-1, 15, 10),
      status: 'Confirmed',
      paymentStatus: 'Paid',
      operatorRequired: false,
      serviceIds: [],
      deliveryAddress: 'Meridian Infra Projects, Chakan MIDC Phase I, Storage Yard',
      deliveryCity: 'Pune',
      deliveryState: 'Maharashtra',
      deliveryPostal: '410501',
      instructions: 'Forklift is needed for unloading steel racks at the storage yard.',
      method: 'UPI',
    },
  ];

  const bookings: Booking[] = [];
  const invoices: Invoice[] = [];
  const transactions: Transaction[] = [];

  definitions.forEach((def) => {
    const startDate = addDaysISO(today, def.startOffset);
    const endDate = addDaysISO(today, def.endOffset);
    const pricing = calculatePricing(
      def.machine,
      startDate,
      endDate,
      def.operatorRequired,
      def.serviceIds,
      GST_RATE,
    );
    if (!pricing) throw new Error(`Pricing failed for seed booking ${def.index}`);
    const rental: RentalDetails = {
      startDate,
      endDate,
      rentalDays: pricing.rentalDays,
      deliveryAddress: def.deliveryAddress,
      city: def.deliveryCity,
      state: def.deliveryState,
      postalCode: def.deliveryPostal,
      deliveryInstructions: def.instructions ?? '',
      operatorRequired: def.operatorRequired,
      additionalServiceIds: def.serviceIds,
    };
    const customer: CustomerDetails = {
      fullName: `${def.customer.firstName} ${def.customer.lastName}`,
      email: def.customer.email,
      mobile: def.customer.mobile,
      companyName: def.customer.companyName,
      billingAddress: def.customer.address,
      city: def.customer.city,
      state: def.customer.state,
      postalCode: def.customer.postalCode,
      country: def.customer.country,
    };

    const bookingNumber = `BR-${year}-${String(def.index).padStart(4, '0')}`;
    const bookingId = `bkg-seed-${String(def.index).padStart(3, '0')}`;
    let amountPaid = 0;
    if (def.paymentStatus === 'Paid') amountPaid = pricing.total;
    if (def.paymentStatus === 'Partially Paid') amountPaid = Math.round(pricing.total * 0.3);

    const createdAtDate = new Date(def.createdAt);
    const paymentDueAt =
      def.status === 'Pending'
        ? new Date(now + 22 * 3_600_000).toISOString()
        : new Date(createdAtDate.getTime() + PAYMENT_HOLD_HOURS * 3_600_000).toISOString();

    let latestPaymentReference: string | null = null;
    let invoicePaymentReference = '—';
    const txnCreatedAt = new Date(createdAtDate.getTime() + 8 * 60_000).toISOString();
    const createdStamp = dateStamp(createdAtDate);

    if (def.status === 'Pending' && def.paymentStatus === 'Failed') {
      const failedRef = `BRPAY-${dateStamp(new Date(now - 2 * 3_600_000))}-${randomToken(6)}`;
      transactions.push({
        id: 'txn-seed-004-f',
        reference: failedRef,
        bookingId,
        bookingNumber,
        customerId: def.customer.id,
        customerName: customer.fullName,
        method: def.method ?? 'UPI',
        amount: pricing.total,
        status: 'Failed',
        note: 'Payment was declined in the local payment simulation. No money was transferred.',
        createdAt: new Date(now - 1.9 * 3_600_000).toISOString(),
      });
    }

    if (amountPaid > 0) {
      const reference = `BRPAY-${createdStamp}-${randomToken(6)}`;
      latestPaymentReference = reference;
      invoicePaymentReference = reference;
      transactions.push({
        id: `txn-seed-${String(def.index).padStart(3, '0')}`,
        reference,
        bookingId,
        bookingNumber,
        customerId: def.customer.id,
        customerName: customer.fullName,
        method: def.method ?? 'Net Banking',
        amount: amountPaid,
        status: 'Successful',
        note:
          def.paymentStatus === 'Paid'
            ? 'Payment completed in the local payment simulation. No real money was transferred.'
            : 'Advance payment completed in the local payment simulation. Balance is due before dispatch.',
        createdAt: txnCreatedAt,
      });
    }

    const booking: Booking = {
      id: bookingId,
      bookingNumber,
      customerId: def.customer.id,
      machineId: def.machine.id,
      machine: {
        id: def.machine.id,
        name: def.machine.name,
        category: def.machine.category,
        brand: def.machine.brand,
        model: def.machine.model,
        year: def.machine.year,
        image: def.machine.images[0],
        dailyPrice: def.machine.dailyPrice,
        weeklyPrice: def.machine.weeklyPrice,
        monthlyPrice: def.machine.monthlyPrice,
        hourlyPrice: def.machine.hourlyPrice,
        securityDeposit: def.machine.securityDeposit,
        transportationCharge: def.machine.transportationCharge,
        operatorChargePerDay: def.machine.operatorChargePerDay,
        minRentalDays: def.machine.minRentalDays,
      },
      rental,
      customer,
      pricing,
      status: def.status,
      paymentStatus: def.paymentStatus,
      amountPaid,
      paymentDueAt,
      latestPaymentReference,
      createdAt: def.createdAt,
      updatedAt: def.cancelledAt ?? txnCreatedAt,
      cancelledAt: def.cancelledAt,
      cancellationReason: def.cancellationReason,
      completedAt:
        def.status === 'Completed'
          ? new Date(`${endDate}T18:00:00`).toISOString()
          : undefined,
    };
    bookings.push(booking);

    invoices.push({
      id: `inv-seed-${String(def.index).padStart(3, '0')}`,
      invoiceNumber: `INV-${year}-${String(def.index).padStart(4, '0')}`,
      invoiceDate: def.createdAt,
      bookingId,
      bookingNumber,
      customerId: def.customer.id,
      paymentStatus: def.paymentStatus,
      paymentReference: invoicePaymentReference,
      createdAt: def.createdAt,
      updatedAt: def.cancelledAt ?? txnCreatedAt,
    });
  });

  return { bookings, invoices, transactions };
}

function seedInquiries(): Inquiry[] {
  const hour = 3_600_000;
  return [
    {
      id: 'inq-seed-001',
      fullName: 'Suresh Patil',
      email: 'suresh.patil@aureliaestates.in',
      phone: '9822011467',
      subject: 'Request a Quote',
      message:
        'We are starting a residential project at Wakad and need two 20-tonne excavators and one backhoe loader for about 45 days. Please share a package quotation with operator and transport charges.',
      status: 'New',
      createdAt: new Date(Date.now() - 3 * hour).toISOString(),
      updatedAt: new Date(Date.now() - 3 * hour).toISOString(),
    },
    {
      id: 'inq-seed-002',
      fullName: 'Meera Iyer',
      email: 'meera@greenlineinfra.com',
      phone: '9845071120',
      subject: 'Equipment Availability',
      message:
        'We need a tower crane with a 60-metre jib for a commercial project in Bengaluru from next month. Is the XCMG tower crane available for an eight-week hire? Please include erection and dismantling.',
      status: 'In Progress',
      createdAt: new Date(Date.now() - 2 * 24 * hour).toISOString(),
      updatedAt: new Date(Date.now() - 20 * hour).toISOString(),
    },
    {
      id: 'inq-seed-003',
      fullName: 'Rohit Sharma',
      email: 'rohit.sharma@urbanedge.co.in',
      phone: '9930112245',
      subject: 'Existing Booking Support',
      message:
        'Our crane booking is scheduled for next week. The site access road will be closed between 9 AM and 11 AM. Can the delivery team arrive after 11:30 AM?',
      status: 'Resolved',
      createdAt: new Date(Date.now() - 5 * 24 * hour).toISOString(),
      updatedAt: new Date(Date.now() - 4 * 24 * hour).toISOString(),
    },
    {
      id: 'inq-seed-004',
      fullName: 'Kavita Deshmukh',
      email: 'kavita@nirmitienterprises.in',
      phone: '9765419083',
      subject: 'Billing & Payments',
      message:
        'Please confirm whether the security deposit is included in the GST amount. We also need our company GSTIN printed on the rental invoice for a road roller hire in Nashik.',
      status: 'New',
      createdAt: new Date(Date.now() - 22 * hour).toISOString(),
      updatedAt: new Date(Date.now() - 22 * hour).toISOString(),
    },
  ];
}

/**
 * Creates realistic initial records when collections are empty.
 * Existing records are never overwritten, so user data survives upgrades.
 */
export async function initializeData(): Promise<void> {
  try {
    const admins = readList<AdminUser>(KEYS.admins);
    if (admins.length === 0) {
      const admin: AdminUser = {
        id: 'adm-seed-001',
        name: 'Vikram Deshpande',
        email: 'admin@buildrent.in',
        role: 'admin',
        passwordHash: await hashPassword('admin@buildrent.in', 'Admin@2026'),
        createdAt: '2024-01-08T04:30:00.000Z',
      };
      writeList(KEYS.admins, [admin]);
    }

    const marker = readLocal<string | null>(KEYS.seedMarker, null);
    if (marker !== SEED_VERSION) {
      let users = readList<User>(KEYS.users);
      if (users.length === 0) {
        const [rajeshHash, priyaHash, arjunHash] = await Promise.all([
          hashPassword('rajesh.kulkarni@meridianinfra.in', 'Build@2026'),
          hashPassword('priya.nair@skylinebuild.in', 'Skyline@2026'),
          hashPassword('arjun.mehta@vardhmanrealty.com', 'Vardhman@2026'),
        ]);
        users = [
          {
            id: 'usr-seed-001',
            firstName: 'Rajesh',
            lastName: 'Kulkarni',
            email: 'rajesh.kulkarni@meridianinfra.in',
            mobile: '9822041876',
            companyName: 'Meridian Infra Projects Pvt. Ltd.',
            passwordHash: rajeshHash,
            address: 'Flat 402, Aashiyana Residency, Baner Road',
            city: 'Pune',
            state: 'Maharashtra',
            postalCode: '411045',
            country: 'India',
            createdAt: '2025-08-14T05:15:00.000Z',
            updatedAt: '2025-08-14T05:15:00.000Z',
          },
          {
            id: 'usr-seed-002',
            firstName: 'Priya',
            lastName: 'Nair',
            email: 'priya.nair@skylinebuild.in',
            mobile: '9845077231',
            companyName: 'Skyline Structures LLP',
            passwordHash: priyaHash,
            address: 'No. 18, 4th Cross, Indiranagar',
            city: 'Bengaluru',
            state: 'Karnataka',
            postalCode: '560038',
            country: 'India',
            createdAt: '2025-11-03T07:40:00.000Z',
            updatedAt: '2025-11-03T07:40:00.000Z',
          },
          {
            id: 'usr-seed-003',
            firstName: 'Arjun',
            lastName: 'Mehta',
            email: 'arjun.mehta@vardhmanrealty.com',
            mobile: '9324055617',
            companyName: 'Vardhman Realty & Infra',
            passwordHash: arjunHash,
            address: 'B-704, Lokhandwala Complex, Andheri West',
            city: 'Mumbai',
            state: 'Maharashtra',
            postalCode: '400053',
            country: 'India',
            createdAt: '2026-01-22T06:20:00.000Z',
            updatedAt: '2026-01-22T06:20:00.000Z',
          },
        ];
        writeList(KEYS.users, users);
      }

      if (readList<Category>(KEYS.categories).length === 0) writeList(KEYS.categories, CATEGORY_SEED);
      let machines = readList<Machine>(KEYS.machines);
      if (machines.length === 0) {
        machines = buildMachines();
        writeList(KEYS.machines, machines);
      }
      if (readLocal<CompanySettings | null>(KEYS.settings, null) === null) {
        writeLocal(KEYS.settings, DEFAULT_SETTINGS);
      }
      if (readList<Booking>(KEYS.bookings).length === 0) {
        const seeded = seedBookings(users, machines);
        writeList(KEYS.bookings, seeded.bookings);
        writeList(KEYS.invoices, seeded.invoices);
        writeList(KEYS.transactions, seeded.transactions);
      }
      if (readList<Inquiry>(KEYS.inquiries).length === 0) writeList(KEYS.inquiries, seedInquiries());
      writeLocal(KEYS.seedMarker, SEED_VERSION);
    }
  } catch (error) {
    console.warn('BuildRent data initialization issue:', error);
  }
  expireStaleBookings();
}
