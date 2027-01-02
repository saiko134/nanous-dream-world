/**
 * Somebody gives you a present, and Dudley brings it himself: over the jetty at
 * dusk, with the parcel in his mouth (src/scenes/delivery.ts). Three taps and
 * it is open. The coins are in the save at the last tap; whoever closes the
 * game before that finds him on his way again the next time.
 *
 * In a golden parcel there are golden pieces of the painting (GOLD_GIFT in
 * core/gifts.ts): everybody gets those, once.
 */
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import '../styles/delivery.css';
import { useNav, usePlayerLook } from '../app/nav';
import { audio } from '../core/audio/engine';
import { haptic, sfx } from '../core/feedback';
import { PICTURE_MAP, liveVolume, setOf } from '../config/album';
import { GOLD_GIFT, giftOnItsWay } from '../core/gifts';
import { giveGold } from '../core/road';
import { useGame } from '../core/store';
import { formatNumber, prefersReducedMotion } from '../core/util';
import { Delivery, type Part } from '../scenes/delivery';
import { stage, type StageHandle } from '../three/stage';
import { Btn, CountUp, coinShower } from '../ui/components';
import { confetti } from '../ui/confetti';
import { CoinIcon } from '../ui/icons';
import { Letters } from '../ui/LootReveal';

const HITS = 3;
const CALL = ['Tap the present!', 'Again!', 'One more!'];
interface Present {
  /** null: the golden one */
  id: string | null;
  gold: string[];
  coins: number;
}
function present(): Present | null {
  const s = useGame.getState();
  const own = giftOnItsWay(s.gifts);
  if (own) return { id: own.id, gold: [], coins: own.coins };
  const vol = liveVolume();
  if (!vol || s.flags[GOLD_GIFT.flag]) return null;
  const gold = giveGold(s.road, vol, GOLD_GIFT.pieces).ids;
  return { id: null, gold, coins: (GOLD_GIFT.pieces - gold.length) * GOLD_GIFT.coins };
}
type Act = Extract<Part, 'walk' | 'ready' | 'open' | 'done'>;

