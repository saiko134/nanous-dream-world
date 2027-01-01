/**
 * The pass: free tiers. The chosen reward stands on the stage (outfits
 * and accessories on Dudley himself, stickers on a podium block), below it the
 * energy bar, the track with all tiers and today's missions.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TAB, useNav, usePlayerLook } from '../app/nav';
import { slideTabs } from '../ui/slide';
import {
  ENERGY,
  LAST_TIER,
  PASS,
  REWARD_KIND,
  TIERS,
  dayKey,
  missionsFor,
  rewardName,
  rewardRarity,
  rewardTagline,
  tierProgress,
  waitingTiers,
  type Metric,
  type PassReward,
  type PassState,
  type PassTier,
} from '../config/battlepass';
import { RARITIES, SKIN_MAP, SKIN_OCCUPIES, type AccessorySlot, type SkinId } from '../config/cosmetics';
import { ENDLESS_GAMES, GAMES, isLevelGame } from '../config/games';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { STORY_LENGTH, storyOpen } from '../core/campaign';
import { nextLevelIndex, useGame } from '../core/store';
import { sfx, haptic } from '../core/feedback';
import { Btn, CountUp, RarityChip, burstAt, coinShower } from '../ui/components';
import { BackIcon, CheckIcon, ClockIcon, HangerIcon, LockIcon, PlayIcon, PodiumIcon } from '../ui/icons';
import { CoinPile, PassLogo, PASS_ENV, PassSky, EnergyIcon, RewardArt, isWorn, rewardLook, rewardTint, wearReward } from '../ui/pass';
import { Sticker } from '../ui/stickers';
import { useCountdown } from '../ui/useCountdown';
import { useSeason } from '../ui/useSeason';
import { confetti } from '../ui/confetti';

const hides = (skin: string, slot: string) => !!SKIN_OCCUPIES[skin as SkinId]?.includes(slot as AccessorySlot);

export function BattlePassScreen({ tier }: { tier?: number }) {
  const pop = useNav((s) => s.pop);
  const onTop = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'battlepass');
  const pass = useGame((s) => s.pass);
  const claimTier = useGame((s) => s.claimTier);
  const clearPassNews = useGame((s) => s.clearPassNews);
  const mine = usePlayerLook();
  const clock = useSeason();
  const over = clock.over;
  const waiting = useMemo(() => (over ? [] : waitingTiers(pass)), [pass, over]);
  const at = tierProgress(pass.energy);
  // opens on what is worth looking at: a reward that waits, else the next one (a newcomer sees the big prize)
  const [sel, setSel] = useState(() => tier ?? waiting[0]?.tier ?? (over && pass.claimed.length ? Math.max(...pass.claimed) : pass.energy ? Math.min(LAST_TIER, at.tier + 1) : LAST_TIER));
  const [view, setView] = useState<'rewards' | 'missions'>('rewards');
  const [haul, setHaul] = useState<PassTier[] | null>(null);
  const [flash, setFlash] = useState(0);
  const api = useRef<CatStageApi | null>(null);
  const hero = useRef<HTMLDivElement>(null);

  const t = TIERS[sel - 1];
  const r = t.reward;
  const tint = rewardTint(r);
  const onCat = r.kind === 'skin' || r.kind === 'accessory' || r.kind === 'style';
  const missionsDone = pass.day.date === dayKey() ? pass.day.done.length : 0;

  useEffect(() => clearPassNews(), [clearPassNews]);

  const select = useCallback((n: number) => {
    sfx('select', { pitch: 0.9 + (n / LAST_TIER) * 0.35 });
    haptic('soft');
    setSel(n);
  }, []);

  // a new outfit arrives with a stroke of lightning
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!onCat) return;
    if (r.kind === 'skin') api.current?.strike();
    api.current?.cat.fx.burst('sparkle', 8);
    api.current?.play('happy');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);

  const celebrate = (got: PassReward) => {
    setFlash((n) => n + 1);
    haptic('success');
    api.current?.strike();
    if (got.kind === 'coins') {
      sfx('purchase');
      coinShower(hero.current, 14, 0.5);
      return;
    }
    sfx('unlock');
    if (got.kind === 'skin') {
      sfx('confetti');
      confetti();
    }
    if (got.kind === 'sticker' || got.kind === 'decor' || got.kind === 'chest') burstAt(hero.current, 22, 130);
    else api.current?.equipBurst();
  };
  const claim = () => {
    const got = claimTier(sel);
    if (got) celebrate(got);
  };
  const claimAll = () => {
    const list = waiting.filter((x) => claimTier(x.tier));
    if (!list.length) return;
    setFlash((n) => n + 1);
    sfx('unlock');
    sfx('confetti');
    haptic('success');
    confetti();
    api.current?.strike();
    setHaul(list);
    // the best of the lot stays on the stage
    setSel(list.reduce((a, b) => (RARITIES[rewardRarity(b.reward)].order >= RARITIES[rewardRarity(a.reward)].order ? b : a)).tier);
  };

  return (
    <div className="full-screen ps-screen" style={{ ['--tint' as string]: tint }}>
      <PassSky tint={tint} />
      <header className="screen-head ps-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <div className="ps-logo">
          <PassLogo width="100%" />
        </div>
        <span className="ps-free">FREE</span>
        <span className={`ps-time ${over ? 'is-over' : clock.soon ? 'is-soon' : ''}`} role="timer">
          <ClockIcon />
          {over ? 'This season is over' : `Ends in ${clock.left}`}
        </span>
      </header>

      <div className="ps-hero" ref={hero}>
        <div className={`ps-stage ${onCat ? '' : 'is-off'}`}>
          <CatStage env={PASS_ENV} look={rewardLook(r, mine, hides)} tint={tint} fade={44} active={onTop && onCat} turntable onReady={(a) => (api.current = a)} />
        </div>
        {r.kind === 'sticker' && (
          <div className="ps-show" key={sel}>
            <i className="ps-halo" />
            <Sticker id={r.id} className="ps-bigsticker" />
          </div>
        )}
        {r.kind === 'coins' && (
          <div className="ps-show" key={sel}>
            <i className="ps-halo" />
            <span className="ps-bigcoins">
              <CoinPile amount={r.amount} size={170} />
            </span>
          </div>
        )}
        {(r.kind === 'decor' || r.kind === 'chest') && (
          <div className="ps-show" key={sel}>
            <i className="ps-halo" />
            <span className="ps-bigthing">
              <RewardArt reward={r} size={210} />
            </span>
          </div>
        )}
        {flash > 0 && <i className="ps-flash" key={flash} />}
        <div className="ps-info">
          <span className="ps-chips">
            <b className="ps-tierchip">TIER {sel}</b>
            <RarityChip rarity={rewardRarity(r)} />
            <em>{REWARD_KIND[r.kind]}</em>
          </span>
          <h2 className="t-stroke" key={sel}>
            {rewardName(r)}
          </h2>
          <p>{rewardTagline(r)}</p>
        </div>
      </div>

      <div className="ps-action">
        <TierAction
          t={t}
          over={over}
          waiting={waiting.length}
          energy={pass.energy}
          claimed={pass.claimed.includes(sel)}
          onClaim={claim}
          onClaimAll={claimAll}
          onWorn={() => api.current?.equipBurst()}
        />
      </div>

      <div className="ps-panel">
        <EnergyBar energy={pass.energy} />
        <div className="chip-tabs ps-tabs" {...slideTabs(over ? 1 : 2, view === 'rewards' ? 0 : 1, (i) => (sfx('tab'), setView(i ? 'missions' : 'rewards')))}>
          <button className={view === 'rewards' ? 'on' : ''} onClick={() => (sfx('tab'), setView('rewards'))}>
            Rewards {pass.claimed.length}/{LAST_TIER}
          </button>
          {!over && (
            <button className={view === 'missions' ? 'on' : ''} onClick={() => (sfx('tab'), setView('missions'))}>
              Daily missions {missionsDone}/3
            </button>
          )}
        </div>
        {view === 'rewards' || over ? (
          <Track energy={over ? 0 : pass.energy} claimed={pass.claimed} sel={sel} onSelect={select} />
        ) : (
          <Missions day={pass.day} unit={<EnergyIcon size={20} />} word="energy" />
        )}
      </div>
      {haul && <Haul list={haul} onClose={() => setHaul(null)} />}
    </div>
  );
}

/** What you can do with the chosen reward right now. */
function TierAction({
  t,
  over,
  waiting,
  energy,
  claimed,
  onClaim,
  onClaimAll,
  onWorn,
}: {
  t: PassTier;
  over: boolean;
  waiting: number;
  energy: number;
  claimed: boolean;
  onClaim: () => void;
  onClaimAll: () => void;
  onWorn: () => void;
}) {
  const push = useNav((s) => s.push);
  const closeAll = useNav((s) => s.closeAll);
  const setTab = useNav((s) => s.setTab);
  const chests = useGame((s) => s.road.gifts.length);
  const r = t.reward;
  const worn = useGame((s) => isWorn(r, s));
  const all =
    waiting > 1 ? (
      <Btn variant="cream" className="ps-all" sound={null} onClick={onClaimAll}>
        Claim all {waiting}
      </Btn>
    ) : null;

  if (!claimed && over)
    return (
      <span className="ps-locked">
        <LockIcon />
        <span>Not collected in time</span>
      </span>
    );
  if (!claimed && energy >= t.total)
    return (
      <>
        <Btn variant="gold" size="l" shine sound={null} className="ps-claim" onClick={onClaim}>
          CLAIM
        </Btn>
        {all}
      </>
    );
  if (!claimed)
    return (
      <>
        <span className="ps-locked">
          <LockIcon />
          <span>
            <b>{(t.total - energy).toLocaleString('en-US')}</b> energy to go
          </span>
          <EnergyIcon size={22} />
        </span>
        {all ?? (waiting === 1 ? all : null)}
      </>
    );

  const wear = () => {
    wearReward(r);
    onWorn();
  };
  return (
    <>
      {r.kind === 'coins' ? (
        <span className="equipped-badge">
          <CheckIcon /> COLLECTED
        </span>
      ) : r.kind === 'chest' ? (
        <Btn variant="mint" shine sound="open" onClick={() => push({ kind: 'road', open: chests ? 'week' : undefined })}>
          {chests ? 'OPEN IT' : 'To the Dream Road'}
        </Btn>
      ) : r.kind === 'decor' ? (
        <Btn
          variant="mint"
          shine
          sound="open"
          onClick={() => {
            closeAll();
            setTab(TAB.home);
          }}
        >
          Put it in his house
        </Btn>
      ) : r.kind === 'sticker' ? (
        <Btn variant="mint" shine icon={<PodiumIcon />} sound="open" onClick={() => push({ kind: 'podium' })}>
          Stick it on my podium
        </Btn>
      ) : worn ? (
        <span className="equipped-badge">
          <CheckIcon /> WEARING IT
        </span>
      ) : (
        <Btn variant="mint" shine icon={<HangerIcon />} sound={null} onClick={wear}>
          WEAR IT
        </Btn>
      )}
      {all}
    </>
  );
}

