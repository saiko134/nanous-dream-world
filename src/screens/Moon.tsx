/**
 * The way to 100%. Dudley's moon hangs over his house and fills up; below it
 * the five ranks with what they bring, and everything that still makes it
 * fuller. Every card takes you straight to the place where that happens.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { TAB, useNav } from '../app/nav';
import { ACCESSORY_MAP, SKIN_MAP } from '../config/cosmetics';
import { FURN_MAP, WISHES } from '../config/furniture';
import { GAMES, LEVEL_GAMES, isLevelGame, type GameId } from '../config/games';
import { MOON_STEPS, RANKS, WEIGHT, openedFlag, rankColors, type MoonStep, type PartId } from '../config/moon';
import { storyOpen } from '../core/campaign';
import { haptic, sfx } from '../core/feedback';
import { goalsOf, tally } from '../core/goals';
import { OF, partText, partWorth, pct, useMoon, useRank, type MoonPart } from '../core/moon';
import { nextLevelIndex, useGame } from '../core/store';
import { formatNumber } from '../core/util';
import { Btn, CatAvatar, RarityChip } from '../ui/components';
import { GAME_LOOK } from '../ui/gameLook';
import { HomePic } from '../ui/home';
import { BackIcon, CheckIcon, CoinIcon, HangerIcon, HeartIcon, LockIcon, PodiumIcon, SparkleIcon, TabHomeIcon } from '../ui/icons';
import { GameLogo, SkyBackdrop } from '../ui/Logo';
import { DudleyMoon, MoonPct, RankEmblem } from '../ui/moon';
import { STORY_DOT, TowerArt } from '../ui/storyArt';

const isGame = (id: PartId): id is GameId => id in GAMES;
const PART_LOOK: Record<'story' | 'friend' | 'house' | 'wishes' | 'things', { name: string; icon: ReactNode; dot: string }> = {
  story: { name: 'Als eerste thuis', icon: <TowerArt size={38} />, dot: STORY_DOT },
  friend: { name: 'Friendship', icon: <HeartIcon size={34} />, dot: '#ff7da6' },
  house: { name: "Dudley's house", icon: <TabHomeIcon size={34} />, dot: '#ffb547' },
  wishes: { name: 'Wishes and plushies', icon: <SparkleIcon size={34} />, dot: '#8fd0ff' },
  things: { name: 'Collection', icon: <HangerIcon size={34} />, dot: '#c08bff' },
};
const nameOf = (id: PartId) => (isGame(id) ? GAMES[id].name : PART_LOOK[id].name);
const dotOf = (id: PartId) => (isGame(id) ? GAME_LOOK[id].dot : PART_LOOK[id].dot);

/** to the place where this part gets fuller */
function useGo() {
  const { push, closeAll, startGame, goHome, setTab } = useNav.getState();
  return (id: PartId, level?: number) => {
    sfx('select');
    haptic('soft');
    if (id === 'story') {
      const s = useGame.getState();
      closeAll();
      // (who may not play it yet sees the lighthouse on the front page)
      if (storyOpen(s.records, s.camp)) push({ kind: 'campaign' });
      else setTab(TAB.play);
      return;
    }
    if (isGame(id)) {
      if (level !== undefined || !isLevelGame(id)) {
        closeAll();
        return startGame(id, level ?? 0);
      }
      return push({ kind: 'levels', game: id });
    }
    if (id === 'wishes' && useGame.getState().home.wishes.length >= WISHES.length) return push({ kind: 'plushes' });
    closeAll();
    if (id === 'things') setTab(TAB.locker);
    else goHome();
  };
}

