import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/base.css';
import './styles/site.css';
import './styles/pages.css';
import './styles/booking.css';
import './styles/account.css';
import './styles/content.css';
import './styles/admin-extra.css';
import './styles/admin.css';
import './styles/invoice.css';
import './styles/responsive.css';
import './styles/print.css';
import './styles/improvements.css';
import './styles/mobile.css';
import App from './App';
import { initializeData } from './services/seed';

const container = document.getElementById('root');
if (!container) throw new Error('Root element not found');

initializeData()
  .catch((error) => console.warn('Initial data setup finished with warnings:', error))
  .finally(() => {
    createRoot(container).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });

// Register the service worker for offline use in the production build only.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch((error) => {
      console.warn('Service worker registration failed:', error);
    });
  });
}
