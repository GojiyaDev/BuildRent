import { ADDITIONAL_SERVICES } from '../data/constants';
import type { Booking, CompanySettings, Invoice } from '../types';
import { amountInWords, formatDate, formatINR } from '../utils/format';
import Logo from './Logo';

interface InvoiceTemplateProps {
  booking: Booking;
  invoice: Invoice;
  company: CompanySettings;
}

export default function InvoiceTemplate({ booking, invoice, company }: InvoiceTemplateProps) {
  const { pricing, customer, machine, rental } = booking;
  const outstanding = booking.status === 'Cancelled' ? 0 : Math.max(0, pricing.total - booking.amountPaid);
  const isCancelled = booking.status === 'Cancelled';
  const gstHalf = pricing.gstRate / 2;

  let lineNo = 0;
  const nextLine = () => {
    lineNo += 1;
    return lineNo;
  };

  return (
    <article className="invoice-sheet">
      <header className="invoice-head">
        <div className="invoice-head__brand">
          <Logo variant="dark" />
          <div className="invoice-company">
            <strong>{company.legalName}</strong>
            <span>{company.address}</span>
            <span>
              {company.city}, {company.state} – {company.postalCode}, {company.country}
            </span>
            <span>
              Phone: {company.phone} · Email: {company.email}
            </span>
            <span>
              GSTIN: {company.gstin} · CIN: {company.cin}
            </span>
          </div>
        </div>
        <div className="invoice-head__title">
          <span className="invoice-kicker">Rental Tax Invoice</span>
          <h1>INVOICE</h1>
          <dl className="invoice-meta">
            <div>
              <dt>Invoice Number</dt>
              <dd>{invoice.invoiceNumber}</dd>
            </div>
            <div>
              <dt>Invoice Date</dt>
              <dd>{formatDate(invoice.invoiceDate)}</dd>
            </div>
            <div>
              <dt>Booking Number</dt>
              <dd>{booking.bookingNumber}</dd>
            </div>
            <div>
              <dt>Payment Reference</dt>
              <dd>{invoice.paymentReference || '—'}</dd>
            </div>
            <div>
              <dt>Payment Status</dt>
              <dd>
                <span
                  className={`invoice-status invoice-status--${invoice.paymentStatus
                    .toLowerCase()
                    .replace(/\s+/g, '-')}`}
                >
                  {invoice.paymentStatus}
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </header>

      {isCancelled ? (
        <div className="invoice-notice invoice-notice--danger">
          <strong>Booking cancelled.</strong> {booking.cancellationReason ?? 'This rental booking was cancelled.'}{' '}
          Any refund due is processed as per the BuildRent Cancellation Policy.
        </div>
      ) : null}
      {!isCancelled && invoice.paymentStatus === 'Partially Paid' ? (
        <div className="invoice-notice invoice-notice--warning">
          <strong>Partially paid.</strong> An advance of {formatINR(booking.amountPaid)} has been recorded.{' '}
          {formatINR(outstanding)} is due before equipment dispatch.
        </div>
      ) : null}

      <section className="invoice-parties">
        <div className="invoice-party">
          <h2>Bill To</h2>
          <strong>{customer.fullName}</strong>
          {customer.companyName ? <span>{customer.companyName}</span> : null}
          <span>{customer.billingAddress}</span>
          <span>
            {customer.city}, {customer.state} – {customer.postalCode}
          </span>
          <span>{customer.country}</span>
          <span>
            Email: {customer.email} · Mobile: +91 {customer.mobile}
          </span>
        </div>
        <div className="invoice-party">
          <h2>Rented Equipment</h2>
          <strong>{machine.name}</strong>
          <span>
            Machine ID: {machine.id} · {machine.brand} {machine.model}
          </span>
          <span>
            Category: {machine.category} · Manufacturing year: {machine.year}
          </span>
          <span>Delivery location: {rental.deliveryAddress}</span>
          <span>
            {rental.city}, {rental.state} – {rental.postalCode}
          </span>
        </div>
      </section>

      <section className="invoice-rental-strip">
        <div>
          <span>Rental Start Date</span>
          <strong>{formatDate(rental.startDate, 'long')}</strong>
        </div>
        <div>
          <span>Rental End Date</span>
          <strong>{formatDate(rental.endDate, 'long')}</strong>
        </div>
        <div>
          <span>Rental Duration</span>
          <strong>
            {rental.rentalDays} {rental.rentalDays === 1 ? 'Day' : 'Days'}
          </strong>
        </div>
        <div>
          <span>Operator</span>
          <strong>{rental.operatorRequired ? 'Included' : 'Not Required'}</strong>
        </div>
      </section>

      <table className="invoice-table">
        <thead>
          <tr>
            <th className="col-no">#</th>
            <th>Description</th>
            <th>Details</th>
            <th className="col-amount">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="col-no">{nextLine()}</td>
            <td>
              <strong>Rental charges</strong>
            </td>
            <td>{pricing.billingNote}</td>
            <td className="col-amount">{formatINR(pricing.baseRentalCost)}</td>
          </tr>
          <tr>
            <td className="col-no">{nextLine()}</td>
            <td>
              <strong>Transportation charges</strong>
            </td>
            <td>Round-trip mobilisation and demobilisation</td>
            <td className="col-amount">{formatINR(pricing.transportationCharges)}</td>
          </tr>
          {pricing.operatorRequired ? (
            <tr>
              <td className="col-no">{nextLine()}</td>
              <td>
                <strong>Operator charges</strong>
              </td>
              <td>
                Certified operator for {pricing.rentalDays} {pricing.rentalDays === 1 ? 'day' : 'days'}
              </td>
              <td className="col-amount">{formatINR(pricing.operatorCharges)}</td>
            </tr>
          ) : null}
          {pricing.additionalServices.map((service) => {
            const detail = ADDITIONAL_SERVICES.find((item) => item.id === service.id)?.description ?? '';
            return (
              <tr key={service.id}>
                <td className="col-no">{nextLine()}</td>
                <td>
                  <strong>{service.name}</strong>
                </td>
                <td>Additional service — {detail}</td>
                <td className="col-amount">{formatINR(service.amount)}</td>
              </tr>
            );
          })}
          <tr>
            <td className="col-no">{nextLine()}</td>
            <td>
              <strong>Security deposit</strong>
            </td>
            <td>Refundable after equipment return, subject to rental terms</td>
            <td className="col-amount">{formatINR(pricing.securityDeposit)}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Subtotal</td>
            <td className="col-amount">{formatINR(pricing.subtotal)}</td>
          </tr>
          <tr>
            <td colSpan={3}>
              GST @ {pricing.gstRate}% on {formatINR(pricing.taxableAmount)} (CGST {gstHalf}% + SGST {gstHalf}%)
            </td>
            <td className="col-amount">{formatINR(pricing.gstAmount)}</td>
          </tr>
          <tr className="invoice-grand">
            <td colSpan={3}>Grand Total</td>
            <td className="col-amount">{formatINR(pricing.total)}</td>
          </tr>
          <tr>
            <td colSpan={3}>Amount Paid</td>
            <td className="col-amount">{formatINR(booking.amountPaid)}</td>
          </tr>
          <tr className="invoice-due">
            <td colSpan={3}>Outstanding Balance</td>
            <td className="col-amount">{formatINR(outstanding)}</td>
          </tr>
        </tfoot>
      </table>

      <div className="invoice-words">
        <span>Grand total in words</span>
        <strong>{amountInWords(pricing.total)}</strong>
      </div>

      <section className="invoice-notes">
        <h3>Notes and Terms</h3>
        <ul>
          <li>
            The security deposit of {formatINR(pricing.securityDeposit)} is refundable after the equipment is
            returned in good condition and all rental dues are settled.
          </li>
          <li>
            Rental charges are calculated using monthly, weekly and daily rates for the selected period. GST is
            charged on rental, transportation, operator and additional service charges.
          </li>
          <li>
            Delivery and collection are subject to site access and the rental start date. Any additional shift
            beyond the standard 8-hour day is billed as per the Rental Policy.
          </li>
          <li>
            {booking.amountPaid > 0
              ? 'Payment was recorded through the BuildRent online payment simulation. No real funds were transferred.'
              : 'No payment has been recorded against this invoice yet.'}
          </li>
        </ul>
      </section>

      <footer className="invoice-foot">
        <div>
          <span>Registered Office</span>
          <strong>{company.legalName}</strong>
          <p>
            {company.address}, {company.city}, {company.state} – {company.postalCode}
          </p>
          <p>
            {company.phone} · {company.email} · {company.supportEmail}
          </p>
        </div>
        <div className="invoice-sign">
          <span>For {company.legalName}</span>
          <div className="invoice-sign__line" />
          <strong>Authorised Signatory</strong>
        </div>
      </footer>
      <p className="invoice-computer-note">
        This is a computer-generated invoice linked to booking {booking.bookingNumber}. Please quote the invoice
        number in all correspondence.
      </p>
    </article>
  );
}
