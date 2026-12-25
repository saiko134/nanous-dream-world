/**
 * Choosing what goes into Dudley's house. The tray shows what is in the
 * cupboard, one kind at a time; behind SEE ALL is everything you have, in
 * order: what still waits in the cupboard, and what stands in which room.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CATS, FURN_MAP, type Cat } from '../config/furniture';
import { ROOMS } from '../config/home';
import type { HomeState } from '../core/care';
import { haptic, sfx } from '../core/feedback';
import { cupboard, type Thing } from '../core/layout';
import { Btn } from '../ui/components';
import { HomePic } from '../ui/home';
import { BackIcon, CloseIcon, CoinIcon } from '../ui/icons';
import { allowed, coloursOf } from './body';
import type { Finger, House } from './house';
import { AwayIcon, GridIcon, SearchIcon } from './icons';

type Kind = Cat | 'all';
interface Spare {
  id: string;
  n: number;
}
const total = (list: Spare[]) => list.reduce((n, x) => n + x.n, 0);
const kindName = (c: Cat) => CATS.find((x) => x.id === c)?.name ?? '';

/** the kinds you have something of, in the order of the shop */
export function kindsOf(list: Spare[]): { id: Cat; name: string; pic: string; list: Spare[] }[] {
  return CATS.map((c) => ({ ...c, list: list.filter((x) => FURN_MAP[x.id].cat === c.id) })).filter((c) => c.list.length);
}
/** every word you typed is in the name, or in the name of its kind */
export function matches(id: string, query: string): boolean {
  const f = FURN_MAP[id];
  if (!f) return false;
  const text = `${f.name} ${kindName(f.cat)}`.toLowerCase();
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((w) => text.includes(w));
}

/* ---------------- the tray ---------------- */

export function CupboardTray({
  home,
  house,
  finger,
  kind,
  spot,
  onKind,
  onAll,
  onShop,
}: {
  home: HomeState;
  house: House;
  finger: (e: { clientX: number; clientY: number }) => Finger;
  kind: Kind;
  /** how far the row was pushed, for when you come back from the room */
  spot: MutableRefObject<number>;
  onKind: (k: Kind) => void;
  onAll: () => void;
  onShop: () => void;
}) {
  const drag = useRef<{ id: string; x: number; y: number; taken: boolean } | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const all = cupboard(home);
  const kinds = kindsOf(all);
  // the last one of its kind was just put down: everything again
  const now: Kind = kinds.some((k) => k.id === kind) ? kind : 'all';
  const list = now === 'all' ? all : kinds.find((k) => k.id === now)!.list;
  const { arrange } = house;

  useLayoutEffect(() => {
    if (row.current) row.current.scrollLeft = spot.current;
    const on = chips.current?.querySelector<HTMLElement>('.on');
    if (on && chips.current) chips.current.scrollLeft = on.offsetLeft - chips.current.clientWidth / 2 + on.offsetWidth / 2;
  }, [now, spot]);

  const see = (
    <button className="cb-all" onClick={onAll}>
      <GridIcon size={24} />
      See all
    </button>
  );
  if (!all.length)
    return (
      <div className="hd-cup">
        <div className="hd-kinds">{see}</div>
        <button className="hd-empty" onClick={onShop}>
          <AwayIcon size={48} />
          <span>
            <b>Everything has a place</b>
            <small>Drag things around in the room, or find something new in the shop.</small>
          </span>
        </button>
      </div>
    );
  return (
    <div className="hd-cup">
      <div className="hd-kinds">
        {see}
        <div className="hd-cats h-scroll" ref={chips}>
          {[{ id: 'all' as Kind, name: 'All', pic: '', list: all }, ...(kinds.length > 1 ? kinds : [])].map((k) => (
            <button
              key={k.id}
              className={k.id === now ? 'on' : ''}
              aria-pressed={k.id === now}
              aria-label={`${k.name}, ${total(k.list)}`}
              onClick={() => {
                sfx('tap');
                spot.current = 0;
                onKind(k.id);
              }}
            >
              {k.pic && <HomePic k={`decor|${k.pic}`} size={32} />}
              {(k.id === now || !k.pic) && <span>{k.name}</span>}
              <em>{total(k.list)}</em>
            </button>
          ))}
        </div>
      </div>
      <div className="hm-pantry hd-things h-scroll" key={now} ref={row} onScroll={(e) => (spot.current = e.currentTarget.scrollLeft)}>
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
    </div>
  );
}

