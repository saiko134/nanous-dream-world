/**
 * HOME: Duddley's own house. The 3D rooms fill the screen; on top float what he
 * thinks, what you can give him, and how he is doing. Every meter at the
 * bottom is also the way to the room that takes care of it.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import '../styles/home.css';
import { useNav, usePlayerLook } from '../app/nav';
import { lookKey } from '../cat/portraits';
import { CARE_TASKS, FOODS, FOOD_MAP, HAPPY, LOW, PLAY_GOAL, ROOMS, TOYS, roomOf, type FoodId, type Need, type RoomId, type ToyId } from '../config/home';
import { GAMES, isLevelGame, type GameId } from '../config/games';
import { audio } from '../core/audio/engine';
import { collectDream, craving, eat, friendship, giftReady, inPantry, isFull, isHappy, lowNeeds, moodWord, napLeft, passTime, pet, playRound, toBed, waitingLevel, wake, wash, type HomeState } from '../core/care';
import { haptic, sfx } from '../core/feedback';
import { addJob } from '../core/idle';
import { nextLevelIndex, useGame } from '../core/store';
import { stage } from '../three/stage';
import { Btn, burstAt, coinShower } from '../ui/components';
import { CheckIcon, HeartIcon, LockIcon, PlayIcon, BrushIcon } from '../ui/icons';
import { FoodPic, NEED_ICON, useLiveHome } from '../ui/home';
import { GameLogo } from '../ui/Logo';
import { House, type Finger } from './house';
import { BallIcon, CartonIcon, DotIcon, DreamIcon, FeatherIcon, GiftIcon, LampIcon, ShowerIcon, SpongeIcon, TowelIcon } from './icons';
import { Decorate, FriendSheet, GiftSheet, Reward, TodaySheet, WinSheet, type Prize } from './panels';

type Sheet = 'today' | 'friend' | { win: FoodId } | null;

const TOY_ICON: Record<ToyId, (p: { size?: number }) => ReactNode> = { ball: BallIcon, feather: FeatherIcon, laser: DotIcon, box: CartonIcon };
const WASH = [
  { Icon: SpongeIcon, name: 'Soap', text: 'Rub him in until he is all foam' },
  { Icon: ShowerIcon, name: 'Rinse', text: 'Hold the shower over the foam' },
  { Icon: TowelIcon, name: 'Dry', text: 'Rub him dry and fluffy' },
];
/** his first words in every room */
const HELLO: Record<RoomId, string> = {
  kitchen: 'Hungry! Drag a snack up to my mouth',
  living: 'Welcome to my house! Stroke me, or pick a toy',
  bath: 'A bath? If you really have to…',
  bedroom: 'Tuck me in and I will dream something for you',
};
/** too sleepy to play below this */
const TIRED = 14;

/** Where everybody left the house: it stays like that until the app is closed. */
let lastRoom: number | null = null;

const firstRoom = () => {
  const h = passTime(useGame.getState().home);
  return h.asleep !== null ? 3 : ROOMS.findIndex((r) => r.need === (lowNeeds(h)[0] ?? 'fun'));
};

