/** The sheets of Duddley's house: today's list, friendship, presents, and decorating. */
import { useEffect, useState } from 'react';
import { setWith } from '../config/album';
import { useNav } from '../app/nav';
import { CARE_TASKS, DAY_GIFT, DECOR_MAP, FOOD_MAP, ROOMS, SLOTS, STAMPS, STAMP_COINS, STAMP_PRIZES, TOYS, craveGame, decorOf, friendReward, friendTitle, heartsFor, type FoodId, type FriendReward, type RoomId } from '../config/home';
import { GAMES, type GameId } from '../config/games';
import { friendship, openGift, openLevel, waitingLevel, type HomeState } from '../core/care';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { formatNumber } from '../core/util';
import { Btn, Modal, burstAt } from '../ui/components';
import { confetti } from '../ui/confetti';
import { BackIcon, CheckIcon, CoinIcon, HeartIcon, LockIcon, PlayIcon } from '../ui/icons';
import { FoodPic, HomePic } from '../ui/home';
import { GameLogo } from '../ui/Logo';
import type { House } from './house';
import { BallIcon, CartonIcon, DotIcon, FeatherIcon, GiftIcon, PawIcon } from './icons';

export interface Prize {
  title: string;
  sub: string;
  list: FriendReward[];
}

const TOY_ART = { ball: BallIcon, feather: FeatherIcon, laser: DotIcon, box: CartonIcon };

export function RewardPic({ r, size }: { r: FriendReward; size: number }) {
  if (r.kind === 'coins') return <CoinIcon size={size} />;
  if (r.kind === 'food') return <FoodPic id={r.id} size={size} />;
  if (r.kind === 'decor') return <HomePic k={`decor|${r.id}`} size={size} />;
  const Toy = TOY_ART[r.id];
  return <Toy size={size} />;
}
export const rewardName = (r: FriendReward) =>
  r.kind === 'coins' ? `${formatNumber(r.amount)} coins` : r.kind === 'food' ? `${r.n > 1 ? `${r.n}× ` : ''}${FOOD_MAP[r.id].name}` : r.kind === 'decor' ? DECOR_MAP[r.id].name : TOYS.find((t) => t.id === r.id)!.name;

/* ---------------- something won ---------------- */

export function Reward({ prize, onClose, onPlace }: { prize: Prize; onClose: () => void; onPlace: (id: string, room: RoomId) => void }) {
  const decor = prize.list.find((r) => r.kind === 'decor');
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
          <Btn variant="gold" size="l" shine sound={null} onClick={() => onPlace(decor.id, SLOTS.find((s) => s.id === DECOR_MAP[decor.id].slot)!.room)}>
            PUT IT IN PLACE
          </Btn>
        )}
        <Btn variant={decor ? 'cream' : 'gold'} size={decor ? 'm' : 'l'} shine={!decor} sound="close" onClick={onClose}>
          {decor ? 'Later' : 'LOVELY!'}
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
          <b>{next ? DECOR_MAP[next].name : `${STAMP_COINS} coins`}</b>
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
    const list: FriendReward[] = [{ kind: 'coins', amount: gift.coins }, { kind: 'food', id: gift.food, n: 1 }];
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

/* ---------------- friendship ---------------- */

