/**
 * Dudley's note on the screen. It may never be missed: the game waits while he
 * reads it out, it stays beside him above the cabinet with its pictures, it
 * turns red the moment something goes wrong, and when everything is inside but
 * the note is not done he asks before the door closes.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import '../../styles/wish.css';
import '../../styles/note.css';
import { usePlayerLook } from '../../app/nav';
import { usePortrait } from '../../cat/portraits';
import { haptic, sfx } from '../../core/feedback';
import { getImage } from '../../core/imageCache';
import { Btn, burstAt, coinShower } from '../../ui/components';
import { CheckIcon, CoinIcon, StarIcon } from '../../ui/icons';
import type { NoteView } from './engine';
import { GOODS, type GoodId } from './goods';
import type { FridgeLevel } from './logic';
import { noteText, type Note } from './notes';
import { goodThumb } from './thumbs';

/** **bold** in his sentences: the things and the places */
export const Bold = ({ text }: { text: string }) => <>{text.split('**').map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))}</>;

/** one grocery, as it looks on the shelf */
function Good({ id, v, state = '', children }: { id: GoodId; v: number; state?: string; children?: ReactNode }) {
  const [lost, setLost] = useState(false);
  const url = useMemo(() => (lost ? undefined : getImage(`good|${id}|${v}`)) ?? goodThumb(id, v, 200), [id, v, lost]);
  return (
    <span className={`fn-good ${state}`}>
      <img src={url} alt={GOODS[id].name} draggable={false} onError={() => setLost(true)} />
      {children}
    </span>
  );
}
const Tick = () => (
  <em className="fn-ok">
    <CheckIcon size={13} />
  </em>
);
const Heart = () => (
  <svg className="fn-heart" viewBox="0 0 32 30" aria-hidden>
    <path d="M16 27C4 19 2 13 2.500 9 3 4 10 .5 16 7c6-6.500 13-3 13.500 2 .5 4-1.500 10-13.500 18z" fill="#ff5f8f" stroke="#fff" strokeWidth="2.600" strokeLinejoin="round" />
  </svg>
);
const Bolt = () => (
  <svg className="fn-bolt" viewBox="0 0 24 32" aria-hidden>
    <path d="M14 1.500L3 18h7l-2.500 12.500L21 12h-7.500z" fill="#ffd23f" stroke="#7a3f12" strokeWidth="2.200" strokeLinejoin="round" />
  </svg>
);
/** nothing on top: a box that wants to land there, crossed out */
const NoBox = () => (
  <svg className="fn-nobox" viewBox="0 0 34 34" aria-hidden>
    <circle cx="17" cy="17" r="14.500" fill="#fff" stroke="#e8325f" strokeWidth="4" />
    <path d="M17 7v12M11.500 14l5.500 6 5.500-6M10 25h14" fill="none" stroke="#6b5a86" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7 7l20 20" stroke="#e8325f" strokeWidth="4" strokeLinecap="round" />
  </svg>
);
const Cushion = () => (
  <svg className="fn-cushion" viewBox="0 0 92 62" aria-hidden>
    <path d="M12 26c14-6 54-6 68 0 5 6 6 18 0 26-16 6-52 6-68 0-6-8-5-20 0-26z" fill="#ff8fb8" stroke="#a83c6b" strokeWidth="3" strokeLinejoin="round" />
    <path d="M20 29c14-4 38-4 52 0" fill="none" stroke="#ffc4da" strokeWidth="5" strokeLinecap="round" />
    {[[11, 27], [81, 27], [11, 51], [81, 51]].map(([x, y]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r="4.500" fill="#ffc93c" stroke="#a83c6b" strokeWidth="2" />
    ))}
    <ellipse cx="46" cy="45" rx="7" ry="5" fill="#fff" />
    {[[37, 38], [43, 35], [49, 35], [55, 38]].map(([x, y]) => (
      <circle key={x} cx={x} cy={y} r="2.700" fill="#fff" />
    ))}
    {[[62, 17, 15], [73, 9, 12]].map(([x, y, s]) => (
      <text key={x} x={x} y={y} fontSize={s} fontWeight="800" fill="#7a5af0" stroke="#fff" strokeWidth="3" paintOrder="stroke">
        z
      </text>
    ))}
  </svg>
);

/** what he asks, as a picture you understand without reading */
export function NotePicture({ level, note, view }: { level: FridgeLevel; note: Note; view?: NoteView | null }) {
  const good = (k: number, inside?: ReactNode) => {
    const t = level.things[note.things[k]];
    const state = !view ? '' : view.parts[k] ? 'is-ok' : view.here[k] ? '' : 'is-later';
    return (
      <Good key={k} id={t.good} v={t.v} state={state}>
        {view?.parts[k] && <Tick />}
        {state === 'is-later' && <small className="fn-later">later</small>}
        {inside}
      </Good>
    );
  };
  const many = note.things.length > 2 ? 'is-3' : '';
  switch (note.kind) {
    case 'nap':
      return (
        <span className="fn-pic">
          <Cushion />
        </span>
      );
    case 'friends':
      return (
        <span className="fn-pic on-plank">
          {good(0)}
          <Heart />
          {good(1)}
        </span>
      );
    case 'fight':
      return (
        <span className={`fn-pic is-fight ${many}`}>
          {note.things.map((_, k) => (
            <i className="fn-own" key={k}>
              {good(k)}
              {k > 0 && <Bolt />}
            </i>
          ))}
        </span>
      );
    case 'tower':
      return (
        <span className="fn-pic is-tower">
          {good(0)}
          {good(1)}
        </span>
      );
    case 'bare':
      return (
        <span className="fn-pic on-plank is-bare">
          {note.things.map((_, k) => good(k, <NoBox />))}
        </span>
      );
    case 'shelf':
      return (
        <span className={`fn-pic on-plank is-gold ${many}`}>
          {note.things.map((_, k) => good(k))}
          <StarIcon size={22} className="fn-goldstar" />
        </span>
      );
  }
}

