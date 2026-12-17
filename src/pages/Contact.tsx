import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import PageHero from '../components/PageHero';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { addInquiry } from '../services/inquiryService';
import { getSettings } from '../services/settingsService';
import type { Inquiry } from '../types';
import { isValidEmail, isValidMobile } from '../utils/validation';

const SUBJECTS = [
  'Request a Quote',
  'Equipment Availability',
  'Existing Booking Support',
  'Billing & Payments',
  'Partnership',
  'Other',
];

interface ContactForm {
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

const EMPTY_FORM: ContactForm = { fullName: '', email: '', phone: '', subject: '', message: '' };

export default function Contact() {
  usePageTitle('Contact Us');
  const { toast } = useToast();
  const settings = getSettings();
  const [searchParams] = useSearchParams();
  const requestedSubject = searchParams.get('subject') ?? '';
  const initialSubject = SUBJECTS.find((item) => item.toLowerCase() === requestedSubject.toLowerCase()) ?? '';

  const [form, setForm] = useState<ContactForm>({ ...EMPTY_FORM, subject: initialSubject });
  const [errors, setErrors] = useState<Partial<Record<keyof ContactForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<Inquiry | null>(null);

  const setField = (key: keyof ContactForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = (): Partial<Record<keyof ContactForm, string>> => {
    const next: Partial<Record<keyof ContactForm, string>> = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Enter your full name.';
    if (!form.email.trim()) next.email = 'Email address is required.';
    else if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
    if (!form.phone.trim()) next.phone = 'Phone number is required.';
    else if (!isValidMobile(form.phone)) next.phone = 'Enter a valid 10-digit Indian mobile number.';
    if (!form.subject) next.subject = 'Select a subject.';
    if (form.message.trim().length < 10) next.message = 'Tell us a little more (at least 10 characters).';
    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const firstKey = Object.keys(next)[0];
      document.getElementById(`contact-${firstKey}`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 500));
      const inquiry = addInquiry({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        subject: form.subject,
        message: form.message,
      });
      setSubmitted(inquiry);
      setForm(EMPTY_FORM);
      toast('Thank you. Your message has been received by our rental team.');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Your message could not be saved. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${settings.longitude - 0.02}%2C${
    settings.latitude - 0.012
  }%2C${settings.longitude + 0.02}%2C${settings.latitude + 0.012}&layer=mapnik&marker=${settings.latitude}%2C${
    settings.longitude
  }`;
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${settings.latitude},${settings.longitude}`;

  return (
    <>
      <PageHero
        eyebrow="Contact Us"
        title="Let’s talk about your equipment needs"
        subtitle="Send us your requirement, call our rental desk or visit our Pune office. We usually respond to enquiries within one working hour."
      />

      <section className="section section--tight">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-7">
              <div className="booking-card contact-card">
                <div className="booking-card__head">
                  <div>
                    <span className="eyebrow">Send an Enquiry</span>
                    <h2>How can we help your project?</h2>
                  </div>
                </div>

                {submitted ? (
                  <div className="contact-success" role="status">
                    <span className="auth-success__icon" aria-hidden="true">
                      <CheckCircle2 size={34} />
                    </span>
                    <h3>Thank you, {submitted.fullName.split(' ')[0]}.</h3>
                    <p>
                      Your message about <strong>{submitted.subject}</strong> has been saved and sent to our rental
                      team. We will contact you on <strong>+91 {submitted.phone}</strong> or{' '}
                      <strong>{submitted.email}</strong>.
                    </p>
                    <p className="muted-note">
                      Enquiry reference: <span className="mono">{submitted.id}</span>
                    </p>
                    <div className="result-actions">
                      <button type="button" className="btn btn-brand" onClick={() => setSubmitted(null)}>
                        Send Another Message
                      </button>
                      <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="btn btn-outline-ink">
                        <Phone size={17} aria-hidden="true" /> Call {settings.phone}
                      </a>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="contact-fullName">
                          Full name <span className="req">*</span>
                        </label>
                        <input
                          id="contact-fullName"
                          className={`form-control${errors.fullName ? ' is-invalid' : ''}`}
                          placeholder="Your full name"
                          autoComplete="name"
                          value={form.fullName}
                          onChange={(event) => setField('fullName', event.target.value)}
                          aria-invalid={Boolean(errors.fullName)}
                        />
                        {errors.fullName ? <span className="field-error">{errors.fullName}</span> : null}
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="contact-email">
                          Email address <span className="req">*</span>
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          className={`form-control${errors.email ? ' is-invalid' : ''}`}
                          placeholder="name@company.com"
                          autoComplete="email"
                          value={form.email}
                          onChange={(event) => setField('email', event.target.value)}
                          aria-invalid={Boolean(errors.email)}
                        />
                        {errors.email ? <span className="field-error">{errors.email}</span> : null}
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="contact-phone">
                          Phone number <span className="req">*</span>
                        </label>
                        <input
                          id="contact-phone"
                          type="tel"
                          inputMode="numeric"
                          className={`form-control${errors.phone ? ' is-invalid' : ''}`}
                          placeholder="10-digit mobile number"
                          autoComplete="tel-national"
                          value={form.phone}
                          onChange={(event) => setField('phone', event.target.value)}
                          aria-invalid={Boolean(errors.phone)}
                        />
                        {errors.phone ? <span className="field-error">{errors.phone}</span> : null}
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="contact-subject">
                          Subject <span className="req">*</span>
                        </label>
                        <select
                          id="contact-subject"
                          className={`form-select${errors.subject ? ' is-invalid' : ''}`}
                          value={form.subject}
                          onChange={(event) => setField('subject', event.target.value)}
                          aria-invalid={Boolean(errors.subject)}
                        >
                          <option value="">Select a subject</option>
                          {SUBJECTS.map((subject) => (
                            <option key={subject} value={subject}>
                              {subject}
                            </option>
                          ))}
                        </select>
                        {errors.subject ? <span className="field-error">{errors.subject}</span> : null}
                      </div>
                      <div className="col-12">
                        <label className="form-label" htmlFor="contact-message">
                          Message <span className="req">*</span>
                        </label>
                        <textarea
                          id="contact-message"
                          rows={5}
                          className={`form-control${errors.message ? ' is-invalid' : ''}`}
                          placeholder="Tell us the machine type, quantity, site location and rental dates…"
                          value={form.message}
                          onChange={(event) => setField('message', event.target.value)}
                          aria-invalid={Boolean(errors.message)}
                        />
                        {errors.message ? <span className="field-error">{errors.message}</span> : null}
                      </div>
                    </div>
                    <button type="submit" className="btn btn-brand btn-lg mt-4" disabled={submitting}>
                      {submitting ? (
                        <>
                          <span className="spinner-border spinner-border-sm" aria-hidden="true" /> Sending your message…
                        </>
                      ) : (
                        <>
                          <Send size={18} aria-hidden="true" /> Send Message
                        </>
                      )}
                    </button>
                    <p className="booking-panel__note">
                      <ShieldCheck size={15} aria-hidden="true" /> Your enquiry is saved in this browser and shown
                      to our admin team. We never ask for passwords or card details over this form.
                    </p>
                  </form>
                )}
              </div>
            </div>

            <div className="col-lg-5">
              <div className="contact-info-stack">
                <div className="contact-info-card">
                  <span className="contact-info-card__icon">
                    <MapPin size={21} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>Registered office</h3>
                    <p>
                      {settings.legalName}
                      <br />
                      {settings.address}
                      <br />
                      {settings.city}, {settings.state} – {settings.postalCode}
                      <br />
                      {settings.country}
                    </p>
                    <p className="muted-note">GSTIN: {settings.gstin}</p>
                  </div>
                </div>
                <div className="contact-info-card">
                  <span className="contact-info-card__icon">
                    <Phone size={21} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>Call our rental desk</h3>
                    <p>
                      <a href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a>
                      <br />
                      <a href={`tel:${settings.altPhone.replace(/\s/g, '')}`}>{settings.altPhone}</a>
                    </p>
                    <p className="muted-note">{settings.supportHours}</p>
                  </div>
                </div>
                <div className="contact-info-card">
                  <span className="contact-info-card__icon">
                    <Mail size={21} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>Email us</h3>
                    <p>
                      <a href={`mailto:${settings.email}`}>{settings.email}</a>
                      <br />
                      <a href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a>
                    </p>
                    <p className="muted-note">For bookings, invoices and active rental support.</p>
                  </div>
                </div>
                <div className="contact-info-card">
                  <span className="contact-info-card__icon">
                    <Clock size={21} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>Business hours</h3>
                    <p>
                      {settings.hours}
                      <br />
                      Sunday: Closed for new bookings
                    </p>
                    <p className="muted-note">Active rental emergencies are handled 24 × 7.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="map-section">
            <div className="map-section__head">
              <div>
                <span className="eyebrow">Find Us</span>
                <h2>Visit our Pune head office and service yard</h2>
                <p>
                  {settings.address}, {settings.city}, {settings.state} – {settings.postalCode}. Free visitor
                  parking is available inside the yard.
                </p>
              </div>
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline-ink">
                <MapPin size={17} aria-hidden="true" /> Open Directions
              </a>
            </div>
            <div className="map-frame">
              <iframe
                title="BuildRent Equipment Solutions office location on the map"
                src={mapSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <p className="map-note">
              <AlertCircle size={15} aria-hidden="true" /> Map data © OpenStreetMap contributors. If the map does
              not load on your network, use “Open Directions” for turn-by-turn navigation.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
