/**
 * Dudley's furniture shop: fourteen departments, new offers every day, and
 * whatever is on his list of wishes. Everything can be tried on in your own
 * room before you pay.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CATS, FURNITURE, FURN_MAP, MOST, PLUSHES, offersOf, priceOf, worthOf, type Cat, type Furniture, type Wish } from '../config/furniture';
import { useNav } from '../app/nav';
import { dayOf, type HomeState } from '../core/care';
import { haptic, sfx } from '../core/feedback';
import { have, levelOf, openWishes, wishProgress } from '../core/layout';
import { hidesPrize } from '../core/bigben';
import { useGame } from '../core/store';
import { formatNumber } from '../core/util';
import { Btn, burstAt } from '../ui/components';
import { HomePic } from '../ui/home';
import { BackIcon, CheckIcon, CloseIcon, CoinIcon, LockIcon } from '../ui/icons';
import { bodyOf, usualColour } from './body';
import { Find, matches } from './Cupboard';
import { Colours, costOf } from './decorate';

export type Department = Cat | 'today' | 'wish';

/** does this thing help a wish along? */
const helps = (home: HomeState, w: Wish, f: Furniture): boolean => {
  if (w.set) {
    const room = home.stuff.filter((t) => w.set!.some((g) => g.includes(t.id)));
    // of a set only what is still missing
    return w.set.some((g) => g.includes(f.id) && !room.some((t) => g.includes(t.id)));
  }
  return w.ids ? w.ids.includes(f.id) : !!w.cats?.includes(f.cat);
};

