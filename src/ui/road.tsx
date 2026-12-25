/** Parts of the Dream Road that appear in several places: paw steps, chests, album pictures, what a level did. */
import { useEffect, useState, type CSSProperties } from 'react';
import { useNav } from '../app/nav';
import { setOf, PICTURE_MAP, type AlbumSet, type Picture } from '../config/album';
import { ENERGY, passOver } from '../config/battlepass';
import { ACCESSORY_MAP } from '../config/cosmetics';
import { CHEST_LOOK } from '../config/chestLook';
import { FURN_MAP } from '../config/furniture';
import { ROAD, WEEK_GOALS, type ChestKind, type RoadItem } from '../config/road';
import { STICKER_MAP } from '../config/stickers';
import { decorRarity } from '../core/chestOrder';
import { haptic, sfx } from '../core/feedback';
import { checkImage, getImage, putImage } from '../core/imageCache';
import { bigItem, chestAt, chestsToOpen, chestsWaiting, nextWeek, roadProgress, swaps, waitingPrizes, type RoadGain } from '../core/road';
import { useGame } from '../core/store';
import { KIND_OF } from '../cat/portraits';
import { CatAvatar, burstAt } from './components';
import { HomePic } from './home';
import { CheckIcon } from './icons';
import { PieceArt } from './painting';
import { Sticker } from './stickers';

/** one paw step: what the road is measured in */
export function PawIcon({ size = 24, className, color = '#ff7fb0', edge = '#7a1f4c' }: { size?: number; className?: string; color?: string; edge?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={className} aria-hidden>
      <g fill={color} stroke={edge} strokeWidth="3.2" strokeLinejoin="round">
        <ellipse cx="9.5" cy="22" rx="5" ry="6.4" transform="rotate(-24 9.5 22)" />
        <ellipse cx="38.5" cy="22" rx="5" ry="6.4" transform="rotate(24 38.5 22)" />
        <ellipse cx="18" cy="11.5" rx="5.2" ry="7" transform="rotate(-8 18 11.5)" />
        <ellipse cx="30" cy="11.5" rx="5.2" ry="7" transform="rotate(8 30 11.5)" />
        <path d="M24 21.5C31 21.5 37.5 30.5 36.4 37C35.4 42.8 29 42.6 24 41C19 42.6 12.6 42.8 11.6 37C10.5 30.5 17 21.5 24 21.5Z" />
      </g>
      <g fill="#fff" opacity="0.6">
        <ellipse cx="19" cy="28.5" rx="3.6" ry="2.4" transform="rotate(-38 19 28.5)" />
        <circle cx="16.6" cy="8.6" r="1.5" />
        <circle cx="28.6" cy="8.6" r="1.5" />
      </g>
    </svg>
  );
}

