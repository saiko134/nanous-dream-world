/** Dream Rooms: the playing screen (HUD, the box, pause, results). */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import '../../styles/games.css';
import { DreamRoomGame, comboWord, roomStamp, type DRResume, type DRSnapshot } from './engine';
import { DREAM, nightOf } from './dream';
import { roomLevel, roomName } from './levels';
import { isPlace, placeOf } from './places';
import { wallArt } from './roomScene';

import { useNav, usePlayerLook } from '../../app/nav';
import { useGame, saveResume, loadResume, clearResume, type RewardSummary, type RunResult } from '../../core/store';
import { audio, type MusicTheme } from '../../core/audio/engine';
import { GameTopBar, PauseMenu, ResultsPanel } from '../shared/GameUI';
import { HintButton } from '../shared/Hint';
import { RoomVisit } from '../../ui/story';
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
  magic: 0,
  magicReady: false,
  magicOn: false,
  night: DREAM ? 1 : 0,
  dawn: DREAM ? 1 : 0,
};
/** places where the sun never comes up */
const NO_DAWN = new Set(['night', 'space', 'haunted', 'reef', 'sunset']);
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

/** Dudley's paw fills up with everything that finds its place; a full one is a tap away from magic. */
function MagicPaw({ part, ready, on, tap }: { part: number; ready: boolean; on: boolean; tap: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const was = useRef(ready);
  useEffect(() => {
    if (ready && !was.current) burstAt(ref.current, 14, 80);
    was.current = ready;
  }, [ready]);
  return (
    <button ref={ref} className={`dr-magic ${ready ? 'ready' : ''} ${on ? 'on' : ''}`} onClick={tap} aria-label={ready ? "Use Dudley's magic" : `Dudley's magic is ${Math.round(part * 100)}% full`}>
      <i className="dr-magic-glow" />
      <svg viewBox="0 0 64 64" aria-hidden>
        <circle cx="32" cy="32" r="30" fill="#fff" />
        <circle cx="32" cy="32" r="27.5" fill="#3a2a86" />
        <circle cx="32" cy="32" r="24.5" fill="none" stroke="#5a49b4" strokeWidth="5.5" />
        <circle className="dr-magic-ring" cx="32" cy="32" r="24.5" fill="none" stroke="#ffd15c" strokeWidth="5.5" strokeLinecap="round" pathLength="100" strokeDasharray="100 100" strokeDashoffset={100 - Math.max(0, part) * 100} transform="rotate(-90 32 32)" opacity={part > 0.01 ? 1 : 0} />
        <g className="dr-magic-paw">
          <path d="M32 31c5.6 0 10.5 5 10.5 9.6 0 3.6-2.900 5.100-5.500 4.600-2-.4-3.300-.9-5-.9s-3 .5-5 .9c-2.600.5-5.500-1-5.500-4.600C21.500 36 26.400 31 32 31z" />
          <ellipse cx="20.500" cy="29" rx="3.700" ry="4.900" transform="rotate(-22 20.500 29)" />
          <ellipse cx="27.500" cy="22.500" rx="3.900" ry="5.300" transform="rotate(-7 27.500 22.500)" />
          <ellipse cx="36.500" cy="22.500" rx="3.900" ry="5.300" transform="rotate(7 36.500 22.500)" />
          <ellipse cx="43.500" cy="29" rx="3.700" ry="4.900" transform="rotate(22 43.500 29)" />
        </g>
      </svg>
      <b>{ready ? 'Magic!' : 'Magic'}</b>
    </button>
  );
}

export default function DreamRoomsScreen({ level }: { level: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLButtonElement>(null);
  const [game, setGame] = useState<DreamRoomGame | null>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const pawRef = useRef<HTMLDivElement>(null);
  const tellRef = useRef<HTMLDivElement>(null);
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
  const magicTold = useGame((s) => !!s.flags['dr-magic-told']);
  const setFlag = useGame((s) => s.setFlag);

  // something to tell from here, not out of the game itself
  const toastT = useRef(0);
  const tell = (text: string, ms = 2200) => {
    clearTimeout(toastT.current);
    setToast(text);
    toastT.current = window.setTimeout(() => setToast(null), ms);
  };
  useEffect(() => () => clearTimeout(toastT.current), []);

  // create the engine
  useEffect(() => {
    let alive = true;
    let g: DreamRoomGame | null = null;
    audio.setTheme(`dr${worldIndex(level)}` as MusicTheme);

    // (a moment later, so that a screen that closes at once never builds a room)
    queueMicrotask(() => {
      if (!alive || !hostRef.current) return;
      const saved = loadResume<DRResume>('dreamrooms', level)?.data ?? null;
      const resume = saved && Array.isArray(saved.air) && saved.room === roomStamp(room) ? saved : null;
      g = new DreamRoomGame(hostRef.current, room, look, wallArt, resume, {
        onSave: (r) => saveResume<DRResume>('dreamrooms', level, r),
        onComplete: (r) => {
          const run: RunResult = { challenges: [r.misses === 0, r.streak], timeMs: Math.round(r.timeMs), misses: r.misses, hintsUsed: r.hints };
          const st = useGame.getState();
          const sum = st.completeLevel('dreamrooms', level, run);
          st.addStats({ playTimeMs: Math.round(r.timeMs) });
          clearResume('dreamrooms');
          setSummary(sum);
        },
        onWish: () => {
          const st = useGame.getState();
          if (st.flags['dr-wish-told']) return;
          st.setFlag('dr-wish-told');
          tell("Make Dudley's wish come true!", 3600);
        },
        onStat: (k) => useGame.getState().addStats({ [k]: 1 }),
      }, level, level === 0 && !useGame.getState().flags['dr-air-tutorial']);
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

  const playing = snap.phase === 'play';
  // told once in a room it stays there until the first thing is in its place, so that nothing jumps around
  const tutorial = !tutorialDone && level === 0 && playing && snap.placed === 0 ? (snap.unpacked === 0 ? 'box' : snap.air > 0 && (DREAM || !snap.dragging) ? 'drag' : null) : null;
  const telling = DREAM && !!tutorial;

  // layout → camera safe area and the box viewport
  const relayout = useCallback(() => {
    if (!game || !hostRef.current) return;
    const host = hostRef.current.getBoundingClientRect();
    const top = topRef.current ? topRef.current.getBoundingClientRect().bottom - host.top : 80;
    const b = boxRef.current?.getBoundingClientRect();
    const boxTop = b ? host.bottom - b.top : 150;
    const card = document.querySelector<HTMLElement>('.results-card');
    const cardH = card ? card.offsetHeight + 40 : 40;
    // leave a band around the room for the floating items
    const side = Math.max(DREAM ? 6 : 10, Math.min(46, host.width * (DREAM ? 0.03 : 0.06)));
    game.setLayout(
      playing
        ? { top: top + 10, bottom: boxTop - 14, left: side, right: side }
        : { top: snap.phase === 'view' ? 30 : 20, bottom: snap.phase === 'view' ? 100 : Math.min(host.height * 0.62, cardH), left: 8, right: 8 },
      b ? { x: b.left - host.left, y: b.top - host.top, w: b.width, h: b.height } : null,
      [hintRef.current, pawRef.current, DREAM ? tellRef.current : null].filter((e) => !!e).map((e) => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight })),
    );
  }, [game, snap.phase, summary, telling]);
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

  const magic = () => {
    const no = game?.castMagic();
    if (no) {
      tell(no);
      sfx('tick');
    } else {
      setToast(null);
      if (!magicTold) setFlag('dr-magic-told');
    }
  };

  const name = roomName(level);
  const sky = isPlace(name) ? placeOf(name).sky : null;
  const leave = () => endGame();
  const restart = () => {
    clearResume('dreamrooms');
    startGame('dreamrooms', level);
  };

  const full = playing && snap.air >= snap.capacity && snap.boxState !== 'none';

  return (
    <div className="game-screen dr-screen">
      <div className={`dr-sky${sky ? ` sky-${sky}` : ''}`}>
        <i className="dr-tw a" />
        <i className="dr-tw b" />
      </div>
      {DREAM && !(sky && NO_DAWN.has(sky)) && <div className={`dr-dawn n${nightOf(level)}`} style={{ opacity: snap.dawn }} />}
      {DREAM && (
        <div className={`dr-night n${nightOf(level)}`} style={{ opacity: snap.night }}>
          <i className="a" />
          <i className="b" />
        </div>
      )}
      <div className="dr-stage" ref={hostRef} />
      {snap.magicOn && <div className="dr-whirl" />}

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
        <div className={`dr-combo c${(snap.combo?.n ?? 0) < 0 ? 4 : Math.min(4, Math.floor((snap.combo?.n ?? 3) / 2))}`} key={`combo${combo.id}`}>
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

      {DREAM && (
        <div ref={pawRef} className={`dr-magic-at ${playing ? '' : 'g-hidden-down'}`}>
          <MagicPaw part={snap.magicOn ? 0 : snap.magic} ready={snap.magicReady} on={snap.magicOn} tap={magic} />
          {snap.magicReady && !magicTold && !snap.dragging && playing && <div className="tut-bubble dr-magic-tip">Full! Tap my paw</div>}
        </div>
      )}

      {tutorial === 'box' && (
        <div className="dr-tut dr-tut-box">
          <div className="tut-hand" />
          <div className="tut-bubble">Tap the box!</div>
        </div>
      )}
      {tutorial === 'drag' && (
        <div ref={tellRef} className={`dr-tut-banner ${DREAM ? 'up' : ''}`}>
          <b>{DREAM ? 'Drag it to the glowing spot' : 'Drag the floating things into the room'}</b>
          <span>{DREAM ? 'Everything you put in its place wakes up a bit of the room!' : 'Everything has its own spot. Take all the time you like!'}</span>
        </div>
      )}

      {snap.phase === 'view' && <RoomVisit seed={level + new Date().getDate()} />}
      {snap.phase === 'view' && (
        <div className="dr-view-ui">
          <Btn variant="cream" icon={<BackIcon />} onClick={() => game?.leaveView()}>
            Back
          </Btn>
          <span className="dr-view-tip">
            <ZoomIcon /> Pinch to zoom · tap Dudley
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
