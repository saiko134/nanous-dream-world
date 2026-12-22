/** Trophy leaderboard with podium, filters and your own position. */
import { useEffect, useState } from 'react';
import { useNav } from '../app/nav';
import { useGame } from '../core/store';
import { leaderboard, myEntry, GAME_MAX_TROPHIES, type BoardFilter, type BoardResult, type RankedEntry } from '../services/leaderboard';
import { Btn, CatAvatar } from '../ui/components';
import { BackIcon, TrophyIcon, CrownIcon, InfoIcon } from '../ui/icons';
import { SKIN_MAP } from '../config/cosmetics';
import { GAMES, GAME_IDS, isLevelGame, levelCount } from '../config/games';
import { GAME_LOOK } from '../ui/gameLook';
import { sfx } from '../core/feedback';
import { formatNumber } from '../core/util';
import { SkyBackdrop } from '../ui/Logo';

const FILTERS: { id: BoardFilter; label: string }[] = [{ id: 'all', label: 'All' }, ...GAME_IDS.map((g) => ({ id: g, label: GAMES[g].short }))];

export function LeaderboardScreen() {
  const pop = useNav((s) => s.pop);
  const save = useGame();
  const [filter, setFilter] = useState<BoardFilter>('all');
  const [data, setData] = useState<BoardResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(null);
    leaderboard
      .fetch(filter, myEntry(save), 50)
      .then((d) => alive && setData(d))
      .catch(() => alive && setError('The leaderboard could not be loaded. Is your internet on?'));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, tries, save.records, save.blocks, save.equippedSkin, save.equipped, save.profile?.name]);

  const top = data?.entries.slice(0, 3) ?? [];
  const rest = data?.entries.slice(3) ?? [];
  const you = data?.you;
  const youVisible = !!you && you.rank <= (data?.entries.length ?? 0);

  return (
    <div className="full-screen lb-screen">
      <SkyBackdrop night stars={40} clouds={false} />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">Leaderboard</h1>
        <span className="lb-head-icon">
          <TrophyIcon />
        </span>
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
        {!error && data?.entries.length === 0 && <div className="lb-loading">Nobody has trophies here yet. Be the first!</div>}
        {!error && !!data?.entries.length && (
          <>
            <div className="podium">
              {[1, 0, 2].map((i) =>
                top[i] ? <PodiumSpot key={top[i].id} e={top[i]} place={i + 1} filter={filter} /> : <div key={i} className="podium-spot is-empty" />,
              )}
            </div>
            <ol className="lb-list">
              {rest.map((e) => (
                <Row key={e.id} e={e} filter={filter} />
              ))}
            </ol>
          </>
        )}
      </div>
      {!error && you && (
        <div className={`lb-you ${youVisible ? '' : 'is-outside'}`}>
          <Row e={you} filter={filter} />
        </div>
      )}
    </div>
  );
}

function PodiumSpot({ e, place, filter }: { e: RankedEntry; place: number; filter: BoardFilter }) {
  return (
    <div className={`podium-spot p${place} ${e.isYou ? 'is-you' : ''}`}>
      {place === 1 && (
        <span className="podium-crown">
          <CrownIcon />
        </span>
      )}
      <div className="podium-cat">
        <CatAvatar look={{ skin: e.skin, accessories: e.accessories }} kind="full" size={place === 1 ? 112 : 92} rarity={SKIN_MAP[e.skin]?.rarity ?? 'common'} ring={false} />
      </div>
      <div className="podium-name">
        <b>{e.name}</b>
        {e.isYou && <span className="you-tag">YOU</span>}
      </div>
      <div className="podium-block">
        <span className="podium-num">{place}</span>
        <span className="podium-score">
          <TrophyIcon /> {formatNumber(e.score)}
        </span>
        {filter !== 'all' && <small>/{formatNumber(GAME_MAX_TROPHIES(filter))}</small>}
      </div>
    </div>
  );
}

function Row({ e, filter }: { e: RankedEntry; filter: BoardFilter }) {
  return (
    <li className={`lb-row ${e.isYou ? 'is-you' : ''}`}>
      <span className="lb-rank">{e.score > 0 ? e.rank : '–'}</span>
      <CatAvatar look={{ skin: e.skin, accessories: e.accessories }} size={44} rarity={SKIN_MAP[e.skin]?.rarity ?? 'common'} />
      <span className="lb-who">
        <b>
          {e.name}
          {e.isYou && <span className="you-tag">YOU</span>}
        </b>
        <small>
          {filter === 'all' ? (
            <span className="lb-split" aria-label={GAME_IDS.map((g) => `${GAMES[g].short} ${e.trophies[g]}`).join(', ')}>
              {GAME_IDS.map((g) => (
                <i key={g} style={{ ['--dot' as string]: GAME_LOOK[g].dot }}>
                  {e.trophies[g] < 1000 ? e.trophies[g] : `${(Math.floor(e.trophies[g] / 100) / 10).toFixed(1)}k`}
                </i>
              ))}
            </span>
          ) : isLevelGame(filter) ? (
            `${e.completed[filter]}/${levelCount(filter)} levels`
          ) : (
            `Best score ${formatNumber(e.blocksBest)}`
          )}
        </small>
      </span>
      <span className="lb-score">
        <TrophyIcon /> {formatNumber(e.score)}
      </span>
    </li>
  );
}
