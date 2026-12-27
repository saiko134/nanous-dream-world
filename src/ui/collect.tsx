/**
 * Presents that wait: what the pass and the collection have ready for you.
 * A bar on the front page, a table full of parcels to open one by one (or all
 * in one go), with how far the collection is underneath.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMenu, useNav } from '../app/nav';
import { passOver, rewardName, rewardRarity, waitingTiers, type PassReward } from '../config/battlepass';
import { COLLECTABLE, collected, collectorProgress, waitingMilestones } from '../config/collector';
import { RARITIES } from '../config/cosmetics';
import { haptic, sfx } from '../core/feedback';
import { chestsToOpen, chestsWaiting } from '../core/road';
import { useGame } from '../core/store';
import { Btn, CountUp, burstAt, coinShower } from './components';
import { confetti } from './confetti';
import { CheckIcon, ClockIcon, CloseIcon, CoinIcon, HangerIcon } from './icons';
import { RewardArt, isWorn, wearReward } from './pass';
import { ChestPic } from './road';
import { useSeason } from './useSeason';

interface Parcel {
  key: string;
  /** a tier of the pass, or a present for collecting */
  tier?: number;
  at?: number;
  reward: PassReward;
}

function parcels(): Parcel[] {
  const s = useGame.getState();
  return [
    ...(passOver() ? [] : waitingTiers(s.pass)).map((t) => ({ key: `t${t.tier}`, tier: t.tier, reward: t.reward })),
    ...waitingMilestones(s).map((m) => ({ key: `m${m.at}`, at: m.at, reward: (m.skin && !s.ownedSkins.includes(m.skin) ? { kind: 'skin', id: m.skin } : { kind: 'coins', amount: m.coins }) as PassReward })),
  ];
}
/** what waits to be picked up right now */
export function useParcels(): Parcel[] {
  const pass = useMenu((s) => s.pass);
  const flags = useMenu((s) => s.flags);
  const n = useMenu(collected);
  const { over } = useSeason();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(parcels, [pass, flags, n, over]);
}

const shine = (r: PassReward) => RARITIES[rewardRarity(r)];
const best = (l: Parcel[]) => l.reduce((a, b) => (shine(b.reward).order > shine(a.reward).order ? b : a));

/* ---------------- on the front page ---------------- */

/** The bar under the island. Only there when something waits. */
export function CollectBar() {
  const push = useNav((s) => s.push);
  const list = useParcels();
  const clock = useSeason();
  if (!list.length) return null;
  const top = best(list);
  const rest = list.filter((p) => p !== top).slice(0, 2);
  const pass = list.some((p) => p.tier);
  return (
    <button
      className={`collect-bar ${pass && clock.soon ? 'is-soon' : ''}`}
      onClick={() => {
        sfx('open');
        haptic('soft');
        push({ kind: 'collect' });
      }}
      aria-label={`${list.length} presents to open`}
    >
      <i className="cb-rays" aria-hidden />
      <span className="cb-pics" aria-hidden>
        {[...rest, top].map((p, i, all) => (
          <span key={p.key} className={i === all.length - 1 ? 'is-top' : ''} style={{ ['--i' as string]: i, ['--n' as string]: all.length }}>
            <RewardArt reward={p.reward} size={i === all.length - 1 ? 62 : 46} />
          </span>
        ))}
      </span>
      <span className="cb-text">
        <b>{list.length === 1 ? (top.reward.kind === 'coins' ? 'A present for you!' : `${rewardName(top.reward)} is yours!`) : `${list.length} presents are yours!`}</b>
        <small>
          {pass ? (
            <>
              <ClockIcon /> {clock.soon ? `Last chance: ${clock.left}` : `Pick up within ${clock.left}`}
            </>
          ) : (
            'For your collection'
          )}
        </small>
      </span>
      <span className="cb-go">OPEN</span>
    </button>
  );
}

