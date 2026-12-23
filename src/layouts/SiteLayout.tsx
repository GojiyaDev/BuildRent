import { Outlet, useLocation } from 'react-router-dom';
import CompareTray from '../components/CompareTray';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';

export default function SiteLayout() {
  const location = useLocation();

  return (
    <div className="site-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="site-main page-enter" key={location.pathname}>
        <Outlet />
      </main>
      <CompareTray />
      <Footer />
    </div>
  );
}
