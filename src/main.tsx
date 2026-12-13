import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

/** The splash screen stays up at least this long (measured from page navigation) so it never just flashes. */
const MIN_SPLASH_MS = 700;
const SPLASH_FADE_MS = 320;

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

// The app renders immediately behind the splash; only the overlay is held back.
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);

const splash = document.getElementById('app-loader');
if (splash) {
  const wait = Math.max(0, MIN_SPLASH_MS - performance.now());
  window.setTimeout(() => {
    splash.classList.add('app-loader--hidden');
    window.setTimeout(() => splash.remove(), SPLASH_FADE_MS + 80);
  }, wait);
}
