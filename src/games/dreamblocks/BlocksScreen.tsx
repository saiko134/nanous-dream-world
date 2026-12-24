/** Dream Blocks: the playing screen (score, cat and dream meter, quilt, pieces, pause, results). */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import '../../styles/games.css';
import '../../styles/blocks.css';
import { BlocksGame, STAGES, type BlocksSnapshot } from './engine';
import { Blocks, type BlocksSave } from './logic';
import { useNav, usePlayerLook } from '../../app/nav';
import { useGame, saveResume, loadResume, clearResume, type BlocksRun, type EndlessSummary } from '../../core/store';

import { audio, type MusicTheme } from '../../core/audio/engine';
import { PauseMenu } from '../shared/GameUI';
import { EndlessResults, TrophyRing } from '../shared/Endless';
import { Btn, CountUp } from '../../ui/components';
import { CrownIcon, PauseIcon } from '../../ui/icons';
import { Cloud } from '../../ui/Logo';
import { CatStage, type CatStageApi } from '../../cat/CatStage';
import { formatNumber, formatTime } from '../../core/util';
import { haptic } from '../../core/feedback';

const EMPTY: BlocksSnapshot = { score: 0, streak: 0, streakLeft: 0, meter: 0, ready: false, needsCat: false, phase: 'play', stage: 0, placed: 0, holding: false, toast: null };
const noSub = () => () => {};
const noSnap = () => EMPTY;

