/**
 * The leaderboard as it was until London 2027 began (config/seasons.ts, MOON_ON):
 * trophies, and high scores for the endless games. The new one is screens/Board.tsx;
 * when the season is on for everybody this file can go.
 */
import { useEffect, useState } from 'react';
import { useNav } from '../app/nav';
import { useGame } from '../core/store';
import { byHighScore, leaderboard, myEntry, GAME_MAX_TROPHIES, type BoardFilter, type BoardResult, type RankedEntry } from '../services/leaderboard';
import { Btn, CatAvatar } from '../ui/components';
import { BackIcon, TrophyIcon, CrownIcon, InfoIcon, BrushIcon, StarIcon } from '../ui/icons';
import { PodiumBlock } from '../ui/PodiumBlock';
import { Sticker } from '../ui/stickers';
import { SKIN_MAP } from '../config/cosmetics';
import { GAMES, GAME_IDS, isLevelGame, levelCount } from '../config/games';
import { GAME_LOOK } from '../ui/gameLook';
import { sfx } from '../core/feedback';
import { formatNumber } from '../core/util';
import { SkyBackdrop } from '../ui/Logo';
import { LiveCats } from '../cat/LiveCats';

type Filter = Exclude<BoardFilter, 'moon'>;
/** the winner comes last */
const JUMP_IN = [2, 1, 0];

const FILTERS: { id: Filter; label: string }[] = [{ id: 'all', label: 'All' }, ...GAME_IDS.map((g) => ({ id: g, label: GAMES[g].short }))];

