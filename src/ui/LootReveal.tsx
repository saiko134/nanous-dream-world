/**
 * One thing out of a chest, in the middle of the screen. Every kind has its
 * own way of arriving: coins pour, a snack bounces until a paw takes it, a
 * picture spins and slams down, and something special first shows its shadow.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { ALBUM, PICTURE_MAP, type AlbumSet } from '../config/album';
import { RARITIES, type Rarity } from '../config/cosmetics';
import { FOOD_MAP } from '../config/home';
import { SWAP, type RoadItem } from '../config/road';
import { gradeOf } from '../core/chestOrder';
import { haptic, sfx } from '../core/feedback';
import type { Loot } from '../core/road';
import { DoublesIcon } from '../screens/Road';
import type { Bit } from './fxLayer';
import { FoodPic } from './home';
import { CoinPile } from './pass';
import { PageArt, PieceArt } from './painting';
import { ItemArt, itemLine, itemName, itemRarity, setStyle } from './road';

export type Step = 'fly' | 'spin' | 'hush' | 'shadow' | 'show' | 'out';

export interface Mood {
  /** the sky: middle, edge, light */
  a: string;
  b: string;
  c: string;
  /** what flies around */
  bits: Bit[];
  colors: string[];
  rise?: boolean;
}
const setOf = (id: string): AlbumSet => ALBUM.find((s) => s.pictures.some((p) => p.id === id))!;
const mix = (hex: string, to: number, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `#${[16, 8, 0]
    .map((s) =>
      Math.round(((n >> s) & 255) * (1 - k) + to * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};
/** what belongs to each page of the album */
const PAGE_BITS: Record<string, { bits: Bit[]; rise?: boolean; colors?: string[] }> = {
  sea: { bits: ['bubble'], rise: true, colors: ['#bff6ff', '#8fe6ff'] },
  candy: { bits: ['sweet', 'heart', 'sweet'], colors: ['#ff6fa8', '#8fe3d0', '#ffd35c', '#b48cf6'] },
  space: { bits: ['star', 'glow'], colors: ['#ffffff', '#b9a4ff', '#8fd8ff'] },
  winter: { bits: ['flake'], colors: ['#ffffff', '#d5efff'] },
  blossom: { bits: ['petal'], colors: ['#ffb3d1', '#ff8fbd', '#ffe0ec'] },
  desert: { bits: ['glow', 'coin', 'star'], colors: ['#ffd35c', '#ffb03a', '#fff2b8'] },
  pirate: { bits: ['coin', 'bubble'], colors: ['#ffc93c', '#bff6ff'] },
  fairy: { bits: ['glow', 'petal', 'star'], rise: true, colors: ['#d7ff9c', '#ffb3e4', '#c9a6ff'] },
};
/** the sky behind something special: the colour of how rare it is, but much deeper */
const RARE_SKY: Record<Rarity, { a: string; b: string; c: string }> = {
  common: { a: '#e0489c', b: '#3c0a40', c: '#ffc4e2' },
  rare: { a: '#1f84ff', b: '#071a56', c: '#7fe0ff' },
  epic: { a: '#9340ff', b: '#24085c', c: '#e6b4ff' },
  legendary: { a: '#ff9412', b: '#541a04', c: '#ffe06a' },
  mythic: { a: '#ff2f94', b: '#36084f', c: '#ffb0e4' },
};
export function moodOf(l: Loot): Mood {
  if (l.kind === 'picture') {
    const s = setOf(l.id);
    const own = PAGE_BITS[s.id];
    return { a: s.color, b: mix(s.deep, 0, 0.45), c: s.sky[0], bits: own?.bits ?? ['star'], rise: own?.rise, colors: own?.colors ?? [s.color, s.sky[0], '#ffffff'] };
  }
  if (l.kind === 'accessory' || l.kind === 'sticker') {
    return { ...RARE_SKY[itemRarity(l)], bits: ['paper', 'star', 'paper', 'heart'], colors: [shineOf(l).color, '#ffffff', '#ffd35c', '#ff86b6', '#8fd8ff'] };
  }
  if (l.kind === 'wild') return { a: '#b48cf6', b: '#2c1560', c: '#ffd0ee', bits: ['star', 'paper'], colors: ['#ff86b6', '#8fd8ff', '#ffd35c', '#c9a6ff'] };
  if (l.kind === 'food') return { a: '#ffa45c', b: '#6b2145', c: '#ffe2b0', bits: ['heart', 'crumb', 'note'], colors: ['#ff86b6', '#ffd9a0', '#ffffff'] };
  return { a: '#f0a21c', b: '#5a2408', c: '#ffe07a', bits: ['coin'], colors: ['#ffc93c', '#fff0b8'] };
}

/** The ribbon under something special. Ordinary things are not called ordinary here: they are new. */
export function shineOf(l: RoadItem) {
  const r = RARITIES[itemRarity(l)];
  return r.order ? { text: `${r.label.toUpperCase()}!`, color: r.color, deep: r.deep, order: r.order } : { text: 'BRAND NEW!', color: '#ff8ac4', deep: '#a82c78', order: 0 };
}

/** Letters that drop in one after the other. */
export function Letters({ text, className, from = 0, each = 38 }: { text: string; className?: string; from?: number; each?: number }) {
  let n = 0;
  return (
    <span className={`letters ${className ?? ''}`} aria-label={text} role="text">
      {text.split(' ').map((w, k) => (
        <span className="lt-word" key={k} aria-hidden>
          {Array.from(w).map((c, i) => (
            <i key={i} style={{ animationDelay: `${from + n++ * each}ms` }}>
              {c}
            </i>
          ))}
        </span>
      ))}
    </span>
  );
}

/** Counts up, with a tick for every bit of it. */
function CoinCount({ to, ms }: { to: number; ms: number }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let raf = 0;
    let t0 = 0;
    let tick = -1;
    const go = (t: number) => {
      t0 ||= t;
      const u = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - u, 1.7);
      if (ref.current) ref.current.textContent = `+${Math.round(to * e)}`;
      const n = Math.floor(e * 18);
      if (n !== tick) {
        tick = n;
        sfx('coinTick', { pitch: n });
        haptic('soft');
        ref.current?.animate([{ transform: 'scale(1.13)' }, { transform: 'scale(1)' }], { duration: 110 });
      }
      if (u < 1) raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <b className="rv-count" ref={ref} />;
}

const ARM = 'M426 40C340 38 262 40 184 30 150 8 96 10 74 34c-18 20-18 64 0 84 24 24 76 24 110 2 78-10 156-8 242-10z';
const TOES = [
  [66, 28, 22],
  [36, 57, 23],
  [36, 95, 23],
  [66, 124, 22],
];
/** Duddley's paw comes to fetch his snack. */
const PawArm = () => (
  <svg className="rv-paw" viewBox="0 0 420 150" aria-hidden>
    <g stroke="#b9a4ff" strokeWidth="9" strokeLinejoin="round" fill="#221b2e">
      <path d={ARM} />
      {TOES.map(([x, y, r]) => (
        <circle key={y} cx={x} cy={y} r={r} />
      ))}
    </g>
    <g fill="#221b2e">
      <path d={ARM} />
      {TOES.map(([x, y, r]) => (
        <circle key={y} cx={x} cy={y} r={r} />
      ))}
    </g>
    <path d="M420 57C330 54 240 52 172 40c-20-8-46-14-66-10" fill="none" stroke="#54476e" strokeWidth="8" strokeLinecap="round" />
    <path d="M240 110l12 14 6-13 12 13 6-13 13 12 5-13" fill="none" stroke="#3a3050" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M78 76c0-19 16-30 34-28 20 2 34 13 34 28s-14 27-34 29c-18 2-34-10-34-29z" fill="#ff8fb6" />
    <path d="M92 66c4-8 14-11 24-9" fill="none" stroke="#ffd0e0" strokeWidth="6" strokeLinecap="round" />
    {TOES.map(([x, y, r]) => (
      <g key={y}>
        <ellipse cx={x + 1} cy={y} rx={r * 0.56} ry={r * 0.5} fill="#ff8fb6" />
        <circle cx={x - 3} cy={y - 4} r={r * 0.15} fill="#ffd9e6" />
      </g>
    ))}
  </svg>
);

export const CARD_COUNT_MS = 1500;

export function LootReveal({
  l,
  step,
  itemRef,
  owned,
  onCat,
}: {
  l: Loot;
  step: Step;
  itemRef: Ref<HTMLSpanElement>;
  /** the pieces so far, this one included */ owned: readonly string[];
  /** Duddley himself shows it */ onCat: boolean;
}) {
  const g = gradeOf(l);
  const m = moodOf(l);
  const style = { '--c': m.c, '--a': m.a, '--b': m.b } as CSSProperties;
  const shown = step === 'show' || step === 'out';
  return (
    <div className={`rv is-${step} rv-${l.kind} g${g}`} style={style}>
      <span className="rv-item" ref={itemRef}>
        {l.kind === 'accessory' || l.kind === 'sticker' ? (
          <Special l={l} step={step} onCat={onCat} />
        ) : l.kind === 'coins' ? (
          <Coins amount={l.amount} shown={shown} />
        ) : l.kind === 'food' ? (
          shown && <Snack id={l.id} />
        ) : (
          (step === 'spin' || shown) && <Card l={l} />
        )}
      </span>
      {shown && (l.kind === 'picture' || l.kind === 'wild') && g >= 3 && (
        <b className="rv-shout" aria-hidden>
          <Letters text={l.kind === 'wild' ? 'Lucky you!' : 'Golden!'} className="t-stroke" from={240} each={52} />
        </b>
      )}
      {shown && l.kind !== 'accessory' && l.kind !== 'sticker' && <Words l={l} owned={owned} />}
      <span className="rv-say" role="status">
        {shown && spoken(l)}
      </span>
    </div>
  );
}
const spoken = (l: Loot) =>
  l.kind === 'coins'
    ? `${l.amount} coins`
    : l.kind === 'food'
      ? FOOD_MAP[l.id].name
      : l.kind === 'wild'
        ? 'A piece of your choice'
        : l.kind === 'picture'
          ? `${PICTURE_MAP[l.id].name}, ${l.isNew ? 'new' : 'a double'}`
          : itemName(l);

const Coins = ({ amount, shown }: { amount: number; shown: boolean }) =>
  shown ? (
    <span className="rv-coins">
      <CoinPile amount={Math.max(400, amount)} size={150} />
      <CoinCount to={amount} ms={CARD_COUNT_MS} />
    </span>
  ) : null;
const Snack = ({ id }: { id: Extract<Loot, { kind: 'food' }>['id'] }) => (
  <span className="rv-snack">
    <i className="rv-plate" />
    <FoodPic id={id} size={190} />
    <PawArm />
  </span>
);

/** A card: the back while it spins, then its picture. */
function Card({ l }: { l: Extract<Loot, { kind: 'picture' | 'wild' }> }) {
  let front: ReactNode;
  if (l.kind === 'picture') {
    const p = PICTURE_MAP[l.id];
    const s = setOf(l.id);
    front = (
      <span className={`rv-front ${p.gold ? 'is-gold' : ''}`} style={setStyle(s)}>
        <em>{s.name}</em>
        <span className="rv-art">
          <i className="rv-burst" />
          <PieceArt id={l.id} size={300} className="rv-piece" />
        </span>
        <b>{p.name}</b>
        <i className="rv-foil" />
        <i className="rv-veil" />
      </span>
    );
  } else
    front = (
      <span className="rv-front is-wild">
        <em>Free choice</em>
        <span className="rv-art">
          <i className="rv-burst" />
          <DoublesIcon size={120} />
        </span>
        <b>A piece you pick</b>
        <i className="rv-foil" />
        <i className="rv-veil" />
      </span>
    );
  return (
    <span className="rv-card">
      <span className="rv-turn">
        <span className="rv-back" aria-hidden>
          <svg viewBox="0 0 48 48">
            <path d="M24 40c-9 0-13-3.5-12-8.5 1-5.5 6-10 12-10s11 4.5 12 10C37 36.5 33 40 24 40z M10 25a4.5 6 -20 1 1 .1 0z M38 25a4.5 6 20 1 0 -.1 0z M18.5 18a4.5 6.5 0 1 1 .1 0z M29.5 18a4.5 6.5 0 1 0 -.1 0z" />
          </svg>
        </span>
        {front}
      </span>
      {l.kind === 'picture' && <span className={`rv-stamp ${!l.isNew ? 'is-double' : PICTURE_MAP[l.id].gold ? 'is-golden' : 'is-new'}`}>{!l.isNew ? 'DOUBLE' : 'NEW!'}</span>}
    </span>
  );
}

/** Its page: the new piece drops into its place, and you hear it click. */
function NewPiece({ id, owned }: { id: string; owned: readonly string[] }) {
  useEffect(() => {
    const t = setTimeout(() => {
      sfx('pieceClick');
      haptic('medium');
    }, 1300);
    return () => clearTimeout(t);
  }, []);
  return <PageArt set={setOf(id)} owned={owned} drop={id} className="rv-page" />;
}

/** What is written under it. */
function Words({ l, owned }: { l: Exclude<Loot, RoadItem>; owned: readonly string[] }) {
  if (l.kind === 'coins')
    return (
      <span className="rv-words">
        <Letters text="Coins!" className="t-stroke" from={CARD_COUNT_MS - 200} />
      </span>
    );
  if (l.kind === 'food')
    return (
      <span className="rv-words">
        <Letters text={FOOD_MAP[l.id].name} className="t-stroke" from={160} />
        <small>A snack for Duddley</small>
      </span>
    );
  if (l.kind === 'wild')
    return (
      <span className="rv-words">
        <Letters text="Pick one yourself!" className="t-stroke" from={260} />
        <small>{SWAP} doubles: good for any piece that is not golden</small>
      </span>
    );
  const s = setOf(l.id);
  const have = s.pictures.filter((p) => owned.includes(p.id)).length;
  return (
    <span className="rv-words is-piece">
      {l.isNew ? (
        <>
          <NewPiece id={l.id} owned={owned} />
          {have >= s.pictures.length ? (
            <Letters text={`${s.name} is full!`} className="t-stroke rv-full" from={900} each={34} />
          ) : (
            <small>{`${PICTURE_MAP[l.id].gold ? 'The rare one! ' : ''}${have} of ${s.pictures.length} for ${s.name}`}</small>
          )}
        </>
      ) : (
        <small>{l.coins ? `Your painting is finished: +${l.coins} coins` : `${SWAP} doubles are 1 piece of your choice`}</small>
      )}
    </span>
  );
}

/** Something to wear or to stick: silence, a shadow, and then… */
function Special({ l, step, onCat }: { l: RoadItem; step: Step; onCat: boolean }) {
  const r = shineOf(l);
  const style = { '--rc': r.color, '--rd': r.deep } as CSSProperties;
  return (
    <span className="rv-special" style={style}>
      {step === 'hush' && (
        <span className="rv-wait">
          <Letters text="Wait…" className="t-stroke" each={90} />
          <Letters text="there is more in there!" className="t-stroke-s" from={800} each={34} />
        </span>
      )}
      {step === 'shadow' && (
        <>
          <i className="rv-spot" />
          <span className="rv-shade">
            <ItemArt item={l} size={230} />
          </span>
          <b className="rv-what t-stroke">?</b>
        </>
      )}
      {(step === 'show' || step === 'out') && (
        <>
          {!onCat && (
            <span className="rv-slap">
              <ItemArt item={l} size={250} />
              <i className="rv-foil" />
            </span>
          )}
          <span className={`rv-ribbon ${onCat ? 'is-late' : ''}`}>
            <i />
            <Letters text={r.text} from={onCat ? 1000 : 120} each={46} />
          </span>
          <span className="rv-name">
            <Letters text={itemName(l)} className="t-stroke" from={onCat ? 1200 : 420} each={42} />
            <small style={{ animationDelay: `${onCat ? 1800 : 1000}ms` }}>{itemLine(l)}</small>
          </span>
        </>
      )}
    </span>
  );
}

/** What a thing looks like as a little token on the tray. */
export function LootToken({ l }: { l: Loot }) {
  if (l.kind === 'picture') return <PieceArt id={l.id} size={38} />;
  if (l.kind === 'food') return <FoodPic id={l.id} size={34} />;
  if (l.kind === 'wild') return <DoublesIcon size={30} />;
  if (l.kind === 'coins') return <CoinPile amount={200} size={34} />;
  return <ItemArt item={l} size={36} />;
}
