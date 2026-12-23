/**
 * The Dream Road. Three views: the road itself (it goes on for as long as you
 * scroll), the picture album, and today's missions. Chests open on their own
 * stage on top of it.
 */
import { memo, startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import { ALBUM, PICTURES, SET_MAP, prizeName, type AlbumSet, type Picture } from '../config/album';
import { dayKey } from '../config/battlepass';
import { DECOR_MAP, SLOT_MAP } from '../config/home';
import { BIG_EVERY, CHESTS, ROAD, SWAP, WEEK_CHESTS, WEEK_GOALS, isBig, type ChestKind } from '../config/road';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { haptic, sfx } from '../core/feedback';
import { bigItem, chestAt, chestTotal, countIn, followed, isFull, roadProgress, swaps, waitingChests, waitingPrizes, weekOf } from '../core/road';
import { useGame } from '../core/store';
import { Btn, CatAvatar, CoinPill, Modal, RarityChip, burstAt } from '../ui/components';
import { confetti } from '../ui/confetti';
import { HomePic } from '../ui/home';
import { BackIcon, CheckIcon, ClockIcon, HangerIcon, LockIcon, PlayIcon, TabHomeIcon } from '../ui/icons';
import { AlbumPic, ChestPic, ItemArt, PawIcon, PictureCard, itemLine, itemName, itemRarity, ownsItem, setStyle, useWeekLeft, weekPart } from '../ui/road';
import { Missions } from './BattlePass';
import { ChestOpening } from './ChestOpening';

type View = 'road' | 'album' | 'missions';

export function RoadScreen({ view: start = 'road', page: first }: { view?: View; page?: string }) {
  const pop = useNav((s) => s.pop);
  const onTop = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'road');
  const road = useGame((s) => s.road);
  const coins = useGame((s) => s.coins);
  const [view, setView] = useState<View>(first ? 'album' : start);
  const [page, setPage] = useState<string | null>(first ?? null);
  const [opening, setOpening] = useState<'road' | 'week' | null>(null);
  const prizes = waitingPrizes(road).length;
  const done = road.day.date === dayKey() ? road.day.done.length : 0;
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
          Album {road.pics.length}/{PICTURES.length}
          {(prizes > 0 || swaps(road) > 0) && <i className="tab-dot" />}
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
              <DoublesIcon size={32} />
              <span>
                <b>A full page</b> in the album is worth an outfit or furniture you cannot buy.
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

  // since the last visit Duddley walked on: show it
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
          aria-label="Back to Duddley"
        >
          <CatAvatar look={look} kind="head" size={44} />
        </button>
      )}
      <div className="rd-panel">
        <button className="rd-prize" onClick={() => tap(nextBig <= p.at ? road.opened : nextBig)} aria-label={`Big chest ${nextBig}`}>
          {item ? <ItemArt item={item} size={62} /> : <ChestPic kind="big" size={62} />}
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
/** where Duddley stood when you last looked (this session) */
let lastSeen: number | null = null;

const PAWS = 5;
/** how many paw prints of a stretch have been walked */
function pawsIn(k: number, steps: number): number {
  const p = roadProgress(steps);
  const done = (p.at - k * BIG_EVERY) * PAWS + Math.floor(p.part * PAWS + 0.001);
  return Math.max(0, Math.min(BIG_EVERY * PAWS, done));
}

const PRINT = 'M0-9.5a3 4 0 1 1 .1 0zM-7.6-5a2.6 3.6-20 1 1 .1 0zM7.6-5a2.6 3.6 20 1 1 .1 0zM0-1.5C4-1.5 7.6 3.6 7 7C6.4 10 2.6 9.8 0 8.8C-2.6 9.8-6.4 10-7 7C-7.6 3.6-4-1.5 0-1.5z';

/** Five chests and the land they stand in: every page of the album has its own. */
const Stretch = memo(function Stretch({ k, base, w, at, opened, paws, onTap }: { k: number; base: number; w: number; at: number; opened: number; paws: number; onTap: (n: number) => void }) {
  const set = ALBUM[k % ALBUM.length];
  const after = ALBUM[(k + 1) % ALBUM.length];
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
          <ItemArt item={item} size={52} />
        </span>
      )}
    </button>
  );
}

