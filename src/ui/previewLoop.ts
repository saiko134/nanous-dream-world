/**
 * Drives the little animations on the game cards: at most ~24 pictures a
 * second, and only while the PLAY tab is in full view and nothing is moving.
 */
import { useEffect, type RefObject } from 'react';
import { playTabLive } from '../app/nav';
import { jobsHeld } from '../core/idle';

const STEP = 1000 / 24;

export type PreviewDraw = (c: CanvasRenderingContext2D, w: number, h: number, seconds: number, dpr: number) => void;

export function usePreview(ref: RefObject<HTMLCanvasElement | null>, draw: PreviewDraw) {
  useEffect(() => {
    const cv = ref.current!;
    const c = cv.getContext('2d')!;
    let raf = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let seconds = 0;
    let last = 0;
    let fresh = true;
    // further down the page, out of sight: no reason to move
    let inView = true;
    const io = new IntersectionObserver((e) => (inView = e[e.length - 1].isIntersecting));
    io.observe(cv);
    const ro = new ResizeObserver(() => {
      const nw = cv.clientWidth;
      const nh = cv.clientHeight;
      if (!nw || !nh || (nw === w && nh === h)) return;
      w = nw;
      h = nh;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      fresh = true;
    });
    ro.observe(cv);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const gap = now - last;
      if (gap < STEP - 4 || !w || document.hidden) return;
      last = now;
      if (!fresh && (!inView || !playTabLive() || jobsHeld())) return;
      fresh = false;
      seconds += Math.max(0, Math.min(0.1, gap / 1000)); // time stands still while nobody looks
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      draw(c, w, h, seconds, dpr);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [ref, draw]);
}
