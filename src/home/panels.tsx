/** The sheets of Duddley's house: today's list, friendship, presents, and decorating. */
import { useEffect, useState } from 'react';

import { ACCESSORY_MAP } from '../config/cosmetics';
import { HOUSE_MAP, fromOf, type HousePrize } from '../config/furniture';
import {
  CARE_TASKS,
  DAY_GIFT,
  FOOD_MAP,
  FRIEND_TOP,
  STAMPS,
  STAMP_COINS,
  STAMP_PRIZES,
  TOYS,
  craveGame,
  friendReward,
  friendTitle,
  heartsFor,
  type FoodId,
  type FriendReward,
  type RoomId,
} from '../config/home';
import { GAMES, type GameId } from '../config/games';
import { friendship, openGift, openLevel, waitingLevel, type HomeState } from '../core/care';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { formatNumber } from '../core/util';
import { Btn, Modal, burstAt } from '../ui/components';
import { confetti } from '../ui/confetti';
import { CheckIcon, CoinIcon, HeartIcon, PlayIcon } from '../ui/icons';
import { FoodPic, HomePic } from '../ui/home';
import { GameLogo } from '../ui/Logo';
import { ItemArt } from '../ui/road';
import { BallIcon, BossIcon, BubblesIcon, CartonIcon, DotIcon, FeatherIcon, FlowerIcon, GiftIcon, MouseIcon, PawIcon, TreeHouseIcon } from './icons';

export type Won = FriendReward | HousePrize;
export interface Prize {
  title: string;
  sub: string;
  list: Won[];
}

const TOY_ART = { ball: BallIcon, feather: FeatherIcon, laser: DotIcon, box: CartonIcon, bubbles: BubblesIcon, mouse: MouseIcon, boss: BossIcon };

export function RewardPic({ r, size }: { r: Won; size: number }) {
  if (r.kind === 'room') return r.id === 'tree' ? <TreeHouseIcon size={size} /> : <FlowerIcon size={size} />;
  if (r.kind === 'coins') return <CoinIcon size={size} />;
  if (r.kind === 'food') return <FoodPic id={r.id} size={size} />;
  if (r.kind === 'wear') return <ItemArt item={{ kind: 'accessory', id: r.id }} size={size} />;
  if (r.kind === 'decor') return <HomePic k={`decor|${r.id}`} size={size} />;
  const Toy = TOY_ART[r.id];
  return <Toy size={size} />;
}
export const rewardName = (r: Won) =>
  r.kind === 'room'
    ? r.id === 'tree'
      ? 'The tree house'
      : 'The garden'
    : r.kind === 'coins'
      ? `${formatNumber(r.amount)} coins`
      : r.kind === 'food'
        ? `${r.n > 1 ? `${r.n}× ` : ''}${FOOD_MAP[r.id].name}`
        : r.kind === 'wear'
          ? ACCESSORY_MAP[r.id].name
          : r.kind === 'decor'
            ? HOUSE_MAP[r.id].name
            : TOYS.find((t) => t.id === r.id)!.name;

/* ---------------- something won ---------------- */

export function Reward({ prize, onClose, onPlace }: { prize: Prize; onClose: () => void; onPlace: (id: string, room: RoomId | null) => void }) {
  const decor = prize.list.find((r) => r.kind === 'decor');
  const room = prize.list.find((r) => r.kind === 'room');
  useEffect(() => {
    sfx('homeGift');
    haptic('success');
    confetti(34);
  }, []);
  return (
    <div className="hm-reward" role="dialog" aria-modal="true" aria-label={prize.title}>
      <i className="hm-rays" />
      <small>{prize.sub}</small>
      <h2 className="t-stroke">{prize.title}</h2>
      <div className={`hm-prizes n${prize.list.length}`}>
        {prize.list.map((r, i) => (
          <span key={i} style={{ animationDelay: `${180 + i * 170}ms` }}>
            <RewardPic r={r} size={prize.list.length > 1 ? 92 : 132} />
            <b>{rewardName(r)}</b>
          </span>
        ))}
      </div>
      <div className="hm-ractions">
        {decor && (
          <Btn variant="gold" size="l" shine sound={null} onClick={() => onPlace(decor.id, null)}>
            PUT IT IN PLACE
          </Btn>
        )}
        {room && (
          <Btn variant="gold" size="l" shine sound={null} onClick={() => onPlace('', room.id)}>
            GO AND LOOK
          </Btn>
        )}
        <Btn variant={decor || room ? 'cream' : 'gold'} size={decor || room ? 'm' : 'l'} shine={!decor && !room} sound="close" onClick={onClose}>
          {decor || room ? 'Later' : 'LOVELY!'}
        </Btn>
      </div>
    </div>
  );
}

