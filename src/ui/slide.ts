/** A row of tabs you can also slide along with your finger (or the mouse): the tab under it opens. */
import type { PointerEvent } from 'react';

export const slideTabs = (count: number, now: number, pick: (i: number) => void) => ({
  'data-noswipe': true,
  onPointerDown: (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.dataset.from = String(e.clientX);
  },
  onPointerMove: (e: PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const from = Number(el.dataset.from);
    if (!e.buttons || !el.dataset.from || Math.abs(e.clientX - from) < 8) return;
    const box = el.getBoundingClientRect();
    const i = Math.max(0, Math.min(count - 1, Math.floor(((e.clientX - box.left) / box.width) * count)));
    if (i !== now) pick(i);
  },
});
