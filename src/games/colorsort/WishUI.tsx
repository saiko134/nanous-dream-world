/**
 * Dudley's wishes on the screen: the moment he tells about a new one, the
 * golden card above the shelves that keeps count, the star or the sleeping
 * mouse at the tube it is about, and the party when it comes true.
 */
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import '../../styles/wish.css';
import { usePlayerLook } from '../../app/nav';
import { haptic, sfx } from '../../core/feedback';
import { usePortrait } from '../../cat/portraits';
import { Btn, CatAvatar, burstAt, coinShower } from '../../ui/components';
import { CheckIcon, CoinIcon, StarIcon } from '../../ui/icons';
import type { WishView } from './engine';
import type { Material } from './materials';
import { colorIn, signPath } from './palette';
import { WISHES } from './special';
import type { Wish } from './wishes';

const vars = (v: Record<string, string | number>) => v as CSSProperties;

function Sign({ m, n }: { m: Material; n: number }) {
  return (
    <canvas
      ref={(cv) => {
        const c = cv?.getContext('2d');
        if (!c) return;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, 36, 36);
        c.translate(18, 18);
        signPath(c, colorIn(m, n).sign, 12);
        c.lineJoin = 'round';
        c.lineWidth = 5;
        c.strokeStyle = 'rgba(40, 20, 70, 0.55)';
        c.stroke();
        c.fillStyle = '#fff';
        c.fill('evenodd');
      }}
      width={36}
      height={36}
    />
  );
}

/** a little tube: full of a colour, or empty */
function Tube({ m, color, signs, state = '', children }: { m: Material; color?: number; signs?: boolean; state?: string; children?: ReactNode }) {
  const c = color === undefined ? null : colorIn(m, color);
  return (
    <i className={`wt ${c ? '' : 'is-empty'} ${state}`} style={c ? vars({ '--hi': c.hi, '--base': c.base, '--lo': c.lo }) : undefined}>
      {c && signs && <Sign m={m} n={color!} />}
      {state === 'is-done' && (
        <em>
          <CheckIcon size={15} />
        </em>
      )}
      {children}
    </i>
  );
}

/** Dudley's toy mouse, fast asleep */
export function Mouse({ size = 40 }: { size?: number }) {
  return (
    <svg className="w-mouse" viewBox="0 0 64 44" width={size} height={size * 0.69} aria-hidden>
      <path d="M50 33c8 0 12-4 10-9" fill="none" stroke="#3a2659" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M50 33c8 0 12-4 10-9" fill="none" stroke="#ff9fbe" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 34c0-13 10-20 24-20s21 9 21 17c0 6-4 9-10 9H14c-4 0-6-2-6-6z" fill="#c9bfe8" stroke="#3a2659" strokeWidth="2.6" />
      <path d="M12 36c8 3 26 3 36 0" fill="none" stroke="#a596d4" strokeWidth="3" strokeLinecap="round" />
      <circle cx="26" cy="13" r="8.5" fill="#c9bfe8" stroke="#3a2659" strokeWidth="2.6" />
      <circle cx="26" cy="13" r="4.4" fill="#ffb3cd" />
      <circle cx="14" cy="16" r="6.5" fill="#b9add9" stroke="#3a2659" strokeWidth="2.6" />
      <path d="M16 28c1.4 1.8 4 1.8 5.4 0" fill="none" stroke="#3a2659" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="7.8" cy="31" r="2.6" fill="#ff7da8" stroke="#3a2659" strokeWidth="1.6" />
    </svg>
  );
}

/** a face that wants nothing to do with it */
const Yuck = () => (
  <svg className="wt-yuck" viewBox="0 0 32 32" aria-hidden>
    <circle cx="16" cy="16" r="13" fill="#a9d95c" stroke="#fff" strokeWidth="2.5" />
    <path d="M7 11l5 3-5 2M25 11l-5 3 5 2" fill="none" stroke="#33521a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10 21q6-3.4 12 0" fill="none" stroke="#33521a" strokeWidth="2.2" strokeLinecap="round" />
    <ellipse cx="17.5" cy="23.4" rx="2.7" ry="4" fill="#ff6f91" />
  </svg>
);

