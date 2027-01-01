/** HUD pieces shared by all games: top bar, pause menu and results. */
import { useEffect, useState, type ReactNode } from 'react';
import { Btn, CountUp, Modal, burstAt, coinShower } from '../../ui/components';
import { CheckIcon, CoinIcon, CrownIcon, MapIcon, MusicIcon, PauseIcon, PlayIcon, RestartIcon, SoundIcon, TabPlayIcon, TrophyIcon, VibrateIcon, BackIcon, CameraIcon, StarIcon } from '../../ui/icons';
import { useGame, type PassGain, type RewardSummary } from '../../core/store';
import { TAB, useNav } from '../../app/nav';
import { ENERGY, TIERS, passOver, tierProgress } from '../../config/battlepass';
import { CollectSheet, useParcels } from '../../ui/collect';
import { EnergyIcon, RewardArt } from '../../ui/pass';
import { CHALLENGES, TROPHIES_COMPLETE, TROPHIES_CHALLENGE } from '../../config/rewards';

import { PER_WORLD, levelCount, levelName, worldOf, type LevelGameId } from '../../config/games';
import { formatTime } from '../../core/util';
import { sfx, haptic } from '../../core/feedback';
import { HomeGainRow } from '../../ui/home';
import { CogGainRow } from '../../ui/bigben';
import { RoadGainRow } from '../../ui/road';
import { MoonGainRow } from '../../ui/moonHub';
import { MOON_ON } from '../../config/seasons';
import { usePortrait } from '../../cat/portraits';

/** Little house glyph in the same outlined style as the icon set. */
/** out of the game and to the games, also when it was started from Dudley's house */
export function toMenu(leave: () => void) {
  useNav.getState().setTab(TAB.play);
  leave();
}

export function GameTopBar({
  onPause,
  title,
  sub,
  progress,
  right,
  hidden,
  pulse,
}: {
  onPause: () => void;
  title: string;
  sub?: ReactNode;
  progress: number;
  right?: ReactNode;
  hidden?: boolean;
  /** changes whenever progress is made: the bar flashes */
  pulse?: number;
}) {
  return (
    <div className={`g-top ${hidden ? 'g-hidden' : ''}`}>
      <Btn variant="cream" round size="s" icon={<PauseIcon />} onClick={onPause} ariaLabel="Pause" sound="open" />
      <div className="g-title">
        <div className="g-name t-stroke">{title}</div>
        <div className="g-prog">
          <div className="bar bar-rose">
            <i style={{ width: `${Math.round(progress * 100)}%` }} />
            {pulse ? <b className="g-prog-flash" key={pulse} style={{ left: `${Math.round(progress * 100)}%` }} /> : null}
          </div>
          {sub && <span className="g-sub">{sub}</span>}
        </div>
      </div>
      <div className="g-right">{right}</div>
    </div>
  );
}

export interface PauseProps {
  /** level games: which one; the endless game passes its own heading */
  game?: LevelGameId;
  level?: number;
  heading?: { small: string; big: string };
  restartLabel?: string;
  leaveLabel?: string;
  note?: string;
  /** Wren may ride along: a switch for it */
  rider?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onMap?: () => void;
}

/** a very small black cat with blue eyes */
const WrenIcon = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path d="M9 8l9 7q6-2 12 0l9-7q2 9 1 17c0 10-7 16-16 16S8 35 8 25Q7 17 9 8z" fill="#241c30" stroke="#241c30" strokeWidth="2" strokeLinejoin="round" />
    <ellipse cx="17.500" cy="26" rx="5" ry="5.600" fill="#8fd0ff" />
    <ellipse cx="30.500" cy="26" rx="5" ry="5.600" fill="#8fd0ff" />
    <ellipse cx="18" cy="26.500" rx="2.800" ry="3.800" fill="#15101c" />
    <ellipse cx="30" cy="26.500" rx="2.800" ry="3.800" fill="#15101c" />
    <path d="M22 33h4l-2 2.400z" fill="#ff9ab2" />
  </svg>
);

