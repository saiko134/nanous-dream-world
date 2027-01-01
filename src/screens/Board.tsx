/**
 * The leaderboard. It is about the way to 100% first of all: a moon as big as
 * the stage hangs behind the winner, just as full as the winner's own. Trophies and
 * the best runs of the endless games have a stage of their own, one tab away.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { useNav } from '../app/nav';
import { LiveCats } from '../cat/LiveCats';
import { SKIN_MAP } from '../config/cosmetics';
import { GAMES, GAME_IDS, isLevelGame, levelCount, type GameId } from '../config/games';
import { MOON_STEPS, RANKS, rankColors } from '../config/moon';
import { haptic, sfx } from '../core/feedback';
import { pct } from '../core/moon';
import { useGame } from '../core/store';
import { formatNumber } from '../core/util';
import { GAME_MAX_TROPHIES, byHighScore, leaderboard, myEntry, storyTrophies, type BoardFilter, type BoardResult, type RankedEntry } from '../services/leaderboard';
import { Btn, CatAvatar } from '../ui/components';
import { GAME_LOOK } from '../ui/gameLook';
import { BackIcon, BrushIcon, CrownIcon, InfoIcon, StarIcon, TrophyIcon } from '../ui/icons';
import { SkyBackdrop } from '../ui/Logo';
import { DudleyMoon, MoonBar, MoonMini, MoonPct, MoonValue, RankEmblem, RankName } from '../ui/moon';
import { RewardArt } from '../ui/pass';
import { PodiumBlock } from '../ui/PodiumBlock';
import { Sticker } from '../ui/stickers';
import { STORY_DOT } from '../ui/storyArt';
import { Glitter } from './Leaderboard';

/** the winner comes last */
const JUMP_IN = [2, 1, 0];

type Hall = 'moon' | 'trophies' | 'runs';
const HALLS: { id: Hall; label: string; icon: ReactNode }[] = [
  { id: 'moon', label: 'Completion', icon: <MoonMini full={10000} size={32} /> },
  { id: 'trophies', label: 'Trophies', icon: <TrophyIcon size={22} /> },
  { id: 'runs', label: 'Best runs', icon: <StarIcon size={22} /> },
];
/** the lists in every hall; the first one is where you come in */
const LISTS: Record<Hall, { id: BoardFilter; label: string }[]> = {
  moon: [{ id: 'moon', label: 'Completion' }],
  trophies: [{ id: 'all', label: 'All games' }, ...GAME_IDS.filter((g) => isLevelGame(g)).map((g) => ({ id: g as BoardFilter, label: GAMES[g].short }))],
  runs: GAME_IDS.filter((g) => !isLevelGame(g)).map((g) => ({ id: g as BoardFilter, label: GAMES[g].short })),
};
const hallOf = (f: BoardFilter): Hall => (f === 'moon' ? 'moon' : byHighScore(f) ? 'runs' : 'trophies');
const ABOUT: Record<Hall, string> = { moon: 'Who has the fullest moon?', trophies: 'Trophies of', runs: 'High scores in' };