export function MoonScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const moon = useMoon();
  const rank = useRank();
  const [c1, c2, c3] = rankColors(rank);
  const next = MOON_STEPS[rank];
  const games = moon.parts.filter((p) => isGame(p.id) || p.id === 'story');
  const rest = moon.parts.filter((p) => !isGame(p.id) && p.id !== 'story');
  return (
    <div className="full-screen mo-screen" style={{ ['--l' as string]: c1, ['--c' as string]: c2, ['--d' as string]: c3 }}>
      <SkyBackdrop night stars={64} clouds={false} />
      <i className="mo-shoot s1" aria-hidden />
      <i className="mo-shoot s2" aria-hidden />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">Completion</h1>
        <Btn round variant="lav" icon={<PodiumIcon />} sound="leaderboard" onClick={() => push({ kind: 'leaderboard' })} ariaLabel="Leaderboard" />
      </header>
      <div className="mo-scroll hidden-scroll">
        <section className="mo-hero">
          <i className="mo-halo" aria-hidden />
          <DudleyMoon full={moon.full} size={212} glow className="mo-moon" />
          <Puff className="k3" />
          <Puff className="k1" />
          <Puff className="k2" />
          <div className="mo-big t-stroke">
            <MoonPct full={moon.full} digits={2} />
          </div>
          <div className="mo-title">
            <RankEmblem rank={rank} size={40} />
            <b className="t-stroke-s">{RANKS[rank]}</b>
          </div>
          <p className="mo-line">{next ? <NextLine full={moon.full} step={next} /> : 'The moon is full. Everything there is to dream, you have dreamt.'}</p>
        </section>

        <Prizes full={moon.full} rank={rank} />

        <Ideas parts={moon.parts} />

        <h2 className="mo-h">
          <span>The story and the games</span>
          <em>{pct((games.reduce((n, p) => n + WEIGHT[p.id] * p.part, 0) / games.reduce((n, p) => n + WEIGHT[p.id], 0)) * 10000, 1)}</em>
        </h2>
        <div className="mo-parts">
          {games.map((p) => (
            <Part key={p.id} p={p} />
          ))}
        </div>
        <h2 className="mo-h">
          <span>Dudley and your collection</span>
          <em>{pct((rest.reduce((n, p) => n + WEIGHT[p.id] * p.part, 0) / rest.reduce((n, p) => n + WEIGHT[p.id], 0)) * 10000, 1)}</em>
        </h2>
        <div className="mo-parts">
          {rest.map((p) => (
            <Part key={p.id} p={p} />
          ))}
        </div>
        <p className="mo-small">Nothing that counts here can run out: things from a pass or a season are never needed, but they do count for your collection. Your place on the leaderboard and the shop are not part of it. A rank you have reached stays yours.</p>
      </div>
    </div>
  );
}

/** a soft cloud in front of the moon */
const Puff = ({ className }: { className: string }) => (
  <svg className={`mo-cloud ${className}`} viewBox="0 0 200 84" aria-hidden>
    <g fill="#d9c8f7">
      <circle cx="44" cy="54" r="26" />
      <circle cx="150" cy="56" r="25" />
      <rect x="18" y="50" width="164" height="32" rx="16" />
    </g>
    <g fill="#fff">
      <circle cx="46" cy="50" r="24" />
      <circle cx="84" cy="34" r="33" />
      <circle cx="124" cy="42" r="28" />
      <circle cx="152" cy="53" r="22" />
      <rect x="22" y="48" width="156" height="27" rx="13.500" />
    </g>
  </svg>
);

function NextLine({ full, step }: { full: number; step: MoonStep }) {
  return (
    <>
      <b>{(Math.max(1, step.at * 100 - full) / 100).toFixed(2)}%</b> to go until you are a <b style={{ color: step.colors[0] }}>{step.title}</b>
    </>
  );
}

/* ---------------- the five ranks and what they bring ---------------- */

const prizeName = (s: MoonStep) => (s.prize.kind === 'skin' ? SKIN_MAP[s.prize.id].name : ACCESSORY_MAP[s.prize.id].name);
const prizeLook = (s: MoonStep) => (s.prize.kind === 'skin' ? { skin: s.prize.id } : { skin: 'original' as const, accessories: { [ACCESSORY_MAP[s.prize.id].slot]: s.prize.id } });
const prizeRarity = (s: MoonStep) => (s.prize.kind === 'skin' ? SKIN_MAP[s.prize.id].rarity : ACCESSORY_MAP[s.prize.id].rarity);

