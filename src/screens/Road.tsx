/**
 * The Dream Road. Three views: the road itself (it goes on for as long as you
 * scroll), the picture album, and today's missions. Chests open on their own
 * stage on top of it.
 */
import { memo, startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNav, usePlayerLook } from '../app/nav';
import { SET_MAP, VOLUMES, liveVolume, panelsOf, piecesOf, prizeName, prizeRarity, wallVolume, type AlbumSet, type Picture, type Volume } from '../config/album';
import { seasonNow } from '../config/seasons';
import { dayKey } from '../config/battlepass';
import { RARITIES } from '../config/cosmetics';
import { PAINTED } from '../config/furniture';
import { ROOMS } from '../config/home';
import { BIG_EVERY, CHESTS, DOUBLE_COINS, GOLD_SWAP, JACKPOT, ROAD, SWAP, WEEK_CHESTS, WEEK_GOALS, isBig, type ChestKind } from '../config/road';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { haptic, sfx } from '../core/feedback';
import { albumOf, bigItem, canSwap, chestAt, chestTotal, countIn, followed, isDone, isFull, itemFor, roadProgress, swapCost, swaps, waitingChests, waitingPrizes, weekOf } from '../core/road';
import { useGame } from '../core/store';
import { HomePic } from '../ui/home';
import { Btn, CatAvatar, CoinPill, Modal, RarityChip, burstAt } from '../ui/components';
import { confetti } from '../ui/confetti';
import { useCountdown } from '../ui/useSeason';
import { BackIcon, CheckIcon, ClockIcon, HangerIcon, LockIcon, PlayIcon } from '../ui/icons';
import { PageArt, PaintingArt, PieceArt } from '../ui/painting';
import { AlbumPic, ChestPic, ItemArt, PawIcon, Secret, itemLine, itemName, itemRarity, setStyle, useWeekLeft, weekPart } from '../ui/road';
import { Missions } from './BattlePass';
import { ChestOpening } from './ChestOpening';

type View = 'road' | 'album' | 'missions';

export function RoadScreen({ view: start = 'road', page: first, open }: { view?: View; page?: string; open?: 'road' | 'week' }) {
  const pop = useNav((s) => s.pop);
  const onTop = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'road');
  const road = useGame((s) => s.road);
  const coins = useGame((s) => s.coins);
  const [view, setView] = useState<View>(first ? 'album' : start);
  const [page, setPage] = useState<string | null>(first ?? null);
  const [opening, setOpening] = useState<'road' | 'week' | null>(open ?? null);
  const prizes = waitingPrizes(road).length;
  const free = swaps(road);
  const done = road.day.date === dayKey() ? road.day.done.length : 0;
  const wall = piecesOf(wallVolume());
  const tab = (v: View) => {
    sfx('tab');
    setView(v);
  };
  if (page) return <PageView set={SET_MAP[page]} live={onTop} onBack={() => setPage(null)} onPage={setPage} />;
  return (
    <div className={`full-screen rd-screen is-${view}`}>
      <header className="screen-head rd-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">{ROAD.name}</h1>
        <CoinPill value={coins} />
      </header>
      <div className="chip-tabs rd-tabs">
        <button className={view === 'road' ? 'on' : ''} onClick={() => tab('road')}>
          Road
        </button>
        <button className={view === 'album' ? 'on' : ''} onClick={() => tab('album')}>
          Album {wall.filter((p) => road.pics.includes(p.id)).length}/{wall.length}
          {(prizes > 0 || free.common + free.gold > 0) && <i className="tab-dot" />}
        </button>
        <button className={view === 'missions' ? 'on' : ''} onClick={() => tab('missions')}>
          Missions {done}/3
        </button>
      </div>
      {view === 'road' && <RoadView onOpen={setOpening} />}
      {view === 'album' && <AlbumView onPage={setPage} />}
      {view === 'missions' && (
        <div className="rd-missions">
          <div className="rd-mcard">
            <h2 className="t-stroke-s">Today</h2>
            <p>Three small jobs a day. Each one takes you 120 steps further.</p>
            <Missions day={road.day} unit={<PawIcon size={19} />} word="steps" />
          </div>
          <WeekCard onOpen={() => setOpening('week')} big />
          <ul className="rd-how">
            <li>
              <PawIcon size={30} />
              <span>
                <b>Every game</b> takes you a few steps further.
              </span>
            </li>
            <li>
              <ChestPic kind="big" size={40} />
              <span>
                <b>Every fifth chest</b> is a big one with something you do not have yet.
              </span>
            </li>
            <li>
              <PieceArt id={`${panelsOf(wallVolume())[2].id}-8`} size={42} />
              <span>
                <b>Every piece</b> belongs to one big painting. Eight pieces fill a page, and a full page is an outfit you cannot buy.
              </span>
            </li>
          </ul>
        </div>
      )}
      {opening && (
        <ChestOpening
          which={opening}
          onClose={() => setOpening(null)}
          onPage={(id) => {
            setOpening(null);
            // back from the page is to the album: more outfits may wait there
            setView('album');
            setPage(id);
          }}
        />
      )}
    </div>
  );
}

/* ---------------- the week ---------------- */

