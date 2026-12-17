import { Link } from 'react-router-dom';
import { assetUrl } from '../utils/asset';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  HardHat,
  HeartHandshake,
  Phone,
  ShieldCheck,
  Target,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import PageHero from '../components/PageHero';
import { usePageTitle } from '../hooks/usePageTitle';
import { getSettings } from '../services/settingsService';

const VALUES = [
  {
    icon: Eye,
    title: 'Our Vision',
    text: 'To be India’s most trusted construction equipment rental partner, known for equipment that is ready to work and service that keeps projects moving.',
  },
  {
    icon: Target,
    title: 'Our Mission',
    text: 'To give contractors and developers simple access to a modern, well-maintained fleet at fair prices, backed by experienced people and transparent processes.',
  },
  {
    icon: HeartHandshake,
    title: 'Our Commitment',
    text: 'We commit to safe machines, clear commercial terms and honest communication from the first enquiry to the final collection.',
  },
];

const QUALITY_POINTS = [
  'Every machine is inspected and serviced before dispatch.',
  'Genuine spares and certified lubricants are used for all maintenance.',
  'Hour-meter readings and condition reports are recorded at handover.',
  'Equipment is replaced quickly if a fault cannot be fixed on site.',
];

const SAFETY_POINTS = [
  'Certified operators with verified experience on each machine type.',
  'Pre-delivery safety checks and load chart verification for lifting equipment.',
  'Operator induction and toolbox talks are encouraged at every site.',
  'Incident reporting and root-cause review for every safety event.',
];

const STRENGTHS = [
  { icon: Truck, title: 'Own Fleet, Better Control', text: 'We own and maintain our core fleet, so delivery dates and machine condition stay under our control.' },
  { icon: Wrench, title: 'In-House Workshop', text: 'Our Pune workshop and mobile service vans handle preventive maintenance and on-site repairs.' },
  { icon: Users, title: 'Experienced Team', text: 'Rental advisors, field engineers and certified operators who understand real site conditions.' },
  { icon: Award, title: '15+ Years of Service', text: 'Since 2009, we have supported infrastructure, industrial, commercial and residential projects.' },
  { icon: ShieldCheck, title: 'Safety First', text: 'Documented inspections, trained operators and clear safety responsibilities for every rental.' },
  { icon: HardHat, title: 'Built for Indian Sites', text: 'Our fleet is selected for Indian soil conditions, site access constraints and project timelines.' },
];

