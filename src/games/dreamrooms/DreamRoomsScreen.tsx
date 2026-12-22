/** Dream Rooms: the playing screen (HUD, the box, pause, results). */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import '../../styles/games.css';
import { DreamRoomGame, comboWord, type DRResume, type DRSnapshot } from './engine';
import { roomLevel } from './levels';
import { defaultArt } from './roomScene';
import { featuredArtTexture } from './art';
import { preloadThumbs } from './itemThumbs';
import { useNav, usePlayerLook } from '../../app/nav';
import { useGame, saveResume, loadResume, clearResume, type RewardSummary, type RunResult } from '../../core/store';
import { audio, type MusicTheme } from '../../core/audio/engine';
import { GameTopBar, PauseMenu, ResultsPanel } from '../shared/GameUI';
import { Btn, burstAt } from '../../ui/components';
import { ClockIcon, BackIcon, ZoomIcon, RestartIcon, StarIcon } from '../../ui/icons';
import { formatTime } from '../../core/util';
import { usePortrait } from '../../cat/portraits';
import { levelName, worldIndex } from '../../config/games';
import { sfx } from '../../core/feedback';

/** the one second chance when the clock runs out */
const EXTRA_MS = 45000;

const EMPTY: DRSnapshot = {
  air: 0,
  capacity: 6,
  placed: 0,
  total: 1,
  boxState: 'none',
  boxesLeft: 0,
  inBox: 0,
  unpacked: 0,
  dragging: false,
  misses: 0,
  phase: 'play',
  toast: null,
  combo: null,
  float: null,
  timeUp: false,
  bonus: null,
};
const noSub = () => () => {};
const noSnap = () => EMPTY;

/** The countdown: how much is left, whether the speed star is still in reach, and seconds won back. */
function Countdown({ game, bonus, stopped }: { game: DreamRoomGame | null; bonus: DRSnapshot['bonus']; stopped: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 200);
    return () => clearInterval(id);
  }, []);
  const [plus, setPlus] = useState<DRSnapshot['bonus']>(null);
  useEffect(() => {
    if (!bonus) return;
    setPlus(bonus);
    const t = setTimeout(() => setPlus(null), 1100);
    return () => clearTimeout(t);
  }, [bonus]);
  if (!game) return null;
  const left = Math.ceil(game.leftMs / 1000);
  const total = (game.room.limitMs / 1000) | 0;
  const star = game.starInReach;
  const state = left <= 10 ? 'last' : left <= 30 ? 'low' : '';
  return (
    <div className={`dr-clock ${state} ${stopped ? 'stopped' : ''}`} role="timer" aria-label={`${left} seconds left`}>
      <svg className="dr-clock-ring" viewBox="0 0 36 36" aria-hidden>
        <circle cx="18" cy="18" r="15" />
        <circle className="on" cx="18" cy="18" r="15" pathLength={100} strokeDasharray={`${Math.min(100, (left / total) * 100)} 100`} />
      </svg>
      <ClockIcon />
      <b key={state === 'last' ? `s${left}` : 'run'}>{formatTime(left * 1000)}</b>
      <span className={`dr-clock-star ${star ? 'on' : ''}`} aria-label={star ? 'Speed star in reach' : 'Speed star missed'}>
        <StarIcon />
      </span>
      {plus && (
        <i className="dr-clock-plus" key={`p${plus.id}`}>
          +{plus.s}s
        </i>
      )}
    </div>
  );
}

function TimeUpCard({ placed, total, canExtend, onExtend, onRetry, onLeave }: { placed: number; total: number; canExtend: boolean; onExtend: () => void; onRetry: () => void; onLeave: () => void }) {
  const look = usePlayerLook();
  const portrait = usePortrait(look, 'full', 256);
  const left = total - placed;
  return (
    <div className="results-scrim dr-timeup">
      <div className="results-card">
        <div className="rs-ribbon ribbon">Time&apos;s up!</div>
        {portrait && <img className="rs-cat" src={portrait} alt="" draggable={false} />}
        <div className="dr-tu-clock" aria-hidden>
          <ClockIcon size={64} />
        </div>
        <p className="dr-tu-text">{left === 1 ? 'Only one thing left to place!' : left <= 5 ? `So close — only ${left} things to go!` : `${placed} of ${total} things found their place.`}</p>
        <div className="bar bar-rose dr-tu-bar">
          <i style={{ width: `${(placed / Math.max(1, total)) * 100}%` }} />
        </div>
        <div className="rs-actions">
          {canExtend && (
            <Btn variant="gold" size="l" block shine icon={<ClockIcon />} onClick={onExtend} sound={null}>
              +45 SECONDS
            </Btn>
          )}
          <div className="rs-row">
            <Btn variant={canExtend ? 'lav' : 'gold'} block icon={<RestartIcon />} onClick={onRetry}>
              Try again
            </Btn>
            <Btn variant="cream" block icon={<BackIcon />} onClick={onLeave}>
              Leave
            </Btn>
          </div>
          <small className="dr-tu-note">{canExtend ? 'One second chance per room — it gives up the Speedy star.' : 'Tip: quick placements in a row win seconds back.'}</small>
        </div>
      </div>
    </div>
  );
}

