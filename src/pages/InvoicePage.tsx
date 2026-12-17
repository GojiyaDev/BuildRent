import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Download, FileText, Home, LoaderCircle, Printer } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import InvoiceTemplate from '../components/InvoiceTemplate';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getBookingById } from '../services/bookingService';
import { ensureInvoiceForBooking, getInvoiceByBookingId } from '../services/invoiceService';
import { getSettings } from '../services/settingsService';

export default function InvoicePage() {
  usePageTitle('Rental Invoice');
  const { bookingId } = useParams<{ bookingId: string }>();
  const [searchParams] = useSearchParams();
  const { user, admin } = useAuth();
  const { toast } = useToast();
  const company = useMemo(() => getSettings(), []);
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const booking = useMemo(() => (bookingId ? getBookingById(bookingId) : undefined), [bookingId]);
  const isAdmin = Boolean(admin);
  const isOwner = Boolean(user && booking && booking.customerId === user.id);
  const canAccess = Boolean(booking && (isAdmin || isOwner));
  const invoice = useMemo(() => {
    if (!booking || !canAccess) return undefined;
    return getInvoiceByBookingId(booking.id) ?? ensureInvoiceForBooking(booking);
  }, [booking, canAccess]);

  const autoPrint = searchParams.get('print') === '1';

  useEffect(() => {
    if (!canAccess || !booking || !invoice || !autoPrint) return undefined;
    const timer = window.setTimeout(() => window.print(), 900);
    return () => window.clearTimeout(timer);
  }, [canAccess, booking, invoice, autoPrint]);

  if (!bookingId) {
    return <Navigate to="/" replace />;
  }

  if (!user && !admin) {
    return <Navigate to="/login" replace state={{ from: `/invoice/${bookingId}` }} />;
  }

  if (!booking) {
    return (
      <section className="section">
        <div className="container">
          <div className="surface-card">
            <EmptyState
              icon={AlertCircle}
              title="Invoice not found"
              message="This invoice is linked to a booking that does not exist in this browser."
              action={
                <Link to={isAdmin ? '/admin/bookings' : '/my-bookings'} className="btn btn-brand">
                  {isAdmin ? 'Back to Bookings' : 'Go to My Bookings'}
                </Link>
              }
            />
          </div>
        </div>
      </section>
    );
  }

  if (!canAccess) {
    return (
      <section className="section">
        <div className="container">
          <div className="surface-card">
            <EmptyState
              icon={AlertCircle}
              tone="danger"
              title="You do not have access to this invoice"
              message="Invoices are linked to the customer account that created the booking. Sign in with the booking account to view it."
              action={
                <Link to="/my-bookings" className="btn btn-brand">
                  Go to My Bookings
                </Link>
              }
            />
          </div>
        </div>
      </section>
    );
  }

  const handlePrint = () => window.print();

  const handleDownload = async () => {
    const element = invoiceRef.current;
    if (!element || !invoice) return;
    setDownloading(true);
    try {
      const html2pdf = (await import('html2pdf.js')).default;
      await html2pdf()
        .set({
          margin: [8, 8, 8, 8],
          filename: `${invoice.invoiceNumber}-${booking.bookingNumber}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          enableLinks: false,
        })
        .from(element)
        .save();
      toast('Invoice PDF download started.');
    } catch (error) {
      toast('The PDF could not be created. Use Print Invoice and choose “Save as PDF”.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="invoice-page">
      <div className="container">
        <h1 className="visually-hidden">Rental Invoice {invoice?.invoiceNumber}</h1>
        <div className="invoice-toolbar no-print">
          <Link to={isAdmin ? `/admin/bookings/${booking.id}` : `/my-bookings/${booking.id}`} className="back-link back-link--inline">
            <ArrowLeft size={16} aria-hidden="true" /> {isAdmin ? 'Back to Booking' : 'Back to Booking Details'}
          </Link>
          <div className="invoice-toolbar__actions">
            <button type="button" className="btn btn-brand" onClick={handlePrint}>
              <Printer size={17} aria-hidden="true" /> Print Invoice
            </button>
            <button type="button" className="btn btn-outline-ink" onClick={handleDownload} disabled={downloading}>
              {downloading ? (
                <>
                  <LoaderCircle size={17} className="spin" aria-hidden="true" /> Preparing PDF…
                </>
              ) : (
                <>
                  <Download size={17} aria-hidden="true" /> Download Invoice as PDF
                </>
              )}
            </button>
            {isAdmin ? (
              <Link to="/admin/bookings" className="btn btn-ghost">
                <FileText size={17} aria-hidden="true" /> All Bookings
              </Link>
            ) : (
              <Link to={`/my-bookings/${booking.id}`} className="btn btn-ghost">
                <FileText size={17} aria-hidden="true" /> View Booking
              </Link>
            )}
            <Link to={isAdmin ? '/admin' : '/'} className="btn btn-ghost">
              <Home size={17} aria-hidden="true" /> {isAdmin ? 'Admin Dashboard' : 'Back to Home'}
            </Link>
          </div>
        </div>

        {invoice ? (
          <div ref={invoiceRef}>
            <InvoiceTemplate booking={booking} invoice={invoice} company={company} />
          </div>
        ) : (
          <div className="surface-card">
            <EmptyState icon={FileText} title="Invoice unavailable" message="The invoice for this booking could not be loaded." />
          </div>
        )}

        <p className="invoice-footnote no-print">
          Tip: For the cleanest printed copy, choose A4 paper, portrait orientation and enable “Background graphics”
          in your browser print settings. The PDF download contains only the invoice.
        </p>
      </div>
    </div>
  );
}
