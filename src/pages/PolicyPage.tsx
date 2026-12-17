import { Link } from 'react-router-dom';
import { ArrowRight, FileText, Phone, ShieldCheck } from 'lucide-react';
import PageHero from '../components/PageHero';
import { POLICIES, getPolicyByKey } from '../data/policies';
import { usePageTitle } from '../hooks/usePageTitle';
import { getSettings } from '../services/settingsService';

export default function PolicyPage({ policyKey }: { policyKey: string }) {
  const policy = getPolicyByKey(policyKey);
  usePageTitle(policy?.title ?? 'Policy');
  const settings = getSettings();

  if (!policy) {
    return (
      <section className="section">
        <div className="container">
          <div className="surface-card">
            <h1>Policy not found</h1>
            <p>The policy you requested is not available.</p>
            <Link to="/" className="btn btn-brand">
              Back to Home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <PageHero eyebrow={policy.eyebrow} title={policy.title} subtitle={policy.summary}>
        <p className="page-hero__meta">Last updated: {policy.updated}</p>
      </PageHero>

      <section className="section section--tight">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-8">
              <article className="policy-card">
                <div className="policy-card__intro">
                  <ShieldCheck size={22} aria-hidden="true" />
                  <p>
                    This policy applies to every rental, booking and account handled through BuildRent Equipment
                    Solutions. Please read it together with our other policies.
                  </p>
                </div>
                {policy.sections.map((section) => (
                  <section className="policy-section" key={section.heading}>
                    <h2>{section.heading}</h2>
                    {section.paragraphs?.map((paragraph) => (
                      <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                    ))}
                    {section.bullets ? (
                      <ul>
                        {section.bullets.map((bullet) => (
                          <li key={bullet.slice(0, 40)}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}
                  </section>
                ))}
                <div className="policy-card__contact">
                  <Phone size={19} aria-hidden="true" />
                  <div>
                    <strong>Questions about this policy?</strong>
                    <span>
                      Call {settings.phone} or email{' '}
                      <a href={`mailto:${settings.email}`}>{settings.email}</a>. Our team is available{' '}
                      {settings.hours.toLowerCase()}.
                    </span>
                  </div>
                </div>
              </article>
            </div>

            <div className="col-lg-4">
              <aside className="sticky-summary">
                <div className="booking-side-card">
                  <span className="eyebrow">Policies</span>
                  <h3>Legal and rental documents</h3>
                  <nav className="policy-nav" aria-label="Policies">
                    {POLICIES.map((item) => (
                      <Link
                        key={item.key}
                        to={item.path}
                        className={item.key === policy.key ? 'is-active' : ''}
                        aria-current={item.key === policy.key ? 'page' : undefined}
                      >
                        <FileText size={16} aria-hidden="true" /> {item.title}
                      </Link>
                    ))}
                  </nav>
                </div>
                <div className="booking-side-card help-card">
                  <span className="eyebrow">Need Help?</span>
                  <h3>Talk to our rental team</h3>
                  <p className="muted-note">
                    We can explain any clause, check cancellation eligibility or help with an invoice.
                  </p>
                  <Link to="/contact" className="btn btn-brand w-100">
                    Contact Us <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
