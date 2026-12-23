/**
 * DECORATE: Duddley's house is yours to fill. Pick anything up, turn it,
 * paint it, put it away; walls and floors; the house level it all adds up to;
 * and the list of things he dreams of.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import '../styles/decor.css';
import { FURN_MAP, HOUSE_MAP, PAPERS, TOP_LEVEL, cosyFor, houseLevel, housePrize, houseTitle, offerPrice, offersOf, priceOf, type Cat, type HousePrize, type Wish } from '../config/furniture';
import { ROOMS, SLOT_MAP, type RoomId } from '../config/home';
import { dayOf, type HomeState } from '../core/care';
import { haptic, sfx } from '../core/feedback';
import { cupboard, fitsSlot, grantWish, grantable, have, isOpen, levelOf, openHouseLevel, openWishes, waitingHouse, wishProgress, type Thing } from '../core/layout';
import { useGame } from '../core/store';
import { clamp, formatNumber } from '../core/util';
import { Btn, Modal, burstAt, coinShower } from '../ui/components';
import { confetti } from '../ui/confetti';
import { HomePic } from '../ui/home';
import { CheckIcon, CoinIcon, LockIcon, TabHomeIcon, UndoIcon } from '../ui/icons';
import { coloursOf, usualColour } from './body';
import type { Finger, House } from './house';
import { AwayIcon, BiggerIcon, FlowerIcon, PowerIcon, RollerIcon, SmallerIcon, SofaIcon, TreeHouseIcon, TurnIcon, WishIcon } from './icons';
import { Ladder, whereFrom } from './panels';

/** something that has to get a place in the room: yours already, or tried on */
export interface Ask {
  id: string;
  v?: number;
  buy: boolean;
  /** to tell two of the same apart */
  at: number;
}

/** what a thing costs now: today's offers are cheaper */
export function costOf(home: HomeState, id: string): number | null {
  const full = priceOf(HOUSE_MAP[id], have(home, id));
  return full !== null && full > 0 && offersOf(dayOf(Date.now()), levelOf(home)).includes(id) ? offerPrice(full) : full;
}
/** the room where a thing feels at home */
export function roomFor(home: HomeState, id: string, now: number): number {
  const d = HOUSE_MAP[id];
  const f = FURN_MAP[id];
  const like: RoomId | undefined = f?.tub
    ? 'bath'
    : d.slot && SLOT_MAP[d.slot]
      ? SLOT_MAP[d.slot].room
      : f?.cat === 'kitchen'
        ? 'kitchen'
        : f?.cat === 'bath'
          ? 'bath'
          : f?.cat === 'garden'
            ? 'garden'
            : undefined;
  const r = like ? ROOMS.findIndex((x) => x.id === like) : now;
  return isOpen(home, r) ? r : 1;
}

const RoomPic = ({ id, size }: { id: RoomId; size: number }) => (id === 'tree' ? <TreeHouseIcon size={size} /> : <FlowerIcon size={size} />);

/* ---------------- the panel ---------------- */

