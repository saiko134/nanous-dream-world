/** In somebody else's house: walk through the rooms, stroke their Duddley, and leave a present on the floor. */
import { useEffect, useMemo, useRef, useState } from 'react';
import '../styles/home.css';
import { useNav } from '../app/nav';
import { ROOMS } from '../config/home';
import { FURN_MAP, houseLevel, houseTitle } from '../config/furniture';
import { audio } from '../core/audio/engine';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { formatNumber } from '../core/util';
import { NOTES, THANKS_A_DAY, VISIT_GIFTS } from '../core/visits';
import { houses, today, type OpenHouse } from '../services/houses';
import { stage } from '../three/stage';
import { Btn, Modal, burstAt, coinShower } from '../ui/components';
import { confetti } from '../ui/confetti';
import { BackIcon, CheckIcon, CoinIcon, HeartIcon } from '../ui/icons';
import { FoodPic, NEED_ICON } from '../ui/home';
import { PresentIcon } from '../screens/Street';
import { House, type Finger } from './house';
import { FlowerIcon, TreeHouseIcon } from './icons';

const HELLO = ['Meow! A visitor!', 'Come in, come in!', 'You smell like fish. I like you', 'Oh! Did you bring something?'];

export default function VisitScreen({ id, name }: { id: string; name: string }) {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const goHome = useNav((s) => s.goHome);
  const onTop = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'visit');
  const left = useGame((s) => s.leftPresent);
  const [host, setHost] = useState<OpenHouse | null>(null);
  const [state, setState] = useState<'knock' | 'in' | 'closed' | 'away'>('knock');
  const [room, setRoom] = useState(1);
  const [petted, setPetted] = useState(false);
  const [gifted, setGifted] = useState(false);
  const [pets, setPets] = useState(0);
  const [line, setLine] = useState<{ text: string; id: number } | null>(null);
  const [choose, setChoose] = useState(false);
  /** something you tapped: you can have one too */
  const [thing, setThing] = useState<{ id: string; at: number } | null>(null);
  const pane = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const house = useRef<House | null>(null);
  const strokes = useRef(0);
  const say = (text: string) => setLine({ text, id: Date.now() });
  useEffect(() => {
    if (!line) return;
    const t = setTimeout(() => setLine(null), 1600 + line.text.length * 45);
    return () => clearTimeout(t);
  }, [line]);
  useEffect(() => {
    if (!thing) return;
    const t = setTimeout(() => setThing(null), 4200);
    return () => clearTimeout(t);
  }, [thing]);

  useEffect(() => {
    let alive = true;
    const t0 = Date.now();
    houses.visit(id).then(
      (h) =>
        // the door does not open before you have knocked
        setTimeout(
          () => {
            if (!alive) return;
            if (!h) return setState('closed');
            setHost(h);
            setPetted(h.petted);
            setGifted(h.gifted);
            setPets(h.pets);
            setState('in');
          },
          Math.max(0, 900 - (Date.now() - t0)),
        ),
      () => alive && setState('away'),
    );
    return () => void (alive = false);
  }, [id]);

  const pet = useRef<() => void>(() => undefined);
  pet.current = () => {
    strokes.current++;
    if (strokes.current !== 2 || petted) return;
    setPetted(true);
    houses.nice(id, 'pet').then(
      (r) => {
        if (!r.ok) return;
        setPets((n) => n + 1);
        burstAt(pane.current?.querySelector('.vs-pets') ?? null, 14, 70);
        sfx('homeTask');
        haptic('success');
        say(`Purrr! I will tell ${name} you were here`);
      },
      // no connection: then it did not count, and you can try again
      () => setPetted(false),
    );
  };
  const go = useRef<(dir: -1 | 1) => void>(() => undefined);
  const open = useMemo(() => (host ? ROOMS.map((_, i) => i).filter((i) => host.home.house >= (ROOMS[i].level ?? 1)) : []), [host]);
  const enter = (i: number) => {
    if (i === room) return;
    setRoom(i);
    setThing(null);
    sfx('whoosh');
    house.current?.goTo(i);
  };
  go.current = (dir) => open.includes(room + dir) && enter(room + dir);
  const seen = useRef(0);

  useEffect(() => {
    if (!host || !view.current) return;
    const h = new House(
      { skin: host.skin, accessories: host.accessories },
      host.home,
      1,
      {
        ate: () => undefined,
        refused: () => undefined,
        petted: () => pet.current(),
        washing: () => undefined,
        washed: () => undefined,
        caught: () => undefined,
        missed: () => undefined,
        swipe: (dir) => go.current(dir),
        tapCat() {
          haptic('light');
          h.cat.play('tap');
          if (++seen.current % 3 === 0) say('Stroke me! Slowly…');
        },
        use: (what) => say(what === 'bed' ? 'That is my bed! …You may look' : what === 'tub' ? 'No bath today, I have a visitor!' : 'My bowl. Mine.'),
        switched: () => undefined,
        says: say,
        touched: (t) => setThing({ id: t.id, at: Date.now() }),
        head(x, y) {
          const b = bubble.current;
          if (!b) return;
          b.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
          b.style.setProperty('--shift', `${Math.round(Math.max(124, Math.min(h.w - 124, x)) - x)}px`);
        },
      },
      (r) => host.home.house >= (ROOMS[r].level ?? 1),
    );
    house.current = h;
    h.attach(view.current, true, () => undefined);
    h.insets = { top: 84, bottom: 150 };
    h.goTo(1, true);
    stage.activate(h.handle);
    audio.setTheme('home');
    if (import.meta.env.DEV) Object.assign(window, { __visit: h });
    const t = setTimeout(() => {
      h.cat.play('meow');
      sfx('meow');
      say(HELLO[Math.floor(Math.random() * HELLO.length)]);
    }, 1100);
    return () => {
      clearTimeout(t);
      house.current = null;
      h.dispose();
      if (useNav.getState().tab !== 1) audio.setTheme('hub');
    };
  }, [host]);
  useEffect(() => {
    const h = house.current;
    if (!h) return;
    if (onTop) stage.activate(h.handle);
    stage.setPaused(h.handle, !onTop);
  }, [onTop]);

  const finger = (e: { clientX: number; clientY: number }): Finger => {
    const r = view.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, cx: e.clientX, cy: e.clientY };
  };
  const leave = (gift: string, note: number) => {
    setChoose(false);
    setGifted(true);
    houses.nice(id, 'gift', gift, note).then(
      (r) => {
        if (!r.ok) {
          say(r.reason === 'today' ? 'You gave me something already today!' : 'So many presents! Come back tomorrow');
          return;
        }
        sfx('whoosh');
        house.current?.present(note, () => {
          house.current?.cat.play('victory');
          confetti(50);
          say(gift === 'coins' ? `For ${name}? How kind!` : `Is that ${VISIT_GIFTS.find((g) => g.id === gift)!.name.toLowerCase()} I smell?`);
          const coins = left(today());
          if (coins)
            setTimeout(() => {
              coinShower(pane.current?.querySelector('.vs-foot') ?? null, 12, 0.6);
              sfx('coin');
            }, 700);
        });
      },
      () => {
        setGifted(false);
        say('No connection… Try again in a moment');
      },
    );
  };

  const level = host ? houseLevel(host.cosy).level : 0;
  const def = thing ? FURN_MAP[thing.id] : null;
  return (
    <div className="full-screen vs-screen" ref={pane}>
      {state !== 'in' && (
        <div className={`vs-front is-abs is-${state}`}>
          <span className="vs-doorway">
            <i />
            <b>{name.slice(0, 1).toUpperCase()}</b>
          </span>
          <h2 className="t-stroke">{state === 'knock' ? 'Knock, knock…' : state === 'closed' ? 'Nobody opens' : 'No connection'}</h2>
          <p>{state === 'knock' ? `At ${name}’s front door` : state === 'closed' ? `${name} has not opened the door yet.` : 'Try again in a moment.'}</p>
          {state !== 'knock' && (
            <Btn variant="gold" sound="close" onClick={pop}>
              BACK
            </Btn>
          )}
        </div>
      )}
      <div
        className="home-view vs-view is-abs"
        ref={view}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          house.current?.down(finger(e));
        }}
        onPointerMove={(e) => house.current?.move(finger(e))}
        onPointerUp={(e) => house.current?.up(finger(e))}
        onPointerCancel={(e) => house.current?.up(finger(e))}
      />
      {state === 'in' && host && (
        <>
          <div className="hm-bubble is-abs" ref={bubble}>
            {line && (
              <div key={line.id}>
                <span className="hm-say">{line.text}</span>
              </div>
            )}
          </div>
          <header className="vs-head">
            <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
            <span className="vs-name">
              <b>{name}’s house</b>
              <small>
                Level {level} · {houseTitle(level)}
              </small>
            </span>
            <span className={`vs-pets ${petted ? 'is-on' : ''}`} aria-label={`${pets} strokes from visitors`}>
              <HeartIcon size={24} />
              <b>{formatNumber(pets)}</b>
            </span>
          </header>
          {def && (
            <button
              key={thing!.at}
              className="vs-thing"
              onClick={() => {
                sfx('open');
                useNav.setState({ wantShop: def.id });
                useNav.getState().closeAll();
                goHome();
              }}
            >
              <span>
                <b>{def.name}</b>
                <small>{def.price ? `${formatNumber(def.price)} coins` : def.price === 0 ? 'Every house has one' : 'Not for sale: you have to earn it'}</small>
              </span>
              {def.price ? <em>I want one!</em> : null}
            </button>
          )}
          <div className="vs-foot">
            <nav className="vs-rooms" aria-label="Rooms">
              {open.map((i) => {
                const r = ROOMS[i];
                const Icon = r.need ? NEED_ICON[r.need] : r.id === 'tree' ? TreeHouseIcon : FlowerIcon;
                return (
                  <button key={r.id} className={i === room ? 'on' : ''} onClick={() => enter(i)} aria-label={r.name}>
                    <Icon size={28} />
                  </button>
                );
              })}
            </nav>
            <div className="vs-do">
              <span className={petted ? 'is-done' : ''}>
                {petted ? <CheckIcon size={24} /> : <HeartIcon size={24} />}
                {petted ? 'Duddley loved it' : `Stroke ${name.length > 10 ? 'their' : `${name}’s`} Duddley`}
              </span>
              {gifted ? (
                <Btn variant="lav" sound="open" onClick={() => (pop(), useNav.getState().overlays.some((o) => o.kind === 'street') || push({ kind: 'street' }))}>
                  NEXT HOUSE
                </Btn>
              ) : (
                <Btn variant="gold" shine icon={<PresentIcon size={30} />} sound="open" onClick={() => setChoose(true)}>
                  LEAVE A PRESENT
                </Btn>
              )}
            </div>
          </div>
        </>
      )}
      {choose && <Choose name={name} onClose={() => setChoose(false)} onLeave={leave} />}
    </div>
  );
}

