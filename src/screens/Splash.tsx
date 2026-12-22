/** Animated splash: logo, sleepy cat, loading ribbon, then "Tap to start" (unlocks audio). */
import { useEffect, useState } from 'react';
import { MainLogo, SkyBackdrop } from '../ui/Logo';
import { catPortrait } from '../cat/portraits';
import { audio } from '../core/audio/engine';
import { haptic } from '../core/feedback';
import { useGame } from '../core/store';
import { sparkleBurst } from '../ui/components';
import { wait } from '../core/util';
import { imagesReady } from '../core/imageCache';

/** A puffy cartoon cloud for the cat to nap on: round puffs, flat-ish bottom, lilac underside. */
const PUFFS: [number, number, number][] = [
  [62, 88, 30],
  [118, 70, 48],
  [192, 58, 58],
  [268, 68, 50],
  [330, 86, 32],
  [100, 96, 22],
  [300, 96, 22],
];
function SplashCloud() {
  const shape = (
    <>
      {PUFFS.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} />
      ))}
      <rect x={40} y={84} width={320} height={34} rx={17} />
    </>
  );
  return (
    <svg viewBox="0 0 400 128" preserveAspectRatio="xMidYMax meet" aria-hidden>
      <defs>
        <linearGradient id="splash-cloud-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.35" stopColor="#ffffff" />
          <stop offset="1" stopColor="#f3e9ff" />
        </linearGradient>
        <clipPath id="splash-cloud-clip">{shape}</clipPath>
        <filter id="splash-cloud-blur" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <g fill="#e0d0fc" transform="translate(0 7)">{shape}</g>
      <g fill="url(#splash-cloud-g)">{shape}</g>
      {/* where the cat's paws press into the fluff */}
      <g clipPath="url(#splash-cloud-clip)">
        <ellipse cx={196} cy={10} rx={74} ry={12} fill="#c4aef0" opacity={0.55} filter="url(#splash-cloud-blur)" />
      </g>
      <ellipse cx={112} cy={34} rx={18} ry={6} fill="#fff" opacity={0.95} />
      <ellipse cx={272} cy={32} rx={16} ry={5} fill="#fff" opacity={0.9} />
    </svg>
  );
}

export function Splash({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [cat, setCat] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const s = useGame.getState();
      const look = { skin: s.equippedSkin, accessories: s.equipped };
      const steps: (() => unknown)[] = [
        () => Promise.all([document.fonts?.ready, imagesReady]),
        () => setCat(catPortrait({ skin: 'original' }, 'loaf', 384)),
        () => catPortrait(look, 'head', 128),
        () => catPortrait(look, 'full', 256),
        // the three on the banner of the pass
        () => catPortrait({ skin: 'drDuddley' }, 'full', 256),
        () => catPortrait({ skin: 'crimsonHex' }, 'full', 128),
        () => catPortrait({ skin: 'pantherPrincess' }, 'full', 128),
      ];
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
      <div className="splash-cat">{cat && <img src={cat} alt="" draggable={false} />}<div className="splash-cloud"><SplashCloud /></div></div>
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