function WeekCard({ onOpen, big }: { onOpen: () => void; big?: boolean }) {
  const road = useGame((s) => s.road);
  const left = useWeekLeft();
  const w = weekOf(road);
  const next = WEEK_GOALS.find((g) => w.steps < g);
  const gifts = road.gifts.length;
  return (
    <button
      className={`wk-card ${gifts ? 'is-ready' : ''} ${big ? 'is-big' : ''}`}
      disabled={!gifts}
      onClick={onOpen}
      aria-label={gifts ? `Open ${gifts} chests of the week` : `This week: ${w.steps} steps`}
    >
      <span className="wk-top">
        <b>Chests of the week</b>
        <small>
          <ClockIcon size={15} /> {left}
        </small>
      </span>
      <span className="wk-track">
        <span className="wk-bar">
          <i style={{ width: `${Math.max(2, weekPart(w.steps) * 100)}%` }} />
        </span>
        {WEEK_GOALS.map((g, i) => {
          const got = w.won > i;
          return (
            <span key={g} className={`wk-chest ${got ? 'is-got' : ''}`} style={{ left: `${((i + 1) / WEEK_GOALS.length) * 100}%` }}>
              <ChestPic kind={WEEK_CHESTS[i]} size={big ? 58 : 38} />
              {got ? <CheckIcon className="wk-check" /> : <em>{g.toLocaleString('en-US')}</em>}
            </span>
          );
        })}
      </span>
      {big && (
        <span className="wk-note">
          {next ? (
            <>
              <b>{(next - w.steps).toLocaleString('en-US')}</b> more steps for the next one. New chests every Monday.
            </>
          ) : (
            'All three! New chests on Monday.'
          )}
        </span>
      )}
      {gifts > 0 && <span className="sb-claim wk-open">OPEN {gifts > 1 ? gifts : ''}</span>}
    </button>
  );
}

/* ---------------- the road ---------------- */

/** from one chest to the next, in dots */
const STEP = 118;
const LEAD = 150;
/** where the chests of one stretch stand, left to right in percent; every other stretch is mirrored */
const BENDS = [50, 74, 66, 34, 25];
const xOf = (n: number) => {
  if (n % BIG_EVERY === 0) return 50;
  const x = BENDS[n % BIG_EVERY];
  return Math.floor(n / BIG_EVERY) % 2 ? 100 - x : x;
};
/** height above the start of what is on show */
const yOf = (n: number, base: number) => LEAD + (n - base * BIG_EVERY) * STEP;
/** the spot on the road between chest n-1 and n (t from 0 to 1): it leaves and arrives straight up */
function along(n: number, t: number, w: number): { x: number; y: number; a: number } {
  const x0 = (xOf(n - 1) / 100) * w;
  const x1 = (xOf(n) / 100) * w;
  const u = 1 - t;
  const x = x0 * (u * u * u + 3 * u * u * t) + x1 * (3 * u * t * t + t * t * t);
  const y = STEP * (3 * u * u * t * 0.55 + 3 * u * t * t * 0.45 + t * t * t);
  const dx = (x1 - x0) * 6 * u * t;
  const dy = STEP * (3 * u * u * 0.55 + 6 * u * t * (0.45 - 0.55) + 3 * t * t * 0.55);
  return { x, y, a: Math.atan2(dx, dy) };
}