/** A ready-made picture; drawn on the spot when the file did not arrive. */
function Pic({ k, size, className, draw, style }: { k: string; size?: number | string; className?: string; style?: CSSProperties; draw: (size: number) => Promise<string> }) {
  const [url, setUrl] = useState<string | null>(() => getImage(k) ?? null);
  useEffect(() => {
    let alive = true;
    const make = () =>
      void draw(256).then((made) => {
        putImage(k, made);
        if (alive) setUrl(made);
      });
    const hit = getImage(k);
    if (hit) {
      setUrl(hit);
      checkImage(hit, k, make);
    } else make();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);
  const box = { width: size, height: size, ...style };
  return url ? <img src={url} className={className} style={box} alt="" draggable={false} decoding="async" /> : <span className={className} style={{ ...box, display: 'inline-block' }} />;
}
export const ChestPic = ({ kind, open, ...p }: { kind: ChestKind; open?: boolean; size?: number | string; className?: string }) => {
  const name = open ? `${kind}-open` : kind;
  return <Pic k={`chest|${name}`} {...p} draw={(s) => import('../scenes/chestPics').then((m) => m.chestPic(name, s))} />;
};
export const AlbumPic = ({ id, ...p }: { id: string; size?: number | string; className?: string }) => (
  <Pic k={`album|${id}`} {...p} draw={(s) => import('../games/dreamrooms/itemThumbs').then((m) => m.itemThumb(PICTURE_MAP[id].kind, PICTURE_MAP[id].v, s))} />
);

export const setStyle = (s: AlbumSet) => ({ '--pc': s.color, '--pd': s.deep, '--s0': s.sky[0], '--s1': s.sky[1] }) as CSSProperties;

/** A piece of the painting on a card, as it lies on the table after a chest. */
export const PieceCard = ({ p, tag }: { p: Picture; tag?: React.ReactNode }) => (
  <span className={`pic-card ${p.gold ? 'is-gold' : ''}`} style={setStyle(setOf(p.id))}>
    <span className="pic-art">
      <PieceArt id={p.id} size={92} />
      {p.gold && <i className="pic-shine" />}
    </span>
    <small>{p.name}</small>
    {tag}
  </span>
);

/* ---------------- items of the big chests ---------------- */

const facts = (r: RoadItem) =>
  r.kind === 'accessory' ? ACCESSORY_MAP[r.id] : r.kind === 'sticker' ? STICKER_MAP[r.id] : { name: FURN_MAP[r.id]?.name ?? 'A surprise', tagline: "For Dudley's house", rarity: decorRarity(r.id) };
export const itemName = (r: RoadItem) => facts(r).name;
export const itemLine = (r: RoadItem) => facts(r).tagline;
export const itemRarity = (r: RoadItem) => facts(r).rarity;
/** What is in a big chest nobody tells: a night full of stars with a question mark. */
export const Secret = ({ size, className = '' }: { size: number; className?: string }) => (
  <span className={`secret ${className}`} style={{ width: size, height: size, fontSize: size }} aria-hidden>
    <i className="sc-swirl" />
    <b>?</b>
    <i className="sc-star s1" />
    <i className="sc-star s2" />
    <i className="sc-star s3" />
  </span>
);
export function ItemArt({ item, size }: { item: RoadItem; size: number }) {
  if (item.kind === 'sticker') return <Sticker id={item.id} size={size} />;
  if (item.kind === 'decor') return <HomePic k={`decor|${item.id}`} size={size} />;
  const { slot } = ACCESSORY_MAP[item.id];
  return <CatAvatar look={{ skin: 'original', accessories: { [slot]: item.id } }} size={size} kind={KIND_OF[slot]} ring={false} />;
}

/* ---------------- the week ---------------- */

/** "4d 3h" until Monday */
export function useWeekLeft(): string {
  const read = () => {
    const ms = nextWeek() - Date.now();
    const d = Math.floor(ms / 86400_000);
    const h = Math.floor((ms % 86400_000) / 3600_000);
    return d ? `${d}d ${h}h` : `${h}h ${String(Math.floor((ms % 3600_000) / 60_000)).padStart(2, '0')}m`;
  };
  const [left, setLeft] = useState(read);
  useEffect(() => {
    const t = setInterval(() => setLeft(read()), 20_000);
    return () => clearInterval(t);
  }, []);
  return left;
}
/** how full the bar of the week is: its three chests stand at a third, two thirds and the end */
export function weekPart(steps: number): number {
  let before = 0;
  for (let i = 0; i < WEEK_GOALS.length; i++) {
    if (steps < WEEK_GOALS[i]) return (i + (steps - before) / (WEEK_GOALS[i] - before)) / WEEK_GOALS.length;
    before = WEEK_GOALS[i];
  }
  return 1;
}

/* ---------------- on the front page ---------------- */

/** The road on the front page: how far you are, what is next and what waits. */
export function RoadBanner() {
  const push = useNav((s) => s.push);
  const road = useGame((s) => s.road);
  const p = roadProgress(road.steps);
  const open = chestsToOpen(road);
  const prize = waitingPrizes(road)[0];
  const picks = swaps(road);
  const pick = picks.common + picks.gold;
  const big = Math.ceil(p.next / 5) * 5;
  const item = bigItem(big);
  const wait = chestsWaiting(road);
  return (
    <button
      className={`road-banner ${open || prize ? 'is-ready' : ''}`}
      onClick={() => {
        sfx('open');
        haptic('soft');
        push(open ? { kind: 'road', open: wait[0].from } : prize ? { kind: 'road', page: prize.id } : { kind: 'road', view: pick ? 'album' : 'road' });
      }}
      aria-label={`${ROAD.name}: ${open ? `${open} chests to open` : `${p.need - p.have} steps to chest ${p.next}`}`}
    >
      <span className="rb-sky" aria-hidden>
        <i className="rb-hill h1" />
        <i className="rb-hill h2" />
        <i className="rb-path" />
      </span>
      <ChestPic kind={wait[0]?.kind ?? (p.next % 5 ? 'small' : 'big')} size={74} className="rb-chest" />
      <span className="rb-text">
        <b className="t-stroke-s">{ROAD.name}</b>
        <span className="rb-line">
          <PawIcon size={17} />
          {open ? (
            <b>{open === 1 ? 'A chest is waiting for you!' : `${open} chests are waiting!`}</b>
          ) : prize ? (
            <>
              Page full: <b>{prize.name}</b>
            </>
          ) : pick ? (
            <>
              You may <b>pick {pick === 1 ? 'a piece' : `${pick} pieces`}!</b>
            </>
          ) : (
            <>
              Chest {p.next} <b>{p.need - p.have} steps</b>
            </>
          )}
        </span>
        <span className="rb-bar">
          <i style={{ width: `${Math.max(4, p.part * 100)}%` }} />
        </span>
      </span>
      {(open > 0 || prize) && <span className="rb-open">{open ? 'OPEN' : 'CLAIM'}</span>}
      {item && !open && !prize && (
        <span className="rb-prize" aria-hidden>
          <Secret size={50} />
          <small>{big === p.next ? 'next!' : `in ${big - chestAt(road.steps)}`}</small>
        </span>
      )}
    </button>
  );
}

/** Next to Dudley on the front page, for as long as there is something in it. */
export function HubChest() {
  const push = useNav((s) => s.push);
  const road = useGame((s) => s.road);
  const list = chestsWaiting(road);
  if (!list.length) return null;
  return (
    <button
      className="hub-chest"
      onClick={() => {
        sfx('open');
        haptic('medium');
        push({ kind: 'road', open: list[0].from });
      }}
      aria-label={list.length === 1 ? 'Open the chest that waits' : `Open the ${list.length} chests that wait`}
    >
      <i />
      <ChestPic kind={list[0].kind} size="100%" />
      {list.length > 1 && <em>{list.length}</em>}
      <small>OPEN</small>
    </button>
  );
}

/* ---------------- after a level ---------------- */

/** What this level did for the road: a few steps, sometimes a chest. */
export function RoadGainRow({ gain, show, onOpen }: { gain: RoadGain; show: boolean; onOpen: () => void }) {
  const push = useNav((s) => s.push);
  const [news] = useState(() => (passOver() ? useGame.getState().road.news : []));
  const clear = useGame((s) => s.clearRoadNews);
  useEffect(() => clear(), [clear]);
  const from = roadProgress(gain.before);
  const to = roadProgress(gain.after);
  const got = gain.chests > 0 || gain.gifts > 0;
  // chests from before count as well: they are still closed
  const wait = useGame((s) => s.road);
  const list = chestsWaiting(wait);
  const older = !got && list.length > 0;
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!show) return;
    const timers = [setTimeout(() => setPhase(1), 420)];
    if (got)
      timers.push(
        setTimeout(() => {
          setPhase(2);
          sfx('chestHop');
          haptic('success');
          burstAt(document.querySelector('.rs-road .rs-rchest'), 14, 70);
        }, 1250),
      );
    return () => timers.forEach(clearTimeout);
  }, [show, got]);
  const steps = gain.after - gain.before;
  if (!steps) return null;
  const part = phase === 0 ? from.part : gain.chests && phase === 1 ? 1 : to.part;
  const kind: ChestKind = gain.chests
    ? Array.from({ length: gain.chests }, (_, i) => from.next + i).some((n) => n % 5 === 0)
      ? 'big'
      : 'small'
    : gain.gifts
      ? 'week1'
      : to.next % 5
        ? 'small'
        : 'big';
  return (
    <button
      className={`rs-road ${show ? 'show' : ''} ${phase === 2 || (older && phase === 1) ? 'is-up' : ''}`}
      onClick={() => {
        sfx('open');
        push({ kind: 'road', open: list[0]?.from });
        onOpen();
      }}
      aria-label={`${steps} steps on the ${ROAD.name}`}
    >
      <ChestPic kind={kind} size={44} className="rs-rchest" />
      <span className="rs-pmid">
        <span className="rs-pline">
          <b>
            +{steps} <PawIcon size={15} />
          </b>
          <small>
            {list.length > 1 && phase
              ? `${list.length} chests to open!`
              : older && phase
                ? 'A chest is waiting!'
                : phase === 2
                  ? gain.chests
                    ? 'A chest for you!'
                    : 'Chest of the week!'
                  : `to chest ${phase === 0 || gain.chests ? from.next : to.next}`}
          </small>
        </span>
        <span className="rs-pbar">
          <i key={phase === 2 && gain.chests ? 'b' : 'a'} style={{ width: `${Math.max(3, part * 100)}%` }} />
        </span>
        {news.map((n) => (
          <span key={n} className="rs-pnews">
            <CheckIcon /> {n} <b>+{ENERGY.mission}</b>
          </span>
        ))}
      </span>
      {(phase === 2 || (older && phase === 1)) && <em>OPEN</em>}
    </button>
  );
}

/** the colour of a chest: its light and the sky behind it */
export const chestTint = (k: ChestKind) => CHEST_LOOK[k];