interface Told {
  /** what he says, in his own words */
  title: string;
  /** what you have to do */
  text: ReactNode;
  short: ReactNode;
}
function tell(w: Wish, m: Material, done = 0): Told {
  const name = (k: number) => <b className="w-color">{colorIn(m, k).name}</b>;
  switch (w.kind) {
    case 'order':
      return {
        title: 'My favourites first!',
        text: (
          <>
            Fill {name(w.colors[0])} first, then {name(w.colors[1])}
            {w.colors[2] !== undefined && <>, then {name(w.colors[2])}</>}. No other colour in between!
          </>
        ),
        short: <>Now fill {name(w.colors[Math.min(done, w.colors.length - 1)])}</>,
      };
    case 'spot':
      return { title: 'Serve it in my tube!', text: <>Fill {name(w.colors[0])} in the tube with my golden star, and nowhere else.</>, short: <>{name(w.colors[0])} in the star tube</> };
    case 'nap':
      return {
        title: 'Shhh… my mouse is asleep!',
        text: (
          <>
            Do not touch the tube he sleeps on until <b>{w.goal === 1 ? 'one tube is' : `${w.goal} tubes are`} full</b>.
          </>
        ),
        short: <>Leave his tube alone until {w.goal === 1 ? 'one is' : `${w.goal} are`} full</>,
      };
    case 'quick':
      return {
        title: 'I am SO hungry!',
        text: (
          <>
            Fill <b>{w.goal} tubes</b> within <b>{w.pours} pours</b>. Hurry, my tummy rumbles!
          </>
        ),
        short: <>Fill {w.goal} tubes, quick!</>,
      };
    case 'yuck':
      return {
        title: `Yuck, not ${colorIn(m, w.colors[0]).name}!`,
        text: (
          <>
            Fill <b>{w.goal} other colours</b> before you finish {name(w.colors[0])}. Keep it away as long as you can!
          </>
        ),
        short: <>{w.goal} others before {name(w.colors[0])}</>,
      };
  }
}

/** the wish as a little picture, with what is done already */
function Picture({ w, m, done, signs }: { w: Wish; m: Material; done: number; signs: boolean }) {
  if (w.kind === 'order')
    return (
      <span className="w-pic">
        {w.colors.map((c, i) => (
          <Tube key={i} m={m} color={c} signs={signs} state={i < done ? 'is-done' : i === done ? 'is-now' : 'is-later'} />
        ))}
      </span>
    );
  if (w.kind === 'spot')
    return (
      <span className="w-pic">
        <Tube m={m} color={w.colors[0]} signs={signs} state="is-now">
          <StarIcon size={24} className="wt-star" />
        </Tube>
      </span>
    );
  if (w.kind === 'nap')
    return (
      <span className="w-pic w-nap">
        <Tube m={m}>
          <Mouse size={34} />
        </Tube>
      </span>
    );
  return (
    <span className="w-pic">
      {Array.from({ length: w.goal }, (_, i) => (
        <Tube key={i} m={m} state={i < done ? 'is-done' : ''} />
      ))}
      {w.kind === 'yuck' && (
        <Tube m={m} color={w.colors[0]} signs={signs} state="is-yuck">
          <Yuck />
        </Tube>
      )}
    </span>
  );
}

/** He makes a wish: everything stops for a moment. */
export function WishCard({ wish, material, signs, first, coins, onGo }: { wish: WishView; material: Material; signs: boolean; first: boolean; coins: number; onGo: () => void }) {
  const cat = usePortrait(usePlayerLook(), 'bust', 256, true);
  const w = wish.now!;
  const t = tell(w, material);
  useEffect(() => {
    sfx('unlock', { gain: 0.8 });
    haptic('medium');
  }, []);
  return (
    <div className="w-moment" role="dialog" aria-modal="true" aria-label="Dudley makes a wish">
      <i className="w-night" />
      <i className="w-shoot" />
      <i className="w-shoot is-2" />
      <div className="w-card">
        <div className="w-cat">
          <i className="w-halo" />
          {cat && <img src={cat} alt="" draggable={false} />}
        </div>
        <div className="w-ribbon ribbon">{wish.asked ? 'One more wish!' : 'Dudley makes a wish'}</div>
        <h3>“{t.title}”</h3>
        <Picture w={w} m={material} done={0} signs={signs} />
        <p>{t.text}</p>
        <div className="w-gift">
          <span>
            <CoinIcon size={22} /> +{coins}
          </span>
          {first && (
            <span className="is-star">
              <StarIcon size={24} /> wishing star
            </span>
          )}
        </div>
        <Btn variant="gold" size="l" block shine sound="select" onClick={onGo}>
          {wish.asked ? 'OF COURSE!' : 'I WILL DO IT!'}
        </Btn>
      </div>
    </div>
  );
}

