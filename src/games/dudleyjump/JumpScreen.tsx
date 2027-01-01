/** Dudley Jump: the playing screen (sky, score, dream meter, helpers, the way to the landmark, pause, results). */
import { memo, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import '../../styles/games.css';
import '../../styles/blocks.css';
import '../../styles/wars.css';
import '../../styles/jump.css';
import { useNav, usePlayerLook } from '../../app/nav';
import { headOf, usePortrait } from '../../cat/portraits';
import { audio } from '../../core/audio/engine';
import { haptic, sfx } from '../../core/feedback';
import { getImage } from '../../core/imageCache';
import { useGame, type EndlessSummary } from '../../core/store';
import { formatNumber, formatTime } from '../../core/util';
import { leaderboard, myEntry } from '../../services/leaderboard';
import { Btn } from '../../ui/components';
import { PauseIcon, SparkleIcon } from '../../ui/icons';
import { GameLogo } from '../../ui/Logo';
import { EndlessResults, TrophyRing } from '../shared/Endless';
import { PauseMenu } from '../shared/GameUI';
import { storyVisits } from '../../ui/story';
import { EMPTY, JumpGame, type Flag, type Helper, type JumpResult } from './engine';
import { PLACES } from './places';
import type { SpriteName } from './sheet';
import { MAX_MULT, WORLDS } from './world';

const noSub = () => () => {};
const noSnap = () => EMPTY;

const RIBBONS = ['Soft landing!', 'Up and away!', 'Cloud hopper!', 'Sky climber!', 'Star jumper!', 'Over the moon!', 'Cat of legends!'];
const HELPER_PIC: Record<Helper, SpriteName> = { magnet: 'magnet', shoes: 'shoes', shield: 'shield', balloon: 'balloon', rocket: 'rocket', rush: 'bigstar' };

/** phones only, and only where the browser tells how the phone is held */
const CAN_TILT = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && window.matchMedia?.('(pointer: coarse)').matches;
/** an iPhone wants to be asked first, right after a tap */
async function askTilt(): Promise<boolean> {
  const ask = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
  if (!ask) return true;
  return (await ask.call(DeviceOrientationEvent).catch(() => 'denied')) === 'granted';
}

/** how high everybody came; nothing at all without internet */
async function flagsOfOthers(): Promise<Flag[]> {
  if (leaderboard.mode !== 'online') return [];
  const { entries } = await leaderboard.fetch('all', myEntry(useGame.getState()), 40);
  return entries
    .filter((e) => !e.isYou && (e.card?.stats.height ?? 0) > 0)
    .map((e) => ({ name: e.name, metres: e.card!.stats.height!, head: headOf(e.skin) }))
    .sort((a, b) => a.metres - b.metres);
}

export default function JumpScreen() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<JumpGame | null>(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [summary, setSummary] = useState<EndlessSummary<JumpResult> | null>(null);
  const look = usePlayerLook();
  const startGame = useNav((s) => s.startGame);
  const endGame = useNav((s) => s.endGame);
  const learned = useGame((s) => !!s.flags['dj-tutorial']);
  const tilt = useGame((s) => !!s.settings.tilt) && CAN_TILT;
  const [before] = useState(() => useGame.getState().jump);
  const head = usePortrait(look, 'head', 160);

  useEffect(() => {
    let g: JumpGame;
    try {
      g = new JumpGame(
        stageRef.current!,
        look,
        {
          onPoints: (p, t, s) => useGame.getState().scoreJump(p, t, s),
          onOver: (r) => {
            const s = useGame.getState();
            s.setFlag('dj-tutorial');
            setSummary({ ...s.finishJump(r), run: r });
          },
        },
        !useGame.getState().flags['dj-tutorial'],
      );
    } catch {
      return setFailed(true); // no WebGL2 on this device
    }
    audio.setTheme('dj0');
    setGame(g);
    if (import.meta.env.DEV) (window as unknown as { __dj?: JumpGame }).__dj = g;
    // flags along the way: your own best, and whoever else came this far
    const mine: Flag[] = before.height ? [{ name: 'Your best', metres: before.height, head: headOf(look.skin), mine: true }] : [];
    void g.setFlags(mine);
    flagsOfOthers().then(
      (l) => (l.length ? g.setFlags([...mine, ...l]) : undefined),
      () => undefined,
    );
    return () => g.dispose();
    // the outfit cannot change while he is jumping
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wren comes along after the second patch of the quilt, if you like
  const rides = useGame((s) => s.camp.prizes.includes(2));
  const along = useGame((s) => s.settings.rider !== false) && rides;
  useEffect(() => {
    if (!game) return;
    if (!along) return void game.setRider(null);
    let on = true;
    void storyVisits().then((m) => void (on && game.setRider(m.wrenPicture())));
    return () => void (on = false);
  }, [game, along]);

  const snap = useSyncExternalStore(game?.subscribe ?? noSub, game?.getSnapshot ?? noSnap);
  const up = snap.phase === 'play';

  useEffect(() => {
    game?.setPaused(paused);
  }, [game, paused]);
  useEffect(() => {
    game?.setTilting(tilt);
  }, [game, tilt]);
  // a phone call or another app: he waits politely
  useEffect(() => {
    const away = () => document.hidden && game?.getSnapshot().phase === 'play' && setPaused(true);
    document.addEventListener('visibilitychange', away);
    return () => document.removeEventListener('visibilitychange', away);
  }, [game]);

  /** the points are booked already; this adds the high score, coins and energy */
  const book = () => {
    if (!game || summary || game.world.score <= 0) return;
    game.setPaused(true);
    useGame.getState().finishJump(game.result());
  };
  const again = () => {
    book();
    startGame('dudleyjump');
  };
  const home = () => {
    book();
    endGame();
  };

  const isBest = before.best > 0 && snap.score > before.best;

  return (
    <div className={`game-screen dw-screen dj-screen dj-world-${snap.world % WORLDS}`}>
      <div className="dw-stage" ref={stageRef} data-noswipe />

      {snap.hurt > 0 && <i className="dw-hurt" key={`h${snap.hurt}`} aria-hidden />}
      {snap.rush && <i className="dj-rush" aria-hidden />}

      <header className={`db-top dw-top ${up ? '' : 'g-hidden'}`}>
        <Btn variant="cream" round size="s" icon={<PauseIcon />} onClick={() => setPaused(true)} ariaLabel="Pause" sound="open" />
        <div className="db-score dw-score">
          <small>{isBest ? 'New best!' : `${formatNumber(snap.metres)} m`}</small>
          <b>{formatNumber(snap.score)}</b>
        </div>
        <TrophyRing game="dudleyjump" points={snap.score} />
      </header>

      <div className={`dw-under dj-under ${up ? '' : 'g-hidden'}`}>
        <DreamMeter joy={snap.rush ? 1 : snap.joy} rush={snap.rush} />
        <Chain mult={snap.mult} part={snap.chain} />
      </div>

      {up && game && (
        <div className="dw-timers dj-helpers">
          {Array.from({ length: snap.clouds }, (_, i) => (
            <span className="dw-timer dj-cloud" key={`c${i}`} aria-label="Safety cloud">
              <img src={game.spriteOf('cloud')} alt="" draggable={false} />
            </span>
          ))}
          {snap.helpers.map((q) => (
            <span className={`dw-timer ${q.left < 0.22 && q.kind !== 'shield' ? 'is-ending' : ''}`} key={q.kind}>
              <svg viewBox="0 0 44 44" aria-hidden>
                <circle cx="22" cy="22" r="19" />
                <circle className="on" cx="22" cy="22" r="19" pathLength={100} strokeDasharray={`${q.left * 100} 100`} />
              </svg>
              <img src={game.spriteOf(HELPER_PIC[q.kind])} alt="" draggable={false} />
              {q.n > 0 && <b>{q.n}</b>}
            </span>
          ))}
        </div>
      )}
      {up && <Way world={snap.world % WORLDS} along={snap.along} head={head} />}

      {snap.banner && up && (
        <div className={`dj-banner ${snap.banner.big.includes('RUSH') ? 'is-rush' : ''}`} key={`b${snap.banner.id}`} style={{ ['--tint' as string]: PLACES[snap.banner.world % WORLDS].tint }}>
          {!snap.banner.big.includes('RUSH') && <small>World {snap.banner.world + 1}</small>}
          <b>{snap.banner.big}</b>
          <span>{snap.banner.small}</span>
        </div>
      )}
      {snap.toast && up && (
        <div className="dw-toast dj-toast" key={`t${snap.toast.id}`}>
          {snap.toast.text}
        </div>
      )}

      {snap.phase === 'wait' && !failed && (
        <div className="dw-intro dj-intro">
          <div className="dw-intro-logo">
            <GameLogo game="dudleyjump" width={270} />
          </div>
          {snap.ready ? (
            <div className="dw-hint">
              <i className="tut-hand drag" aria-hidden />
              <div className="dw-hint-card">
                <b>{tilt ? 'Tilt to steer, tap to start' : 'Touch and drag to steer'}</b>
                <span>
                  {before.best ? (
                    `Your best: ${formatNumber(before.best)} · ${formatNumber(before.height)} m`
                  ) : (
                    <>
                      Dudley bounces by himself.
                      <br />
                      Tap to throw a star!
                    </>
                  )}
                </span>
              </div>
            </div>
          ) : (
            <div className="gl-dots dw-wait">
              <i />
              <i />
              <i />
            </div>
          )}
          {snap.ready && CAN_TILT && <Steering tilt={tilt} />}
        </div>
      )}
      {snap.phase === 'wait' && <Btn variant="cream" round size="s" className="dw-exit" icon={<PauseIcon />} onClick={() => setPaused(true)} ariaLabel="Pause" sound="open" />}

      {snap.still && up && !paused && (
        <div className="dw-hint is-break">
          <i className="tut-hand drag" aria-hidden />
          <div className="dw-hint-card">
            <b>Touch to jump on</b>
          </div>
        </div>
      )}

      {failed && (
        <div className="dw-fail">
          <p>This device cannot draw Dudley Jump. The other games work fine!</p>
          <Btn variant="gold" onClick={() => endGame()}>
            Back home
          </Btn>
        </div>
      )}

      {paused && !summary && (
        <PauseMenu
          heading={{ small: 'Dudley Jump · endless', big: snap.phase === 'wait' ? 'Ready to jump' : `Score ${formatNumber(snap.score)} · ${formatNumber(snap.metres)} m` }}
          restartLabel="New jump"
          leaveLabel="Land & leave"
          note="Leaving ends this jump. Your points always count."
          rider={rides}
          onResume={() => setPaused(false)}
          onRestart={again}
          onHome={home}
        />
      )}

      {summary && (
        <EndlessResults
          game="dudleyjump"
          summary={summary}
          ribbon={RIBBONS[Math.min(RIBBONS.length, summary.run.worlds) - 1]}
          line={before.height && summary.run.height > before.height ? `${formatNumber(summary.run.height)} m: higher than ever!` : `Dudley came ${formatNumber(summary.run.height)} m high`}
          facts={[`${formatNumber(summary.run.twinkles)} stars`, `${formatNumber(summary.run.stomps)} squashed`, formatTime(summary.run.timeMs)]}
          extra={(show) => <Seen worlds={summary.run.worlds} show={show} />}
          onAgain={() => startGame('dudleyjump')}
          onHome={() => endGame()}
        />
      )}
    </div>
  );
}

/** full = Rainbow Rush */
const DreamMeter = memo(function DreamMeter({ joy, rush }: { joy: number; rush: boolean }) {
  return (
    <div className={`dj-joy ${joy > 0.8 ? 'is-near' : ''} ${rush ? 'is-rush' : ''}`} role="progressbar" aria-label="Dream meter" aria-valuenow={Math.round(joy * 100)}>
      <SparkleIcon size={24} />
      <span>
        <i style={{ transform: `scaleX(${joy})` }} />
      </span>
    </div>
  );
});

const Chain = memo(function Chain({ mult, part }: { mult: number; part: number }) {
  return (
    <div className={`dw-chain m${Math.min(4, mult)} ${mult >= MAX_MULT ? 'is-max' : ''}`} aria-label={`Points times ${mult}`}>
      <span className="dw-chain-bar">
        <i style={{ transform: `scaleX(${part})` }} />
      </span>
      <b key={mult}>
        ×{mult}
        {mult >= MAX_MULT && <small>MAX</small>}
      </b>
    </div>
  );
});

/** how far it still is to the place at the end of this world */
const Way = memo(function Way({ world, along, head }: { world: number; along: number; head: string | null }) {
  const land = getImage(`jump|land${world}`);
  return (
    <div className="dj-way" aria-label={`${Math.round(along * 100)}% of the way to ${PLACES[world].goal}`}>
      {land ? <img className="dj-goal" src={land} alt="" draggable={false} key={world} /> : <i className="dj-goal is-star" />}
      <span>
        <u style={{ transform: `scaleY(${along})` }} />
        <em style={{ transform: `translateY(${-along * 100}%)` }}>{head && <img src={head} alt="" draggable={false} />}</em>
      </span>
    </div>
  );
});

/** with the finger or by tilting the phone */
function Steering({ tilt }: { tilt: boolean }) {
  const set = useGame((s) => s.setSetting);
  const [no, setNo] = useState(false);
  const choose = async (on: boolean) => {
    if (on === tilt) return;
    if (on && !(await askTilt())) {
      sfx('wrong');
      return setNo(true);
    }
    setNo(false);
    sfx('tab');
    haptic('light');
    set('tilt', on);
  };
  return (
    <div className="dj-steer" onPointerDown={(e) => e.stopPropagation()}>
      <div role="group" aria-label="Steering">
        <button className={tilt ? '' : 'on'} aria-pressed={!tilt} onClick={() => void choose(false)}>
          Finger
        </button>
        <button className={tilt ? 'on' : ''} aria-pressed={tilt} onClick={() => void choose(true)}>
          Tilt
        </button>
      </div>
      {no && <small>Your phone keeps this to itself. The finger works great too!</small>}
    </div>
  );
}

/** the row in the results: all the places he has reached so far */
function Seen({ worlds, show }: { worlds: number; show: boolean }) {
  const n = Math.min(WORLDS, worlds);
  return (
    <div className={`dj-seen ${show ? 'show' : ''}`} aria-label={`World ${n} of ${WORLDS}`}>
      {PLACES.map((p, i) => {
        const src = getImage(`jump|land${i}`);
        const on = i < worlds - 1 || worlds > WORLDS;
        return (
          <span key={p.name} className={`${on ? 'on' : ''} ${i === worlds - 1 ? 'is-here' : ''}`} style={{ transitionDelay: `${i * 70}ms` }}>
            {src && <img src={src} alt="" draggable={false} />}
          </span>
        );
      })}
    </div>
  );
}
