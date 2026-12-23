/** Jewel Dreams: the playing screen (picture board, storage bar, goal card, cat, pause, results). */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import '../../styles/games.css';
import '../../styles/jewels.css';
import { HINT_MOVES, JewelGame, trayGrid, type JDResume, type JDSnapshot, type CatCue } from './engine';
import { jewelLevel } from './levels';
import { maxCap } from './sort';
import { artThumb } from './thumbs';
import { useNav, usePlayerLook } from '../../app/nav';
import { useGame, saveResume, loadResume, clearResume, type RewardSummary, type RunResult } from '../../core/store';
import { audio, type MusicTheme } from '../../core/audio/engine';
import { GameTopBar, PauseMenu, ResultsPanel } from '../shared/GameUI';
import { HintButton } from '../shared/Hint';
import { Btn } from '../../ui/components';
import { UndoIcon, BackIcon, CheckIcon, HeartIcon, ZoomIcon } from '../../ui/icons';
import { levelId, levelName, worldIndex } from '../../config/games';
import { CatStage, type CatStageApi } from '../../cat/CatStage';
import { sfx, haptic } from '../../core/feedback';
import { toast as showToast } from '../../ui/toast';

const EMPTY: JDSnapshot = {
  home: 0,
  total: 1,
  moves: 0,
  stored: 0,
  cap: 1,
  wasFull: false,
  hand: null,
  canUndo: false,
  phase: 'play',
  combo: null,
  toast: null,
  tut: null,
  help: 0,
};
const noSub = () => () => {};
const noSnap = () => EMPTY;

const TUTORIAL = {
  pick: ['Pick up a patch', 'Jewels of one colour that lie together lift off as a group.'],
  store: ['Lay it in the storage bar', 'Now you can see which colours belong underneath.'],
  placeable: ['An open spot wants this colour', 'Pick up the glowing group …'],
  place: ['… and tap the open spot', 'The jewels pour in and stay there for good.'],
} as const;

