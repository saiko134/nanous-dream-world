/**
 * How much this phone can handle.
 *
 * The game starts from the little a browser tells about the phone, watches how
 * fast the pictures really come (three/stage.ts) and remembers the outcome. So
 * a slow phone stutters once at most, instead of at every start.
 */
interface Saved {
  v: 1;
  scale: number;
  eco: boolean;
  half: boolean;
  at: number;
}

const KEY = 'nanou-power';
/** a phone may just have been hot or busy: after a few days it gets another chance */
const RETRY = 4 * 24 * 3600 * 1000;

/** what to begin with, before anything has been measured */
export function guess(memory: number | undefined, cores: number | undefined): Pick<Saved, 'scale' | 'eco'> {
  const mem = memory ?? 8;
  const cpu = cores ?? 8;
  if (mem <= 2 || cpu <= 2) return { scale: 0.64, eco: true };
  if (mem <= 3 || (mem <= 4 && cpu <= 4)) return { scale: 0.8, eco: true };
  return { scale: 1, eco: false };
}

class Power {
  /** sharpness of the 3D picture: 1 = as sharp as makes sense, 0.5 = half as many dots both ways */
  scale = 1;
  /** no extras: shadows only move when a thing does, no drifting petals, simpler round shapes */
  eco = false;
  /** thirty calm pictures a second look better than forty uneven ones */
  half = false;

  constructor() {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    const nav = navigator as Navigator & { deviceMemory?: number };
    Object.assign(this, guess(nav.deviceMemory, nav.hardwareConcurrency));
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
      if (s?.v === 1) {
        const again = Date.now() - s.at > RETRY;
        this.scale = Math.min(1, Math.max(0.5, again ? s.scale / 0.8 : s.scale));
        this.eco = again ? this.eco : s.eco;
        this.half = again ? false : s.half;
      }
    } catch {
      /* nothing remembered */
    }
    if (import.meta.env.DEV && /[?&]eco\b/.test(window.location.search)) this.eco = true;
    this.show();
  }

  set(p: Partial<Pick<Saved, 'scale' | 'eco' | 'half'>>) {
    Object.assign(this, p);
    this.show();
    try {
      const s: Saved = { v: 1, scale: this.scale, eco: this.eco, half: this.half, at: Date.now() };
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* private window: then it is measured again next time */
    }
  }

  /** the style sheets leave out their extras as well */
  private show() {
    document.documentElement.classList.toggle('eco', this.eco);
  }
}

export const power = new Power();

/**
 * Screens refresh 60, 90, 120 or more times a second. More than about 60
 * pictures only makes a phone hot (and a hot phone slows itself down), so every
 * second or third turn is skipped. Always a whole number of turns: anything
 * else would look like stuttering.
 */
export class Pace {
  /** time between two turns of the screen */
  turn = 1000 / 60;
  private last = 0;
  private drawn = 0;
  private gaps: number[] = [];

  /** Call it at every turn of the screen; true = draw a picture now. */
  due(now: number, max = 60): boolean {
    const gap = now - this.last;
    this.last = now;
    if (gap > 2 && gap < 60) {
      this.gaps.push(gap);
      if (this.gaps.length >= 24) {
        this.gaps.sort((a, b) => a - b);
        this.turn = this.gaps[7];
        this.gaps = [];
      }
    }
    if (now - this.drawn < this.turn * (this.skip(max) - 0.5)) return false;
    this.drawn = now;
    return true;
  }
  skip(max: number) {
    const turns = 1000 / this.turn / max;
    // (the calm speeds: the nearest one will do)
    return Math.max(1, max > 30 ? Math.floor(turns + 0.15) : Math.round(turns));
  }
}