export default function DreamRoomsScreen({ level }: { level: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLButtonElement>(null);
  const [game, setGame] = useState<DreamRoomGame | null>(null);
  const [paused, setPaused] = useState(false);
  const [summary, setSummary] = useState<RewardSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const look = usePlayerLook();
  const room = useMemo(() => roomLevel(level), [level]);
  const startGame = useNav((s) => s.startGame);
  const endGame = useNav((s) => s.endGame);
  const push = useNav((s) => s.push);
  const tutorialDone = useGame((s) => !!s.flags['dr-air-tutorial']);
  const setFlag = useGame((s) => s.setFlag);

  // create the engine
  useEffect(() => {
    let alive = true;
    let g: DreamRoomGame | null = null;
    audio.setTheme(`dr${worldIndex(level)}` as MusicTheme);
    preloadThumbs(room.slots.map((s) => ({ kind: s.kind, v: s.variant })));
    featuredArtTexture(useGame.getState().featuredArt).then((tex) => {
      if (!alive || !hostRef.current) return;
      const saved = loadResume<DRResume>('dreamrooms', level)?.data ?? null;
      const resume = saved && Array.isArray(saved.air) ? saved : null;
      g = new DreamRoomGame(hostRef.current, room, look, defaultArt(tex), resume, {
        onSave: (r) => saveResume<DRResume>('dreamrooms', level, r),
        onComplete: (r) => {
          const run: RunResult = { challenges: [r.misses === 0, r.speedy], timeMs: Math.round(r.timeMs), misses: r.misses, hintsUsed: 0 };
          const st = useGame.getState();
          const sum = st.completeLevel('dreamrooms', level, run);
          st.addStats({ playTimeMs: Math.round(r.timeMs) });
          clearResume('dreamrooms');
          setSummary(sum);
        },
        onStat: (k) => useGame.getState().addStats({ [k]: 1 }),
      });
      setGame(g);
      if (import.meta.env.DEV) (window as unknown as { __dr?: DreamRoomGame }).__dr = g;
    });
    return () => {
      alive = false;
      g?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const snap = useSyncExternalStore(game?.subscribe ?? noSub, game?.getSnapshot ?? noSnap);

  // layout → camera safe area and the box viewport
  const relayout = useCallback(() => {
    if (!game || !hostRef.current) return;
    const host = hostRef.current.getBoundingClientRect();
    const top = topRef.current ? topRef.current.getBoundingClientRect().bottom - host.top : 80;
    const b = boxRef.current?.getBoundingClientRect();
    const boxTop = b ? host.bottom - b.top : 150;
    const playing = snap.phase === 'play';
    const card = document.querySelector<HTMLElement>('.results-card');
    const cardH = card ? card.offsetHeight + 40 : 40;
    // leave a band around the room for the floating items
    const side = Math.max(10, Math.min(46, host.width * 0.06));
    game.setLayout(
      playing
        ? { top: top + 10, bottom: boxTop - 14, left: side, right: side }
        : { top: snap.phase === 'view' ? 30 : 20, bottom: snap.phase === 'view' ? 100 : Math.min(host.height * 0.62, cardH), left: 8, right: 8 },
      b ? { x: b.left - host.left, y: b.top - host.top, w: b.width, h: b.height } : null,
    );
  }, [game, snap.phase, summary]);
  useLayoutEffect(() => {
    relayout();
    const ro = new ResizeObserver(relayout);
    if (hostRef.current) ro.observe(hostRef.current);
    return () => ro.disconnect();
  }, [relayout]);

  // toast bubbles
  useEffect(() => {
    if (!snap.toast) return setToast(null);
    setToast(snap.toast.text);
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [snap.toast]);

  // combo word
  const [combo, setCombo] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    if (!snap.combo) return;
    setCombo({ id: snap.combo.id, text: comboWord(snap.combo.n) });
    const t = setTimeout(() => setCombo(null), 1100);
    return () => clearTimeout(t);
  }, [snap.combo]);


  useEffect(() => {
    game?.setPaused(paused);
  }, [game, paused]);

  useEffect(() => {
    if (snap.placed > 0 && !tutorialDone) setFlag('dr-air-tutorial');
  }, [snap.placed, tutorialDone, setFlag]);

  const leave = () => {
    // a lost room starts fresh next time
    if (snap.timeUp) clearResume('dreamrooms');
    endGame();
  };
  const restart = () => {
    clearResume('dreamrooms');
    startGame('dreamrooms', level);
  };

  const playing = snap.phase === 'play';

  const tutorial = !tutorialDone && level === 0 && playing && snap.placed === 0 ? (snap.unpacked === 0 ? 'box' : snap.air > 0 && !snap.dragging ? 'drag' : null) : null;
  const full = playing && snap.air >= snap.capacity && snap.boxState !== 'none';

  return (
    <div className="game-screen dr-screen">
      <div className="dr-sky">
        <i className="dr-tw a" />
        <i className="dr-tw b" />
      </div>
      <div className="dr-stage" ref={hostRef} />

      <div ref={topRef} className="dr-top-wrap">
        <GameTopBar
          hidden={!playing}
          onPause={() => setPaused(true)}
          title={levelName('dreamrooms', level)}
          progress={snap.placed / Math.max(1, snap.total)}
          pulse={snap.placed}
          sub={
            <>
              {snap.placed}/{snap.total}
            </>
          }
          right={
            <div className="g-tools">
              <div className={`dr-miss pill ${snap.misses ? 'has' : ''}`} key={snap.misses} aria-label={`${snap.misses} misses`}>
                <b>
                  <span className="dr-miss-x">✕</span>
                  {snap.misses}
                </b>
                <small>misses</small>
              </div>
            </div>
          }
        />
        {playing && <Countdown game={game} bonus={snap.bonus} stopped={snap.unpacked === 0} />}
      </div>

      {toast && playing && (
        <div className="g-toast" key={`toast${snap.toast?.id}`}>
          {toast}
        </div>
      )}
      {combo && playing && (
        <div className={`dr-combo c${Math.min(4, Math.floor((snap.combo?.n ?? 3) / 2))}`} key={`combo${combo.id}`}>
          {combo.text}
        </div>
      )}
      {snap.float && playing && (
        <div className="dr-float" key={`float${snap.float.id}`} style={{ left: snap.float.x, top: snap.float.y }}>
          <span>{snap.float.text}</span>
        </div>
      )}

      {/* the 3D box is drawn by the engine inside this button's rectangle */}
      <button
        ref={boxRef}
        className={`dr-box-hit ${snap.boxState === 'none' || !playing ? 'gone' : ''} ${full ? 'full' : ''}`}
        onPointerDown={() => game?.tapBox()}
        aria-label="Open box"
      >
        {snap.boxState !== 'none' && (
          <span className="dr-box-badge">
            {snap.inBox}
            {snap.boxesLeft > 1 && <small>+{snap.boxesLeft - 1}</small>}
          </span>
        )}
      </button>
      {playing && snap.boxState === 'none' && snap.air > 0 && <div className="dr-unpacked">All unpacked!</div>}

      {tutorial === 'box' && (
        <div className="dr-tut dr-tut-box">
          <div className="tut-hand" />
          <div className="tut-bubble">Tap the box!</div>
        </div>
      )}
      {tutorial === 'drag' && (
        <div className="dr-tut-banner">
          <b>Drag the floating things into the room</b>
          <span>Everything has its own spot. Finish before the clock runs out!</span>
        </div>
      )}

      {snap.phase === 'view' && (
        <div className="dr-view-ui">
          <Btn variant="cream" icon={<BackIcon />} onClick={() => game?.leaveView()}>
            Back
          </Btn>
          <span className="dr-view-tip">
            <ZoomIcon /> Pinch to zoom · tap the cat
          </span>
        </div>
      )}

      {paused && (
        <PauseMenu
          game="dreamrooms"
          level={level}
          onResume={() => setPaused(false)}
          onRestart={restart}
          onHome={leave}
          onMap={() => {
            endGame();
            push({ kind: 'levels', game: 'dreamrooms', focus: level });
          }}
        />
      )}

      {snap.timeUp && playing && !paused && (
        <TimeUpCard
          placed={snap.placed}
          total={snap.total}
          canExtend={!game?.secondChance}
          onExtend={() => {
            sfx('timeBonus');
            burstAt(document.querySelector('.dr-clock'), 14, 80);
            game?.addTime(EXTRA_MS);
          }}
          onRetry={restart}
          onLeave={leave}
        />
      )}

      {summary && snap.phase === 'celebrate' && (
        <ResultsPanel
          game="dreamrooms"
          level={level}
          summary={summary}
          notes={[undefined, `under ${formatTime(room.parMs)}`]}
          onNext={() => startGame('dreamrooms', level + 1)}
          onReplay={() => {
            sfx('tap');
            restart();
          }}
          onHome={leave}
          onView={() => game?.enterView()}
        />
      )}
    </div>
  );
}
