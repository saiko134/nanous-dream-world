/** PLAY tab: Dudley by the sea, what there is today, the pass, the Dream Road and all the games. */
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useMenu, useNav } from '../app/nav';
import { useGame, completedCount, endlessOf, gameOrder, nextLevelIndex, gameTrophies, loadResume } from '../core/store';
import { GAMES, NEW_GAMES, isLevelGame, levelCount, type GameId } from '../config/games';
import { ENDLESS_MAX_TROPHIES } from '../config/rewards';
import { Btn, burstAt } from '../ui/components';
import { FavIcon, MapIcon, PlayIcon } from '../ui/icons';
import { FOOD_MAP } from '../config/home';
import { cravedFrom } from '../core/care';
import { FoodPic } from '../ui/home';
import { GameLogo } from '../ui/Logo';
import { GAME_LOOK } from '../ui/gameLook';
import { Goals } from '../ui/goals';
import { Hero, Strip } from '../ui/hero';
import { tally } from '../core/goals';
import { sfx, haptic } from '../core/feedback';
import { GamePreview } from './GamePreview';
import { formatNumber } from '../core/util';

/** Cards that change places glide there instead of jumping. */
function useGlide(order: GameId[]) {
  const ref = useRef<HTMLDivElement>(null);
  const before = useRef(new Map<Element, { x: number; y: number }>());
  const key = order.join();
  useLayoutEffect(() => {
    const el = ref.current!;
    for (const card of Array.from(el.children) as HTMLElement[]) {
      const was = before.current.get(card);
      const now = { x: card.offsetLeft, y: card.offsetTop };
      before.current.set(card, now);
      const dx = was ? was.x - now.x : 0;
      const dy = was ? was.y - now.y : 0;
      if (!dx && !dy) continue;
      card.style.zIndex = dy > 0 || (!dy && dx > 0) ? '3' : '1';
      const a = card.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)' });
      a.onfinish = () => (card.style.zIndex = '');
    }
  }, [key]);
  return ref;
}

export function PlayTab({ active }: { active: boolean }) {
  const favs = useGame((s) => s.favs);
  const order = gameOrder(favs);
  const cards = useGlide(order);
  // the sea rests while it is scrolled out of sight
  const [seen, setSeen] = useState(true);
  return (
    <>
      <div className="play-tab" onScroll={(e) => setSeen(e.currentTarget.scrollTop < e.currentTarget.clientHeight * 0.34)}>
        <Hero active={active && seen} />
        <Strip />
        <Goals />
        <h2 className="games-head">Minigames</h2>
        <div className="game-cards" ref={cards}>
          {order.map((g) => (
            <GameCard key={g} game={g} fav={favs.includes(g)} />
          ))}
        </div>
      </div>
      {/* the cards melt away before they reach the icons */}
      <i className="play-fade" aria-hidden />
    </>
  );
}

/** what the card says: where you are, how far you are */
function useCardFacts(game: GameId) {
  const save = useMenu((s) => s);
  const { records, flags } = save;
  const stars = useMemo(() => (isLevelGame(game) ? tally({ records, flags }, game) : null), [records, flags, game]);
  if (!isLevelGame(game)) {
    const resume = !!loadResume(game, 0);
    const { best, runs } = endlessOf(save, game);
    return {
      level: 0,
      resume,
      fresh: !runs && !best,
      line: resume ? 'Run paused' : best ? `Best ${formatNumber(best)}` : 'Endless',
      part: gameTrophies(save, game) / ENDLESS_MAX_TROPHIES,
    };
  }
  const done = completedCount(save, game);
  const total = levelCount(game);
  const all = done >= total;
  // everything finished: on to the levels that still hold a star
  const missed = all ? stars!.missing : [];
  const level = missed[0] ?? nextLevelIndex(save, game);
  const resume = !!loadResume(game, level);
  return {
    level,
    resume,
    fresh: !done && !resume,
    line: all && !missed.length ? '100% done' : `Level ${level + 1}`,
    part: stars!.stars / stars!.of,
  };
}

function GameCard({ game, fav }: { game: GameId; fav: boolean }) {
  const meta = GAMES[game];
  const f = useCardFacts(game);
  const startGame = useNav((s) => s.startGame);
  const push = useNav((s) => s.push);
  const toggleFav = useGame((s) => s.toggleFav);
  const look = GAME_LOOK[game];
  const craved = useMenu((s) => cravedFrom(s.home, game));
  const play = () => {
    sfx('select');
    haptic('medium');
    startGame(game, f.level);
  };

  return (
    <div className={`game-card gc-${game} ${fav ? 'is-fav' : ''}`}>
      <button className="gc-preview" onClick={play} aria-label={`Play ${meta.name}`} tabIndex={-1}>
        <GamePreview game={game} />
        <span className="gc-logo">
          <GameLogo game={game} width={132} />
        </span>
      </button>
      {f.fresh && NEW_GAMES.includes(game) && <span className="gc-new">NEW</span>}
      {craved && (
        <span className="gc-wish" aria-label={`Dudley is craving ${FOOD_MAP[craved].name}`}>
          <FoodPic id={craved} size={34} />
        </span>
      )}
      <button
        className={`gc-fav ${fav ? 'on' : ''}`}
        aria-pressed={fav}
        aria-label={fav ? `${meta.name} is a favourite` : `Make ${meta.name} a favourite`}
        onClick={(e) => {
          sfx(fav ? 'close' : 'streakStar');
          haptic(fav ? 'soft' : 'success');
          if (!fav) burstAt(e.currentTarget, 9, 46);
          toggleFav(game);
        }}
      >
        <FavIcon key={String(fav)} on={fav} size={25} />
      </button>
      {isLevelGame(game) && <Btn variant="cream" round size="s" className="gc-map" icon={<MapIcon />} ariaLabel={`${meta.name} levels`} onClick={() => push({ kind: 'levels', game })} />}
      <div className="gc-foot">
        <div className="gc-level">
          <span className="gc-lvl-name">{f.line}</span>
          <span className={`bar ${look.bar}`} role="progressbar" aria-valuenow={Math.floor(f.part * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${meta.name} complete`}>
            <i style={{ width: `${Math.max(3, f.part * 100)}%` }} />
          </span>
        </div>
        <Btn variant={look.btn} round shine sound={null} className="gc-play" icon={<PlayIcon />} ariaLabel={f.resume ? `Continue ${meta.name}` : `Play ${meta.name}`} onClick={play} />
      </div>
    </div>
  );
}
