/** Shared UI building blocks in the Nanou's Dream world design system. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CoinIcon, CloseIcon, TrophyIcon } from './icons';
import { sfx, haptic } from '../core/feedback';
import type { SfxName } from '../core/audio/engine';
import { formatNumber } from '../core/util';
import { usePortrait, type PortraitKind } from '../cat/portraits';
import type { CatLook } from '../cat/CatRig';
import { RARITIES, type Rarity } from '../config/cosmetics';

/* ---------------- Button ---------------- */

export type BtnVariant = 'gold' | 'lav' | 'rose' | 'mint' | 'sky' | 'plum' | 'coral' | 'bord' | 'cream';

interface BtnProps {
  children?: ReactNode;
  variant?: BtnVariant;
  size?: 's' | 'm' | 'l';
  icon?: ReactNode;
  block?: boolean;
  round?: boolean;
  shine?: boolean;
  disabled?: boolean;
  sound?: SfxName | null;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
  ariaLabel?: string;
}

export function Btn({ children, variant = 'gold', size = 'm', icon, block, round, shine, disabled, sound = 'tap', className, style, onClick, ariaLabel }: BtnProps) {
  const [pressed, setPressed] = useState(false);
  const cls = [
    'btn',
    `btn-${variant}`,
    size === 's' ? 'btn-s' : size === 'l' ? 'btn-l' : '',
    block ? 'btn-block' : '',
    round ? 'btn-round' : '',
    shine ? 'btn-shine' : '',
    pressed ? 'is-pressed' : '',
    disabled ? 'is-disabled' : '',
    className ?? '',
  ].join(' ');
  return (
    <button
      className={cls}
      style={style}
      aria-label={ariaLabel}
      aria-disabled={disabled}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onClick={() => {
        if (disabled) {
          sfx('error');
          return;
        }
        if (sound) sfx(sound, { pitch: variant === 'gold' ? 1 : 1.12 });
        haptic('soft');
        onClick?.();
      }}
    >
      {icon && <span className="btn-icon">{icon}</span>}
      {children !== undefined && <span className="btn-label">{children}</span>}
    </button>
  );
}

/* ---------------- Animated number ---------------- */

export function CountUp({ value, duration = 700, format = formatNumber }: { value: number; duration?: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    const b = value;
    if (a === b) return;
    let raf = 0;
    const step = (now: number) => {
      const u = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - u, 3);
      setShown(a + (b - a) * e);
      if (u < 1) raf = requestAnimationFrame(step);
      else from.current = b;
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      from.current = b;
    };
  }, [value, duration]);
  return <>{format(shown)}</>;
}

/* ---------------- Currency pills ---------------- */

function useBump(value: number) {
  const [bump, setBump] = useState(false);
  const prev = useRef(value);
  useEffect(() => {
    if (value !== prev.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 450);
      prev.current = value;
      return () => clearTimeout(t);
    }
  }, [value]);
  return bump;
}

export function CoinPill({ value, onClick }: { value: number; onClick?: () => void }) {
  const bump = useBump(value);
  return (
    <div className={`pill ${bump ? 'bump' : ''}`} onClick={onClick} role="status" aria-label={`${value} coins`}>
      <CoinIcon className="pill-icon" />
      <CountUp value={value} />
    </div>
  );
}

export function TrophyPill({ value }: { value: number }) {
  const bump = useBump(value);
  return (
    <div className={`pill ${bump ? 'bump' : ''}`} role="status" aria-label={`${value} trophies`}>
      <TrophyIcon className="pill-icon" />
      <CountUp value={value} />
    </div>
  );
}

/* ---------------- Modal ---------------- */

export function Modal({ title, onClose, children, footer, className, wide }: { title?: ReactNode; onClose?: () => void; children: ReactNode; footer?: ReactNode; className?: string; wide?: boolean }) {
  useEffect(() => {
    sfx('open');
  }, []);
  // Portal to <body>: modals may be opened from inside transformed panes.
  return createPortal(
    <div
      className="scrim"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget && onClose) {
          sfx('close');
          onClose();
        }
      }}
    >
      <div className={`modal ${className ?? ''}`} style={wide ? { width: 'min(460px, 100%)' } : undefined} role="dialog" aria-modal="true">
        {title !== undefined && (
          <div className="modal-head">
            <h2 className="t-stroke-s">{title}</h2>
            {onClose && (
              <Btn variant="bord" round size="s" className="modal-close" icon={<CloseIcon />} sound="close" onClick={onClose} ariaLabel="Close" />
            )}
          </div>
        )}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/* ---------------- Cat avatar ---------------- */