export function BoardScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const save = useGame();
  const decorate = () => {
    sfx('open');
    push({ kind: 'podium' });
  };
  const [filter, setFilter] = useState<BoardFilter>('moon');
  // the list and what it counts belong together: while another one is on its way, the old one stays as it was
  const [data, setData] = useState<(BoardResult & { of: BoardFilter }) | null>(null);
  const [error, setError] = useState(false);
  const [tries, setTries] = useState(0);
  const go = (f: BoardFilter) => {
    if (f === filter) return;
    sfx('tab', { pitch: hallOf(f) === 'moon' ? 1.2 : 1 });
    haptic('light');
    setFilter(f);
  };
  // yourself: your own profile; somebody else: theirs
  const open = (e: RankedEntry) => {
    sfx('open');
    push(e.isYou ? { kind: 'profile' } : { kind: 'player', entry: e, filter: data?.of ?? filter });
  };

  useEffect(() => {
    let alive = true;
    setError(false);
    leaderboard
      .fetch(filter, myEntry(save), 50)
      .then((d) => alive && setData({ ...d, of: filter }))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, tries, save.records, save.blocks, save.wars, save.jump, save.equippedSkin, save.equipped, save.podium, save.profile?.name]);

  const hall = hallOf(filter);
  const shown = data?.of ?? filter;
  const entries = data?.entries ?? [];
  const top = entries.slice(0, 3);
  const you = data?.you ?? null;
  const youVisible = !!you && you.rank <= entries.length;
  // the one right in front of you
  const ahead = you ? entries.filter((e) => e.score > you.score).at(-1) : undefined;

  return (
    <div className={`full-screen lb-screen bd-screen is-${hallOf(shown)}`}>
      <SkyBackdrop night stars={56} clouds={false} />
      <i className="mo-shoot s1" aria-hidden />
      <i className="mo-shoot s2" aria-hidden />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">Leaderboard</h1>
        <Btn round variant="mint" icon={<BrushIcon />} sound={null} onClick={decorate} ariaLabel="Decorate my podium" />
      </header>

      <div className="bd-halls" role="tablist">
        {HALLS.map((h) => (
          <button key={h.id} role="tab" aria-selected={hall === h.id} className={`bd-hall h-${h.id} ${hall === h.id ? 'on' : ''}`} onClick={() => go(LISTS[h.id][0].id)}>
            {h.icon}
            <span>{h.label}</span>
          </button>
        ))}
      </div>
      {hall !== 'moon' && (
        <div className="bd-lists chip-tabs">
          {LISTS[hall].map((l) => (
            <button key={l.id} className={filter === l.id ? 'on' : ''} onClick={() => go(l.id)}>
              {l.label}
            </button>
          ))}
        </div>
      )}
      {leaderboard.mode === 'offline' && (
        <div className="lb-note">
          <InfoIcon />
          <span>
            <b>Opening soon!</b> Until then you only see yourself. Everything you do is kept on this device.
          </span>
        </div>
      )}

      <div className="lb-scroll bd-scroll hidden-scroll">
        {error && (
          <div className="lb-error">
            <p>The leaderboard could not be loaded. Is your internet on?</p>
            <Btn variant="lav" onClick={() => setTries((n) => n + 1)}>
              Try again
            </Btn>
          </div>
        )}
        {!data && !error && (
          <div className="bd-wait">
            <DudleyMoon full={3000} size={110} glow />
            <span>Loading…</span>
          </div>
        )}
        {!error && data && !entries.length && <div className="lb-loading">Nobody is on this list yet. Be the first!</div>}
        {!error && entries.length > 0 && (
          <>
            <div className={`podium bd-podium n${top.length}`} key={hallOf(shown)}>
              <Backdrop hall={hallOf(shown)} winner={top[0]} game={shown === 'moon' || shown === 'all' ? null : shown} />
              <LiveCats looks={top.map((e) => ({ skin: e.skin, accessories: e.accessories }))} order={JUMP_IN.slice(-top.length)} />
              <Glitter n={12} />
              <span className="podium-crown">
                <CrownIcon />
              </span>
              {[1, 0, 2].map((i) => (top[i] ? <Spot key={top[i].id} e={top[i]} place={(i + 1) as 1 | 2 | 3} filter={shown} onOpen={open} onDecorate={decorate} /> : <div key={i} className="podium-spot is-empty" />))}
            </div>
            <p className="bd-what">
              {ABOUT[hallOf(shown)]} {shown !== 'moon' && (shown === 'all' ? 'all games' : GAMES[shown].name)}
            </p>
            <ol className="lb-list">
              {entries.slice(3).map((e, i) => (
                <Row key={e.id} e={e} filter={shown} onOpen={open} at={i} />
              ))}
            </ol>
          </>
        )}
      </div>

      {!error && you && shown === 'moon' && <MyMoon e={you} ahead={ahead} />}
      {!error && you && shown !== 'moon' && (
        <div className={`lb-you ${youVisible ? '' : 'is-outside'}`}>
          <Row e={you} filter={shown} onOpen={open} />
        </div>
      )}
    </div>
  );
}