/** What is in a chest you have not reached yet (or had already). */
function Peek({ n, steps, onClose }: { n: number; steps: number; onClose: () => void }) {
  const kind: ChestKind = isBig(n) ? 'big' : 'small';
  const fill = CHESTS[kind];
  const item = isBig(n) ? bigItem(n) : null;
  const save = useGame();
  const mine = item && ownsItem(save, item);
  const togo = chestTotal(n) - steps;
  return (
    <Modal title={`${kind === 'big' ? 'Big chest' : 'Chest'} ${n}`} onClose={onClose} className="rd-peek">
      <div className="pk-art">
        <i className="ps-halo" />
        {item ? <ItemArt item={item} size={170} /> : <ChestPic kind={kind} open={n <= save.road.opened} size={170} />}
      </div>
      {item && (
        <>
          <RarityChip rarity={itemRarity(item)} />
          <h3>{itemName(item)}</h3>
          <p>{itemLine(item)}</p>
        </>
      )}
      <ul className="pk-list">
        <li>
          <b>{fill.pictures}</b> {fill.pictures > 1 ? 'pictures' : 'picture'} for the album
        </li>
        <li>
          <b>{fill.coins}</b> coins
        </li>
        <li>
          <b>1</b> snack for Duddley
        </li>
      </ul>
      <p className="pk-foot">
        {n <= save.road.opened ? (
          <>
            <CheckIcon size={20} /> Opened
          </>
        ) : mine ? (
          <>
            <CheckIcon size={20} /> Already yours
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

export function PrizeArt({ set, size }: { set: AlbumSet; size: number }) {
  if (set.prize.kind === 'skin') return <CatAvatar look={{ skin: set.prize.id }} size={size} kind="full" ring={false} />;
  return <HomePic k={`decor|${set.prize.ids[0]}`} size={size} />;
}

function AlbumView({ onPage }: { onPage: (id: string) => void }) {
  const road = useGame((s) => s.road);
  const now = followed(road);
  const free = swaps(road);
  return (
    <div className="al-view hidden-scroll">
      <p className="al-line">
        {free > 0 ? (
          <span>
            You may pick <b>{free}</b> missing {free > 1 ? 'pictures' : 'picture'} yourself!
          </span>
        ) : (
          <span>
            Chests hold pictures. {SWAP} doubles are 1 picture <b>of your choice</b>.
          </span>
        )}
        <span className="al-doubles">
          <DoublesIcon /> {road.doubles}
        </span>
      </p>
      <div className="al-grid">
        {ALBUM.map((s) => {
          const have = countIn(road, s);
          const got = road.prizes.includes(s.id);
          const ready = have === s.pictures.length && !got;
          return (
            <button
              key={s.id}
              className={`al-cover ${ready ? 'is-ready' : ''} ${got ? 'is-got' : ''}`}
              style={setStyle(s)}
              onClick={() => {
                sfx('open');
                haptic('soft');
                onPage(s.id);
              }}
              aria-label={`${s.name}, ${have} of ${s.pictures.length}`}
            >
              <span className="al-spine" />
              <span className="al-prize">
                <PrizeArt set={s} size={112} />
              </span>
              <b className="t-stroke-s">{s.name}</b>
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
    </div>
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
  const placeDecor = useGame((s) => s.placeDecor);
  const placed = useGame((s) => s.home.placed);
  const equipSkin = useGame((s) => s.equipSkin);
  const clearNew = useGame((s) => s.clearNew);
  const worn = useGame((s) => s.equippedSkin);
  const goHome = useNav((s) => s.goHome);
  const closeAll = useNav((s) => s.closeAll);
  const api = useRef<CatStageApi | null>(null);
  const hero = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState<Picture | null>(null);
  const have = countIn(road, set);
  const full = isFull(road, set);
  const got = road.prizes.includes(set.id);
  const free = swaps(road);
  const following = followed(road)?.id === set.id;
  const { prize } = set;
  const index = ALBUM.indexOf(set);
  const turn = (d: number) => {
    sfx('cardFlip');
    onPage(ALBUM[(index + d + ALBUM.length) % ALBUM.length].id);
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
    if (prize.kind === 'skin') {
      equipSkin(prize.id);
      clearNew(prize.id);
      api.current?.equipBurst();
    } else {
      prize.ids.forEach(placeDecor);
      closeAll();
      goHome(SLOT_MAP[DECOR_MAP[prize.ids[0]].slot].room);
    }
  };
  // the page turns first, then the outfit is put on: that takes a moment on a slow phone
  // until then its picture stands there
  const [turned, setTurned] = useState('');
  const [alive, setAlive] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setTurned(set.id), 280);
    return () => clearTimeout(t);
  }, [set.id]);
  const inUse = prize.kind === 'skin' ? worn === prize.id : prize.ids.every((id) => placed[DECOR_MAP[id].slot] === id);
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
        {prize.kind === 'skin' ? (
          <>
            <span className={`pg-wait ${alive === set.id ? 'is-gone' : ''}`} aria-hidden>
              <CatAvatar look={{ skin: prize.id }} size={236} kind="full" ring={false} />
            </span>
            {turned === set.id && (
              <CatStage env="pedestal" look={{ skin: prize.id }} active={live && !look} turntable fade={30} onReady={(a) => (api.current = a)} onShown={() => setAlive(set.id)} className="pg-stage" />
            )}
          </>
        ) : (
          <span className="pg-decor">
            {prize.ids.map((id, i) => (
              <HomePic key={id} k={`decor|${id}`} size={i ? 92 : 236} className={i ? `pg-small s${i}` : 'pg-main'} />
            ))}
          </span>
        )}
        <button className="pg-turn l" onClick={() => turn(-1)} aria-label="Previous page">
          ‹
        </button>
        <button className="pg-turn r" onClick={() => turn(1)} aria-label="Next page">
          ›
        </button>
        <span className="pg-name">
          <small>{got ? 'Yours!' : 'For a full page'}</small>
          <b className="t-stroke-s">{prizeName(prize)}</b>
        </span>
      </div>
      <div className="pg-sheet hidden-scroll">
        <div className="pg-grid">
          {set.pictures.map((p) => (
            <PictureCard
              key={p.id}
              p={p}
              owned={road.pics.includes(p.id)}
              tag={!road.pics.includes(p.id) && free > 0 ? <span className="pic-pick">PICK</span> : undefined}
              onClick={() => {
                sfx('select');
                haptic('soft');
                setLook(p);
              }}
            />
          ))}
        </div>
        <p className="pg-tag">{set.tagline}</p>
      </div>
      <div className="pg-foot">
        {full && !got ? (
          <Btn variant="gold" size="l" shine sound={null} onClick={claim}>
            CLAIM
          </Btn>
        ) : got ? (
          inUse ? (
            <span className="equipped-badge">
              <CheckIcon /> {prize.kind === 'skin' ? 'WEARING IT' : "IN DUDDLEY'S HOUSE"}
            </span>
          ) : (
            <Btn variant="mint" shine icon={prize.kind === 'skin' ? <HangerIcon /> : <TabHomeIcon />} sound={null} onClick={use}>
              {prize.kind === 'skin' ? 'WEAR IT' : 'PUT IT IN HIS HOUSE'}
            </Btn>
          )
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
            <PictureCard p={look} owned={road.pics.includes(look.id)} className="is-large" />
            {road.pics.includes(look.id) ? (
              <p>{look.gold ? `The golden one of ${set.name}.` : `Number ${look.id.split('-').pop()} of ${set.name}.`}</p>
            ) : free > 0 ? (
              <>
                <p>
                  Hand in {SWAP} doubles for this one? You have <b>{road.doubles}</b>.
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
                    burstAt(document.querySelector('.pic-modal .pic-card'), 24, 130);
                  }}
                >
                  YES, THIS ONE
                </Btn>
              </>
            ) : (
              <p>
                Not found yet. It is in one of the chests, or you pick it for {SWAP} doubles (you have <b>{road.doubles}</b>).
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