/* ---------------- looking for something ---------------- */

export function Find({ value, onChange, hint }: { value: string; onChange: (v: string) => void; hint: string }) {
  return (
    <div className="cb-find">
      <SearchIcon size={24} />
      <input type="text" inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={24} value={value} placeholder={hint} aria-label={hint} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      {value && (
        <button onClick={() => (sfx('close'), onChange(''))} aria-label="Clear">
          <CloseIcon size={20} />
        </button>
      )}
    </div>
  );
}

/* ---------------- everything you have ---------------- */

export function Closet({
  home,
  room,
  start,
  onClose,
  onPut,
  onSelect,
  onShop,
}: {
  home: HomeState;
  room: number;
  start: Kind;
  onClose: () => void;
  /** out of the cupboard, into this room */
  onPut: (id: string, room: number) => void;
  /** to something that stands in the house already */
  onSelect: (t: Thing) => void;
  onShop: () => void;
}) {
  const [inside, setInside] = useState(false);
  const [kind, setKind] = useState<Kind>(start);
  const [where, setWhere] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [note, setNote] = useState('');
  const rows = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const q = query.trim();

  useEffect(() => {
    rows.current?.scrollTo({ top: 0 });
    chips.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    setNote('');
  }, [inside, kind, where, q]);

  const all = useMemo(() => cupboard(home), [home]);
  const found = q ? all.filter((x) => matches(x.id, q)) : all;
  const kinds = kindsOf(all);
  const now: Kind = q || !kinds.some((k) => k.id === kind) ? 'all' : kind;
  const stuff = q ? home.stuff.filter((t) => matches(t.id, q)) : home.stuff;
  const rooms = ROOMS.map((r, i) => ({ ...r, i, list: home.stuff.filter((t) => t.r === i) })).filter((r) => r.list.length);
  const at = q || !rooms.some((r) => r.i === where) ? null : where;

  const put = (id: string) => {
    const why = allowed(id, room);
    if (why && !FURN_MAP[id].tub) {
      sfx('error');
      haptic('light');
      setNote(`${why}. Go to another room first`);
      return;
    }
    onPut(id, why ? ROOMS.findIndex((r) => r.id === 'bath') : room);
  };
  const card = ({ id, n }: Spare) => {
    const why = allowed(id, room);
    return (
      <button key={id} className={`fs-card cb-card ${why ? 'is-shut' : ''}`} onClick={() => put(id)} aria-label={`Put down ${FURN_MAP[id].name}`}>
        {n > 1 && <i className="cb-n">×{n}</i>}
        <HomePic k={`decor|${id}`} size={76} />
        <b>{FURN_MAP[id].name}</b>
        {why && <em className="is-lock">{FURN_MAP[id].tub ? 'Bathroom' : 'Needs a wall'}</em>}
      </button>
    );
  };

  const sections: { title: string; pic?: string; n: number; body: ReactNode }[] = inside
    ? rooms
        .map((r) => ({ ...r, list: stuff.filter((t) => t.r === r.i && (at === null || at === r.i)) }))
        .filter((r) => r.list.length)
        // the room you are in comes first
        .sort((a, b) => Number(b.i === room) - Number(a.i === room))
        .map((r) => ({
          title: r.i === room ? `${r.name}: you are here` : r.name,
          n: r.list.length,
          body: [...r.list]
            .sort((a, b) => CATS.findIndex((c) => c.id === FURN_MAP[a.id].cat) - CATS.findIndex((c) => c.id === FURN_MAP[b.id].cat))
            .map((t) => (
              <button key={t.n} className="fs-card cb-card" onClick={() => onSelect(t)} aria-label={`Go to ${FURN_MAP[t.id].name}`}>
                {/* painted in another colour: that is how you know which one it is */}
                {t.v !== undefined && coloursOf(t.id)[t.v] && <i className="cb-dot" style={{ background: coloursOf(t.id)[t.v] }} />}
                <HomePic k={`decor|${t.id}`} size={76} />
                <b>{FURN_MAP[t.id].name}</b>
              </button>
            )),
        }))
    : [
        ...(now === 'all' && !q && all.length > 12 ? [{ title: 'Newest', n: 0, body: all.slice(0, 6).map(card) }] : []),
        ...kindsOf(found)
          .filter((k) => now === 'all' || k.id === now)
          .map((k) => ({ title: k.name, pic: k.pic, n: total(k.list), body: k.list.map(card) })),
      ];

  return createPortal(
    <div className="fs cb" role="dialog" aria-modal="true" aria-label="Everything you have">
      <header className="fs-head">
        <Btn variant="bord" round size="s" icon={<BackIcon />} sound="close" onClick={onClose} ariaLabel="Back to the house" />
        <h2 className="t-stroke-s">My things</h2>
        <Btn variant="gold" size="s" sound={null} icon={<CoinIcon />} onClick={onShop}>
          SHOP
        </Btn>
      </header>
      <div className="cb-tools">
        <div className="hd-seg cb-where" role="tablist">
          {[false, true].map((x) => (
            <button
              key={String(x)}
              role="tab"
              aria-selected={inside === x}
              className={inside === x ? 'on' : ''}
              onClick={() => {
                if (inside === x) return;
                sfx('tab');
                setInside(x);
              }}
            >
              {x ? 'In the house' : 'Cupboard'}
              <em>{x ? home.stuff.length : total(all)}</em>
            </button>
          ))}
        </div>
        <Find value={query} onChange={setQuery} hint="Find a thing" />
      </div>
      {!q && (
        <div className="fs-chips cb-chips h-scroll" ref={chips} key={String(inside)}>
          {inside
            ? [{ i: null as number | null, name: 'All rooms' }, ...rooms].map((r) => (
                <button key={String(r.i)} className={at === r.i ? 'on' : ''} onClick={() => (sfx('tap'), setWhere(r.i))}>
                  {r.name}
                </button>
              ))
            : all.length > 0 &&
              [{ id: 'all' as Kind, name: 'All', pic: '' }, ...kinds].map((k) => (
                <button key={k.id} className={now === k.id ? 'on' : ''} onClick={() => (sfx('tap'), setKind(k.id))}>
                  {k.pic && <HomePic k={`decor|${k.pic}`} size={40} />}
                  {k.name}
                </button>
              ))}
        </div>
      )}
      <div className="fs-rows" ref={rows}>
        <p className={`cb-note ${note ? 'is-no' : ''}`} role="status">
          {note || (inside ? 'Tap something to go there and change it' : `Tap something to put it in the ${ROOMS[room].name.toLowerCase()}`)}
        </p>
        {sections.map((s) => (
          <section key={s.title}>
            <h3>
              {s.title}
              {s.n > 0 && <small>{s.n}</small>}
            </h3>
            <div className="fs-grid">{s.body}</div>
          </section>
        ))}
        {!sections.length && (
          <div className="cb-none">
            <AwayIcon size={64} />
            <b>{q ? `Nothing called “${q}”` : 'Everything has a place'}</b>
            <small>{q ? (inside ? 'Maybe it is still in the cupboard?' : 'Maybe it already stands in the house, or the shop has it.') : 'Your cupboard is empty. Find something new in the shop!'}</small>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