function Prizes({ full, rank }: { full: number; rank: number }) {
  const push = useNav((s) => s.push);
  const flags = useGame((s) => s.flags);
  const wait = MOON_STEPS.findIndex((s, i) => i < rank && !flags[openedFlag(s.at)]);
  const [pick, setPick] = useState(wait >= 0 ? wait : Math.min(4, rank));
  const s = MOON_STEPS[pick];
  const reached = rank > pick;
  const opened = !!flags[openedFlag(s.at)];
  return (
    <section className="mo-prizes" style={{ ['--l' as string]: s.colors[0], ['--c' as string]: s.colors[1], ['--d' as string]: s.colors[2], ['--n' as string]: s.colors[3] }}>
      <div className="mo-stops" role="tablist" aria-label="Ranks">
        <span className="mo-road" aria-hidden>
          <i style={{ width: `${Math.max(0, Math.min(100, ((full / 100 - 20) / 80) * 100))}%` }} />
        </span>
        {MOON_STEPS.map((x, i) => (
          <button
            key={x.at}
            role="tab"
            aria-selected={pick === i}
            className={`mo-stop ${pick === i ? 'is-picked' : ''} ${rank > i ? 'on' : ''} ${i === wait ? 'is-ready' : ''}`}
            style={{ ['--c' as string]: x.colors[1], ['--d' as string]: x.colors[2] }}
            onClick={() => {
              sfx('tab', { pitch: 0.85 + i * 0.12 });
              haptic('light');
              setPick(i);
            }}
            aria-label={`${x.title}, ${x.at}%`}
          >
            <span>
              <RankEmblem rank={i + 1} size={pick === i ? 50 : 40} off={rank <= i && pick !== i} />
            </span>
            <em>{x.at}%</em>
          </button>
        ))}
      </div>
      <div className="mo-prize" key={pick}>
        <i className="mo-rays" aria-hidden />
        <span className="mo-cat">
          <CatAvatar look={prizeLook(s)} kind="full" size={156} ring={false} first />
        </span>
        <div className="mo-what">
          <b className="mo-rank t-stroke-s">{s.title}</b>
          <span className="mo-gets">
            <span className="mo-get is-top">
              <RarityChip rarity={prizeRarity(s)} />
              <b>{prizeName(s)}</b>
            </span>
            <span className="mo-get">
              <HomePic k={`decor|${s.decor}`} size={42} />
              <b>{FURN_MAP[s.decor].name}</b>
            </span>
            <span className="mo-get">
              <CoinIcon size={30} />
              <b>{formatNumber(s.coins)} coins</b>
            </span>
          </span>
        </div>
        {reached && !opened ? (
          <Btn variant="gold" shine block sound="whoosh" onClick={() => push({ kind: 'moonrise' })}>
            OPEN YOUR REWARD
          </Btn>
        ) : opened ? (
          <span className="mo-state is-got">
            <CheckIcon /> Yours
          </span>
        ) : (
          <span className="mo-state">
            <LockIcon /> {s.at === 100 ? 'When the moon is full' : `At ${s.at}% completion`}
          </span>
        )}
      </div>
    </section>
  );
}

/* ---------------- what to do now ---------------- */

interface Idea {
  id: PartId;
  title: string;
  text: string;
  /** in percent of the whole */
  gain: number;
  level?: number;
}
const star = (id: PartId) => WEIGHT[id] / OF[id];