export default function DeliveryScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const look = usePlayerLook();
  const name = useGame((s) => s.profile?.name ?? '');
  // the one he carries stays the same, also once it is open
  const [gift] = useState(present);
  const [act, setAct] = useState<Act>('walk');
  const [hits, setHits] = useState(0);
  const [count, setCount] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const show = useRef<Delivery | null>(null);
  const handle = useRef<StageHandle | null>(null);
  const state = useRef<{ act: Act; hits: number }>({ act: 'walk', hits: 0 });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
  const go = (a: Act) => {
    state.current.act = a;
    setAct(a);
  };

  useEffect(() => {
    if (!gift) pop();
  }, [gift, pop]);

  useEffect(() => {
    if (!gift) return;
    const d = new Delivery(look, { onReady: () => go('ready') }, gift.gold);
    show.current = d;
    if (import.meta.env.DEV) Object.assign(window, { __delivery: d });
    handle.current = stage.attach(box.current!, { scene: d.scene, camera: d.camera, maxPixelRatio: 2, shadowEvery: 2, warmUp: true, heavy: true, resize: d.resize, update: d.update });
    audio.duck(0.6, 120);
    const all = timers.current;
    return () => {
      all.forEach(clearTimeout);
      stage.detach(handle.current!);
      d.dispose();
      show.current = null;
      audio.duck(1, 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gift]);
  if (!gift) return null;

  const light = (peak: number, ms: number) => {
    const top = prefersReducedMotion() ? peak * 0.35 : peak;
    flash.current?.animate?.([{ opacity: top }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
  };

  const hit = () => {
    const s = state.current;
    const d = show.current;
    if (!d) return;
    if (s.act === 'walk') return d.hurry();
    if (s.act !== 'ready' || s.hits >= HITS) return;
    const n = ++s.hits;
    setHits(n);
    sfx('chestHit', { pitch: n });
    sfx('streakStar', { pitch: 0.8 + n * 0.2 });
    haptic(n < HITS ? 'medium' : 'slam');
    d.poke();
    light(0.08 + n * 0.06, 260);
    if (n < HITS) return;
    if (gift.id) useGame.getState().openGift(gift.id);
    else useGame.getState().openGold();
    later(420, () => {
      go('open');
      d.open();
      light(0.9, 700);
      sfx('chestBoom', { pitch: 1.2 });
      haptic('slam');
      confetti(70, ['#ffd36e', '#ff8fc4', '#ffffff', '#b79bff']);
      later(480, () => setCount(gift.coins));
      later(900, () => sfx('fanfare', { pitch: 2 }));
      later(2300, () => {
        go('done');
        haptic('success');
        d.cosy();
      });
    });
  };
  const thanks = () => {
    if (!gift.coins) {
      sfx('pieceClick');
      return pop();
    }
    sfx('purchase');
    coinShower(root.current!.querySelector('.dl-sum'), 18, 0.5);
    later(620, pop);
  };
  /** straight to the page of the painting where the first one lies */
  const look2 = () => {
    sfx('pieceClick');
    pop();
    push({ kind: 'road', view: 'album', page: setOf(gift.gold[0]).id });
  };
  const tap = (e: React.PointerEvent) => {
    const h = handle.current;
    if (state.current.act !== 'ready' || !h || !show.current) return hit();
    const ndc = new THREE.Vector2();
    stage.ndc(h, e.clientX, e.clientY, ndc);
    if (show.current.hit(ndc)) hit();
  };

  return (
    <div className={`full-screen dl-screen is-${act}`} ref={root} data-noswipe="">
      <div className="dl-view" ref={box} onPointerDown={tap} />
      <div className="dl-flash" ref={flash} />
      <div className="dl-top" aria-live="polite">
        {act === 'walk' && <p className="dl-hush">Who is coming there…</p>}
        {act === 'ready' && (
          <>
            <span className="dl-tag">Special delivery</span>
            <h2 className="dl-title t-stroke">
              <Letters text={`For you, ${name}!`} />
            </h2>
          </>
        )}
        {(act === 'open' || act === 'done') && gift.gold.length > 0 && (
          <div className="dl-gold" role="status">
            <h2 className="t-stroke">{gift.gold.length > 1 ? `${gift.gold.length} golden pieces!` : 'A golden piece!'}</h2>
            <p>for your painting</p>
          </div>
        )}
        {(act === 'open' || act === 'done') && !gift.gold.length && (
          <div className="dl-sum" role="status" aria-label={`${formatNumber(gift.coins)} coins`}>
            <CoinIcon className="dl-coin" />
            <b className="t-stroke">
              <CountUp value={count} duration={1500} />
            </b>
          </div>
        )}
      </div>
      <div className="dl-foot">
        {act === 'done' && gift.gold.length > 0 && (
          <ul className="dl-names">
            {gift.gold.map((id) => (
              <li key={id}>
                <b>{PICTURE_MAP[id].name}</b>
                <small>{setOf(id).name}</small>
              </li>
            ))}
            {gift.coins > 0 && (
              <li>
                <b>+{formatNumber(gift.coins)}</b>
                <small>coins</small>
              </li>
            )}
          </ul>
        )}
        {act === 'ready' && hits < HITS && (
          // also for who plays with a keyboard
          <button className="dl-call" key={hits} onClick={hit}>
            {CALL[hits]}
          </button>
        )}
        {act === 'done' && (
          <Btn variant="gold" size="l" className="dl-thanks" onClick={thanks}>
            Thank you, Dudley!
          </Btn>
        )}
        {act === 'done' && gift.gold.length > 0 && (
          <button className="dl-look" onClick={look2}>
            See my painting
          </button>
        )}
      </div>
    </div>
  );
}
