/** The building blocks of a profile: shared by your own profile and those of other players. */
import type { ReactNode } from 'react';
import { ACCESSORIES, SKINS } from '../config/cosmetics';
import { STICKERS } from '../config/stickers';
import { GAME_IDS, LEVEL_GAMES, isLevelGame, levelCount, type GameId } from '../config/games';
import { GAME_MAX_TROPHIES, type BoardEntry } from '../services/leaderboard';
import type { PlayerCard } from '../services/playerCard';
import { formatLongTime, formatNumber } from '../core/util';
import { KIND_OF } from '../cat/portraits';
import { CatAvatar, SectionTitle } from './components';
import { BoxIcon, CoinIcon, CrownIcon, HeartIcon, MoonIcon, PlayIcon, SparkleIcon, StarIcon, TrophyIcon, TubeIcon } from './icons';
import { MOON_ON } from '../config/seasons';
import { MOON_STEPS, RANKS, rankColors } from '../config/moon';
import { sfx } from '../core/feedback';
import { OF, pct } from '../core/moon';
import { DudleyMoon, MoonBar, MoonMini, MoonPct, RankEmblem } from './moon';
import { GAME_LOOK } from './gameLook';
import { GameLogo } from './Logo';
import { Sticker } from './stickers';

export const joinedText = (at: number) => `joined ${new Date(at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;

/** How far somebody is on the way to 100%, above everything else. `mine`: where you are. */
export function DreamCard({ full, rank, mine, onOpen }: { full: number; rank: number; mine?: number; onOpen?: () => void }) {
  const [l, c, d, n] = rankColors(rank);
  const next = MOON_STEPS[rank];
  return (
    <button className="dream-card" style={{ ['--l' as string]: l, ['--c' as string]: c, ['--d' as string]: d, ['--n' as string]: n }} onClick={onOpen && (() => (sfx('open'), onOpen()))} disabled={!onOpen}>
      <DudleyMoon full={full} size={104} glow />
      <span className="dc-text">
        <span className="dc-line">
          <b className="dc-pct">
            <MoonPct full={full} digits={2} />
          </b>
          <span className="dc-rank">
            <RankEmblem rank={rank} size={34} />
            {RANKS[rank]}
          </span>
        </span>
        <MoonBar full={full} rank={rank} big mark={mine} />
        <small>
          {mine !== undefined ? `You: ${pct(mine, 2)}` : next ? `${((next.at * 100 - full) / 100).toFixed(2)}% to go until ${next.title}` : 'The moon is full'}
          {onOpen && <i> ›</i>}
        </small>
      </span>
    </button>
  );
}

/** What there is of every game, and the trophies. `mine` puts a marker on every bar: that is where you are. */
export function GameCards({ e, mine }: { e: BoardEntry; mine?: Record<GameId, number> }) {
  return (
    <div className="pc-games">
      {GAME_IDS.map((g) => {
        const max = GAME_MAX_TROPHIES(g);
        const have = Math.min(max, e.trophies[g]);
        return (
          <div key={g} className={`pc-game pcg-${g}`}>
            <GameLogo game={g} width={110} />
            {MOON_ON && (
              <span className="pcg-moon">
                <MoonMini full={Math.floor(partOf(e, g) * 10000)} size={20} />
                <MoonPct full={Math.floor(partOf(e, g) * 10000)} digits={0} />
              </span>
            )}
            <div className="pcg-row">
              <span>{isLevelGame(g) ? `${e.completed[g]}/${levelCount(g)} levels` : `best ${formatNumber(e.best[g])}`}</span>
              <span>
                <TrophyIcon /> {formatNumber(have)}
              </span>
            </div>
            <div className="pcg-bar">
              <div className={`bar ${GAME_LOOK[g].bar}`}>
                <i style={{ width: `${(MOON_ON ? partOf(e, g) : have / max) * 100}%` }} />
              </div>
              {mine && !MOON_ON && <em style={{ left: `${Math.min(1, mine[g] / max) * 100}%` }} aria-hidden />}
            </div>
            {mine && <small className="pcg-you">You: {formatNumber(mine[g])}</small>}
          </div>
        );
      })}
    </div>
  );
}

/** the part of this game somebody has, 0 to 1: stars, or trophies where there are no levels */
const partOf = (e: BoardEntry, g: GameId) => Math.min(1, (isLevelGame(g) ? e.stars[g] : e.trophies[g]) / OF[g]);

const Count = ({ n, of }: { n: number; of: number }) => (
  <span className="gal-count">
    {n}/{of}
  </span>
);

export function CollectionSection({ card, own }: { card: PlayerCard; own?: boolean }) {
  return (
    <>
      <SectionTitle right={<Count n={card.skins.length} of={SKINS.length} />}>Skins collected</SectionTitle>
      <div className="pc-skins">
        {SKINS.filter((k) => card.skins.includes(k.id)).map((k) => (
          <span key={k.id} className="pc-skin" title={k.name}>
            <CatAvatar look={{ skin: k.id }} size={46} rarity={k.rarity} />
          </span>
        ))}
      </div>

      <SectionTitle right={<Count n={card.wear.length} of={ACCESSORIES.length} />}>Accessories</SectionTitle>
      {!card.wear.length && <p className="pc-none">{own ? 'None yet. Find them in the shop and in the free pass.' : 'None yet.'}</p>}
      <div className="pc-skins pc-accs">
        {ACCESSORIES.filter((a) => card.wear.includes(a.id)).map((a) => (
          <span key={a.id} className="pc-skin" title={a.name}>
            <CatAvatar look={{ skin: 'original', accessories: { [a.slot]: a.id } }} size={46} rarity={a.rarity} kind={KIND_OF[a.slot]} />
          </span>
        ))}
      </div>

      <SectionTitle right={<Count n={card.stickers.length} of={STICKERS.length} />}>Podium stickers</SectionTitle>
      {!card.stickers.length && <p className="pc-none">{own ? 'None yet. The free pass is full of them.' : 'None yet.'}</p>}
      <div className="pc-stickers">
        {STICKERS.filter((k) => card.stickers.includes(k.id)).map((k) => (
          <Sticker key={k.id} id={k.id} size={46} />
        ))}
      </div>
    </>
  );
}

/** The numbers behind all that playing. Without a card only what the board itself knows. */
export function StatSection({ e, card }: { e: BoardEntry; card: PlayerCard | null }) {
  const levels = LEVEL_GAMES.reduce((n, g) => n + e.completed[g], e.rooms);
  const stats: [string, string, ReactNode][] = [
    ['Levels cleared', formatNumber(levels), <TrophyIcon size={24} />],
    ['Best Dream Blocks', formatNumber(e.best.dreamblocks), <SparkleIcon size={24} />],
    ['Best Dream Wars', formatNumber(e.best.dreamwars), <CrownIcon size={24} />],
    ['Best Dudley Jump', formatNumber(e.best.dudleyjump), <SparkleIcon size={24} />],
  ];
  if (card) {
    const { stats: s } = card;
    stats.push(
      // (Dream Rooms is no longer played: only for who has been there)
      ...(s.objects ? [['Objects placed', formatNumber(s.objects), <HeartIcon size={24} />] as [string, string, ReactNode]] : []),
      ['Groceries packed', formatNumber(s.groceries), <BoxIcon size={24} />],
      ['Tubes sorted', formatNumber(s.tubes), <TubeIcon size={24} />],
      ['Lines dissolved', formatNumber(s.lines), <StarIcon size={24} />],
      ['Blocks games', formatNumber(s.runs), <PlayIcon size={22} />],
      ['Best blocks combo', formatNumber(s.combo), <SparkleIcon size={24} />],
      ['Nightmares popped', formatNumber(s.meteors), <StarIcon size={24} />],
      ['Bosses beaten', formatNumber(s.bosses), <CrownIcon size={24} />],
      ['Furthest wave', formatNumber(s.wave), <PlayIcon size={22} />],
      ['Highest jump', `${formatNumber(s.height)} m`, <MoonIcon size={24} />],
      ['Twinkles caught', formatNumber(s.twinkles), <StarIcon size={24} />],
      ['Nightmares squashed', formatNumber(s.stomps), <HeartIcon size={24} />],
      ['Coins earned', formatNumber(s.coins), <CoinIcon size={24} />],
      ['Time dreaming', formatLongTime(s.timeMs), <MoonIcon size={24} />],
    );
  }
  return (
    <>
      <SectionTitle>Stats</SectionTitle>
      <div className="pc-stats">
        {stats.map(([k, v, icon]) => (
          <div key={k} className="pc-stat">
            <span className="pc-stat-icon">{icon}</span>
            <b>{v}</b>
            <small>{k}</small>
          </div>
        ))}
      </div>
    </>
  );
}
