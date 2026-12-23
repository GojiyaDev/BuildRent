import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import AdminRoute from './components/AdminRoute';
import ErrorBoundary from './components/ErrorBoundary';
import OfflineBanner from './components/OfflineBanner';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import { AuthProvider } from './context/AuthContext';
import { ConfirmProvider } from './context/ConfirmContext';
import { ShortlistProvider } from './context/ShortlistContext';
import { ToastProvider } from './context/ToastContext';
import SiteLayout from './layouts/SiteLayout';
import About from './pages/About';
import Booking from './pages/Booking';
import BookingConfirmation from './pages/BookingConfirmation';
import BookingDetails from './pages/BookingDetails';
import Categories from './pages/Categories';
import Compare from './pages/Compare';
import Contact from './pages/Contact';
import FAQ from './pages/FAQ';
import Favorites from './pages/Favorites';
import ForgotPassword from './pages/ForgotPassword';
import Home from './pages/Home';
import InvoicePage from './pages/InvoicePage';
import Login from './pages/Login';
import MachineDetails from './pages/MachineDetails';
import Machinery from './pages/Machinery';
import MyBookings from './pages/MyBookings';
import NotFound from './pages/NotFound';
import Payment from './pages/Payment';
import PaymentFailed from './pages/PaymentFailed';
import PaymentSuccess from './pages/PaymentSuccess';
import PolicyPage from './pages/PolicyPage';
import Profile from './pages/Profile';
import Signup from './pages/Signup';

// Admin pages load only when someone opens the admin console.
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminMachines = lazy(() => import('./pages/AdminMachines'));
const AdminMachineForm = lazy(() => import('./pages/AdminMachineForm'));
const AdminCategories = lazy(() => import('./pages/AdminCategories'));
const AdminBookings = lazy(() => import('./pages/AdminBookings'));
const AdminBookingDetails = lazy(() => import('./pages/AdminBookingDetails'));
const AdminCustomers = lazy(() => import('./pages/AdminCustomers'));
const AdminInquiries = lazy(() => import('./pages/AdminInquiries'));

function RouteFallback() {
  return (
    <div className="loading-block" role="status" aria-live="polite">
      <LoaderCircle size={26} className="spin" aria-hidden="true" />
      Loading…
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
        <ScrollToTop />
        <OfflineBanner />
        <ShortlistProvider>
          <AuthProvider>
            <ToastProvider>
            <ConfirmProvider>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Customer-facing website */}
                  <Route element={<SiteLayout />}>
                    <Route path="/" element={<Home />} />
                    <Route path="/machinery" element={<Machinery />} />
                    <Route path="/machinery/:machineId" element={<MachineDetails />} />
                    <Route path="/categories" element={<Categories />} />
                    <Route path="/compare" element={<Compare />} />
                    <Route path="/favorites" element={<Favorites />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/faq" element={<FAQ />} />
                    <Route path="/privacy" element={<PolicyPage policyKey="privacy" />} />
                    <Route path="/terms" element={<PolicyPage policyKey="terms" />} />
                    <Route path="/rental-policy" element={<PolicyPage policyKey="rental-policy" />} />
                    <Route path="/cancellation-policy" element={<PolicyPage policyKey="cancellation-policy" />} />

                    {/* Invoices can be opened by the owning customer or an administrator */}
                    <Route path="/invoice/:bookingId" element={<InvoicePage />} />

                    {/* Customer-only pages */}
                    <Route element={<ProtectedRoute />}>
                      <Route path="/booking" element={<Booking />} />
                      <Route path="/confirmation/:bookingId" element={<BookingConfirmation />} />
                      <Route path="/payment/:bookingId" element={<Payment />} />
                      <Route path="/payment/success/:bookingId" element={<PaymentSuccess />} />
                      <Route path="/payment/failed/:bookingId" element={<PaymentFailed />} />
                      <Route path="/my-bookings" element={<MyBookings />} />
                      <Route path="/my-bookings/:bookingId" element={<BookingDetails />} />
                      <Route path="/profile" element={<Profile />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                  </Route>

                  {/* Customer authentication */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />

                  {/* Admin authentication and console */}
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route element={<AdminRoute />}>
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route index element={<AdminDashboard />} />
                      <Route path="machines" element={<AdminMachines />} />
                      <Route path="machines/new" element={<AdminMachineForm />} />
                      <Route path="machines/:machineId/edit" element={<AdminMachineForm />} />
                      <Route path="categories" element={<AdminCategories />} />
                      <Route path="bookings" element={<AdminBookings />} />
                      <Route path="bookings/:bookingId" element={<AdminBookingDetails />} />
                      <Route path="customers" element={<AdminCustomers />} />
                      <Route path="inquiries" element={<AdminInquiries />} />
                    </Route>
                  </Route>
                </Routes>
              </Suspense>
            </ConfirmProvider>
            </ToastProvider>
          </AuthProvider>
        </ShortlistProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
