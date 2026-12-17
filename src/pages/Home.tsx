import { useMemo, useState, type FormEvent } from 'react';
import { assetUrl } from '../utils/asset';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeIndianRupee,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  FileText,
  Headset,
  MapPin,
  MousePointerClick,
  Phone,
  Quote,
  Search,
  ShieldCheck,
  Star,
  Truck,
  Wrench,
} from 'lucide-react';
import MachineCard from '../components/MachineCard';
import { usePageTitle } from '../hooks/usePageTitle';
import { getBookings } from '../services/bookingService';
import {
  getCategories,
  getCategoryCount,
  getMachines,
  getStartingPrice,
} from '../services/machineService';
import { getSettings } from '../services/settingsService';
import { formatINR } from '../utils/format';

const WHY_CHOOSE_US = [
  {
    icon: ShieldCheck,
    title: 'Well-Maintained Equipment',
    text: 'Every machine is serviced, inspected and certified before it leaves our yard. You get equipment that is ready to work.',
  },
  {
    icon: BadgeIndianRupee,
    title: 'Competitive Rental Pricing',
    text: 'Clear daily, weekly and monthly rates with no hidden charges. Choose the plan that fits your project budget.',
  },
  {
    icon: CalendarRange,
    title: 'Flexible Rental Periods',
    text: 'Hire a machine for a single shift or a full season. Longer terms get better rates and priority scheduling.',
  },
  {
    icon: Wrench,
    title: 'Reliable Equipment Support',
    text: 'Field engineers and a 24 × 7 helpline keep your machines running. If a breakdown happens, we respond fast.',
  },
  {
    icon: FileText,
    title: 'Transparent Pricing',
    text: 'Rent, transport, operator, deposit and GST are shown before you confirm. No surprises on the invoice.',
  },
  {
    icon: MousePointerClick,
    title: 'Convenient Booking Process',
    text: 'Choose a machine, pick your dates and confirm online in minutes. Your booking and invoice stay in one place.',
  },
];

const HOW_IT_WORKS = [
  {
    title: 'Explore Equipment',
    text: 'Compare machines by capacity, location, daily rate and availability. Check full specifications before you choose.',
  },
  {
    title: 'Select Rental Duration',
    text: 'Pick your start and end dates. Add an operator, delivery details and any extra site services you need.',
  },
  {
    title: 'Confirm Booking',
    text: 'Review the complete price breakdown and confirm your booking. We hold the machine for your selected dates.',
  },
  {
    title: 'Complete Payment',
    text: 'Pay the full amount or a 30% advance. Your invoice is generated instantly and the machine is scheduled.',
  },
];

const SERVICES = [
  {
    image: '/images/site/delivery.webp',
    title: 'Equipment Rental on Flexible Terms',
    text: 'From a two-day trenching job to a six-month earthwork package, we match the fleet and the rental plan to your schedule.',
  },
  {
    image: '/images/site/engineers.webp',
    title: 'Operated and Bare Rentals',
    text: 'Hire with a certified, experienced operator or take the machine bare if your team has trained personnel.',
  },
  {
    image: '/images/site/workshop.webp',
    title: 'Preventive Maintenance',
    text: 'Scheduled inspections, genuine spares and a well-equipped workshop keep every unit in dependable working condition.',
  },
  {
    image: '/images/site/hero.webp',
    title: 'Site Delivery and Mobilisation',
    text: 'Low-bed trailers, traffic permissions and trained loading crews bring your machine to site on the promised date.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'The excavator reached our Baner site at 7 AM as promised. The operator knew the job and the billing matched the quote to the rupee. We have since booked two more machines.',
    name: 'Rajesh Kulkarni',
    role: 'Project Director, Meridian Infra Projects',
    initials: 'RK',
  },
  {
    quote:
      'We needed a tower crane for a high-rise in Bengaluru at short notice. BuildRent handled the erection team, safety paperwork and monthly invoicing without a single follow-up.',
    name: 'Priya Nair',
    role: 'Partner, Skyline Structures LLP',
    initials: 'PN',
  },
  {
    quote:
      'The online advance payment and instant invoice made our accounts team very happy. The telehandler was in excellent condition and the support engineer called the same evening.',
    name: 'Arjun Mehta',
    role: 'Head of Projects, Vardhman Realty & Infra',
    initials: 'AM',
  },
];