export function Decorate({
  house,
  home,
  room,
  pane,
  ask,
  onAsk,
  onRoom,
  onShop,
  onSheet,
  say,
  finger,
  onEvent,
}: {
  house: House;
  home: HomeState;
  room: number;
  /** the whole tab: the cards at the top are drawn there */
  pane: HTMLElement;
  ask: Ask | null;
  onAsk: (a: Ask | null) => void;
  /** to another room; false when its door is still closed */
  onRoom: (i: number) => boolean;
  onShop: (cat?: Cat) => void;
  onSheet: (s: 'house' | 'wishes') => void;
  say: (text: string) => void;
  finger: (e: { clientX: number; clientY: number }) => Finger;
  /** the tutorial wants to know */
  onEvent: (e: string) => void;
}) {
  const [sel, setSel] = useState<Thing | null>(null);
  const [held, setHeld] = useState(false);
  const [walls, setWalls] = useState(false);
  const past = useRef<Thing[][]>([]);
  const [undos, setUndos] = useState(0);
  const { arrange } = house;
  const now = useRef({ room, onRoom, say, onEvent });
  now.current = { room, onRoom, say, onEvent };

  useEffect(() => {
    house.begin('arrange');
    arrange.start({
      changed(stuff, what) {
        const s = useGame.getState();
        if (what !== 'trial') {
          past.current = [...past.current.slice(-29), s.home.stuff];
          setUndos(past.current.length);
          s.arrange(stuff);
        }
        now.current.onEvent(what);
      },
      selected: setSel,
      holding: (t) => setHeld(!!t),
      tell: (text) => now.current.say(text),
      step: (dir) => now.current.onRoom(now.current.room + dir),
    });
    house.frame();
    return () => {
      house.begin(null);
      house.frame();
      if (!house.asleep) house.home();
    };
  }, [house, arrange]);

  // something from the shop, or a present that was just opened
  useEffect(() => {
    if (!ask) return;
    setWalls(false);
    const t = setTimeout(() => {
      const put = arrange.add(ask.id, ask.v, ask.buy);
      if (!put || !ask.buy) onAsk(null);
    }, 420);
    return () => {
      clearTimeout(t);
      arrange.endTrial(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask?.at]);

  const undo = () => {
    const last = past.current.pop();
    if (!last) return;
    setUndos(past.current.length);
    arrange.select(null);
    useGame.getState().arrange(last);
    house.rooms.sync(useGame.getState().home.stuff);
    sfx('undo');
    haptic('light');
  };

  const buyTrial = (el: Element) => {
    if (!ask) return;
    const res = useGame.getState().buyDecor(ask.id);
    if (!res.ok) {
      sfx('error');
      say(res.reason ?? 'Not now');
      return;
    }
    arrange.endTrial(true);
    sfx('purchase');
    haptic('success');
    burstAt(el, 18, 100);
    house.cat.play('happy');
    onAsk(null);
    now.current.onEvent('bought');
  };

  const done = grantable(home).length;
  const top = createPortal(
    <div className="hm-top hd-top">
      <HouseCard home={home} onClick={() => onSheet('house')} />
      <button className={`hm-round hd-wish ${done ? 'is-ready' : ''}`} onClick={() => onSheet('wishes')} aria-label={done ? 'A wish came true' : 'His wishes'}>
        <WishIcon size={32} />
        <small>{done ? 'YES!' : 'wishes'}</small>
      </button>
      <button className={`hm-round hd-undo ${undos ? '' : 'is-off'}`} onClick={undo} aria-label="Undo">
        <UndoIcon size={26} />
      </button>
    </div>,
    pane,
  );

  let body: ReactNode;
  if (ask?.buy) body = <Trial home={home} ask={ask} sel={sel} house={house} onBuy={buyTrial} onBack={() => onAsk(null)} onMore={() => onShop(FURN_MAP[ask.id].cat)} />;
  else if (sel && !held) body = <Tools key={sel.n} t={sel} house={house} />;
  else
    body = (
      <>
        <div className="hd-head">
          <div className="hd-seg" role="tablist">
            <button
              role="tab"
              aria-selected={!walls}
              className={walls ? '' : 'on'}
              onClick={() => {
                sfx('tap');
                setWalls(false);
              }}
            >
              <SofaIcon size={24} />
              My things
            </button>
            <button
              role="tab"
              aria-selected={walls}
              className={walls ? 'on' : ''}
              onClick={() => {
                sfx('tap');
                setWalls(true);
              }}
            >
              <RollerIcon size={24} />
              Walls
            </button>
          </div>
          <Btn variant="gold" size="s" className="hd-shopbtn" shine sound={null} icon={<CoinIcon />} onClick={() => onShop()}>
            SHOP
          </Btn>
        </div>
        {walls ? <Walls key={room} house={house} home={home} room={room} /> : <Cupboard home={home} house={house} finger={finger} onShop={onShop} />}
      </>
    );

  return (
    <div className="hm-tray hd-panel">
      {top}
      {body}
      {held && (
        <div className="hd-bin">
          <AwayIcon size={44} />
          <b>Drop it here to put it away</b>
        </div>
      )}
    </div>
  );
}

/** how cosy it is: the big number of this house */
export function HouseCard({ home, onClick }: { home: HomeState; onClick: () => void }) {
  const lv = houseLevel(home.cosy);
  const waiting = waitingHouse(home);
  return (
    <button
      className={`hm-friend hd-house ${waiting ? 'is-ready' : ''}`}
      onClick={() => {
        sfx('open');
        onClick();
      }}
      aria-label={`House level ${lv.level}`}
    >
      <span className="hd-hicon">
        <TabHomeIcon size={42} />
        <b>{waiting ? waiting - 1 : lv.level}</b>
      </span>
      <span className="hm-fmid">
        <b>{houseTitle(waiting ? waiting - 1 : lv.level)}</b>
        <span className="hm-bar is-house">
          <i style={{ width: `${lv.need ? Math.max(4, (lv.into / lv.need) * 100) : 100}%` }} />
        </span>
      </span>
      {waiting > 0 && <em>OPEN</em>}
    </button>
  );
}

/* ---------------- what is still in the cupboard ---------------- */

function Cupboard({ home, house, finger, onShop }: { home: HomeState; house: House; finger: (e: { clientX: number; clientY: number }) => Finger; onShop: (cat?: Cat) => void }) {
  const drag = useRef<{ id: string; x: number; y: number; taken: boolean } | null>(null);
  const list = cupboard(home);
  const { arrange } = house;
  if (!list.length)
    return (
      <button className="hd-empty" onClick={() => onShop()}>
        <AwayIcon size={48} />
        <span>
          <b>Everything has a place</b>
          <small>Drag things around in the room, or find something new in the shop.</small>
        </span>
      </button>
    );
  return (
    <div className="hm-pantry hd-things h-scroll">
      {list.map(({ id, n }) => (
        <button
          key={id}
          className="hm-tile hm-food"
          onPointerDown={(e) => {
            drag.current = { id, x: e.clientX, y: e.clientY, taken: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            if (d.taken) {
              arrange.carryTo(finger(e));
              return;
            }
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            if (dy < -9 && Math.abs(dy) > Math.abs(dx) * 0.7) {
              d.taken = arrange.take(id, undefined, finger(e));
              if (d.taken) e.currentTarget.setPointerCapture(e.pointerId);
              else drag.current = null;
            }
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            if (d?.taken) arrange.letGo(finger(e));
            if (d) setTimeout(() => (drag.current = null));
          }}
          onPointerCancel={() => {
            if (drag.current?.taken) arrange.cancel();
            drag.current = null;
          }}
          onClick={() => {
            if (drag.current?.taken) return;
            arrange.add(id);
          }}
          aria-label={`Put down ${FURN_MAP[id].name}`}
        >
          <HomePic k={`decor|${id}`} size={58} />
          <small>{FURN_MAP[id].name}</small>
          {n > 1 && <em>{n}</em>}
        </button>
      ))}
    </div>
  );
}

/* ---------------- the thing in front of you ---------------- */

function Colours({ id, v, onPick }: { id: string; v?: number; onPick: (v: number) => void }) {
  const list = coloursOf(id);
  if (list.length < 2) return null;
  const now = v ?? usualColour(id);
  return (
    <div className="hd-colours">
      {list.map((c, i) => (
        <button key={i} className={i === now ? 'on' : ''} style={{ background: c }} onClick={() => onPick(i)} aria-label={`Colour ${i + 1}`} />
      ))}
    </div>
  );
}
export { Colours };

function Tools({ t, house }: { t: Thing; house: House }) {
  const { arrange } = house;
  const f = FURN_MAP[t.id];
  const s = t.s ?? 0;
  const lit = house.rooms.items.get(t.n);
  const power = !!lit && (lit.screens.length > 0 || lit.glows.length > 0);
  const wall = house.arrange.onWall(t);
  return (
    <div className="hd-tools">
      <div className="hd-thead">
        <b>{f.name}</b>
        <Colours
          id={t.id}
          v={t.v}
          onPick={(v) => {
            arrange.paint(v);
          }}
        />
        <button className="hd-x" onClick={() => arrange.select(null)} aria-label="Ready">
          <CheckIcon size={26} />
        </button>
      </div>
      <div className="hd-row">
        {!wall && (
          <button className="hd-tool t-turn" onClick={() => arrange.turn()}>
            <TurnIcon size={34} />
            <small>Turn</small>
          </button>
        )}
        <button className={`hd-tool ${s <= -2 ? 'is-off' : ''}`} onClick={() => arrange.resize(-1)}>
          <SmallerIcon size={32} />
          <small>Smaller</small>
        </button>
        <button className={`hd-tool ${s >= 2 ? 'is-off' : ''}`} onClick={() => arrange.resize(1)}>
          <BiggerIcon size={32} />
          <small>Bigger</small>
        </button>
        {power && (
          <button className="hd-tool" onClick={() => arrange.toggle()}>
            <PowerIcon size={34} on={!t.off} />
            <small>{t.off ? 'Off' : 'On'}</small>
          </button>
        )}
        <button className="hd-tool" onClick={() => arrange.store()}>
          <AwayIcon size={34} />
          <small>Put away</small>
        </button>
      </div>
    </div>
  );
}

/** Trying it on: it stands in your room, but it is not yours yet. */
function Trial({ home, ask, sel, house, onBuy, onBack, onMore }: { home: HomeState; ask: Ask; sel: Thing | null; house: House; onBuy: (el: Element) => void; onBack: () => void; onMore: () => void }) {
  const coins = useGame((s) => s.coins);
  const f = FURN_MAP[ask.id];
  const cost = costOf(home, ask.id) ?? 0;
  const mine = !!sel && sel.n === house.arrange.trial;
  return (
    <div className="hd-tools hd-trial">
      <div className="hd-thead">
        <HomePic k={`decor|${ask.id}`} size={46} />
        <span className="hm-grow">
          <b>{f.name}</b>
          <small>{coins < cost ? `${formatNumber(cost - coins)} coins to go` : 'Drag it around. Do you like it here?'}</small>
        </span>
        {mine && !house.arrange.onWall(sel) && (
          <button className="hd-tool is-small" onClick={() => house.arrange.turn()} aria-label="Turn">
            <TurnIcon size={30} />
          </button>
        )}
      </div>
      {mine && <Colours id={ask.id} v={sel.v} onPick={(v) => house.arrange.paint(v)} />}
      <div className="hd-row">
        <Btn
          variant="cream"
          sound="close"
          onClick={() => {
            onBack();
            onMore();
          }}
        >
          Back
        </Btn>
        <Btn variant="gold" shine={coins >= cost} disabled={coins < cost} sound={null} icon={<CoinIcon />} className="hm-grow" onClick={() => onBuy(document.querySelector('.hd-trial .btn-gold')!)}>
          {cost ? `BUY · ${formatNumber(cost)}` : 'TAKE IT'}
        </Btn>
      </div>
    </div>
  );
}

/* ---------------- walls and floors ---------------- */

function Walls({ house, home, room }: { house: House; home: HomeState; room: number }) {
  const r = ROOMS[room];
  const [wallSlot, floorSlot] = useMemo(() => {
    const p = { kitchen: 'k', living: 'l', bath: 'b', bedroom: 'n', garden: 'g', tree: 't' }[r.id];
    return [`${p}Wall`, `${p}Floor`];
  }, [r.id]);
  const [slot, setSlot] = useState(wallSlot);
  const placed = home.placed[slot];
  const [pick, setPick] = useState(placed);
  const coins = useGame((s) => s.coins);
  const sel = fitsSlot(pick, slot) ? pick : placed;
  const d = HOUSE_MAP[sel];
  const mine = home.owned.includes(sel);
  const level = levelOf(home);
  const cost = costOf(home, sel);
  // what is yours comes first; the order stays put while you look
  const list = useMemo(
    () => PAPERS.filter((x) => fitsSlot(x.id, slot)).sort((a, b) => Number(home.owned.includes(b.id)) - Number(home.owned.includes(a.id)) || (a.level ?? 1) - (b.level ?? 1)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slot],
  );
  // trying on is free: whatever was not bought goes back when you look elsewhere
  useEffect(
    () => () => {
      house.rooms.paper(slot, useGame.getState().home.placed[slot]);
    },
    [house, slot],
  );
  useEffect(() => {
    house.rooms.paper(slot, sel);
  }, [house, slot, sel]);

  const choose = (id: string) => {
    setPick(id);
    if (home.owned.includes(id)) {
      useGame.getState().placePaper(slot, id);
      sfx('itemPop');
      haptic('light');
    } else sfx('tap', { pitch: 1.1 });
  };
  const pay = () => {
    const res = useGame.getState().buyDecor(sel);
    if (!res.ok) {
      sfx('error');
      return;
    }
    useGame.getState().placePaper(slot, sel);
    sfx('purchase');
    haptic('success');
    burstAt(document.querySelector('.hd-papers .on'), 18, 100);
    house.cat.play('happy');
  };
  const locked = (x: (typeof PAPERS)[number]) => !home.owned.includes(x.id) && (x.price === null || (x.level ?? 1) > level);
  return (
    <div className="hd-walls">
      <div className="hd-papers h-scroll" key={slot}>
        {list.map((x) => {
          const own = home.owned.includes(x.id);
          const shut = locked(x);
          return (
            <button key={x.id} className={`${x.id === sel ? 'on' : ''} ${own ? 'own' : ''} ${shut ? 'locked' : ''}`} onClick={() => choose(x.id)} aria-label={x.name}>
              <HomePic k={`decor|${x.id}`} size={54} />
              {own ? (
                placed === x.id && <CheckIcon size={20} className="hm-tick" />
              ) : (
                <em>
                  {shut ? <LockIcon size={13} /> : <CoinIcon size={14} />}
                  {x.price === null ? 'Prize' : shut ? x.level : x.price}
                </em>
              )}
            </button>
          );
        })}
      </div>
      <div className="hd-wfoot">
        <div className="hd-seg is-mini">
          {[wallSlot, floorSlot].map((s) => (
            <button
              key={s}
              className={s === slot ? 'on' : ''}
              onClick={() => {
                sfx('tap');
                setSlot(s);
                setPick(home.placed[s]);
              }}
            >
              {s.endsWith('Floor') ? (r.id === 'garden' ? 'Ground' : 'Floor') : r.id === 'garden' ? 'Fence' : 'Wall'}
            </button>
          ))}
        </div>
        <span className="hm-grow">
          <b>{d.name}</b>
          <small>
            {mine
              ? sel === placed
                ? 'In its place'
                : 'Yours'
              : d.price === null
                ? whereFrom(sel)
                : (d.level ?? 1) > level
                  ? `House level ${d.level}`
                  : coins < (cost ?? 0)
                    ? `${formatNumber((cost ?? 0) - coins)} coins to go`
                    : 'Trying it on'}
          </small>
        </span>
        {!mine && !locked(d) && cost !== null && (
          <Btn variant="gold" size="s" shine={coins >= cost} disabled={coins < cost} sound={null} icon={<CoinIcon />} onClick={pay}>
            {cost}
          </Btn>
        )}
      </div>
    </div>
  );
}

/* ---------------- the house level ---------------- */

export function HouseSheet({ home, onClose, onOpened, onHelp }: { home: HomeState; onClose: () => void; onOpened: (level: number, prizes: HousePrize[]) => void; onHelp: () => void }) {
  const lv = houseLevel(home.cosy);
  const waiting = waitingHouse(home);
  const first = waiting || lv.level + 1;
  const open = () => {
    const got = useGame.getState().tend((h) => openHouseLevel(h));
    if (got) onOpened(got.level, got.prizes);
  };
  return (
    <Modal title={houseTitle(lv.level)} onClose={onClose} className="hm-sheet hm-fsheet hd-hsheet">
      <div className="hm-fhead">
        <span className="hd-hicon is-big">
          <TabHomeIcon size={78} />
          <b>{lv.level}</b>
        </span>
        <span className="hm-grow">
          <span className="hm-bar is-house">
            <i style={{ width: `${lv.need ? Math.max(3, (lv.into / lv.need) * 100) : 100}%` }} />
          </span>
          <small>{lv.need ? `${formatNumber(lv.into)} of ${formatNumber(lv.need)} cosy points to level ${lv.level + 1}` : 'The cosiest house there is!'}</small>
          <small>Everything different in the house makes it cosier.</small>
        </span>
      </div>
      {waiting > 0 && (
        <Btn variant="gold" size="l" block shine sound={null} onClick={open}>
          OPEN LEVEL {waiting}
        </Btn>
      )}
      <Ladder from={first} top={TOP_LEVEL} open={lv.level} waiting={waiting} list={housePrize} need={(l) => `${formatNumber(Math.max(0, cosyFor(l) - home.cosy))} cosy points to go`} />
      <button className="hd-help" onClick={onHelp}>
        How does decorating work?
      </button>
    </Modal>
  );
}

/* ---------------- what he dreams of ---------------- */

const wishPic = (w: Wish) =>
  w.ids
    ? w.ids[0]
    : w.set
      ? w.set[0][0]
      : w.paper
        ? 'lWall-hearts'
        : ((
            {
              plant: 'monstera',
              wall: 'mirror',
              rug: 'hRugPaw',
              small: 'snowGlobe',
              toy: 'yarn',
              friend: 'puppy',
              bath: 'bathBombs',
              garden: 'gnome',
              light: 'floorLamp',
              seat: 'hBeanbag',
              dream: 'xmasTree',
              prize: 'hDisco',
            } as Partial<Record<Cat, string>>
          )[w.cats![0]] ?? 'mirror');

export function WishSheet({ home, onClose, onShop, onGranted }: { home: HomeState; onClose: () => void; onShop: (w: Wish) => void; onGranted: (w: Wish) => void }) {
  const list = openWishes(home);
  return (
    <Modal title="Duddley's wishes" onClose={onClose} className="hm-sheet hd-wsheet">
      {list.length === 0 && <p className="hm-hint">All my wishes came true. This is the best house in the world!</p>}
      <ul className="hd-wishes">
        {list.map((w) => {
          const [a, b] = wishProgress(home, w);
          const done = a >= b;
          return (
            <li key={w.id} className={done ? 'done' : ''}>
              <HomePic k={`decor|${HOUSE_MAP[wishPic(w)] ? wishPic(w) : 'mirror'}`} size={58} />
              <span className="hm-grow">
                <b>{w.text}</b>
                <span className="hd-dots">
                  {Array.from({ length: b }, (_, i) => (
                    <i key={i} className={i < a ? 'on' : ''} />
                  ))}
                  <em>
                    <CoinIcon size={16} />
                    {w.coins}
                  </em>
                </span>
              </span>
              <Btn
                variant={done ? 'gold' : 'lav'}
                size="s"
                shine={done}
                sound={null}
                onClick={() => {
                  if (!done) {
                    sfx('open');
                    onShop(w);
                    return;
                  }
                  const el = document.querySelector('.hd-wishes .done .btn');
                  const got = useGame.getState().tend((h) => grantWish(h, w.id));
                  if (!got) return;
                  sfx('homeTask');
                  sfx('coin', { delay: 0.2 });
                  haptic('success');
                  coinShower(el, 12, 0.5);
                  confetti(20);
                  onGranted(w);
                }}
              >
                {done ? 'YES!' : 'FIND'}
              </Btn>
            </li>
          );
        })}
      </ul>
      <p className="hm-hint">Every wish that comes true brings coins and hearts. Then he thinks of something new.</p>
    </Modal>
  );
}

/* ---------------- the first time ---------------- */

export type TourStep = 'hello' | 'drag' | 'turn' | 'gift' | 'shop' | 'level' | 'wish';
export const TOUR: { id: TourStep; text: string; ok?: string }[] = [
  { id: 'hello', text: 'This is our house now, and you decide what it looks like! Shall I show you how?', ok: 'SHOW ME' },
  { id: 'drag', text: 'Put your finger on my seat and drag it to another spot.' },
  { id: 'turn', text: 'Much better! Now give it a turn with the gold arrow.' },
  { id: 'gift', text: 'I saved these for you: a TV and a plant! Drag one up into the room.' },
  { id: 'shop', text: 'There are hundreds of things in the shop. Have a look!' },
  { id: 'level', text: 'Everything you put down makes the house cosier. New levels open the garden and even a tree house!', ok: 'WOW!' },
  { id: 'wish', text: 'And this is my list of wishes. Make one come true and I will give you coins!', ok: "LET'S GO!" },
];

/** Duddley shows you around himself. */
export function Tour({ step, house, head, onOk, onSkip }: { step: number; house: House | null; head: ReactNode; onOk: () => void; onSkip: () => void }) {
  const s = TOUR[step];
  const hand = useRef<HTMLSpanElement>(null);
  // a hand that shows how it goes, above the seat itself
  useEffect(() => {
    if (s.id !== 'drag' || !house) return;
    let raf = 0;
    const seat = house.arrange.example();
    const tick = () => {
      const el = hand.current;
      if (el && seat !== null) {
        const p = house.arrange.onScreen(seat);
        const k = (performance.now() % 2400) / 2400;
        const u = clamp((k - 0.2) / 0.5, 0, 1);
        el.style.opacity = String(house.arrange.busy ? 0 : k < 0.12 ? k / 0.12 : k > 0.85 ? (1 - k) / 0.15 : 1);
        if (p) el.style.transform = `translate3d(${p.x + u * u * (3 - 2 * u) * 74 - 10}px, ${p.y - 26}px, 0) scale(${k > 0.12 && k < 0.75 ? 0.9 : 1})`;
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [s.id, house]);
  return (
    <>
      {s.id === 'drag' && (
        <span className="hd-hand" ref={hand}>
          <HandCursor />
        </span>
      )}
      <div className={`hd-tour s-${s.id}`} role="dialog" aria-label="Decorating" key={s.id}>
        <span className="hd-tface">{head}</span>
        <div>
          <p>{s.text}</p>
          <div className="hd-tfoot">
            <span className="hd-tdots">
              {TOUR.map((x, i) => (
                <i key={x.id} className={i <= step ? 'on' : ''} />
              ))}
            </span>
            {s.id !== 'wish' && (
              <button className="hd-skip" onClick={onSkip}>
                {s.id === 'hello' ? 'Later' : 'Skip'}
              </button>
            )}
            {s.ok && (
              <Btn variant="gold" size="s" shine onClick={onOk}>
                {s.ok}
              </Btn>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
const HandCursor = () => (
  <svg width="52" height="52" viewBox="0 0 48 48" aria-hidden>
    <path
      d="M18 27V9a4 4 0 0 1 8 0v12l12 3c3 .8 4 3 3.500 6l-1.500 9c-.5 3-2.500 5-5.500 5H24c-2.500 0-4.500-1-6-3l-8.500-11c-2.500-3.500 1.500-7 5-4.500z"
      fill="#fff"
      stroke="#3a2560"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
  </svg>
);
