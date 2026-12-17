import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, LoaderCircle, Plus, Save, Trash2, Truck } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import ImageInput from '../components/ImageInput';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { EQUIPMENT_CITIES, MACHINE_FALLBACK_IMAGES } from '../data/constants';
import {
  addMachine,
  getCategories,
  getMachineById,
  updateMachine,
  type MachineInput,
} from '../services/machineService';
import type { Category, Machine, MachineSpec } from '../types';

function defaultInput(categories: Category[]): MachineInput {
  return {
    name: '',
    category: categories[0]?.name ?? '',
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    description: '',
    images: ['', MACHINE_FALLBACK_IMAGES[0], MACHINE_FALLBACK_IMAGES[1]],
    city: 'Pune',
    state: 'Maharashtra',
    hourlyPrice: 0,
    dailyPrice: 0,
    weeklyPrice: 0,
    monthlyPrice: 0,
    securityDeposit: 0,
    transportationCharge: 0,
    operatorChargePerDay: 0,
    minRentalDays: 1,
    availability: 'Available',
    operatingCapacity: '',
    fuelType: 'Diesel',
    weight: '',
    dimensions: '',
    operatingHours: '8 hours per day (standard shift)',
    specs: [
      { label: 'Engine power', value: '' },
      { label: 'Maximum capacity', value: '' },
      { label: 'Key feature', value: '' },
    ],
    rating: 4.6,
    reviewCount: 0,
    featured: false,
  };
}

