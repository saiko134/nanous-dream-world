/**
 * Wake Big Ben: the great clock that everybody turns together. The tower on
 * top (scenes/bigBen.ts); below it how far it is, the presents of all twelve
 * hours, and everybody who helped with how much they turned.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import { rewardName, rewardTagline, type PassReward } from '../config/battlepass';
import { BEN_AWAKE, BEN_GONE, BEN_SEEN, CLOCK_HOURS, POINTS_PER_COG, ROMAN, benAt, type ClockHour } from '../config/bigben';
import { SKIN_MAP } from '../config/cosmetics';
import { GAMES, type EndlessGameId } from '../config/games';
import { cogsFor, factsOf, hoursWaiting, isTicking, readClock } from '../core/bigben';
import { haptic, sfx } from '../core/feedback';
import { chestsWaiting } from '../core/road';
import { useGame } from '../core/store';
import { formatNumber, wait } from '../core/util';
import { bigBen, type BigBen } from '../scenes/bigBen';
import { helpersNow, lookAtClock, useClockHelpers, type Helper } from '../services/bigben';
import { ONLINE } from '../services/server';
import { stage, type StageHandle } from '../three/stage';
import { Box } from '../ui/collect';
import { Btn, CatAvatar, CountUp, burstAt, coinShower, sparkleBurst } from '../ui/components';
import { confetti } from '../ui/confetti';
import { BackIcon, CheckIcon, ClockIcon, CogIcon, CrownIcon, HangerIcon, InfoIcon } from '../ui/icons';
import { RewardArt, isWorn, wearReward } from '../ui/pass';
import { useCountdown } from '../ui/useSeason';

/** while somebody looks, the others keep turning */
const EVERY = 25_000;

