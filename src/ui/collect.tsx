/**
 * Presents that wait: what the pass and the collection have ready for you.
 * A bar on the front page, a table full of parcels to open one by one (or all
 * in one go), and the collector's card in the Locker.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNav } from '../app/nav';
import { TIERS, passOver, rewardName, rewardRarity, tierAt, waitingTiers, type PassReward } from '../config/battlepass';
import { COLLECTABLE, collected, collectorProgress, waitingMilestones } from '../config/collector';
import { RARITIES } from '../config/cosmetics';
import { haptic, sfx } from '../core/feedback';
import { chestsToOpen, chestsWaiting } from '../core/road';
import { useGame } from '../core/store';
import { Btn, CountUp, burstAt, coinShower } from './components';
import { confetti } from './confetti';
import { CheckIcon, ClockIcon, CloseIcon, CoinIcon, HangerIcon } from './icons';
import { EnergyIcon, RewardArt, isWorn, wearReward } from './pass';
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
    ...waitingMilestones(s).map((m) => ({ key: `m${m.at}`, at: m.at, reward: { kind: 'coins', amount: m.coins } as PassReward })),
  ];
}
/** what waits to be picked up right now */
export function useParcels(): Parcel[] {
  const pass = useGame((s) => s.pass);
  const flags = useGame((s) => s.flags);
  const n = useGame(collected);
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

/* ---------------- the table with parcels ---------------- */

function Box({ color, deep }: { color: string; deep: string }) {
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
export function CollectSheet({ onClose, onLeave }: { onClose: () => void; onLeave?: () => void }) {
  const push = useNav((s) => s.push);
  const claimTier = useGame((s) => s.claimTier);
  const claimMilestone = useGame((s) => s.claimMilestone);
  const waiting = useParcels();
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
      <CollectorCard quiet />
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
export function CollectScreen() {
  return <CollectSheet onClose={useNav((s) => s.pop)} />;
}

/* ---------------- how far the collection is ---------------- */

/** So many of so many, the next present, and what is closest by. */
export function CollectorCard({ quiet }: { quiet?: boolean }) {
  const push = useNav((s) => s.push);
  const n = useGame(collected);
  const energy = useGame((s) => s.pass.energy);
  const list = useParcels();
  const { over } = useSeason();
  const p = collectorProgress(n);
  const near = over ? undefined : TIERS.slice(tierAt(energy)).find((t) => t.reward.kind !== 'coins');
  return (
    <div className={`collector ${quiet ? 'is-quiet' : ''}`}>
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
      {!quiet && list.length > 0 && (
        <button className="co-near is-ready" onClick={() => (sfx('open'), push({ kind: 'collect' }))}>
          <RewardArt reward={best(list).reward} size={44} />
          <span>
            <b>{list.length === 1 ? 'A present is waiting' : `${list.length} presents are waiting`}</b>
            <small>Open them and they are yours</small>
          </span>
          <em>OPEN</em>
        </button>
      )}
      {!quiet && !list.length && near && (
        <button className="co-near" onClick={() => (sfx('open'), push({ kind: 'battlepass', tier: near.tier }))}>
          <RewardArt reward={near.reward} size={44} />
          <span>
            <b>{rewardName(near.reward)}</b>
            <small>
              Only {(near.total - energy).toLocaleString('en-US')} <EnergyIcon size={14} /> to go
            </small>
          </span>
          <em className="is-calm">Tier {near.tier}</em>
        </button>
      )}
    </div>
  );
}