export default function BlocksScreen() {
  const screenRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<BlocksGame | null>(null);
  const [paused, setPaused] = useState(false);
  const [summary, setSummary] = useState<EndlessSummary<BlocksRun> | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [box, setBox] = useState({ board: { x: 12, y: 180, s: 360 }, hand: { x: 8, y: 560, w: 374, h: 130 }, catH: 110 });
  const catApi = useRef<CatStageApi | null>(null);
  const look = usePlayerLook();
  const startGame = useNav((s) => s.startGame);
  const endGame = useNav((s) => s.endGame);
  const best = useGame((s) => s.blocks.best);
  const learned = useGame((s) => !!s.flags['db-tutorial']);
  const setFlag = useGame((s) => s.setFlag);
  const [bestAtStart] = useState(best);

  useEffect(() => {
    const saved = loadResume<BlocksSave>('dreamblocks', 0)?.data;
    const g = new BlocksGame(stageRef.current!, Blocks.valid(saved) ? saved : null, {
      onSave: (s) => saveResume('dreamblocks', 0, s),
      onPoints: (p, lines) => useGame.getState().scoreBlocks(p, lines),
      onOver: (r) => {
        clearResume('dreamblocks');
        setSummary(useGame.getState().finishBlocks(r));
      },
      onCat: (a) => catApi.current?.play(a),
      onLook: (p) => {
        const cat = catApi.current?.cat;
        if (!cat) return;
        if (!p) return cat.lookAt(null);
        const el = document.querySelector('.db-cat')?.getBoundingClientRect();
        if (el) cat.lookAt(new THREE.Vector3((p.x - (el.left + el.width / 2)) / 70, 1.3 - (p.y - (el.top + el.height * 0.4)) / 90, 3));
      },
    });
    setGame(g);
    if (import.meta.env.DEV) (window as unknown as { __db?: BlocksGame }).__db = g;
    return () => g.dispose();
  }, []);

  const snap = useSyncExternalStore(game?.subscribe ?? noSub, game?.getSnapshot ?? noSnap);
  const [keptAtStart] = useState(() => loadResume<BlocksSave>('dreamblocks', 0)?.data?.score ?? 0);

  // the quilt takes whatever room is left between the cat and the pieces
  const measure = useCallback(() => {
    const r = screenRef.current?.getBoundingClientRect();
    if (!r) return;
    const W = r.width;
    const H = r.height;
    const top = (topRef.current?.getBoundingClientRect().bottom ?? r.top + 64) - r.top;
    const tall = clampN((H - 620) / 260, 0, 1);
    const catH = 78 + tall * 44;
    const handH = 104 + tall * 42;
    const gap = 14 + tall * 8;
    const foot = 12 + tall * 14;
    const s = Math.floor(Math.min(W - 32, H - top - catH - handH - gap * 1.5 - foot, 520) / 8) * 8;
    const spare = Math.max(0, H - top - catH - s - gap * 1.5 - handH - foot);
    const x = Math.round((W - s) / 2);
    const y = Math.round(top + catH + spare * 0.4);
    const hw = Math.min(W - 16, 560);
    setBox({ board: { x, y, s }, hand: { x: (W - hw) / 2, y: Math.round(y + s + gap + spare * 0.3), w: hw, h: handH }, catH });
  }, []);
  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (screenRef.current) ro.observe(screenRef.current);
    return () => ro.disconnect();
  }, [measure]);
  useLayoutEffect(() => {
    game?.setLayout({ board: box.board, hand: box.hand, cat: { x: box.board.x + 62, y: box.board.y - box.catH * 0.45 } });
  }, [game, box]);

  useEffect(() => {
    game?.setPaused(paused);
  }, [game, paused]);
  useEffect(() => {
    audio.setTheme(`db${snap.stage % STAGES.length}` as MusicTheme);
  }, [snap.stage]);
  useEffect(() => {
    if (!snap.toast) return setToast(null);
    setToast(snap.toast.text);
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [snap.toast]);
  useEffect(() => {
    if (!learned && snap.placed >= 4) setFlag('db-tutorial');
  }, [learned, snap.placed, setFlag]);

  const petCat = () => {
    if (snap.phase !== 'play') return;
    if (!game?.swipe()) {
      catApi.current?.play('tap');
      haptic('light');
    }
  };
  const newGame = () => {
    // the points already count; this books the high score and the coins too
    const g = game?.logic;
    if (g && g.score > 0 && snap.phase === 'play') useGame.getState().finishBlocks({ points: g.score, lines: g.lines, bestCombo: g.bestStreak, timeMs: g.timeMs });
    clearResume('dreamblocks');
    startGame('dreamblocks');
  };

  const { board, hand, catH } = box;
  const playing = snap.phase === 'play';
  const isBest = snap.score > bestAtStart && bestAtStart > 0;

  return (
    <div className="game-screen db-screen" ref={screenRef}>
      <div className="db-skies" aria-hidden>
        {STAGES.map((_, i) => (
          <i key={i} className={`db-sky db-sky-${i} ${snap.stage % STAGES.length === i ? 'on' : ''}`} />
        ))}
        <i className="db-stars" />
        <i className="db-stars b" />
        <Cloud className="db-cloud c1" />
        <Cloud className="db-cloud c2" />
        <Cloud className="db-cloud c3" />
      </div>

      <header className={`db-top ${playing ? '' : 'g-hidden'}`} ref={topRef}>
        <Btn variant="cream" round size="s" icon={<PauseIcon />} onClick={() => setPaused(true)} ariaLabel="Pause" sound="open" />
        <div className="db-score">
          <small>{isBest ? 'New best!' : 'Score'}</small>
          <b>
            <CountUp value={snap.score} duration={450} />
          </b>
        </div>
        <TrophyRing game="dreamblocks" points={snap.score} kept={keptAtStart} />
      </header>

      {/* the cat keeps watch on the edge of the quilt */}
      <div className={`db-perch ${playing ? '' : 'nap'}`} style={{ left: board.x - 6, width: board.s + 12, top: board.y - catH - 6, height: catH }}>
        <button className={`db-cat ${snap.ready && playing ? 'ready' : ''} ${snap.needsCat ? 'needed' : ''}`} onClick={petCat} aria-label={snap.ready ? 'Let Dudley sweep two rows' : 'Pet Dudley'}>
          <CatStage aside env="perch" look={look} pose={playing ? 'sit' : 'sleep'} active={!paused} tapToReact={false} onReady={(a) => (catApi.current = a)} />
          {snap.ready && playing && <span className="db-cat-tap">TAP ME!</span>}
        </button>
        <div className="db-side">
          <div className="db-side-row">
            <span className="db-best">
              <CrownIcon /> {formatNumber(Math.max(best, snap.score))}
            </span>
            {snap.streak >= 2 && (
              <span className="db-streak" key={snap.streak}>
                ×{snap.streak}
                <i className={snap.streakLeft >= 1 ? 'on' : ''} />
                <i className={snap.streakLeft >= 2 ? 'on' : ''} />
                <i className={snap.streakLeft >= 3 ? 'on' : ''} />
              </span>
            )}
          </div>
          <div className={`db-meter ${snap.ready ? 'full' : ''}`} role="progressbar" aria-valuenow={Math.round(snap.meter * 100)} aria-label="Dream meter">
            <i style={{ width: `${Math.max(4, snap.meter * 100)}%` }} />
            <span>{snap.ready ? 'Paw power ready!' : 'Dream meter'}</span>
            <em aria-hidden>
              <PawGlyph />
            </em>
          </div>
        </div>
      </div>

      <div className={`db-frame ${snap.ready ? 'ready' : ''}`} style={{ left: board.x - 9, top: board.y - 9, width: board.s + 18, height: board.s + 18 }} />
      <div className={`db-hand ${playing ? '' : 'g-hidden-down'}`} style={{ left: hand.x, top: hand.y, width: hand.w, height: hand.h }}>
        <i />
        <i />
        <i />
      </div>

      <div className="db-stage" ref={stageRef} data-noswipe />

      {!learned && playing && snap.placed < 4 && (
        <div className={`db-card db-tut${snap.holding ? ' is-away' : ''}`} style={{ top: board.y + 8 }} key={snap.placed === 0 ? 'a' : 'b'}>
          <b>{snap.placed === 0 ? 'Drag a piece onto the quilt' : 'Fill a whole row or column'}</b>
          <span>{snap.placed === 0 ? 'Use all three to get three new ones.' : 'The dream dust charges Dudley.'}</span>
        </div>
      )}

      {toast && playing && (
        <div className="g-toast db-toast" style={{ top: board.y + board.s - 26 }} key={`t${snap.toast?.id}`}>
          {toast}
        </div>
      )}

      {paused && (
        <PauseMenu
          heading={{ small: 'Dream Blocks · endless', big: `Score ${formatNumber(snap.score)}` }}
          restartLabel="New game"
          onResume={() => setPaused(false)}
          onRestart={newGame}
          onHome={() => endGame()}
        />
      )}

      {summary && (
        <EndlessResults
          game="dreamblocks"
          summary={summary}
          ribbon="Sweet dreams!"
          line="The quilt is full — time for a nap"
          facts={[`${summary.run.lines} lines`, `streak ×${Math.max(1, summary.run.bestCombo)}`, formatTime(summary.run.timeMs)]}
          onAgain={() => startGame('dreamblocks')}
          onHome={() => endGame()}
        />
      )}
    </div>
  );
}

const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function PawGlyph() {
  return (
    <svg viewBox="0 0 32 32" width="100%" height="100%">
      <g fill="#fff" stroke="#8c2a7c" strokeWidth="2.4" strokeLinejoin="round">
        <ellipse cx="16" cy="21" rx="7.6" ry="6.2" />
        <ellipse cx="6.4" cy="14" rx="3" ry="4" transform="rotate(-24 6.4 14)" />
        <ellipse cx="12.2" cy="8" rx="3.1" ry="4.2" transform="rotate(-8 12.2 8)" />
        <ellipse cx="19.8" cy="8" rx="3.1" ry="4.2" transform="rotate(8 19.8 8)" />
        <ellipse cx="25.6" cy="14" rx="3" ry="4" transform="rotate(24 25.6 14)" />
      </g>
    </svg>
  );
}
