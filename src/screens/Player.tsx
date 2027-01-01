/** Somebody else's profile, opened from the leaderboard: their cat on their own podium, trophies, collection and stats. */
import { useNav } from '../app/nav';
import { useGame, gameTrophies } from '../core/store';
import { GAMES, GAME_IDS, type GameId } from '../config/games';
import { RARITIES, SKIN_MAP } from '../config/cosmetics';
import { LAST_TIER, PASS } from '../config/battlepass';
import { byHighScore, scoreOf, type BoardFilter, type RankedEntry } from '../services/leaderboard';
import { Btn, CatAvatar, RarityChip } from '../ui/components';
import { BackIcon, CrownIcon, InfoIcon, SparkleIcon, TrophyIcon } from '../ui/icons';
import { SkyBackdrop } from '../ui/Logo';
import { PodiumBlock } from '../ui/PodiumBlock';
import { CollectionSection, DreamCard, GameCards, StatSection, joinedText } from '../ui/ProfileParts';
import { MoonValue, RankEmblem, RankName } from '../ui/moon';
import { RANKS } from '../config/moon';
import { moonOf } from '../core/moon';
import { MOON_ON } from '../config/seasons';
import { GAME_LOOK } from '../ui/gameLook';
import { formatNumber } from '../core/util';
import { HAS_VISITS } from '../services/houses';
import { DoorIcon } from './Street';
import { LiveCats } from '../cat/LiveCats';
import { CatTalk, useTalk } from '../ui/CatTalk';
import { linesOf } from '../ui/catLines';

export function PlayerScreen({ e, filter }: { e: RankedEntry; filter: BoardFilter }) {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const save = useGame();
  const mine = Object.fromEntries(GAME_IDS.map((g) => [g, gameTrophies(save, g)])) as Record<GameId, number>;
  const skin = SKIN_MAP[e.skin] ?? SKIN_MAP.original;
  const total = scoreOf(e, 'all');
  const myMoon = moonOf(save).full;
  const placed = e.score > 0;
  const place = (placed && e.rank <= 3 ? e.rank : 4) as 1 | 2 | 3 | 4;
  const talk = useTalk(() => linesOf(e, false));
  const best = GAME_IDS.reduce((a, g) => (e.trophies[g] > e.trophies[a] ? g : a), GAME_IDS[0]);

  return (
    <div className="full-screen profile-screen player-screen" style={{ ['--rc' as string]: RARITIES[skin.rarity].color }}>
      <SkyBackdrop night stars={40} clouds={false} />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">Profile</h1>
        <span style={{ width: 46 }} />
      </header>
      <div className="profile-scroll hidden-scroll">
        <section className="pl-hero">
          <div className="pl-rays" aria-hidden />
          <div className="pl-stand">
            <LiveCats looks={[{ skin: e.skin, accessories: e.accessories }]} above={12} onTap={talk.next} />
            <CatTalk talk={talk} />
            {placed && e.rank === 1 && (
              <span className="podium-crown">
                <CrownIcon />
              </span>
            )}
            <div className="podium-cat" data-cat={0}>
              <CatAvatar look={{ skin: e.skin, accessories: e.accessories }} kind="full" size={150} rarity={skin.rarity} ring={false} />
            </div>
            <PodiumBlock place={place} num={placed ? e.rank : 0} score={e.score} points={byHighScore(filter)} value={filter === 'moon' ? <MoonValue full={e.full} /> : undefined} stickers={e.podium} />
          </div>
          <div className="pl-side">
            <h2 className="t-stroke">{MOON_ON ? <RankName rank={e.step} sign={0}>{e.name}</RankName> : e.name}</h2>
            <p className="pl-tag">
              #{e.tag}
              {e.joined && ` · ${joinedText(e.joined)}`}
            </p>
            <span className="pill">
              {MOON_ON ? <RankEmblem rank={e.step} size={34} className="pill-icon" /> : <TrophyIcon className="pill-icon" />}
              {MOON_ON ? RANKS[e.step] : formatNumber(total)}
            </span>
            <ul className="pl-facts">
              <li>
                <CrownIcon />
                <span>
                  <b>{placed ? `Number ${e.rank}` : 'No place yet'}</b>
                  <small>{filter === 'moon' ? 'in completion' : filter === 'all' ? 'on the leaderboard' : `${byHighScore(filter) ? 'high score ' : ''}in ${GAMES[filter].name}`}</small>
                </span>
              </li>
              {total > 0 && (
                <li>
                  <i className="pl-dot" style={{ background: GAME_LOOK[best].dot }} />
                  <span>
                    <b>{MOON_ON ? `${formatNumber(total)} trophies` : GAMES[best].name}</b>
                    <small>{MOON_ON ? e.trophies[best] ? `most in ${GAMES[best].name}` : 'all from the story' : 'best game'}</small>
                  </span>
                </li>
              )}
              {e.card && (
                <li>
                  <SparkleIcon />
                  <span>
                    <b>
                      Tier {e.card.tier}/{LAST_TIER}
                    </b>
                    <small>{PASS.name} pass</small>
                  </span>
                </li>
              )}
            </ul>
          </div>
          <div className="pl-wears">
            <RarityChip rarity={skin.rarity} /> wears <b>{skin.name}</b>
          </div>
        </section>

        {MOON_ON && <DreamCard full={e.full} rank={e.step} mine={myMoon} />}
        {HAS_VISITS && !e.isYou && (
          <Btn variant="gold" shine icon={<DoorIcon size={32} />} sound="open" className="pl-visit" onClick={() => push({ kind: 'visit', id: e.id, name: e.name })}>
            VISIT THEIR HOUSE
          </Btn>
        )}
        <GameCards e={e} mine={mine} />
        {e.card ? (
          <CollectionSection card={e.card} />
        ) : (
          <div className="lb-note pl-wait">
            <InfoIcon />
            <span>{e.name} has not played the newest version yet. Their collection and the rest of their stats show up here as soon as they do.</span>
          </div>
        )}
        <StatSection e={e} card={e.card} />
      </div>
    </div>
  );
}