function machineToInput(machine: Machine): MachineInput {
  const { id: _id, createdAt: _createdAt, ...rest } = machine;
  return {
    ...rest,
    images: [
      rest.images[0] ?? '',
      rest.images[1] ?? MACHINE_FALLBACK_IMAGES[0],
      rest.images[2] ?? MACHINE_FALLBACK_IMAGES[1],
    ],
    specs: rest.specs.length ? rest.specs.map((spec) => ({ ...spec })) : [{ label: '', value: '' }],
  };
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

type NumericField =
  | 'year'
  | 'hourlyPrice'
  | 'dailyPrice'
  | 'weeklyPrice'
  | 'monthlyPrice'
  | 'securityDeposit'
  | 'transportationCharge'
  | 'operatorChargePerDay'
  | 'minRentalDays';

export default function AdminMachineForm() {
  const { machineId } = useParams<{ machineId: string }>();
  const isEdit = Boolean(machineId);
  usePageTitle(isEdit ? 'Edit Machine' : 'Add Machine');
  const navigate = useNavigate();
  const { toast } = useToast();
  const existing = useMemo(() => (machineId ? getMachineById(machineId) : undefined), [machineId]);
  const categories = useMemo(() => getCategories(), []);
  const [form, setForm] = useState<MachineInput>(() =>
    existing ? machineToInput(existing) : defaultInput(categories),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  if (isEdit && !existing) {
    return (
      <div className="admin-page">
        <div className="admin-card">
          <EmptyState
            icon={Truck}
            title="Machine not found"
            message="This machine record does not exist. It may have been deleted."
            action={
              <Link to="/admin/machines" className="btn btn-brand">
                Back to Machines
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const clearError = (key: string) => {
    if (errors[key] || errors.general) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        delete next.general;
        return next;
      });
    }
  };

  const setField = <K extends keyof MachineInput>(key: K, value: MachineInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    clearError(key as string);
  };

  const updateNumber = (key: NumericField, raw: string) => {
    const parsed = raw === '' ? 0 : Number(raw);
    const safe = Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
    const value = key === 'year' || key === 'minRentalDays' ? Math.round(safe) : safe;
    setForm((prev) => ({ ...prev, [key]: value }));
    clearError(key);
  };

  const updateSpec = (index: number, field: keyof MachineSpec, value: string) => {
    setForm((prev) => ({
      ...prev,
      specs: prev.specs.map((spec, i) => (i === index ? { ...spec, [field]: value } : spec)),
    }));
    clearError('specs');
  };

  const addSpec = () => setForm((prev) => ({ ...prev, specs: [...prev.specs, { label: '', value: '' }] }));
  const removeSpec = (index: number) =>
    setForm((prev) => ({ ...prev, specs: prev.specs.filter((_, i) => i !== index) }));

  const updateImage = (index: number, value: string) => {
    setForm((prev) => ({ ...prev, images: prev.images.map((image, i) => (i === index ? value : image)) }));
    if (index === 0) clearError('images');
  };

  const handleCityChange = (city: string) => {
    const match = EQUIPMENT_CITIES.find((item) => item.city === city);
    setForm((prev) => ({ ...prev, city, state: match?.state ?? prev.state }));
    clearError('city');
  };

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {};
    const currentYear = new Date().getFullYear();
    if (form.name.trim().length < 3) next.name = 'Enter a machine name (at least 3 characters).';
    if (!form.category) next.category = 'Select a category.';
    if (!form.brand.trim()) next.brand = 'Enter the brand.';
    if (!form.model.trim()) next.model = 'Enter the model.';
    if (form.year < 1990 || form.year > currentYear + 1) next.year = `Enter a year between 1990 and ${currentYear + 1}.`;
    if (form.description.trim().length < 30) next.description = 'Write a description of at least 30 characters.';
    if (!form.city) next.city = 'Select the machine location.';
    if (!form.operatingCapacity.trim()) next.operatingCapacity = 'Enter the operating capacity.';
    if (!form.fuelType.trim()) next.fuelType = 'Enter the fuel type.';
    if (!form.weight.trim()) next.weight = 'Enter the machine weight.';
    if (!form.dimensions.trim()) next.dimensions = 'Enter the dimensions.';
    if (!form.operatingHours.trim()) next.operatingHours = 'Enter the operating hours.';
    if (form.dailyPrice <= 0) next.dailyPrice = 'Enter a daily rental price greater than zero.';
    if (form.weeklyPrice <= 0) next.weeklyPrice = 'Enter a weekly rental price greater than zero.';
    if (form.monthlyPrice <= 0) next.monthlyPrice = 'Enter a monthly rental price greater than zero.';
    if (form.dailyPrice > 0 && form.weeklyPrice > form.dailyPrice * 7) {
      next.weeklyPrice = 'Weekly price should not be more than 7 daily rates.';
    }
    if (form.weeklyPrice > 0 && form.monthlyPrice > form.weeklyPrice * 5) {
      next.monthlyPrice = 'Monthly price should not be more than 5 weekly rates.';
    }
    if (form.minRentalDays < 1) next.minRentalDays = 'Minimum rental must be at least 1 day.';
    if (!form.images[0]) next.images = 'Upload a primary machine image.';
    const partialSpec = form.specs.some(
      (spec) => (spec.label.trim() && !spec.value.trim()) || (!spec.label.trim() && spec.value.trim()),
    );
    if (partialSpec) next.specs = 'Complete both the label and value for each specification row, or remove the empty row.';
    else if (form.specs.filter((spec) => spec.label.trim() && spec.value.trim()).length === 0) {
      next.specs = 'Add at least one technical specification.';
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast('Please fix the highlighted fields before saving.', 'error');
      const firstKey = Object.keys(next)[0];
      document.getElementById(`machine-${firstKey}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSaving(true);
    try {
      await wait(450);
      const payload: MachineInput = {
        ...form,
        name: form.name.trim(),
        brand: form.brand.trim(),
        model: form.model.trim(),
        description: form.description.trim(),
        operatingCapacity: form.operatingCapacity.trim(),
        fuelType: form.fuelType.trim(),
        weight: form.weight.trim(),
        dimensions: form.dimensions.trim(),
        operatingHours: form.operatingHours.trim(),
        images: [
          form.images[0],
          form.images[1] || MACHINE_FALLBACK_IMAGES[0],
          form.images[2] || MACHINE_FALLBACK_IMAGES[1],
        ],
        specs: form.specs
          .filter((spec) => spec.label.trim() && spec.value.trim())
          .map((spec) => ({ label: spec.label.trim(), value: spec.value.trim() })),
      };
      if (isEdit && existing) {
        updateMachine(existing.id, payload);
        toast(`${payload.name} has been updated.`);
      } else {
        const created = addMachine(payload);
        toast(`${created.name} has been added to the fleet as ${created.id}.`);
      }
      navigate('/admin/machines');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The machine could not be saved. Please try again.';
      setErrors({ general: message });
      toast(message, 'error');
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <Link to="/admin/machines" className="back-link back-link--inline">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Machines
          </Link>
          <h1>{isEdit ? `Edit ${existing?.name}` : 'Add a New Machine'}</h1>
          <p>
            {isEdit
              ? `Machine ID ${existing?.id}. Changes apply to new bookings. Existing bookings keep their saved rates.`
              : 'The machine ID is generated automatically when you save. New machines appear in the catalog immediately.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="admin-form">
        {errors.general ? (
          <div className="form-alert form-alert--error" role="alert">
            <AlertCircle size={18} aria-hidden="true" /> <span>{errors.general}</span>
          </div>
        ) : null}

        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>Basic information</h2>
              <p>Name, category, brand and the description customers see in the catalog.</p>
            </div>
          </div>
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label" htmlFor="machine-name">
                Machine name <span className="req">*</span>
              </label>
              <input
                id="machine-name"
                className={`form-control${errors.name ? ' is-invalid' : ''}`}
                placeholder="e.g. Caterpillar 320 Excavator"
                value={form.name}
                onChange={(event) => setField('name', event.target.value)}
              />
              {errors.name ? <span className="field-error">{errors.name}</span> : null}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="machine-category">
                Category <span className="req">*</span>
              </label>
              <select
                id="machine-category"
                className={`form-select${errors.category ? ' is-invalid' : ''}`}
                value={form.category}
                onChange={(event) => setField('category', event.target.value)}
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
              {errors.category ? <span className="field-error">{errors.category}</span> : null}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="machine-brand">
                Brand <span className="req">*</span>
              </label>
              <input
                id="machine-brand"
                className={`form-control${errors.brand ? ' is-invalid' : ''}`}
                placeholder="e.g. Caterpillar"
                value={form.brand}
                onChange={(event) => setField('brand', event.target.value)}
              />
              {errors.brand ? <span className="field-error">{errors.brand}</span> : null}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="machine-model">
                Model <span className="req">*</span>
              </label>
              <input
                id="machine-model"
                className={`form-control${errors.model ? ' is-invalid' : ''}`}
                placeholder="e.g. 320 (20-ton class)"
                value={form.model}
                onChange={(event) => setField('model', event.target.value)}
              />
              {errors.model ? <span className="field-error">{errors.model}</span> : null}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="machine-year">
                Manufacturing year <span className="req">*</span>
              </label>
              <input
                id="machine-year"
                type="number"
                className={`form-control${errors.year ? ' is-invalid' : ''}`}
                min={1990}
                max={new Date().getFullYear() + 1}
                value={form.year || ''}
                onChange={(event) => updateNumber('year', event.target.value)}
              />
              {errors.year ? <span className="field-error">{errors.year}</span> : null}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="machine-city">
                Machine location <span className="req">*</span>
              </label>
              <select
                id="machine-city"
                className={`form-select${errors.city ? ' is-invalid' : ''}`}
                value={form.city}
                onChange={(event) => handleCityChange(event.target.value)}
              >
                <option value="">Select city</option>
                {Array.from(new Set([...EQUIPMENT_CITIES.map((item) => item.city), form.city].filter(Boolean))).map(
                  (city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ),
                )}
              </select>
              {errors.city ? <span className="field-error">{errors.city}</span> : null}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="machine-state">
                State
              </label>
              <input id="machine-state" className="form-control" value={form.state} readOnly />
            </div>
            <div className="col-md-4 d-flex align-items-end">
              <div className="form-check admin-check">
                <input
                  id="machine-featured"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.featured}
                  onChange={(event) => setField('featured', event.target.checked)}
                />
                <label htmlFor="machine-featured">Show in Featured Machinery on the home page</label>
              </div>
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="machine-description">
                Description <span className="req">*</span>
              </label>
              <textarea
                id="machine-description"
                rows={4}
                className={`form-control${errors.description ? ' is-invalid' : ''}`}
                placeholder="Describe the machine, its typical applications and why customers choose it."
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
              />
              <small className="form-hint">{form.description.trim().length} characters (minimum 30)</small>
              {errors.description ? <span className="field-error">{errors.description}</span> : null}
            </div>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>Technical specifications</h2>
              <p>Operating details shown on the machine details page and specification table.</p>
            </div>
          </div>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label" htmlFor="machine-operatingCapacity">
                Operating capacity <span className="req">*</span>
              </label>
              <input
                id="machine-operatingCapacity"
                className={`form-control${errors.operatingCapacity ? ' is-invalid' : ''}`}
                placeholder="e.g. 1.2 m³ bucket capacity"
                value={form.operatingCapacity}
                onChange={(event) => setField('operatingCapacity', event.target.value)}
              />
              {errors.operatingCapacity ? <span className="field-error">{errors.operatingCapacity}</span> : null}
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="machine-fuelType">
                Fuel type <span className="req">*</span>
              </label>
              <input
                id="machine-fuelType"
                className={`form-control${errors.fuelType ? ' is-invalid' : ''}`}
                placeholder="e.g. Diesel"
                value={form.fuelType}
                onChange={(event) => setField('fuelType', event.target.value)}
              />
              {errors.fuelType ? <span className="field-error">{errors.fuelType}</span> : null}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="machine-weight">
                Weight <span className="req">*</span>
              </label>
              <input
                id="machine-weight"
                className={`form-control${errors.weight ? ' is-invalid' : ''}`}
                placeholder="e.g. 22,300 kg"
                value={form.weight}
                onChange={(event) => setField('weight', event.target.value)}
              />
              {errors.weight ? <span className="field-error">{errors.weight}</span> : null}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="machine-dimensions">
                Dimensions <span className="req">*</span>
              </label>
              <input
                id="machine-dimensions"
                className={`form-control${errors.dimensions ? ' is-invalid' : ''}`}
                placeholder="e.g. 9.7 × 2.8 × 3.0 m"
                value={form.dimensions}
                onChange={(event) => setField('dimensions', event.target.value)}
              />
              {errors.dimensions ? <span className="field-error">{errors.dimensions}</span> : null}
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="machine-operatingHours">
                Operating hours <span className="req">*</span>
              </label>
              <input
                id="machine-operatingHours"
                className={`form-control${errors.operatingHours ? ' is-invalid' : ''}`}
                placeholder="e.g. 8 hours per day (standard shift)"
                value={form.operatingHours}
                onChange={(event) => setField('operatingHours', event.target.value)}
              />
              {errors.operatingHours ? <span className="field-error">{errors.operatingHours}</span> : null}
            </div>
          </div>

          <div className="spec-editor">
            <div className="spec-editor__head">
              <span className="form-label mb-0">Additional specification rows</span>
              <button type="button" className="btn btn-outline-ink btn-sm" onClick={addSpec}>
                <Plus size={15} aria-hidden="true" /> Add Specification
              </button>
            </div>
            {form.specs.map((spec, index) => (
              <div className="spec-editor__row" key={index}>
                <input
                  className="form-control"
                  placeholder="Label (e.g. Engine power)"
                  aria-label={`Specification ${index + 1} label`}
                  value={spec.label}
                  onChange={(event) => updateSpec(index, 'label', event.target.value)}
                />
                <input
                  className="form-control"
                  placeholder="Value (e.g. 122 kW at 2,000 rpm)"
                  aria-label={`Specification ${index + 1} value`}
                  value={spec.value}
                  onChange={(event) => updateSpec(index, 'value', event.target.value)}
                />
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  onClick={() => removeSpec(index)}
                  aria-label={`Remove specification row ${index + 1}`}
                >
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </div>
            ))}
            {errors.specs ? <span className="field-error">{errors.specs}</span> : null}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>Rental pricing and charges</h2>
              <p>All amounts in Indian Rupees. Weekly and monthly rates are applied automatically when they lower the total.</p>
            </div>
          </div>
          <div className="row g-3">
            <div className="col-md-3">
              <label className="form-label" htmlFor="machine-hourlyPrice">
                Hourly price (₹)
              </label>
              <input
                id="machine-hourlyPrice"
                type="number"
                min={0}
                step={50}
                className="form-control"
                value={form.hourlyPrice || ''}
                onChange={(event) => updateNumber('hourlyPrice', event.target.value)}
              />
              <small className="form-hint">Use 0 if hourly hire is not offered.</small>
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="machine-dailyPrice">
                Daily price (₹) <span className="req">*</span>
              </label>
              <input
                id="machine-dailyPrice"
                type="number"
                min={0}
                step={100}
                className={`form-control${errors.dailyPrice ? ' is-invalid' : ''}`}
                value={form.dailyPrice || ''}
                onChange={(event) => updateNumber('dailyPrice', event.target.value)}
              />
              {errors.dailyPrice ? <span className="field-error">{errors.dailyPrice}</span> : null}
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="machine-weeklyPrice">
                Weekly price (₹) <span className="req">*</span>
              </label>
              <input
                id="machine-weeklyPrice"
                type="number"
                min={0}
                step={500}
                className={`form-control${errors.weeklyPrice ? ' is-invalid' : ''}`}
                value={form.weeklyPrice || ''}
                onChange={(event) => updateNumber('weeklyPrice', event.target.value)}
              />
              {errors.weeklyPrice ? <span className="field-error">{errors.weeklyPrice}</span> : null}
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="machine-monthlyPrice">
                Monthly price (₹) <span className="req">*</span>
              </label>
              <input
                id="machine-monthlyPrice"
                type="number"
                min={0}
                step={1000}
                className={`form-control${errors.monthlyPrice ? ' is-invalid' : ''}`}
                value={form.monthlyPrice || ''}
                onChange={(event) => updateNumber('monthlyPrice', event.target.value)}
              />
              {errors.monthlyPrice ? <span className="field-error">{errors.monthlyPrice}</span> : null}
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="machine-securityDeposit">
                Security deposit (₹)
              </label>
              <input
                id="machine-securityDeposit"
                type="number"
                min={0}
                step={500}
                className="form-control"
                value={form.securityDeposit || ''}
                onChange={(event) => updateNumber('securityDeposit', event.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="machine-transportationCharge">
                Transportation charge (₹)
              </label>
              <input
                id="machine-transportationCharge"
                type="number"
                min={0}
                step={500}
                className="form-control"
                value={form.transportationCharge || ''}
                onChange={(event) => updateNumber('transportationCharge', event.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="machine-operatorChargePerDay">
                Operator charge per day (₹)
              </label>
              <input
                id="machine-operatorChargePerDay"
                type="number"
                min={0}
                step={50}
                className="form-control"
                value={form.operatorChargePerDay || ''}
                onChange={(event) => updateNumber('operatorChargePerDay', event.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="machine-minRentalDays">
                Minimum rental days <span className="req">*</span>
              </label>
              <input
                id="machine-minRentalDays"
                type="number"
                min={1}
                max={180}
                step={1}
                className={`form-control${errors.minRentalDays ? ' is-invalid' : ''}`}
                value={form.minRentalDays || ''}
                onChange={(event) => updateNumber('minRentalDays', event.target.value)}
              />
              {errors.minRentalDays ? <span className="field-error">{errors.minRentalDays}</span> : null}
            </div>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>Availability and images</h2>
              <p>Set the maintenance flag and upload photos. “Rented” is calculated automatically from confirmed bookings.</p>
            </div>
          </div>
          <div className="row g-3">
            <div className="col-md-5">
              <label className="form-label" htmlFor="machine-availability">
                Availability for booking <span className="req">*</span>
              </label>
              <select
                id="machine-availability"
                className="form-select"
                value={form.availability}
                onChange={(event) => setField('availability', event.target.value as MachineInput['availability'])}
              >
                <option value="Available">Available for Rent</option>
                <option value="Under Maintenance">Under Maintenance (cannot be booked)</option>
              </select>
              <small className="form-hint">
                A machine marked Under Maintenance is hidden from new bookings until you set it back to Available.
              </small>
            </div>
            <div className="col-md-7">
              <div className="info-panel mb-0">
                <AlertCircle size={18} aria-hidden="true" />
                <p>
                  Uploaded images are resized and saved in this browser. Use clear landscape photos with the full
                  machine in frame. The first image is the primary catalog photo.
                </p>
              </div>
            </div>
            <div className="col-12" id="machine-images">
              <ImageInput
                label="Primary machine image"
                value={form.images[0] ?? ''}
                onChange={(value) => updateImage(0, value)}
                required
                helper="Shown on machine cards, the details gallery and invoices. JPG, PNG or WebP, up to 5 MB."
              />
              {errors.images ? <span className="field-error">{errors.images}</span> : null}
            </div>
            <div className="col-md-6">
              <ImageInput
                label="Gallery image 2"
                value={form.images[1] ?? ''}
                onChange={(value) => updateImage(1, value)}
                helper="Optional. A default yard photo is used if left empty."
              />
            </div>
            <div className="col-md-6">
              <ImageInput
                label="Gallery image 3"
                value={form.images[2] ?? ''}
                onChange={(value) => updateImage(2, value)}
                helper="Optional. A default delivery photo is used if left empty."
              />
            </div>
          </div>
        </section>

        <div className="admin-form-actions">
          <Link to="/admin/machines" className="btn btn-ghost">
            Cancel
          </Link>
          <button type="submit" className="btn btn-brand btn-lg" disabled={saving}>
            {saving ? (
              <>
                <LoaderCircle size={19} className="spin" aria-hidden="true" /> Saving machine…
              </>
            ) : (
              <>
                <Save size={18} aria-hidden="true" /> {isEdit ? 'Save Changes' : 'Add Machine to Fleet'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