export function PauseMenu({ game, level = 0, heading, restartLabel = 'Restart', leaveLabel = 'Save & leave', note = 'Your progress is saved automatically.', rider, onResume, onRestart, onHome, onMap }: PauseProps) {
  const settings = useGame((s) => s.settings);
  const setSetting = useGame((s) => s.setSetting);
  const head = heading ?? (game ? { small: worldOf(game, level).name, big: `Level ${level + 1} · ${levelName(game, level)}` } : { small: '', big: '' });
  const toggle = (k: 'music' | 'sfx' | 'haptics') => {
    setSetting(k, !settings[k]);
    sfx('tap');
  };
  return (
    <Modal title="Paused" onClose={onResume} className="pause-modal">
      <div className="pm-level">
        <span className="pm-world">{head.small}</span>
        <b>{head.big}</b>
      </div>
      <div className={`pm-toggles ${rider ? 'is-four' : ''}`}>
        <button className={`pm-toggle ${settings.music ? 'on' : ''}`} onClick={() => toggle('music')} aria-label="Music" aria-pressed={settings.music}>
          <i className="pm-switch" aria-hidden />
          <MusicIcon off={!settings.music} />
          <span>Music</span>
        </button>
        <button className={`pm-toggle ${settings.sfx ? 'on' : ''}`} onClick={() => toggle('sfx')} aria-label="Sounds" aria-pressed={settings.sfx}>
          <i className="pm-switch" aria-hidden />
          <SoundIcon off={!settings.sfx} />
          <span>Sounds</span>
        </button>
        <button className={`pm-toggle ${settings.haptics ? 'on' : ''}`} onClick={() => toggle('haptics')} aria-label="Vibration" aria-pressed={settings.haptics}>
          <i className="pm-switch" aria-hidden />
          <VibrateIcon off={!settings.haptics} />
          <span>Vibration</span>
        </button>
        {rider && (
          <button
            className={`pm-toggle ${settings.rider !== false ? 'on' : ''}`}
            onClick={() => {
              setSetting('rider', settings.rider === false);
              sfx('tap');
            }}
            aria-label="Wren rides along"
            aria-pressed={settings.rider !== false}
          >
            <i className="pm-switch" aria-hidden />
            <WrenIcon />
            <span>Wren</span>
          </button>
        )}
      </div>
      <div className="pm-actions">
        <Btn variant="gold" size="l" block shine icon={<PlayIcon />} onClick={onResume} sound="close">
          RESUME
        </Btn>
        <div className="pm-row">
          <Btn variant="lav" block icon={<RestartIcon />} onClick={onRestart}>
            {restartLabel}
          </Btn>
          {onMap && (
            <Btn variant="sky" block icon={<MapIcon />} onClick={onMap}>
              Levels
            </Btn>
          )}
        </div>
        <Btn variant="cream" block icon={<BackIcon />} onClick={onHome}>
          {leaveLabel}
        </Btn>
      </div>
      <p className="pm-note">{note}</p>
    </Modal>
  );
}

