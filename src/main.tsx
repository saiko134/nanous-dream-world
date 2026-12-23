import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/grand-hotel/latin-400.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/screens.css';
import './styles/pass.css';
import './styles/road.css';
import './styles/chest.css';
import './styles/hint.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerServiceWorker } from './pwa/register';

const root = createRoot(document.getElementById('root')!);
root.render(<App />);

const boot = document.getElementById('boot');
const hideBoot = () => {
  if (!boot) return;
  boot.style.transition = 'opacity .5s ease';
  boot.style.opacity = '0';
  setTimeout(() => boot.remove(), 520);
};
(document.fonts?.ready ?? Promise.resolve()).then(() => setTimeout(hideBoot, 60));

registerServiceWorker();
