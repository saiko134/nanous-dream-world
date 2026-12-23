/** Dream Wars: the playing screen (sky, score, hearts, power-ups, boss bar, MEOW button, pause, results). */
import { memo, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import '../../styles/games.css';
import '../../styles/blocks.css';
import '../../styles/wars.css';
import { DANGER, WarsGame, type WarsResult, type WarsSnapshot } from './engine';
import type { Timed } from './world';
import { MAX_HEARTS, MAX_MULT, RAGE_AT } from './world';
import { useNav, usePlayerLook } from '../../app/nav';
import { useGame, type EndlessSummary } from '../../core/store';
import { audio } from '../../core/audio/engine';
import { usePortrait } from '../../cat/portraits';
import { formatNumber, formatTime } from '../../core/util';
import { haptic, sfx } from '../../core/feedback';
import { Btn } from '../../ui/components';
import { HeartIcon, PauseIcon } from '../../ui/icons';
import { GameLogo } from '../../ui/Logo';
import { PauseMenu } from '../shared/GameUI';
import { EndlessResults, TrophyRing } from '../shared/Endless';

const EMPTY: WarsSnapshot = {
  ready: false,
  phase: 'wait',
  score: 0,
  hearts: 3,
  mult: 1,
  chain: 0,
  wave: 0,
  zone: 0,
  weapon: 1,
  meter: 0,
  boss: null,
  timers: [],
  banner: null,
  toast: null,
  still: false,
  hurt: 0,
  roar: 0,
};
const noSub = () => () => {};
const noSnap = () => EMPTY;

const RIBBONS = ['Safe landing!', 'What a flight!', 'Sky hero!', 'Legend of the sky!'];

export default function WarsScreen() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<WarsGame | null>(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [summary, setSummary] = useState<EndlessSummary<WarsResult> | null>(null);
  const look = usePlayerLook();
  const startGame = useNav((s) => s.startGame);
  const endGame = useNav((s) => s.endGame);
  const learned = useGame((s) => !!s.flags['dw-tutorial']);
  const [bestAtStart] = useState(() => useGame.getState().wars.best);
  const head = usePortrait(look, 'head', 160);

  useEffect(() => {
    let g: WarsGame;
    try {
      g = new WarsGame(stageRef.current!, look, {
        onPoints: (p, pops, bosses) => useGame.getState().scoreWars(p, pops, bosses),
        onOver: (r) => {
          const s = useGame.getState();
          s.setFlag('dw-tutorial');
          setSummary(s.finishWars(r));
        },
      });
    } catch {
      return setFailed(true); // no WebGL2 on this device
    }
    audio.setTheme('dw0');
    setGame(g);
    if (import.meta.env.DEV) (window as unknown as { __dw?: WarsGame }).__dw = g;
    return () => g.dispose();
    // the outfit cannot change while he is flying
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const snap = useSyncExternalStore(game?.subscribe ?? noSub, game?.getSnapshot ?? noSnap);
  const flying = snap.phase === 'play';

  useEffect(() => {
    game?.setPaused(paused);
  }, [game, paused]);
  // a phone call or another app: the nightmares wait politely
  useEffect(() => {
    const away = () => document.hidden && game?.getSnapshot().phase === 'play' && setPaused(true);
    document.addEventListener('visibilitychange', away);
    return () => document.removeEventListener('visibilitychange', away);
  }, [game]);

  /** the points are booked already; this adds the high score, coins and energy */
  const book = () => {
    if (!game || summary || game.world.score <= 0) return;
    game.setPaused(true);
    useGame.getState().finishWars(game.result());
  };
  const again = () => {
    book();
    startGame('dreamwars');
  };
  const home = () => {
    book();
    endGame();
  };

  const isBest = bestAtStart > 0 && snap.score > bestAtStart;

  return (
    <div className={`game-screen dw-screen dw-zone-${snap.zone}`}>
      <div className="dw-stage" ref={stageRef} data-noswipe />

      {snap.hurt > 0 && <i className="dw-hurt" key={`h${snap.hurt}`} aria-hidden />}
      {flying && snap.hearts === 1 && <i className="dw-last" aria-hidden />}

      <header className={`db-top dw-top ${flying ? '' : 'g-hidden'}`}>
        <Btn variant="cream" round size="s" icon={<PauseIcon />} onClick={() => setPaused(true)} ariaLabel="Pause" sound="open" />
        <div className="db-score dw-score">
          <small>{isBest ? 'New best!' : `Wave ${Math.max(1, snap.wave)}`}</small>
          <b>{formatNumber(snap.score)}</b>
        </div>
        <TrophyRing game="dreamwars" points={snap.score} />
      </header>

      <div className={`dw-under ${flying ? '' : 'g-hidden'}`}>
        <Hearts n={snap.hearts} />
        <Chain mult={snap.mult} part={snap.chain} />
      </div>

      {snap.boss && flying && (
        <div className={`dw-boss ${snap.boss.mad ? 'is-mad' : ''}`} key={`b${snap.boss.id}`} role="progressbar" aria-label={snap.boss.name} aria-valuenow={Math.round(snap.boss.hp * 100)}>
          {snap.boss.face && <img src={snap.boss.face} alt="" draggable={false} />}
          <span>{snap.boss.name}</span>
          <div>
            <u style={{ transform: `scaleX(${snap.boss.hp})` }} />
            <i style={{ transform: `scaleX(${snap.boss.hp})` }} />
            {/* from here on he is angry */}
            <s style={{ left: `${RAGE_AT * 100}%` }} />
          </div>
        </div>
      )}

      {flying && game && snap.timers.length > 0 && (
        <div className="dw-timers">
          {snap.timers.map((t) => (
            <Timer key={t.kind} kind={t.kind} left={t.left} src={game.iconOf(t.kind)} />
          ))}
        </div>
      )}

      {snap.banner && flying && snap.banner.kind !== 'boss' && (
        <div className={`dw-banner is-${snap.banner.kind}`} key={`w${snap.banner.id}`}>
          <b>{snap.banner.big}</b>
          <span>{snap.banner.small}</span>
        </div>
      )}
      {snap.banner?.kind === 'boss' && flying && (
        <div className="dw-alarm" key={`w${snap.banner.id}`}>
          <i className="dwa-siren" aria-hidden />
          <div className="dwa-band">
            <i className="dwa-tape" aria-hidden />
            <i className="dwa-rays" aria-hidden />
            {snap.banner.face && <img src={snap.banner.face} alt="" draggable={false} />}
            <p>
              <small>{DANGER}</small>
              <b>{snap.banner.big}</b>
              <span>{snap.banner.small}</span>
            </p>
            <i className="dwa-tape is-low" aria-hidden />
          </div>
        </div>
      )}
      {snap.toast && flying && (
        <div className="dw-toast" key={`t${snap.toast.id}`}>
          {snap.toast.text}
        </div>
      )}

      {snap.roar > 0 && flying && (
        <div className="dw-cutin" key={`r${snap.roar}`} aria-hidden>
          <i />
          {head && <img src={head} alt="" draggable={false} />}
          <b>MEEEOW!</b>
        </div>
      )}

      <MeowButton show={flying} meter={snap.meter} src={head} hint={!learned} onRoar={() => game?.roar() ?? false} />

      {snap.phase === 'wait' && !failed && (
        <div className="dw-intro">
          <div className="dw-intro-logo">
            <GameLogo game="dreamwars" width={250} />
          </div>
          {snap.ready ? (
            <div className="dw-hint">
              <i className="tut-hand drag" aria-hidden />
              <div className="dw-hint-card">
                <b>Touch and drag to fly</b>
                <span>{learned ? (bestAtStart ? `Your best: ${formatNumber(bestAtStart)}` : 'Duddley shoots by himself.') : 'Duddley shoots by himself. Catch pink stardust to charge his MEOW!'}</span>
              </div>
            </div>
          ) : (
            <div className="gl-dots dw-wait">
              <i />
              <i />
              <i />
            </div>
          )}
        </div>
      )}
      {snap.phase === 'wait' && <Btn variant="cream" round size="s" className="dw-exit" icon={<PauseIcon />} onClick={() => setPaused(true)} ariaLabel="Pause" sound="open" />}

      {snap.still && flying && !paused && (
        <div className="dw-hint is-still">
          <i className="tut-hand drag" aria-hidden />
          <div className="dw-hint-card">
            <b>Touch to fly on</b>
          </div>
        </div>
      )}

      {failed && (
        <div className="dw-fail">
          <p>This device cannot draw Dream Wars. The other games work fine!</p>
          <Btn variant="gold" onClick={() => endGame()}>
            Back home
          </Btn>
        </div>
      )}

      {paused && !summary && (
        <PauseMenu
          heading={{ small: 'Dream Wars · endless', big: snap.phase === 'wait' ? 'Ready for take-off' : `Score ${formatNumber(snap.score)} · wave ${Math.max(1, snap.wave)}` }}
          restartLabel="New flight"
          leaveLabel="Land & leave"
          note="Leaving ends this flight. Your points always count."
          onResume={() => setPaused(false)}
          onRestart={again}
          onHome={home}
        />
      )}

      {summary && (
        <EndlessResults
          game="dreamwars"
          summary={summary}
          ribbon={RIBBONS[Math.min(RIBBONS.length - 1, summary.run.bosses)]}
          line={summary.run.bosses ? `${summary.run.bosses} ${summary.run.bosses === 1 ? 'boss' : 'bosses'} sent back to sleep` : 'Duddley had to make a soft landing'}
          facts={[`wave ${summary.run.wave}`, `${formatNumber(summary.run.pops)} popped`, formatTime(summary.run.timeMs)]}
          onAgain={() => startGame('dreamwars')}
          onHome={() => endGame()}
        />
      )}
    </div>
  );
}

const Hearts = memo(function Hearts({ n }: { n: number }) {
  return (
    <div className="dw-hearts" aria-label={`${n} hearts`}>
      {Array.from({ length: MAX_HEARTS }, (_, i) => (
        <span key={i} className={i < n ? 'on' : ''}>
          <HeartIcon size={26} />
        </span>
      ))}
    </div>
  );
});

const Chain = memo(function Chain({ mult, part }: { mult: number; part: number }) {
  return (
    <div className={`dw-chain m${mult}`} aria-label={`Points times ${mult}`}>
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

const Timer = memo(function Timer({ left, src }: { kind: Timed; left: number; src: string }) {
  return (
    <span className={`dw-timer ${left < 0.22 ? 'is-ending' : ''}`}>
      <svg viewBox="0 0 44 44" aria-hidden>
        <circle cx="22" cy="22" r="19" />
        <circle className="on" cx="22" cy="22" r="19" pathLength={100} strokeDasharray={`${left * 100} 100`} />
      </svg>
      <img src={src} alt="" draggable={false} />
    </span>
  );
});

const MeowButton = memo(
  function MeowButton({ show, meter, src, hint, onRoar }: { show: boolean; meter: number; src: string | null; hint: boolean; onRoar: () => boolean }) {
    const ready = meter >= 1;
    return (
      <button
        className={`dw-meow ${ready ? 'ready' : ''} ${show ? '' : 'is-away'}`}
        // the first touch counts: in the heat of the battle there is no time for a click
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!onRoar()) {
            sfx('wrong');
            haptic('light');
          }
        }}
        onClick={(e) => e.detail === 0 && onRoar()}
        aria-label={ready ? 'MEOW: clear the sky' : `MEOW charges, ${Math.round(meter * 100)}%`}
      >
        <svg viewBox="0 0 80 80" aria-hidden>
          <circle cx="40" cy="40" r="35" />
          <circle className="on" cx="40" cy="40" r="35" pathLength={100} strokeDasharray={`${Math.min(1, meter) * 100} 100`} />
        </svg>
        {src && <img src={src} alt="" draggable={false} />}
        <b>{ready ? 'MEOW!' : `${Math.round(meter * 100)}%`}</b>
        {ready && hint && <span className="dw-meow-tip">Tap for a giant MEOW!</span>}
      </button>
    );
  },
  (a, b) => a.show === b.show && a.meter === b.meter && a.src === b.src && a.hint === b.hint,
);
