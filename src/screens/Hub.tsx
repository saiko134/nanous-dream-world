/**
 * The hub: top bar, three swipeable tabs (PLAY · LOCKER · SHOP) and the
 * bottom navigation. Hidden while a game is running.
 */
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import { useGame, totalTrophies } from '../core/store';
import { CatAvatar, CoinPill, TrophyPill, Btn } from '../ui/components';
import { GearIcon, PodiumIcon, TabLockerIcon, TabPlayIcon, TabShopIcon } from '../ui/icons';
import { SkyBackdrop } from '../ui/Logo';
import { SKIN_MAP } from '../config/cosmetics';
import { sfx, haptic } from '../core/feedback';
import { PlayTab } from './PlayTab';
import { LockerTab } from './LockerTab';
import { ShopTab } from './ShopTab';

const TABS: { label: string; Icon: ComponentType<{ className?: string }> }[] = [
  { label: 'PLAY', Icon: TabPlayIcon },
  { label: 'LOCKER', Icon: TabLockerIcon },
  { label: 'SHOP', Icon: TabShopIcon },
];

export function TopBar() {
  const look = usePlayerLook();
  const name = useGame((s) => s.profile?.name ?? '');
  const coins = useGame((s) => s.coins);
  const trophies = useGame((s) => totalTrophies(s));
  const push = useNav((s) => s.push);
  const setTab = useNav((s) => s.setTab);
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
          <TrophyPill value={trophies} />
        </span>
      </button>
      <div className="tb-right">
        <CoinPill
          value={coins}
          onClick={() => {
            sfx('tab');
            setTab(2);
          }}
        />
        <Btn round size="s" variant="lav" className="tb-btn" icon={<PodiumIcon />} sound="leaderboard" ariaLabel="Leaderboard" onClick={() => push({ kind: 'leaderboard' })} />
        <Btn round size="s" variant="lav" className="tb-btn" icon={<GearIcon />} sound="open" ariaLabel="Settings" onClick={() => push({ kind: 'settings' })} />
      </div>
    </header>
  );
}

export function BottomNav() {
  const tab = useNav((s) => s.tab);
  const setTab = useNav((s) => s.setTab);
  const newItems = useGame((s) => s.newItems.length);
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
          {i === 1 && newItems > 0 && <span className="bn-badge">{newItems}</span>}
        </button>
      ))}
    </nav>
  );
}

/** Horizontal pager with swipe between tabs. Elements with [data-noswipe] opt out. */
function Pager({ tab, onChange, children }: { tab: number; onChange: (t: number) => void; children: React.ReactNode[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState(0);
  const st = useRef({ active: false, decided: false, horizontal: false, x: 0, y: 0, t: 0, dx: 0, suppress: false });

  useEffect(() => {
    const el = ref.current!;
    const down = (e: PointerEvent) => {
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
      if ((tabNow === 0 && d > 0) || (tabNow === 2 && d < 0)) d *= 0.28; // rubber band
      setDrag(Math.max(-w, Math.min(w, d)));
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
      if (s.dx < -w * 0.2 || v < -0.55) next = Math.min(2, tabNow + 1);
      if (s.dx > w * 0.2 || v > 0.55) next = Math.max(0, tabNow - 1);
      setDrag(0);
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
      <div
        className={`pager-track ${drag !== 0 ? 'is-dragging' : ''}`}
        style={{ transform: `translate3d(calc(${-tab * 100}% + ${drag}px), 0, 0)` }}
      >
        {children.map((c, i) => (
          <section className="pane" key={i} aria-hidden={tab !== i}>
            {c}
          </section>
        ))}
      </div>
    </div>
  );
}

export function Hub({ hidden }: { hidden: boolean }) {
  const tab = useNav((s) => s.tab);
  const setTab = useNav((s) => s.setTab);
  const overlays = useNav((s) => s.overlays.length);
  // mount heavy tabs lazily, keep them alive afterwards
  const [seen, setSeen] = useState<boolean[]>([true, false, false]);
  useEffect(() => {
    if (!seen[tab]) setSeen((s) => s.map((v, i) => v || i === tab));
  }, [tab, seen]);
  const active = !hidden && overlays === 0;

  return (
    <div className="hub" style={hidden ? { visibility: 'hidden' } : undefined}>
      <SkyBackdrop />
      <TopBar />
      <Pager tab={tab} onChange={setTab}>
        {[
          <PlayTab key="p" active={active && tab === 0} />,
          seen[1] ? <LockerTab key="l" active={active && tab === 1} /> : <div key="l" />,
          seen[2] ? <ShopTab key="s" active={active && tab === 2} /> : <div key="s" />,
        ]}
      </Pager>
      <BottomNav />
    </div>
  );
}