export default function About() {
  usePageTitle('About Us');
  const settings = getSettings();

  return (
    <>
      <PageHero
        eyebrow="About BuildRent"
        title="Equipment that keeps India building"
        subtitle="Since 2009, BuildRent Equipment Solutions has helped contractors, developers and project owners hire dependable construction machinery with clear pricing and reliable support."
      />

      <section className="section">
        <div className="container">
          <div className="row g-5 align-items-center">
            <div className="col-lg-6">
              <div className="about-image about-image--main">
                <img src={assetUrl('/images/site/engineers.webp')} alt="BuildRent engineers reviewing a site plan" />
                <div className="about-image__badge">
                  <strong>15+</strong>
                  <span>Years powering projects</span>
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              <span className="eyebrow">Company Introduction</span>
              <h2>From one backhoe loader to a complete equipment partner</h2>
              <p className="section-lead">
                BuildRent began in Pune with a simple idea: contractors should not lose productive days waiting for
                a machine that is late, poorly maintained or unclear about costs. We started with a small fleet of
                backhoe loaders and a promise to answer every call.
              </p>
              <p>
                Today, our fleet covers excavators, bulldozers, cranes, wheel loaders, road rollers, compactors,
                concrete mixers, dump trucks, forklifts and telehandlers. We support projects across Maharashtra,
                Karnataka, Telangana and beyond, from single-day utility jobs to multi-month infrastructure
                packages.
              </p>
              <p>
                What has not changed is the way we work. Every machine is prepared by our own workshop team. Every
                price is explained before you confirm. Every rental is backed by an engineer who answers when you
                call.
              </p>
              <div className="about-stats">
                <div>
                  <strong>{new Date().getFullYear() - settings.foundedYear}+</strong>
                  <span>Years in business</span>
                </div>
                <div>
                  <strong>450+</strong>
                  <span>Projects supported</span>
                </div>
                <div>
                  <strong>10+</strong>
                  <span>Cities served</span>
                </div>
                <div>
                  <strong>24 × 7</strong>
                  <span>Rental support</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <span className="eyebrow">What Drives Us</span>
              <h2>Vision, mission and commitment</h2>
            </div>
          </div>
          <div className="row g-4">
            {VALUES.map((value) => {
              const Icon = value.icon;
              return (
                <div className="col-lg-4" key={value.title}>
                  <div className="value-card h-100">
                    <span className="feature-card__icon" aria-hidden="true">
                      <Icon size={24} />
                    </span>
                    <h3>{value.title}</h3>
                    <p>{value.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row g-5 align-items-center">
            <div className="col-lg-6">
              <span className="eyebrow">Equipment Quality</span>
              <h2>Well-maintained machines are not an accident</h2>
              <p className="section-lead">
                A machine that breaks down costs far more than its rental rate. That is why our workshop team
                follows a documented maintenance schedule for every unit in the fleet.
              </p>
              <ul className="check-list">
                {QUALITY_POINTS.map((point) => (
                  <li key={point}>
                    <CheckCircle2 size={18} aria-hidden="true" /> {point}
                  </li>
                ))}
              </ul>
              <Link to="/machinery" className="btn btn-outline-ink mt-3">
                Explore Our Fleet <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="col-lg-6">
              <div className="about-image about-image--offset">
                <img src={assetUrl('/images/site/workshop.webp')} alt="BuildRent service yard with machines ready for dispatch" />
                <div className="about-image__caption">
                  <Wrench size={18} aria-hidden="true" /> Our service yard in Bhosari, Pune
                </div>
              </div>
            </div>
          </div>

          <div className="row g-5 align-items-center mt-5 pt-lg-4">
            <div className="col-lg-6 order-lg-2">
              <span className="eyebrow">Safety Standards</span>
              <h2>Everyone goes home safe at the end of the shift</h2>
              <p className="section-lead">
                Safe operation protects your people, our equipment and your project schedule. We build safety into
                every stage of the rental, from inspection to operator briefing.
              </p>
              <ul className="check-list">
                {SAFETY_POINTS.map((point) => (
                  <li key={point}>
                    <CheckCircle2 size={18} aria-hidden="true" /> {point}
                  </li>
                ))}
              </ul>
              <Link to="/rental-policy" className="btn btn-outline-ink mt-3">
                Read Rental Policy <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="col-lg-6 order-lg-1">
              <div className="about-image">
                <img src={assetUrl('/images/site/delivery.webp')} alt="Excavator secured on a trailer for safe transport" />
                <div className="about-image__caption">
                  <ShieldCheck size={18} aria-hidden="true" /> Secure loading and transport checks on every dispatch
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <span className="eyebrow">Why Choose Us</span>
              <h2>Six reasons project teams stay with BuildRent</h2>
              <p>We combine well-maintained equipment with practical, people-first service.</p>
            </div>
          </div>
          <div className="row g-4">
            {STRENGTHS.map((item) => {
              const Icon = item.icon;
              return (
                <div className="col-lg-4 col-md-6" key={item.title}>
                  <div className="feature-card feature-card--bordered h-100">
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

      <section className="cta-band">
        <div className="cta-band__bg" aria-hidden="true" />
        <div className="container cta-band__inner">
          <div>
            <span className="eyebrow eyebrow--on-dark">Work With BuildRent</span>
            <h2>Let’s plan the right equipment for your next project.</h2>
            <p>
              Speak with our rental team about machine selection, site delivery schedules and long-term hire
              rates.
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
              <Award size={15} aria-hidden="true" /> {settings.legalName} · Established {settings.foundedYear}
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
