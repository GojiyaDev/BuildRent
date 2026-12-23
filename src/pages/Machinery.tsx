import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import MachineCard from '../components/MachineCard';
import PageHero from '../components/PageHero';
import { usePageTitle } from '../hooks/usePageTitle';
import { getBookings } from '../services/bookingService';
import { filterMachines, getBrands, getCategories, getCities, getMachines } from '../services/machineService';
import type { MachineFilters, SortOption } from '../types';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'popular', label: 'Most popular' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest arrivals' },
];

const PAGE_SIZE = 6;

function parseNumber(value: string | null): number | null {
  if (value === null || value.trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function parseSort(value: string | null): SortOption {
  return SORT_OPTIONS.some((option) => option.value === value) ? (value as SortOption) : 'popular';
}

function parseAvailability(value: string | null): MachineFilters['availability'] {
  if (value === 'available' || value === 'rented' || value === 'maintenance') return value;
  return 'all';
}

export default function Machinery() {
  usePageTitle('Construction Machinery for Rent');
  const [searchParams, setSearchParams] = useSearchParams();
  const machines = useMemo(() => getMachines(), []);
  const bookings = useMemo(() => getBookings(), []);
  const categories = useMemo(() => getCategories(), []);
  const brands = useMemo(() => getBrands(machines), [machines]);
  const cities = useMemo(() => getCities(machines), [machines]);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '');

  const daysParam = parseNumber(searchParams.get('days'));
  const filters: MachineFilters = {
    q: searchParams.get('q') ?? '',
    category: searchParams.get('category') ?? '',
    brand: searchParams.get('brand') ?? '',
    city: searchParams.get('city') ?? '',
    minPrice: parseNumber(searchParams.get('minPrice')),
    maxPrice: parseNumber(searchParams.get('maxPrice')),
    availability: parseAvailability(searchParams.get('availability')),
    days: daysParam && daysParam > 0 ? Math.floor(daysParam) : null,
    sort: parseSort(searchParams.get('sort')),
  };

  const queryString = searchParams.toString();

  // Keep the search box in sync when filters are cleared from a chip or the reset button.
  useEffect(() => {
    setSearchInput(searchParams.get('q') ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString]);

  // Wait for a short pause in typing before filtering.
  useEffect(() => {
    const current = searchParams.get('q') ?? '';
    if (searchInput === current) return undefined;
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (searchInput === '') next.delete('q');
      else next.set('q', searchInput);
      setSearchParams(next, { replace: true });
    }, 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [queryString]);

  const filtered = useMemo(
    () => filterMachines(machines, bookings, filters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [machines, bookings, queryString],
  );

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === '') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const clearAll = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
    setShowFilters(false);
  };

  const activeChips: { key: string; label: string }[] = [];
  if (filters.q) activeChips.push({ key: 'q', label: `Search: “${filters.q}”` });
  if (filters.category) activeChips.push({ key: 'category', label: `Category: ${filters.category}` });
  if (filters.brand) activeChips.push({ key: 'brand', label: `Brand: ${filters.brand}` });
  if (filters.city) activeChips.push({ key: 'city', label: `Location: ${filters.city}` });
  if (filters.minPrice !== null) activeChips.push({ key: 'minPrice', label: `Min: ₹${filters.minPrice}/day` });
  if (filters.maxPrice !== null) activeChips.push({ key: 'maxPrice', label: `Max: ₹${filters.maxPrice}/day` });
  if (filters.availability !== 'all') {
    const label =
      filters.availability === 'available'
        ? 'Available now'
        : filters.availability === 'rented'
          ? 'Currently on rent'
          : 'Under maintenance';
    activeChips.push({ key: 'availability', label: `Availability: ${label}` });
  }
  if (filters.days !== null) {
    activeChips.push({ key: 'days', label: `Available for ${filters.days} days from today` });
  }

  const visibleMachines = filtered.slice(0, visibleCount);
  const hasFilters = activeChips.length > 0 || filters.sort !== 'popular';

  return (
    <>
      <PageHero
        eyebrow="Equipment Fleet"
        title="Construction Machinery for Rent"
        subtitle="Browse excavators, cranes, loaders, compactors and more. Compare specifications, rental rates and live availability, then book online in minutes."
      />

      <section className="section section--tight">
        <div className="container">
          <div className="catalog-toolbar">
            <p className="catalog-count">
              <strong>{filtered.length}</strong> {filtered.length === 1 ? 'machine' : 'machines'} found
              {filters.category ? ` in ${filters.category}` : ''}
            </p>
            <div className="catalog-toolbar__actions">
              <button
                type="button"
                className="btn btn-outline-ink filters-toggle"
                onClick={() => setShowFilters((open) => !open)}
                aria-expanded={showFilters}
                aria-controls="machine-filters"
              >
                {showFilters ? <X size={17} aria-hidden="true" /> : <SlidersHorizontal size={17} aria-hidden="true" />}
                {showFilters ? 'Hide Filters' : 'Filters'}
              </button>
              <label className="sort-control">
                <span>Sort by</span>
                <select
                  className="form-select"
                  value={filters.sort}
                  onChange={(event) => updateParam('sort', event.target.value === 'popular' ? '' : event.target.value)}
                  aria-label="Sort machinery"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {activeChips.length > 0 ? (
            <div className="filter-chips" aria-label="Active filters">
              {activeChips.map((chip) => (
                <button key={chip.key} type="button" className="filter-chip" onClick={() => updateParam(chip.key, '')}>
                  {chip.label} <X size={13} aria-hidden="true" />
                </button>
              ))}
              <button type="button" className="filter-chip filter-chip--clear" onClick={clearAll}>
                Clear all
              </button>
            </div>
          ) : null}

          <div className="row g-4 mt-1">
            <aside className="col-lg-3">
              <div
                id="machine-filters"
                className={`filters-card${showFilters ? ' is-open' : ''}`}
                aria-label="Machinery filters"
              >
                <div className="filters-card__head">
                  <h2>
                    <SlidersHorizontal size={18} aria-hidden="true" /> Filter Machines
                  </h2>
                  <button type="button" className="link-btn" onClick={clearAll} disabled={!hasFilters}>
                    <RotateCcw size={14} aria-hidden="true" /> Reset
                  </button>
                </div>

                <div className="filter-group">
                  <label className="form-label" htmlFor="filter-q">
                    Machine name or keyword
                  </label>
                  <div className="input-with-icon">
                    <Search size={17} aria-hidden="true" />
                    <input
                      id="filter-q"
                      className="form-control"
                      placeholder="Excavator, JCB, BR-M-001…"
                      value={searchInput}
                      onChange={(event) => setSearchInput(event.target.value)}
                    />
                  </div>
                </div>

                <div className="filter-group">
                  <label className="form-label" htmlFor="filter-category">
                    Category
                  </label>
                  <select
                    id="filter-category"
                    className="form-select"
                    value={filters.category}
                    onChange={(event) => updateParam('category', event.target.value)}
                  >
                    <option value="">All categories</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="row g-3">
                  <div className="col-12 col-sm-6 col-lg-12">
                    <div className="filter-group">
                      <label className="form-label" htmlFor="filter-brand">
                        Brand
                      </label>
                      <select
                        id="filter-brand"
                        className="form-select"
                        value={filters.brand}
                        onChange={(event) => updateParam('brand', event.target.value)}
                      >
                        <option value="">All brands</option>
                        {brands.map((brand) => (
                          <option key={brand} value={brand}>
                            {brand}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="col-12 col-sm-6 col-lg-12">
                    <div className="filter-group">
                      <label className="form-label" htmlFor="filter-city">
                        Location
                      </label>
                      <select
                        id="filter-city"
                        className="form-select"
                        value={filters.city}
                        onChange={(event) => updateParam('city', event.target.value)}
                      >
                        <option value="">All locations</option>
                        {cities.map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="filter-group">
                  <span className="form-label">Daily rental price (₹)</span>
                  <div className="row g-2">
                    <div className="col-6">
                      <input
                        type="number"
                        className="form-control"
                        min={0}
                        step={500}
                        placeholder="Min"
                        aria-label="Minimum daily rental price"
                        value={filters.minPrice ?? ''}
                        onChange={(event) => updateParam('minPrice', event.target.value)}
                      />
                    </div>
                    <div className="col-6">
                      <input
                        type="number"
                        className="form-control"
                        min={0}
                        step={500}
                        placeholder="Max"
                        aria-label="Maximum daily rental price"
                        value={filters.maxPrice ?? ''}
                        onChange={(event) => updateParam('maxPrice', event.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="filter-group">
                  <label className="form-label" htmlFor="filter-availability">
                    Availability
                  </label>
                  <select
                    id="filter-availability"
                    className="form-select"
                    value={filters.availability}
                    onChange={(event) =>
                      updateParam('availability', event.target.value === 'all' ? '' : event.target.value)
                    }
                  >
                    <option value="all">All availability</option>
                    <option value="available">Available now</option>
                    <option value="rented">Currently on rent</option>
                    <option value="maintenance">Under maintenance</option>
                  </select>
                </div>

                <div className="filter-group">
                  <label className="form-label" htmlFor="filter-days">
                    Rental duration (days)
                  </label>
                  <input
                    id="filter-days"
                    type="number"
                    className="form-control"
                    min={1}
                    max={180}
                    step={1}
                    placeholder="e.g. 7"
                    value={filters.days ?? ''}
                    onChange={(event) => updateParam('days', event.target.value)}
                  />
                  <small className="form-hint">Shows machines available from today for this many days.</small>
                </div>

                <button type="button" className="btn btn-brand w-100 filters-card__apply" onClick={() => setShowFilters(false)}>
                  Show {filtered.length} {filtered.length === 1 ? 'Result' : 'Results'}
                </button>
              </div>
            </aside>

            <div className="col-lg-9">
              <div id="catalog-results" aria-live="polite">
                {visibleMachines.length > 0 ? (
                  <>
                    <div className="row g-4">
                      {visibleMachines.map((machine) => (
                        <div className="col-xxl-4 col-md-6" key={machine.id}>
                          <MachineCard machine={machine} bookings={bookings} />
                        </div>
                      ))}
                    </div>
                    <div className="catalog-more">
                      <p>
                        Showing {visibleMachines.length} of {filtered.length} machines
                      </p>
                      {visibleCount < filtered.length ? (
                        <button
                          type="button"
                          className="btn btn-outline-ink"
                          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                        >
                          Load More Machines
                        </button>
                      ) : (
                        <span className="catalog-more__done">You have reached the end of the results.</span>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="surface-card">
                    <EmptyState
                      icon={SearchX}
                      title="No machinery matches your filters"
                      message="Try a wider price range, another location or fewer filters. You can also reset all filters and start again."
                      action={
                        <button type="button" className="btn btn-brand" onClick={clearAll}>
                          <RotateCcw size={16} aria-hidden="true" /> Clear All Filters
                        </button>
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
