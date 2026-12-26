/** Animated splash: logo, sleepy cat, loading ribbon, then "Tap to start" (unlocks audio). */
import { useEffect, useState } from 'react';
import { MainLogo, SkyBackdrop, SleepyCloud } from '../ui/Logo';
import { catPortrait } from '../cat/portraits';
import { audio } from '../core/audio/engine';
import { haptic } from '../core/feedback';
import { useGame } from '../core/store';
import { sparkleBurst } from '../ui/components';
import { wait } from '../core/util';
import { imagesReady } from '../core/imageCache';


/** What has to be there before the game begins, one thing at a time. */
export function loadingSteps(): (() => unknown)[] {
  const s = useGame.getState();
  const look = { skin: s.equippedSkin, accessories: s.equipped };
  return [
    () => Promise.all([document.fonts?.ready, imagesReady]),
    () => catPortrait(look, 'head', 128),
    () => catPortrait(look, 'full', 256),
    // the three on the banner of the pass
    () => catPortrait({ skin: 'drDuddley' }, 'full', 256),
    () => catPortrait({ skin: 'crimsonHex' }, 'full', 128),
    () => catPortrait({ skin: 'pantherPrincess' }, 'full', 128),
  ];
}

/** (until London 2027 begins; after that: DreamSplash.tsx) */
export function Splash({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [cat, setCat] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [first, ...rest] = loadingSteps();
      const steps = [first, () => setCat(catPortrait({ skin: 'original' }, 'loaf', 384)), ...rest];
      for (let i = 0; i < steps.length; i++) {
        await wait(60);
        if (!alive) return;
        try {
          await steps[i]();
        } catch {
          /* a missing portrait must never block the game */
        }
        setProgress((i + 1) / steps.length);
      }
      await wait(250);
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const start = (e: React.PointerEvent) => {
    if (!ready || leaving) return;
    audio.unlock();
    audio.play('open');
    audio.setTheme('hub');
    haptic('medium');
    sparkleBurst(e.clientX, e.clientY, 18, 110);
    setLeaving(true);
    setTimeout(onDone, 420);
  };

  return (
    <div className={`splash ${leaving ? 'is-leaving' : ''}`} onPointerUp={start}>
      <SkyBackdrop />
      <div className="splash-moon" />
      <div className="splash-logo">
        <MainLogo width={Math.min(330, window.innerWidth * 0.84)} />
      </div>
      <div className="splash-cat">{cat && <img src={cat} alt="" draggable={false} />}<div className="splash-cloud"><SleepyCloud /></div></div>
      <div className="splash-foot">
        {!ready ? (
          <div className="splash-load">
            <div className="bar bar-rose">
              <i style={{ width: `${Math.max(6, progress * 100)}%` }} />
            </div>
            <span>Gathering dreams…</span>
          </div>
        ) : (
          <div className="splash-tap t-stroke">Tap to start</div>
        )}
      </div>
    </div>
  );
}
