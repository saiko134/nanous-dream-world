/**
 * The hub: top bar, four swipeable tabs (PLAY · HOME · LOCKER · SHOP) and the
 * bottom navigation. Hidden while a game is running.
 */
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { LAST_TAB, TAB, isFloating, useMenu, useNav, usePlayerLook } from '../app/nav';
import { addJob, holdJobs } from '../core/idle';
import { eveFlag, newYear } from '../config/newyear';
import { canTurn } from '../core/wheel';
import { fetchPost } from '../services/houses';
import { SEEN_FLAG } from '../config/updates';
import { MOON_ON, seasonNow } from '../config/seasons';
import { liveVolume } from '../config/album';
import { BEN_AWAKE, BEN_SEEN } from '../config/bigben';
import { isTicking } from '../core/bigben';
import { lookAtClock } from '../services/bigben';
import { PASS_ENDS, SEASON_FLAG, dayKey, passOver, waitingTiers } from '../config/battlepass';
import { useGame, totalTrophies } from '../core/store';
import { GOLD_GIFT, giftOnItsWay } from '../core/gifts';
import { CatAvatar, CoinPill, TrophyPill, Btn } from '../ui/components';
import { RankLine, useWaitingStep } from '../ui/moonHub';
import { GearIcon, PodiumIcon, TabHomeIcon, TabLockerIcon, TabPlayIcon, TabShopIcon } from '../ui/icons';
import { useHomeCalls } from '../ui/home';
import { SkyBackdrop } from '../ui/Logo';
import { SKIN_MAP } from '../config/cosmetics';
import { sfx, haptic } from '../core/feedback';
import { preparePass } from '../ui/pass';
import { useBen } from '../ui/bigben';
import { useParcels } from '../ui/collect';
import { chestsToOpen, roadCalls } from '../core/road';
import { fetchPictures } from '../pwa/register';
import { mustUpdate } from '../pwa/update';
import { CODE_SEEN, HAS_BACKUP } from '../services/backup';
import { PlayTab } from './PlayTab';
import { LockerTab } from './LockerTab';
import { seenFlag, shopDay } from '../config/shop';
import { ShopTab } from './ShopTab';

/** the 3D house comes along only when somebody opens it (or in a quiet moment) */
const loadHome = () => import('../home/HomeTab');
const HomeTab = lazy(loadHome);

const TABS: { label: string; Icon: ComponentType<{ className?: string }> }[] = [
  { label: 'PLAY', Icon: TabPlayIcon },
  { label: 'HOME', Icon: TabHomeIcon },
  { label: 'LOCKER', Icon: TabLockerIcon },
  { label: 'SHOP', Icon: TabShopIcon },
];

export function TopBar() {
  const look = usePlayerLook();
  const name = useGame((s) => s.profile?.name ?? '');
  const coins = useGame((s) => s.coins);
  const trophies = useMenu((s) => totalTrophies(s));
  const push = useNav((s) => s.push);
  const setTab = useNav((s) => s.setTab);
  // as soon as there is something to lose
  const unseenCode = useMenu((s) => HAS_BACKUP && !s.flags[CODE_SEEN] && Object.keys(s.records).length >= 3);
  return (
    <header className="topbar">
      <button
        className="tb-profile"
        onClick={() => {
          sfx('open');
          haptic('soft');
          push({ kind: 'profile' });
        }}
        aria-label="Open profile"
      >
        <CatAvatar look={look} size={50} rarity={SKIN_MAP[look.skin as keyof typeof SKIN_MAP]?.rarity ?? 'common'} />
        <span className="tb-id">
          <b className="t-stroke-s">{name}</b>
          {MOON_ON ? <RankLine /> : <TrophyPill value={trophies} />}
        </span>
      </button>
      <div className="tb-right">
        <CoinPill
          value={coins}
          onClick={() => {
            sfx('tab');
            setTab(TAB.shop);
          }}
        />
        <Btn round size="s" variant="lav" className="tb-btn" icon={<PodiumIcon />} sound="leaderboard" ariaLabel="Leaderboard" onClick={() => push({ kind: 'leaderboard' })} />
        <span className="tb-dot">
          <Btn round size="s" variant="lav" className="tb-btn" icon={<GearIcon />} sound="open" ariaLabel="Settings" onClick={() => push({ kind: 'settings' })} />
          {unseenCode && <i />}
        </span>
      </div>
    </header>
  );
}

