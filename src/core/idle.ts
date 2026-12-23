/**
 * One shared queue for heavy little jobs (rendering a cat portrait, a room
 * thumbnail, preparing a tab). One job at a time with a breather in between
 * (longer on slow phones), and never while the menu is sliding, a screen is
 * opening or a finger is on the glass.
 */
type Job = { run: () => void; alive: () => boolean };

const GAP = 24;
const queue: Job[] = [];
let waiting = false;
let heldUntil = 0;
/** how long the last job took: the pause after it grows along */
let cost = 0;

if (typeof window !== 'undefined' && window.addEventListener) {
  for (const type of ['pointerdown', 'pointermove', 'scroll', 'wheel']) {
    window.addEventListener(type, () => holdJobs(260), { capture: true, passive: true });
  }
}

/** Keep the main thread free for the next `ms` (a transition is running). */
export function holdJobs(ms = 420) {
  heldUntil = Math.max(heldUntil, performance.now() + ms);
}

export const jobsHeld = () => performance.now() < heldUntil;

/** While a game is on, everything the menu still wanted to prepare waits until the player is back. */
let stash: Job[] | null = null;
export function setPlaying(on: boolean) {
  if (on && !stash) stash = queue.splice(0);
  else if (!on && stash) {
    queue.push(...stash);
    stash = null;
    schedule();
  }
}

/** `first`: somebody is looking at the empty place already */
export function addJob(run: () => void, alive: () => boolean = () => true, first = false) {
  if (first) queue.unshift({ run, alive });
  else queue.push({ run, alive });
  schedule();
}

function schedule() {
  if (waiting || !queue.length) return;
  waiting = true;
  setTimeout(() => requestAnimationFrame(step), Math.max(GAP, Math.min(400, cost * 2), heldUntil - performance.now()));
}

function step() {
  waiting = false;
  if (!jobsHeld()) {
    let job = queue.shift();
    while (job && !job.alive()) job = queue.shift();
    const t0 = performance.now();
    try {
      job?.run();
    } catch {
      /* a missing picture must never stop the others */
    }
    cost = performance.now() - t0;
  }
  schedule();
}