const HOME_FAQS = [
  {
    q: 'How do I book construction equipment on BuildRent?',
    a: 'Create an account, open the Machinery page and select the machine you need. Choose your rental dates, add delivery details and an operator if required, review the price breakdown and confirm. You can pay the full amount or a 30% advance to lock the dates.',
  },
  {
    q: 'What documents are required before equipment delivery?',
    a: 'We need a valid photo ID of the site representative, the signed rental agreement and proof of site address. For high-value machines such as cranes, we also collect a copy of the contractor’s registration and site safety plan.',
  },
  {
    q: 'Is the security deposit included in the rental price?',
    a: 'The security deposit is shown separately in your price breakdown and invoice. It is refundable after the machine is returned in good condition and all rental dues are cleared, usually within 5 to 7 working days.',
  },
  {
    q: 'Can I hire a machine with an operator?',
    a: 'Yes. Most machines can be booked with a certified operator. Select “Operator Required” during booking and the operator charge for each rental day is added to your estimate automatically.',
  },
  {
    q: 'What happens if the machine breaks down on site?',
    a: 'Call our 24 × 7 equipment support line. For active rentals, a field engineer is assigned immediately. If the fault cannot be fixed on site, we arrange a replacement machine as quickly as possible.',
  },
  {
    q: 'How is GST calculated on my rental invoice?',
    a: 'GST at 18% applies to the base rental, transportation, operator and additional service charges. The refundable security deposit is not taxed. The invoice shows the taxable amount and GST separately.',
  },
];

const DURATION_OPTIONS = [
  { value: '', label: 'Any duration' },
  { value: '1', label: '1 day' },
  { value: '3', label: '3 days' },
  { value: '7', label: '1 week (7 days)' },
  { value: '14', label: '2 weeks (14 days)' },
  { value: '30', label: '1 month (30 days)' },
];

