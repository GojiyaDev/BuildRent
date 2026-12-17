import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { assetUrl } from '../utils/asset';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Landmark,
  LoaderCircle,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import EmptyState from '../components/EmptyState';
import PageHero from '../components/PageHero';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getPaymentAmounts, processPayment, refreshBookingForPayment, type OnlinePaymentMethod, type PayMode, type PaymentOutcome } from '../services/paymentService';
import { KEYS, writeSession } from '../services/storageService';
import { formatDate, formatDateTime, formatINR } from '../utils/format';
import {
  formatCardNumberInput,
  formatExpiryInput,
  isExpiryValid,
  isValidMobile,
  isValidUpiId,
  luhnCheck,
} from '../utils/validation';

const METHODS: { value: OnlinePaymentMethod; label: string; icon: LucideIcon }[] = [
  { value: 'Credit Card', label: 'Credit Card', icon: CreditCard },
  { value: 'Debit Card', label: 'Debit Card', icon: CreditCard },
  { value: 'UPI', label: 'UPI', icon: Smartphone },
  { value: 'Net Banking', label: 'Net Banking', icon: Landmark },
  { value: 'Wallet', label: 'Wallet', icon: Wallet },
];

const BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank'];
const WALLETS = ['Paytm Wallet', 'PhonePe Wallet', 'Amazon Pay', 'MobiKwik'];
const QR_SIZE = 21;

