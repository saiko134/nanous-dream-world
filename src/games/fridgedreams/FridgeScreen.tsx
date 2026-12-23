/** Fridge Dreams: the playing screen (fullness gauge, baskets, undo, pause, results). */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import '../../styles/games.css';
import '../../styles/fridge.css';
import { FridgeGame, type FridgeSnapshot } from './engine';
import { Fridge, type FridgeSave } from './logic';
import { fridgeLevel } from './levels';
import { STORAGES } from './storages';
import { GOODS } from './goods';
import { useNav, usePlayerLook } from '../../app/nav';
import { useGame, saveResume, loadResume, clearResume, type RewardSummary, type RunResult } from '../../core/store';
import { audio, type MusicTheme } from '../../core/audio/engine';
import { PauseMenu, ResultsPanel } from '../shared/GameUI';
import { HintButton } from '../shared/Hint';
import { Btn } from '../../ui/components';
import { PauseIcon, UndoIcon } from '../../ui/icons';
import { formatTime } from '../../core/util';
import { levelName, worldIndex } from '../../config/games';

const EMPTY: FridgeSnapshot = { phase: 'intro', placed: 0, total: 1, fill: 0, basket: 0, baskets: 1, waiting: 0, repacks: 0, canUndo: false, holding: false, help: false, toast: null, word: null };
const noSub = () => () => {};
const noSnap = () => EMPTY;

