/**
 * The start screen since London 2027: a live dream (scenes/dreamSky.ts) with
 * the logo in front of it. Loading fills the moon, a finger spins the bubbles,
 * and a tap flies Dudley through the moon into the main menu.
 */
import { useEffect, useRef, useState } from 'react';
import { audio } from '../core/audio/engine';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { prefersReducedMotion, wait } from '../core/util';
import { dreamSky, FLIGHT, type DreamSky } from '../scenes/dreamSky';
import { stage, type StageHandle } from '../three/stage';
import { sparkleBurst } from '../ui/components';
import { MainLogo } from '../ui/Logo';
import { loadingSteps } from './Splash';

/** a finger that moved less than this (in pixels) tapped */
const TAP = 12;

function greeting(name: string | undefined): string {
  if (!name) return 'Your dream is ready';
  const h = new Date().getHours();
  return `${h < 5 ? 'Sweet dreams' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, ${name}`;
}

/** The light of the moon over everything: it hides the change to the main menu, and melts away when that is there. */
function moonlight(): { done: () => void } {
  const el = document.createElement('div');
  el.className = 'dream-light';
  document.body.appendChild(el);
  return {
    done() {
      // first the menu, then the light goes
      const go = () => {
        el.classList.add('is-going');
        setTimeout(() => el.remove(), 800);
      };
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 60)));
    },
  };
}

export function DreamSplash({ onDone }: { onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const sky = useRef<DreamSky | null>(null);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [name] = useState(() => useGame.getState().profile?.name);

  useEffect(() => {
    let alive = true;
    let handle: StageHandle | undefined;
    let seen: () => void = () => {};
    const first = new Promise<void>((r) => (seen = r));
    (async () => {
      // the sky and the letters first: those are there at once
      await wait(40);
      if (!alive) return;
      try {
        const s = useGame.getState();
        const d = (sky.current = dreamSky({ skin: s.equippedSkin, accessories: s.equipped }));
        if (import.meta.env.DEV) Object.assign(window, { __sky: d });
        let begun = false;
        handle = stage.attach(box.current!, {
          scene: d.scene,
          camera: d.camera,
          // (soft clouds and light: nobody can count the dots, and a phone has a third less to paint)
          maxPixelRatio: 1.65,
          shadowEvery: 3,
          // it is only here for a moment: what a phone can do is measured in the menu and the games
          heavy: true,
          warmUp: true,
          resize: d.resize,
          update: (dt, t) => {
            if (!begun) {
              begun = true;
              setShown(true);
              seen();
            }
            d.update(dt, t);
          },
        });
      } catch (e) {
        // no 3D: the letters and the sky are enough to begin with
        console.warn('start screen without 3D', e);
        seen();
      }
      const steps = loadingSteps();
      for (let i = 0; i < steps.length; i++) {
        await wait(30);
        if (!alive) return;
        try {
          await steps[i]();
        } catch {
          /* a missing portrait must never block the game */
        }
        sky.current?.load((i + 1) / steps.length);
      }
      await Promise.race([first, wait(1800)]);
      // the moon is seen filling up, also on a quick phone
      await wait(420);
      if (!alive) return;
      sky.current?.wake();
      setReady(true);
    })();
    return () => {
      alive = false;
      if (handle) stage.detach(handle);
      // the menu uses the same shaders: they stay until it has them
      const d = sky.current;
      sky.current = null;
      if (d) setTimeout(() => d.dispose(), 5000);
    };
  }, []);

  // a tap begins, a drag plays
  const drag = useRef({ down: false, x: 0, y: 0, far: 0, tick: 0 });
  const at = (e: React.PointerEvent) => [(e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2] as const;
  const down = (e: React.PointerEvent) => {
    drag.current = { down: true, x: e.clientX, y: e.clientY, far: 0, tick: 0 };
    sky.current?.touch(...at(e), 0);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down) {
      sky.current?.touch(...at(e), 0);
      return;
    }
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    d.far += Math.hypot(dx, dy);
    if (d.far < TAP || !ready || leaving) return;
    // (never exactly 0: a finger that goes straight up leaves stardust as well)
    sky.current?.touch(...at(e), dx / window.innerWidth || 1e-6);
    d.tick += Math.abs(dx);
    if (d.tick > 46) {
      d.tick = 0;
      haptic('light');
      sfx('glint', { pitch: Math.round((e.clientX / window.innerWidth) * 8), gain: 0.5 });
    }
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down) return;
    d.down = false;
    if (!ready || leaving) return;
    audio.unlock();
    if (d.far >= TAP) return;
    audio.play('open');
    audio.play('djWhee');
    audio.setTheme('hub');
    haptic('medium');
    sparkleBurst(e.clientX, e.clientY, 18, 110);
    setLeaving(true);
    sky.current?.leave();
    const flight = prefersReducedMotion() || !sky.current ? 0.3 : FLIGHT;
    setTimeout(() => {
      const light = moonlight();
      setTimeout(() => {
        onDone();
        light.done();
      }, 210);
    }, flight * 1000 - 190);
  };

  return (
    <div className={`dream-start ${ready ? 'is-ready' : ''} ${leaving ? 'is-leaving' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => (drag.current.down = false)}>
      <div ref={box} className={`ds-sky ${shown ? 'is-on' : ''}`} />
      <div className="ds-logo">
        <i className="ds-glow" />
        <MainLogo width={Math.min(340, window.innerWidth * 0.86, window.innerHeight * 0.4)} />
      </div>
      <div className="ds-foot">
        {ready ? (
          <>
            <p className="ds-hello">{greeting(name)}</p>
            <div className="ds-tap">
              <i className="ds-ring" />
              <i className="ds-ring" />
              <b>Tap to start</b>
            </div>
            <p className="ds-hint">
              <svg viewBox="0 0 34 14" width="34" height="14" aria-hidden>
                <path d="M9 2 3 7l6 5M25 2l6 5-6 5M4 7h26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Swipe to spin the bubbles
            </p>
          </>
        ) : (
          <p className="ds-load">
            Gathering dreams
            <i />
            <i />
            <i />
          </p>
        )}
      </div>
    </div>
  );
}