/** What is in it, and what is on the label. */
function Choose({ name, onClose, onLeave }: { name: string; onClose: () => void; onLeave: (gift: string, note: number) => void }) {
  const [gift, setGift] = useState(VISIT_GIFTS[0].id);
  const [note, setNote] = useState(0);
  const post = useGame((s) => s.home.post);
  const more = post.day !== today() || post.thanks < THANKS_A_DAY;
  return (
    <Modal title={`For ${name}`} onClose={onClose} className="vs-choose">
      <p>What is in it?</p>
      <div className="vs-gifts">
        {VISIT_GIFTS.map((g) => (
          <button key={g.id} className={gift === g.id ? 'on' : ''} onClick={() => (setGift(g.id), sfx('select'))} aria-pressed={gift === g.id}>
            {g.food ? <FoodPic id={g.food} size={54} /> : <CoinIcon size={42} />}
            <small>{g.name}</small>
          </button>
        ))}
      </div>
      <p>What do you write on it?</p>
      <div className="vs-notes">
        {NOTES.map((n, i) => (
          <button key={n} className={note === i ? 'on' : ''} onClick={() => (setNote(i), sfx('select'))} aria-pressed={note === i}>
            {n}
          </button>
        ))}
      </div>
      <Btn variant="gold" size="l" block shine sound={null} icon={<PresentIcon size={34} hue={note} />} onClick={() => onLeave(gift, note)}>
        LEAVE IT HERE
      </Btn>
      <small className="vs-free">It costs you nothing.{more ? ' Being kind even brings you 40 coins!' : ''}</small>
    </Modal>
  );
}
