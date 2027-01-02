/**
 * Decorate your own podium block. Tap a sticker to put it on the front, drag
 * it, and size or turn it with the round handle or with two fingers. Every
 * change is kept at once; there is nothing to save.
 */
import { useEffect, useRef, useState } from 'react';
import { TAB, useNav, usePlayerLook } from '../app/nav';
import { totalTrophies, useGame } from '../core/store';
import { MAX_PLACED, STICKERS, STICKER_MAP, STICKER_SHARE, STICKER_SIZE, type PlacedSticker, type StickerId } from '../config/stickers';
import { RARITIES } from '../config/cosmetics';
import { sfx, haptic } from '../core/feedback';
import { Btn, CatAvatar } from '../ui/components';
import { BackIcon, CloseIcon, RestartIcon, TabShopIcon } from '../ui/icons';
import { SkyBackdrop } from '../ui/Logo';
import { PodiumBlock } from '../ui/PodiumBlock';
import { MoonValue } from '../ui/moon';
import { useMoon } from '../core/moon';
import { EnergyIcon } from '../ui/pass';
import { MOON_ON } from '../config/seasons';
import { ChestPic } from '../ui/road';
import { Sticker } from '../ui/stickers';
import { useSeason } from '../ui/useSeason';

/** how many are still to be had: in the pass, on the road, in the shop */
const missing = (owned: readonly string[], where: 'pass' | 'road' | 'shop') => STICKERS.filter((x) => x.from === (where === 'pass' ? (MOON_ON ? 'london' : undefined) : where) && !owned.includes(x.id)).length;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** straight and quarter turns pull a little, so level is easy to hit */
const snap = (deg: number) => {
  let d = ((((deg + 180) % 360) + 360) % 360) - 180;
  for (const q of [-180, -90, 0, 90, 180]) if (Math.abs(d - q) < 5) d = q;
  return d;
};

interface Gesture {
  mode: 'move' | 'turn' | 'pinch';
  from: PlacedSticker;
  /** where the finger was, or for two: distance and angle between them */
  x: number;
  y: number;
  dist: number;
  angle: number;
}

