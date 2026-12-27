/** PLAY tab: the dream garden with the cat, the banner of the pass and all the games. */
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { useMenu, useNav, usePlayerLook } from '../app/nav';
import { useGame, completedCount, endlessOf, gameOrder, nextLevelIndex, gameTrophies, loadResume } from '../core/store';
import { GAMES, GAME_IDS, NEW_GAMES, isLevelGame, levelCount, levelName, type GameId } from '../config/games';
import { ENDLESS_MAX_TROPHIES } from '../config/rewards';
import { MOON_ON } from '../config/seasons';
import { Btn, burstAt } from '../ui/components';
import { ClockIcon, FavIcon, MapIcon, PlayIcon, TrophyIcon } from '../ui/icons';
import { FOOD_MAP } from '../config/home';
import { cravedFrom } from '../core/care';
import { FoodPic, HomeThought } from '../ui/home';
import { WheelButton } from '../ui/wheel';
import { useSeason } from '../ui/useSeason';
import { GameLogo, MainLogo } from '../ui/Logo';
import { GAME_LOOK } from '../ui/gameLook';
import { HEADLINERS, LAST_TIER, PASS, tierProgress, waitingTiers } from '../config/battlepass';
import { EnergyIcon, PASS_TINT, PassLogo, RewardArt } from '../ui/pass';
import { BenButton, useBen } from '../ui/bigben';
import { CollectBar, HubGift } from '../ui/collect';
import { Goals } from '../ui/goals';
import { HubChest, RoadBanner } from '../ui/road';
import { percent, tally } from '../core/goals';
import { roadCalls } from '../core/road';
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
  const look = usePlayerLook();
  const favs = useGame((s) => s.favs);
  const order = gameOrder(favs);
  const cards = useGlide(order);
  // the garden rests while it is scrolled out of sight
  const [seen, setSeen] = useState(true);
  const api = useRef<CatStageApi | null>(null);
  const startGame = useNav((s) => s.startGame);
  const ready = useMenu((s) => roadCalls(s.road) > 0);
  const clock = useBen().on;

  const openPortal = (name: string) => {
    const game = GAME_IDS.find((g) => name === `portal-${g}`);
    if (!game) return;
    sfx('whoosh');
    haptic('medium');
    api.current?.play('surprised');
    setTimeout(() => startGame(game, isLevelGame(game) ? nextLevelIndex(useGame.getState(), game) : 0), 260);
  };

  return (
    <>
    <div className="play-tab" onScroll={(e) => setSeen(e.currentTarget.scrollTop < e.currentTarget.clientHeight * 0.24)}>
      <div className={`island-wrap ${clock ? 'has-clock' : ''}`}>
        <CatStage env="garden" look={look} active={active && seen} fade={24} onReady={(a) => (api.current = a)} onTapObject={openPortal} />
        <div className="island-logo">
          <MainLogo width={176} />
        </div>
        <HomeThought />
        {MOON_ON ? <HubGift /> : <HubChest />}
        <BenButton />
        <WheelButton />
      </div>
      {MOON_ON ? (
        <Goals />
      ) : (
        <>
          <CollectBar />
          {/* whatever there is to open comes first */}
          {ready && <RoadBanner />}
          <SeasonBanner />
          {!ready && <RoadBanner />}
        </>
      )}
      <div className="game-cards" ref={cards}>
        {order.map((g) => (
          <GameCard key={g} game={g} fav={favs.includes(g)} />
        ))}
      </div>
    </div>
    {/* the cards melt away before they reach the icons */}
    {MOON_ON && <i className="play-fade" aria-hidden />}
    </>
  );
}