export function BottomNav() {
  const tab = useNav((s) => s.tab);
  const setTab = useNav((s) => s.setTab);
  const badges: Record<number, number> = { [TAB.play]: useParcels().length + useBen().waiting.length + useMenu((s) => roadCalls(s.road) + (canTurn(s.wheel) ? 1 : 0)), [TAB.locker]: useMenu((s) => s.newItems.length), [TAB.home]: useHomeCalls() };
  // other things on the shelves today
  const newShop = useMenu((s) => !s.flags[seenFlag(shopDay())]);
  const [bounce, setBounce] = useState(-1);
  return (
    <nav className="bottomnav" role="tablist">
      {TABS.map((t, i) => (
        <button
          key={t.label}
          role="tab"
          aria-selected={tab === i}
          className={`bn-tab ${tab === i ? 'on' : ''} ${bounce === i ? 'bounce' : ''}`}
          onClick={() => {
            if (tab !== i) sfx('tab', { pitch: 0.9 + i * 0.1 });
            haptic('light');
            setTab(i);
            setBounce(i);
            setTimeout(() => setBounce(-1), 480);
          }}
        >
          <span className="bn-plate" />
          <span className="bn-icon">
            <t.Icon />
          </span>
          <span className="bn-label">{t.label}</span>
          {badges[i] > 0 && <span className="bn-badge">{badges[i]}</span>}
          {i === TAB.shop && newShop && <span className="bn-badge is-new">NEW</span>}
        </button>
      ))}
    </nav>
  );
}

/**
 * Horizontal pager with swipe between tabs. Elements with [data-noswipe] opt
 * out. The finger moves the track directly (no re-render), and only the tab in
 * view is drawn once everything stands still.
 */
function Pager({ tab, onChange, children }: { tab: number; onChange: (t: number) => void; children: React.ReactNode[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const place = (tabNow: number, px: number) => {
    track.current!.style.transform = `translate3d(calc(${-tabNow * 100}% + ${px}px), 0, 0)`;
  };
  /** show the neighbours while something moves, hide them again afterwards */
  const moving = (dragging: boolean) => {
    clearTimeout(rest.current);
    ref.current!.classList.add('is-moving');
    track.current!.classList.toggle('is-dragging', dragging);
    if (!dragging) rest.current = window.setTimeout(() => ref.current?.classList.remove('is-moving'), 480);
  };
  const shown = useRef(-1);
  useLayoutEffect(() => {
    if (shown.current >= 0 && shown.current !== tab) moving(false);
    shown.current = tab;
    place(tab, 0);
  }, [tab]);
  const st = useRef({ active: false, decided: false, horizontal: false, x: 0, y: 0, t: 0, dx: 0, suppress: false });

  useEffect(() => {
    const el = ref.current!;
    const down = (e: PointerEvent) => {
      st.current.suppress = false; // whatever happened before, a new touch starts clean
      const target = e.target as HTMLElement;
      if (target.closest('[data-noswipe], input, textarea, .h-scroll')) return;
      st.current = { active: true, decided: false, horizontal: false, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, suppress: false };
    };
    const move = (e: PointerEvent) => {
      const s = st.current;
      if (!s.active) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (!s.decided) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        s.decided = true;
        s.horizontal = Math.abs(dx) > Math.abs(dy) * 1.25;
        if (!s.horizontal) {
          s.active = false;
          return;
        }
      }
      s.dx = dx;
      s.suppress = true;
      const w = el.clientWidth;
      const tabNow = useNav.getState().tab;
      let d = dx;
      if ((tabNow === 0 && d > 0) || (tabNow === LAST_TAB && d < 0)) d *= 0.28; // rubber band
      holdJobs(200);
      moving(true);
      place(tabNow, Math.max(-w, Math.min(w, d)));
    };
    const up = () => {
      const s = st.current;
      if (!s.active) return;
      s.active = false;
      if (!s.horizontal) return;
      const w = el.clientWidth;
      const v = s.dx / Math.max(1, performance.now() - s.t);
      const tabNow = useNav.getState().tab;
      let next = tabNow;
      if (s.dx < -w * 0.2 || v < -0.55) next = Math.min(LAST_TAB, tabNow + 1);
      if (s.dx > w * 0.2 || v > 0.55) next = Math.max(0, tabNow - 1);
      moving(false);
      place(tabNow, 0);
      if (next !== tabNow) {
        sfx('tab', { pitch: 0.9 + next * 0.1 });
        haptic('light');
        onChange(next);
      }
    };
    const click = (e: MouseEvent) => {
      if (st.current.suppress) {
        e.stopPropagation();
        e.preventDefault();
        st.current.suppress = false;
      }
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true);
    };
  }, [onChange]);

  return (
    <div className="pager" ref={ref}>
      <div className="pager-track" ref={track}>
        {children.map((c, i) => (
          <section className="pane" key={i} aria-hidden={tab !== i}>
            {c}
          </section>
        ))}
      </div>
    </div>
  );
}

