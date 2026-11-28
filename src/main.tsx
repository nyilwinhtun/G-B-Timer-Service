import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App.tsx';

const UPDATE_CHECK_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

if ('serviceWorker' in navigator) {
  let hasReloadedOnControllerChange = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hasReloadedOnControllerChange) return;
    hasReloadedOnControllerChange = true;
    window.location.reload();
  });
}

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        void registration.update();
      }
    });

    window.setInterval(() => {
      void registration.update();
    }, UPDATE_CHECK_INTERVAL_MS);
  },
  onRegisterError(error) {
    console.error('PWA service worker registration error:', error);
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
