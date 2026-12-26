/**
 * Rows that slide sideways (.h-scroll). A finger does that by itself, but a
 * mouse could only tap in them: here it takes hold of a row, pulls it along
 * and lets it roll on.
 */
const START = 6;

export function dragRows() {
  let row: HTMLElement | null = null;
  let x0 = 0;
  let y0 = 0;
  let left = 0;
  let moved = false;
  let speed = 0;
  let last = { x: 0, t: 0 };
  let roll = 0;

  const down = (e: PointerEvent) => {
    cancelAnimationFrame(roll);
    moved = false;
    row = null;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('.h-scroll');
    if (!el || el.scrollWidth <= el.clientWidth + 1) return;
    row = el;
    x0 = e.clientX;
    y0 = e.clientY;
    left = el.scrollLeft;
    speed = 0;
    last = { x: x0, t: e.timeStamp };
  };
  const move = (e: PointerEvent) => {
    if (!row) return;
    if (!(e.buttons & 1)) return up();
    const dx = e.clientX - x0;
    const dy = e.clientY - y0;
    if (!moved) {
      if (Math.abs(dx) < START && Math.abs(dy) < START) return;
      // up or down: somebody takes a thing out of the row
      if (Math.abs(dy) > Math.abs(dx)) {
        row = null;
        return;
      }
      moved = true;
      document.documentElement.classList.add('is-pulling');
    }
    row.scrollLeft = left - dx;
    const dt = e.timeStamp - last.t;
    if (dt > 0) speed = speed * 0.6 + ((last.x - e.clientX) / dt) * 0.4;
    last = { x: e.clientX, t: e.timeStamp };
  };
  const up = () => {
    const el = row;
    row = null;
    document.documentElement.classList.remove('is-pulling');
    if (!el || !moved || performance.now() - last.t > 90) return;
    let v = Math.max(-3.2, Math.min(3.2, speed));
    let at = el.scrollLeft;
    let was = performance.now();
    const step = (now: number) => {
      const dt = Math.min(40, now - was);
      was = now;
      at += v * dt;
      v *= Math.exp(-dt / 260);
      el.scrollLeft = at;
      if (Math.abs(v) > 0.03 && Math.abs(el.scrollLeft - at) < 2) roll = requestAnimationFrame(step);
    };
    roll = requestAnimationFrame(step);
  };
  // pulling the row is not a tap on what happens to be under the mouse
  const click = (e: MouseEvent) => {
    if (!moved) return;
    moved = false;
    e.stopPropagation();
    e.preventDefault();
  };
  const drag = (e: DragEvent) => {
    if (row) e.preventDefault();
  };
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
  window.addEventListener('click', click, true);
  window.addEventListener('dragstart', drag, true);
}