/** The pass on the front page: its three outfits, how far you are and what waits for you. */
function SeasonBanner() {
  const push = useNav((s) => s.push);
  const pass = useMenu((s) => s.pass);
  const clock = useSeason();
  const waiting = clock.over ? 0 : waitingTiers(pass).length;
  const p = tierProgress(pass.energy);
  // the three best outfits, the very best one in front
  const [left, right, front] = HEADLINERS.slice(-3).map((t) => t.reward);
  if (clock.gone) return null;
  return (
    <button
      className={`season-banner ${clock.over ? 'is-over' : ''}`}
      onClick={() => {
        sfx('open');
        haptic('soft');
        push({ kind: 'battlepass' });
      }}
      aria-label={`${PASS.name} pass, tier ${p.tier} of ${LAST_TIER}${waiting ? `, ${waiting} rewards to claim` : ''}, ${clock.over ? 'over' : `${clock.left} left`}`}
    >
      <span className="sb-sky" aria-hidden>
        <i className="sb-swirl" />
        <i className="ds-flash" />
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} className="ds-ember" style={{ left: `${40 + ((i * 23) % 58)}%`, animationDelay: `-${i * 1.1}s`, animationDuration: `${3.4 + (i % 3)}s`, ['--tint' as string]: PASS_TINT }} />
        ))}
      </span>
      <span className="sb-cats" aria-hidden>
        <span className="c1">
          <RewardArt reward={left} size={84} />
        </span>
        <span className="c2">
          <RewardArt reward={right} size={84} />
        </span>
        <span className="c0">
          <RewardArt reward={front} size={116} />
        </span>
      </span>
      <span className="sb-text">
        <PassLogo width="100%" />
        <span className="sb-state">
          <EnergyIcon size={18} />
          {clock.over ? (
            <>
              You reached <b>tier {p.tier}</b>
            </>
          ) : p.done ? (
            <b>Complete!</b>
          ) : pass.energy ? (
            <>
              Tier {p.tier} <b>/ {LAST_TIER}</b>
            </>
          ) : (
            <>
              Free pass <b>{LAST_TIER} rewards</b>
            </>
          )}
        </span>
        <span className="sb-bar">
          <i style={{ width: `${Math.max(3, p.part * 100)}%` }} />
        </span>
      </span>
      <span className="sb-chips">
        <span className={`sb-time ${clock.soon && !clock.over ? 'is-soon' : ''}`}>
          <ClockIcon />
          {clock.over ? 'Season over' : clock.left}
        </span>
        {waiting > 0 && <span className="sb-claim">CLAIM {waiting}</span>}
      </span>
    </button>
  );
}

/** what the card says: where you are, how far you are */
function useCardFacts(game: GameId) {
  const save = useMenu((s) => s);
  const { records, flags } = save;
  const stars = useMemo(() => (isLevelGame(game) ? tally({ records, flags }, game) : null), [records, flags, game]);
  const trophies = gameTrophies(save, game);
  if (!isLevelGame(game)) {
    const resume = !!loadResume(game, 0);
    const { best, runs } = endlessOf(save, game);
    return {
      level: 0,
      resume,
      fresh: !runs && !best,
      small: resume ? 'Run paused' : 'Endless',
      big: best ? `Best ${formatNumber(best)}` : 'Beat your best',
      trophies,
      part: trophies / ENDLESS_MAX_TROPHIES,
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
    small: missed.length ? `${percent(stars!)}% · ${missed.length} left` : all ? '100% done' : `Level ${level + 1}${resume ? ' · paused' : ''}`,
    big: all && !missed.length ? GAMES[game].tagline : levelName(game, level),
    trophies,
    part: MOON_ON || all ? stars!.stars / stars!.of : done / total,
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
        {!MOON_ON && (
          <span className="gc-trophies">
            <TrophyIcon />
            {formatNumber(f.trophies)}
          </span>
        )}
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
          <span className="gc-lvl-num">
            {f.small}
            {MOON_ON && !f.small.includes('%') && <em aria-label={`${Math.floor(f.part * 100)}% complete`}>{Math.floor(f.part * 100)}%</em>}
          </span>
          <span className="gc-lvl-name">{f.big}</span>
          <span className={`bar ${look.bar}`}>
            <i style={{ width: `${Math.max(3, f.part * 100)}%` }} />
          </span>
        </div>
        <Btn variant={look.btn} round shine sound={null} className="gc-play" icon={<PlayIcon />} ariaLabel={f.resume ? `Continue ${meta.name}` : `Play ${meta.name}`} onClick={play} />
      </div>
    </div>
  );
}
