/** Dudley's easel at work, for the update log: one painting after the other gets its colours. */
import { useEffect, useRef } from 'react';
import '../../styles/paint.css';
import { Easel } from './easel';
import { PH, PW, colorsOf } from './paintArt';
import { PAINTINGS } from './paintings';

const SHOWN = ['Rocket Ride', 'Lucky Dragon', 'Birthday Cupcake', 'King Dudley'];

export function PaintShow({ width }: { width: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current!;
    const list = SHOWN.map((n) => PAINTINGS.find((p) => p.name === n)!);
    const area = { x: 0, y: 0, w: width, h: (width * PH) / PW };
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let easel: Easel;
    let at = -1;
    let raf = 0;
    let last = 0;
    /** seconds until the next colour, and which one that is */
    let wait = 0;
    let turn = 0;
    const hang = () => {
      at = (at + 1) % list.length;
      easel = new Easel(list[at]);
      easel.resize(area, dpr);
      host.replaceChildren(easel.el);
      wait = 0.9;
      turn = 0;
    };
    hang();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden || easel.step(dt)) return;
      wait -= dt;
      if (wait > 0) return;
      const colors = colorsOf(list[at]);
      if (turn >= colors.length) return hang();
      const color = colors[turn++];
      easel.expect(color);
      easel.splash(color);
      // the finished picture stays a little longer
      wait = turn < colors.length ? 0.25 : 2.6;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      host.replaceChildren();
    };
  }, [width]);
  return <div ref={ref} className="paint-show" style={{ width, height: (width * PH) / PW }} />;
}