/** what hangs behind the winner: their moon, a cup in the lights, or a falling star */
function Backdrop({ hall, winner, game }: { hall: Hall; winner?: RankedEntry; game: GameId | null }) {
  return (
    <div className="bd-back" aria-hidden>
      <i className="bd-beam b1" />
      <i className="bd-beam b2" />
      <i className="bd-beam b3" />
      <i className="bd-rays" />
      {hall === 'moon' && <DudleyMoon full={winner?.full ?? 0} size={252} glow className="bd-moon" />}
      {hall === 'trophies' && <TrophyIcon size={236} className="bd-cup" />}
      {hall === 'runs' && <StarIcon size={230} className="bd-star" />}
      {game && <i className="bd-tint" style={{ background: `radial-gradient(closest-side, ${GAME_LOOK[game].dot}, transparent)` }} />}
      <svg className="bd-clouds" viewBox="0 0 400 90" preserveAspectRatio="none">
        <path d="M0 90V52C22 30 54 30 72 46C88 18 134 16 152 42C172 24 216 22 236 44C254 18 304 18 322 46C342 32 376 32 400 54V90Z" />
        <path d="M0 90V68C26 52 58 54 78 66C104 46 142 48 162 66C188 50 224 50 246 66C268 48 310 50 330 66C350 56 380 56 400 70V90Z" />
      </svg>
    </div>
  );
}

const unitOf = (filter: BoardFilter) => (byHighScore(filter) ? <StarIcon /> : <TrophyIcon />);

function Spot({ e, place, filter, onOpen, onDecorate }: { e: RankedEntry; place: 1 | 2 | 3; filter: BoardFilter; onOpen: (e: RankedEntry) => void; onDecorate: () => void }) {
  return (
    <div className={`podium-spot p${place} ${e.isYou ? 'is-you' : ''}`}>
      <button className="podium-open" onClick={() => onOpen(e)} aria-label={`Open the profile of ${e.name}`} />
      <div className="podium-cat" data-cat={place - 1}>
        <CatAvatar look={{ skin: e.skin, accessories: e.accessories }} kind="full" size={place === 1 ? 126 : 96} rarity={SKIN_MAP[e.skin]?.rarity ?? 'common'} ring={false} />
      </div>
      <PodiumBlock
        place={place}
        score={e.score}
        points={byHighScore(filter)}
        value={filter === 'moon' ? <MoonValue full={e.full} /> : undefined}
        sub={filter !== 'moon' && filter !== 'all' && isLevelGame(filter) ? `/${formatNumber(GAME_MAX_TROPHIES(filter))}` : undefined}
        stickers={e.podium}
      />
      <div className="podium-name bd-name">
        <b>
          <RankName rank={e.step} sign={0}>
            {e.name}
          </RankName>
        </b>
        {e.isYou && <span className="you-tag">YOU</span>}
        {filter === 'moon' && (
          <span className="bd-title" style={{ ['--c' as string]: rankColors(e.step)[1], ['--d' as string]: rankColors(e.step)[2] }}>
            <RankEmblem rank={e.step} size={24} />
            {RANKS[e.step].replace('Dream ', '')}
          </span>
        )}
      </div>
      {e.isYou && (
        <button className="podium-edit" onClick={onDecorate}>
          <BrushIcon /> Decorate
        </button>
      )}
    </div>
  );
}

