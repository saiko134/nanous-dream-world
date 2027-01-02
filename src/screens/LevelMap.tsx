/** Level overview per game: worlds of 25 levels, their stars, and what you still miss. */
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import { useGame, isLevelUnlocked, nextLevelIndex, loadResume } from '../core/store';
import { GAMES, PER_WORLD, difficultyOf, levelId, levelName, worldIndex, worldOf, type LevelGameId } from '../config/games';
import { CHALLENGES, TROPHIES_MAX_PER_LEVEL } from '../config/rewards';
import { prepareLevelInfo, useLevelInfo } from '../games/registry';
import { Btn, CatAvatar, Modal } from '../ui/components';
import { BackIcon, LockIcon, TrophyIcon, ClockIcon, PlayIcon, CrownIcon, BrushIcon, StarIcon } from '../ui/icons';
import { GameLogo, SkyBackdrop } from '../ui/Logo';
import { GAME_LOOK } from '../ui/gameLook';
import { formatTime } from '../core/util';
import { goalsOf, percent, stateOf, tally, type Goal, type Tally } from '../core/goals';
import { sfx } from '../core/feedback';
import { useThumbnail } from '../games/registry';
import { WISH_LEVELS, artFlag, artOf, giftsReady, roomsReady, starFlag } from '../games/colorsort/special';
import { NOTE_ROWS } from '../games/fridgedreams/noteList';
import { noteFlag, noteGiftsReady } from '../games/fridgedreams/notePrizes';
import { CourseCards, MoreCourses } from '../games/pawgolf/CourseCards';
import { NoteDoor, NoteMark } from './NoteDoor';
import { WishJar, WishStar } from './WishJar';

const ArtPicture = lazy(() => import('../games/colorsort/ArtPicture').then((m) => ({ default: m.ArtPicture })));

// node geometry (keep in step with .lm-path / .lm-node in screens.css)
const NODE_TOP = 10; // .lm-path padding-top
const NODE_H = 70; // 58px disc + 2 × 6px padding
const NODE_STEP = NODE_H + 10; // + .lm-path gap
const DISC_X = 39; // node padding-left + half the disc
/** a gentle winding path down each world (left margin in %) */
const nodeX = (k: number) => 4 + 26 * (0.5 - 0.5 * Math.cos((k * Math.PI) / 2.5));

