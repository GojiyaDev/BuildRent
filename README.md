# BuildRent Equipment Solutions — Construction Machinery Rental & Equipment Booking Platform

A complete, production-looking rental platform for **BuildRent Equipment Solutions Pvt. Ltd.** Customers can browse construction machinery, check live availability, complete a 5-step booking, simulate online payment, download GST invoices and manage their bookings. Administrators get a separate console to manage machines, categories, bookings, payments, customers and inquiries.

The app runs fully in the browser. It uses `localStorage` and `sessionStorage` instead of a backend, and payments are simulated locally. No real money is transferred.

## Tech stack

- React 19 + TypeScript + Vite 8
- Bootstrap 5.3 grid and utilities, plus a custom design system (Barlow Condensed + Inter via `@fontsource`)
- React Router 6 (`react-router-dom`)
- Lucide icons (`lucide-react`)
- `html2pdf.js` for invoice PDF download, `window.print()` for browser print
- LocalStorage / SessionStorage persistence under the `buildrent:v1:` prefix
- Web Crypto SHA-256 password hashing with a local fallback

## Getting started

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the URL printed by Vite (default `http://localhost:5173`; the app is normally started with `npm run dev -- --host 127.0.0.1 --port 5173`).

Other scripts:

```bash
npm run build      # type-check and build for production into dist/
npm run preview    # serve the production build locally
npm run typecheck  # TypeScript check only
```

## Test accounts

These accounts are created automatically on first launch with realistic seeded data (16 machines, 11 categories, 10 bookings, invoices, transactions and 4 inquiries).

| Role | Email | Password |
| --- | --- | --- |
| Customer | `rajesh.kulkarni@meridianinfra.in` | `Build@2026` |
| Customer | `priya.nair@skylinebuild.in` | `Skyline@2026` |
| Customer | `arjun.mehta@vardhmanrealty.com` | `Vardhman@2026` |
| Administrator | `admin@buildrent.in` | `Admin@2026` |

- Customer sign-in: `/login` (also `/signup`, `/forgot-password`)
- Admin console: `/admin/login` (separate session from customer accounts)

A customer session cannot open `/admin` pages, and an admin session is required for the admin console. Invoices and booking details are limited to the owning customer or an administrator.

## What is included

### Customer website

- **Home** — hero, machinery search, trust stats, featured machinery, categories, services, process, testimonials, FAQs and call-to-action
- **Machinery catalog** — search, category/brand/city/price/availability filters, sorting, filter chips and load more
- **Machine details** — gallery, key facts, specifications, inclusions, rates, reserved dates and a live estimate with a booking panel
- **5-step booking** — machine selection, rental dates and delivery, customer details, transparent price breakdown and review before confirming. Progress is saved per tab.
- **Payments (simulated)** — card, UPI, net banking and wallet forms; full payment or 30% advance; an explicit “Payment succeeds / Payment fails” simulation choice; Processing → Success or Failed pages
- **Booking confirmation and My Bookings** — status timeline, booking details, eligible cancellation, retry payment, invoice links and search/status tabs
- **Invoices** — GST tax invoice with company details, CGST/SGST split, amount in words, print layout and PDF download
- **Account** — profile details and password change
- **Content** — About, Contact (inquiries are saved and visible to admins, with a map), FAQ, Privacy Policy, Terms & Conditions, Rental Policy, Cancellation Policy and a 404 page

### Admin console (`/admin`)

- **Dashboard** — fleet counts, booking counts, collected revenue, outstanding payments, 6-month revenue chart, fleet status, recent bookings, pending payments and recent inquiries
- **Machines** — list, search, filter, add and edit machines with image upload (resized and stored in the browser), pricing and specification editor; machines with active bookings cannot be deleted
- **Categories** — add, edit and delete categories; categories with machines cannot be deleted
- **Bookings** — list with filters and search; open a booking to update booking status and payment status; view linked transactions and invoice
- **Customers** — search customers and open a history modal with contact details and all bookings
- **Inquiries** — status tabs, search, detail modal and status updates (`New`, `In Progress`, `Resolved`)