/** What this level did for the pass: the bar fills up, tiers fall, missions get ticked off. */
export function EnergyGain({ gain, show, onOpen }: { gain: PassGain; show: boolean; onOpen: () => void }) {
  const push = useNav((s) => s.push);
  // missions finished since the last results, shown here once
  const [news] = useState(() => useGame.getState().pass.news);
  const clearPassNews = useGame((s) => s.clearPassNews);
  useEffect(() => clearPassNews(), [clearPassNews]);
  const from = tierProgress(gain.before);
  const to = tierProgress(gain.after);
  const up = to.tier - from.tier;
  // the bar first fills to the end when a tier falls, then starts on the next one
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!show) return;
    const timers = [setTimeout(() => setPhase(1), 250)];
    if (up > 0)
      timers.push(
        setTimeout(() => {
          setPhase(2);
          sfx('milestone');
          haptic('success');
          burstAt(document.querySelector('.rs-pass'), 16, 90);
        }, 950),
      );
    return () => timers.forEach(clearTimeout);
  }, [show, up]);
  const part = phase === 0 ? from.part : up > 0 && phase === 1 ? 1 : to.part;
  const shown = phase === 2 ? to : from;
  const reward = TIERS[Math.max(0, to.tier - 1)].reward;
  // rewards from before count as well: they can be opened right here, without leaving the level
  const parcels = useParcels();
  const waiting = parcels.length;
  const parcel = parcels[waiting - 1];
  const [sheet, setSheet] = useState(false);
  if (sheet) return <CollectSheet onClose={() => setSheet(false)} onLeave={onOpen} />;
  const ready = waiting > 0 && (phase === 2 || (show && !up));
  if ((from.done && !news.length) || (passOver() && gain.after === gain.before)) return null;
  return (
    <button
      className={`rs-pass ${show ? 'show' : ''} ${phase === 2 ? 'is-up' : ''}`}
      onClick={() => {
        if (ready) return setSheet(true);
        sfx('open');
        push({ kind: 'battlepass' });
        onOpen();
      }}
    >
      <EnergyIcon size={34} />
      <span className="rs-pmid">
        <span className="rs-pline">
          <b>+{gain.after - gain.before - news.length * ENERGY.mission} energy</b>
          <small>{phase === 2 ? `Tier ${to.tier} reached!` : shown.done ? 'Pass complete' : `to tier ${shown.tier + 1}`}</small>
        </span>
        <span className="rs-pbar">
          <i key={phase === 2 ? 'b' : 'a'} style={{ width: `${Math.max(3, part * 100)}%` }} />
        </span>
        {news.map((n) => (
          <span key={n} className="rs-pnews">
            <CheckIcon /> {n} <b>+{ENERGY.mission}</b>
          </span>
        ))}
      </span>
      {ready && (
        <span className="rs-pprize">
          <RewardArt reward={phase === 2 ? reward : parcel.reward} size={46} />
          <em>{waiting > 1 ? `OPEN ${waiting}` : 'OPEN'}</em>
        </span>
      )}
    </button>
  );
}

const RIBBON: Record<LevelGameId, string> = { dreamrooms: 'All in place!', colorsort: 'All sorted!', fridgedreams: 'Perfectly packed!' };

export interface ResultsProps {
  game: LevelGameId;
  level: number;
  summary: RewardSummary;
  extra?: ReactNode;
  /** right below the stars: a star of its own */
  first?: ReactNode;
  /** per challenge: a short tip shown instead of the reward when it was missed (e.g. how to earn it) */
  notes?: (string | undefined)[];
  onNext: () => void;
  onReplay: () => void;
  onHome: () => void;
  onView?: () => void;
}

