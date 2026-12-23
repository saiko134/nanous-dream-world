/** A shower of paper over the whole screen. Only transforms move, so it never makes a phone stutter. */
const COLORS = ['#35f07f', '#8f5bff', '#ff2f55', '#ffd36e', '#ffffff', '#4aa8ff'];

/** `always`: also on a device that asks for less motion (it belongs to a show) */
export function confetti(count = 46, colors = COLORS, always = false) {
  if (!always && (typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  if (!document.body.animate) return;
  const host = document.createElement('div');
  host.className = 'paper-rain';
  document.body.appendChild(host);
  const w = window.innerWidth;
  const h = window.innerHeight;
  let longest = 0;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    const s = 7 + Math.random() * 7;
    p.style.width = `${s}px`;
    p.style.height = `${s * (0.45 + Math.random() * 0.9)}px`;
    p.style.background = colors[i % colors.length];
    if (i % 4 === 0) p.style.borderRadius = '50%';
    host.appendChild(p);
    // two cannons at the bottom corners, everything flutters down
    const left = i % 2 === 0;
    const x0 = left ? -10 : w + 10;
    const y0 = h * 0.72;
    const x1 = w * (0.5 + (Math.random() - 0.5) * 1.05);
    const top = h * (0.04 + Math.random() * 0.35);
    const x2 = x1 + (Math.random() - 0.5) * 120;
    const spin = (Math.random() - 0.5) * 1080;
    const duration = 1900 + Math.random() * 1100;
    const delay = Math.random() * 160;
    longest = Math.max(longest, duration + delay);
    p.animate(
      [
        { transform: `translate(${x0}px, ${y0}px) rotate(0deg) rotateX(0deg)`, opacity: 1, easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)' },
        { transform: `translate(${x1}px, ${top}px) rotate(${spin * 0.45}deg) rotateX(${360 + Math.random() * 360}deg)`, opacity: 1, offset: 0.34, easing: 'cubic-bezier(0.4, 0.1, 0.7, 0.9)' },
        { transform: `translate(${x2}px, ${h + 30}px) rotate(${spin}deg) rotateX(${1080 + Math.random() * 720}deg)`, opacity: 0.9 },
      ],
      { duration, delay, fill: 'both' },
    );
  }
  setTimeout(() => host.remove(), longest + 80);
}