function Ideas({ parts }: { parts: MoonPart[] }) {
  const save = useGame();
  const go = useGo();
  const { records, flags, camp } = save;
  const ideas = useMemo((): Idea[] => {
    const left = Object.fromEntries(parts.map((p) => [p.id, p.left])) as Record<PartId, number>;
    const levels: Idea[] = [];
    const hidden: Idea[] = [];
    for (const g of LEVEL_GAMES) {
      const t = tally({ records, flags }, g);
      const open = t.levels.indexOf('open');
      if (open >= 0) {
        const n = nextLevelIndex(save, g);
        levels.push({ id: g, title: `Level ${n + 1}`, text: GAMES[g].name, gain: 3 * star(g), level: n });
      }
      if (t.missing.length) hidden.push({ id: g, title: `${t.missing.length} ${t.missing.length === 1 ? 'level hides' : 'levels hide'} a star`, text: GAMES[g].name, gain: t.missing.reduce((n, i) => n + goalsOf({ records, flags }, g, i).filter((x) => !x.got).length, 0) * star(g) });
    }
    levels.sort((a, b) => left[b.id] - left[a.id]);
    hidden.sort((a, b) => b.gain - a.gain);
    const other = (['wishes', 'things', 'friend', 'house'] as const)
      .filter((id) => left[id] > 0)
      .sort((a, b) => left[b] / WEIGHT[b] - left[a] / WEIGHT[a])
      .map((id): Idea => ({ id, ...{ wishes: { title: 'Grant a wish', text: 'for his house', gain: star('wishes') }, things: { title: 'Find something new', text: 'to wear or to stick', gain: star('things') }, friend: { title: 'Take care of Dudley', text: 'every 100 hearts', gain: 100 * star('friend') }, house: { title: 'Decorate his house', text: 'every 100 cosy points', gain: 100 * star('house') } }[id] }));
    const runs = parts.filter((p) => isGame(p.id) && !isLevelGame(p.id) && p.left > 0).sort((a, b) => b.left - a.left).map((p): Idea => ({ id: p.id, title: '100 trophies', text: nameOf(p.id), gain: 100 * star(p.id) }));
    const next: Idea[] = left.story > 0 && storyOpen(records, camp) ? [{ id: 'story', title: `Missie ${camp.done + 1}`, text: 'Als eerste thuis', gain: star('story') }] : [];
    return [...next, levels[0], hidden[0] ?? runs[0] ?? levels[1], other[0] ?? runs[1]].filter(Boolean).slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parts, records, flags, camp]);
  if (!ideas.length) return null;
  return (
    <>
      <h2 className="mo-h">
        <span>A little fuller tonight</span>
      </h2>
      <div className="mo-ideas">
        {ideas.map((x) => (
          <button key={x.id + x.title} className="mo-idea" style={{ ['--dot' as string]: dotOf(x.id) }} onClick={() => go(x.id, x.level)}>
            <em>+{x.gain < 0.1 ? x.gain.toFixed(2) : x.gain.toFixed(x.gain < 1 ? 2 : 1)}%</em>
            <b>{x.title}</b>
            <small>{x.text}</small>
          </button>
        ))}
      </div>
    </>
  );
}

/* ---------------- one part of the moon ---------------- */

function Part({ p }: { p: MoonPart }) {
  const go = useGo();
  const done = p.have >= p.of;
  return (
    <button className={`mo-part ${done ? 'is-done' : ''}`} style={{ ['--dot' as string]: dotOf(p.id) }} onClick={() => go(p.id)} aria-label={`${nameOf(p.id)}: ${partText(p)}`}>
      <span className="mo-ring" aria-hidden>
        <svg viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="27" />
          <circle className="on" cx="32" cy="32" r="27" pathLength={100} strokeDasharray={`${p.have ? Math.max(1.5, p.part * 100) : 0} 100`} />
        </svg>
        <span>{done ? <CheckIcon size={30} /> : <MoonPct full={Math.floor(p.part * 10000)} digits={0} />}</span>
      </span>
      <span className="mo-ptext">
        {isGame(p.id) ? <GameLogo game={p.id} width={104} /> : <b>{nameOf(p.id)}</b>}
        <small>{partText(p)}</small>
        <small className="mo-worth">{done ? `${+WEIGHT[p.id].toFixed(2)}% of the moon is yours` : partWorth(p.id)}</small>
      </span>
      <span className="mo-left">
        {done ? (
          <b>Full</b>
        ) : (
          <>
            <b>+{(p.left / 100).toFixed(p.left < 1000 ? 2 : 1)}%</b>
            <small>to get</small>
          </>
        )}
      </span>
    </button>
  );
}
