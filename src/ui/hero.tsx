/**
 * The top of the main menu: a big picture of Dudley by the sea, with the game
 * to go on with written over it. Under it a strip with what is there today:
 * presents, the turn of the wheel, and the clock or today's missions.
 */
import type { ReactNode } from 'react';
import { useMenu, useNav, usePlayerLook } from '../app/nav';
import { CatStage } from '../cat/CatStage';
import { dayKey, missionsFor } from '../config/battlepass';
import { GAMES, isLevelGame, levelName } from '../config/games';
import { RANKS, rankColors } from '../config/moon';
import { haptic, sfx } from '../core/feedback';
import { pct, useMoon, useRank } from '../core/moon';
import { gameOrder, lastGame, nextToPlay, loadResume, useGame } from '../core/store';
import { canTurn, isGolden } from '../core/wheel';
import { BenArt, useBen } from './bigben';
import { SoftGift, useParcels } from './collect';
import { HomeThought } from './home';
import { PlayIcon } from './icons';
import { MainLogo } from './Logo';
import { DudleyMoon, MoonPct } from './moon';
import { useMoonOpen, useWaitingStep } from './moonHub';
import { useCountdown } from './useCountdown';
import { WheelArt } from './wheel';

/** The game to go on with: the one played last, or else the first one on the page. */
function useNextGame() {
  // look again as soon as somebody comes back from a game
  useNav((s) => s.session);
  const startGame = useNav((s) => s.startGame);
  const save = useMenu((s) => s);
  const game = lastGame() ?? gameOrder(save.favs)[0];
  const level = isLevelGame(game) ? nextToPlay(save, game) : 0;
  return {
    small: `${GAMES[game].name} · ${isLevelGame(game) ? `Level ${level + 1}` : 'Endless'}`,
    big: isLevelGame(game) ? levelName(game, level) : 'Beat your best',
    go: loadResume(game, level) ? 'Continue' : 'Play',
    onGo: () => startGame(game, level),
  };
}

export function Hero({ active }: { active: boolean }) {
  const look = usePlayerLook();
  const next = useNextGame();
  return (
    <section className="hero">
      <CatStage env="shore" look={look} active={active} fade={26} />
      <i className="hero-shade" aria-hidden />
      <SkyMoon />
      <HomeThought />
      <div className="hero-words">
        <MainLogo width={204} />
        <span className="hero-small">{next.small}</span>
        <b className="hero-big">{next.big}</b>
        <div className="hero-row">
          <button
            className="hero-go"
            onClick={() => {
              sfx('select');
              haptic('medium');
              next.onGo();
            }}
          >
            <span>{next.go}</span>
            <PlayIcon size={24} />
          </button>
        </div>
        <MoonRoad />
      </div>
    </section>
  );
}

/** Dudley's own moon hangs in the sky and fills up. */
function SkyMoon() {
  const { full } = useMoon();
  const open = useMoonOpen();
  return (
    <button className="hero-moon" onClick={open} aria-label="Dudley's moon" tabIndex={-1}>
      <DudleyMoon full={full} size={54} glow />
    </button>
  );
}

/** How far you are with everything together. A reward that waits takes the place of the number. */
function MoonRoad() {
  const { full } = useMoon();
  const rank = useRank();
  const wait = useWaitingStep();
  const open = useMoonOpen();
  return (
    <button
      className={`hero-road ${wait ? 'is-ready' : ''}`}
      onClick={open}
      aria-label={wait ? `You are a ${wait.title} now. Open your reward` : `Completion ${pct(full)}, ${RANKS[rank]}`}
      style={{ ['--c' as string]: rankColors(rank)[1] }}
    >
      <span className="hero-bar">
        <i style={{ width: `${Math.max(4, full / 100)}%` }} />
      </span>
      {wait ? (
        <em>OPEN</em>
      ) : (
        <b>
          <MoonPct full={full} digits={0} />
        </b>
      )}
    </button>
  );
}

/* ---------------- the strip ---------------- */

const short = (left: string) => (left.startsWith('0h') ? left.split(' ')[1] : left.split(' ')[0]);

/** At most three things, and only what is of any use right now. */
export function Strip() {
  const push = useNav((s) => s.push);
  const gifts = useParcels().filter((p) => p.at).length;
  const wheel = useGame((s) => s.wheel);
  const free = canTurn(wheel);
  const left = useCountdown(false, true);
  const ben = useBen();
  const today = missionsFor(dayKey());
  const day = useMenu((s) => s.road.day);
  const all = today.length;
  const done = day.date === dayKey() ? today.filter((m) => day.done.includes(m.id)).length : 0;

  const cells: ReactNode[] = [];
  const cell = (key: string, name: string, label: string, art: ReactNode, open: () => void, o: { badge?: number; call?: boolean; sound?: 'open' | 'benStrike' } = {}) =>
    cells.push(
      <button
        key={key}
        className={`st-cell st-${key} ${o.call ? 'is-calling' : ''}`}
        aria-label={name}
        onClick={() => {
          sfx('open');
          if (o.sound === 'benStrike') sfx('benStrike', { gain: 0.45, delay: 0.06 });
          haptic('light');
          open();
        }}
      >
        <span className="st-art" aria-hidden>
          {art}
          {!!o.badge && o.badge > 1 && <em>{o.badge}</em>}
        </span>
        <b>{label}</b>
      </button>,
    );

  if (gifts) cell('gift', gifts === 1 ? 'Open your present' : `Open your ${gifts} presents`, gifts === 1 ? 'Gift' : 'Gifts', <SoftGift color="#5c93ff" deep="#2f52cf" />, () => push({ kind: 'collect', album: true }), { badge: gifts, call: true });
  cell('wheel', free ? 'Dream Wheel: your free turn is waiting' : `Dream Wheel: the next turn in ${left}`, free ? 'Free spin' : short(left), <WheelArt golden={isGolden(wheel.turns)} />, () => push({ kind: 'wheel' }), { call: free });
  if (ben.on) {
    const waits = ben.waiting.length;
    cell('clock', waits ? 'Big Ben: a present waits' : `Wake Big Ben, ${ben.left} left`, waits ? 'Open' : short(ben.left), <BenArt at={ben.read.hour + (ben.read.hour >= 12 ? 0 : ben.read.part)} />, () => push({ kind: 'clock' }), { badge: waits, call: waits > 0, sound: 'benStrike' });
  }
  if (cells.length < 3) cell('missions', `Today's missions: ${done} of ${all} done`, done >= all ? 'All done' : `${done}/${all}`, <MissionArt done={done} all={all} />, () => push({ kind: 'road', view: 'missions' }));

  return <div className="strip">{cells}</div>;
}

/** a list with a tick for every mission that is done */
const MissionArt = ({ done, all }: { done: number; all: number }) => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <rect x="8" y="7" width="32" height="37" rx="6" fill="#fff6e4" stroke="#3a2560" strokeWidth="2.600" />
    <rect x="16" y="3" width="16" height="9" rx="4" fill="#ffc94f" stroke="#3a2560" strokeWidth="2.600" />
    {Array.from({ length: all }, (_, i) => (
      <g key={i} transform={`translate(0 ${i * 9})`}>
        <circle cx="16.500" cy="19" r="3.400" fill={i < done ? '#46c79a' : '#d9ccef'} />
        {i < done && <path d="M14.800 19l1.300 1.400 2.300-2.700" fill="none" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" />}
        <path d="M23 19h11" stroke={i < done ? '#b9a6dd' : '#7b5fb5'} strokeWidth="3" strokeLinecap="round" />
      </g>
    ))}
  </svg>
);