## Business rules implemented

- **Availability**: `Under Maintenance` blocks booking. Otherwise a machine is shown as `Rented` when a Confirmed or In Progress booking covers today. Unpaid Pending bookings hold their dates only for 24 hours; stale pending bookings are auto-cancelled.
- **Pricing**: base rental uses monthly (30-day), weekly (7-day) and daily blocks; plus transport, operator per day, flat additional services and a refundable security deposit. GST (18%) applies to rental, transport, operator and additional services only — not the deposit. Advance option = 30% of the total.
- **Booking numbers, invoices and transaction references** are unique and sequential.
- **No overlapping active bookings** for the same machine; the booking flow blocks overlapping dates and maintenance machines.
- **Failed payments never mark a booking as paid.** A failed attempt is recorded as a Failed transaction and the booking stays Pending / Failed until a successful retry.
- **Invoice totals always match booking totals** and payment status/reference are kept in sync.
- **Booking status transitions** (admin): Pending → Confirmed / Cancelled; Confirmed → In Progress / Completed / Cancelled; In Progress → Completed / Cancelled; Completed and Cancelled are final.
- **Payment status updates** (admin): Paid adds a manual settlement transaction for any difference; Partially Paid records the 30% advance when nothing is paid; Pending/Failed are allowed only when nothing has been paid; cancelled bookings lock payments.
- **Customer cancellation** is allowed only for Pending or Confirmed bookings that start at least 48 hours later.
- **Access control**: customers only see their own bookings and invoices; admin routes require an admin session.

## Data storage and reset

All data is stored in the browser under keys starting with `buildrent:v1:` in `localStorage`, plus session keys in `sessionStorage`. To reset the application to its seeded state, clear site data for the origin (or remove those keys) and reload. The seed runs again automatically.

## Security and payment notes

- This is a **frontend-only implementation**. Authentication, authorization and data storage happen in the browser, so they are suitable only for a frontend prototype or demonstration environment.
- Passwords are never stored in plain text. They are hashed with SHA-256 (Web Crypto) using an email-scoped salt before storage. A production system must use server-side authentication and a slow password hashing algorithm (for example Argon2 or bcrypt).
- Payment card, UPI, net-banking and wallet details are used only for local validation and are never stored. Only transaction references, method labels, amounts, statuses and timestamps are saved.
- Payments run as a local browser simulation. No payment gateway is contacted and no real money moves.

## Project structure

```
public/
  images/machines/     Machine photos (WebP)
  images/site/         Hero, workshop, delivery and team photos (WebP)
src/
  components/          Shared UI (Navbar, Footer, MachineCard, Modal, InvoiceTemplate, ...)
  context/             Auth, Toast and Confirm providers
  data/                Constants, policies and company defaults
  hooks/               usePageTitle
  layouts/             SiteLayout, AuthLayout, AdminLayout
  pages/               All customer, auth and admin pages
  services/            Storage, auth, seed, machines, bookings, payments, invoices, inquiries, settings
  styles/              base, site, pages, booking, account, content, admin, invoice, responsive, print
  types/               TypeScript domain types
  utils/               Formatting, validation and image compression helpers
scripts/
  optimize-images.mjs  Dev utility used to convert source images to WebP
```

## Deploy on GitHub Pages

The site is a static build and works as a public demo. Each visitor's data stays in their own browser.

1. Push the project to a GitHub repository (branch `main`).
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds the app and publishes it.
4. After it finishes, the site is at `https://<user>.github.io/<repository>/` (or at the root for a `<user>.github.io` repository).

The Vite `base` path is set from `GITHUB_REPOSITORY` during the workflow, and `dist/404.html` is a copy of `index.html` so deep links and page refresh work on GitHub Pages.

## Notes

- Currency is formatted in INR (`en-IN`), and dates use Indian English formatting.
- Machine photos and site photos were generated for this project and optimised to WebP.
- The Vite bundle warning about chunks over 500 kB is expected: `html2pdf.js` is loaded lazily only when a user downloads an invoice, and it is split into its own chunk.
