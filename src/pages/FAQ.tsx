import { Link } from 'react-router-dom';
import { ChevronDown, Headset, Phone } from 'lucide-react';
import PageHero from '../components/PageHero';
import { usePageTitle } from '../hooks/usePageTitle';
import { getSettings } from '../services/settingsService';

const FAQ_GROUPS = [
  {
    title: 'Booking and Rentals',
    items: [
      {
        q: 'How do I book construction equipment?',
        a: 'Create a customer account, browse the Machinery page and select the machine you need. Choose your rental start and end dates, enter the delivery address, add an operator or extra services, review the price breakdown and confirm. You will receive a booking number and can pay online immediately.',
      },
      {
        q: 'What is the minimum rental period?',
        a: 'Each machine has its own minimum rental period, shown on the machine details page. Backhoe loaders, rollers, forklifts and dump trucks usually start from one day. Excavators and wheel loaders generally need two days, bulldozers and crawler cranes three days, and tower cranes seven days.',
      },
      {
        q: 'Can I book a machine for a future date?',
        a: 'Yes. Select any future start date. The system checks existing confirmed and held bookings for that machine. If the dates overlap with another booking, you will see the reserved period and can choose different dates or a similar machine.',
      },
      {
        q: 'Do I need an account to confirm a booking?',
        a: 'Yes. A customer account is needed so your bookings, payments and invoices stay linked to you. Registration is free and takes about two minutes.',
      },
      {
        q: 'Can I change my rental dates after booking?',
        a: 'Online date changes are not available yet. Contact our rental desk at least 48 hours before the start date. We will check machine availability and update the booking if the new dates are free.',
      },
    ],
  },
  {
    title: 'Pricing, GST and Payments',
    items: [
      {
        q: 'How is the rental price calculated?',
        a: 'The base rental uses the most economical mix of monthly, weekly and daily rates for your period. Transportation, operator charges, optional services and the refundable security deposit are added next. GST at 18% applies to the rental, transport, operator and service charges.',
      },
      {
        q: 'Is the security deposit refundable?',
        a: 'Yes. The security deposit is shown separately on the quote and invoice. It is refunded after the machine is returned in good condition with all dues cleared, usually within 5 to 7 working days.',
      },
      {
        q: 'Can I pay only an advance?',
        a: 'Yes. On the payment page you can pay 30% of the booking value to confirm the rental. The remaining balance is shown as outstanding on the invoice and can be paid online before dispatch.',
      },
      {
        q: 'What payment methods are available?',
        a: 'The payment page supports Credit Card, Debit Card, UPI, Net Banking and Wallet options. In this frontend implementation, payments run as a local browser simulation. No real money is transferred and no card, UPI, bank or wallet credentials are stored.',
      },
      {
        q: 'What happens if a payment fails?',
        a: 'A failed attempt is recorded with its own reference and the booking is not marked as paid. Your booking remains available for another attempt until the payment window closes. You can retry from the failed payment page, My Bookings or the booking details page.',
      },
    ],
  },
  {
    title: 'Delivery, Operator and Support',
    items: [
      {
        q: 'How is the machine delivered to my site?',
        a: 'We transport machines on low-bed trailers or suitable carriers. Transportation charges on the quote cover round-trip mobilisation. Our team coordinates the delivery window with your site contact before dispatch.',
      },
      {
        q: 'What do I need to keep ready at the site?',
        a: 'Keep the site access road clear for the trailer, identify a safe unloading area, and arrange a responsible representative with a valid photo ID. For cranes and tower cranes, a prepared crane pad and safety documentation are also required.',
      },
      {
        q: 'Is fuel included in the rental?',
        a: 'Diesel is not included unless you add the On-Site Fuel Support service during booking. The machine is delivered with the fuel level recorded in the handover report, and it must be returned at the same level.',
      },
      {
        q: 'Are operators included?',
        a: 'Operators are optional on most machines. Select “Operator Required” during booking to add a certified operator at the per-day rate shown on the machine page. Tower cranes are supplied with erection, dismantling and an operator.',
      },
      {
        q: 'What should I do if a machine breaks down?',
        a: 'Call our 24 × 7 equipment support line immediately. Do not attempt repairs yourself. A field engineer will be assigned, and if the fault cannot be fixed on site we will arrange a replacement machine as quickly as possible.',
      },
    ],
  },
  {
    title: 'Cancellation and Policies',
    items: [
      {
        q: 'Can I cancel a booking online?',
        a: 'You can cancel a Pending or Confirmed booking from My Bookings if the rental start date is at least 48 hours away. Bookings that are In Progress, Completed or Cancelled cannot be cancelled online.',
      },
      {
        q: 'What are the cancellation charges?',
        a: 'Cancellations at least 7 days before the start date have no rental cancellation charge, and any advance is refunded after deduction of actual mobilisation costs if transport has started. Cancellations within 7 days but before 48 hours attract a charge as per the Cancellation Policy. See the policy page for full details.',
      },
      {
        q: 'Where can I read the full policies?',
        a: 'The Terms & Conditions, Privacy Policy, Rental Policy and Cancellation Policy are linked in the footer of every page. They explain your responsibilities, our responsibilities and how we handle your data and payments.',
      },
    ],
  },
];

export default function FAQ() {
  usePageTitle('Frequently Asked Questions');
  const settings = getSettings();

  return (
    <>
      <PageHero
        eyebrow="Help Centre"
        title="Frequently Asked Questions"
        subtitle="Find clear answers about booking machinery, pricing, GST, payments, delivery, operators and cancellations."
      />

      <section className="section section--tight">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-8">
              {FAQ_GROUPS.map((group) => (
                <div className="faq-group" key={group.title}>
                  <h2>{group.title}</h2>
                  <div className="faq-list">
                    {group.items.map((item, index) => (
                      <details className="faq-item" key={item.q} open={group.title === 'Booking and Rentals' && index === 0}>
                        <summary>
                          <span>{item.q}</span>
                          <ChevronDown size={19} aria-hidden="true" />
                        </summary>
                        <p>{item.a}</p>
                      </details>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="col-lg-4">
              <aside className="sticky-summary">
                <div className="booking-side-card booking-side-card--action help-card">
                  <span className="feature-card__icon" aria-hidden="true">
                    <Headset size={24} />
                  </span>
                  <h3>Still have a question?</h3>
                  <p className="muted-note">
                    Our rental advisors can help you choose the right machine, plan delivery and understand the
                    full cost before you book.
                  </p>
                  <Link to="/contact" className="btn btn-brand w-100">
                    Contact Our Team
                  </Link>
                  <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="btn btn-outline-ink w-100">
                    <Phone size={17} aria-hidden="true" /> {settings.phone}
                  </a>
                  <p className="booking-panel__note">{settings.hours}</p>
                </div>
                <div className="booking-side-card">
                  <span className="eyebrow">Useful Links</span>
                  <ul className="footer-links footer-links--plain">
                    <li>
                      <Link to="/rental-policy">Rental Policy</Link>
                    </li>
                    <li>
                      <Link to="/cancellation-policy">Cancellation Policy</Link>
                    </li>
                    <li>
                      <Link to="/terms">Terms &amp; Conditions</Link>
                    </li>
                    <li>
                      <Link to="/privacy">Privacy Policy</Link>
                    </li>
                    <li>
                      <Link to="/machinery">Browse Machinery</Link>
                    </li>
                  </ul>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
