/**
 * A little clock for a show that plays by itself: "wait a second, then…".
 *
 * It runs on the pictures that are drawn, not on the clock on the wall. On a
 * slow phone the whole show takes a bit longer instead of running ahead of what
 * you see, and while the screen is off it stands still. Should the pictures
 * stop coming, it keeps going by itself, so a show always reaches its end.
 */
export class Stopped extends Error {
  constructor() {
    super('stopped');
  }
}

/** no picture for this long: the clock takes over */
const SILENCE = 400;
const PULSE = 100;

export class Script {
  private go: { left: number; done: () => void; fail: (e: Error) => void } | null = null;
  /** when the last picture came */
  private seen = 0;
  /** what the last wait took too long goes off the next one */
  private spare = 0;
  over = false;

  /** `awake`: is somebody looking? */
  constructor(private awake: () => boolean = () => typeof document === 'undefined' || !document.hidden) {}

  /** Another picture has been drawn, this much later than the one before. */
  tick(ms: number) {
    this.seen = performance.now();
    this.pass(ms);
  }
  private pass(ms: number) {
    const g = this.go;
    if (!g) return;
    g.left -= ms;
    if (g.left > 0) return;
    this.spare = Math.min(50, -g.left);
    g.done();
  }

  wait(ms: number): Promise<void> {
    if (this.over) return Promise.reject(new Stopped());
    const left = ms - this.spare;
    this.spare = 0;
    return new Promise((resolve, reject) => {
      const end = (f: () => void) => () => {
        this.go = null;
        f();
      };
      this.go = { left, done: end(resolve), fail: (e) => end(() => reject(e))() };
    });
  }
  /** What it was waiting for has happened already. */
  cut() {
    this.go?.done();
  }
  stop() {
    this.over = true;
    this.go?.fail(new Stopped());
  }
  /** Plays it; being stopped is not a mistake. */
  async play(f: () => Promise<void>) {
    let last = performance.now();
    this.seen = last;
    const pulse = setInterval(() => {
      const now = performance.now();
      if (this.awake() && now - this.seen > SILENCE) this.pass(Math.min(2 * PULSE, now - last));
      last = now;
    }, PULSE);
    try {
      await f();
    } catch (e) {
      if (!(e instanceof Stopped)) throw e;
    } finally {
      clearInterval(pulse);
    }
  }
}
