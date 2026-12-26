/**
 * A new rank. Dudley's moon rises over the whole screen; three taps let the
 * last bit of light in, it bursts, and out of it comes the sign of the rank.
 * Then Dudley drops in, wearing what nobody can buy, with a showpiece for his
 * house and a pile of coins.
 *
 * Everything is in the save at the first tap, so nothing gets lost when
 * somebody closes the game halfway. A tap in between goes on to the next part.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import type { CatLook } from '../cat/CatRig';
import { LiveCats, type LiveCatsApi } from '../cat/LiveCats';
import { ACCESSORY_MAP, SKIN_MAP, SKIN_OCCUPIES } from '../config/cosmetics';
import { FURN_MAP } from '../config/furniture';
import { MOON_STEPS, openedFlag, type MoonStep } from '../config/moon';
import { audio } from '../core/audio/engine';
import { haptic, sfx } from '../core/feedback';
import { waitingSteps } from '../core/moon';
import { Script, Stopped } from '../core/script';
import { useGame } from '../core/store';
import { formatNumber, prefersReducedMotion } from '../core/util';
import { Btn, CatAvatar, CountUp, RarityChip } from '../ui/components';
import { confetti } from '../ui/confetti';
import { FxLayer } from '../ui/fxLayer';
import { HomePic } from '../ui/home';
import { CheckIcon, HangerIcon } from '../ui/icons';
import { SkyBackdrop } from '../ui/Logo';
import { Letters } from '../ui/LootReveal';
import { DudleyMoon, RankEmblem } from '../ui/moon';
import { CoinPile } from '../ui/pass';

const HITS = 3;
const CALL = ['Tap the moon!', 'Harder!', 'One more!'];
type Act = 'rise' | 'ready' | 'burst' | 'rank' | 'gift' | 'done';

export function MoonriseScreen() {
  const pop = useNav((s) => s.pop);
  // the one that waits when the screen opens stays, also once it has been opened
  const [step] = useState<MoonStep | null>(() => waitingSteps(useGame.getState())[0] ?? null);
  useEffect(() => {
    if (!step) pop();
  }, [step, pop]);
  return step ? <Rise step={step} onClose={pop} /> : null;
}

/** where the light breaks through, a little more with every tap */
const CRACKS = ['M60 64L74 40L70 30L82 14M60 64L38 52L30 56L12 46', 'M60 64L84 74L88 86L104 90M60 64L52 88L58 98L50 116M74 40L92 38', 'M60 64L36 76L30 90L16 94M38 52L40 34L30 22M84 74L104 66M52 88L34 104'];