export function LeaderboardScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const save = useGame();
  const decorate = () => {
    sfx('open');
    push({ kind: 'podium' });
  };
  const [filter, setFilter] = useState<Filter>('all');
  // yourself: your own profile; somebody else: theirs
  const open = (e: RankedEntry) => {
    sfx('open');
    push(e.isYou ? { kind: 'profile' } : { kind: 'player', entry: e, filter: data?.of ?? filter });
  };
  // the list and what it counts belong together: while another one is on its way, the old one stays as it was
  const [data, setData] = useState<(BoardResult & { of: Filter }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(null);
    leaderboard
      .fetch(filter, myEntry(save), 50)
      .then((d) => alive && setData({ ...d, of: filter }))
      .catch(() => alive && setError('The leaderboard could not be loaded. Is your internet on?'));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, tries, save.records, save.blocks, save.wars, save.jump, save.equippedSkin, save.equipped, save.podium, save.profile?.name]);

  const top = data?.entries.slice(0, 3) ?? [];
  const rest = data?.entries.slice(3) ?? [];
  const you = data?.you;
  const shown = data?.of ?? filter;
  const youVisible = !!you && you.rank <= (data?.entries.length ?? 0);

  return (
    <div className="full-screen lb-screen">
      <SkyBackdrop night stars={40} clouds={false} />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">Leaderboard</h1>
        <Btn round variant="mint" icon={<BrushIcon />} sound={null} onClick={decorate} ariaLabel="Decorate my podium" />
      </header>
      {leaderboard.mode === 'offline' && (
        <div className="lb-note">
          <InfoIcon />
          <span>
            <b>Opening soon!</b> Until then you only see yourself. Keep collecting: your trophies are saved on this device.
          </span>
        </div>
      )}
      <div className="lb-filters">
        <div className="chip-tabs">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              className={filter === f.id ? 'on' : ''}
              onClick={() => {
                sfx('tab');
                setFilter(f.id);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="lb-what">
          {byHighScore(filter) ? <StarIcon /> : <TrophyIcon />}
          {byHighScore(filter) ? `High scores in ${GAMES[filter].name}` : filter === 'all' ? 'Trophies of all games' : `Trophies in ${GAMES[filter].name}`}
        </p>
      </div>

      <div className="lb-scroll hidden-scroll">
        {error && (
          <div className="lb-error">
            <p>{error}</p>
            <Btn variant="lav" onClick={() => setTries((n) => n + 1)}>
              Try again
            </Btn>
          </div>
        )}
        {!data && !error && <div className="lb-loading">Loading…</div>}
        {!error && data?.entries.length === 0 && <div className="lb-loading">Nobody has {byHighScore(shown) ? 'a high score' : 'trophies'} here yet. Be the first!</div>}
        {!error && !!data?.entries.length && (
          <>
            <div className="podium">
              <i className="podium-beam b1" aria-hidden />
              <i className="podium-beam b2" aria-hidden />
              <i className="podium-beam b3" aria-hidden />
              <LiveCats looks={top.map((e) => ({ skin: e.skin, accessories: e.accessories }))} order={JUMP_IN.slice(-top.length)} />
              <Glitter n={14} />
              <span className="podium-crown">
                <CrownIcon />
              </span>
              {[1, 0, 2].map((i) =>
                top[i] ? <PodiumSpot key={top[i].id} e={top[i]} place={(i + 1) as 1 | 2 | 3} filter={shown} onOpen={open} onDecorate={decorate} /> : <div key={i} className="podium-spot is-empty" />,
              )}
            </div>
            <ol className="lb-list">
              {rest.map((e, i) => (
                <Row key={e.id} e={e} filter={shown} onOpen={open} at={i} />
              ))}
            </ol>
          </>
        )}
      </div>
      {!error && you && (
        <div className={`lb-you ${youVisible ? '' : 'is-outside'}`}>
          <Row e={you} filter={shown} onOpen={open} />
        </div>
      )}
    </div>
  );
}

/** paper stars that keep coming down over the winners */
export function Glitter({ n }: { n: number }) {
  return (
    <div className="glitter" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 61.8) % 100}%`,
            animationDelay: `${-((i * 1.37) % 7)}s`,
            animationDuration: `${5.5 + ((i * 0.83) % 3)}s`,
            ['--h' as string]: (i * 67) % 360,
            ['--s' as string]: 0.7 + ((i * 0.37) % 0.8),
          }}
        />
      ))}
    </div>
  );
}

function PodiumSpot({ e, place, filter, onOpen, onDecorate }: { e: RankedEntry; place: 1 | 2 | 3; filter: Filter; onOpen: (e: RankedEntry) => void; onDecorate: () => void }) {
  return (
    <div className={`podium-spot p${place} ${e.isYou ? 'is-you' : ''}`}>
      <button className="podium-open" onClick={() => onOpen(e)} aria-label={`Open the profile of ${e.name}`} />
      <div className="podium-cat" data-cat={place - 1}>
        <CatAvatar look={{ skin: e.skin, accessories: e.accessories }} kind="full" size={place === 1 ? 112 : 92} rarity={SKIN_MAP[e.skin]?.rarity ?? 'common'} ring={false} />
      </div>
      <PodiumBlock place={place} score={e.score} points={byHighScore(filter)} sub={filter !== 'all' && isLevelGame(filter) ? `/${formatNumber(GAME_MAX_TROPHIES(filter))}` : undefined} stickers={e.podium} />
      <div className="podium-name">
        <b>{e.name}</b>
        {e.isYou && <span className="you-tag">YOU</span>}
      </div>
      {e.isYou && (
        <button className="podium-edit" onClick={onDecorate}>
          <BrushIcon /> Decorate
        </button>
      )}
    </div>
  );
}

function Row({ e, filter, onOpen, at = 99 }: { e: RankedEntry; filter: Filter; onOpen: (e: RankedEntry) => void; /** the first ones come in one by one */ at?: number }) {
  return (
    <li className={`lb-row ${e.isYou ? 'is-you' : ''} ${at < 10 ? 'comes-in' : ''}`} style={at < 10 ? { ['--at' as string]: at } : undefined}>
      <button className="lb-open" onClick={() => onOpen(e)} aria-label={`Open the profile of ${e.name}`} />
      <span className="lb-rank">{e.score > 0 ? e.rank : '–'}</span>
      <CatAvatar look={{ skin: e.skin, accessories: e.accessories }} size={44} rarity={SKIN_MAP[e.skin]?.rarity ?? 'common'} />
      <span className="lb-who">
        <b>
          {e.name}
          {e.isYou && <span className="you-tag">YOU</span>}
          {e.podium.length > 0 && (
            <span className="lb-minis" aria-hidden>
              {e.podium.slice(-3).map((p, i) => (
                <Sticker key={i} id={p.s} size={21} style={{ transform: `rotate(${Math.max(-18, Math.min(18, p.r))}deg)` }} />
              ))}
            </span>
          )}
        </b>
        <small>
          {filter === 'all' ? (
            <span className="lb-split" aria-label={GAME_IDS.map((g) => `${GAMES[g].short} ${e.trophies[g]}`).join(', ')}>
              {e.score > 0 ? GAME_IDS.filter((g) => e.trophies[g] > 0).map((g) => <i key={g} style={{ flexGrow: e.trophies[g], background: GAME_LOOK[g].dot }} />) : 'Just started'}
            </span>
          ) : isLevelGame(filter) ? (
            `${e.completed[filter]}/${levelCount(filter)} levels`
          ) : (
            `${formatNumber(e.trophies[filter])} ${e.trophies[filter] === 1 ? 'trophy' : 'trophies'}`
          )}
        </small>
      </span>
      <span className="lb-score">
        {byHighScore(filter) ? <StarIcon /> : <TrophyIcon />} {formatNumber(e.score)}
      </span>
      <i className="lb-more" aria-hidden />
    </li>
  );
}
