/** Registers the generated service worker in production builds only. */
import { toast } from '../ui/toast';

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const sw = reg.installing;
          sw?.addEventListener('statechange', () => {
            if (sw.state === 'installed' && navigator.serviceWorker.controller) {
              toast('A new version is ready — reopen the app to update.');
            }
          });
        });
      })
      .catch(() => {
        /* offline support unavailable; the game still runs */
      });
  });
}
