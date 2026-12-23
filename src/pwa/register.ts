/** Registers the generated service worker in production builds only. */
import { toast } from '../ui/toast';

/** Fetches the remaining pictures for playing offline; not for people who watch their data. */
export function fetchPictures() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage('pics')).catch(() => undefined);
}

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