export default function FridgeScreen({ level }: { level: number }) {
  const screenRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<FridgeGame | null>(null);
  const [paused, setPaused] = useState(false);
  const [asking, setAsking] = useState(false);
  const [summary, setSummary] = useState<RewardSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const look = usePlayerLook();
  const def = useMemo(() => fridgeLevel(level), [level]);
  const place = STORAGES[def.storage];
  const startGame = useNav((s) => s.startGame);
  const endGame = useNav((s) => s.endGame);
  const push = useNav((s) => s.push);
  const flags = useGame((s) => s.flags);
  const setFlag = useGame((s) => s.setFlag);

  useEffect(() => {
    audio.setTheme(`fd${worldIndex(level)}` as MusicTheme);
    const saved = loadResume<FridgeSave>('fridgedreams', level)?.data;
    const g = new FridgeGame(hostRef.current!, def, look, Fridge.valid(saved, def) ? saved : null, {
      onSave: (s) => saveResume('fridgedreams', level, s),
      onPacked: () => useGame.getState().addStats({ groceriesPacked: 1 }),
      onComplete: (r) => {
        const run: RunResult = { challenges: [r.repacks <= def.parRepacks, r.timeMs <= def.parMs], timeMs: Math.round(r.timeMs), misses: r.repacks, hintsUsed: r.hints };
        const st = useGame.getState();
        const sum = st.completeLevel('fridgedreams', level, run);
        st.addStats({ playTimeMs: Math.round(r.timeMs) });
        clearResume('fridgedreams');
        setSummary(sum);
      },
    });
    setGame(g);
    if (import.meta.env.DEV) (window as unknown as { __fd?: FridgeGame }).__fd = g;
    return () => g.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const snap = useSyncExternalStore(game?.subscribe ?? noSub, game?.getSnapshot ?? noSnap);

  // the fridge gets the middle of the screen, the basket the bottom; wide fridges get a lower basket
  const relayout = useCallback(() => {
    const r = screenRef.current?.getBoundingClientRect();
    if (!r || !game) return;
    const W = r.width;
    const H = r.height;
    const top = W < 500 ? Math.max(84, Math.min(118, H * 0.137)) : 118;
    const safe = 10;
    const wide = Math.min(W - 8, 620);
    // how high the fridge would be if it could use the full width
    const natural = (wide * (def.H + 1.1)) / (def.W + 1.35);
    const trayMin = Math.max(128, H * 0.2);
    const fh = Math.min(natural, H - top - trayMin - 26);
    const spare = H - top - fh - trayMin - 26;
    const trayH = Math.min(H * 0.32, trayMin + Math.max(0, spare) * 0.75);
    const lift = Math.max(0, H - top - fh - trayH - 26) * 0.45;
    game.setLayout({
      fridge: { x: (W - wide) / 2, y: top + lift, w: wide, h: fh },
      tray: { x: (W - wide) / 2 + 12, y: H - trayH - safe, w: wide - 24, h: trayH - 6 },
    });
    screenRef.current!.style.setProperty('--fd-floor', `${Math.round(game.floorY())}px`);
    screenRef.current!.style.setProperty('--fd-tray', `${Math.round(trayH)}px`);
  }, [game, def]);
  useLayoutEffect(() => {
    relayout();
    const ro = new ResizeObserver(relayout);
    if (screenRef.current) ro.observe(screenRef.current);
    return () => ro.disconnect();
  }, [relayout]);

  useEffect(() => {
    game?.setPaused(paused || asking);
  }, [game, paused, asking]);
  useEffect(() => {
    if (!snap.toast) return setToast(null);
    setToast(snap.toast.text);
    const t = setTimeout(() => setToast(null), 1900);
    return () => clearTimeout(t);
  }, [snap.toast]);

  // short lessons, each shown the first time it matters: dragging, turning, ice, and every new kind of place
  const playing = snap.phase === 'play';
  const canTurn = def.things.some((t, i) => GOODS[t.good].turn && t.startTurned !== def.solution[i].turned);
  const frozen = def.things.some((t) => GOODS[t.good].cold);
  const seen = `fd-at-${def.storage}`;
  const lesson = !playing
    ? null
    : !flags['fd-drag'] && snap.placed < 1
      ? 'drag'
      : flags['fd-drag'] && !flags[seen] && def.storage !== 'fridge' && snap.placed < 2
        ? 'place'
        : frozen && !flags['fd-cold'] && snap.placed < 3
          ? 'cold'
          : canTurn && !flags['fd-turn'] && snap.placed < 5
            ? 'turn'
            : null;
  useEffect(() => {
    if (snap.placed >= 1 && !flags['fd-drag']) setFlag('fd-drag');
    if (snap.placed >= 2 && !flags[seen]) setFlag(seen);
    if (frozen && snap.placed >= 3 && !flags['fd-cold']) setFlag('fd-cold');
    if (canTurn && snap.placed >= 5 && !flags['fd-turn']) setFlag('fd-turn');
  }, [snap.placed, flags, canTurn, frozen, seen, setFlag]);

  const restart = () => {
    clearResume('fridgedreams');
    startGame('fridgedreams', level);
  };
  const pct = Math.round(snap.fill * 100);

  return (
    <div className={`game-screen fd-screen fd-w${worldIndex(level)} fd-scene-${place.scene}`} ref={screenRef}>
      <div className="fd-kitchen" aria-hidden>
        <i className="fd-tiles" />
        <i className="fd-window" />
        <i className="fd-counter" />
        <i className="fd-shadow" />
      </div>
      <div className="fd-stage" ref={hostRef} data-noswipe />

      <header className={`fd-top ${snap.phase === 'done' ? 'g-hidden' : ''}`}>
        <div className="fd-left">
          <Btn variant="cream" round size="s" icon={<PauseIcon />} onClick={() => setPaused(true)} ariaLabel="Pause" sound="open" />
          <Btn variant="lav" round size="s" icon={<UndoIcon />} disabled={!snap.canUndo} onClick={() => game?.undo()} ariaLabel="Undo" sound={null} />
        </div>
        <div className="fd-side">
          <HintButton
            className="fd-hint"
            size="s"
            on={snap.help}
            text={`I show you a good place for one thing in this ${place.name}. You keep your stars!`}
            ask={() => game?.hint() ?? null}
            hold={setAsking}
            disabled={!playing}
          />
          <div className="fd-right">
            <div className={`fd-gauge ${pct === 100 ? 'full' : ''}`} role="progressbar" aria-valuenow={pct} aria-label={`How full the ${place.name} is`}>
              <svg viewBox="0 0 64 64" aria-hidden>
                <circle cx="32" cy="32" r="26" />
                <circle className="on" cx="32" cy="32" r="26" pathLength={100} strokeDasharray={`${pct} 100`} />
              </svg>
              <b key={pct}>
                {pct}
                <small>%</small>
              </b>
            </div>
            <div className="fd-baskets" aria-label={`Basket ${snap.basket + 1} of ${snap.baskets}`}>
              {Array.from({ length: snap.baskets }, (_, i) => (
                <i key={i} className={i < snap.basket ? 'done' : i === snap.basket ? 'now' : ''} />
              ))}
            </div>
          </div>
        </div>
      </header>

      {snap.word && playing && (
        <div className={`fd-word ${snap.word.big ? 'big' : ''}`} key={`w${snap.word.id}`} style={{ left: snap.word.x, top: snap.word.y }}>
          <span>{snap.word.text}</span>
        </div>
      )}
      {toast && playing && (
        <div className="g-toast fd-toast" key={`t${snap.toast?.id}`}>
          {toast}
        </div>
      )}
      {lesson && !snap.holding && !toast && (
        <div className="fd-lesson" key={lesson}>
          {lesson === 'drag' && (
            <>
              <b>Drag the groceries into the {place.name}</b>
              <span>It all fits, but only if you plan ahead!</span>
            </>
          )}
          {lesson === 'turn' && (
            <>
              <b>Tap a box to turn it</b>
              <span>Cartons can stand up or lie down.</span>
            </>
          )}
          {lesson === 'cold' && (
            <>
              <b>Blue is for frozen food</b>
              <span>Green is only for fruit and veggies.</span>
            </>
          )}
          {lesson === 'place' && (
            <>
              <b>{place.title}</b>
              <span>{place.hint}</span>
            </>
          )}
        </div>
      )}

      {paused && (
        <PauseMenu
          game="fridgedreams"
          level={level}
          onResume={() => setPaused(false)}
          onRestart={restart}
          onHome={() => endGame()}
          onMap={() => {
            endGame();
            push({ kind: 'levels', game: 'fridgedreams', focus: level });
          }}
        />
      )}

      {summary && snap.phase === 'done' && (
        <ResultsPanel
          game="fridgedreams"
          level={level}
          summary={summary}
          notes={[`${def.parRepacks} or less`, `under ${formatTime(def.parMs)}`]}
          onNext={() => startGame('fridgedreams', level + 1)}
          onReplay={restart}
          onHome={() => endGame()}
        />
      )}
      <span className="sr-only">{levelName('fridgedreams', level)}</span>
    </div>
  );
}