function buildQrCells(value: string): boolean[] {
  let seed = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }
  const next = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) % 100 < 46;
  };
  const inFinder = (row: number, col: number, top: number, left: number) => {
    if (row < top || row > top + 6 || col < left || col > left + 6) return false;
    const r = row - top;
    const c = col - left;
    const outer = r === 0 || r === 6 || c === 0 || c === 6;
    const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
    return outer || inner;
  };
  const cells: boolean[] = [];
  for (let row = 0; row < QR_SIZE; row += 1) {
    for (let col = 0; col < QR_SIZE; col += 1) {
      const finderA = inFinder(row, col, 0, 0);
      const finderB = inFinder(row, col, 0, QR_SIZE - 7);
      const finderC = inFinder(row, col, QR_SIZE - 7, 0);
      const nearFinder =
        (row <= 7 && col <= 7) || (row <= 7 && col >= QR_SIZE - 8) || (row >= QR_SIZE - 8 && col <= 7);
      if (nearFinder) cells.push(finderA || finderB || finderC);
      else if (row === 6 || col === 6) cells.push((row + col) % 2 === 0);
      else cells.push(next());
    }
  }
  return cells;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export default function Payment() {
  usePageTitle('Payment');
  const { bookingId } = useParams<{ bookingId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [refreshKey, setRefreshKey] = useState(0);

  const booking = useMemo(
    () => (bookingId ? refreshBookingForPayment(bookingId) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bookingId, refreshKey],
  );

  const [method, setMethod] = useState<OnlinePaymentMethod>('Credit Card');
  const [payMode, setPayMode] = useState<PayMode>('full');
  const [outcome, setOutcome] = useState<PaymentOutcome>('success');
  const [card, setCard] = useState({ name: '', number: '', expiry: '', cvv: '' });
  const [upiId, setUpiId] = useState('');
  const [bank, setBank] = useState('');
  const [netUserId, setNetUserId] = useState('');
  const [wallet, setWallet] = useState('');
  const [walletMobile, setWalletMobile] = useState(user?.mobile ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (booking && user && booking.customerId === user.id) {
      writeSession(KEYS.checkoutBooking, booking.id);
    }
  }, [booking, user]);

  const amounts = booking ? getPaymentAmounts(booking) : null;
  const payingNow =
    amounts && booking
      ? payMode === 'advance' && amounts.advanceAvailable
        ? amounts.advance
        : amounts.due
      : 0;
  const balanceAfter = amounts ? Math.max(0, amounts.due - payingNow) : 0;

  const qrCells = useMemo(() => {
    if (!booking) return [];
    const value = `upi://pay?pa=buildrent@hdfcbank&pn=BuildRent%20Equipment%20Solutions&am=${payingNow}&tn=${booking.bookingNumber}`;
    return buildQrCells(value);
  }, [booking, payingNow]);

  if (!booking || !user || booking.customerId !== user.id) {
    return (
      <>
        <PageHero eyebrow="Secure Checkout" title="Payment" subtitle="Complete your rental payment." />
        <section className="section section--tight">
          <div className="container">
            <div className="surface-card">
              <EmptyState
                icon={AlertCircle}
                title="Booking not found"
                message="We could not find this booking in your account. Open My Bookings to choose a booking and try again."
                action={
                  <Link to="/my-bookings" className="btn btn-brand">
                    Go to My Bookings
                  </Link>
                }
              />
            </div>
          </div>
        </section>
      </>
    );
  }

  if (booking.status === 'Cancelled') {
    return (
      <>
        <PageHero
          eyebrow="Secure Checkout"
          title="Payment"
          subtitle={`Booking ${booking.bookingNumber}`}
        />
        <section className="section section--tight">
          <div className="container">
            <div className="surface-card">
              <EmptyState
                icon={AlertCircle}
                title="This booking is no longer payable"
                message={`${booking.cancellationReason ?? 'This booking was cancelled.'} Choose another machine or contact our rental team for help.`}
                action={
                  <div className="d-flex flex-wrap gap-2 justify-content-center">
                    <Link to="/my-bookings" className="btn btn-brand">
                      Go to My Bookings
                    </Link>
                    <Link to="/machinery" className="btn btn-outline-ink">
                      Explore Machinery
                    </Link>
                  </div>
                }
              />
            </div>
          </div>
        </section>
      </>
    );
  }

  if (amounts && amounts.due <= 0) {
    return <Navigate to={`/payment/success/${booking.id}`} replace />;
  }
  if (!amounts) return null;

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

  const validatePayment = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (method === 'Credit Card' || method === 'Debit Card') {
      if (card.name.trim().length < 3) next.cardName = 'Enter the cardholder name as printed on the card.';
      const digits = card.number.replace(/\D/g, '');
      if (digits.length !== 16) next.cardNumber = 'Enter a valid 16-digit card number.';
      else if (!luhnCheck(digits)) next.cardNumber = 'This card number is invalid. Check the digits and try again.';
      if (!/^\d{2}\/\d{2}$/.test(card.expiry) || !isExpiryValid(card.expiry)) {
        next.cardExpiry = 'Enter a valid future expiry date in MM/YY format.';
      }
      if (!/^\d{3}$/.test(card.cvv)) next.cardCvv = 'Enter the 3-digit CVV from the back of the card.';
    }
    if (method === 'UPI') {
      if (!upiId.trim()) next.upiId = 'Enter your UPI ID.';
      else if (!isValidUpiId(upiId)) next.upiId = 'Enter a valid UPI ID, for example yourname@bank.';
    }
    if (method === 'Net Banking') {
      if (!bank) next.bank = 'Select your bank.';
      if (netUserId.trim().length < 5) next.netUserId = 'Enter your net banking user ID (at least 5 characters).';
    }
    if (method === 'Wallet') {
      if (!wallet) next.wallet = 'Select your wallet.';
      if (!isValidMobile(walletMobile)) next.walletMobile = 'Enter the 10-digit mobile number linked to your wallet.';
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (processing) return;
    const nextErrors = validatePayment();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast('Please check the highlighted payment details.', 'error');
      const firstKey = Object.keys(nextErrors)[0];
      document.getElementById(`pay-${firstKey}`)?.focus();
      return;
    }
    setProcessing(true);
    try {
      await wait(1700);
      const result = processPayment({
        bookingId: booking.id,
        customerId: user.id,
        method,
        outcome,
        payMode,
      });
      // Never keep card, UPI or bank credentials after the attempt.
      setCard({ name: '', number: '', expiry: '', cvv: '' });
      setUpiId('');
      setNetUserId('');
      if (result.outcome === 'success') {
        toast(`Payment successful. Transaction reference: ${result.transaction.reference}.`);
        navigate(`/payment/success/${booking.id}`, { replace: true });
      } else {
        toast('The payment was declined. Your booking is still available for another attempt.', 'error');
        navigate(`/payment/failed/${booking.id}?ref=${encodeURIComponent(result.transaction.reference)}`, {
          replace: true,
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The payment could not be processed. Please try again.';
      toast(message, 'error');
      setErrors({ general: message });
      setProcessing(false);
      setRefreshKey((value) => value + 1);
    }
  };

  const isCard = method === 'Credit Card' || method === 'Debit Card';

  return (
    <>
      <PageHero
        eyebrow="Secure Checkout"
        title="Payment"
        subtitle={`Complete payment for booking ${booking.bookingNumber}. Choose your preferred payment method below.`}
      />

      <section className="section section--tight">
        <div className="container">
          <Link to={`/confirmation/${booking.id}`} className="back-link back-link--inline">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Booking Confirmation
          </Link>

          <ol className="checkout-steps" aria-label="Checkout progress">
            <li className="is-done">
              <CheckCircle2 size={17} aria-hidden="true" /> Booking confirmed
            </li>
            <li className="is-active">2. Payment</li>
            <li>3. Invoice</li>
          </ol>

          <div className="row g-4">
            <div className="col-lg-7">
              <form className="booking-card payment-card" onSubmit={handleSubmit} noValidate>
                <div className="booking-card__head">
                  <div>
                    <span className="eyebrow">Payment Method</span>
                    <h2>How would you like to pay?</h2>
                  </div>
                  <span className="pill-soft">
                    <Lock size={13} aria-hidden="true" /> Secure form
                  </span>
                </div>

                {errors.general ? (
                  <div className="form-alert form-alert--error" role="alert">
                    <AlertCircle size={18} aria-hidden="true" /> <span>{errors.general}</span>
                  </div>
                ) : null}

                <div className="method-tabs" role="tablist" aria-label="Payment methods">
                  {METHODS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="tab"
                        aria-selected={method === item.value}
                        className={`method-tab${method === item.value ? ' is-active' : ''}`}
                        onClick={() => {
                          setMethod(item.value);
                          setErrors({});
                        }}
                      >
                        <Icon size={19} aria-hidden="true" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {isCard ? (
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label" htmlFor="pay-cardName">
                        Cardholder name <span className="req">*</span>
                      </label>
                      <input
                        id="pay-cardName"
                        className={`form-control${errors.cardName ? ' is-invalid' : ''}`}
                        placeholder="Name as printed on the card"
                        autoComplete="cc-name"
                        value={card.name}
                        onChange={(event) => {
                          setCard((prev) => ({ ...prev, name: event.target.value }));
                          clearError('cardName');
                        }}
                        aria-invalid={Boolean(errors.cardName)}
                      />
                      {errors.cardName ? <span className="field-error">{errors.cardName}</span> : null}
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="pay-cardNumber">
                        Card number <span className="req">*</span>
                      </label>
                      <div className="input-with-icon">
                        <CreditCard size={17} aria-hidden="true" />
                        <input
                          id="pay-cardNumber"
                          className={`form-control${errors.cardNumber ? ' is-invalid' : ''}`}
                          placeholder="1234 5678 9012 3456"
                          inputMode="numeric"
                          autoComplete="cc-number"
                          value={card.number}
                          onChange={(event) => {
                            setCard((prev) => ({ ...prev, number: formatCardNumberInput(event.target.value) }));
                            clearError('cardNumber');
                          }}
                          aria-invalid={Boolean(errors.cardNumber)}
                        />
                      </div>
                      {errors.cardNumber ? (
                        <span className="field-error">{errors.cardNumber}</span>
                      ) : (
                        <small className="form-hint">
                          For this local simulation, any card number with a valid checksum works — for example
                          4111 1111 1111 1111.
                        </small>
                      )}
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="pay-cardExpiry">
                        Expiry date <span className="req">*</span>
                      </label>
                      <input
                        id="pay-cardExpiry"
                        className={`form-control${errors.cardExpiry ? ' is-invalid' : ''}`}
                        placeholder="MM/YY"
                        inputMode="numeric"
                        autoComplete="cc-exp"
                        value={card.expiry}
                        onChange={(event) => {
                          setCard((prev) => ({ ...prev, expiry: formatExpiryInput(event.target.value) }));
                          clearError('cardExpiry');
                        }}
                        aria-invalid={Boolean(errors.cardExpiry)}
                      />
                      {errors.cardExpiry ? <span className="field-error">{errors.cardExpiry}</span> : null}
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label" htmlFor="pay-cardCvv">
                        CVV <span className="req">*</span>
                      </label>
                      <input
                        id="pay-cardCvv"
                        type="password"
                        className={`form-control${errors.cardCvv ? ' is-invalid' : ''}`}
                        placeholder="3 digits"
                        inputMode="numeric"
                        autoComplete="cc-csc"
                        value={card.cvv}
                        onChange={(event) => {
                          setCard((prev) => ({ ...prev, cvv: event.target.value.replace(/\D/g, '').slice(0, 3) }));
                          clearError('cardCvv');
                        }}
                        aria-invalid={Boolean(errors.cardCvv)}
                      />
                      {errors.cardCvv ? <span className="field-error">{errors.cardCvv}</span> : null}
                    </div>
                  </div>
                ) : null}

                {method === 'UPI' ? (
                  <div className="row g-4 align-items-start">
                    <div className="col-md-7">
                      <label className="form-label" htmlFor="pay-upiId">
                        UPI ID <span className="req">*</span>
                      </label>
                      <div className="input-with-icon">
                        <Smartphone size={17} aria-hidden="true" />
                        <input
                          id="pay-upiId"
                          className={`form-control${errors.upiId ? ' is-invalid' : ''}`}
                          placeholder="yourname@bank"
                          autoComplete="off"
                          value={upiId}
                          onChange={(event) => {
                            setUpiId(event.target.value);
                            clearError('upiId');
                          }}
                          aria-invalid={Boolean(errors.upiId)}
                        />
                      </div>
                      {errors.upiId ? <span className="field-error">{errors.upiId}</span> : null}
                      <div className="info-panel mt-3">
                        <QrCode size={18} aria-hidden="true" />
                        <p>
                          Enter your UPI ID or use the collect request preview. Merchant UPI ID:{' '}
                          <strong>buildrent@hdfcbank</strong>. No real payment request is sent.
                        </p>
                      </div>
                    </div>
                    <div className="col-md-5">
                      <div className="upi-qr">
                        <div className="pseudo-qr" role="img" aria-label="UPI collect request preview">
                          {qrCells.map((dark, index) => (
                            <span key={index} className={dark ? 'is-dark' : ''} />
                          ))}
                        </div>
                        <span>UPI collect request preview</span>
                        <strong>{formatINR(payingNow)}</strong>
                      </div>
                    </div>
                  </div>
                ) : null}

                {method === 'Net Banking' ? (
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="pay-bank">
                        Select your bank <span className="req">*</span>
                      </label>
                      <select
                        id="pay-bank"
                        className={`form-select${errors.bank ? ' is-invalid' : ''}`}
                        value={bank}
                        onChange={(event) => {
                          setBank(event.target.value);
                          clearError('bank');
                        }}
                        aria-invalid={Boolean(errors.bank)}
                      >
                        <option value="">Choose a bank</option>
                        {BANKS.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                      {errors.bank ? <span className="field-error">{errors.bank}</span> : null}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="pay-netUserId">
                        Net banking user ID <span className="req">*</span>
                      </label>
                      <div className="input-with-icon">
                        <Building2 size={17} aria-hidden="true" />
                        <input
                          id="pay-netUserId"
                          className={`form-control${errors.netUserId ? ' is-invalid' : ''}`}
                          placeholder="Your internet banking user ID"
                          autoComplete="username"
                          value={netUserId}
                          onChange={(event) => {
                            setNetUserId(event.target.value);
                            clearError('netUserId');
                          }}
                          aria-invalid={Boolean(errors.netUserId)}
                        />
                      </div>
                      {errors.netUserId ? <span className="field-error">{errors.netUserId}</span> : null}
                    </div>
                    <div className="col-12">
                      <p className="muted-note">
                        Your bank would normally open its secure login page here. In this local simulation, your
                        user ID is used only to validate the form and is never saved.
                      </p>
                    </div>
                  </div>
                ) : null}

                {method === 'Wallet' ? (
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="pay-wallet">
                        Select wallet <span className="req">*</span>
                      </label>
                      <select
                        id="pay-wallet"
                        className={`form-select${errors.wallet ? ' is-invalid' : ''}`}
                        value={wallet}
                        onChange={(event) => {
                          setWallet(event.target.value);
                          clearError('wallet');
                        }}
                        aria-invalid={Boolean(errors.wallet)}
                      >
                        <option value="">Choose a wallet</option>
                        {WALLETS.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                      {errors.wallet ? <span className="field-error">{errors.wallet}</span> : null}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="pay-walletMobile">
                        Registered mobile number <span className="req">*</span>
                      </label>
                      <input
                        id="pay-walletMobile"
                        type="tel"
                        inputMode="numeric"
                        className={`form-control${errors.walletMobile ? ' is-invalid' : ''}`}
                        placeholder="10-digit mobile number"
                        value={walletMobile}
                        onChange={(event) => {
                          setWalletMobile(event.target.value);
                          clearError('walletMobile');
                        }}
                        aria-invalid={Boolean(errors.walletMobile)}
                      />
                      {errors.walletMobile ? <span className="field-error">{errors.walletMobile}</span> : null}
                    </div>
                  </div>
                ) : null}

                <h3 className="form-section-title">Payment amount</h3>
                {amounts && amounts.advanceAvailable ? (
                  <div className="pay-mode-list">
                    <label className={`pay-mode${payMode === 'full' ? ' is-selected' : ''}`}>
                      <input
                        type="radio"
                        name="payMode"
                        checked={payMode === 'full'}
                        onChange={() => setPayMode('full')}
                      />
                      <span>
                        <strong>Pay full amount</strong>
                        <small>Clear the complete booking value now.</small>
                      </span>
                      <b>{formatINR(amounts.due)}</b>
                    </label>
                    <label className={`pay-mode${payMode === 'advance' ? ' is-selected' : ''}`}>
                      <input
                        type="radio"
                        name="payMode"
                        checked={payMode === 'advance'}
                        onChange={() => setPayMode('advance')}
                      />
                      <span>
                        <strong>Pay 30% advance</strong>
                        <small>
                          Confirm the booking now. Balance of {formatINR(amounts.due - amounts.advance)} is due
                          before dispatch.
                        </small>
                      </span>
                      <b>{formatINR(amounts.advance)}</b>
                    </label>
                  </div>
                ) : (
                  <div className="info-panel">
                    <ShieldCheck size={18} aria-hidden="true" />
                    <p>
                      {amounts && amounts.paid > 0
                        ? `Paying the remaining balance of ${formatINR(payingNow)}.`
                        : `Paying the full booking amount of ${formatINR(payingNow)}.`}
                    </p>
                  </div>
                )}

                <h3 className="form-section-title">Payment result for this simulation</h3>
                <div className="sim-panel">
                  <p>
                    <strong>Local payment simulation.</strong> No real money is transferred. Choose the result
                    you want this attempt to produce.
                  </p>
                  <div className="choice-row">
                    <label className={`choice-pill${outcome === 'success' ? ' is-selected' : ''}`}>
                      <input
                        type="radio"
                        name="payOutcome"
                        checked={outcome === 'success'}
                        onChange={() => setOutcome('success')}
                      />
                      Payment succeeds
                    </label>
                    <label className={`choice-pill${outcome === 'failure' ? ' is-selected' : ''}`}>
                      <input
                        type="radio"
                        name="payOutcome"
                        checked={outcome === 'failure'}
                        onChange={() => setOutcome('failure')}
                      />
                      Payment fails
                    </label>
                  </div>
                </div>

                <button type="submit" className="btn btn-brand btn-lg w-100 mt-4" disabled={processing}>
                  {processing ? (
                    <>
                      <LoaderCircle size={19} className="spin" aria-hidden="true" /> Processing payment…
                    </>
                  ) : (
                    <>
                      <Lock size={18} aria-hidden="true" /> Pay {formatINR(payingNow)} securely
                    </>
                  )}
                </button>
                <p className="booking-panel__note justify-content-center">
                  <ShieldCheck size={15} aria-hidden="true" /> Card, UPI, bank and wallet details are never saved.
                  Only the transaction reference, method, amount, status and time are stored with your booking.
                </p>
              </form>
            </div>

            <div className="col-lg-5">
              <aside className="sticky-summary">
                <div className="booking-side-card payment-summary">
                  <span className="eyebrow">Order Summary</span>
                  <h3>Booking {booking.bookingNumber}</h3>
                  <p className="muted-note">
                    {booking.customer.fullName}
                    {booking.customer.companyName ? ` · ${booking.customer.companyName}` : ''}
                  </p>
                  <div className="mini-machine">
                    <img src={assetUrl(booking.machine.image)} alt={booking.machine.name} />
                    <div>
                      <strong>{booking.machine.name}</strong>
                      <span>{booking.machine.id}</span>
                      <span>
                        {formatDate(booking.rental.startDate)} – {formatDate(booking.rental.endDate)}
                      </span>
                      <span>
                        {booking.rental.rentalDays} {booking.rental.rentalDays === 1 ? 'day' : 'days'} ·{' '}
                        {booking.rental.operatorRequired ? 'With operator' : 'Bare rental'}
                      </span>
                    </div>
                  </div>
                  <div className="payment-totals">
                    <div>
                      <span>Total amount payable</span>
                      <strong>{formatINR(amounts.total)}</strong>
                    </div>
                    <div>
                      <span>Amount already paid</span>
                      <strong>{formatINR(amounts.paid)}</strong>
                    </div>
                    <div>
                      <span>Balance due</span>
                      <strong>{formatINR(amounts.due)}</strong>
                    </div>
                    <div className="payment-totals__now">
                      <span>Paying now</span>
                      <strong>{formatINR(payingNow)}</strong>
                    </div>
                    <div>
                      <span>Balance after this payment</span>
                      <strong>{formatINR(balanceAfter)}</strong>
                    </div>
                  </div>
                  <div className="payment-summary__status">
                    <StatusBadge status={booking.status} />
                    <StatusBadge status={booking.paymentStatus} />
                  </div>
                  <p className="booking-panel__note">
                    <ShieldCheck size={15} aria-hidden="true" /> Your booking is held until{' '}
                    {formatDateTime(booking.paymentDueAt)} while payment is pending.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
