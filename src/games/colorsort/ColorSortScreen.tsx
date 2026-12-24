/** Color Sort: the playing screen (shelves, moves, undo, Dudley on the counter, pause, results). */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import '../../styles/games.css';
import '../../styles/sort.css';
import { HINT_POURS, SortGame, type SortSnapshot } from './engine';
import { sortLevel } from './levels';
import { COLORS, signPath } from './palette';
import { PaintReveal } from './PaintReveal';
import { WISHES, artFlag, wishCoins } from './special';
import { useNav, usePlayerLook } from '../../app/nav';
import { useGame, saveResume, loadResume, clearResume, type RewardSummary, type RunResult } from '../../core/store';
import { audio, type MusicTheme } from '../../core/audio/engine';
import { CatStage, type CatStageApi } from '../../cat/CatStage';
import { GameTopBar, PauseMenu, ResultsPanel } from '../shared/GameUI';
import { AskCard } from '../shared/AskCard';
import { HintButton } from '../shared/Hint';
import { Btn, CatAvatar, burstAt } from '../../ui/components';
import { CoinIcon, HeartIcon, RestartIcon, TubeIcon, UndoIcon } from '../../ui/icons';
import { levelId, levelName, worldIndex } from '../../config/games';
import { CHALLENGES } from '../../config/rewards';

const EMPTY: SortSnapshot = { phase: 'play', finished: 0, goal: 1, moves: 0, canUndo: false, extra: false, helped: false, selected: -1, stuck: '', ask: null, help: 0, toast: null, wish: null };
const noSub = () => () => {};
const noSnap = () => EMPTY;

const LESSONS = {
  pour: ['Tap a tube, then tap where it goes', 'Give every colour a tube of its own!'],
  ring: ['Tubes with a bow are picky', 'They only take their own colour.'],
  small: ['A little bottle', 'Room for two: a handy place to wait.'],
  sleep: ['Shh… one tube is asleep', 'It wakes up once enough tubes are full.'],
  secret: ['What is hiding in there?', 'A ? shows its colour when it comes to the top.'],
  tall: ['Tall tubes today', 'Now it takes five of one colour.'],
  giant: ['Giant tubes today', 'Now it takes six of one colour!'],
  mini: ['Little tubes today', 'They are full with only three.'],
  cup: ["Dudley's mixing cup", 'Every colour may go in, on top of any other!'],
  wish: ['Dudley makes a wish', 'Fill his colour next and he gives you coins.'],
  art: ['Time to paint!', 'Every full tube paints a part of it.'],
  glitter: ['New: magic glitter', 'It twinkles while you pour.'],
  candy: ['New: swirly candy', 'One by one into the jar!'],
  fizz: ['New: fizzy lemonade', 'Do not shake it…'],
  donut: ['New: little doughnuts', 'Please do not eat the level.'],
  wool: ['New: balls of wool', 'Dudley wants to play with all of them.'],
  glow: ['New: lantern light', 'It shines in the dark.'],
  jewel: ['New: sparkling jewels', 'Fit for a king!'],
} as const;
type Lesson = keyof typeof LESSONS;

/** the sign of a colour, for whoever plays with signs */
function Sign({ n }: { n: number }) {
  return (
    <canvas
      ref={(cv) => {
        const c = cv?.getContext('2d');
        if (!c) return;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, 36, 36);
        c.translate(18, 18);
        signPath(c, COLORS[n].sign, 12);
        c.lineJoin = 'round';
        c.lineWidth = 5;
        c.strokeStyle = 'rgba(40, 20, 70, 0.55)';
        c.stroke();
        c.fillStyle = '#fff';
        c.fill('evenodd');
      }}
      width={36}
      height={36}
    />
  );
}

/** what Dudley would like to see full next, and how many wishes came true */
function WishBar({ wish, signs }: { wish: NonNullable<SortSnapshot['wish']>; signs: boolean }) {
  const look = usePlayerLook();
  const over = wish.asked >= WISHES;
  const c = wish.color >= 0 ? COLORS[wish.color] : null;
  return (
    <div className="cs-wish" role="status">
      <CatAvatar look={look} size={42} />
      <span className="cs-wtext" key={over ? 'over' : (c?.name ?? 'think')}>
        {over ? (
          wish.got === WISHES ? (
            'Purrr! Every wish came true!'
          ) : (
            `${wish.got} of ${WISHES} wishes came true`
          )
        ) : c ? (
          <>
            <i className="cs-wtube" style={{ ['--hi' as string]: c.hi, ['--base' as string]: c.base, ['--lo' as string]: c.lo }}>
              {signs && <Sign n={wish.color} />}
            </i>
            <span>
              <b>{c.name}</b> next, please!
            </span>
          </>
        ) : (
          'Hmm, let me think…'
        )}
      </span>
      <span className="cs-whearts" aria-label={`${wish.got} of ${WISHES} wishes came true`}>
        {Array.from({ length: WISHES }, (_, i) => (
          <i key={`${i}${i < wish.got}`} className={i < wish.got ? 'on' : i >= WISHES - (wish.asked - wish.got) ? 'off' : ''}>
            <HeartIcon size={19} />
          </i>
        ))}
      </span>
    </div>
  );
}

