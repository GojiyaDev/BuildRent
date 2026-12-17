import { useMemo } from 'react';
import { assetUrl } from '../utils/asset';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Phone } from 'lucide-react';
import PageHero from '../components/PageHero';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  getCategories,
  getCategoryCount,
  getMachines,
  getStartingPrice,
} from '../services/machineService';
import { getSettings } from '../services/settingsService';
import { formatINR } from '../utils/format';

export default function Categories() {
  usePageTitle('Equipment Categories');
  const categories = useMemo(() => getCategories(), []);
  const machines = useMemo(() => getMachines(), []);
  const settings = getSettings();

  return (
    <>
      <PageHero
        eyebrow="Browse by Type"
        title="Equipment Categories"
        subtitle="Every project has its own demands. Choose a category to see the machines, specifications and rental rates available in our fleet."
      />

      <section className="section">
        <div className="container">
          <div className="row g-4">
            {categories.map((category) => {
              const count = getCategoryCount(category.name, machines);
              const price = getStartingPrice(category.name, machines);
              return (
                <div className="col-lg-4 col-md-6" key={category.id}>
                  <article className="category-card h-100">
                    <Link
                      to={`/machinery?category=${encodeURIComponent(category.name)}`}
                      className="category-card__media"
                      aria-label={`View ${category.name} machines`}
                    >
                      <img src={assetUrl(category.image)} alt={`${category.name} equipment`} loading="lazy" />
                      <span className="category-card__badge">
                        {count} {count === 1 ? 'machine' : 'machines'}
                      </span>
                    </Link>
                    <div className="category-card__body">
                      <h2>
                        <Link to={`/machinery?category=${encodeURIComponent(category.name)}`}>{category.name}</Link>
                      </h2>
                      <p>{category.description}</p>
                      <div className="category-card__foot">
                        <span>
                          {price > 0 ? (
                            <>
                              Starting from <strong>{formatINR(price)}/day</strong>
                            </>
                          ) : (
                            'Rates on request'
                          )}
                        </span>
                        <Link
                          to={`/machinery?category=${encodeURIComponent(category.name)}`}
                          className="btn btn-outline-ink btn-sm"
                        >
                          View Equipment <ArrowUpRight size={15} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>

          <div className="category-help">
            <div>
              <span className="eyebrow eyebrow--on-dark">Need Help Choosing?</span>
              <h2>Tell us the work. We will recommend the right machine.</h2>
              <p>
                Our rental advisors help contractors compare capacity, operating cost and availability — free of
                charge.
              </p>
            </div>
            <div className="category-help__actions">
              <Link to="/contact?subject=Request%20a%20Quote" className="btn btn-brand">
                Request a Quote <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="btn btn-outline-light">
                <Phone size={17} aria-hidden="true" /> {settings.phone}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