/** one announcement per visit to the hub, never two on top of each other */
let announced = false;
/** so many chests waited when Dudley last brought them */
let told = 0;
/** the day the wheel came to the front by itself */
let offered = '';
/** so many rewards of the pass waited when we last said so */
let reminded = 0;

export function Hub({ hidden }: { hidden: boolean }) {
  const tab = useNav((s) => s.tab);
  const setTab = useNav((s) => s.setTab);
  const overlays = useNav((s) => s.overlays.length);
  const covered = useNav((s) => s.overlays.some((o) => !isFloating(o)));
  const push = useNav((s) => s.push);
  // mount heavy tabs lazily, keep them alive afterwards
  const [seen, setSeen] = useState<boolean[]>(() => TABS.map((_, i) => i === TAB.play));
  useEffect(() => {
    if (!seen[tab]) setSeen((s) => s.map((v, i) => v || i === tab));
  }, [tab, seen]);
  const active = !hidden && overlays === 0;

  // get the other tabs ready in a quiet moment, so opening them is instant
  useEffect(() => {
    const quiet = () => !useNav.getState().session;
    const t = setTimeout(() => {
      preparePass(quiet);
      for (const i of [TAB.locker, TAB.shop]) addJob(() => setSeen((s) => s.map((v, k) => v || k === i)), quiet);
      addJob(() => void loadHome().then(() => addJob(() => setSeen((s) => s.map((v, k) => v || k === TAB.home)), quiet)), quiet);
    }, 2600);
    return () => clearTimeout(t);
  }, [hidden]);

  // much later: the pictures of all levels, so they are there without internet as well
  useEffect(() => {
    if (hidden) return;
    const t = setTimeout(fetchPictures, 12_000);
    return () => clearTimeout(t);
  }, [hidden]);

  // did anybody come by at Dudley's house?
  useEffect(() => {
    if (hidden) return;
    const t = setTimeout(() => void fetchPost().catch(() => undefined), 6000);
    return () => clearTimeout(t);
  }, [hidden]);

  // whoever plays on New Year's Eve has the hat, whatever they do
  useEffect(() => {
    useGame.getState().claimHat();
    const t = setInterval(() => useGame.getState().claimHat(), 60_000);
    return () => clearInterval(t);
  }, [hidden]);

  // the new season first (after a first finished game), the update log at the next visit
  useEffect(() => {
    if (hidden) {
      announced = false;
      return;
    }
    const s = useGame.getState();
    const ny = newYear();
    const played = Object.keys(s.records).length > 0 || s.blocks.best > 0 || s.wars.best > 0 || s.jump.best > 0;
    // rewards nobody picks up are lost when the pass closes: bring them along when there are two, or time is running out
    const waiting = passOver() ? 0 : waitingTiers(s.pass).length;
    const pile = waiting > reminded && (waiting > 1 || PASS_ENDS - seasonNow() < 2 * 86400_000);
    const chests = chestsToOpen(s.road);
    const what = ny.eve && !s.flags[eveFlag(ny.year)] ? 'newyear' : !s.flags[SEASON_FLAG] && played && !passOver() ? 'season' : played && MOON_ON && isTicking(s.ben) && !s.flags[BEN_SEEN] ? 'clock' : !s.flags[SEEN_FLAG] ? 'updates' : pile ? 'collect' : played && chests > told ? 'chests' : played && offered !== dayKey() && canTurn(s.wheel) ? 'wheel' : null;
    // opened chests make room for a new reminder
    told = Math.min(told, chests);
    if (!what || announced) return;
    const t = setTimeout(() => {
      const n = useNav.getState();
      if (n.session || n.overlays.length || mustUpdate()) return;
      announced = true;
      if (what === 'collect') reminded = waiting;
      if (what === 'chests') told = chests;
      if (what === 'wheel') offered = dayKey();
      push({ kind: what });
    }, 900);
    return () => clearTimeout(t);
  }, [push, hidden]);

  // somebody gave you a present: Dudley comes to bring it
  const parcel = useGame((s) => giftOnItsWay(s.gifts)?.id ?? (!s.flags[GOLD_GIFT.flag] && liveVolume() && Object.keys(s.records).length + s.blocks.best + s.wars.best + s.jump.best > 0 ? GOLD_GIFT.flag : undefined));
  useEffect(() => {
    if (!active || !parcel) return;
    void import('./Delivery');
    const t = setTimeout(() => {
      const n = useNav.getState();
      if (n.session || n.overlays.length || mustUpdate()) return;
      push({ kind: 'delivery' });
    }, 800);
    return () => clearTimeout(t);
  }, [push, active, parcel]);

  // a new rank: the night it is celebrated comes by itself, as soon as nothing else is open
  const risen = useWaitingStep();
  useEffect(() => {
    if (!MOON_ON || !active || !risen) return;
    const t = setTimeout(() => {
      const n = useNav.getState();
      if (n.session || n.overlays.length || mustUpdate()) return;
      push({ kind: 'moonrise' });
    }, 1300);
    return () => clearTimeout(t);
  }, [push, active, risen]);

  // the great clock: how it is doing, now and then, and the moment it wakes up
  const clock = useBen();
  useEffect(() => {
    if (!active || !clock.on) return;
    const look = () => !document.hidden && void lookAtClock(90_000);
    const first = setTimeout(look, 3500);
    const timer = setInterval(look, 120_000);
    return () => (clearTimeout(first), clearInterval(timer));
  }, [active, clock.on]);
  const woken = useGame((s) => !!s.flags[BEN_AWAKE]);
  const awake = clock.on && clock.read.hour >= 12 && !woken;
  useEffect(() => {
    if (!active || !awake) return;
    const t = setTimeout(() => {
      const n = useNav.getState();
      if (n.session || n.overlays.length || mustUpdate()) return;
      push({ kind: 'clock' });
    }, 2000);
    return () => clearTimeout(t);
  }, [push, active, awake]);

  // a screen that covers the hub completely: stop drawing the hub behind it
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!covered) return setGone(false);
    const t = setTimeout(() => setGone(true), 380);
    return () => clearTimeout(t);
  }, [covered]);

  return (
    <div className={`hub ${active ? '' : 'is-still'} ${MOON_ON ? 'is-dusk' : ''}`} style={hidden || (covered && gone) ? { visibility: 'hidden' } : undefined}>
      <SkyBackdrop dusk={MOON_ON} />
      <TopBar />
      <Pager tab={tab} onChange={setTab}>
        {[
          <PlayTab key="p" active={active && tab === TAB.play} />,
          seen[TAB.home] ? (
            <Suspense key="h" fallback={<div className="home-wait" />}>
              <HomeTab active={active && tab === TAB.home} />
            </Suspense>
          ) : (
            <div key="h" />
          ),
          seen[TAB.locker] ? <LockerTab key="l" active={active && tab === TAB.locker} /> : <div key="l" />,
          seen[TAB.shop] ? <ShopTab key="s" active={active && tab === TAB.shop} /> : <div key="s" />,
        ]}
      </Pager>
      <BottomNav />
    </div>
  );
}
