/** Dream Wars: the playing screen (sky, score, hearts, power-ups, boss bar, MEOW button, pause, results). */
import { memo, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import '../../styles/games.css';
import '../../styles/blocks.css';
import '../../styles/wars.css';
import { DANGER, WarsGame, type WarsResult, type WarsSnapshot } from './engine';
import { PERK_MAP, type Perk } from './perks';
import type { Timed } from './world';
import { MAX_MULT, RAGE_AT, SHOW_AT } from './world';
import { useNav, usePlayerLook } from '../../app/nav';
import { FURN_MAP, PLUSHES } from '../../config/furniture';
import { plushCount } from '../../core/plush';
import { useGame, type EndlessSummary } from '../../core/store';
import { audio } from '../../core/audio/engine';
import { usePortrait } from '../../cat/portraits';
import { formatNumber, formatTime } from '../../core/util';
import { haptic, sfx } from '../../core/feedback';
import { Btn } from '../../ui/components';
import { HomePic } from '../../ui/home';
import { HeartIcon, PauseIcon } from '../../ui/icons';
import { GameLogo } from '../../ui/Logo';
import { PauseMenu } from '../shared/GameUI';
import { EndlessResults, TrophyRing } from '../shared/Endless';

const EMPTY: WarsSnapshot = {
  ready: false,
  phase: 'wait',
  score: 0,
  hearts: 3,
  most: 3,
  mult: 1,
  chain: 0,
  wave: 0,
  zone: 0,
  weapon: 1,
  meter: 0,
  boss: null,
  timers: [],
  offer: null,
  perks: {},
  special: null,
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
  /** the plushies that were left behind on this flight */
  const [plushes, setPlushes] = useState<string[]>([]);
  const [fresh, setFresh] = useState<string | null>(null);
  const [bestAtStart] = useState(() => useGame.getState().wars.best);
  const head = usePortrait(look, 'head', 160);

  useEffect(() => {
    let g: WarsGame;
    try {
      g = new WarsGame(stageRef.current!, look, {
        onPoints: (p, pops, bosses) => useGame.getState().scoreWars(p, pops, bosses),
        onBoss: (kind) => {
          const won = useGame.getState().beatBoss(kind);
          setFresh(won);
          if (won) setPlushes((l) => [...l, won]);
        },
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
        <Hearts n={snap.hearts} most={snap.most} />
        <Chain mult={snap.mult} part={snap.chain} />
      </div>

      {snap.boss && flying && (
        <div className={`dw-boss ${snap.boss.mad ? 'is-mad' : ''}`} key={`b${snap.boss.id}`} role="progressbar" aria-label={snap.boss.name} aria-valuenow={Math.round(snap.boss.hp * 100)}>
          {snap.boss.face && <img src={snap.boss.face} alt="" draggable={false} />}
          <span>{snap.boss.name}</span>
          <div>
            <u style={{ transform: `scaleX(${snap.boss.hp})` }} />
            <i style={{ transform: `scaleX(${snap.boss.hp})` }} />
            {/* here he brings out his showpiece, and from there on he is angry */}
            <s style={{ left: `${SHOW_AT * 100}%` }} />
            <s style={{ left: `${RAGE_AT * 100}%` }} />
          </div>
        </div>
      )}

      {flying && game && snap.timers.length > 0 && (
        <div className="dw-timers">
          {snap.timers.map((t) => (
            <Timer key={t.kind} kind={t.kind} left={t.left} plus={t.plus} src={game.iconOf(t.kind)} />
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
      {snap.special && flying && (
        <div className="dw-special" key={`s${snap.special.id}`}>
          <small>Special attack</small>
          <b>{snap.special.text}</b>
        </div>
      )}
      {snap.offer && flying && game && !paused && <Presents offer={snap.offer} have={snap.perks} plush={fresh} game={game} />}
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

      <MeowButton show={flying && !snap.offer} meter={snap.meter} src={head} hint={!learned} onRoar={() => game?.roar() ?? false} />

      {snap.phase === 'wait' && !failed && (
        <div className="dw-intro">
          <div className="dw-intro-logo">
            <GameLogo game="dreamwars" width={250} />
            {learned && <PlushStrip />}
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
          extra={(show) => <PlushGain ids={plushes} show={show} onOpen={() => endGame()} />}
          onAgain={() => startGame('dreamwars')}
          onHome={() => endGame()}
        />
      )}
    </div>
  );
}

/** Out of the wreck of a boss: three presents, one to keep for the rest of the flight. */
function Presents({ offer, have, plush, game }: { offer: Perk[]; have: Partial<Record<Perk, number>>; plush: string | null; game: WarsGame }) {
  const [taken, setTaken] = useState<Perk | null>(null);
  // the finger is still on the glass from the fight: a moment before anything can be chosen
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 650);
    const s = plush
      ? setTimeout(() => {
          sfx('unlock');
          haptic('success');
        }, 420)
      : 0;
    return () => {
      clearTimeout(t);
      clearTimeout(s);
    };
  }, [plush]);
  const take = (p: Perk) => {
    if (taken || !open) return;
    setTaken(p);
    sfx('select');
    haptic('medium');
    setTimeout(() => game.choose(p), 420);
  };
  return (
    <div className={`dw-presents ${taken ? 'is-done' : ''}`} role="dialog" aria-label="Pick a present">
      {plush && (
        <div className="dwp-plush">
          <i aria-hidden />
          <HomePic k={`decor|${plush}`} size={132} />
          <span>
            <small>He left his plush for Duddley!</small>
            <b>{FURN_MAP[plush].name}</b>
          </span>
        </div>
      )}
      <h2>
        {!plush && <small>He left something behind</small>}
        Pick one!
      </h2>
      <div className="dwp-row">
        {offer.map((id, i) => {
          const p = PERK_MAP[id];
          const n = have[id] ?? 0;
          return (
            <button key={id} className={taken === id ? 'is-taken' : ''} style={{ ['--tint' as string]: p.tint, animationDelay: `${120 + i * 110}ms` }} onClick={() => take(id)}>
              <span className="dwp-pic">
                <i aria-hidden />
                <img src={game.spriteOf(p.icon, 128)} alt="" draggable={false} />
              </span>
              <b>{p.name}</b>
              <span className="dwp-text">{p.text}</span>
              <span className="dwp-dots" aria-label={`${n} of ${p.max}`}>
                {Array.from({ length: p.max }, (_, k) => (
                  <i key={k} className={k < n ? 'on' : k === n ? 'next' : ''} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <p>It stays with you for the whole flight</p>
    </div>
  );
}

/** before take-off: whose plush is still missing? */
function PlushStrip() {
  const home = useGame((s) => s.home);
  const n = plushCount(home);
  if (n === PLUSHES.length) return null;
  return (
    <div className="dw-shelf">
      <span>
        {PLUSHES.map((p) => (
          <i key={p.id} className={home.owned.includes(p.id) ? 'on' : ''}>
            <HomePic k={`decor|${p.id}`} size={40} />
          </i>
        ))}
      </span>
      <small>
        Beat a boss for a chance on his plush · {n}/{PLUSHES.length}
      </small>
    </div>
  );
}

/** the row in the results: they move in with Duddley */
function PlushGain({ ids, show, onOpen }: { ids: string[]; show: boolean; onOpen: () => void }) {
  const n = useGame((s) => plushCount(s.home));
  if (!ids.length) return null;
  return (
    <button
      className={`rs-home rs-plush ${show ? 'show' : ''}`}
      onClick={() => {
        sfx('open');
        onOpen();
        useNav.getState().push({ kind: 'plushes', pick: ids[ids.length - 1] });
      }}
      aria-label="To the boss plushies"
    >
      {ids.slice(0, 3).map((id) => (
        <HomePic key={id} k={`decor|${id}`} size={50} className="rs-foodpic" />
      ))}
      <span className="rs-htext">
        <b>{ids.length > 1 ? `${ids.length} boss plushies!` : `${FURN_MAP[ids[0]].name}!`}</b>
        <small>{n === PLUSHES.length ? 'You have all six: a surprise waits!' : `${n} of ${PLUSHES.length} for The Final Boss outfit`}</small>
      </span>
      <i>›</i>
    </button>
  );
}

const Hearts = memo(function Hearts({ n, most }: { n: number; most: number }) {
  return (
    <div className="dw-hearts" aria-label={`${n} hearts`}>
      {Array.from({ length: most }, (_, i) => (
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

const Timer = memo(function Timer({ left, plus, src }: { kind: Timed; left: number; plus: boolean; src: string }) {
  return (
    <span className={`dw-timer ${left < 0.22 ? 'is-ending' : ''} ${plus ? 'is-super' : ''}`}>
      <svg viewBox="0 0 44 44" aria-hidden>
        <circle cx="22" cy="22" r="19" />
        <circle className="on" cx="22" cy="22" r="19" pathLength={100} strokeDasharray={`${left * 100} 100`} />
      </svg>
      <img src={src} alt="" draggable={false} />
      {plus && <b>x2</b>}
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