export default function HomeTab({ active }: { active: boolean }) {
  const home = useLiveHome();
  const tend = useGame((s) => s.tend);
  const look = usePlayerLook();
  const visit = useNav((s) => s.visit);

  const pane = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLCanvasElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const house = useRef<House | null>(null);
  const [ready, setReady] = useState(false);

  const shown = useRef(false);
  const [room, setRoom] = useState(() => lastRoom ?? firstRoom());
  const [toy, setToy] = useState<ToyId | null>(null);
  const [bath, setBath] = useState<{ step: number; part: number } | null>(null);
  const [row, setRow] = useState(0);
  const [line, setLine] = useState<{ text: string; id: number } | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [prize, setPrize] = useState<Prize | null>(null);
  const [deco, setDeco] = useState(false);
  const [dragging, setDragging] = useState<FoodId | null>(null);

  const asleep = home.asleep !== null;
  const roomId = ROOMS[room].id;
  const wish = craving(home.day);
  const friend = friendship(home.hearts);
  const gift = giftReady(home);
  const waiting = waitingLevel(home);

  const say = useCallback((text: string) => setLine({ text, id: Date.now() }), []);
  useEffect(() => {
    if (!line) return;
    const t = setTimeout(() => setLine(null), 1500 + line.text.length * 45);
    return () => clearTimeout(t);
  }, [line]);

  /* ---------------- what happens in the house ---------------- */

  /** a meter goes up: its ring sparkles; and tasks that are done now are celebrated */
  const after = useCallback(
    (before: HomeState, now: HomeState, need: Need) => {
      if (now.needs[need] - before.needs[need] > 4) burstAt(pane.current?.querySelector(`.hm-need-${need}`) ?? null, 9, 46);
      const done = now.done.find((t) => !before.done.includes(t));
      if (done) {
        setTimeout(() => {
          sfx('homeTask');
          say(now.done.length === CARE_TASKS.length ? 'All done for today! Your present is ready.' : `Today's list: ${now.done.length} of ${CARE_TASKS.length}`);
          burstAt(pane.current?.querySelector('.hm-day') ?? null, 10, 50);
        }, 900);
      } else if (!isHappy(before) && isHappy(now)) {
        setTimeout(() => {
          sfx('chime', { pitch: 4 });
          say('Duddley is happy! +20% coins in every game');
          burstAt(pane.current?.querySelector('.hm-friend') ?? null, 14, 70);
        }, 900);
      }
    },
    [say],
  );

  const hooks = useMemo(
    () => ({
      ate(id: FoodId) {
        const before = passTime(useGame.getState().home);
        const r = tend((h) => eat(h, id));
        after(before, r.home, 'food');
        if (r.craved) {
          say(`Exactly what I was dreaming of! +${r.coins} coins`);
          coinShower(pane.current?.querySelector('.hm-tray') ?? null, 12, 0.5);
          sfx('coin');
        }
      },
      refused: () => say('My tummy is full! Maybe later.'),
      petted() {
        tend((h) => ({ home: pet(h) }));
      },
      washing: (step: number, part: number) => setBath({ step, part }),
      washed() {
        const before = passTime(useGame.getState().home);
        const r = tend((h) => ({ home: wash(h) }));
        setBath(null);
        say('Squeaky clean!');
        after(before, r.home, 'clean');
      },
      caught(n: number) {
        const before = passTime(useGame.getState().home);
        const r = tend((h) => ({ home: playRound(h, true) }));
        setRow(n);
        after(before, r.home, 'fun');
      },
      missed() {
        tend((h) => ({ home: playRound(h, false) }));
        setRow(0);
      },
      swipe: (dir: -1 | 1) => go.current(dir),
      tapCat: () => tapCat.current(),
      use: (what: 'bowls' | 'tub' | 'bed', f: Finger) => use.current(what, f),
      head(x: number, y: number) {
        const b = bubble.current;
        if (!b) return;
        b.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
        // what he says stays on the screen, also when he stands at the edge
        const w = house.current?.w ?? 390;
        b.style.setProperty('--shift', `${Math.round(Math.max(124, Math.min(w - 124, x)) - x)}px`);
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  /* ---------------- the 3D house ---------------- */

  useEffect(() => {
    const state = passTime(useGame.getState().home);
    const h = new House(look, state.placed, room, hooks);
    house.current = h;
    // still behind another tab? Then the other rooms are built in quiet moments
    const build = () => {
      if (house.current === h && !shown.current && h.rooms.work()) addJob(build, () => house.current === h);
    };
    addJob(build, () => house.current === h);
    h.attach(view.current!, active, (on) => {
      const copy = still.current;
      if (!copy) return;
      if (!on && h.handle.ready) {
        // somebody else needs the picture maker: leave the last picture behind
        const r = stage.renderer!;
        r.render(h.scene, h.camera);
        const k = Math.min(1, 1.5 / r.getPixelRatio());
        copy.width = Math.max(1, Math.round(r.domElement.width * k));
        copy.height = Math.max(1, Math.round(r.domElement.height * k));
        copy.getContext('2d')?.drawImage(r.domElement, 0, 0, copy.width, copy.height);
      }
      copy.style.display = on ? 'none' : 'block';
    });
    h.goTo(room, true);
    h.coat.setDirt((70 - state.needs.clean) / 60);
    if (state.asleep !== null) h.sleep(true);
    setReady(true);
    if (import.meta.env.DEV) Object.assign(window, { __house: h });
    return () => {
      house.current = null;
      h.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const h = house.current;
    if (!h) return;
    if (active) {
      stage.activate(h.handle);
      h.rooms.setSky();
      // the first visit starts where he needs you most
      if (!shown.current && lastRoom === null) {
        const start = firstRoom();
        lastRoom = start;
        if (start !== room) {
          setRoom(start);
          h.goTo(start, true);
        }
      }
      shown.current = true;
    }
    stage.setPaused(h.handle, !active);
  }, [active]);

  const key = lookKey(look);
  useEffect(() => {
    house.current?.setLook(look);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // the panel at the bottom has its own height in every room: the picture makes room for it
  useEffect(() => {
    const el = bottom.current!;
    const fit = () => {
      const h = house.current;
      if (!h) return;
      h.insets = { top: deco ? 8 : 78, bottom: el.offsetHeight };
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready, deco]);

  // what he needs shows on him
  const dirt = Math.round(Math.max(0, 70 - home.needs.clean) / 6);
  useEffect(() => {
    const h = house.current;
    if (h && !h.washing.active) h.coat.setDirt((dirt * 6) / 60);
  }, [dirt, bath]);
  const full = isFull(home);
  useEffect(() => {
    if (house.current) house.current.full = full;
  }, [full]);

  // a nap that ended by itself
  useEffect(() => {
    const h = house.current;
    if (!h) return;
    if (!asleep && h.asleep) h.wake();
    if (asleep && !h.asleep) h.sleep();
  }, [asleep]);
  useEffect(() => {
    if (!asleep) return;
    // to the second: the store catches up when the nap is over
    const t = setTimeout(() => tend((x) => ({ home: x })), napLeft(home) * 60_000 + 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asleep, active]);

  // its own music, and a lullaby while he sleeps
  useEffect(() => {
    if (!active) return;
    audio.setTheme(asleep ? 'lullaby' : 'home');
    return () => {
      if (!useNav.getState().session) audio.setTheme('hub');
    };
  }, [active, asleep]);
  useEffect(() => {
    if (!active || !asleep || room !== 3) return;
    const t = setInterval(() => sfx('homeSnore'), 5200);
    return () => clearInterval(t);
  }, [active, asleep, room]);

  /* ---------------- moving around ---------------- */

  const enter = useCallback((i: number) => {
    const next = Math.max(0, Math.min(ROOMS.length - 1, i));
    setRoom((now) => {
      if (now !== next) sfx('whoosh');
      return next;
    });
    lastRoom = next;
    setToy(null);
    setBath(null);
    setRow(0);
    house.current?.goTo(next);
  }, []);
  const go = useRef<(dir: -1 | 1) => void>(() => undefined);
  go.current = (dir) => enter(room + dir);
  useEffect(() => {
    if (!visit || !active) return;
    enter(roomOf(visit));
    useNav.setState({ visit: null });
  }, [visit, active, enter]);

  const taps = useRef(0);
  const tapCat = useRef<() => void>(() => undefined);
  tapCat.current = () => {
    const h = house.current;
    if (!h) return;
    haptic('light');
    if (asleep) {
      say('Zzz… (hold on, he is dreaming)');
      return;
    }
    taps.current++;
    h.cat.play('tap');
    if (taps.current % 4 === 0) say('Stroke me, that is even nicer');
  };

  const use = useRef<(what: 'bowls' | 'tub' | 'bed', f: Finger) => void>(() => undefined);
  use.current = (what, f) => {
    if (deco) return;
    if (what === 'bowls') {
      if (house.current?.feeding.take('kibble', f, true)) setLine(null);
    } else if (what === 'tub') startBath();
    else goodNight();
  };

  // the first time in a room he tells you what it is for
  const flags = useGame((s) => s.flags);
  const hint = `home:${roomId}`;
  useEffect(() => {
    if (!active || asleep || flags[hint]) return;
    const t = setTimeout(() => {
      if (house.current?.busy) return;
      useGame.getState().setFlag(hint);
      say(HELLO[roomId]);
      house.current?.cat.play('meow');
    }, 1400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, asleep, hint]);

  const finger = (e: { clientX: number; clientY: number }): Finger => {
    const r = view.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, cx: e.clientX, cy: e.clientY };
  };

  /* ---------------- care ---------------- */

  const startBath = () => {
    const h = house.current;
    if (!h || h.washing.active) return;
    setLine(null);
    setBath({ step: 0, part: 0 });
    h.washing.start();
  };
  const pickToy = (id: ToyId) => {
    const h = house.current;
    if (!h) return;
    if (home.needs.sleep < TIRED) {
      h.cat.play('yawn');
      say('Too sleepy to play…');
      sfx('nap');
      return;
    }
    setRow(0);
    setLine(null);
    if (toy === id) {
      setToy(null);
      h.begin(null);
      h.home();
      return;
    }
    setToy(id);
    h.play(id);
  };
  const goodNight = () => {
    if (home.needs.sleep > 97) {
      house.current?.cat.play('nod');
      say('I am wide awake! Shall we play?');
      sfx('homeNope');
      return;
    }
    const before = passTime(useGame.getState().home);
    house.current?.sleep();
    const r = tend((h) => ({ home: toBed(h) }));
    after(before, r.home, 'sleep');
  };
  const wakeUp = () => tend((h) => ({ home: wake(h) }));
  const openDream = (from: Element | null) => {
    const r = tend((h) => collectDream(h));
    sfx('homeGift');
    haptic('success');
    burstAt(from, 18, 90);
    if (r.coins) {
      coinShower(from, 12, 0.5);
      say(`A sweet dream: +${r.coins} coins`);
    } else say('What a lovely dream');
  };

  /* ---------------- the thought above his head ---------------- */

  const low = lowNeeds(home).filter((n) => ROOMS[room].need !== n);
  const quiet = !asleep && !bath && !toy && !deco && !dragging;
  let thought: ReactNode = null;
  if (line) thought = <span className="hm-say">{line.text}</span>;
  else if (home.dream && !asleep && quiet)
    thought = (
      <button className="hm-thought is-dream" onClick={(e) => openDream(e.currentTarget)} aria-label="Collect his dream">
        <DreamIcon size={44} />
      </button>
    );
  else if (quiet && low.length) {
    const Icon = NEED_ICON[low[0]];
    thought = (
      <button className="hm-thought" onClick={() => enter(ROOMS.findIndex((r) => r.need === low[0]))} aria-label={`He would like: ${low[0]}`}>
        <Icon size={38} />
      </button>
    );
  } else if (quiet && !home.craved && !full)
    thought = (
      <button
        className="hm-thought"
        aria-label={`He is craving ${FOOD_MAP[wish].name}`}
        onClick={() => {
          sfx('open');
          if (inPantry(home, wish)) enter(0);
          else setSheet({ win: wish });
        }}
      >
        <FoodPic id={wish} size={44} />
      </button>
    );

  const startGame = useNav((s) => s.startGame);
  const play = (game: GameId) => {
    sfx('select');
    haptic('medium');
    startGame(game, isLevelGame(game) ? nextLevelIndex(useGame.getState(), game) : 0);
  };

  return (
    <div className={`home ${asleep && room === 3 ? 'is-night' : ''} ${deco ? 'is-deco' : ''}`} ref={pane}>
      <div
        className="home-view"
        ref={view}
        data-noswipe
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          house.current?.down(finger(e));
        }}
        onPointerMove={(e) => house.current?.move(finger(e))}
        onPointerUp={(e) => house.current?.up(finger(e))}
        onPointerCancel={(e) => house.current?.up(finger(e))}
      >
        <canvas ref={still} className="cat-still" width={1} height={1} aria-hidden style={{ display: 'none' }} />
      </div>

      <div className="hm-bubble" ref={bubble}>
        <div key={line?.id ?? 'think'}>{thought}</div>
      </div>

      {!deco && (
        <div className="hm-top">
          <button
            className={`hm-friend ${waiting ? 'is-ready' : ''}`}
            onClick={() => {
              sfx('open');
              setSheet('friend');
            }}
            aria-label={`Friendship level ${friend.level}`}
          >
            <span className="hm-heart">
              <HeartIcon size={44} />
              <b>{friend.level}</b>
            </span>
            <span className="hm-fmid">
              <b>{moodWord(home)}</b>
              <span className="hm-bar">
                <i style={{ width: `${Math.max(4, (friend.into / friend.need) * 100)}%` }} />
              </span>
            </span>
            {waiting ? <em>OPEN</em> : isHappy(home) && <em className="is-coins">+20%</em>}
          </button>
          <button
            className={`hm-round hm-day ${gift ? 'is-ready' : ''}`}
            onClick={() => {
              sfx('open');
              setSheet('today');
            }}
            aria-label={gift ? 'Your present is ready' : `Today: ${home.done.length} of ${CARE_TASKS.length} done`}
          >
            {home.gift ? <CheckIcon size={26} /> : <GiftIcon size={32} />}
            <small>{gift ? 'OPEN' : home.gift ? 'done' : `${home.done.length}/${CARE_TASKS.length}`}</small>
          </button>
          <button
            className="hm-round hm-brush"
            onClick={() => {
              sfx('open');
              house.current?.stopAll();
              setToy(null);
              setBath(null);
              setDeco(true);
            }}
            aria-label="Decorate"
          >
            <BrushIcon size={28} />
          </button>
        </div>
      )}

      {row > 1 && toy && (
        <div className="hm-row" key={row}>
          <b>{row}</b>
          <small>{row >= 10 ? 'on fire!' : 'in a row'}</small>
        </div>
      )}

      <div className="hm-bottom" ref={bottom}>
        {deco ? (
          <Decorate house={house.current!} home={home} room={room} onRoom={enter} onClose={() => setDeco(false)} />
        ) : (
          <>
            <div className="hm-tray" key={asleep && room !== 3 ? 'away' : roomId}>
              {asleep && room !== 3 ? (
                <div className="hm-line">
                  <span className="hm-grow">
                    <b>Shh…</b>
                    <small>Duddley is asleep. Awake in {nap(home)}.</small>
                  </span>
                  <Btn variant="lav" size="s" onClick={() => enter(3)}>
                    To his bed
                  </Btn>
                </div>
              ) : roomId === 'kitchen' ? (
                <Pantry
                  home={home}
                  wish={home.craved ? null : wish}
                  held={dragging}
                  onTake={(id, e, fly) => {
                    const h = house.current;
                    if (!h) return false;
                    if (!inPantry(home, id)) {
                      setSheet({ win: id });
                      sfx('open');
                      return false;
                    }
                    const f = finger(e);
                    const ok = h.feeding.take(id, fly ? f : lift(f), fly);
                    if (ok) setLine(null);
                    if (ok && !fly) setDragging(id);
                    return ok;
                  }}
                  onMove={(e) => house.current?.feeding.move(lift(finger(e)), true)}
                  onDrop={(e) => {
                    house.current?.feeding.release(finger(e));
                    setDragging(null);
                  }}
                />
              ) : roomId === 'living' ? (
                <div className="hm-toys">
                  {TOYS.map((t) => {
                    const Icon = TOY_ICON[t.id];
                    const locked = friend.level < t.level;
                    return (
                      <button
                        key={t.id}
                        className={`hm-tile ${toy === t.id ? 'on' : ''} ${locked ? 'is-locked' : ''}`}
                        onClick={() => {
                          if (locked) {
                            sfx('error');
                            say(`The ${t.name.toLowerCase()} comes at friendship level ${t.level}`);
                            return;
                          }
                          haptic('light');
                          pickToy(t.id);
                        }}
                      >
                        <Icon size={44} />
                        <small>{t.name}</small>
                        {locked && (
                          <em>
                            <LockIcon size={14} /> {t.level}
                          </em>
                        )}
                      </button>
                    );
                  })}
                  <p className="hm-hint">{toy ? TOYS.find((t) => t.id === toy)!.hint : home.done.includes('play') ? 'Pick a toy, or stroke him softly.' : `Pick a toy! ${Math.min(home.plays, PLAY_GOAL)} of ${PLAY_GOAL} catches today`}</p>
                </div>
              ) : roomId === 'bath' ? (
                bath ? (
                  <div className="hm-wash">
                    {WASH.map((w, i) => (
                      <span key={w.name} className={`hm-step ${i === bath.step ? 'on' : i < bath.step ? 'done' : ''}`}>
                        <Ring part={i < bath.step ? 1 : i === bath.step ? bath.part : 0} />
                        <w.Icon size={36} />
                        {i < bath.step && <CheckIcon size={20} className="hm-tick" />}
                        <small>{w.name}</small>
                      </span>
                    ))}
                    <p className="hm-hint">{WASH[bath.step].text}</p>
                  </div>
                ) : (
                  <div className="hm-line">
                    <span className="hm-grow">
                      <b>{home.needs.clean < 40 ? 'Somebody rolled in the mud!' : home.needs.clean < 75 ? 'Time for a bath?' : 'Fresh as a daisy'}</b>
                      <small>Soap, rinse and rub him dry.</small>
                    </span>
                    <Btn variant="gold" shine={home.needs.clean < 75} sound={null} onClick={startBath}>
                      BATH TIME
                    </Btn>
                  </div>
                )
              ) : asleep ? (
                <Dreaming home={home} onWake={wakeUp} onPlay={play} />
              ) : (
                <div className="hm-line">
                  <span className="hm-grow">
                    <b>{home.needs.sleep < 35 ? 'He can hardly keep his eyes open' : home.needs.sleep < 80 ? 'A little nap?' : 'He is not tired yet'}</b>
                    <small>Tuck him in. He leaves you a dream when he wakes up.</small>
                  </span>
                  <Btn variant="gold" shine={home.needs.sleep < 60} sound={null} icon={<LampIcon size={24} />} onClick={goodNight}>
                    GOOD NIGHT
                  </Btn>
                </div>
              )}
            </div>
            <div className="hm-needs">
              {ROOMS.map((r, i) => {
                const Icon = NEED_ICON[r.need];
                const v = home.needs[r.need];
                return (
                  <button
                    key={r.id}
                    className={`hm-need hm-need-${r.need} ${i === room ? 'on' : ''} ${v < LOW && !asleep ? 'is-low' : ''} ${v >= HAPPY ? 'is-good' : ''}`}
                    onClick={() => {
                      haptic('light');
                      if (i === room) sfx('tap');
                      else enter(i);
                    }}
                    aria-label={`${r.name}: ${r.label} ${Math.round(v)}%`}
                  >
                    <span className="hm-nring">
                      <Ring part={v / 100} />
                      <Icon size={34} />
                    </span>
                    <small>{r.label}</small>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {sheet === 'today' && gift && !prize && (
        <GiftSheet
          onClose={() => setSheet(null)}
          onOpened={(p) => {
            setSheet(null);
            setPrize(p);
          }}
        />
      )}
      {sheet === 'today' && !gift && (
        <TodaySheet
          home={home}
          onClose={() => setSheet(null)}
          onRoom={(r) => {
            setSheet(null);
            if (r) enter(roomOf(r));
            else useNav.getState().setTab(0);
          }}
        />
      )}
      {sheet === 'friend' && (
        <FriendSheet
          home={home}
          onClose={() => setSheet(null)}
          onOpened={(p) => {
            setSheet(null);
            setPrize(p);
          }}
        />
      )}
      {sheet && typeof sheet === 'object' && <WinSheet id={sheet.win} home={home} onClose={() => setSheet(null)} onPlay={play} />}
      {prize && (
        <Reward
          prize={prize}
          onClose={() => setPrize(null)}
          onPlace={(id, r) => {
            setPrize(null);
            useGame.getState().placeDecor(id);
            enter(roomOf(r));
            setTimeout(() => house.current?.rooms.place(id.slice(0, id.indexOf('-')), id, true), 500);
            sfx('itemPop');
          }}
        />
      )}
    </div>
  );
}

/** a finger would hide it: you hold it a little above */
const lift = (f: Finger): Finger => ({ ...f, y: f.y - 44 });

const nap = (h: HomeState) => {
  const m = napLeft(h);
  return m < 1 ? 'less than a minute' : `${Math.ceil(m)} minutes`;
};

export function Ring({ part }: { part: number }) {
  return (
    <svg className="hm-ring" viewBox="0 0 44 44" aria-hidden>
      <circle cx="22" cy="22" r="19" />
      <circle className="on" cx="22" cy="22" r="19" pathLength={100} strokeDasharray={`${Math.max(0, Math.min(1, part)) * 100} 100`} />
    </svg>
  );
}

/** The shelf with food: drag it to his mouth, or tap to let it fly there. */
function Pantry({ home, wish, held, onTake, onMove, onDrop }: { home: HomeState; wish: FoodId | null; held: FoodId | null; onTake: (id: FoodId, e: { clientX: number; clientY: number }, fly: boolean) => boolean; onMove: (e: { clientX: number; clientY: number }) => void; onDrop: (e: { clientX: number; clientY: number }) => void }) {
  const drag = useRef<{ id: FoodId; x: number; y: number; taken: boolean } | null>(null);
  // what you have comes first, then what you can win
  const [order] = useState(() => [...FOODS].sort((a, b) => Number(!!inPantry(home, b.id)) - Number(!!inPantry(home, a.id)) || Number(b.id === wish) - Number(a.id === wish)).map((f) => f.id));
  return (
    <div className="hm-pantry h-scroll">
      {order.map((id) => {
        const n = inPantry(home, id);
        const f = FOOD_MAP[id];
        return (
          <button
            key={id}
            className={`hm-tile hm-food ${n ? '' : 'is-out'} ${held === id ? 'is-held' : ''} ${wish === id ? 'is-wish' : ''}`}
            onPointerDown={(e) => {
              drag.current = { id, x: e.clientX, y: e.clientY, taken: false };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              if (d.taken) return onMove(e);
              const dx = e.clientX - d.x;
              const dy = e.clientY - d.y;
              if (dy < -9 && Math.abs(dy) > Math.abs(dx) * 0.7) {
                if (!n) return;
                d.taken = onTake(id, e, false);
                if (d.taken) e.currentTarget.setPointerCapture(e.pointerId);
                else drag.current = null;
              }
            }}
            onPointerUp={(e) => {
              const d = drag.current;
              if (d?.taken) onDrop(e);
              if (d) setTimeout(() => (drag.current = null));
            }}
            onPointerCancel={(e) => {
              if (drag.current?.taken) onDrop(e);
              drag.current = null;
            }}
            onClick={(e) => {
              if (drag.current?.taken) return;
              onTake(id, e, true);
            }}
            aria-label={n ? `Give ${f.name}` : `Win ${f.name}`}
          >
            <FoodPic id={id} size={54} />
            <small>{f.name}</small>
            {n ? <em className={n === Infinity ? 'is-lots' : ''}>{n === Infinity ? '∞' : n}</em> : <em className="is-win">WIN</em>}
          </button>
        );
      })}
    </div>
  );
}

/** While he sleeps there is time for a game. */
function Dreaming({ home, onWake, onPlay }: { home: HomeState; onWake: () => void; onPlay: (g: GameId) => void }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 5000);
    return () => clearInterval(t);
  }, []);
  const now = passTime(home);
  // the game that gives what he has least of
  const food = FOODS.filter((f) => f.from && f.from !== 'gift').sort((a, b) => (home.pantry[a.id] ?? 0) - (home.pantry[b.id] ?? 0))[0];
  const game = food.from as GameId;
  return (
    <div className="hm-dreaming">
      <div className="hm-line">
        <span className="hm-grow">
          <b>Sweet dreams…</b>
          <small>He wakes up in {nap(now)}</small>
        </span>
        <Btn variant="lav" size="s" sound={null} onClick={onWake}>
          Wake him
        </Btn>
      </div>
      <button className="hm-meanwhile" onClick={() => onPlay(game)}>
        <GameLogo game={game} width={84} />
        <span className="hm-grow">
          <b>Meanwhile: win {FOOD_MAP[food.id].name}</b>
          <small>Play {GAMES[game].name} for his breakfast</small>
        </span>
        <FoodPic id={food.id} size={42} />
        <i className="hm-go">
          <PlayIcon size={22} />
        </i>
      </button>
    </div>
  );
}