export default function JewelScreen({ level }: { level: number }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const wellRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const tutRef = useRef<HTMLDivElement>(null);
  const [inset, setInset] = useState({ top: 90, bottom: 230, tray: 150, card: 230 });
  const catApi = useRef<CatStageApi | null>(null);
  const [game, setGame] = useState<JewelGame | null>(null);
  const [paused, setPaused] = useState(false);
  const [asking, setAsking] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [peek, setPeek] = useState(false);
  const [summary, setSummary] = useState<RewardSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const look = usePlayerLook();
  const lvl = useMemo(() => jewelLevel(level), [level]);
  const goal = useMemo(() => artThumb(level, 320), [level]);
  const startGame = useNav((s) => s.startGame);
  const endGame = useNav((s) => s.endGame);
  const push = useNav((s) => s.push);
  const symbols = useGame((s) => s.settings.symbols);
  const tutorialDone = useGame((s) => !!s.flags['jd-patch-tutorial']);
  const setFlag = useGame((s) => s.setFlag);
  const featuredArt = useGame((s) => s.featuredArt);
  const setFeaturedArt = useGame((s) => s.setFeaturedArt);
  const [tutorial] = useState(!tutorialDone && level === 0);
  const slots = maxCap(lvl.storage);
  const grid = trayGrid(slots);

  useEffect(() => {
    audio.setTheme(`jd${worldIndex(level)}` as MusicTheme);
    const saved = loadResume<JDResume>('jeweldreams', level)?.data ?? null;
    const g = new JewelGame(
      stageRef.current!,
      lvl,
      useGame.getState().settings.symbols,
      saved && saved.v === 3 ? saved : null,
      {
        onSave: (r) => saveResume<JDResume>('jeweldreams', level, r),
        onComplete: (r) => {
          const run: RunResult = {
            challenges: [!r.wasFull, r.moves <= lvl.par],
            timeMs: Math.round(r.timeMs),
            moves: r.moves,
            par: lvl.par,
            hintsUsed: r.hints,
          };
          const st = useGame.getState();
          const sum = st.completeLevel('jeweldreams', level, run);
          st.addStats({ playTimeMs: Math.round(r.timeMs) });
          clearResume('jeweldreams');
          setSummary(sum);
        },
        onCat: (a: CatCue) => catApi.current?.play(a),
        onGems: (n) => useGame.getState().addStats({ gemsPlaced: n }),
      },
      { board: boardRef.current!, tray: trayRef.current!, well: wellRef.current! },
      { tutorial },
    );
    setGame(g);
    if (import.meta.env.DEV) (window as unknown as { __jd?: JewelGame }).__jd = g;
    return () => g.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const snap = useSyncExternalStore(game?.subscribe ?? noSub, game?.getSnapshot ?? noSnap);

  useEffect(() => {
    game?.setPaused(paused || viewing || asking);
  }, [game, paused, viewing, asking]);
  useEffect(() => {
    game?.setPeek(peek);
  }, [game, peek]);
  useEffect(() => {
    game?.setSymbols(symbols);
  }, [game, symbols]);

  useEffect(() => {
    if (!snap.toast) return setToast(null);
    setToast(snap.toast.text);
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [snap.toast]);

  useEffect(() => {
    if (tutorial && snap.moves >= 4) setFlag('jd-patch-tutorial');
  }, [snap.moves, tutorial, setFlag]);

  const playing = snap.phase === 'play';
  const celebrate = snap.phase === 'celebrate';
  // the first-time card sits above the storage bar; the board makes room for it
  const tut = tutorial && playing ? snap.tut : null;
  const tutOn = tutorial && playing && snap.moves < 5;
  // the board fills the space between the top bar and the storage bar (or the results card)
  useLayoutEffect(() => {
    const measure = () => {
      const scr = screenRef.current?.getBoundingClientRect();
      if (!scr) return;
      if (viewing) return setInset((s) => ({ ...s, top: 24, bottom: 110 }));
      if (celebrate) {
        const card = document.querySelector<HTMLElement>('.results-card');
        return setInset((s) => ({ ...s, top: 24, bottom: card ? Math.min(scr.height * 0.7, card.offsetHeight + 64) : scr.height * 0.5 }));
      }
      const t = topRef.current ? topRef.current.getBoundingClientRect().bottom - scr.top : 90;
      const d = dockRef.current ? scr.bottom - dockRef.current.getBoundingClientRect().top : 150;
      const th = trayRef.current?.offsetHeight ?? 70;
      const card = tutOn ? (tutRef.current?.offsetHeight ?? 74) + 12 : 0;
      setInset({ top: t + 4, bottom: d + th + 18 + card, tray: d + 8, card: d + th + 16 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (screenRef.current) ro.observe(screenRef.current);
    if (dockRef.current) ro.observe(dockRef.current);
    if (trayRef.current) ro.observe(trayRef.current);
    const t = setTimeout(measure, 700);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, [viewing, summary, celebrate, tutOn]);

  const restart = () => {
    clearResume('jeweldreams');
    startGame('jeweldreams', level);
  };
  const leave = () => endGame();

  const id = levelId('jeweldreams', level);
  const progress = snap.home / Math.max(1, snap.total);
  const full = snap.stored >= snap.cap;
  const warn = !full && snap.stored >= snap.cap - 3;
  const hand = snap.hand;

  return (
    <div className="game-screen jd-screen" ref={screenRef}>
      <div className="jd-sky" />

      <div className="jd-top-wrap" ref={topRef}>
        <GameTopBar
          hidden={!playing}
          onPause={() => setPaused(true)}
          title={levelName('jeweldreams', level)}
          progress={progress}
          pulse={snap.home}
          sub={
            <>
              {snap.home}/{snap.total}
            </>
          }
          right={
            <div className="g-tools">
              <Btn variant="lav" round size="s" className="jd-undo" icon={<UndoIcon />} disabled={!snap.canUndo} onClick={() => game?.undo()} ariaLabel="Undo" sound={null} />
            </div>
          }
        />
      </div>

      <div className={`jd-board-frame ${celebrate ? 'celebrate' : ''} ${viewing ? 'viewing' : ''} ${lvl.master ? 'master' : ''}`} style={{ top: inset.top, bottom: inset.bottom }}>
        <div className="jd-board" ref={boardRef} />
      </div>

      <div
        ref={trayRef}
        className={`jd-tray ${full ? 'full' : ''} ${warn ? 'warn' : ''} ${hand?.from === 'board' && !full ? 'inviting' : ''} ${playing ? '' : 'g-hidden-down'}`}
        style={{ bottom: inset.tray }}
      >
        <div className="jd-tray-head">
          <span className="jd-tray-title">{full ? 'STORAGE FULL' : hand?.from === 'board' ? 'TAP HERE TO STORE' : 'STORAGE'}</span>
          <span className="jd-tray-count">
            {snap.stored}/{snap.cap}
          </span>
        </div>
        <div className="jd-well" ref={wellRef} style={{ aspectRatio: `${grid.cols} / ${grid.rows}` }} />
      </div>

      <div className="jd-stage" ref={stageRef} data-noswipe />

      {snap.combo && playing && (
        <div key={`pop${snap.combo.id}`} className={`jd-pop ${snap.combo.big ? 'big' : ''}`} style={{ left: snap.combo.x, top: snap.combo.y }}>
          {snap.combo.text}
        </div>
      )}

      <div ref={dockRef} className={`jd-dock ${playing ? '' : 'g-hidden-down'}`}>
        <div className="jd-cat">
          <CatStage aside env="cushion" look={look} active={!paused} zoom={1.12} onReady={(api) => (catApi.current = api)} />
        </div>
        <button
          className={`jd-goal ${peek ? 'on' : ''}`}
          onPointerDown={() => {
            setPeek(true);
            sfx('open', { gain: 0.6 });
          }}
          onPointerUp={() => setPeek(false)}
          onPointerLeave={() => setPeek(false)}
          onPointerCancel={() => setPeek(false)}
          onContextMenu={(e) => e.preventDefault()}
          aria-label="Hold to see the finished picture"
        >
          <img src={goal} alt="" draggable={false} />
          <span>HOLD</span>
        </button>
        <div className="jd-info">
          <div className={`jd-par ${snap.moves > lvl.par ? 'over' : ''}`}>
            <small>Moves</small>
            <b>
              {snap.moves}
              <i>/{lvl.par}</i>
            </b>
          </div>
          <div className={`jd-tidy ${snap.wasFull ? 'lost' : ''}`}>
            <span className="jd-tidy-dot">{snap.wasFull ? '✕' : <CheckIcon size={16} />}</span>
            {snap.wasFull ? 'Storage got full' : 'Tidy storage'}
          </div>
        </div>
        <HintButton className="jd-hint" on={snap.help} text={`My paw shows you the next ${HINT_MOVES} moves. You keep your stars!`} ask={() => game?.hint() ?? null} hold={setAsking} disabled={!playing} />
      </div>

      {tutOn && (
        <div ref={tutRef} className="jd-tut-card" style={{ bottom: inset.card }} key={tut ?? 'done'}>
          <b>{tut ? TUTORIAL[tut][0] : 'That’s it!'}</b>
          <span>{tut ? TUTORIAL[tut][1] : 'Keep going until every jewel is home.'}</span>
        </div>
      )}

      {toast && playing && (
        <div className="g-toast jd-toast" key={toast}>
          {toast}
        </div>
      )}

      {viewing && (
        <div className="dr-view-ui">
          <Btn variant="cream" icon={<BackIcon />} onClick={() => setViewing(false)}>
            Back
          </Btn>
          <span className="dr-view-tip">
            <ZoomIcon /> Pinch to zoom
          </span>
        </div>
      )}

      {paused && (
        <PauseMenu
          game="jeweldreams"
          level={level}
          onResume={() => setPaused(false)}
          onRestart={restart}
          onHome={leave}
          onMap={() => {
            endGame();
            push({ kind: 'levels', game: 'jeweldreams', focus: level });
          }}
        />
      )}

      {summary && celebrate && !viewing && (
        <ResultsPanel
          game="jeweldreams"
          level={level}
          summary={summary}
          extra={
            featuredArt === id ? (
              <div className="jd-hang done">
                <CheckIcon /> Hanging in your Dream Rooms
              </div>
            ) : (
              <button
                className="jd-hang"
                onClick={() => {
                  setFeaturedArt(id);
                  sfx('equip');
                  haptic('success');
                  showToast('This artwork now hangs in your Dream Rooms');
                }}
              >
                <HeartIcon /> Hang it in my rooms
              </button>
            )
          }
          onNext={() => startGame('jeweldreams', level + 1)}
          onReplay={() => {
            sfx('tap');
            restart();
          }}
          onHome={leave}
          onView={() => {
            game?.resetView();
            setViewing(true);
          }}
        />
      )}
    </div>
  );
}