function Row({ e, filter, onOpen, at = 99 }: { e: RankedEntry; filter: BoardFilter; onOpen: (e: RankedEntry) => void; /** the first ones come in one by one */ at?: number }) {
  const [, c, d] = rankColors(e.step);
  return (
    <li className={`lb-row bd-row ${e.isYou ? 'is-you' : ''} ${at < 10 ? 'comes-in' : ''}`} style={{ ['--c' as string]: c, ['--d' as string]: d, ...(at < 10 ? { ['--at' as string]: at } : {}) }}>
      <button className="lb-open" onClick={() => onOpen(e)} aria-label={`Open the profile of ${e.name}`} />
      <span className="lb-rank">{e.score > 0 ? e.rank : '–'}</span>
      <CatAvatar look={{ skin: e.skin, accessories: e.accessories }} size={48} rarity={SKIN_MAP[e.skin]?.rarity ?? 'common'} />
      <span className="lb-who">
        <b>
          <RankName rank={e.step} sign={24}>
            {e.name}
          </RankName>
          {e.isYou && <span className="you-tag">YOU</span>}
          {filter !== 'moon' && e.podium.length > 0 && (
            <span className="lb-minis" aria-hidden>
              {e.podium.slice(-2).map((p, i) => (
                <Sticker key={i} id={p.s} size={21} style={{ transform: `rotate(${Math.max(-18, Math.min(18, p.r))}deg)` }} />
              ))}
            </span>
          )}
        </b>
        {filter === 'moon' ? (
          <MoonBar full={e.full} rank={e.step} />
        ) : (
          <small>
            {filter === 'all' ? (
              <span className="lb-split" aria-label={[`Story ${storyTrophies(e)}`, ...GAME_IDS.map((g) => `${GAMES[g].short} ${e.trophies[g]}`)].join(', ')}>
                {storyTrophies(e) > 0 && <i style={{ flexGrow: storyTrophies(e), background: STORY_DOT }} />}
                {e.score > 0 ? GAME_IDS.filter((g) => e.trophies[g] > 0).map((g) => <i key={g} style={{ flexGrow: e.trophies[g], background: GAME_LOOK[g].dot }} />) : 'Just started'}
              </span>
            ) : isLevelGame(filter) ? (
              `${e.completed[filter]}/${levelCount(filter)} levels`
            ) : (
              `${formatNumber(e.trophies[filter])} ${e.trophies[filter] === 1 ? 'trophy' : 'trophies'}`
            )}
          </small>
        )}
      </span>
      <span className="lb-score bd-score">
        {filter === 'moon' ? (
          <MoonPct full={e.full} />
        ) : (
          <>
            {unitOf(filter)} {formatNumber(e.score)}
          </>
        )}
      </span>
      <i className="lb-more" aria-hidden />
    </li>
  );
}

/** Always in sight: how full your own moon is, who is right in front of you, and what comes next. */
function MyMoon({ e, ahead }: { e: RankedEntry; ahead?: RankedEntry }) {
  const push = useNav((s) => s.push);
  const next = MOON_STEPS[e.step];
  const [l, c, d] = rankColors(e.step);
  const gap = ahead ? Math.max(1, ahead.full - e.full + 1) : 0;
  return (
    <button
      className="bd-me"
      style={{ ['--l' as string]: l, ['--c' as string]: c, ['--d' as string]: d }}
      onClick={() => {
        sfx('open');
        haptic('soft');
        push({ kind: 'moon' });
      }}
      aria-label={`You are number ${e.rank} with ${pct(e.full, 2)}. Open your completion`}
    >
      <DudleyMoon full={e.full} size={66} glow />
      <span className="bm-text">
        <span className="bm-line">
          <em>{e.full > 0 ? `#${e.rank}` : '–'}</em>
          <MoonPct full={e.full} digits={2} />
          <span className="bm-rank">
            <RankEmblem rank={e.step} size={20} />
            {RANKS[e.step].replace('Dream ', '')}
          </span>
        </span>
        <MoonBar full={e.full} rank={e.step} />
        <small>
          {ahead ? (
            <>
              <b>+{(gap / 100).toFixed(2)}%</b> to pass {ahead.name}
            </>
          ) : e.full >= 10000 ? (
            'The moon is full. Sweet dreams!'
          ) : e.rank === 1 && e.full > 0 ? (
            'Nobody has a fuller moon than you!'
          ) : (
            'See what makes your moon fuller'
          )}
        </small>
      </span>
      {next && (
        <span className="mc-prize" aria-hidden>
          <i className="mc-rays" style={{ ['--c' as string]: next.colors[1] }} />
          <RewardArt reward={next.prize} size={60} />
          <em>at {next.at}%</em>
        </span>
      )}
    </button>
  );
}