export function CatAvatar({ look, size = 52, rarity = 'common', kind = 'head', ring = true, first, className }: { look: CatLook; size?: number; rarity?: Rarity; kind?: PortraitKind; ring?: boolean; /** drawn before all the others */ first?: boolean; className?: string }) {
  const url = usePortrait(look, kind, size > 96 ? 256 : 128, first);
  const r = RARITIES[rarity];
  return (
    <div
      className={`cat-avatar rar-${rarity} ${ring ? '' : 'no-ring'} ${className ?? ''}`}
      style={{
        width: size,
        height: size,
        ['--rc' as any]: r.color,
        ['--rd' as any]: r.deep,
        borderWidth: ring ? Math.max(2, size * 0.055) : 0,
      }}
    >
      {url ? <img src={url} alt="" draggable={false} /> : <div className="cat-avatar-wait" />}
    </div>
  );
}

/* ---------------- DOM sparkle burst ---------------- */

export function sparkleBurst(x: number, y: number, count = 14, spread = 90) {
  const host = document.createElement('div');
  host.className = 'sparkle-burst';
  host.style.left = `${x}px`;
  host.style.top = `${y}px`;
  host.style.position = 'fixed';
  for (let i = 0; i < count; i++) {
    const s = document.createElement('i');
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const d = spread * (0.5 + Math.random() * 0.6);
    s.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * d}px`);
    s.style.setProperty('--sc', `${0.6 + Math.random() * 0.9}`);
    s.style.animationDelay = `${Math.random() * 80}ms`;
    host.appendChild(s);
  }
  document.body.appendChild(host);
  setTimeout(() => host.remove(), 1000);
}

export function burstAt(el: Element | null, count = 14, spread = 90) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  sparkleBurst(r.left + r.width / 2, r.top + r.height / 2, count, spread);
}

/** Little gold coins hop out of an element, spinning, and tumble down past it. */
export function coinShower(el: Element | null, count = 10, fromX = 0.22) {
  if (!el || typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const x0 = r.left + r.width * fromX;
  const y0 = r.top + r.height / 2;
  const host = document.createElement('div');
  host.className = 'coin-shower';
  document.body.appendChild(host);
  let longest = 0;
  for (let i = 0; i < count; i++) {
    const c = document.createElement('i');
    c.style.left = `${x0}px`;
    c.style.top = `${y0}px`;
    host.appendChild(c);
    const dx = (Math.random() - 0.5) * 170;
    const up = 55 + Math.random() * 75;
    const down = 50 + Math.random() * 60;
    const spins = 1.5 + Math.random() * 2;
    const frames: Keyframe[] = [];
    const N = 14;
    for (let k = 0; k <= N; k++) {
      const t = k / N;
      // a hop: up first, then falling a little past where it started
      const y = -up * 4 * t * (1 - t) + down * t * t;
      const s = t < 0.15 ? 0.45 + t * 3.6 : 1;
      const flip = 0.22 + 0.78 * Math.abs(Math.cos(t * Math.PI * spins));
      frames.push({ transform: `translate(${dx * t}px, ${y}px) scale(${s * flip}, ${s})`, opacity: t > 0.78 ? Math.max(0, (1 - t) / 0.22) : 1 });
    }
    const duration = 850 + Math.random() * 350;
    const delay = i * 40;
    longest = Math.max(longest, duration + delay);
    c.animate(frames, { duration, delay, easing: 'linear', fill: 'both' });
  }
  setTimeout(() => host.remove(), longest + 100);
}

/* ---------------- Rarity chip ---------------- */

export function RarityChip({ rarity }: { rarity: Rarity }) {
  return <span className={`rarity rarity-${rarity}`}>{RARITIES[rarity].label}</span>;
}

/* ---------------- Section title ---------------- */

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="section-title">
      <span className="t-stroke-s">{children}</span>
      <i />
      {right}
    </div>
  );
}
