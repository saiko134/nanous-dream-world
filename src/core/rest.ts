/**
 * Saves the battery: everything gets calmer when nobody touches the phone.
 *
 *  - a few seconds: the 3D pictures go from sixty to thirty a second
 *  - REST: twenty a second, and the little decorations stand still
 *  - STILL: nothing is drawn at all, the last picture stays
 *
 * One touch and everything moves at full speed again. Whoever plays without
 * touching (tilting the phone, watching the fireworks) is never disturbed.
 */
export const REST = 10_000;
export const STILL = 75_000;
export type Calm = 0 | 1 | 2;

/** how calm it may be after so long without a touch */
export const calmAfter = (ms: number): Calm => (ms >= STILL ? 2 : ms >= REST ? 1 : 0);

let touched = 0;
let level: Calm = 0;
let timer: ReturnType<typeof setTimeout> | 0 = 0;
let busy = () => false;
const wakers = new Set<() => void>();
/** decorations that were moving when the rest began */
let halted: Animation[] = [];

const now = () => performance.now();
/** how long nobody has touched the phone, in milliseconds */
export const quiet = () => (busy() ? 0 : now() - touched);
export const calm = () => level;
/** called at the first touch after a rest */
export const onWake = (f: () => void) => void wakers.add(f);
/** says when somebody is playing or watching without touching anything */
export const setBusy = (f: () => boolean) => void (busy = f);

function halt() {
  for (const a of document.getAnimations?.() ?? []) {
    // (only what goes on for ever: something that is on its way arrives first)
    if (a.playState !== 'running' || a.effect?.getTiming().iterations !== Infinity) continue;
    a.pause();
    halted.push(a);
  }
}
function release() {
  for (const a of halted) {
    const { target, pseudoElement } = (a.effect ?? {}) as KeyframeEffect;
    // what disappeared behind a window in the meantime stays as it is
    if (target?.isConnected && !getComputedStyle(target, pseudoElement).animationPlayState.startsWith('paused')) a.play();
  }
  halted = [];
}

function look() {
  timer = 0;
  const q = quiet();
  // somebody is busy without touching: count again from here
  if (!q) touched = now();
  const next = calmAfter(q);
  if (next > level) {
    if (!level) halt();
    level = next;
  }
  if (level < 2) timer = setTimeout(look, Math.max(250, (level ? STILL : REST) - q));
}

/** Somebody is there, or something new appears. */
export function stir() {
  touched = now();
  if (level) {
    level = 0;
    release();
    wakers.forEach((f) => f());
  }
  if (!timer) timer = setTimeout(look, REST);
}

export function watchRest() {
  for (const type of ['pointerdown', 'pointermove', 'touchstart', 'keydown', 'wheel', 'scroll']) window.addEventListener(type, stir, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => !document.hidden && stir());
  stir();
}