export function EnergyBar({ energy }: { energy: number }) {
  const p = tierProgress(energy);
  return (
    <div className="ps-energy">
      <span className="ps-node is-on">{p.tier}</span>
      <div className="ps-bar">
        <i style={{ width: `${p.done ? 100 : Math.max(p.have ? 4 : 0, p.part * 100)}%` }} />
        <span>
          <EnergyIcon size={18} />
          {p.done ? (
            `All ${LAST_TIER} tiers reached!`
          ) : (
            <>
              <CountUp value={p.have} /> / {p.need} {PASS.energy.toLowerCase()}
            </>
          )}
        </span>
      </div>
      <span className={`ps-node ${p.done ? 'is-on' : ''}`}>{p.done ? <CheckIcon /> : p.tier + 1}</span>
    </div>
  );
}

/* ---------------- the track ---------------- */

const part = (n: number) => Math.min(1, Math.max(0, n));

function Track({ energy, claimed, sel, onSelect }: { energy: number; claimed: number[]; sel: number; onSelect: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef(true);
  // the chosen card slides to the middle
  useEffect(() => {
    const el = ref.current;
    const card = el?.children[sel - 1] as HTMLElement | undefined;
    if (!el || !card) return;
    el.scrollTo({ left: card.offsetLeft + card.offsetWidth / 2 - el.clientWidth / 2, behavior: start.current ? 'auto' : 'smooth' });
    start.current = false;
  }, [sel]);
  return (
    <div className="ps-track h-scroll hidden-scroll" ref={ref}>
      {TIERS.map((t, i) => {
        const p = (energy - (t.total - t.cost)) / t.cost;
        const next = TIERS[i + 1] ? (energy - t.total) / TIERS[i + 1].cost : 0;
        return (
          <TierCard
            key={t.tier}
            t={t}
            // the line between two tiers is half on this card, half on the next
            left={part((p - 0.5) * 2)}
            right={part(next * 2)}
            state={claimed.includes(t.tier) ? 'got' : p >= 1 ? 'ready' : 'locked'}
            selected={sel === t.tier}
            onSelect={onSelect}
          />
        );
      })}
    </div>
  );
}

const TierCard = memo(function TierCard({
  t,
  left,
  right,
  state,
  selected,
  onSelect,
}: {
  t: PassTier;
  left: number;
  right: number;
  state: 'got' | 'ready' | 'locked';
  selected: boolean;
  onSelect: (n: number) => void;
}) {
  const rar = rewardRarity(t.reward);
  const big = t.reward.kind === 'skin';
  const c = RARITIES[rar];
  return (
    <button
      className={`ps-card is-${state} rar-${rar} ${big ? 'is-big' : ''} ${selected ? 'is-selected' : ''}`}
      style={{ ['--rc' as string]: c.color, ['--rd' as string]: c.deep, ['--rg' as string]: c.glow, ['--ct' as string]: rewardTint(t.reward) }}
      onClick={() => onSelect(t.tier)}
      aria-label={`Tier ${t.tier}: ${rewardName(t.reward)}`}
      aria-pressed={selected}
    >
      <span className="ps-line">
        {t.tier > 1 && (
          <i className="l">
            <b style={{ transform: `scaleX(${left})` }} />
          </i>
        )}
        {t.tier < LAST_TIER && (
          <i className="r">
            <b style={{ transform: `scaleX(${right})` }} />
          </i>
        )}
        <em className={`ps-node ${state === 'locked' ? '' : 'is-on'}`}>{t.tier}</em>
      </span>
      <span className="ps-box">
        <RewardArt reward={t.reward} size={big ? 86 : 62} />
        <small>{t.reward.kind === 'coins' ? t.reward.amount.toLocaleString('en-US') : rewardName(t.reward)}</small>
        {state === 'got' && <CheckIcon className="ps-mark" />}
        {state === 'locked' && <LockIcon className="ps-mark is-lock" />}
        {state === 'ready' && <span className="ps-ready">CLAIM</span>}
      </span>
    </button>
  );
});

/* ---------------- missions ---------------- */

/** Today's three missions. They count for the pass and for the Dream Road at the same time. */
export function Missions({ day: kept, unit, word }: { day: PassState['day']; unit: ReactNode; word: string }) {
  const closeAll = useNav((s) => s.closeAll);
  const startGame = useNav((s) => s.startGame);
  const push = useNav((s) => s.push);
  const story = useGame((s) => storyOpen(s.records, s.camp) && (s.camp.done < STORY_LENGTH || s.camp.day === dayKey()));
  const today = dayKey();
  const left = useCountdown();
  const day = kept.date === today ? kept : { counts: {} as Partial<Record<Metric, number>>, done: [] as string[] };
  return (
    <div className="ps-missions hidden-scroll">
      {missionsFor(today, story).map((m) => {
        const done = day.done.includes(m.id);
        const have = Math.min(m.goal, day.counts[m.metric] ?? 0);
        const game = m.game;
        return (
          <div key={m.id} className={`ps-mission ${done ? 'is-done' : ''}`}>
            <span className="ps-mtext">
              <b>{m.label}</b>
              <span className="ps-mbar">
                <i style={{ width: `${(done ? 1 : have / m.goal) * 100}%` }} />
                <small>{done ? 'Done!' : `${have.toLocaleString('en-US')} / ${m.goal.toLocaleString('en-US')}`}</small>
              </span>
            </span>
            <span className="ps-mpay">
              +{ENERGY.mission}
              {unit}
            </span>
            {done ? (
              <CheckIcon className="ps-mcheck" />
            ) : (
              <Btn
                round
                size="s"
                variant="mint"
                icon={<PlayIcon />}
                sound="select"
                ariaLabel={`Play for: ${m.label}`}
                onClick={() => {
                  // no game named: any will do, so back to the four of them
                  closeAll();
                  if (m.metric === 'story') push({ kind: 'campaign', go: true });
                  if (game) startGame(game, isLevelGame(game) ? nextLevelIndex(useGame.getState(), game) : 0);
                }}
              />
            )}
          </div>
        );
      })}
      <p className="ps-rules">
        New missions in {left}. Every game gives {word} too:
        <span>
          <i>
            New level <b>+{ENERGY.firstClear}</b>
          </i>
          <i>
            Again <b>+{ENERGY.replay}</b>
          </i>
          <i>
            New star <b>+{ENERGY.star}</b>
          </i>
          <i>
            {ENDLESS_GAMES.map((g) => GAMES[g].short).join(', ')} <b>≤{ENERGY.blocksMax}</b>
          </i>
        </span>
      </p>
    </div>
  );
}

/* ---------------- claim all ---------------- */

function Haul({ list, onClose }: { list: PassTier[]; onClose: () => void }) {
  return (
    <div className="ps-haul is-abs" role="dialog" aria-label="Rewards collected">
      <PassSky embers={10} />
      <h2 className="t-stroke">All yours!</h2>
      <div className="ps-haul-grid hidden-scroll">
        {list.map((t, i) => {
          const c = RARITIES[rewardRarity(t.reward)];
          return (
            <span
              key={t.tier}
              className={`ps-got ${t.reward.kind === 'skin' ? 'is-big' : ''}`}
              style={{ ['--rc' as string]: c.color, ['--rd' as string]: c.deep, ['--rg' as string]: c.glow, animationDelay: `${120 + Math.min(i, 14) * 70}ms` }}
            >
              <RewardArt reward={t.reward} size={t.reward.kind === 'skin' ? 104 : 74} />
              <small>{rewardName(t.reward)}</small>
            </span>
          );
        })}
      </div>
      <Btn variant="gold" size="l" shine sound="select" onClick={onClose}>
        NICE!
      </Btn>
    </div>
  );
}

export const wearableName = (id: SkinId) => SKIN_MAP[id].name;
