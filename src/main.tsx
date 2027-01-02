import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/grand-hotel/latin-400.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/screens.css';
import './styles/pass.css';
import './styles/london.css';
import './styles/road.css';
import './styles/wheel.css';
import './styles/chests.css';
import './styles/street.css';
import './styles/collect.css';
import './styles/chest.css';
import './styles/hint.css';
import './styles/update.css';
import './styles/backup.css';
import './styles/moon.css';
import './styles/goals.css';
import './styles/hero.css';
import './styles/start.css';
import './styles/bigben.css';
import { createRoot } from 'react-dom/client';
import { PASS } from './config/battlepass';
import { BEN_PREVIEW } from './config/bigben';
import { COINS_PREVIEW, GIFT_PREVIEW, GOLD_PREVIEW, LONDON_PREVIEW, MOON_PREVIEW } from './config/seasons';
import { useGame } from './core/store';
import { App } from './App';
import { SafetyNet } from './ui/SafetyNet';
import { registerServiceWorker } from './pwa/register';
import { watchForUpdates } from './pwa/update';
import { TAB, useNav } from './app/nav';
import { fitScreen } from './app/screen';
import { dragRows } from './app/dragRows';
import { setBusy, stir, watchRest } from './core/rest';

fitScreen();
dragRows();
// tilting the phone and watching the fireworks happen without a touch
setBusy(() => {
  const s = useNav.getState();
  return s.session?.game === 'dudleyjump' || s.session?.game === 'dreamwars' || s.overlays.some((o) => o.kind === 'newyear' || o.kind === 'delivery');
});
// a window that opens by itself wakes everything up
useNav.subscribe(stir);
watchRest();

// a look at the next season: straight in, without the first questions
if (LONDON_PREVIEW && !useGame.getState().profile) useGame.getState().createProfile('Visitor');
if (GIFT_PREVIEW && !useGame.getState().present) useGame.setState({ present: { id: 'preview', open: true } });
if (COINS_PREVIEW && !useGame.getState().gifts.length) useGame.setState({ gifts: [{ id: 'preview', coins: 1250, open: false }] });
if (GOLD_PREVIEW) useNav.getState().push({ kind: 'delivery' });
if (MOON_PREVIEW !== null) void import('./core/moonPreview').then((m) => m.fillMoon(MOON_PREVIEW!));
if (BEN_PREVIEW !== null) void import('./services/bigben').then((m) => m.previewClock());
// the colours of the season (styles/london.css)
document.documentElement.dataset.season = PASS.id;
const root = createRoot(document.getElementById('root')!);
root.render(
  <SafetyNet>
    <App />
  </SafetyNet>,
);

const boot = document.getElementById('boot');
const hideBoot = () => {
  if (!boot) return;
  boot.style.transition = 'opacity .5s ease';
  boot.style.opacity = '0';
  setTimeout(() => boot.remove(), 520);
};
(document.fonts?.ready ?? Promise.resolve()).then(() => setTimeout(hideBoot, 60));

registerServiceWorker();
// not halfway something in Dudley's house: he is asked when you leave it
watchForUpdates(() => {
  const s = useNav.getState();
  return !!s.session || s.tab !== TAB.home;
});