/* ---------------- every day ---------------- */

export function StampCard({ home }: { home: HomeState }) {
  const next = STAMP_PRIZES.find((x) => !home.owned.includes(x));
  return (
    <div className="hm-card">
      <div className="hm-stamps">
        {Array.from({ length: STAMPS }, (_, i) => (
          <i key={i} className={i < home.stamps ? 'on' : ''}>
            <PawIcon size={30} />
          </i>
        ))}
      </div>
      <div className="hm-cardprize">
        {next ? <HomePic k={`decor|${next}`} size={64} /> : <CoinIcon size={44} />}
        <span>
          <small>Full card</small>
          <b>{next ? HOUSE_MAP[next].name : `${STAMP_COINS} coins`}</b>
        </span>
      </div>
      <p>One paw print for every daily present. Missed a day? Your card just waits for you.</p>
    </div>
  );
}

export function TodaySheet({ home, onClose, onRoom }: { home: HomeState; onClose: () => void; onRoom: (r: RoomId | null) => void }) {
  return (
    <Modal title="Today with Duddley" onClose={onClose} className="hm-sheet">
      <ul className="hm-tasks">
        {CARE_TASKS.map((t) => {
          const done = home.done.includes(t.id);
          return (
            <li key={t.id}>
              <button
                className={done ? 'done' : ''}
                disabled={done}
                onClick={() => {
                  sfx('tap');
                  onRoom(t.room);
                }}
              >
                <i>{done && <CheckIcon size={22} />}</i>
                <span>{t.text}</span>
                {!done && <em>GO</em>}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="hm-daygift">
        <GiftIcon size={46} />
        <span>
          <b>{home.gift ? 'Opened today. See you tomorrow!' : `${home.done.length} of ${CARE_TASKS.length} done`}</b>
          <small>
            Present: {DAY_GIFT.coins} coins, a {FOOD_MAP[DAY_GIFT.food].name} and a paw print
          </small>
        </span>
      </div>
      <StampCard home={home} />
    </Modal>
  );
}

/** the present itself: three taps and the ribbon gives way */
export function GiftSheet({ onClose, onOpened }: { onClose: () => void; onOpened: (p: Prize) => void }) {
  const tend = useGame((s) => s.tend);
  const [taps, setTaps] = useState(0);
  const tap = (el: Element) => {
    const n = taps + 1;
    setTaps(n);
    haptic(n < 3 ? 'medium' : 'success');
    burstAt(el, 6 + n * 5, 70 + n * 20);
    if (n < 3) {
      sfx('boxShake');
      return;
    }
    const got = tend((h) => {
      const r = openGift(h);
      return r && { ...r, coins: r.gift.coins };
    });
    if (!got) return onClose();
    const { gift } = got;
    const list: Won[] = [
      { kind: 'coins', amount: gift.coins },
      { kind: 'food', id: gift.food, n: 1 },
    ];
    if (gift.prize?.kind === 'decor') list.unshift({ kind: 'decor', id: gift.prize.id });
    setTimeout(() => onOpened({ title: gift.prize ? 'Your card is full!' : 'For a day of good care', sub: 'From Duddley, with love', list }), 380);
  };
  return (
    <div className="hm-reward hm-giftbox" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <i className="hm-rays" />
      <small>Everything on today's list is done</small>
      <h2 className="t-stroke">A present for you!</h2>
      <button className={`hm-gift t${taps}`} key={taps} onClick={(e) => tap(e.currentTarget)} aria-label="Open the present">
        <GiftIcon size={170} />
      </button>
      <p>{taps ? (taps > 2 ? '' : 'Once more…') : 'Tap to open it'}</p>
    </div>
  );
}

/* ---------------- the ladder of presents ---------------- */

/** great presents: on every tenth level, and everything that is really something */
const isGreat = (l: number, list: Won[]) => l % 10 === 0 || list.some((r) => r.kind === 'room' || r.kind === 'wear' || r.kind === 'toy');
const wordFor = (r: Won) =>
  r.kind === 'toy' ? 'A new toy' : r.kind === 'wear' ? 'To wear' : r.kind === 'room' ? 'A new room' : r.kind === 'decor' && /~/.test(r.id) ? 'Special edition' : r.kind === 'decor' ? 'Only here' : '';

/** All levels that are still to come, each with its present. */
export function Ladder({ from, top, open, waiting, list, need }: { from: number; top: number; open: number; waiting: number; list: (l: number) => Won[]; need: (l: number) => string }) {
  const [n, setN] = useState(12);
  const all = Math.max(0, top - from + 1);
  const next = Array.from({ length: Math.min(n, all) }, (_, i) => from + i);
  // what everybody wants to see: the next great one, when it is not in the list yet
  const great = Array.from({ length: all }, (_, i) => from + i).find((l) => l % 10 === 0 && l >= from + 3);
  const row = (l: number, key: string) => {
    const prizes = list(l);
    const main = prizes.find((r) => r.kind !== 'coins') ?? prizes[0];
    const more = prizes.filter((r) => r !== main);
    const word = wordFor(main);
    return (
      <li key={key} className={`${l === waiting ? 'on' : ''} ${isGreat(l, prizes) ? 'is-great' : ''} ${l <= open ? 'is-open' : ''}`}>
        <b>{l}</b>
        <RewardPic r={main} size={isGreat(l, prizes) ? 62 : 48} />
        <span>
          {rewardName(main)}
          <small>
            {word && <em>{word}</em>}
            {more.map((r) => `+ ${rewardName(r)}`).join(' ')}
          </small>
          <small>{l <= open ? 'Ready to open!' : need(l)}</small>
        </span>
      </li>
    );
  };
  return (
    <>
      {great && (
        <ol className="hm-levels hm-goal" aria-label="The next great present">
          <h3>Look what is coming</h3>
          {row(great, 'great')}
        </ol>
      )}
      <ol className="hm-levels">{next.map((l) => row(l, String(l)))}</ol>
      {n < all && (
        <button
          className="hm-morelevels"
          onClick={() => {
            sfx('tap');
            setN(n + 12);
          }}
        >
          Show more levels
        </button>
      )}
      {all === 0 && <p className="hm-alldone">You opened every present on this ladder. What a friend you are!</p>}
    </>
  );
}

/* ---------------- friendship ---------------- */

/** hearts between now and a level */
function heartsLeft(hearts: number, level: number) {
  let n = -hearts;
  for (let l = 1; l < level; l++) n += heartsFor(l);
  return Math.max(0, n);
}

export function FriendSheet({ home, onClose, onOpened }: { home: HomeState; onClose: () => void; onOpened: (p: Prize) => void }) {
  const tend = useGame((s) => s.tend);
  const f = friendship(home.hearts);
  const waiting = waitingLevel(home);
  const first = waiting || f.level + 1;
  const open = () => {
    const got = tend((h) => openLevel(h));
    if (got) onOpened({ title: `Friendship level ${got.level}`, sub: friendTitle(got.level), list: got.prizes });
  };
  return (
    <Modal title={friendTitle(f.level)} onClose={onClose} className="hm-sheet hm-fsheet">
      <div className="hm-fhead">
        <span className="hm-heart">
          <HeartIcon size={78} />
          <b>{f.level}</b>
        </span>
        <span className="hm-grow">
          <span className="hm-bar">
            <i style={{ width: `${Math.max(3, (f.into / f.need) * 100)}%` }} />
          </span>
          <small>
            {f.into} of {f.need} hearts to level {f.level + 1}
          </small>
          <small>You get hearts for everything that does him good.</small>
        </span>
      </div>
      {waiting > 0 && (
        <Btn variant="gold" size="l" block shine sound={null} onClick={open}>
          OPEN LEVEL {waiting}
        </Btn>
      )}
      <Ladder from={first} top={FRIEND_TOP} open={f.level} waiting={waiting} list={friendReward} need={(l) => `${formatNumber(heartsLeft(home.hearts, l))} hearts to go`} />
    </Modal>
  );
}

/* ---------------- where to win a snack ---------------- */

export function WinSheet({ id, home, onClose, onPlay }: { id: FoodId; home: HomeState; onClose: () => void; onPlay: (g: GameId) => void }) {
  const f = FOOD_MAP[id];
  const game = craveGame(id);
  return (
    <Modal title={f.name} onClose={onClose} className="hm-sheet hm-win">
      <FoodPic id={id} size={120} />
      {game ? (
        <>
          <p>
            {(home.pantry[id] ?? 0) === 0 && 'All gone! '}
            {game === 'dreamblocks' || game === 'dreamwars'
              ? `Bring it home from a good run in ${GAMES[game].name}.`
              : `Every level you finish in ${GAMES[game].name} brings a snack home. A new or perfect level brings two.`}
          </p>
          <GameLogo game={game} width={150} />
          <Btn variant="gold" size="l" block shine sound={null} icon={<PlayIcon />} onClick={() => onPlay(game)}>
            PLAY
          </Btn>
        </>
      ) : (
        <p>A treat for special days: it comes out of the daily present and with new friendship levels.</p>
      )}
    </Modal>
  );
}

/* ---------------- prizes ---------------- */

/** how to get something that is not for sale */
export function whereFrom(id: string) {
  if (STAMP_PRIZES.includes(id)) return 'On a full card of paw prints';
  return fromOf(id) ?? 'A prize';
}