export default function Home() {
  usePageTitle();
  const navigate = useNavigate();
  const settings = getSettings();
  const machines = useMemo(() => getMachines(), []);
  const bookings = useMemo(() => getBookings(), []);
  const categories = useMemo(() => getCategories(), []);
  const featured = useMemo(() => machines.filter((machine) => machine.featured).slice(0, 6), [machines]);
  const popular = useMemo(
    () => [...machines].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 4),
    [machines],
  );
  const cityOptions = useMemo(
    () => Array.from(new Set(machines.map((machine) => machine.city))).sort((a, b) => a.localeCompare(b)),
    [machines],
  );

  const [machineName, setMachineName] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [days, setDays] = useState('');

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (machineName.trim()) params.set('q', machineName.trim());
    if (category) params.set('category', category);
    if (city) params.set('city', city);
    if (days) params.set('days', days);
    navigate(`/machinery${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="hero__overlay" aria-hidden="true" />
        <div className="container hero__inner">
          <span className="eyebrow eyebrow--on-dark">
            <span className="eyebrow__line" aria-hidden="true" /> India’s trusted equipment rental partner since{' '}
            {settings.foundedYear}
          </span>
          <h1>
            Reliable Construction Equipment for <span>Every Project.</span>
          </h1>
          <p className="hero__lead">
            Excavators, cranes, loaders, rollers and more — delivered to your site, maintained by our engineers
            and priced with complete transparency. Tell us the work. We will get the right machine there.
          </p>
          <div className="hero__actions">
            <Link to="/machinery" className="btn btn-brand btn-lg">
              Explore Machinery <ArrowRight size={19} aria-hidden="true" />
            </Link>
            <Link to="/contact?subject=Request%20a%20Quote" className="btn btn-outline-light btn-lg">
              Request a Quote
            </Link>
          </div>
          <ul className="hero__points">
            <li>
              <CheckCircle2 size={17} aria-hidden="true" /> Certified, site-ready fleet
            </li>
            <li>
              <CheckCircle2 size={17} aria-hidden="true" /> Transparent daily, weekly and monthly rates
            </li>
            <li>
              <CheckCircle2 size={17} aria-hidden="true" /> 24 × 7 support for active rentals
            </li>
          </ul>
        </div>
      </section>

      {/* Search + stats */}
      <section className="home-search" aria-label="Find machinery">
        <div className="container">
          <form className="search-card" onSubmit={handleSearch}>
            <div className="search-card__head">
              <div>
                <span className="eyebrow">Find Your Machine</span>
                <h2>What equipment does your site need?</h2>
              </div>
              <p>Search live availability across our fleet of {machines.length}+ machines.</p>
            </div>
            <div className="row g-3 align-items-end">
              <div className="col-lg-3 col-md-6">
                <label className="form-label" htmlFor="home-machine">
                  Machine name
                </label>
                <input
                  id="home-machine"
                  className="form-control"
                  list="home-machine-options"
                  placeholder="e.g. Excavator, Crane"
                  value={machineName}
                  onChange={(event) => setMachineName(event.target.value)}
                />
                <datalist id="home-machine-options">
                  {machines.map((machine) => (
                    <option key={machine.id} value={machine.name} />
                  ))}
                </datalist>
              </div>
              <div className="col-lg-3 col-md-6">
                <label className="form-label" htmlFor="home-category">
                  Machine category
                </label>
                <select
                  id="home-category"
                  className="form-select"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="">All categories</option>
                  {categories.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-lg-2 col-md-6">
                <label className="form-label" htmlFor="home-city">
                  Location
                </label>
                <select
                  id="home-city"
                  className="form-select"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                >
                  <option value="">All locations</option>
                  {cityOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-lg-2 col-md-6">
                <label className="form-label" htmlFor="home-days">
                  Rental duration
                </label>
                <select
                  id="home-days"
                  className="form-select"
                  value={days}
                  onChange={(event) => setDays(event.target.value)}
                >
                  {DURATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-lg-2 col-12">
                <button type="submit" className="btn btn-ink w-100 search-card__btn">
                  <Search size={18} aria-hidden="true" /> Search
                </button>
              </div>
            </div>
          </form>

          <div className="stats-strip">
            <div>
              <strong>15+</strong>
              <span>Years of site experience</span>
            </div>
            <div>
              <strong>{machines.length}+</strong>
              <span>Machines ready to deploy</span>
            </div>
            <div>
              <strong>{categories.length}</strong>
              <span>Equipment categories</span>
            </div>
            <div>
              <strong>10+</strong>
              <span>Cities served across India</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured machinery */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Featured Machinery</span>
              <h2>Equipment your project can count on</h2>
              <p>Hand-picked machines from our fleet, ready for site delivery with clear rental rates.</p>
            </div>
            <Link to="/machinery" className="btn btn-outline-ink">
              View All Machinery <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="row g-4">
            {featured.map((machine) => (
              <div className="col-xl-4 col-md-6" key={machine.id}>
                <MachineCard machine={machine} bookings={bookings} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="section section--soft">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Equipment Categories</span>
              <h2>Find the right machine for every job</h2>
              <p>From foundation digging to high-rise lifting, explore our fleet by equipment type.</p>
            </div>
            <Link to="/categories" className="btn btn-outline-ink">
              All Categories <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="category-grid">
            {categories.map((item) => {
              const count = getCategoryCount(item.name, machines);
              const price = getStartingPrice(item.name, machines);
              return (
                <Link
                  key={item.id}
                  to={`/machinery?category=${encodeURIComponent(item.name)}`}
                  className="category-tile"
                >
                  <img src={assetUrl(item.image)} alt="" loading="lazy" aria-hidden="true" />
                  <span className="category-tile__overlay" aria-hidden="true" />
                  <span className="category-tile__content">
                    <strong>{item.name}</strong>
                    <span>
                      {count} {count === 1 ? 'machine' : 'machines'}
                      {price > 0 ? ` · from ${formatINR(price)}/day` : ''}
                    </span>
                  </span>
                  <span className="category-tile__arrow" aria-hidden="true">
                    <ArrowUpRight size={18} />
                  </span>
                </Link>
              );
            })}
            <Link to="/categories" className="category-tile category-tile--cta">
              <span className="category-tile__content">
                <strong>Explore the full fleet</strong>
                <span>Browse all categories and compare specifications</span>
              </span>
              <span className="category-tile__arrow" aria-hidden="true">
                <ArrowRight size={20} />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="section">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <span className="eyebrow">Why Choose BuildRent</span>
              <h2>Equipment reliability that protects your schedule</h2>
              <p>
                Every rental is backed by our own workshop, experienced operators and a team that understands
                construction deadlines.
              </p>
            </div>
          </div>
          <div className="row g-4">
            {WHY_CHOOSE_US.map((item) => {
              const Icon = item.icon;
              return (
                <div className="col-lg-4 col-md-6" key={item.title}>
                  <div className="feature-card">
                    <span className="feature-card__icon" aria-hidden="true">
                      <Icon size={24} />
                    </span>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section how-section">
        <div className="container">
          <div className="section-head section-head--on-dark">
            <div>
              <span className="eyebrow eyebrow--on-dark">How It Works</span>
              <h2>From site requirement to machine on site in four steps</h2>
              <p>A simple, transparent process built for busy project teams.</p>
            </div>
            <Link to="/booking" className="btn btn-brand">
              Start a Booking <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="row g-4 how-steps">
            {HOW_IT_WORKS.map((step, index) => (
              <div className="col-lg-3 col-md-6" key={step.title}>
                <div className="how-step">
                  <span className="how-step__number">0{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular equipment */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Popular Equipment</span>
              <h2>Most requested by contractors this season</h2>
              <p>These machines are booked again and again for their reliability and productivity.</p>
            </div>
          </div>
          <div className="row g-4">
            <div className="col-lg-8">
              <div className="popular-list">
                {popular.map((machine, index) => (
                  <Link to={`/machinery/${machine.id}`} className="popular-item" key={machine.id}>
                    <span className="popular-item__rank">0{index + 1}</span>
                    <img src={assetUrl(machine.images[0])} alt={machine.name} loading="lazy" />
                    <span className="popular-item__body">
                      <span className="popular-item__cat">{machine.category}</span>
                      <strong>{machine.name}</strong>
                      <span className="popular-item__meta">
                        <Star size={14} fill="currentColor" aria-hidden="true" /> {machine.rating.toFixed(1)} ·{' '}
                        {machine.reviewCount} verified reviews · {machine.city}
                      </span>
                    </span>
                    <span className="popular-item__price">
                      <strong>{formatINR(machine.dailyPrice)}</strong>
                      <span>per day</span>
                    </span>
                    <ArrowRight size={18} className="popular-item__arrow" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
            <div className="col-lg-4">
              <aside className="advisor-card">
                <span className="advisor-card__icon" aria-hidden="true">
                  <Headset size={26} />
                </span>
                <h3>Not sure which machine fits your site?</h3>
                <p>
                  Share your work scope, site conditions and timeline. Our equipment advisor will suggest the
                  right machine and rental plan within one working hour.
                </p>
                <Link to="/contact?subject=Request%20a%20Quote" className="btn btn-brand w-100">
                  Talk to an Advisor <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="advisor-card__phone">
                  <Phone size={17} aria-hidden="true" /> {settings.phone}
                </a>
                <span className="advisor-card__hours">{settings.hours}</span>
              </aside>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="section section--soft">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Our Services</span>
              <h2>More than machine hire</h2>
              <p>End-to-end rental support that keeps your site productive from first load to final collection.</p>
            </div>
            <Link to="/about" className="btn btn-outline-ink">
              About Our Company <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="row g-4">
            {SERVICES.map((service) => (
              <div className="col-lg-3 col-md-6" key={service.title}>
                <article className="service-card h-100">
                  <div className="service-card__media">
                    <img src={assetUrl(service.image)} alt="" loading="lazy" aria-hidden="true" />
                  </div>
                  <div className="service-card__body">
                    <h3>{service.title}</h3>
                    <p>{service.text}</p>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <span className="eyebrow">Customer Testimonials</span>
              <h2>Trusted by teams who build India</h2>
              <p>Contractors, developers and project owners rely on BuildRent to keep work moving.</p>
            </div>
          </div>
          <div className="row g-4">
            {TESTIMONIALS.map((item) => (
              <div className="col-lg-4" key={item.name}>
                <figure className="testimonial-card h-100">
                  <Quote size={30} className="testimonial-card__quote" aria-hidden="true" />
                  <div className="testimonial-card__stars" aria-label="5 out of 5 stars">
                    {[0, 1, 2, 3, 4].map((star) => (
                      <Star key={star} size={16} fill="currentColor" aria-hidden="true" />
                    ))}
                  </div>
                  <blockquote>{item.quote}</blockquote>
                  <figcaption>
                    <span className="avatar">{item.initials}</span>
                    <div>
                      <strong>{item.name}</strong>
                      <span>{item.role}</span>
                    </div>
                  </figcaption>
                </figure>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section section--soft">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-4">
              <span className="eyebrow">Frequently Asked Questions</span>
              <h2>Answers before you book</h2>
              <p className="section-lead">
                Quick answers about booking, delivery, deposits and support. Need more detail? Our full FAQ
                covers payments, documents and policies.
              </p>
              <Link to="/faq" className="btn btn-outline-ink mt-2">
                Read All FAQs <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <div className="col-lg-8">
              <div className="faq-list">
                {HOME_FAQS.map((item, index) => (
                  <details className="faq-item" key={item.q} open={index === 0}>
                    <summary>
                      <span>{item.q}</span>
                      <ChevronDown size={19} aria-hidden="true" />
                    </summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="cta-band">
        <div className="cta-band__bg" aria-hidden="true" />
        <div className="container cta-band__inner">
          <div>
            <span className="eyebrow eyebrow--on-dark">Ready to Mobilise?</span>
            <h2>Have a project deadline? Let’s get the right machine on site.</h2>
            <p>
              Send us your requirement, site location and dates. You will get a clear commercial proposal from
              our rental team, usually within one working hour.
            </p>
          </div>
          <div className="cta-band__actions">
            <Link to="/contact?subject=Request%20a%20Quote" className="btn btn-brand btn-lg">
              Request a Quote <ArrowRight size={19} aria-hidden="true" />
            </Link>
            <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="btn btn-outline-light btn-lg">
              <Phone size={18} aria-hidden="true" /> {settings.phone}
            </a>
            <span className="cta-band__note">
              <MapPin size={15} aria-hidden="true" /> Head office: {settings.city}, {settings.state} · Delivery
              across 10+ cities
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