export function PodiumEditor() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const overlays = useNav((s) => s.overlays);
  const look = usePlayerLook();
  const name = useGame((s) => s.profile?.name ?? '');
  const score = useGame((s) => totalTrophies(s));
  const { full } = useMoon();
  const owned = useGame((s) => s.ownedStickers);
  const newItems = useGame((s) => s.newItems);
  const setPodium = useGame((s) => s.setPodium);
  const clearNew = useGame((s) => s.clearNew);
  const [list, setList] = useState<PlacedSticker[]>(() => useGame.getState().podium);
  const [sel, setSel] = useState(-1);
  const [fresh, setFresh] = useState(-1);
  const face = useRef<HTMLDivElement>(null);
  const live = useRef(list);
  live.current = list;
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);

  // the "new" marks have done their work once this screen has been open
  const seen = useRef(newItems);
  useEffect(() => {
    for (const id of owned) if (useGame.getState().newItems.includes(id)) clearNew(id);
  }, [owned, clearNew]);

  const keep = (next: PlacedSticker[]) => {
    setList(next);
    setPodium(next);
  };

  const add = (s: StickerId) => {
    if (list.length >= MAX_PLACED) {
      sfx('error');
      haptic('medium');
      setSel(-1);
      return;
    }
    sfx('select', { pitch: 1 + list.length * 0.07 });
    haptic('medium');
    // each new one lands a bit further on, never exactly on the last
    const spots = [[50, 50], [24, 32], [76, 32], [26, 74], [74, 74], [50, 20]];
    const [x, y] = spots[list.length % spots.length];
    keep([...list, { s, x, y, r: [-8, 10, -6, 12, -10, 5][list.length % 6], z: STICKER_SIZE.start }]);
    setSel(list.length);
    setFresh(list.length);
  };
  const remove = () => {
    sfx('close');
    haptic('soft');
    keep(list.filter((_, i) => i !== sel));
    setSel(-1);
    setFresh(-1);
  };

  /* ---- fingers ---- */
  const change = (i: number, p: Partial<PlacedSticker>) => {
    const next = live.current.map((o, k) => (k === i ? { ...o, ...p } : o));
    live.current = next;
    setList(next);
  };
  const begin = (mode: Gesture['mode'], i: number) => {
    const [a, b] = [...fingers.current.values()];
    const box = face.current!.getBoundingClientRect();
    const o = live.current[i];
    // turning by the handle measures from the middle of the sticker
    const p = mode === 'turn' ? { x: box.left + (o.x / 100) * box.width, y: box.top + (o.y / 100) * box.height } : a;
    const q = mode === 'turn' ? a : (b ?? a);
    gesture.current = { mode, from: o, x: b ? (a.x + b.x) / 2 : a.x, y: b ? (a.y + b.y) / 2 : a.y, dist: Math.max(12, Math.hypot(q.x - p.x, q.y - p.y)), angle: Math.atan2(q.y - p.y, q.x - p.x) };
  };
  const down = (e: React.PointerEvent) => {
    const el = e.target as HTMLElement;
    if (el.closest('.pe-remove')) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* the finger is gone already */
    }
    if (fingers.current.size === 2 && sel >= 0) return begin('pinch', sel);
    if (fingers.current.size > 1) return;
    if (el.closest('.pe-handle') && sel >= 0) return begin('turn', sel);
    const hit = el.closest<HTMLElement>('[data-i]');
    if (!hit) {
      // next to a chosen sticker you still move that one; elsewhere you let go of it
      if (el.closest('.pe-frame') && sel >= 0) begin('move', sel);
      else setSel(-1);
      return;
    }
    // the sticker you touch comes to the front
    const i = Number(hit.dataset.i);
    const next = [...live.current.filter((_, k) => k !== i), live.current[i]];
    live.current = next;
    setList(next);
    setFresh(-1);
    if (sel !== i) sfx('tap', { pitch: 1.2 });
    haptic('light');
    setSel(next.length - 1);
    begin('move', next.length - 1);
  };
  const move = (e: React.PointerEvent) => {
    if (!fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g || sel < 0) return;
    const box = face.current!.getBoundingClientRect();
    const [a, b] = [...fingers.current.values()];
    const at = b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a;
    const out: Partial<PlacedSticker> = {};
    if (g.mode !== 'turn') {
      out.x = clamp(g.from.x + ((at.x - g.x) / box.width) * 100, 0, 100);
      out.y = clamp(g.from.y + ((at.y - g.y) / box.height) * 100, 0, 100);
    }
    if (g.mode !== 'move') {
      const p = g.mode === 'turn' ? { x: box.left + (g.from.x / 100) * box.width, y: box.top + (g.from.y / 100) * box.height } : a;
      const q = g.mode === 'turn' ? a : (b ?? a);
      out.z = clamp((g.from.z * Math.hypot(q.x - p.x, q.y - p.y)) / g.dist, STICKER_SIZE.min, STICKER_SIZE.max);
      out.r = snap(g.from.r + ((Math.atan2(q.y - p.y, q.x - p.x) - g.angle) * 180) / Math.PI);
    }
    change(sel, out);
  };
  const up = (e: React.PointerEvent) => {
    if (!fingers.current.delete(e.pointerId)) return;
    if (fingers.current.size === 1 && sel >= 0) return begin('move', sel);
    if (fingers.current.size) return;
    if (gesture.current) setPodium(live.current);
    gesture.current = null;
  };

  const { over } = useSeason();
  const chosen = list[sel];
  const toPass = () => {
    // opened from the pass itself: simply go back to it
    if (overlays[overlays.length - 2]?.kind === 'battlepass') pop();
    else push({ kind: 'battlepass' });
  };
  const toShop = () => {
    const n = useNav.getState();
    n.closeAll();
    n.setTab(TAB.shop);
  };
  const toRoad = () => {
    if (overlays[overlays.length - 2]?.kind === 'road') pop();
    else push({ kind: 'road' });
  };

  return (
    <div className="full-screen pe-screen">
      <SkyBackdrop night stars={34} clouds={false} />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">My podium</h1>
        <Btn
          round
          variant="lav"
          icon={<RestartIcon />}
          sound="close"
          disabled={!list.length}
          ariaLabel="Take all stickers off"
          onClick={() => {
            keep([]);
            setSel(-1);
          }}
        />
      </header>

      <div className="pe-work" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <i className="pe-rays" />
        <div className="pe-podium">
          <div className="podium-cat">
            <CatAvatar look={look} kind="full" size={150} ring={false} />
          </div>
          <div className="podium-name">
            <b>{name}</b>
          </div>
          <PodiumBlock place={1} score={score} value={MOON_ON ? <MoonValue full={full} /> : undefined} stickers={[]} faceRef={face} className="is-editing">
            <span className="sticker-layer">
              {list.map((p, i) => (
                <span
                  key={i}
                  data-i={i}
                  className={`placed ${fresh === i ? 'is-fresh' : ''}`}
                  style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${STICKER_SHARE * p.z}%`, transform: `translate(-50%, -50%) rotate(${p.r}deg)` }}
                >
                  <Sticker id={p.s} />
                </span>
              ))}
            </span>
          </PodiumBlock>
          {chosen && (
            <Frame p={chosen} face={face.current}>
              <button className="pe-remove" onClick={remove} aria-label={`Take off ${STICKER_MAP[chosen.s].name}`}>
                <CloseIcon />
              </button>
              <i className="pe-handle" />
            </Frame>
          )}
        </div>
      </div>

      <div className="pe-tray">
        <div className="pe-trayhead">
          <b>My stickers</b>
          <span className={list.length >= MAX_PLACED ? 'is-full' : ''}>
            {list.length}/{MAX_PLACED} on the block
          </span>
        </div>
        {owned.length ? (
          <div className="pe-stickers h-scroll hidden-scroll">
            {owned.map((id) => {
              const c = RARITIES[STICKER_MAP[id].rarity];
              return (
                <button key={id} className="pe-sticker" style={{ ['--rc' as string]: c.color, ['--rd' as string]: c.deep }} onClick={() => add(id)} aria-label={`Put on ${STICKER_MAP[id].name}`}>
                  <Sticker id={id} size={66} />
                  {seen.current.includes(id) && <span className="it-new">NEW</span>}
                </button>
              );
            })}
            {missing(owned, 'pass') > 0 && !over && (
              <button className="pe-more" onClick={() => (sfx('open'), toPass())}>
                <EnergyIcon size={30} />
                <span>
                  {missing(owned, 'pass')} more
                  <br />
                  in the pass
                </span>
              </button>
            )}
            {missing(owned, 'road') > 0 && (
              <button className="pe-more is-road" onClick={() => (sfx('open'), toRoad())}>
                <ChestPic kind="big" size={36} />
                <span>
                  {missing(owned, 'road')} more
                  <br />
                  on the road
                </span>
              </button>
            )}
            {missing(owned, 'shop') > 0 && (
              <button className="pe-more is-shop" onClick={() => (sfx('open'), toShop())}>
                <TabShopIcon size={32} />
                <span>
                  {missing(owned, 'shop')} more
                  <br />
                  in the shop
                </span>
              </button>
            )}
          </div>
        ) : (
          <div className="pe-empty">
            <span className="pe-ghosts">
              {(['portal', 'kaboom', 'badFish'] as StickerId[]).map((id) => (
                <Sticker key={id} id={id} size={58} />
              ))}
            </span>
            <p>{over ? 'Stickers come out of the big chests on the Dream Road.' : 'Your first sticker is waiting on tier 1 of the free pass.'}</p>
            <Btn variant={over ? 'gold' : 'mint'} size="s" icon={over ? <ChestPic kind="big" size={26} /> : <EnergyIcon size={22} />} sound="open" onClick={over ? toRoad : toPass}>
              {over ? 'To the Dream Road' : 'Open the pass'}
            </Btn>
          </div>
        )}
        <p className="pe-tip">{chosen ? 'Drag to move. Pull the round handle to turn and size it.' : list.length ? 'Tap a sticker on the block to change it. Everybody on the leaderboard sees your podium.' : owned.length ? 'Tap a sticker to put it on your block. Everybody on the leaderboard sees your podium.' : ''}</p>
      </div>
    </div>
  );
}

/** the dashed frame lies over the block, so its buttons are never cut off by the edge */
function Frame({ p, face, children }: { p: PlacedSticker; face: HTMLDivElement | null; children: React.ReactNode }) {
  if (!face) return null;
  const host = face.closest('.pe-podium') as HTMLElement;
  const a = host.getBoundingClientRect();
  const b = face.getBoundingClientRect();
  const w = Math.max(66, (STICKER_SHARE * p.z * b.width) / 100);
  return (
    <span className="pe-frame" style={{ left: b.left - a.left + (p.x / 100) * b.width, top: b.top - a.top + (p.y / 100) * b.height, width: w, height: w, transform: `translate(-50%, -50%) rotate(${p.r}deg)`, ['--back' as string]: `${-p.r}deg` }}>
      {children}
    </span>
  );
}