export default function ColorSortScreen({ level }: { level: number }) {
  const screenRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const cat = useRef<CatStageApi | null>(null);
  const [game, setGame] = useState<SortGame | null>(null);
  const [paused, setPaused] = useState(false);
  const [asking, setAsking] = useState(false);
  const [askTube, setAskTube] = useState(false);
  /** the "no more moves" card that was put away */
  const [seenAsk, setSeenAsk] = useState(0);
  const [summary, setSummary] = useState<RewardSummary | null>(null);
  /** the finished painting, before the results */
  const [reveal, setReveal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const look = usePlayerLook();
  const def = useMemo(() => sortLevel(level), [level]);
  const startGame = useNav((s) => s.startGame);
  const endGame = useNav((s) => s.endGame);
  const push = useNav((s) => s.push);
  const flags = useGame((s) => s.flags);
  const setFlag = useGame((s) => s.setFlag);
  const symbols = useGame((s) => s.settings.symbols);
  const pure = useGame((s) => !!s.records[levelId('colorsort', level)]?.challenges[0]);

  useEffect(() => {
    audio.setTheme(`cs${worldIndex(level)}` as MusicTheme);
    const st = useGame.getState();
    const g = new SortGame(hostRef.current!, def, worldIndex(level), loadResume('colorsort', level)?.data, st.settings.symbols, level === 0 && !st.flags['cs-pour'], {
      onSave: (s) => saveResume('colorsort', level, s),
      onTube: () => useGame.getState().addStats({ tubesSorted: 1 }),
      onAskTube: () => setAskTube(true),
      onCat: (a) => cat.current?.play(a),
      onWish: (granted) => granted && burstAt(document.querySelector('.cs-wish'), 12, 80),
      onComplete: (r) => {
        const run: RunResult = { challenges: [!r.helped, r.moves <= def.par], timeMs: Math.round(r.timeMs), moves: r.moves, par: def.par, hintsUsed: r.hints, wishes: r.wishes };
        const s = useGame.getState();
        const sum = s.completeLevel('colorsort', level, run);
        s.addStats({ playTimeMs: Math.round(r.timeMs) });
        clearResume('colorsort');
        // the first time this painting is made
        if (def.art >= 0 && !useGame.getState().flags[artFlag(def.art)]) {
          useGame.getState().setFlag(artFlag(def.art));
          setReveal(true);
        }
        setSummary(sum);
      },
    });
    setGame(g);
    if (import.meta.env.DEV) (window as unknown as { __cs?: SortGame }).__cs = g;
    return () => g.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const snap = useSyncExternalStore(game?.subscribe ?? noSub, game?.getSnapshot ?? noSnap);
  const playing = snap.phase === 'play';

  // short lessons, each the first time it matters
  const here: Lesson[] = [
    ...(level === 0 ? (['pour'] as const) : []),
    ...(def.art >= 0 ? (['art'] as const) : []),
    ...(def.wishes ? (['wish'] as const) : []),
    ...(def.tubes.some((t) => t.cup) ? (['cup'] as const) : []),
    ...(def.tubes.some((t) => t.only !== undefined) ? (['ring'] as const) : []),
    ...(def.tubes.some((t) => !t.units.length && t.cap < def.cap && !t.cup) ? (['small'] as const) : []),
    ...(def.tubes.some((t) => t.sleep) ? (['sleep'] as const) : []),
    ...(def.secret ? (['secret'] as const) : []),
    ...(def.cap === 3 ? (['mini'] as const) : def.cap === 5 ? (['tall'] as const) : def.cap > 5 ? (['giant'] as const) : []),
    ...(def.material !== 'sand' && def.material !== 'pearl' && def.material !== 'syrup' ? [def.material] : []),
  ];
  const lesson = playing ? here.find((l) => !flags[`cs-${l}`]) : undefined;
  // the shelves leave room for it, and stay there when it is gone
  const [noteH] = useState(lesson ? 60 : 0);

  // shelves in the middle, the counter with the cat and the buttons below
  const relayout = useCallback(() => {
    const el = screenRef.current;
    if (!el || !game) return;
    const W = el.clientWidth;
    const H = el.clientHeight;
    if (!W || !H) return;
    const safe = parseFloat(getComputedStyle(el).getPropertyValue('--cs-safe')) || 0;
    const top = (el.querySelector('.g-top') as HTMLElement | null)?.offsetHeight ?? 74;
    // the easel or his wishes stand right below the buttons
    const strip = def.art >= 0 ? Math.round(Math.max(94, Math.min(210, H * 0.185))) : def.wishes ? 54 : 0;
    const bar = top + strip + noteH;
    const tall = strip - 20;
    const foot = Math.max(82, Math.min(128, H * 0.142)) + safe;
    const wide = Math.min(W - 12, 640);
    const floor = H - foot + 10;
    game.setLayout(W, H, { x: (W - wide) / 2, y: bar, w: wide, h: H - foot - bar }, floor, def.art >= 0 ? { x: (W - (tall * 4) / 3) / 2, y: top + 6, w: (tall * 4) / 3, h: tall } : undefined);
    el.style.setProperty('--cs-strip', `${strip}px`);
    el.style.setProperty('--cs-foot', `${Math.round(foot)}px`);
  }, [game, noteH, def]);
  useLayoutEffect(() => {
    relayout();
    const ro = new ResizeObserver(relayout);
    if (screenRef.current) ro.observe(screenRef.current);
    return () => ro.disconnect();
  }, [relayout]);

  const noMoves = playing && !paused && !asking && !askTube && snap.ask && snap.ask.id !== seenAsk ? snap.ask : null;
  useEffect(() => {
    game?.setPaused(paused || asking || askTube || !!noMoves);
  }, [game, paused, asking, askTube, noMoves]);
  useEffect(() => {
    game?.setSigns(symbols);
  }, [game, symbols]);
  useEffect(() => {
    if (!snap.toast) return setToast(null);
    setToast(snap.toast.text);
    const t = setTimeout(() => setToast(null), 2100);
    return () => clearTimeout(t);
  }, [snap.toast]);

  const [from] = useState(() => ({ moves: 0 }));
  useEffect(() => {
    if (!lesson) return;
    // two pours later it has been read
    if (snap.moves - from.moves < 2) return;
    from.moves = snap.moves;
    setFlag(`cs-${lesson}`);
  }, [lesson, snap.moves, from, setFlag]);

  const restart = () => {
    game?.forget();
    clearResume('colorsort');
    startGame('colorsort', level);
  };
  const over = snap.moves > def.par;

  return (
    <div className={`game-screen cs-screen cs-w${worldIndex(level)}`} ref={screenRef}>
      <div className="cs-stage" ref={hostRef} data-noswipe />
      <GameTopBar
        onPause={() => setPaused(true)}
        title={levelName('colorsort', level)}
        progress={snap.finished / snap.goal}
        sub={`${snap.finished}/${snap.goal}`}
        pulse={snap.finished}
        hidden={snap.phase === 'done'}
        right={
          <span className={`chip g-clock cs-moves ${over ? 'past' : ''}`} aria-label={`${snap.moves} moves, goal ${def.par}`}>
            {snap.moves}
            <small>/{def.par}</small>
          </span>
        }
      />

      {toast && playing && (
        <div className="g-toast cs-toast" key={`t${snap.toast?.id}`}>
          {toast}
        </div>
      )}
      {snap.wish && snap.phase !== 'done' && <WishBar wish={snap.wish} signs={symbols} />}
      {lesson && !toast && (
        <div className="cs-lesson" key={lesson}>
          <b>{LESSONS[lesson][0]}</b>
          <span>{LESSONS[lesson][1]}</span>
        </div>
      )}

      <div className={`cs-foot ${snap.phase === 'done' ? 'g-hidden-down' : ''}`}>
        <div className="cs-side">
          <div className={`cs-tool ${snap.stuck ? 'calls' : ''}`}>
            <Btn variant="lav" round icon={<UndoIcon />} disabled={!snap.canUndo} onClick={() => game?.undo()} ariaLabel="Undo" sound={null} />
            <span>Undo</span>
          </div>
          <div className="cs-tool">
            <Btn variant="cream" round icon={<RestartIcon />} disabled={!playing || (!snap.moves && !snap.extra)} onClick={restart} ariaLabel="Start again" sound="tap" />
            <span>Restart</span>
          </div>
        </div>
        <div className="cs-cat">
          <CatStage aside env="perch" look={look} pose="sit" active={!paused && !summary} onReady={(a) => (cat.current = a)} />
        </div>
        <div className="cs-side">
          <HintButton
            className="cs-hint"
            on={snap.help}
            text={`My paw shows you the next ${HINT_POURS} pours. You keep your stars!`}
            ask={() => game?.hint() ?? null}
            hold={setAsking}
            disabled={!playing}
          />
        </div>
      </div>

      {noMoves && (
        <AskCard
          label="No more moves"
          badge={<RestartIcon />}
          title="No more moves!"
          text={
            <>
              {snap.stuck === 'circles' ? 'You can only pour back and forth now, and nothing new comes of that.' : 'Nothing can be poured any more.'}
              {!snap.helped && !pure && (
                <>
                  {' '}
                  Going back or an extra tube <b>costs a star</b> this try, starting again does not.
                </>
              )}
            </>
          }
          onClose={() => setSeenAsk(noMoves.id)}
        >
          {noMoves.back > 0 && (
            <Btn
              variant="gold"
              size="l"
              block
              shine
              sound="tap"
              onClick={() => {
                setSeenAsk(noMoves.id);
                game?.setPaused(false);
                game?.goBack(noMoves.back);
              }}
            >
              {noMoves.back === 1 ? 'GO BACK ONE POUR' : `GO BACK ${noMoves.back} POURS`}
            </Btn>
          )}
          {!snap.extra && (
            <Btn
              variant="lav"
              block
              sound={null}
              className="ask-no"
              onClick={() => {
                setSeenAsk(noMoves.id);
                game?.setPaused(false);
                game?.addTube();
              }}
            >
              TAKE THE EXTRA TUBE
            </Btn>
          )}
          <Btn variant="cream" block sound="tap" className="ask-no" onClick={restart}>
            START AGAIN
          </Btn>
        </AskCard>
      )}

      {askTube && (
        <AskCard
          label="An extra tube"
          badge={<TubeIcon />}
          title="Take the extra tube?"
          text={
            pure ? (
              'It gives you one more empty place, once in every level. You have the star for playing without it already, so it costs you nothing.'
            ) : snap.helped ? (
              'It gives you one more empty place, once in every level. You used Undo, so that star is gone for this try anyway.'
            ) : (
              <>
                It gives you one more empty place, but then you <b>miss a star</b> in this try: “{CHALLENGES.colorsort[0].label}”.
              </>
            )
          }
          onClose={() => setAskTube(false)}
        >
          <Btn
            variant="gold"
            size="l"
            block
            shine
            sound={null}
            onClick={() => {
              setAskTube(false);
              game?.setPaused(false);
              game?.addTube();
            }}
          >
            TAKE THE TUBE
          </Btn>
          <Btn variant="cream" block sound="close" className="ask-no" onClick={() => setAskTube(false)}>
            I can do it without
          </Btn>
        </AskCard>
      )}

      {paused && (
        <PauseMenu
          game="colorsort"
          level={level}
          onResume={() => setPaused(false)}
          onRestart={restart}
          onHome={() => endGame()}
          onMap={() => {
            endGame();
            push({ kind: 'levels', game: 'colorsort', focus: level });
          }}
        />
      )}

      {summary && reveal && (
        <PaintReveal
          n={def.art}
          onNext={() => setReveal(false)}
          onGallery={() => {
            endGame();
            push({ kind: 'paintings', focus: def.art });
          }}
        />
      )}

      {summary && !reveal && snap.phase === 'done' && (
        <ResultsPanel
          game="colorsort"
          level={level}
          summary={summary}
          notes={['no undo, no extra tube', `${def.par} or less`]}
          extra={
            summary.run.wishes ? (
              <div className="rs-wishes">
                <HeartIcon size={18} /> {summary.run.wishes} {summary.run.wishes === 1 ? 'wish' : 'wishes'} came true <b>+{wishCoins(summary.run.wishes, summary.firstClear)}</b> <CoinIcon size={17} />
              </div>
            ) : undefined
          }
          onNext={() => startGame('colorsort', level + 1)}
          onReplay={restart}
          onHome={() => endGame()}
        />
      )}
    </div>
  );
}