/** a present without hard lines, with a golden ribbon: the evening garden asks for something softer than the parcels on the table */
function SoftGift({ color, deep }: { color: string; deep: string }) {
  const id = `sg-${color.slice(1)}`;
  return (
    <svg viewBox="0 0 100 100" className="cl-box" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0b0" />
          <stop offset="0.5" stopColor="#ffc94f" />
          <stop offset="1" stopColor="#e0902c" />
        </linearGradient>
      </defs>
      <path d="M14 46h72v40a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z" fill={`url(#${id})`} stroke={deep} strokeWidth="1.500" />
      <path d="M62 46h24v40a8 8 0 0 1-8 8H62z" fill="#160a4a" opacity="0.16" />
      <path d="M20 52v30" stroke="#fff" strokeWidth="3.500" opacity="0.4" />
      <path d="M41 46h18v48H41z" fill={`url(#${id}g)`} />
      <path d="M45 48v44" stroke="#fff" strokeWidth="2.500" opacity="0.6" />
      <rect x="8" y="30" width="84" height="20" rx="7" fill={`url(#${id})`} stroke={deep} strokeWidth="1.500" />
      <path d="M14 34.500h72" stroke="#fff" strokeWidth="3" opacity="0.5" />
      <path d="M8.500 48h83" stroke="#160a4a" strokeWidth="3" opacity="0.14" />
      <path d="M40 30h20v20H40z" fill={`url(#${id}g)`} />
      <path d="M44 31.500v17" stroke="#fff" strokeWidth="2.500" opacity="0.6" />
      <g fill={`url(#${id}g)`} stroke="#c67c22" strokeWidth="1.500">
        <path d="M49 28C34 30 18 26 18 15 18 5 32 2 40 11c4.500 5 7.500 11 9 17z" />
        <path d="M51 28c15 2 31-2 31-13C82 5 68 2 60 11c-4.500 5-7.500 11-9 17z" />
      </g>
      <path d="M44 25C35 25 25 22 25 15.500 25 10.500 32 9 37 14c3.500 3.500 5.500 7 7 11zM56 25c9 0 19-3 19-9.500C75 10.500 68 9 63 14c-3.500 3.500-5.500 7-7 11z" fill="#c67c22" opacity="0.5" />
      <path d="M22.500 13c1-4.500 6-6 10-4M66 8.500c3-2 8-1.500 10 1" stroke="#fff" strokeWidth="2.500" fill="none" opacity="0.85" />
      <rect x="42" y="20" width="16" height="14" rx="6" fill={`url(#${id}g)`} stroke="#c67c22" strokeWidth="1.500" />
      <path d="M46 24.500h5" stroke="#fff" strokeWidth="2.500" opacity="0.9" />
    </svg>
  );
}

/** A parcel in Dudley's garden, for what collecting brought. (The rewards of the pass have their own place, right below.) */
export function HubGift() {
  const push = useNav((s) => s.push);
  const list = useParcels().filter((p) => p.at);
  if (!list.length) return null;
  return (
    <button
      className="hub-gift"
      onClick={() => {
        sfx('open');
        haptic('medium');
        push({ kind: 'collect', album: true });
      }}
      aria-label={list.length === 1 ? 'Open your present' : `Open your ${list.length} presents`}
    >
      <i aria-hidden />
      <SoftGift color="#5c93ff" deep="#2f52cf" />
      {list.length > 1 && <em>{list.length}</em>}
      <small>OPEN</small>
    </button>
  );
}

/* ---------------- the table with parcels ---------------- */