export function FriendSheet({ home, onClose, onOpened }: { home: HomeState; onClose: () => void; onOpened: (p: Prize) => void }) {
  const tend = useGame((s) => s.tend);
  const f = friendship(home.hearts);
  const waiting = waitingLevel(home);
  const first = waiting || f.level + 1;
  const open = () => {
    const got = tend((h) => {
      const r = openLevel(h);
      return r && { ...r, coins: r.reward.kind === 'coins' ? r.reward.amount : 0 };
    });
    if (got) onOpened({ title: `Friendship level ${got.level}`, sub: friendTitle(got.level), list: [got.reward] });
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
      <ol className="hm-levels">
        {Array.from({ length: 7 }, (_, i) => first + i).map((l) => {
          const r = friendReward(l);
          return (
            <li key={l} className={l === waiting ? 'on' : ''}>
              <b>{l}</b>
              <RewardPic r={r} size={46} />
              <span>
                {rewardName(r)}
                <small>{l <= f.level ? 'Ready to open' : `${formatNumber(heartsFor(l - 1))} hearts from level ${l - 1}`}</small>
              </span>
            </li>
          );
        })}
      </ol>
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
            {game === 'dreamblocks' || game === 'dreamwars' ? `Bring it home from a good run in ${GAMES[game].name}.` : `Every level you finish in ${GAMES[game].name} brings a snack home. A new or perfect level brings two.`}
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

/* ---------------- decorating ---------------- */

export function Decorate({ house, home, room, onRoom, onClose }: { house: House; home: HomeState; room: number; onRoom: (i: number) => void; onClose: () => void }) {
  const r = ROOMS[room];
  const slots = SLOTS.filter((s) => s.room === r.id);
  const [slot, setSlot] = useState(slots[0].id);
  const now = slots.some((s) => s.id === slot) ? slot : slots[0].id;
  const placed = home.placed[now];
  const [pick, setPick] = useState(placed);
  const coins = useGame((s) => s.coins);
  const buy = useGame((s) => s.buyDecor);
  const place = useGame((s) => s.placeDecor);
  const level = friendship(home.hearts).level;
  const sel = DECOR_MAP[pick]?.slot === now ? pick : placed;
  const d = DECOR_MAP[sel];
  const mine = home.owned.includes(sel);

  // the camera steps back, so walls and corners are in view as well
  useEffect(() => {
    house.frame({ y: 2.05, w: 5.1, tall: 4.7 });
    return () => house.frame();
  }, [house, room]);
  // trying on is free: whatever was not bought goes back when you look elsewhere
  useEffect(() => {
    return () => {
      const { placed: real } = useGame.getState().home;
      house.rooms.place(now, real[now]);
    };
  }, [house, now]);
  useEffect(() => {
    house.rooms.place(now, sel, true);
  }, [house, now, sel]);

  const choose = (id: string) => {
    setPick(id);
    if (home.owned.includes(id)) {
      place(id);
      sfx('itemPop');
      haptic('light');
    } else sfx('tap', { pitch: 1.1 });
  };
  const pay = (el: Element) => {
    const res = buy(sel);
    if (!res.ok) {
      sfx('error');
      return;
    }
    sfx('purchase');
    haptic('success');
    burstAt(el, 18, 100);
    house.cat.play('happy');
  };

  return (
    <div className="hm-deco">
      <div className="hm-dhead">
        <button onClick={() => onRoom(room - 1)} disabled={room === 0} aria-label="Room to the left">
          <BackIcon size={22} />
        </button>
        <b>{r.name}</b>
        <button className="flip" onClick={() => onRoom(room + 1)} disabled={room === ROOMS.length - 1} aria-label="Room to the right">
          <BackIcon size={22} />
        </button>
        <Btn variant="mint" size="s" icon={<CheckIcon />} sound="close" onClick={onClose}>
          Done
        </Btn>
      </div>
      <div className="hm-slots h-scroll">
        {slots.map((s) => (
          <button
            key={s.id}
            className={s.id === now ? 'on' : ''}
            onClick={() => {
              sfx('tap');
              setSlot(s.id);
              setPick(home.placed[s.id]);
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="hm-options h-scroll" key={now}>
        {decorOf(now).map((x) => {
          const own = home.owned.includes(x.id);
          const locked = !own && (x.price === null || (x.level ?? 1) > level);
          return (
            <button key={x.id} className={`${x.id === sel ? 'on' : ''} ${own ? 'own' : ''} ${locked ? 'locked' : ''}`} onClick={() => choose(x.id)}>
              <HomePic k={`decor|${x.id}`} size={66} />
              {own ? (
                home.placed[now] === x.id && <CheckIcon size={20} className="hm-tick" />
              ) : (
                <em>
                  {locked ? <LockIcon size={14} /> : <CoinIcon size={16} />}
                  {x.price === null ? 'Prize' : locked ? `Level ${x.level}` : x.price}
                </em>
              )}
            </button>
          );
        })}
      </div>
      <div className="hm-dfoot">
        <span className="hm-grow">
          <b>{d.name}</b>
          <small>{mine ? (sel === placed ? 'In its place' : 'Yours') : d.price === null ? whereFrom(sel) : (d.level ?? 1) > level ? `Opens at friendship level ${d.level}` : coins < d.price ? `${formatNumber(d.price - coins)} coins to go` : 'You see it in the room already'}</small>
        </span>
        {!mine && d.price !== null && (d.level ?? 1) <= level && (
          <Btn variant="gold" shine={coins >= d.price} disabled={coins < d.price} sound={null} icon={<CoinIcon />} onClick={() => pay(document.querySelector('.hm-options .on')!)}>
            {d.price}
          </Btn>
        )}
        {!mine && setWith(sel) && (
          <Btn variant="gold" size="s" sound="open" onClick={() => useNav.getState().push({ kind: 'road', page: setWith(sel)!.id })}>
            See page
          </Btn>
        )}
      </div>
    </div>
  );
}

/** how to get something that is not for sale */
function whereFrom(id: string) {
  const page = setWith(id);
  if (page) return `Fill the album page “${page.name}”`;
  if (STAMP_PRIZES.includes(id)) return 'On a full card of paw prints';
  for (let l = 2; l <= 30; l++) {
    const r = friendReward(l);
    if (r.kind === 'decor' && r.id === id) return `Present of friendship level ${l}`;
  }
  return 'A prize';
}
