import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AdminRoute from './components/AdminRoute';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import { AuthProvider } from './context/AuthContext';
import { ConfirmProvider } from './context/ConfirmContext';
import { ToastProvider } from './context/ToastContext';
import AdminLayout from './layouts/AdminLayout';
import SiteLayout from './layouts/SiteLayout';
import About from './pages/About';
import AdminBookingDetails from './pages/AdminBookingDetails';
import AdminBookings from './pages/AdminBookings';
import AdminCategories from './pages/AdminCategories';
import AdminCustomers from './pages/AdminCustomers';
import AdminDashboard from './pages/AdminDashboard';
import AdminInquiries from './pages/AdminInquiries';
import AdminLogin from './pages/AdminLogin';
import AdminMachineForm from './pages/AdminMachineForm';
import AdminMachines from './pages/AdminMachines';
import Booking from './pages/Booking';
import BookingConfirmation from './pages/BookingConfirmation';
import BookingDetails from './pages/BookingDetails';
import Categories from './pages/Categories';
import Contact from './pages/Contact';
import FAQ from './pages/FAQ';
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

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <ScrollToTop />
      <AuthProvider>
        <ToastProvider>
          <ConfirmProvider>
            <Routes>
              {/* Customer-facing website */}
              <Route element={<SiteLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/machinery" element={<Machinery />} />
                <Route path="/machinery/:machineId" element={<MachineDetails />} />
                <Route path="/categories" element={<Categories />} />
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
          </ConfirmProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