export function Box({ color, deep }: { color: string; deep: string }) {
  return (
    <svg viewBox="0 0 100 100" className="cl-box" aria-hidden>
      <ellipse cx="50" cy="93" rx="36" ry="6" fill="#0b0720" opacity="0.45" />
      <g className="cl-body">
        <path d="M15 44H85V84Q85 92 77 92H23Q15 92 15 84Z" fill={color} stroke="#1c1036" strokeWidth="4" strokeLinejoin="round" />
        <path d="M60 46H83V84Q83 90 77 90H60Z" fill={deep} opacity="0.55" />
        <path d="M42 45H58V91H42Z" fill="#fff6da" stroke="#1c1036" strokeWidth="3" />
        <path d="M52 46H57V90H52Z" fill="#f0c469" />
        <path d="M21 52Q22 70 21 82" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.6" />
      </g>
      <g className="cl-lid">
        <path d="M9 32Q9 27 14 27H86Q91 27 91 32V43Q91 48 86 48H14Q9 48 9 43Z" fill={color} stroke="#1c1036" strokeWidth="4" strokeLinejoin="round" />
        <path d="M60 29H86Q89 29 89 32V43Q89 46 86 46H60Z" fill={deep} opacity="0.5" />
        <path d="M41 27H59V48H41Z" fill="#fff6da" stroke="#1c1036" strokeWidth="3" />
        <path d="M14 33H36" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
        <g fill="#fff6da" stroke="#1c1036" strokeWidth="3.6" strokeLinejoin="round">
          <path d="M50 27C36 27 22 21 24 11C26 2 42 5 50 27Z" />
          <path d="M50 27C64 27 78 21 76 11C74 2 58 5 50 27Z" />
          <circle cx="50" cy="25" r="6.5" fill="#f0c469" />
        </g>
        <path d="M31 12C35 11 40 16 44 21M69 12C65 11 60 16 56 21" stroke="#e0a94c" strokeWidth="3" strokeLinecap="round" fill="none" />
      </g>
    </svg>
  );
}

