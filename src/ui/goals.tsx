/**
 * What there is to work towards, on the front page. Dudley's moon hangs at the
 * bottom of the garden with the road to 100% next to it; under it two
 * pictures, as wide as the game cards: the pass and the Dream Road.
 */
import { useMenu, useNav, usePlayerLook } from '../app/nav';
import { HEADLINERS, LAST_TIER, PASS, tierProgress, waitingTiers } from '../config/battlepass';
import { MOON_STEPS, RANKS, rankColors } from '../config/moon';
import { ROAD } from '../config/road';
import { haptic, sfx } from '../core/feedback';
import { nextStep, pct, useMoon, useRank } from '../core/moon';
import { chestsWaiting, roadProgress, swaps, waitingPrizes } from '../core/road';
import { useGame } from '../core/store';
import { CatAvatar } from './components';
import { LondonScene, RoadScene } from './goalScenes';
import { ClockIcon } from './icons';
import { DudleyMoon, MoonBar, MoonPct } from './moon';
import { useMoonOpen, useWaitingStep } from './moonHub';
import { PassLogo, RewardArt } from './pass';
import { ChestPic, PawIcon } from './road';
import { useSeason } from './useSeason';

export function Goals() {
  return (
    <>
      <MoonLine />
      <div className="goals">
        <PassGoal />
        <RoadGoal />
      </div>
    </>
  );
}

/** The moon, how full it is, and the five ranks on the way. */
function MoonLine() {
  const { full } = useMoon();
  const rank = useRank();
  const wait = useWaitingStep();
  const next = useMenu(nextStep);
  const open = useMoonOpen();
  const [l, c, d] = rankColors(wait ? MOON_STEPS.indexOf(wait) + 1 : rank);
  return (
    <button
      className={`moon-line ${wait ? 'is-ready' : ''}`}
      style={{ ['--l' as string]: l, ['--c' as string]: c, ['--d' as string]: d }}
      onClick={open}
      aria-label={wait ? `You are a ${wait.title} now. Open your reward` : `Completion ${pct(full)}, ${RANKS[rank]}${next ? `. Next reward at ${next.at}%` : ''}`}
    >
      <DudleyMoon full={full} size={72} glow className="ml-moon" />
      <span className="ml-top">
        <b className="ml-name">
          {wait ? (
            `${wait.title}!`
          ) : next ? (
            <>
              <small>Next</small> {next.title}
            </>
          ) : (
            RANKS[rank]
          )}
        </b>
        {wait ? (
          <span className="ml-open">OPEN</span>
        ) : (
          <b className="ml-pct">
            <MoonPct full={full} />
          </b>
        )}
      </span>
      <MoonBar full={full} rank={rank} big />
    </button>
  );
}

/** The pass: its best outfit in front of the season's own sky. */
function PassGoal() {
  const push = useNav((s) => s.push);
  const pass = useMenu((s) => s.pass);
  const clock = useSeason();
  if (clock.gone) return null;
  const waiting = clock.over ? 0 : waitingTiers(pass).length;
  const p = tierProgress(pass.energy);
  return (
    <button
      className={`goal goal-pass ${clock.over ? 'is-over' : ''} ${waiting ? 'is-ready' : ''}`}
      onClick={() => {
        sfx('open');
        haptic('soft');
        push({ kind: 'battlepass' });
      }}
      aria-label={`${PASS.name} pass, tier ${p.tier} of ${LAST_TIER}${waiting ? `, ${waiting} rewards to claim` : ''}, ${clock.over ? 'over' : `${clock.left} left`}`}
    >
      <span className="go-sky" aria-hidden>
        {PASS.id === 'london2027' && <LondonScene />}
        <i />
      </span>
      <span className="go-art" aria-hidden>
        <RewardArt reward={HEADLINERS.at(-1)!.reward} size={104} />
      </span>
      <span className="go-title">
        <PassLogo width="100%" />
      </span>
      {waiting > 0 && <span className="go-open">CLAIM {waiting}</span>}
      <span className="go-bar">
        <i style={{ width: `${Math.max(7, (p.done ? 1 : Math.min(1, p.part)) * 100)}%` }} />
        <b>{p.done ? 'Done!' : pass.energy ? `Tier ${p.tier}` : 'Free pass'}</b>
        <em className={clock.soon && !clock.over ? 'is-soon' : ''}>
          <ClockIcon />
          {clock.over ? 'Over' : clock.left}
        </em>
      </span>
    </button>
  );
}

/** how high the stepping stones lie, one by one (they follow the path in the picture) */
const STONES = [2, 4, 5, 3, 0, -3, -5, -6];

/** The Dream Road itself: Dudley walks from stone to stone to the next chest on the hill. */
function RoadGoal() {
  const push = useNav((s) => s.push);
  const road = useMenu((s) => s.road);
  const { skin } = usePlayerLook();
  const p = roadProgress(road.steps);
  const wait = chestsWaiting(road);
  const prize = waitingPrizes(road)[0];
  const picks = swaps(road);
  const pick = picks.common + picks.gold;
  const steps = p.need - p.have;
  const ready = wait.length ? 'OPEN' : prize ? 'CLAIM' : pick ? 'PICK' : null;
  // with a chest that waits he is almost there (any closer and he hides behind the button)
  const at = wait.length ? STONES.length - 4 : Math.min(STONES.length - 2, Math.floor(p.part * (STONES.length - 1)));
  return (
    <button
      className={`goal goal-road ${ready ? 'is-ready' : ''}`}
      onClick={() => {
        sfx('open');
        haptic('soft');
        push(wait.length ? { kind: 'road', open: wait[0].from } : prize ? { kind: 'road', page: prize.id } : { kind: 'road', view: pick ? 'album' : 'road' });
      }}
      aria-label={`${ROAD.name}: ${wait.length ? `${wait.length} chests to open` : prize ? `the page ${prize.name} is full` : pick ? 'you may pick a piece' : `${steps} steps to chest ${p.next}`}`}
    >
      <span className="go-sky" aria-hidden>
        <RoadScene />
      </span>
      <span className="go-title">
        <b className="t-stroke-s">{ROAD.name}</b>
      </span>
      <span className="go-sub">
        {wait.length ? (
          wait.length > 1 ? `${wait.length} chests wait` : 'A chest waits!'
        ) : prize ? (
          'A page is full!'
        ) : pick ? (
          'Pick a piece!'
        ) : (
          <>
            <PawIcon size={14} /> {steps} {steps === 1 ? 'step' : 'steps'} to go
          </>
        )}
      </span>
      <span className="gr-walk" aria-hidden>
        {STONES.map((y, i) => (
          <i key={i} className={i <= at ? 'on' : ''} style={{ left: `${(i / (STONES.length - 1)) * 100}%`, top: y }} />
        ))}
        <span className="gr-cat" style={{ left: `${(at / (STONES.length - 1)) * 100}%`, top: STONES[at] }}>
          <CatAvatar look={{ skin }} kind="full" size={42} ring={false} />
        </span>
      </span>
      <span className="gr-chest" aria-hidden>
        <ChestPic kind={wait[0]?.kind ?? (p.next % 5 ? 'small' : 'big')} size={74} />
        <i style={{ left: '4%', top: '18%' }} />
        <i style={{ left: '88%', top: '6%', animationDelay: '-0.900s' }} />
        <i style={{ left: '52%', top: '-10%', animationDelay: '-1.700s' }} />
      </span>
      {ready ? <span className="go-open gr-tag">{ready}</span> : <span className="gr-tag gr-no">Chest {p.next}</span>}
    </button>
  );
}