/** The golden card above the shelves. */
export function WishBar({ wish, material, signs, hidden, onOpen }: { wish: WishView; material: Material; signs: boolean; hidden: boolean; onOpen: () => void }) {
  const look = usePlayerLook();
  const w = wish.now;
  const t = w && tell(w, material, wish.done);
  const low = !!w?.pours && wish.left <= 3;
  return (
    <button className={`w-bar ${w ? 'is-on' : ''} ${hidden ? 'is-hidden' : ''}`} onClick={() => w && (sfx('open'), onOpen())} aria-label={w ? 'Look at the wish again' : 'Dudley'} disabled={!w}>
      <span className="w-face">
        <CatAvatar look={look} size={54} />
      </span>
      <span className="w-body" key={w ? wish.id : wish.over ? 'over' : 'think'}>
        <small>{w ? "Dudley's wish" : 'Dudley'}</small>
        <b>{t ? t.short : wish.over ? (wish.got ? 'Purrr… thank you!' : 'Next time, maybe?') : 'Hmm, let me think…'}</b>
      </span>
      {w ? (
        <>
          <Picture w={w} m={material} done={wish.done} signs={signs} />
          {!!w.pours && (
            <span className={`w-left ${low ? 'is-low' : ''}`} key={`l${wish.left}`} aria-label={`${wish.left} pours left`}>
              <b>{wish.left}</b>
              <small>left</small>
            </span>
          )}
        </>
      ) : (
        <span className="w-stars" aria-label={`${wish.got} of ${WISHES} wishes came true`}>
          {Array.from({ length: WISHES }, (_, i) => (
            <StarIcon key={i} size={26} empty={i >= wish.got} />
          ))}
        </span>
      )}
    </button>
  );
}

/** His star above the tube, or his mouse asleep on top of it. */
export function WishMark({ wish }: { wish: WishView }) {
  const at = wish.at;
  if (!wish.now || !at) return null;
  const nap = wish.now.kind === 'nap';
  const size = Math.max(30, at.w * (nap ? 0.95 : 0.72));
  return (
    <div className={`w-mark ${nap ? 'is-nap' : ''}`} style={{ left: at.x, top: at.y, ['--w' as string]: `${size}px` }} key={wish.id} aria-hidden>
      {nap ? (
        <>
          <Mouse size={size} />
          <i>z</i>
          <i>z</i>
        </>
      ) : (
        <StarIcon size={size} />
      )}
    </div>
  );
}

/** It came true! (or not) */
export function WishCheer({ yes, coins, star, onDone }: { yes: boolean; coins: number; star: boolean; onDone: () => void }) {
  useEffect(() => {
    const el = document.querySelector('.w-cheer');
    const t = [setTimeout(onDone, yes ? 2000 : 1500)];
    if (yes) {
      burstAt(el, 26, 190);
      t.push(setTimeout(() => coinShower(el, 12), 260));
      sfx('coin', { delay: 0.5 });
    } else sfx('close');
    return () => t.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={`w-cheer ${yes ? 'is-yes' : 'is-no'}`} role="status">
      {yes && <i className="w-rays" />}
      <b className="t-stroke">{yes ? 'Wish come true!' : 'Oh… never mind.'}</b>
      <span>
        {yes ? (
          <>
            <em>
              <CoinIcon size={26} /> +{coins}
            </em>
            {star && (
              <em>
                <StarIcon size={28} /> wishing star!
              </em>
            )}
          </>
        ) : (
          'Dudley loves you anyway.'
        )}
      </span>
    </div>
  );
}