export function ResultsPanel({ game, level, summary, extra, first, notes, onNext, onReplay, onHome, onView }: ResultsProps) {
  const [step, setStep] = useState(0);
  const look = { skin: useGame((s) => s.equippedSkin), accessories: useGame((s) => s.equipped) };
  const portrait = usePortrait(look, 'full', 256);
  const ch = CHALLENGES[game];
  const marks = [true, summary.run.challenges[0], summary.run.challenges[1]];
  const last = level + 1 >= levelCount(game);
  // finishing a world's last level for the first time opens the next world
  const newWorld = summary.firstClear && (level + 1) % PER_WORLD === 0 && !last ? worldOf(game, level + 1) : null;

  useEffect(() => {
    const timers = [
      setTimeout(() => setStep(1), 350),
      setTimeout(() => setStep(2), 800),
      setTimeout(() => setStep(3), 1250),
      setTimeout(() => setStep(4), 1700),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (step >= 1 && step <= 3) {
      const on = marks[step - 1];
      if (on) {
        sfx('trophy', { pitch: 1 + step * 0.12 });
        haptic('light');
        burstAt(document.querySelector(`.rs-mark-${step - 1}`), 10, 60);
      } else sfx('tick', { pitch: 0.8 });
    }
    if (step === 4) {
      sfx('coin');
      const later: ReturnType<typeof setTimeout>[] = [];
      if (summary.newRecord) later.push(setTimeout(() => sfx('record'), 300));
      // once the reward pills have popped in, the coins hop out of the counter
      if (summary.coins > 0) later.push(setTimeout(() => coinShower(document.querySelector('.rs-reward-coins'), Math.min(14, 5 + Math.round(summary.coins / 12))), 260));
      if (newWorld)
        later.push(
          setTimeout(() => {
            sfx('unlock');
            haptic('success');
            burstAt(document.querySelector('.rs-world'), 18, 110);
          }, 650),
        );
      return () => later.forEach(clearTimeout);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const rate = useGame((s) => s.pace?.rate ?? 1);
  const time = formatTime(summary.run.timeMs);
  return (
    <div className="results-scrim">
      <div className="results-card">
        <div className="rs-ribbon ribbon">{RIBBON[game]}</div>
        {portrait && <img className="rs-cat" src={portrait} alt="" draggable={false} />}
        <div className="rs-level">
          Level {level + 1} · {levelName(game, level)}
        </div>
        <div className="rs-marks">
          {marks.map((on, i) => (
            <div key={i} className={`rs-mark rs-mark-${i} ${step > i ? 'show' : ''} ${on ? 'on' : 'off'}`}>
              <div className="rs-mark-ico">{i === 0 ? <CrownIcon /> : on ? <StarIcon /> : <StarIcon />}</div>
              <span>{i === 0 ? 'Complete' : ch[i - 1].short}</span>
              {!on && i > 0 && notes?.[i - 1] ? <b className="rs-note">{notes[i - 1]}</b> : <b>+{(i === 0 ? TROPHIES_COMPLETE : TROPHIES_CHALLENGE) * rate}</b>}
            </div>
          ))}
        </div>
        {first}
        {MOON_ON && <MoonGainRow show={step >= 4} onOpen={onHome} />}
        <div className={`rs-rewards ${step >= 4 ? 'show' : ''}`}>
          <div className="rs-reward">
            <TrophyIcon />
            <b>
              <CountUp value={step >= 4 ? summary.trophiesGained : 0} />
            </b>
            <span>{summary.trophiesGained > 0 ? 'trophies' : 'best kept'}</span>
          </div>
          <div className="rs-reward rs-reward-coins">
            <CoinIcon />
            <b>
              <CountUp value={step >= 4 ? summary.coins : 0} />
            </b>
            <span>coins</span>
          </div>
        </div>
        <HomeGainRow gain={summary.home} show={step >= 4} onOpen={onHome} />
        <EnergyGain gain={summary.pass} show={step >= 4} onOpen={onHome} />
        <RoadGainRow gain={summary.road} show={step >= 4} onOpen={onHome} />
        <CogGainRow cogs={summary.cogs} show={step >= 4} onOpen={onHome} />
        <div className="rs-facts">
          <span>
            <CheckIcon /> {time}
          </span>
          {summary.run.moves !== undefined && (
            <span>
              <CheckIcon /> {summary.run.moves} moves
            </span>
          )}
          <span>
            <CheckIcon />{' '}
            {summary.run.misses !== undefined
              ? game === 'fridgedreams'
                ? `${summary.run.misses} moved again`
                : `${summary.run.misses} ${summary.run.misses === 1 ? 'miss' : 'misses'}`
              : summary.run.par !== undefined
                ? `goal ${summary.run.par}`
                : `${summary.run.hintsUsed} hints`}
          </span>
        </div>
        <div className="rs-tags">
          {summary.newRecord && step >= 4 && <div className="rs-record">New best!</div>}
          {extra}
        </div>
        {newWorld && step >= 4 && (
          <div className="rs-world" style={{ ['--w1' as string]: newWorld.colors[0], ['--w2' as string]: newWorld.colors[1] }}>
            <small>New world unlocked</small>
            <b>
              World {newWorld.index + 1} · {newWorld.name}
            </b>
          </div>
        )}
        <div className="rs-actions">
          {!last && (
            <Btn variant="gold" size="l" block shine onClick={onNext} sound="open">
              NEXT LEVEL
            </Btn>
          )}
          <div className="rs-row">
            <Btn variant="lav" block icon={<RestartIcon />} onClick={onReplay}>
              Replay
            </Btn>
            {onView && (
              <Btn variant="sky" block icon={<CameraIcon />} onClick={onView}>
                View
              </Btn>
            )}
            <Btn variant="cream" round icon={<TabPlayIcon size={30} />} onClick={() => toMenu(onHome)} ariaLabel="All games" />
          </div>
        </div>
      </div>
    </div>
  );
}