const Reward = ({ coins, star }: { coins: number; star: boolean }) => (
  <div className="w-gift">
    {star && (
      <span className="is-star">
        <StarIcon size={24} /> a star
      </span>
    )}
    <span>
      <CoinIcon size={22} /> +{coins}
    </span>
  </div>
);

/** He reads his note out: everything stops for a moment. */
export function NoteCard({ level, note, first, again, coins, onGo }: { level: FridgeLevel; note: Note; first: boolean; again: boolean; coins: number; onGo: () => void }) {
  const cat = usePortrait(usePlayerLook(), 'bust', 256, true);
  const t = noteText(level, note);
  useEffect(() => {
    sfx('unlock', { gain: 0.8 });
    haptic('medium');
  }, []);
  return (
    <div className="w-moment fn-moment" role="dialog" aria-modal="true" aria-label="A note from Dudley">
      <i className="w-night" />
      <div className="fn-card">
        <div className="w-cat">
          <i className="w-halo" />
          {cat && <img src={cat} alt="" draggable={false} />}
        </div>
        <div className="w-ribbon ribbon">A note from Dudley</div>
        <h3>“{t.title}”</h3>
        <NotePicture level={level} note={note} />
        <p>
          <Bold text={t.text} />
        </p>
        <Reward coins={coins} star={first} />
        <Btn variant="gold" size="l" block shine sound="select" onClick={onGo}>
          {again ? 'GOT IT!' : 'I WILL DO IT!'}
        </Btn>
      </div>
    </div>
  );
}

/** The note beside him, above the cabinet: always there, and it knows how you are doing. */
export function NoteBar({ level, note, view, hidden, onOpen }: { level: FridgeLevel; note: Note; view: NoteView; hidden: boolean; onOpen: () => void }) {
  const t = noteText(level, note);
  // (a cushion that is still free is no news yet)
  const good = view.mood === 'done' || (view.mood === 'fine' && !!note.things.length);
  const bad = view.mood === 'broken' || view.aim === 'bad';
  const state = bad ? 'is-bad' : good ? 'is-good' : '';
  return (
    <button className={`fn-bar ${state} ${view.aim === 'good' ? 'is-near' : ''} ${hidden ? 'is-hidden' : ''}`} onClick={() => (sfx('open'), onOpen())} aria-label={`Dudley's note: ${t.short}. Tap to read it again`}>
      <i className="fn-tail" />
      <i className="fn-magnet" />
      <NotePicture level={level} note={note} view={view} />
      <span className="fn-say" key={bad ? 'bad' : good ? 'good' : 'todo'}>
        <small>{bad ? 'Oh no!' : good ? 'Just like that!' : "Dudley's note"}</small>
        <b className={(view.mood === 'broken' ? t.oops : t.short).length > 24 ? 'is-long' : ''}>{view.mood === 'broken' ? t.oops : t.short}</b>
      </span>
      <span className="fn-star">
        <StarIcon size={34} empty={!good || bad} />
        {good && !bad && <Tick />}
      </span>
    </button>
  );
}

/** Everything is inside, but not the way he asked: he says so, right where the basket was. */
export function NoteAsk({ level, note, hidden, onFinish }: { level: FridgeLevel; note: Note; hidden: boolean; onFinish: () => void }) {
  const head = usePortrait(usePlayerLook(), 'head', 256);
  const t = noteText(level, note);
  return (
    <div className={`fn-ask ${hidden ? 'is-hidden' : ''}`} role="status">
      {head && <img src={head} alt="" draggable={false} />}
      <div>
        <h3>My note is not done yet!</h3>
        <p>
          <Bold text={t.text} />
        </p>
        <p className="fn-tip">Move things around and the star is yours.</p>
        <Btn variant="cream" size="s" onClick={onFinish}>
          Finish without the star
        </Btn>
      </div>
    </div>
  );
}

/** It came true! */
export function NoteThanks({ level, note, coins, star }: { level: FridgeLevel; note: Note; coins: number; star: boolean }) {
  useEffect(() => {
    const el = document.querySelector('.fn-thanks');
    burstAt(el, 26, 190);
    sfx('coin', { delay: 0.5 });
    const t = setTimeout(() => coinShower(el, 12), 260);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className={`w-cheer is-yes fn-thanks ${note.kind === 'nap' ? 'is-low' : ''}`} role="status">
      <i className="w-rays" />
      <b className="t-stroke">{star ? 'You did it!' : 'Purrrfect!'}</b>
      <span>{noteText(level, note).hooray}</span>
      <span>
        {star && (
          <em>
            <StarIcon size={28} /> a star!
          </em>
        )}
        <em>
          <CoinIcon size={26} /> +{coins}
        </em>
      </span>
    </div>
  );
}