function Rise({ step, onClose }: { step: MoonStep; onClose: () => void }) {
  const rank = MOON_STEPS.indexOf(step) + 1;
  const last = step.at === 100;
  const openMoon = useGame((s) => s.openMoon);
  const goHome = useNav((s) => s.goHome);
  const closeAll = useNav((s) => s.closeAll);
  const first = useRef(!MOON_STEPS.some((x) => useGame.getState().flags[openedFlag(x.at)])).current;
  const [act, setAct] = useState<Act>('rise');
  const [hits, setHits] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const shaker = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cats = useRef<LiveCatsApi | null>(null);
  const fx = useRef<FxLayer | null>(null);
  const script = useRef(new Script());
  const soft = useRef(prefersReducedMotion()).current;
  const colors = [step.colors[1], '#ffffff', step.colors[0], '#ffd35c'];

  useEffect(() => {
    const layer = new FxLayer(canvas.current!);
    fx.current = layer;
    const clock = new Script();
    script.current = clock;
    window.addEventListener('resize', layer.fit);
    let raf = 0;
    let was = performance.now();
    const beat = (now: number) => {
      clock.tick(Math.min(60, now - was));
      was = now;
      raf = requestAnimationFrame(beat);
    };
    raf = requestAnimationFrame(beat);
    sfx('orbRise', { pitch: 0, dur: 1.5, important: true });
    audio.duck(0.45, 90);
    clock
      .wait(1500)
      .then(() => {
        setAct('ready');
        sfx('chestLand', { important: true, gain: 0.6 });
        haptic('medium');
      })
      .catch(() => undefined);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', layer.fit);
      clock.stop();
      layer.dispose();
      audio.duck(1, 0);
    };
  }, []);

  const middle = useCallback((): [number, number] => {
    const a = root.current!.getBoundingClientRect();
    const b = root.current!.querySelector('.mr-spot')!.getBoundingClientRect();
    return [b.left - a.left + b.width / 2, b.top - a.top + b.height / 2];
  }, []);
  const shake = (strength: number, ms = 420) => {
    const px = soft ? strength * 0.25 : strength;
    shaker.current?.animate?.(
      [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const k = i === 6 ? 0 : px * (1 - i / 6);
        return { transform: `translate(${(i % 2 ? 1 : -1) * k}px, ${(i % 3 ? 1 : -1) * k * 0.7}px) rotate(${(i % 2 ? 1 : -1) * k * 0.04}deg)` };
      }),
      { duration: ms, easing: 'linear' },
    );
  };
  const light = (peak: number, ms: number, color = '#ffffff') => {
    if (!flash.current) return;
    const top = soft ? peak * 0.4 : peak;
    flash.current.style.background = color;
    flash.current.animate?.([{ opacity: top }, { opacity: top * 0.85, offset: 0.15 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
  };

  const perform = async () => {
    const s = script.current;
    const f = fx.current!;
    const mid = middle();
    await s.wait(430);
    // the light bursts out of it
    setAct('burst');
    sfx('chestBoom', { pitch: 1 + rank * 0.25, important: true });
    haptic('slam');
    light(1, 620, step.colors[0]);
    shake(26, 720);
    f.ring(...mid, step.colors[1], 460, 0.9, 42);
    f.ring(...mid, '#ffffff', 300, 0.6, 24);
    f.burst(...mid, { n: 70, kinds: ['spark', 'star', 'spark'], colors, speed: 1050, size: 36, life: 1.15, g: 240, from: 60 });
    await s.wait(720);
    // the sign of the rank
    sfx('drumRoll', { dur: 0.9 });
    f.rain(['star', 'glow'], colors, 2.2, { rate: 18 + rank * 4, size: 24 });
    await s.wait(620);
    setAct('rank');
    sfx('cardSlam', { pitch: rank, important: true });
    haptic('slam');
    shake(16, 460);
    light(0.5, 420);
    f.ring(...mid, step.colors[1], 330, 0.8, 30);
    f.burst(...mid, { n: 40, kinds: ['star', 'spark'], colors, speed: 700, size: 30, life: 1, g: 200, from: 90 });
    await s.wait(420);
    sfx('fanfare', { pitch: rank, important: true });
    haptic('success');
    confetti(40 + rank * 12, colors, true);
    for (let k = 0; k < 2 + rank * (last ? 2 : 1); k++) {
      const b = root.current!.getBoundingClientRect();
      const x = b.width * (0.1 + Math.random() * 0.8);
      const y = b.height * (0.08 + Math.random() * 0.4);
      const c = colors[k % colors.length];
      f.ring(x, y, c, 90, 0.5, 8);
      f.burst(x, y, { n: 20, kinds: ['spark', 'star'], colors: [c, '#ffffff'], speed: 430, size: 24, life: 0.95, g: 260, drag: 2 });
      sfx('confetti', { pitch: k });
      await s.wait(360);
    }
    await s.wait(1500);
    present();
  };

  /** Dudley, with everything that comes with it */
  const present = () => {
    script.current.stop();
    fx.current?.calm();
    setAct('gift');
    sfx('whoosh');
    window.setTimeout(() => {
      if (!root.current) return;
      setAct('done');
      sfx('coin');
      haptic('success');
      audio.duck(1, 0);
      const mid = middle();
      fx.current?.burst(...mid, { n: 30, kinds: ['star', 'spark'], colors, speed: 620, size: 28, life: 0.9, g: 220, from: 80 });
    }, 1150);
  };

  const state = useRef({ hits: 0, on: false });
  const hit = () => {
    const st = state.current;
    if (act !== 'ready' || st.hits >= HITS) return;
    if (!st.on) {
      if (!openMoon(step.at)) return onClose();
      st.on = true;
    }
    const n = ++st.hits;
    setHits(n);
    const mid = middle();
    sfx('chestHit', { pitch: n, important: true });
    sfx('streakStar', { pitch: 0.8 + n * 0.2 });
    haptic('slam');
    shake(6 + n * 5);
    light(0.1 + n * 0.08, 260, step.colors[0]);
    fx.current?.ring(...mid, step.colors[1], 150 + n * 60, 0.5, 14 + n * 6);
    fx.current?.burst(...mid, { n: 16 + n * 10, kinds: ['spark', 'star'], colors, speed: 560 + n * 130, size: 24 + n * 4, life: 0.7, g: 420, from: 60 });
    if (n === HITS)
      perform().catch((e) => {
        if (e instanceof Stopped) return;
        // whatever goes wrong on some phone: it ends with everything on the table
        console.warn('moonrise', e);
        present();
      });
  };

  const look: CatLook = step.prize.kind === 'skin' ? { skin: step.prize.id } : { skin: 'original', accessories: { [ACCESSORY_MAP[step.prize.id].slot]: step.prize.id } };
  const thing = step.prize.kind === 'skin' ? SKIN_MAP[step.prize.id] : ACCESSORY_MAP[step.prize.id];
  const inHand = act === 'gift' || act === 'done';
  return (
    <div
      ref={root}
      className={`full-screen mr-screen act-${act} hits-${hits} ${last ? 'is-last' : ''}`}
      style={{ ['--l' as string]: step.colors[0], ['--c' as string]: step.colors[1], ['--d' as string]: step.colors[2], ['--n' as string]: step.colors[3] }}
      onClick={() => (act === 'rank' ? script.current.cut() : undefined)}
      role="dialog"
      aria-label={`New rank: ${step.title}`}
    >
      <SkyBackdrop night stars={70} clouds={false} />
      <i className="mr-dawn" aria-hidden />
      <i className="mr-rays" aria-hidden />
      <div className="mr-shake" ref={shaker}>
        <header className="mr-head">
          {inHand ? (
            <>
              <RankEmblem rank={rank} size={58} />
              <span>
                <small>You are a</small>
                <b className="t-stroke">{step.title}</b>
              </span>
            </>
          ) : (
            <span className={act === 'rise' || act === 'ready' ? '' : 'is-gone'}>
              <small>{first ? 'Everything you have done so far already counts' : last ? 'The very last bit of light' : "Dudley's moon is filling up"}</small>
              <b className="t-stroke mr-at">{step.at}%</b>
            </span>
          )}
        </header>

        {!inHand && (
          <button className="mr-spot" onClick={hit} aria-label={CALL[Math.min(hits, 2)]} disabled={act !== 'ready'}>
            {(act === 'rise' || act === 'ready') && (
              <span className="mr-moon" key={hits}>
                <DudleyMoon full={Math.min(10000, step.at * 100 - 900 + hits * 300)} size={256} glow>
                  <g className="mr-cracks" fill="none" strokeLinejoin="round" strokeLinecap="round">
                    {CRACKS.slice(0, hits).map((d, i) => (
                      <g key={i}>
                        <path d={d} stroke={step.colors[1]} strokeWidth="6" opacity="0.75" />
                        <path d={d} stroke="#fff" strokeWidth="2.6" />
                      </g>
                    ))}
                  </g>
                </DudleyMoon>
              </span>
            )}
            {act === 'burst' && (
              <span className="mr-core">
                <i />
              </span>
            )}
            {act === 'rank' && (
              <span className="mr-sign">
                <RankEmblem rank={rank} size={236} />
              </span>
            )}
          </button>
        )}
        {act === 'ready' && (
          <p className="mr-call" key={hits}>
            {CALL[Math.min(hits, 2)]}
          </p>
        )}
        {act === 'rank' && (
          <div className="mr-name">
            <small>New rank</small>
            <Letters text={step.title} className="t-stroke" from={260} each={52} />
            <p>{step.line}</p>
          </div>
        )}

        {inHand && (
          <>
            <div className="mr-spot mr-stage">
              <LiveCats looks={[look]} above={70} api={cats} onTap={() => cats.current?.play(0, 'happy')} />
              <div className="mr-cat" data-cat={0}>
                <CatAvatar look={look} kind="full" size={230} ring={false} first />
              </div>
              <i className="mr-floor" aria-hidden />
            </div>
            <div className={`mr-table ${act === 'done' ? 'show' : ''}`}>
              <div className="mr-thing">
                <RarityChip rarity={thing.rarity} />
                <b className="t-stroke-s">{thing.name}</b>
                {'tagline' in thing && <small>{thing.tagline as string}</small>}
              </div>
              <div className="mr-more">
                <button
                  className="mr-gift"
                  onClick={() => {
                    sfx('open');
                    closeAll();
                    goHome(undefined, step.decor);
                  }}
                >
                  <HomePic k={`decor|${step.decor}`} size={84} />
                  <b>{FURN_MAP[step.decor].name}</b>
                  <small>Put it in his house</small>
                </button>
                <span className="mr-gift is-coins">
                  <CoinPile amount={Math.min(400, step.coins)} size={84} />
                  <b>
                    <CountUp value={act === 'done' ? step.coins : 0} duration={1300} format={(n) => `+${formatNumber(n)}`} />
                  </b>
                  <small>coins</small>
                </span>
              </div>
              <div className="mr-btns">
                <Wear step={step} onWear={() => cats.current?.play(0, 'victory')} />
                <Btn variant="cream" sound="close" onClick={onClose}>
                  {last ? 'SWEET DREAMS' : 'CONTINUE'}
                </Btn>
              </div>
            </div>
          </>
        )}
      </div>
      <canvas ref={canvas} className="mr-fx is-abs" aria-hidden />
      <div ref={flash} className="mr-flash is-abs" aria-hidden />
    </div>
  );
}

function Wear({ step, onWear }: { step: MoonStep; onWear: () => void }) {
  const { equipSkin, equipAccessory, clearNew } = useGame.getState();
  const look = usePlayerLook();
  const { prize } = step;
  const slot = prize.kind === 'accessory' ? ACCESSORY_MAP[prize.id].slot : null;
  const hidden = !!slot && !!SKIN_OCCUPIES[look.skin]?.includes(slot);
  const on = prize.kind === 'skin' ? look.skin === prize.id : look.accessories?.[slot!] === prize.id && !hidden;
  if (on)
    return (
      <span className="equipped-badge mr-on">
        <CheckIcon /> ON
      </span>
    );
  return (
    <Btn
      variant="gold"
      shine
      icon={<HangerIcon />}
      sound={null}
      onClick={() => {
        if (prize.kind === 'skin') equipSkin(prize.id);
        else {
          // an outfit that covers this spot has to go first, or nothing would show
          if (hidden) equipSkin('original');
          equipAccessory(slot!, prize.id);
        }
        clearNew(prize.id);
        sfx('equip');
        haptic('success');
        onWear();
      }}
    >
      WEAR IT
    </Btn>
  );
}
