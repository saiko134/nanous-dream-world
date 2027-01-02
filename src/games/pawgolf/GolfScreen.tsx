/** Dudley Golf: the playing screen (strokes, the fish, pause, results). */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useNav, usePlayerLook } from '../../app/nav';
import { levelName } from '../../config/games';
import { audio } from '../../core/audio/engine';
import { useGame, type RewardSummary } from '../../core/store';
import { Btn } from '../../ui/components';
import { PauseIcon, RestartIcon } from '../../ui/icons';
import { PauseMenu, ResultsPanel } from '../shared/GameUI';
import { COURSES } from './courses';
import { GolfGame, type GolfSnap } from './GolfGame';
import { THEMES } from './themes';
import '../../styles/games.css';
import './golf.css';

function FishIcon({ size = 26, on = true }: { size?: number; on?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden style={on ? undefined : { filter: 'grayscale(1)', opacity: 0.4 }}>
      <path d="M31 24 44 13q-3 11 0 22z" fill="#ff9a2e" stroke="#b9590f" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="20" cy="24" rx="16" ry="11.5" fill="#ffc93f" stroke="#b9590f" strokeWidth="3" />
      <path d="M9 19q9-7 19 0" fill="none" stroke="#fff3b8" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="12" cy="23" r="2.4" fill="#4a2260" />
      <path d="M21 20q4 4 0 9" fill="none" stroke="#e58a1c" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

const nothing: GolfSnap = { phase: 'intro', strokes: 0, fish: false, word: null, pull: 0 };
const noSub = () => () => {};
const noSnap = () => nothing;
/** the same course once more: no second look around */
let again = -1;

export default function GolfScreen({ level: n }: { level: number }) {
  const host = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<GolfGame | null>(null);
  const [paused, setPaused] = useState(false);
  const [summary, setSummary] = useState<RewardSummary | null>(null);
  const look = usePlayerLook();
  const startGame = useNav((s) => s.startGame);
  const endGame = useNav((s) => s.endGame);
  const push = useNav((s) => s.push);
  const def = COURSES[n];
  useEffect(() => {
    audio.setTheme(THEMES[n].music);
    const g = new GolfGame(
      host.current!,
      n,
      look,
      (r) => {
        const st = useGame.getState();
        const sum = st.completeLevel('pawgolf', n, { challenges: [r.fish, r.strokes <= def.par], timeMs: Math.round(r.timeMs), moves: r.strokes, par: def.par, hintsUsed: 0 });
        st.addStats({ playTimeMs: Math.round(r.timeMs) });
        setSummary(sum);
      },
      again === n,
    );
    again = -1;
    setGame(g);
    if (import.meta.env.DEV) (window as unknown as { __golf?: GolfGame }).__golf = g;
    return () => g.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const snap = useSyncExternalStore(game?.subscribe ?? noSub, game?.getSnapshot ?? noSnap);
  useEffect(() => game?.setPaused(paused), [game, paused]);

  const area = useCallback(() => {
    const el = screen.current;
    if (!el || !game) return;
    game.setArea((el.querySelector('.g-top') as HTMLElement).offsetHeight + 4, 66);
  }, [game]);
  useLayoutEffect(() => {
    area();
    const ro = new ResizeObserver(area);
    if (screen.current) ro.observe(screen.current);
    return () => ro.disconnect();
  }, [area]);

  // the hand shows how it goes, on the first course until the first stroke
  const [hand, setHand] = useState<{ x: number; y: number } | null>(null);
  const teach = n === 0 && snap.phase === 'aim' && !snap.strokes && !snap.pull;
  useEffect(() => {
    if (!teach || !game) return setHand(null);
    const t = setTimeout(() => setHand(game.spot()), 300);
    return () => clearTimeout(t);
  }, [teach, game]);
  const over = snap.strokes > def.par;
  const tip = snap.strokes === 0 && snap.phase === 'aim' && !snap.pull;
  const replay = () => {
    again = n;
    startGame('pawgolf', n);
  };
  const perfect = summary?.run.challenges.every(Boolean);

  return (
    <div className="game-screen pg-play" ref={screen}>
      <div className="pg-stage" ref={host} data-noswipe />
      <div className={`g-top ${snap.phase === 'done' || snap.phase === 'in' ? 'g-hidden' : ''}`}>
        <Btn variant="cream" round size="s" icon={<PauseIcon />} onClick={() => setPaused(true)} ariaLabel="Pause" sound="open" />
        <div className="g-title pg-title">
          <div className="g-name t-stroke">
            {n + 1}. {levelName('pawgolf', n)}
          </div>
          <div className="pg-sub">
            <span className={over ? 'over' : ''} key={snap.strokes}>
              {snap.strokes} {snap.strokes === 1 ? 'stroke' : 'strokes'}
            </span>
            <i>goal {def.par}</i>
          </div>
        </div>
        <span className={`pg-fish ${snap.fish ? 'on' : ''}`} aria-label={snap.fish ? 'Golden fish: caught' : 'Golden fish: not yet'}>
          <FishIcon size={34} on={snap.fish} />
        </span>
      </div>
      {snap.word && snap.phase !== 'done' && (
        <div className={`pg-word ${snap.phase === 'in' ? 'big' : snap.word.at ? 'pow' : ''}`} key={snap.word.id} style={snap.word.at && snap.phase !== 'in' ? { left: snap.word.at.x, top: snap.word.at.y } : undefined}>
          {snap.word.text}
        </div>
      )}
      {hand && teach && (
        <div className="pg-hand" style={{ left: hand.x, top: hand.y }} aria-hidden>
          <i />
          <svg viewBox="0 0 48 48" width="58" height="58">
            <path d="M18 27V10a4 4 0 0 1 8 0v11l9 2q5 1 4 7l-2 9q-1 5-6 5h-8q-4 0-6-3L9 31q-2-4 1-5t5 2z" fill="#fff" stroke="#6b3fa0" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </div>
      )}
      <div className={`pg-tip ${tip ? '' : 'off'}`}>{def.tip}</div>
      {!!snap.strokes && snap.phase === 'aim' && !snap.pull && (
        <div className="pg-again">
          <Btn variant="cream" round size="s" icon={<RestartIcon />} onClick={replay} ariaLabel="Start again" />
        </div>
      )}
      {paused && (
        <PauseMenu
          game="pawgolf"
          level={n}
          note="Every star you have stays yours."
          leaveLabel="Leave"
          onResume={() => setPaused(false)}
          onRestart={replay}
          onHome={() => endGame()}
          onMap={() => {
            endGame();
            push({ kind: 'levels', game: 'pawgolf', focus: n });
          }}
        />
      )}
      {summary && (
        <ResultsPanel
          game="pawgolf"
          level={n}
          summary={summary}
          title={summary.run.moves === 1 ? 'Hole in one!' : perfect ? 'Purrfect!' : undefined}
          notes={['it swims on the way', `${def.par} strokes or less`]}
          onNext={() => startGame('pawgolf', n + 1)}
          onReplay={replay}
          onHome={() => endGame()}
        />
      )}
    </div>
  );
}