function ParcelCard({ p, open, delay, onOpen }: { p: Parcel; open: boolean; delay: number; onOpen: (p: Parcel) => void }) {
  const c = shine(p.reward);
  const ref = useRef<HTMLDivElement>(null);
  const worn = useGame((s) => isWorn(p.reward, s));
  const wearable = p.reward.kind === 'skin' || p.reward.kind === 'accessory';
  useEffect(() => {
    if (!open) return;
    burstAt(ref.current, shine(p.reward).order >= 2 ? 18 : 11, 86);
    if (p.reward.kind === 'coins') coinShower(ref.current, 8, 0.5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <div
      className={`cl-card ${open ? 'is-open' : ''} rar-${rewardRarity(p.reward)}`}
      ref={ref}
      style={{ ['--rc' as string]: c.color, ['--rd' as string]: c.deep, ['--rg' as string]: c.glow, animationDelay: `${delay}ms` }}
    >
      {open ? (
        <>
          <i className="cl-halo" aria-hidden />
          <span className="cl-art">
            <RewardArt reward={p.reward} size={wearable ? 64 : 74} />
          </span>
          <b>{rewardName(p.reward)}</b>
          {wearable ? (
            <button
              className={`cl-wear ${worn ? 'is-on' : ''}`}
              disabled={worn}
              onClick={(e) => {
                wearReward(p.reward);
                burstAt(e.currentTarget, 10, 50);
              }}
            >
              {worn ? <CheckIcon /> : <HangerIcon />}
              {worn ? 'Wearing' : 'Wear it'}
            </button>
          ) : (
            <small>{p.reward.kind === 'sticker' ? 'Podium sticker' : p.at ? `${p.at} things collected` : 'In your purse'}</small>
          )}
        </>
      ) : (
        <button className="cl-shut" onClick={() => onOpen(p)} aria-label={`Open present ${p.tier ? `of tier ${p.tier}` : 'for your collection'}`}>
          <Box color={c.order ? c.color : '#ffcf5e'} deep={c.order ? c.deep : '#e07f1f'} />
          <em>{p.tier ? `Tier ${p.tier}` : `${p.at} collected!`}</em>
        </button>
      )}
    </div>
  );
}

/** Everything that waits, wrapped up. `onLeave` closes whatever is underneath as well (a finished level). */
export function CollectSheet({ onClose, onLeave, album }: { onClose: () => void; onLeave?: () => void; /** only the presents for collecting */ album?: boolean }) {
  const push = useNav((s) => s.push);
  const claimTier = useGame((s) => s.claimTier);
  const claimMilestone = useGame((s) => s.claimMilestone);
  const parcels = useParcels();
  const waiting = useMemo(() => (album ? parcels.filter((p) => p.at) : parcels), [parcels, album]);
  const chests = useGame((s) => chestsToOpen(s.road));
  // what was on the table when it opened; a present for collecting may join while the parcels are opened
  const [table, setTable] = useState(waiting);
  const [open, setOpen] = useState<string[]>([]);
  const busy = useRef<number[]>([]);
  // a late arrival is worth a look
  const list = useRef<HTMLDivElement>(null);
  const many = useRef(table.length);
  useEffect(() => {
    if (table.length > many.current) list.current?.scrollTo({ top: 9999, behavior: 'smooth' });
    many.current = table.length;
  }, [table.length]);
  useEffect(() => {
    setTable((t) => {
      const more = waiting.filter((p) => !t.some((q) => q.key === p.key));
      if (more.length) sfx('milestone');
      return more.length ? [...t, ...more] : t;
    });
  }, [waiting]);
  useEffect(() => {
    sfx('open');
    const timers = busy.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  const take = useCallback(
    (p: Parcel) => {
      const ok = p.tier ? claimTier(p.tier) : claimMilestone(p.at!);
      if (!ok) return;
      const order = shine(p.reward).order;
      sfx('boxOpen');
      if (p.reward.kind === 'coins') sfx('coin', { delay: 0.12 });
      else sfx('cardNew', { delay: 0.1, pitch: 0.9 + order * 0.08 });
      haptic(order >= 2 ? 'success' : 'medium');
      if (p.reward.kind === 'skin') {
        sfx('unlock', { delay: 0.2 });
        confetti();
      }
      setOpen((l) => [...l, p.key]);
    },
    [claimTier, claimMilestone],
  );
  const shut = table.filter((p) => !open.includes(p.key));
  const all = () => {
    haptic('light');
    // the best one last
    [...shut].sort((a, b) => shine(a.reward).order - shine(b.reward).order).forEach((p, i) => busy.current.push(window.setTimeout(() => take(p), i * Math.min(260, 2400 / shut.length))));
  };
  const leave = (go: () => void) => {
    go();
    if (onLeave) onLeave();
  };

  return createPortal(
    <div className="collect-sheet" role="dialog" aria-modal="true" aria-label="Presents to open">
      <i className="cl-rays" aria-hidden />
      <Btn round size="s" variant="lav" className="cl-close" icon={<CloseIcon />} sound="close" onClick={onClose} ariaLabel="Close" />
      <header>
        <h2 className="t-stroke">{shut.length ? 'All yours!' : 'What a haul!'}</h2>
        <p>{shut.length ? 'Tap a present to open it' : 'Everything is in your Locker'}</p>
      </header>
      <div className={`cl-table hidden-scroll n${Math.min(4, table.length)}`} ref={list}>
        {table.map((p, i) => (
          <ParcelCard key={p.key} p={p} open={open.includes(p.key)} delay={Math.min(i, 12) * 55} onOpen={take} />
        ))}
      </div>
      <CollectorLine />
      <div className="cl-foot">
        {shut.length > 0 ? (
          <Btn variant="gold" size="l" shine sound={null} onClick={all}>
            {shut.length > 1 ? `OPEN ALL ${shut.length}` : 'OPEN'}
          </Btn>
        ) : (
          <>
            <Btn variant="gold" size="l" shine sound="select" onClick={onClose}>
              NICE!
            </Btn>
            {chests > 0 && (
              <Btn variant="lav" icon={<ChestPic kind="small" size={34} />} sound="open" onClick={() => leave(() => (onClose(), push({ kind: 'road', open: chestsWaiting(useGame.getState().road)[0]?.from })))}>
                {chests} {chests === 1 ? 'chest' : 'chests'} too
              </Btn>
            )}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
export function CollectScreen({ album }: { album?: boolean }) {
  return <CollectSheet onClose={useNav((s) => s.pop)} album={album} />;
}

/* ---------------- how far the collection is ---------------- */

/** So many of so many, and the next present. */
function CollectorLine() {
  const n = useGame(collected);
  const p = collectorProgress(n);
  return (
    <div className="collector is-quiet">
      <div className="co-line">
        <b>
          <CountUp value={n} /> <small>of {COLLECTABLE} collected</small>
        </b>
        <span className="co-bar">
          <i style={{ width: `${Math.max(3, p.part * 100)}%` }} />
        </span>
        <span className="co-next">
          {p.next ? (
            <>
              <small>at {p.next.at}</small>
              <b>
                {p.next.coins} <CoinIcon />
              </b>
            </>
          ) : (
            <CheckIcon />
          )}
        </span>
      </div>
    </div>
  );
}