export default function ClockScreen() {
  const pop = useNav((s) => s.pop);
  const onTop = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'clock');
  const look = usePlayerLook();
  const ben = useGame((s) => s.ben);
  const setFlag = useGame((s) => s.setFlag);
  const read = readClock(ben);
  const waiting = hoursWaiting(ben);
  const facts = factsOf(ben);
  const ends = useCountdown(benAt(facts.ends))!;
  const gone = useCountdown(benAt(BEN_GONE))!;
  const ticking = isTicking(ben) && !ends.over;
  const awake = read.hour >= 12;

  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const tower = useRef<BigBen | null>(null);
  const [shown, setShown] = useState(false);
  const [arrived, setArrived] = useState(false);
  // whoever is here for the first time hears what it is about
  const [help, setHelp] = useState(() => !useGame.getState().flags[BEN_SEEN]);
  const played = useRef(false);
  const cut = useRef(() => {});
  useEffect(
    () => () => {
      cut.current();
      // whoever leaves early has seen it all the same: the menu does not bring them back here
      if (played.current && readClock(useGame.getState().ben).hour >= 12) setFlag(BEN_AWAKE);
    },
    [setFlag],
  );
  const [gift, setGift] = useState<ClockHour[] | null>(null);
  const place = read.hour + (awake ? 0 : read.part);

  useEffect(() => {
    setFlag(BEN_SEEN);
    void lookAtClock(4000);
    const timer = setInterval(() => !document.hidden && void lookAtClock(EVERY - 2000), EVERY);
    return () => clearInterval(timer);
  }, [setFlag]);

  /* the tower */
  useEffect(() => {
    let handle: StageHandle | undefined;
    const s = useGame.getState();
    const b = (tower.current = bigBen(look));
    if (import.meta.env.DEV) Object.assign(window, { __ben: b });
    // the light starts at the first hour that still has something to tell
    const first = hoursWaiting(s.ben)[0]?.hour;
    const now = readClock(s.ben);
    const here = now.hour >= 12 ? 12 : now.hour + now.part;
    b.set(Math.max(0, first ? first - 0.45 : here - 0.35), !first && now.hour >= 12, true);
    let begun = false;
    const measure = () => {
      const all = box.current?.getBoundingClientRect();
      const top = head.current?.getBoundingClientRect();
      const low = sheet.current?.getBoundingClientRect();
      if (all?.height && top && low) b.free((top.bottom - all.top) / all.height, (low.top - all.top) / all.height);
    };
    handle = stage.attach(box.current!, {
      scene: b.scene,
      camera: b.camera,
      maxPixelRatio: 1.8,
      shadowEvery: 4,
      warmUp: true,
      resize: (w, h) => {
        b.resize(w, h);
        measure();
      },
      update: (dt, t) => {
        if (!begun) {
          begun = true;
          setShown(true);
        }
        b.update(dt, t);
      },
    });
    return () => {
      if (handle) stage.detach(handle);
      tower.current = null;
      setTimeout(() => b.dispose(), 1200);
    };
    // (the look of the cat follows below)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => tower.current?.cat.setLook(look), [look]);

  /* arriving: the hours that struck since you were here strike now */
  useEffect(() => {
    if (!shown || help || played.current) return;
    played.current = true;
    let alive = true;
    (async () => {
      const b = tower.current!;
      const s = useGame.getState().ben;
      const r = readClock(s);
      const list = hoursWaiting(s);
      await wait(1100);
      if (list.length) sfx('benChime');
      await wait(list.length ? 700 : 0);
      // a long list goes faster: never more than about six seconds
      const pace = Math.min(1, 6 / (list.length * 1.04));
      for (const h of list) {
        if (!alive) return;
        b.set(h.hour, h.hour === 12);
        await wait(list.length > 4 ? 420 * pace : 760);
        if (!alive) return;
        b.strike(h.hour === 12);
        sfx('benStrike', { gain: list.length > 4 ? 0.7 : 1, important: true });
        haptic('medium');
        await wait(list.length > 4 ? 620 * pace : 900);
      }
      if (!alive) return;
      b.set(r.hour >= 12 ? 12 : r.hour + r.part, r.hour >= 12);
      if (r.hour >= 12) {
        if (!useGame.getState().flags[BEN_AWAKE]) confetti();
        setFlag(BEN_AWAKE);
      }
      setArrived(true);
    })();
    cut.current = () => (alive = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, help, setFlag]);

  /* and whatever is turned while you are looking */
  const last = useRef({ total: read.total, hour: read.hour });
  const [plus, setPlus] = useState<{ n: number; key: number } | null>(null);
  useEffect(() => {
    const more = read.total - last.current.total;
    const hours = read.hour - last.current.hour;
    last.current = { total: read.total, hour: read.hour };
    if (!arrived) return;
    const b = tower.current;
    b?.set(place, awake);
    if (more <= 0) return;
    b?.spin(more);
    sfx('cogTurn');
    setPlus((p) => ({ n: more, key: (p?.key ?? 0) + 1 }));
    if (hours <= 0) return;
    const timer = setTimeout(() => {
      tower.current?.strike(awake);
      sfx('benStrike', { important: true });
      haptic('success');
      if (awake) {
        confetti();
        setFlag(BEN_AWAKE);
      }
    }, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [read.total, arrived]);

  const poke = (e: React.PointerEvent) => {
    const b = tower.current;
    if (!b || !arrived) return;
    const r = box.current!.getBoundingClientRect();
    const what = b.hit(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    if (what === 'cat') {
      b.cat.play('happy');
      sfx('purr');
      haptic('light');
      sparkleBurst(e.clientX, e.clientY, 8, 50);
    } else if (what === 'bell') {
      b.strike();
      sfx('benStrike', { gain: 0.8 });
      haptic('medium');
    } else if (what === 'cog') {
      b.spin(20);
      sfx('cogTurn');
      haptic('light');
    } else if (what === 'face') {
      sfx(awake ? 'benChime' : 'homeSnore', { gain: 0.8 });
      haptic('light');
      sparkleBurst(e.clientX, e.clientY, 10, 70);
    }
  };

  const unpack = useCallback((want: ClockHour[], el: Element) => {
    const list = want.filter((h) => useGame.getState().openHour(h.hour));
    if (!list.length) return;
    tower.current?.strike(list.some((h) => h.hour === 12));
    sfx('boxOpen');
    sfx('benStrike', { gain: 0.75, delay: 0.05, important: true });
    haptic('success');
    burstAt(el, 18, 90);
    setGift(list);
  }, []);

  return (
    <div className={`full-screen bb-screen ${awake ? 'is-awake' : ''}`}>
      <div className={`bb-sky ${shown ? 'is-on' : ''}`} ref={box} onPointerDown={poke} />
      <div className="bb-top" ref={head}>
        <header className="screen-head">
          <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
          <h1 className="t-stroke">{awake ? 'Good morning!' : 'Wake Big Ben!'}</h1>
          <Btn round variant="lav" icon={<InfoIcon />} sound="open" onClick={() => setHelp(true)} ariaLabel="How it works" />
        </header>
        <p className={`bb-clock ${ends.soon ? 'is-soon' : ''}`}>
          <ClockIcon />
          {ticking ? (
            <>
              <b>{ends.left}</b> left
            </>
          ) : (
            <>
              {waiting.length ? <>Your presents wait <b>{gone.left}</b></> : 'The clock has stopped'}
            </>
          )}
        </p>
      </div>
      {plus && (
        <span className="bb-plus" key={plus.key}>
          +{plus.n} <CogIcon />
        </span>
      )}
      <div className="bb-sheet" ref={sheet}>
        <Progress read={read} ticking={ticking} mine={ben.cogs} />
        <div className="bb-page hidden-scroll">
          <Hours hour={read.hour} goal={read.goal} waiting={waiting} onOpen={unpack} />
          <Helpers />
        </div>
      </div>
      {help && <HowTo onClose={() => setHelp(false)} ticking={ticking} />}
      {gift && onTop && <Gift hours={gift} onClose={() => setGift(null)} />}
    </div>
  );
}

/* ---------------- how far it is ---------------- */

function Progress({ read, ticking, mine }: { read: ReturnType<typeof readClock>; ticking: boolean; mine: number }) {
  const { next } = read;
  return (
    <div className="bb-far">
      <div className="bb-line">
        <span className="bb-total">
          <CogIcon />
          <b>
            <CountUp value={read.total} />
          </b>
          <small>of {formatNumber(read.goal)}</small>
        </span>
        <span className="bb-mine">
          you: <b>{formatNumber(mine)}</b>
        </span>
      </div>
      <div className="bb-bar" role="progressbar" aria-valuenow={Math.min(100, Math.round((read.total / read.goal) * 100))} aria-valuemin={0} aria-valuemax={100} aria-label="All cogs together">
        <i style={{ width: `${Math.min(100, Math.max(1.5, (read.total / read.goal) * 100))}%` }} />
        {CLOCK_HOURS.slice(0, -1).map((h) => (
          <em key={h.hour} className={h.hour <= read.hour ? 'on' : ''} style={{ left: `${h.at}%` }} />
        ))}
      </div>
      <p>
        {!next ? (
          <>Everybody together: Big Ben is wide awake!</>
        ) : ticking ? (
          <>
            <b>{formatNumber(read.left)}</b> more {read.left === 1 ? 'cog' : 'cogs'} and it strikes <b>{ROMAN[next.hour - 1]}</b>
          </>
        ) : read.hour ? (
          <>
            Together you came to <b>{ROMAN[read.hour - 1]}</b> o’clock
          </>
        ) : (
          <>Big Ben slept right through it</>
        )}
      </p>
    </div>
  );
}

/* ---------------- a present for every hour ---------------- */

const Hours = memo(function Hours({ hour, goal, waiting, onOpen }: { hour: number; goal: number; waiting: ClockHour[]; onOpen: (h: ClockHour[], el: Element) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const first = waiting[0]?.hour ?? Math.min(12, hour + 1);
  // the one that matters is in sight
  const was = useRef(0);
  useEffect(() => {
    const r = row.current;
    const el = r?.children[first - 1] as HTMLElement | undefined;
    if (r && el) r.scrollTo({ left: el.offsetLeft - (r.clientWidth - el.offsetWidth) / 2, behavior: was.current ? 'smooth' : 'auto' });
    was.current = first;
  }, [first]);
  return (
    <section>
      <h2>
        Twelve hours, twelve presents
        {waiting.length > 1 && (
          <button className="bb-all" onClick={(e) => onOpen(waiting, e.currentTarget)}>
            Open all {waiting.length}
          </button>
        )}
      </h2>
      <div className="bb-hours h-scroll hidden-scroll" ref={row}>
        {CLOCK_HOURS.map((h) => {
          const ready = waiting.some((w) => w.hour === h.hour);
          const got = !ready && h.hour <= hour;
          const main = h.rewards[0];
          const inner = (
            <>
              <strong>{ROMAN[h.hour - 1]}</strong>
              <span className="bb-art">{ready ? <Box color="#ffcf5e" deep="#e07f1f" /> : <RewardArt reward={main} size={58} />}</span>
              <b>{ready ? 'OPEN' : rewardName(main)}</b>
              <small>
                {got ? (
                  <>
                    <CheckIcon /> yours
                  </>
                ) : ready ? (
                  'for you!'
                ) : (
                  <>
                    <CogIcon /> {formatNumber(cogsFor(h, goal))}
                  </>
                )}
              </small>
            </>
          );
          const cls = `bb-hour ${ready ? 'is-ready' : got ? 'is-got' : ''} ${h.hour === hour + 1 ? 'is-next' : ''} ${main.kind === 'coins' || main.kind === 'chest' ? '' : 'is-special'}`;
          return ready ? (
            <button key={h.hour} className={cls} style={{ animationDelay: `${(h.hour % 4) * -0.34}s` }} onClick={(e) => onOpen([h], e.currentTarget)} aria-label={`Open the present of ${h.hour} o’clock`}>
              {inner}
            </button>
          ) : (
            <div key={h.hour} className={cls}>
              {inner}
            </div>
          );
        })}
      </div>
    </section>
  );
});

/* ---------------- everybody who helped ---------------- */

function Helpers() {
  const { helpers, state } = useClockHelpers();
  const save = useGame();
  const list = useMemo(() => helpersNow(helpers, save), [helpers, save]);
  const top = list[0]?.cogs ?? 1;
  const all = list.reduce((n, h) => n + h.cogs, 0);
  return (
    <section>
      <h2>
        Everybody’s cogs
        {list.length > 0 && <em>{list.length === 1 ? '1 helper' : `${list.length} helpers`}</em>}
      </h2>
      {state === 'failed' && (
        <p className="bb-note">
          The other helpers could not be loaded.{' '}
          <button
            onClick={() => {
              sfx('tap');
              void lookAtClock();
            }}
          >
            Try again
          </button>
        </p>
      )}
      {!list.length && state !== 'failed' && <p className="bb-note">{state === 'busy' ? 'Counting cogs…' : 'Nobody has turned a cog yet. Finish a level and you are the first!'}</p>}
      <ol className="bb-list">
        {list.map((h, i) => (
          <Row key={h.id} h={h} place={i + 1} top={top} all={all} />
        ))}
      </ol>
      {!save.ben.cogs && list.length > 0 && <p className="bb-note">You are not on the list yet: every level you finish turns a cog.</p>}
      {!ONLINE && helpers.length === 0 && list.length > 0 && <p className="bb-note">On this device you turn the clock on your own.</p>}
    </section>
  );
}

const Row = memo(function Row({ h, place, top, all }: { h: Helper; place: number; top: number; all: number }) {
  const share = (h.cogs / Math.max(1, all)) * 100;
  return (
    <li className={`${h.isYou ? 'is-you' : ''} p${place}`}>
      <span className="bb-place">{place === 1 ? <CrownIcon /> : place}</span>
      <CatAvatar look={{ skin: h.skin, accessories: h.accessories }} size={42} rarity={SKIN_MAP[h.skin]?.rarity ?? 'common'} />
      <span className="bb-who">
        <b>
          {h.name}
          {h.isYou && <em>you</em>}
        </b>
        <span className="bb-share">
          <i style={{ width: `${Math.max(3, (h.cogs / top) * 100)}%` }} />
        </span>
      </span>
      <span className="bb-count">
        <b>
          {formatNumber(h.cogs)} <CogIcon />
        </b>
        <small>{share >= 1 || !share ? Math.round(share) : '<1'}%</small>
      </span>
    </li>
  );
});

/* ---------------- how it works ---------------- */

function HowTo({ onClose, ticking }: { onClose: () => void; ticking: boolean }) {
  const part = useGame((s) => s.ben.part);
  const pop = useNav((s) => s.pop);
  return (
    <div className="bb-over" role="dialog" aria-modal="true" aria-label="How it works" onClick={onClose}>
      <div className="bb-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="t-stroke">How to wake a clock</h2>
        <p>
          Big Ben has fallen fast asleep. Its works need <b>cogs</b>, far more than one player can turn. So all players turn them <b>together</b>!
        </p>
        <ul>
          <li>
            <CogIcon />
            <span>
              <b>Finish any level</b>
              <small>Dudley Golf, Color Sort or Fridge Dreams. Every level counts once, also one you play again</small>
            </span>
          </li>
          {(Object.keys(POINTS_PER_COG) as EndlessGameId[]).map((g) => (
            <li key={g}>
              <CogIcon />
              <span>
                <b>
                  {formatNumber(POINTS_PER_COG[g])} points in {GAMES[g].name}
                </b>
                <span className="bb-share">
                  <i style={{ width: `${Math.round(((part[g] ?? 0) / POINTS_PER_COG[g]) * 100)}%` }} />
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p>
          At every full hour the bell strikes, and there is a present for <b>everybody</b>. At twelve it is wide awake.
        </p>
        <div className="bb-foot">
          <Btn variant="gold" size="l" shine sound="select" onClick={ticking ? pop : onClose}>
            {ticking ? 'LET’S PLAY!' : 'OKAY'}
          </Btn>
        </div>
      </div>
    </div>
  );
}

/* ---------------- a present is open ---------------- */

function Gift({ hours, onClose }: { hours: ClockHour[]; onClose: () => void }) {
  const push = useNav((s) => s.push);
  const card = useRef<HTMLDivElement>(null);
  const [h] = hours;
  const all = hours.flatMap((x) => x.rewards);
  // what you can wear goes in front, then the rest
  const many = hours.length > 1;
  const main = all.find((r) => r.kind === 'accessory') ?? all.find((r) => r.kind !== 'coins' && r.kind !== 'chest') ?? h.rewards[0];
  const extra = many ? undefined : h.rewards[1];
  const coins = all.find((r): r is PassReward & { kind: 'coins' } => r.kind === 'coins');
  useEffect(() => {
    if (coins) coinShower(card.current, 12, 0.5);
    if (main.kind !== 'coins' && main.kind !== 'chest') {
      sfx('unlock', { delay: 0.25 });
      confetti();
    } else sfx(main.kind === 'coins' ? 'coin' : 'cardNew', { delay: 0.2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const chest = all.some((r) => r.kind === 'chest') ? chestsWaiting(useGame.getState().road)[0]?.from : undefined;
  return (
    <div className="bb-over is-gift" role="dialog" aria-modal="true" aria-label={many ? 'Your presents' : `The present of ${h.hour} o’clock`} onClick={onClose}>
      <i className="cl-rays" aria-hidden />
      <div className="bb-present" ref={card} onClick={(e) => e.stopPropagation()}>
        <h2 className="t-stroke">{many ? 'All yours!' : `${ROMAN[h.hour - 1]} o’clock!`}</h2>
        {many ? (
          <ul className={`bb-haul ${all.length > 6 ? 'is-full' : ''}`}>
            {all.map((r, i) => (
              <li key={i} style={{ animationDelay: `${i * 70}ms` }}>
                <RewardArt reward={r} size={all.length > 6 ? 56 : 72} />
                <b>{rewardName(r)}</b>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <div className="bb-prize">
              <RewardArt reward={main} size={150} />
            </div>
            <h3>{rewardName(main)}</h3>
          </>
        )}
        {extra && (
          <p className="bb-extra">
            <RewardArt reward={extra} size={34} /> and {rewardName(extra)}
          </p>
        )}
        {!many && main.kind !== 'coins' && <p>{main.kind === 'chest' ? 'It waits for you on the Dream Road' : rewardTagline(main)}</p>}
        <div className="bb-foot">
          <Btn variant="gold" size="l" shine sound="select" onClick={onClose}>
            NICE!
          </Btn>
          {main.kind === 'accessory' && <Wear r={main} />}
          {chest && (
            <Btn
              variant="lav"
              size="l"
              sound="open"
              onClick={() => {
                onClose();
                push({ kind: 'road', open: chest });
              }}
            >
              {many ? 'Open chests' : 'Open it'}
            </Btn>
          )}
        </div>
      </div>
    </div>
  );
}
function Wear({ r }: { r: PassReward }) {
  const on = useGame((s) => isWorn(r, s));
  return (
    <Btn variant="mint" size="l" disabled={on} icon={on ? <CheckIcon /> : <HangerIcon />} sound={null} onClick={() => wearReward(r)}>
      {on ? 'Wearing' : 'Wear it'}
    </Btn>
  );
}
