/** Dream Rooms: the playing screen (HUD, the box, pause, results). */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import '../../styles/games.css';
import { DreamRoomGame, comboWord, roomStamp, type DRResume, type DRSnapshot } from './engine';
import { roomLevel, roomName } from './levels';
import { isPlace, placeOf } from './places';
import { defaultArt } from './roomScene';
import { featuredArtTexture } from './art';

import { useNav, usePlayerLook } from '../../app/nav';
import { useGame, saveResume, loadResume, clearResume, type RewardSummary, type RunResult } from '../../core/store';
import { audio, type MusicTheme } from '../../core/audio/engine';
import { GameTopBar, PauseMenu, ResultsPanel } from '../shared/GameUI';
import { HintButton } from '../shared/Hint';
import { Btn, burstAt } from '../../ui/components';
import { BackIcon, ZoomIcon, StarIcon } from '../../ui/icons';
import { levelName, worldIndex } from '../../config/games';
import { sfx } from '../../core/feedback';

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
  streak: 0,
  streakDone: false,
  help: false,
};
const noSub = () => () => {};
const noSnap = () => EMPTY;

/** The dream streak: right placements in a row fill the bar; a full bar wins the star for good. */
function Streak({ now, goal, done }: { now: number; goal: number; done: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const was = useRef({ now, done });
  const [lost, setLost] = useState(0);
  useEffect(() => {
    if (done && !was.current.done) burstAt(ref.current, 16, 90);
    if (!done && now === 0 && was.current.now > 1) setLost((n) => n + 1);
    was.current = { now, done };
  }, [now, done]);
  return (
    <div ref={ref} className={`dr-streak ${done ? 'done' : ''} ${lost ? (lost % 2 ? 'lost-a' : 'lost-b') : ''}`} aria-label={done ? 'Dream streak earned' : `Streak ${now} of ${goal}`}>
      <span className="dr-streak-star">
        <StarIcon />
      </span>
      {done ? (
        <b className="dr-streak-word">Dream streak!</b>
      ) : (
        <>
          <span className="dr-streak-bar">
            <i style={{ transform: `scaleX(${Math.min(1, now / goal)})` }} />
          </span>
          <b key={now}>
            {now}
            <small>/{goal}</small>
          </b>
        </>
      )}
    </div>
  );
}

export default function DreamRoomsScreen({ level }: { level: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLButtonElement>(null);
  const [game, setGame] = useState<DreamRoomGame | null>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [asking, setAsking] = useState(false);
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

    featuredArtTexture(useGame.getState().featuredArt).then((tex) => {
      if (!alive || !hostRef.current) return;
      const saved = loadResume<DRResume>('dreamrooms', level)?.data ?? null;
      const resume = saved && Array.isArray(saved.air) && saved.room === roomStamp(room) ? saved : null;
      g = new DreamRoomGame(hostRef.current, room, look, defaultArt(tex), resume, {
        onSave: (r) => saveResume<DRResume>('dreamrooms', level, r),
        onComplete: (r) => {
          const run: RunResult = { challenges: [r.misses === 0, r.streak], timeMs: Math.round(r.timeMs), misses: r.misses, hintsUsed: r.hints };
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
      [hintRef.current].filter((e) => !!e).map((e) => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight })),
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
    game?.setPaused(paused || asking);
  }, [game, paused, asking]);

  useEffect(() => {
    if (snap.placed > 0 && !tutorialDone) setFlag('dr-air-tutorial');
  }, [snap.placed, tutorialDone, setFlag]);

  const name = roomName(level);
  const sky = isPlace(name) ? placeOf(name).sky : null;
  const leave = () => endGame();
  const restart = () => {
    clearResume('dreamrooms');
    startGame('dreamrooms', level);
  };

  const playing = snap.phase === 'play';

  const tutorial = !tutorialDone && level === 0 && playing && snap.placed === 0 ? (snap.unpacked === 0 ? 'box' : snap.air > 0 && !snap.dragging ? 'drag' : null) : null;
  const full = playing && snap.air >= snap.capacity && snap.boxState !== 'none';

  return (
    <div className="game-screen dr-screen">
      <div className={`dr-sky${sky ? ` sky-${sky}` : ''}`}>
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
        {playing && <Streak now={snap.streak} goal={room.streak} done={snap.streakDone} />}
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
      <div ref={hintRef} className={`dr-hint ${playing ? '' : 'g-hidden-down'}`}>
        <HintButton on={snap.help} text="I make one thing shine in the place where it goes. You keep your stars!" ask={() => game?.hint() ?? null} hold={setAsking} disabled={!playing} />
      </div>

      {tutorial === 'box' && (
        <div className="dr-tut dr-tut-box">
          <div className="tut-hand" />
          <div className="tut-bubble">Tap the box!</div>
        </div>
      )}
      {tutorial === 'drag' && (
        <div className="dr-tut-banner">
          <b>Drag the floating things into the room</b>
          <span>Everything has its own spot. Take all the time you like!</span>
        </div>
      )}

      {snap.phase === 'view' && (
        <div className="dr-view-ui">
          <Btn variant="cream" icon={<BackIcon />} onClick={() => game?.leaveView()}>
            Back
          </Btn>
          <span className="dr-view-tip">
            <ZoomIcon /> Pinch to zoom · tap Duddley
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


      {summary && snap.phase === 'celebrate' && (
        <ResultsPanel
          game="dreamrooms"
          level={level}
          summary={summary}
          notes={[undefined, `${room.streak} in a row`]}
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