/** Long level names break once, at the space nearest the middle, so the name pill hugs two tidy lines. */
function twoLines(name: string) {
  if (name.length <= 15) return name;
  const mid = name.length / 2;
  let cut = -1;
  for (let i = 0; i < name.length; i++) if (name[i] === ' ' && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  if (cut < 0) return name;
  return (
    <>
      {name.slice(0, cut)}
      <br />
      {name.slice(cut + 1)}
    </>
  );
}

/** One star of a level; a wish, a painting and a note have a sign of their own. */
function GoalStar({ goal, size }: { goal: Goal; size: number }) {
  if (goal.kind === 'art') return <BrushIcon size={size} className={goal.got ? '' : 'is-empty'} />;
  if (goal.kind === 'note') return <NoteMark size={size} className={goal.got ? '' : 'is-empty'} />;
  if (goal.kind === 'wish') return <WishStar size={size} className={goal.got ? '' : 'is-empty'} />;
  return <StarIcon size={size} empty={!goal.got} className={goal.got ? '' : 'is-empty'} />;
}

/** A world at a glance, a piece for every level: gold is all of it, half gold misses something. */
const Strip = ({ t }: { t: Tally }) => (
  <span className="lm-strip" aria-hidden>
    {t.levels.map((s, i) => (
      <i key={i} className={`is-${s}`} />
    ))}
  </span>
);

/** Every finished level that still holds a star, and which one it is. */
function MissingList({ game, all, onOpen }: { game: LevelGameId; all: Tally; onOpen: (level: number) => void }) {
  const records = useGame((s) => s.records);
  const flags = useGame((s) => s.flags);
  const todo = all.levels.filter((s) => s === 'open').length;
  if (!all.missing.length)
    return (
      <div className="ms-none">
        <CrownIcon size={54} />
        <b className="t-stroke-s">{todo ? 'Nothing missed so far!' : 'You have it all!'}</b>
        <p>{todo ? `You have every star of the levels you finished. ${todo} ${todo === 1 ? 'level is' : 'levels are'} still waiting for you.` : `Every star of ${GAMES[game].name} is yours. Dudley is very proud of you.`}</p>
      </div>
    );
  return (
    <>
      <p className="ms-intro">
        {all.missing.length === 1 ? 'One level you finished still holds a star.' : `${all.missing.length} levels you finished still hold stars.`} Tap one to go and get {all.missing.length === 1 ? 'it' : 'them'}!
      </p>
      {GAMES[game].worlds.map((w) => {
        const list = all.missing.filter((i) => worldIndex(i) === w.index);
        if (!list.length) return null;
        return (
          <section key={w.index} className="ms-world" style={{ ['--w1' as any]: w.colors[0], ['--w2' as any]: w.colors[1] }}>
            <h2>
              <span className="lm-world-num">World {w.index + 1}</span>
              <b className="t-stroke-s">{w.name}</b>
              <em>{list.length}</em>
            </h2>
            {list.map((i) => (
              <button
                key={i}
                className="ms-row"
                onClick={() => {
                  sfx('open');
                  onOpen(i);
                }}
              >
                <span className="ms-num">{i + 1}</span>
                <span className="ms-text">
                  <b>{levelName(game, i)}</b>
                  <span>
                    {goalsOf({ records, flags }, game, i)
                      .filter((g) => !g.got)
                      .map((g) => (
                        <small key={g.kind}>
                          <GoalStar goal={g} size={15} /> {g.short}
                        </small>
                      ))}
                  </span>
                </span>
                <i aria-hidden>›</i>
              </button>
            ))}
          </section>
        );
      })}
    </>
  );
}

export function LevelMapScreen({ game, focus }: { game: LevelGameId; focus?: number }) {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const records = useGame((s) => s.records);
  const flags = useGame((s) => s.flags);
  const next = useGame((s) => nextLevelIndex(s, game));
  const look = usePlayerLook();
  const [open, setOpen] = useState<number | null>(null);
  const [jar, setJar] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const meta = GAMES[game];
  const all = useMemo(() => tally({ records, flags }, game), [records, flags, game]);
  const [view, setView] = useState<'all' | 'missing'>('all');
  const pct = percent(all);
  const tab = (v: 'all' | 'missing') => {
    if (v === view) return;
    sfx('tab');
    setView(v);
    scroller.current?.scrollTo(0, 0);
  };
  // the world you are playing is open; the others fold away until tapped
  const [shown, setShown] = useState<Set<number>>(() => new Set([worldIndex(focus ?? next)]));
  const toggle = (w: number) => {
    sfx('tap');
    setShown((s) => {
      const n = new Set(s);
      if (n.has(w)) n.delete(w);
      else n.add(w);
      return n;
    });
  };

  useEffect(() => {
    void prepareLevelInfo(game).catch(() => undefined);
    const el = scroller.current?.querySelector(`[data-level="${focus ?? next}"]`) as HTMLElement | null;
    el?.scrollIntoView({ block: 'center' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`full-screen lm-screen lm-${game}`}>
      <SkyBackdrop />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <div className="lm-logo">
          <GameLogo game={game} width={150} />
        </div>
        {game === 'colorsort' ? (
          <span className="lm-tools">
            <span className="lm-gallery">
              <Btn round variant="gold" icon={<WishStar size={30} />} sound="open" onClick={() => setJar(true)} ariaLabel="The Wish Jar" />
              {giftsReady(flags).length > 0 && <i />}
            </span>
            <span className="lm-gallery">
              <Btn round variant="rose" icon={<BrushIcon />} sound="open" onClick={() => push({ kind: 'paintings' })} ariaLabel="Dudley's gallery" />
              {roomsReady(flags).length > 0 && <i />}
            </span>
          </span>
        ) : game === 'fridgedreams' ? (
          <span className="lm-gallery">
            <Btn round variant="gold" icon={<NoteMark size={31} />} sound="open" onClick={() => setJar(true)} ariaLabel="Dudley's notes" />
            {noteGiftsReady(flags).length > 0 && <i />}
          </span>
        ) : (
          <span style={{ width: 46 }} />
        )}
      </header>
      <div className="lm-total">
        <span className={`lm-sum ${pct === 100 ? 'is-full' : ''}`} aria-label={`${all.stars} of ${all.of} stars, ${pct} percent`}>
          {pct === 100 ? <CrownIcon size={24} /> : <StarIcon size={24} />}
          <span>
            <b>{pct}%</b>
            <small>
              {all.stars}/{all.of}
            </small>
          </span>
        </span>
        <div className="chip-tabs">
          <button className={view === 'all' ? 'on' : ''} aria-pressed={view === 'all'} onClick={() => tab('all')}>
            All levels
          </button>
          <button className={view === 'missing' ? 'on' : ''} aria-pressed={view === 'missing'} onClick={() => tab('missing')}>
            Missed {all.missing.length > 0 && <em>{all.missing.length}</em>}
          </button>
        </div>
      </div>
      <div className="lm-scroll hidden-scroll" ref={scroller} key={view}>
        {view === 'missing' && <MissingList game={game} all={all} onOpen={setOpen} />}
        {view === 'all' && meta.worlds.map((w) => {
          const first = w.index * PER_WORLD;
          const t = tally({ records, flags }, game, first, first + w.levels.length);
          const whole = t.stars === t.of;
          const isOpen = shown.has(w.index);
          const reachable = isLevelUnlocked({ records }, game, first);
          return (
            <section key={w.index} className={`lm-world ${isOpen ? 'is-open' : ''}`} style={{ ['--w1' as any]: w.colors[0], ['--w2' as any]: w.colors[1] }}>
              <button className="lm-world-head" onClick={() => toggle(w.index)} aria-expanded={isOpen}>
                <span className="lm-world-num">World {w.index + 1}</span>
                <b className="t-stroke-s">{w.name}</b>
                <span className="lm-diff">{difficultyOf(first, game)}</span>
                <span className={`lm-chev ${isOpen ? 'up' : ''}`} aria-hidden />
              </button>
              <div className={`lm-progress ${whole ? 'is-full' : ''}`} aria-label={`${t.stars} of ${t.of} stars`}>
                <Strip t={t} />
                <b>
                  {!reachable ? <LockIcon /> : whole ? <CrownIcon /> : <StarIcon />}
                  {whole ? '100%' : `${t.stars}/${t.of}`}
                </b>
              </div>
              {isOpen && game === 'pawgolf' && <CourseCards from={first} n={w.levels.length} next={next} onOpen={setOpen} />}
              {isOpen && game !== 'pawgolf' && (
                <div className="lm-path">
                  {/* a dotted trail winds behind the levels; walked parts turn gold */}
                  <svg className="lm-trail" style={{ left: DISC_X }} height={NODE_TOP + w.levels.length * NODE_STEP} aria-hidden>
                    {w.levels.slice(0, -1).map((_, k) => {
                      const y = NODE_TOP + k * NODE_STEP + NODE_H / 2;
                      const walked = !!records[levelId(game, first + k)]?.completed;
                      return <line key={k} className={walked ? 'on' : ''} x1={`${nodeX(k).toFixed(2)}%`} y1={y} x2={`${nodeX(k + 1).toFixed(2)}%`} y2={y + NODE_STEP} />;
                    })}
                  </svg>
                  {w.levels.map((_, k) => {
                    const i = first + k;
                    const rec = records[levelId(game, i)];
                    const unlocked = isLevelUnlocked({ records }, game, i);
                    const goals = goalsOf({ records, flags }, game, i);
                    const state = stateOf(goals);
                    const left = goals.filter((g) => !g.got);
                    return (
                      <button
                        key={i}
                        data-level={i}
                        style={{ marginLeft: `${nodeX(k).toFixed(1)}%` }}
                        className={`lm-node ${rec?.completed ? 'is-done' : ''} is-${state} ${unlocked ? '' : 'is-locked'} ${i === next ? 'is-next' : ''} ${k === w.levels.length - 1 ? 'is-last' : ''}`}
                        onClick={() => {
                          sfx(unlocked ? 'open' : 'error');
                          setOpen(i);
                        }}
                      >
                        <span className="lm-disc">{unlocked ? i + 1 : <LockIcon />}</span>
                        {/* each world ends on a crowned level */}
                        {k === w.levels.length - 1 && (
                          <span className="lm-crown" aria-hidden>
                            <CrownIcon size={26} />
                          </span>
                        )}
                        {/* here a painting is waiting */}
                        {game === 'colorsort' && artOf(i) >= 0 && k !== w.levels.length - 1 && (
                          <span className="lm-crown lm-brush" aria-hidden>
                            <BrushIcon size={24} />
                          </span>
                        )}
                        {/* here Dudley makes a wish; the star is bright until it is in the jar */}
                        {game === 'colorsort' && WISH_LEVELS.includes(i) && artOf(i) < 0 && (
                          <span className={`lm-crown lm-wish ${flags[starFlag(i)] ? 'is-in' : ''}`} aria-hidden>
                            <WishStar size={25} />
                          </span>
                        )}
                        {/* here Dudley left a note; it is bright until its star is yours */}
                        {game === 'fridgedreams' && NOTE_ROWS.has(i) && (
                          <span className={`lm-crown lm-wish lm-note ${flags[noteFlag(i)] ? 'is-in' : ''}`} aria-hidden>
                            <NoteMark size={27} />
                          </span>
                        )}
                        {/* "you are here": the player's cat waits on the next level */}
                        {i === next && unlocked && (
                          <span className="lm-you" aria-hidden>
                            <CatAvatar look={look} size={36} />
                          </span>
                        )}
                        {unlocked && (
                          <span className="lm-marks" aria-hidden>
                            {goals.slice(0, 3).map((g) => (
                              <GoalStar key={g.kind} goal={g} size={19} />
                            ))}
                          </span>
                        )}
                        <span className="lm-label">
                          <span className="lm-name">{twoLines(levelName(game, i))}</span>
                          {/* finished, but not all of it: what is still there to get */}
                          {state === 'part' && (
                            <small className="lm-left">
                              {left.length === 1 ? (
                                <>
                                  <GoalStar goal={left[0]} size={14} /> {left[0].short}
                                </>
                              ) : (
                                <>
                                  <StarIcon size={14} empty className="is-empty" /> {left.length} stars missed
                                </>
                              )}
                            </small>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
        {view === 'all' && game === 'pawgolf' && <MoreCourses />}
      </div>
      {jar && (game === 'fridgedreams' ? <NoteDoor onClose={() => setJar(false)} /> : <WishJar onClose={() => setJar(false)} />)}
      {open !== null && <LevelSheet game={game} index={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function LevelSheet({ game, index, onClose }: { game: LevelGameId; index: number; onClose: () => void }) {
  const rec = useGame((s) => s.records[levelId(game, index)]);
  const unlocked = useGame((s) => isLevelUnlocked(s, game, index));
  const startGame = useNav((s) => s.startGame);
  const closeAll = useNav((s) => s.closeAll);
  const info = useLevelInfo(game, index);
  const ch = CHALLENGES[game];
  const resume = loadResume(game, index);
  // the goal of a colour level is no spoiler; a finished room or fridge is
  const art = game === 'colorsort' ? artOf(index) : -1;
  const painted = useGame((s) => !!s.flags[artFlag(art)]);
  const inJar = useGame((s) => !!s.flags[starFlag(index)]);
  const noted = useGame((s) => !!s.flags[noteFlag(index)]);
  const thumb = useThumbnail(game, index, art < 0 && (game === 'colorsort' || game === 'pawgolf' || !!rec?.completed));

  const play = () => {
    onClose();
    closeAll();
    startGame(game, index);
  };

  return (
    <Modal title={levelName(game, index)} onClose={onClose} className="level-sheet">
      <div className={`ls-hero ls-${game}`}>
        {art >= 0 ? (
          <Suspense fallback={null}>
            <ArtPicture n={art} done={painted} now className="ls-art" />
          </Suspense>
        ) : thumb ? (
          <img src={thumb} alt="" />
        ) : (
          <span className="ls-num">{index + 1}</span>
        )}
        {(thumb || art >= 0) && <span className="ls-lvl">Level {index + 1}</span>}
        <span className="ls-diff">{difficultyOf(index, game)}</span>
      </div>
      <p className="ls-meta">
        {worldOf(game, index).name}
        {info && game !== 'pawgolf' && ` · ${info.pieces} ${info.unit}`}
        {info?.detail && ` · ${info.detail}`}
      </p>

      {game === 'colorsort' && WISH_LEVELS.includes(index) && (
        <p className="ls-wish">
          <WishStar size={22} /> {inJar ? 'His wish came true here: the star is in the jar' : 'Dudley makes a wish here: a star for his jar'}
        </p>
      )}
      {game === 'fridgedreams' && NOTE_ROWS.has(index) && (
        <p className="ls-wish">
          <NoteMark size={23} /> {noted ? 'You did what his note asked: the star is yours' : 'Dudley left a note here: do what it says for a star'}
        </p>
      )}
      <div className="ls-goals">
        <div className={`ls-goal ${rec?.completed ? 'on' : ''}`}>
          <StarIcon className="ls-star" empty={!rec?.completed} />
          <span>Complete the level</span>
          <b>+30</b>
        </div>
        {ch.map((c, k) => (
          <div key={c.id} className={`ls-goal ${rec?.challenges[k] ? 'on' : ''}`}>
            <StarIcon className="ls-star" empty={!rec?.challenges[k]} />
            <span>
              {c.label}
              {c.id === 'moves' && info?.parMoves ? ` (${info.parMoves})` : ''}
              {c.id === 'goal' && info?.parMoves ? ` (${info.parMoves} strokes)` : ''}
              {c.id === 'quick' && info?.parTimeMs ? ` (${formatTime(info.parTimeMs)})` : ''}
              {c.id === 'steady' && info?.parRepacks !== undefined ? ` (${info.parRepacks} at most)` : ''}
            </span>
            <b>+5</b>
          </div>
        ))}
      </div>
      <div className="ls-best">
        <span>
          <TrophyIcon /> {rec?.trophies ?? 0}/{TROPHIES_MAX_PER_LEVEL}
        </span>
        {rec?.bestTimeMs ? (
          <span>
            <ClockIcon /> {formatTime(rec.bestTimeMs)}
          </span>
        ) : null}
        {rec?.bestMoves ? <span>{rec.bestMoves} {game !== 'pawgolf' ? 'moves' : rec.bestMoves === 1 ? 'stroke' : 'strokes'}</span> : null}
      </div>
      {unlocked ? (
        <div className="ls-actions">
          <Btn variant={GAME_LOOK[game].btn} size="l" shine icon={<PlayIcon />} sound="select" onClick={play}>
            {resume ? 'CONTINUE' : rec?.completed ? 'REPLAY' : 'PLAY'}
          </Btn>
        </div>
      ) : (
        <p className="ls-locked">
          <LockIcon /> Finish “{levelName(game, index - 1)}” to unlock.
        </p>
      )}
    </Modal>
  );
}