function RoadView({ onOpen }: { onOpen: (w: 'road' | 'week') => void }) {
  const road = useGame((s) => s.road);
  const setTab = useNav((s) => s.setTab);
  const closeAll = useNav((s) => s.closeAll);
  const look = usePlayerLook();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [peek, setPeek] = useState<number | null>(null);
  const p = roadProgress(road.steps);
  const waiting = waitingChests(road);
  // what lies far behind is not shown any more
  const base = useMemo(() => Math.max(0, Math.floor(Math.min(road.opened, p.at) / BIG_EVERY) - 1), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [more, setMore] = useState(3);
  const count = Math.max(more, Math.floor(p.at / BIG_EVERY) - base + 2);
  const height = LEAD + count * BIG_EVERY * STEP + 40;
  const [away, setAway] = useState(false);

  // since the last visit Dudley walked on: show it
  const [shown, setShown] = useState(() => Math.max(chestTotal(base * BIG_EVERY), Math.min(road.steps, lastSeen ?? road.steps)));
  const at = roadProgress(shown);
  const me = along(at.next, at.part, size.w);
  const meY = yOf(at.at, base) + me.y;
  // next to a chest he steps aside, so you can still see it
  const near = Math.max(0, 1 - Math.min(at.part, 1 - at.part) / 0.3);
  const meX = me.x + (me.x > size.w * 0.45 ? -1 : 1) * near * near * (3 - 2 * near) * (isBig(at.part < 0.5 ? at.at : at.next) ? 68 : 54);

  useLayoutEffect(() => {
    const el = box.current!;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // the content grows upwards: 0 is the bottom, further on is negative
  const goTo = (y: number, smooth: boolean) => box.current?.scrollTo({ top: Math.min(0, -(y - size.h * 0.42)), behavior: smooth ? 'smooth' : 'auto' });
  const placed = useRef(false);
  useLayoutEffect(() => {
    if (!size.h || placed.current) return;
    placed.current = true;
    goTo(meY, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);
  useEffect(() => {
    const from = shown;
    const to = road.steps;
    lastSeen = to;
    if (from >= to) return;
    let raf = 0;
    let t0 = 0;
    let foot = -1;
    const ms = Math.min(2600, 700 + (to - from) * 3);
    const walk = (t: number) => {
      t0 ||= t;
      const u = Math.min(1, (t - t0 - 350) / ms);
      if (u > 0) {
        const s = from + (to - from) * (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
        setShown(s);
        const f = Math.floor((u * ms) / 190);
        if (f !== foot) {
          foot = f;
          sfx('roadStep', { pitch: f % 2 ? 1.12 : 1 });
        }
      }
      if (u < 1) raf = requestAnimationFrame(walk);
    };
    raf = requestAnimationFrame(walk);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [road.steps]);
  const walking = shown < road.steps;
  useEffect(() => {
    if (walking) goTo(meY, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.round(meY)]);

  const nextBig = Math.ceil(Math.max(road.opened + 1, 1) / BIG_EVERY) * BIG_EVERY;
  const item = bigItem(nextBig);
  const tap = (n: number) => {
    if (n > road.opened && n <= p.at) {
      onOpen('road');
      return;
    }
    sfx('select');
    haptic('soft');
    setPeek(n);
  };
  return (
    <>
      <div className="rd-week">
        <WeekCard onOpen={() => onOpen('week')} />
      </div>
      <div
        className="rd-scroll hidden-scroll"
        ref={box}
        onScroll={(e) => {
          const el = e.currentTarget;
          const top = -el.scrollTop + el.clientHeight;
          // the next stretch is made well before you get there, in between the frames
          if (top > height - 1200) startTransition(() => setMore(count + 1));
          const far = Math.abs(-el.scrollTop + size.h * 0.42 - meY) > size.h * 0.75;
          if (far !== away) setAway(far);
        }}
      >
        <div className="rd-land" style={{ height }}>
          {size.w > 0 &&
            Array.from({ length: count }, (_, i) => (
              <Stretch
                key={base + i}
                k={base + i}
                base={base}
                w={size.w}
                at={Math.min(p.at, (base + i + 1) * BIG_EVERY)}
                opened={Math.min(road.opened, (base + i + 1) * BIG_EVERY)}
                paws={pawsIn(base + i, shown)}
                onTap={tap}
              />
            ))}
          {base === 0 && size.w > 0 && (
            <span className="rd-start" style={{ bottom: LEAD - 30 }}>
              START
            </span>
          )}
          {size.w > 0 && (
            <span className={`rd-me ${walking ? 'is-walking' : ''}`} style={{ transform: `translate(${meX}px, ${-meY}px)` }}>
              <i className="rd-shadow" />
              <CatAvatar look={look} kind="full" size={86} ring={false} />
            </span>
          )}
        </div>
      </div>
      {away && (
        <button
          className="rd-back is-abs"
          onClick={() => {
            sfx('tap');
            goTo(meY, true);
          }}
          aria-label="Back to Dudley"
        >
          <CatAvatar look={look} kind="head" size={44} />
        </button>
      )}
      <div className="rd-panel">
        <button className="rd-prize" onClick={() => tap(nextBig <= p.at ? road.opened : nextBig)} aria-label={`Big chest ${nextBig}`}>
          <ChestPic kind="big" size={62} />
          {item && <Secret size={31} />}
          <small>{nextBig <= p.at ? 'Waiting!' : `in ${nextBig - p.at} ${nextBig - p.at === 1 ? 'chest' : 'chests'}`}</small>
        </button>
        <div className="rd-next">
          <span className="rd-line">
            <b>Chest {p.next}</b>
            <small>
              {p.have} / {p.need} <PawIcon size={16} />
            </small>
          </span>
          <span className="rd-bar">
            <i style={{ width: `${Math.max(p.have ? 4 : 0, p.part * 100)}%` }} />
          </span>
          {waiting ? (
            <Btn variant="gold" shine block sound={null} onClick={() => onOpen('road')}>
              OPEN {waiting > 1 ? `${waiting} CHESTS` : 'CHEST'}
            </Btn>
          ) : (
            <Btn
              variant="mint"
              block
              icon={<PlayIcon />}
              sound="select"
              onClick={() => {
                closeAll();
                setTab(0);
              }}
            >
              PLAY ON
            </Btn>
          )}
        </div>
      </div>
      {peek !== null && <Peek n={peek} steps={road.steps} onClose={() => setPeek(null)} />}
    </>
  );
}
/** where Dudley stood when you last looked (this session) */
let lastSeen: number | null = null;

const PAWS = 5;
/** how many paw prints of a stretch have been walked */
function pawsIn(k: number, steps: number): number {
  const p = roadProgress(steps);
  const done = (p.at - k * BIG_EVERY) * PAWS + Math.floor(p.part * PAWS + 0.001);
  return Math.max(0, Math.min(BIG_EVERY * PAWS, done));
}

const PRINT = 'M0-9.5a3 4 0 1 1 .1 0zM-7.6-5a2.6 3.6-20 1 1 .1 0zM7.6-5a2.6 3.6 20 1 1 .1 0zM0-1.5C4-1.5 7.6 3.6 7 7C6.4 10 2.6 9.8 0 8.8C-2.6 9.8-6.4 10-7 7C-7.6 3.6-4-1.5 0-1.5z';

/** Five chests and the land they stand in: every page of the painting has its own. */
const Stretch = memo(function Stretch({ k, base, w, at, opened, paws, onTap }: { k: number; base: number; w: number; at: number; opened: number; paws: number; onTap: (n: number) => void }) {
  const lands = panelsOf(wallVolume());
  const set = lands[k % lands.length];
  const after = lands[(k + 1) % lands.length];
  const start = k * BIG_EVERY;
  const H = STEP * BIG_EVERY;
  const nodes = Array.from({ length: BIG_EVERY }, (_, i) => start + i + 1);
  const y = (n: number) => H - (n - start) * STEP;
  const px = (n: number) => (xOf(n) / 100) * w;
  // the road runs on a little into the stretches above and below, so no seam shows
  const line = nodes.reduce(
    (d, n) => `${d}C${px(n - 1)} ${y(n - 1) - STEP * 0.55} ${px(n)} ${y(n) + STEP * 0.55} ${px(n)} ${y(n)}`,
    `M${px(start)} ${H + (k === base && k ? LEAD : 2)}L${px(start)} ${H}`,
  );
  return (
    <div
      className="rd-stretch"
      style={{
        ...setStyle(set),
        height: H,
        bottom: k === base ? 0 : yOf(start, base),
        paddingBottom: k === base ? LEAD : 0,
        boxSizing: 'content-box',
        ['--a0' as string]: after.sky[1],
        zIndex: 1000 - (k - base),
      }}
    >
      <svg className="rd-hills" viewBox="0 0 390 590" preserveAspectRatio="none" aria-hidden>
        <path d="M0 80Q90 30 190 70T390 50V210Q300 250 190 210T0 230Z" fill="#fff" opacity="0.17" />
        <path d="M0 330Q110 280 210 326T390 300V470Q280 500 180 466T0 490Z" fill="#fff" opacity="0.13" />
        {Array.from({ length: 16 }, (_, i) => (
          <circle key={i} cx={(i * 97 + k * 41) % 390} cy={(i * 151 + 23) % 590} r={1.6 + (i % 3) * 1.1} fill="#fff" opacity={0.35 + (i % 3) * 0.2} />
        ))}
      </svg>
      <svg className="rd-way" width={w} height={H} style={{ bottom: k === base ? LEAD : 0 }} aria-hidden>
        <g fill="none" strokeLinecap="butt" strokeLinejoin="round">
          <path d={line} stroke="rgba(52, 28, 92, 0.28)" strokeWidth="60" transform="translate(0 5)" />
          <path d={line} stroke="#c98f5c" strokeWidth="56" />
          <path d={line} stroke="#fff3da" strokeWidth="49" />
          <path d={line} stroke="#ffe3b4" strokeWidth="39" />
          <path d={line} stroke="#fff0cf" strokeWidth="33" />
        </g>
        {nodes.map((n, s) =>
          Array.from({ length: PAWS }, (_, i) => {
            const a = along(n, (i + 0.5) / PAWS, w);
            const side = i % 2 ? 7 : -7;
            const on = s * PAWS + i < paws;
            return (
              <path
                key={`${n}${i}`}
                d={PRINT}
                className={on ? 'rd-paw is-on' : 'rd-paw'}
                transform={`translate(${a.x + Math.cos(a.a) * side} ${H - s * STEP - a.y + Math.sin(a.a) * side}) rotate(${(a.a * 180) / Math.PI}) scale(0.86)`}
              />
            );
          }),
        )}
      </svg>
      {nodes.map((n, i) => {
        // scenery stands on the other side of the road
        const p = i < 4 ? set.pictures[(i + (k % 2) * 3) % 7] : set.pictures[7];
        const x = i < 4 ? (xOf(n) < 50 ? 82 : 18) : 15;
        return <Scene key={p.id} p={p} x={x} bottom={(k === base ? LEAD : 0) + (i + 1) * STEP - [30, 58, 62, 62, 44][i]} size={i < 4 ? 84 + ((i * 7) % 3) * 9 : 112} />;
      })}
      <Scene p={set.pictures[(6 + (k % 2) * 3) % 7]} x={85} bottom={(k === base ? LEAD : 0) + 5 * STEP - 44} size={98} />
      <span className="rd-sign" style={{ bottom: (k === base ? LEAD : 0) + 58, left: k % 2 ? '77%' : '23%' }}>
        {set.name}
      </span>
      {nodes.map((n) => (
        <Node key={n} n={n} x={xOf(n)} bottom={(k === base ? LEAD : 0) + (n - start) * STEP} state={n <= opened ? 'open' : n <= at ? 'ready' : 'shut'} onTap={onTap} />
      ))}
    </div>
  );
});

const Scene = ({ p, x, bottom, size }: { p: Picture; x: number; bottom: number; size: number }) => (
  <span className="rd-scene" style={{ left: `${x}%`, bottom, width: size, height: size }} aria-hidden>
    <AlbumPic id={p.id} size="100%" />
  </span>
);

function Node({ n, x, bottom, state, onTap }: { n: number; x: number; bottom: number; state: 'open' | 'ready' | 'shut'; onTap: (n: number) => void }) {
  const big = isBig(n);
  const item = big ? bigItem(n) : null;
  return (
    <button
      className={`rd-node is-${state} ${big ? 'is-big' : ''}`}
      style={{ left: `${x}%`, bottom }}
      onClick={() => onTap(n)}
      aria-label={`Chest ${n}${state === 'ready' ? ', ready to open' : state === 'open' ? ', opened' : ''}`}
    >
      {state === 'ready' && <i className="rd-glow" />}
      <ChestPic kind={big ? 'big' : 'small'} open={state === 'open'} size={big ? 108 : 78} className="rd-chest" />
      <em>{n}</em>
      {state === 'ready' && <span className="ps-ready rd-ready">OPEN</span>}
      {item && state !== 'open' && (
        <span className="rd-bubble">
          <Secret size={50} />
        </span>
      )}
    </button>
  );
}

/** What is in a chest you have not reached yet (or had already). */
function Peek({ n, steps, onClose }: { n: number; steps: number; onClose: () => void }) {
  const kind: ChestKind = isBig(n) ? 'big' : 'small';
  const fill = CHESTS[kind];
  const save = useGame();
  const opened = n <= save.road.opened;
  // what a shut chest holds stays a secret, only that there is something
  const item = opened && isBig(n) ? bigItem(n) : null;
  const secret = !opened && isBig(n) && !!itemFor(n, { accessories: save.ownedAccessories, stickers: save.ownedStickers });
  const togo = chestTotal(n) - steps;
  return (
    <Modal title={`${kind === 'big' ? 'Big chest' : 'Chest'} ${n}`} onClose={onClose} className="rd-peek">
      <div className="pk-art">
        <i className="ps-halo" />
        {item ? <ItemArt item={item} size={170} /> : <ChestPic kind={kind} open={opened} size={170} />}
        {secret && <Secret size={66} className="pk-secret" />}
      </div>
      {secret && (
        <>
          <h3>What could be in it?</h3>
          <p>Something to wear, or a sticker for your podium. Only the chest knows!</p>
        </>
      )}
      {item && (
        <>
          <RarityChip rarity={itemRarity(item)} />
          <h3>{itemName(item)}</h3>
          <p>{itemLine(item)}</p>
        </>
      )}
      <ul className="pk-list">
        {secret && (
          <li className="is-gold">
            <b>1</b> secret prize
          </li>
        )}
        {liveVolume() && (
          <li>
            <b>{fill.pictures}</b> {fill.pictures > 1 ? 'pieces' : 'piece'} of the painting
          </li>
        )}
        {liveVolume() && fill.gold > 0 && <li className="is-gold">Maybe a rare golden piece!</li>}
        {n === 1 && <li className="is-gold">The first chest is a present</li>}
        <li>
          <b>
            {fill.coins[0]}–{fill.coins[1]}
          </b>{' '}
          coins, or a jackpot of {JACKPOT} times that
        </li>
        <li>{fill.decor === 1 ? 'Something special for his house' : 'Often something for his house'}</li>
        {fill.lucky > 0 && <li className="is-gold">With luck: something nobody can buy</li>}
      </ul>
      <p className="pk-foot">
        {opened ? (
          <>
            <CheckIcon size={20} /> Opened
          </>
        ) : (
          <>
            <LockIcon size={20} /> <b>{togo.toLocaleString('en-US')}</b> steps to go <PawIcon size={18} />
          </>
        )}
      </p>
    </Modal>
  );
}

/* ---------------- the album ---------------- */

export const PrizeArt = ({ set, size }: { set: AlbumSet; size: number }) => <CatAvatar look={{ skin: set.prize }} size={size} kind="full" ring={false} />;

/** How long the pieces of this painting can still be found. */
function Clock({ vol }: { vol: Volume }) {
  const c = useCountdown(VOLUMES[vol].until);
  if (!c) return null;
  return (
    <span className={`al-clock ${c.over ? 'is-over' : c.soon ? 'is-soon' : ''}`} role="timer">
      <ClockIcon />
      {c.over ? 'The time is up' : `Ends in ${c.left}`}
    </span>
  );
}

function AlbumView({ onPage }: { onPage: (id: string) => void }) {
  const road = useGame((s) => s.road);
  const now = followed(road);
  const free = swaps(road);
  const [close, setClose] = useState(false);
  const open = albumOf(road);
  const [tab, setVol] = useState<Volume>(open[0]);
  const vol = open.includes(tab) ? tab : open[0];
  const pieces = piecesOf(vol);
  const found = pieces.filter((p) => road.pics.includes(p.id)).length;
  const done = found === pieces.length;
  const over = !!useCountdown(VOLUMES[vol].until)?.over;
  const waiting = waitingPrizes(road).filter((s) => s.vol === vol).length;
  const go = (id: string) => {
    sfx('open');
    haptic('soft');
    onPage(id);
  };
  return (
    <div className="al-view hidden-scroll">
      {open.length > 1 ? (
        <div className="al-vols" role="tablist" aria-label="Which painting">
          {open.map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={vol === v}
              className={vol === v ? 'on' : ''}
              onClick={() => {
                sfx('tab');
                setVol(v);
              }}
            >
              Painting {v}
              {now?.vol === v && <PawIcon size={15} />}
              {seasonNow() < VOLUMES[v].until && <ClockIcon className="al-tick" />}
              {waitingPrizes(road).some((s) => s.vol === v) && <i className="tab-dot" />}
            </button>
          ))}
        </div>
      ) : (
        <NextPainting />
      )}
      <div className="al-title">
        <h2 className="t-stroke-s">{VOLUMES[vol].name}</h2>
        <button
          className="al-zoom"
          onClick={() => {
            sfx('open');
            setClose(true);
          }}
          aria-label="Look at the painting up close"
        >
          <LensIcon /> {done ? 'Finished!' : `${found}/${pieces.length}`}
        </button>
      </div>
      <Clock vol={vol} />
      <PaintingArt
        vol={vol}
        owned={road.pics}
        onPage={go}
        badge={(s) => {
          const have = countIn(road, s);
          if (have === s.pictures.length && !road.prizes.includes(s.id)) return <span className="sb-claim">CLAIM</span>;
          return now?.id === s.id && have < s.pictures.length ? (
            <span className="pz-now">
              <PawIcon size={14} />
            </span>
          ) : null;
        }}
      />
      <p className="al-line">
        {vol !== wallVolume() ? (
          <span>
            This painting has made room for the next one. <b>{waiting > 1 ? `${waiting} outfits wait` : 'One outfit waits'} here for you!</b>
          </span>
        ) : done && over ? (
          <span>
            The painting is finished. <b>You did it!</b>
          </span>
        ) : done ? (
          <span>
            The painting is finished! Until the next one comes, every piece in a chest is <b>{DOUBLE_COINS} coins</b>.
          </span>
        ) : over ? (
          <span>
            There are no new pieces of this one any more. <b>All you have found stays yours.</b>
          </span>
        ) : free.gold > 0 ? (
          <span>
            You have the doubles for a <b>golden piece</b>. Pick one!
          </span>
        ) : free.common > 0 ? (
          <span>
            You may pick <b>{free.common}</b> missing {free.common > 1 ? 'pieces' : 'piece'} yourself!
          </span>
        ) : (
          <span>
            {SWAP} doubles are 1 piece <b>of your choice</b>, {GOLD_SWAP} a <b>golden</b> one. Those are very rare: only in big and weekly chests.
          </span>
        )}
        <span className="al-doubles">
          <DoublesIcon /> {road.doubles}
        </span>
      </p>
      {(done || !over) && <Frame vol={vol} done={done} />}
      <h2 className="al-sub t-stroke-s">Eight parts, eight outfits</h2>
      <div className="al-grid">
        {panelsOf(vol).map((s) => {
          const have = countIn(road, s);
          const got = road.prizes.includes(s.id);
          const ready = have === s.pictures.length && !got;
          return (
            <button
              key={s.id}
              className={`al-cover ${ready ? 'is-ready' : ''} ${got ? 'is-got' : ''}`}
              style={setStyle(s)}
              onClick={() => go(s.id)}
              aria-label={`${prizeName(s)}: ${s.name}, ${have} of ${s.pictures.length}`}
            >
              <span className="al-spine" />
              <span className="al-prize">
                <PrizeArt set={s} size={112} />
              </span>
              <b className="t-stroke-s">{prizeName(s)}</b>
              <span className="al-dots">
                {s.pictures.map((p) => (
                  <i key={p.id} className={`${road.pics.includes(p.id) ? 'on' : ''} ${p.gold ? 'gold' : ''}`} />
                ))}
              </span>
              {got && <CheckIcon className="al-check" />}
              {ready && <span className="sb-claim al-claim">CLAIM</span>}
              {!ready && !got && now?.id === s.id && (
                <span className="al-follow">
                  <PawIcon size={15} /> now
                </span>
              )}
            </button>
          );
        })}
      </div>
      {close && <CloseUp vol={vol} owned={road.pics} onClose={() => setClose(false)} />}
    </div>
  );
}

/** Who finishes a painting gets it in a golden frame, for a wall in Dudley's house. */
function Frame({ vol, done }: { vol: Volume; done: boolean }) {
  const id = PAINTED[vol];
  const place = useGame((s) => s.home.stuff.find((t) => t.id === id)?.r);
  const closeAll = useNav((s) => s.closeAll);
  const goHome = useNav((s) => s.goHome);
  const hangs = place !== undefined;
  return (
    <div className={`al-frame ${done ? 'is-mine' : ''}`}>
      <HomePic k={`decor|${id}`} size={82} />
      <span>
        <b>{!done ? 'Finish it for his wall!' : hangs ? "It hangs in Dudley's house" : 'Yours, in a golden frame'}</b>
        <small>{!done ? "A finished painting may hang in Dudley's house for ever." : hangs ? 'Come and have a look at it.' : "Give it the best place in Dudley's house. It stays yours for ever."}</small>
      </span>
      {done && (
        <Btn
          size="s"
          variant={hangs ? 'cream' : 'gold'}
          shine={!hangs}
          sound="open"
          onClick={() => {
            closeAll();
            if (hangs) goHome(ROOMS[place].id);
            else goHome('living', id);
          }}
        >
          {hangs ? 'LOOK' : 'HANG IT'}
        </Btn>
      )}
    </div>
  );
}

/** the next painting is not there yet: how long it takes */
function NextPainting() {
  const next = ([2] as Volume[]).find((v) => seasonNow() < VOLUMES[v].from);
  if (!next) return null;
  const h = Math.max(1, Math.ceil((VOLUMES[next].from - seasonNow()) / 3600_000));
  return (
    <p className="al-next">
      <i aria-hidden>?</i>
      <span>
        <b>A new painting is drying…</b>
        <small>
          It takes the place of this one in {h >= 48 ? `${Math.ceil(h / 24)} days` : `${h} ${h > 1 ? 'hours' : 'hour'}`}, with eight new outfits.
        </small>
      </span>
    </p>
  );
}

const LensIcon = () => (
  <svg viewBox="0 0 48 48" width={22} height={22} aria-hidden>
    <path d="M30 30l12 12" stroke="#3a2560" strokeWidth="9" strokeLinecap="round" />
    <path d="M31 31l10.5 10.5" stroke="#ffc23c" strokeWidth="4.5" strokeLinecap="round" />
    <circle cx="20" cy="20" r="14" fill="#c9f0ff" stroke="#3a2560" strokeWidth="4" />
    <path d="M12 18c1-4 4-6 8-6" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" fill="none" />
  </svg>
);

/** The painting, large enough to walk around in. */
function CloseUp({ vol, owned, onClose }: { vol: Volume; owned: readonly string[]; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  // begin with Dudley, in the middle
  useLayoutEffect(() => {
    const el = box.current!;
    el.scrollTo((el.scrollWidth - el.clientWidth) / 2, (el.scrollHeight - el.clientHeight) / 2);
  }, []);
  return createPortal(
    <div className="cu is-abs" role="dialog" aria-label={VOLUMES[vol].name}>
      <div className="cu-scroll hidden-scroll" ref={box}>
        <div className="cu-wall">
          <PaintingArt vol={vol} owned={owned} />
        </div>
      </div>
      <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={onClose} ariaLabel="Back to the album" className="cu-back" />
      <span className="cu-hint">Drag to look around</span>
    </div>,
    document.querySelector('.rd-screen') ?? document.body,
  );
}

export const DoublesIcon = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
    <rect x="7" y="7" width="25" height="31" rx="5" transform="rotate(-10 19 22)" fill="#c9b6ff" stroke="#3a2560" strokeWidth="3" />
    <rect x="16" y="10" width="25" height="31" rx="5" transform="rotate(7 28 25)" fill="#fff6e0" stroke="#3a2560" strokeWidth="3" />
    <path d="M28.5 18l2.3 5 5.4.6-4 3.7 1.1 5.4-4.8-2.7-4.8 2.7 1.1-5.4-4-3.7 5.4-.6z" fill="#ffc23c" stroke="#3a2560" strokeWidth="1.8" strokeLinejoin="round" transform="rotate(7 28 25)" />
  </svg>
);

function PageView({ set, live, onBack, onPage }: { set: AlbumSet; live: boolean; onBack: () => void; onPage: (id: string) => void }) {
  const road = useGame((s) => s.road);
  const claimPage = useGame((s) => s.claimPage);
  const swapPicture = useGame((s) => s.swapPicture);
  const followPage = useGame((s) => s.followPage);
  const equipSkin = useGame((s) => s.equipSkin);
  const clearNew = useGame((s) => s.clearNew);
  const worn = useGame((s) => s.equippedSkin);
  const api = useRef<CatStageApi | null>(null);
  const hero = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState<Picture | null>(null);
  const have = countIn(road, set);
  const full = isFull(road, set);
  const got = road.prizes.includes(set.id);
  const following = followed(road)?.id === set.id;
  const clock = useCountdown(VOLUMES[set.vol].until);
  const over = !!clock?.over;
  /** another outfit that waits */
  const next = waitingPrizes(road).filter((s) => s.id !== set.id);
  const { prize } = set;
  const panels = panelsOf(set.vol);
  const index = panels.indexOf(set);
  const turn = (d: number) => {
    sfx('cardFlip');
    onPage(panels[(index + d + panels.length) % panels.length].id);
  };
  const claim = () => {
    if (!claimPage(set.id)) return;
    sfx('unlock');
    sfx('confetti');
    haptic('success');
    confetti(60, [set.color, set.sky[0], '#ffffff', '#ffd36e']);
    burstAt(hero.current, 26, 150);
    api.current?.equipBurst();
  };
  const use = () => {
    sfx('equip');
    haptic('success');
    equipSkin(prize);
    clearNew(prize);
    api.current?.equipBurst();
  };
  // the page turns first, then the outfit is put on: that takes a moment on a slow phone
  // until then its picture stands there
  const [turned, setTurned] = useState('');
  const [alive, setAlive] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setTurned(set.id), 280);
    return () => clearTimeout(t);
  }, [set.id]);
  const inUse = worn === prize;
  return (
    <div className="full-screen pg-screen" style={setStyle(set)} key={set.id}>
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={onBack} ariaLabel="Back" />
        <h1 className="t-stroke">{set.name}</h1>
        <span className="pg-count">
          {have}/{set.pictures.length}
        </span>
      </header>
      <div className="pg-hero" ref={hero}>
        <i className="ps-halo pg-halo" />
        <span className={`pg-wait ${alive === set.id ? 'is-gone' : ''}`} aria-hidden>
          <CatAvatar look={{ skin: prize }} size={236} kind="full" ring={false} />
        </span>
        {turned === set.id && (
          <CatStage env="pedestal" look={{ skin: prize }} active={live && !look} turntable fade={30} onReady={(a) => (api.current = a)} onShown={() => setAlive(set.id)} className="pg-stage" />
        )}
        <button className="pg-turn l" onClick={() => turn(-1)} aria-label="Previous page">
          ‹
        </button>
        <button className="pg-turn r" onClick={() => turn(1)} aria-label="Next page">
          ›
        </button>
        <span className="pg-name">
          {got || full || !clock ? (
            <small>{got ? 'Yours!' : `${RARITIES[prizeRarity(set)].label} outfit for all 8 pieces`}</small>
          ) : (
            <small className={`has-clock ${over ? 'is-over' : clock.soon ? 'is-soon' : ''}`} role="timer">
              <ClockIcon />
              {RARITIES[prizeRarity(set)].label} outfit, {over ? 'the time is up' : `ends in ${clock.left}`}
            </small>
          )}
          <b className="t-stroke-s">{prizeName(set)}</b>
        </span>
      </div>
      <div className="pg-sheet hidden-scroll">
        <PageArt
          set={set}
          owned={road.pics}
          tag={(p) => (canSwap(road, p) ? <span className="pic-pick">PICK</span> : p.gold && !road.pics.includes(p.id) ? <span className="pic-rare">RARE</span> : null)}
          onPick={(p) => {
            sfx('select');
            haptic('soft');
            setLook(p);
          }}
        />
        <p className="pg-tag">{set.tagline}</p>
      </div>
      <div className="pg-foot">
        {full && !got ? (
          <Btn variant="gold" size="l" shine sound={null} onClick={claim}>
            CLAIM
          </Btn>
        ) : got ? (
          <>
            {inUse ? (
              <span className="equipped-badge">
                <CheckIcon /> WEARING IT
              </span>
            ) : (
              <Btn variant="mint" shine={!next.length} icon={<HangerIcon />} sound={null} onClick={use}>
                WEAR IT
              </Btn>
            )}
            {next.length > 0 && (
              <Btn
                variant="gold"
                shine
                sound={null}
                onClick={() => {
                  sfx('cardFlip');
                  onPage(next[0].id);
                }}
              >
                NEXT ONE{next.length > 1 ? ` (${next.length})` : ''}
              </Btn>
            )}
          </>
        ) : over ? (
          <span className="pg-follow">There are no new pieces of this painting any more</span>
        ) : (
          <>
            <span className="pg-doubles">
              <DoublesIcon size={26} />
              <span>
                <b>{road.doubles}</b> {road.doubles === 1 ? 'double' : 'doubles'}
              </span>
            </span>
            {following ? (
              <span className="pg-follow">
                <PawIcon size={20} /> Chests look for these first
              </span>
            ) : (
              <Btn
                variant="cream"
                icon={<PawIcon />}
                sound="equip"
                onClick={() => {
                  followPage(set.id);
                  haptic('light');
                }}
              >
                Look for these
              </Btn>
            )}
          </>
        )}
      </div>
      {look && (
        <Modal onClose={() => setLook(null)} className="pic-modal">
          <div style={setStyle(set)} className="pm-wrap">
            <span className={`pm-piece ${road.pics.includes(look.id) ? '' : 'is-missing'} ${look.gold ? 'is-gold' : ''}`}>
              <i className="rv-burst" />
              <PieceArt id={look.id} size={218} />
              {!road.pics.includes(look.id) && <b>?</b>}
            </span>
            <h3>{road.pics.includes(look.id) ? look.name : look.gold ? 'The golden piece' : 'Not found yet'}</h3>
            {road.pics.includes(look.id) ? (
              <p>{look.gold ? `The golden piece of ${set.name}.` : `A piece of ${set.name}.`}</p>
            ) : canSwap(road, look) ? (
              <>
                <p>
                  Hand in {swapCost(look)} doubles for this {look.gold ? 'golden ' : ''}piece? You have <b>{road.doubles}</b>.
                </p>
                <Btn
                  variant="gold"
                  shine
                  sound={null}
                  onClick={() => {
                    if (!swapPicture(look.id)) return;
                    sfx('cardNew');
                    sfx('sparkle');
                    haptic('success');
                    burstAt(document.querySelector('.pic-modal .pm-piece'), 24, 130);
                  }}
                >
                  YES, THIS ONE
                </Btn>
              </>
            ) : over ? (
              <p>The time of this painting is up: nobody finds new pieces of it any more. All you have stays yours.</p>
            ) : (
              <p>
                {look.gold ? 'It is rare: only big chests and chests of the week can hold it. Or you pick it' : 'It is in one of the chests, or you pick it'} for {swapCost(look)} doubles (you have{' '}
                <b>{road.doubles}</b>).
              </p>
            )}
            <Btn variant="cream" sound="close" onClick={() => setLook(null)}>
              Close
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** The road as it is drawn: for tests. */
export const roadShape = { along, xOf, pawsIn, chestAt };