export function FurnitureShop({
  home,
  start,
  wish,
  item,
  onClose,
  onTry,
  onPlace,
}: {
  home: HomeState;
  start: Department;
  wish: Wish | null;
  /** one thing in particular */
  item?: string;
  onClose: () => void;
  onTry: (id: string, v?: number) => void;
  onPlace: (id: string, v?: number) => void;
}) {
  const coins = useGame((s) => s.coins);
  const [dep, setDep] = useState<Department>(start);
  const [pick, setPick] = useState<string | null>(item ?? null);
  const [query, setQuery] = useState('');
  const q = query.trim();
  // only what is not in your house yet
  const [fresh, setFresh] = useState(false);
  const level = levelOf(home);
  const day = dayOf(Date.now());
  const offers = useMemo(() => offersOf(day, level), [day, level]);
  const rows = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rows.current?.scrollTo({ top: 0 });
    chips.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [dep, q, fresh]);

  const shows = (f: Furniture) => !hidesPrize(useGame.getState().ben, f.id, have(home, f.id));
  // cheap things first, and what the shop does not sell yet at the end
  const sorted = (list: Furniture[]) =>
    [...list].sort(
      (a, b) => Number((a.level ?? 1) > level) - Number((b.level ?? 1) > level) || ((a.level ?? 1) > level ? (a.level ?? 1) - (b.level ?? 1) : 0) || (priceOf(a, 1) ?? 0) - (priceOf(b, 1) ?? 0),
    );
  const groups: { title: string; note?: string; list: Furniture[] }[] = useMemo(() => {
    if (dep === 'wish' && wish) return [{ title: wish.text, note: `Comes true: +${wish.coins} coins`, list: sorted(FURNITURE.filter((f) => f.price !== null && helps(home, wish, f))) }];
    if (dep !== 'today' && dep !== 'wish') return [{ title: CATS.find((c) => c.id === dep)!.name, list: sorted(FURNITURE.filter((f) => f.cat === dep && shows(f))) }];
    const open = openWishes(home).filter((w) => !w.paper && wishProgress(home, w)[0] < wishProgress(home, w)[1]);
    return [
      { title: "Today's offers", note: '30% off, only today', list: offers.map((id) => FURN_MAP[id]) },
      ...open.map((w) => ({
        title: w.text,
        note: `His wish: +${w.coins} coins`,
        list: sorted(FURNITURE.filter((f) => f.price !== null && (f.level ?? 1) <= level && helps(home, w, f) && !have(home, f.id))).slice(0, 6),
      })),
      { title: `Coming at house level ${level + 1}`, list: sorted(FURNITURE.filter((f) => f.level === level + 1)).slice(0, 6) },
    ].filter((g) => g.list.length);
    // the order stays as it is while you shop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep, wish, level, offers]);
  const inDep = !q && dep !== 'today' && dep !== 'wish';
  const shown = q
    ? CATS.map((c) => ({ title: c.name, note: undefined, list: sorted(FURNITURE.filter((f) => f.cat === c.id && shows(f) && matches(f.id, q))) })).filter((g) => g.list.length)
    : inDep && fresh
      ? groups.map((g) => ({ ...g, list: g.list.filter((f) => !have(home, f.id)) }))
      : groups;
  const departments = (
    <section key="departments">
      <h3>Departments</h3>
      <div className="fs-deps">
        {CATS.map((c) => (
          <button key={c.id} onClick={() => (sfx('tap'), setDep(c.id))}>
            <HomePic k={`decor|${c.pic}`} size={54} />
            <b>{c.name}</b>
          </button>
        ))}
      </div>
    </section>
  );

  return createPortal(
    <div className="fs" role="dialog" aria-modal="true" aria-label="Furniture shop">
      <header className="fs-head">
        <Btn variant="bord" round size="s" icon={<BackIcon />} sound="close" onClick={onClose} ariaLabel="Back to the house" />
        <h2 className="t-stroke-s">Furniture shop</h2>
        <span className="fs-coins">
          <CoinIcon size={22} />
          {formatNumber(coins)}
        </span>
      </header>
      <div className="cb-tools">
        <Find value={query} onChange={setQuery} hint="Find in the shop" />
      </div>
      <div className="fs-chips h-scroll" ref={chips} hidden={!!q}>
        {[...(wish ? [{ id: 'wish' as const, name: 'His wish', pic: '' }] : []), { id: 'today' as const, name: 'Today', pic: offers[0] }, ...CATS].map((c) => (
          <button
            key={c.id}
            className={dep === c.id ? 'on' : ''}
            onClick={() => {
              sfx('tap');
              setDep(c.id);
            }}
          >
            {c.pic && <HomePic k={`decor|${c.pic}`} size={40} />}
            {c.name}
          </button>
        ))}
      </div>
      <div className="fs-rows" ref={rows}>
        {inDep && (
          <div className="hd-seg fs-only">
            {[false, true].map((x) => (
              <button key={String(x)} className={fresh === x ? 'on' : ''} aria-pressed={fresh === x} onClick={() => (sfx('tap'), setFresh(x))}>
                {x ? 'Not mine yet' : 'Everything'}
              </button>
            ))}
          </div>
        )}
        {!shown.some((g) => g.list.length) && (
          <div className="cb-none">
            <b>{q ? `Nothing called “${q}”` : 'You have all of these!'}</b>
            <small>{q ? 'Try another word, like lamp, plant or chair.' : 'Have a look in another department.'}</small>
          </div>
        )}
        {shown.map((g, i) => [
          !!g.list.length && <section key={g.title}>
            <h3>
              {g.title}
              {g.note && <small>{g.note}</small>}
            </h3>
            <div className="fs-grid">
              {g.list.map((f) => (
                <Card key={f.id} f={f} home={home} level={level} offer={offers.includes(f.id)} onClick={() => setPick(f.id)} />
              ))}
            </div>
          </section>,
          !q && dep === 'today' && i === 0 && departments,
        ])}
      </div>
      {pick && <Detail key={pick} f={FURN_MAP[pick]} home={home} level={level} offer={offers.includes(pick)} onClose={() => setPick(null)} onTry={onTry} onPlace={onPlace} />}
    </div>,
    document.body,
  );
}

function Card({ f, home, level, offer, onClick }: { f: Furniture; home: HomeState; level: number; offer: boolean; onClick: () => void }) {
  const n = have(home, f.id);
  const shut = f.price === null ? !n : (f.level ?? 1) > level;
  const cost = costOf(home, f.id);
  const full = priceOf(f, n);
  return (
    <button
      className={`fs-card ${shut ? 'is-shut' : ''} ${offer && !shut ? 'is-offer' : ''}`}
      onClick={() => {
        sfx('tap', { pitch: 1.1 });
        haptic('light');
        onClick();
      }}
    >
      {n > 0 && (
        <i className="fs-have">
          <CheckIcon size={16} />
          {n > 1 && n}
        </i>
      )}
      <HomePic k={`decor|${f.id}`} size={82} />
      <b>{f.name}</b>
      {f.price === null ? (
        <em className="is-prize">Prize</em>
      ) : shut ? (
        <em className="is-lock">
          <LockIcon size={14} />
          House {f.level}
        </em>
      ) : (
        <em>
          <CoinIcon size={16} />
          {offer && full !== cost && <s>{full}</s>}
          {cost}
        </em>
      )}
    </button>
  );
}

function Detail({
  f,
  home,
  level,
  offer,
  onClose,
  onTry,
  onPlace,
}: {
  f: Furniture;
  home: HomeState;
  level: number;
  offer: boolean;
  onClose: () => void;
  onTry: (id: string, v?: number) => void;
  onPlace: (id: string, v?: number) => void;
}) {
  const coins = useGame((s) => s.coins);
  const [v, setV] = useState<number | undefined>(undefined);
  const [bought, setBought] = useState(false);
  const n = have(home, f.id);
  const shut = f.price === null || (f.level ?? 1) > level;
  const cost = costOf(home, f.id);
  const full = priceOf(f, n);
  const where = { wall: 'Hangs on the wall', flat: 'Lies on the floor', surface: 'Stands on a table, a shelf or the floor', floor: 'Stands on the floor' }[bodyOf(f.id).mount];
  const buy = () => {
    const res = useGame.getState().buyDecor(f.id);
    if (!res.ok) {
      sfx('error');
      return;
    }
    sfx('purchase');
    haptic('success');
    burstAt(document.querySelector('.fs-pic'), 22, 130);
    setBought(true);
  };
  const colour = v === undefined || v === usualColour(f.id) ? '' : `|${v}`;
  return (
    <div className="fs-scrim" onPointerDown={(e) => e.target === e.currentTarget && (sfx('close'), onClose())}>
      <div className="fs-detail">
        <button className="fs-x" onClick={() => (sfx('close'), onClose())} aria-label="Close">
          <CloseIcon size={24} />
        </button>
        <span className="fs-pic">
          <i />
          <HomePic key={colour} k={`decor|${f.id}${colour}`} size={168} />
          {offer && !shut && <u>−30%</u>}
        </span>
        <h3>{f.name}</h3>
        <p>
          {where} · <b>+{n ? 0 : worthOf(f)} cosy</b>
          {n > 0 && ` · You have ${n}`}
        </p>
        {!shut && <Colours id={f.id} v={v} onPick={(c) => (sfx('tap', { pitch: 1.2 }), setV(c))} />}
        {shut && f.price === null ? (
          <>
            <p className="fs-from">{f.from ?? 'A prize: it is not for sale'}</p>
            {PLUSHES.some((p) => p.id === f.id) && (
              <div className="fs-act">
                <Btn
                  variant="gold"
                  block
                  sound="open"
                  onClick={() => {
                    onClose();
                    useNav.getState().push({ kind: 'plushes', pick: f.id });
                  }}
                >
                  ALL BOSS PLUSHIES
                </Btn>
              </div>
            )}
          </>
        ) : shut ? (
          <p className="fs-from">
            <LockIcon size={18} /> The shop sells it from house level {f.level}
          </p>
        ) : bought ? (
          <div className="fs-act">
            <Btn variant="gold" size="l" block shine sound={null} onClick={() => onPlace(f.id, v)}>
              PUT IT DOWN
            </Btn>
          </div>
        ) : (
          <div className="fs-act">
            <Btn variant="mint" sound="open" onClick={() => onTry(f.id, v)}>
              TRY IT
            </Btn>
            <Btn variant="gold" className="hm-grow" shine={coins >= cost!} disabled={coins < cost! || n >= MOST} sound={null} icon={<CoinIcon />} onClick={buy}>
              {n >= MOST ? 'PLENTY!' : coins < cost! ? `${formatNumber(cost! - coins)} to go` : offer && full !== cost ? `${formatNumber(cost!)}` : formatNumber(cost!)}
            </Btn>
          </div>
        )}
      </div>
    </div>
  );
}
