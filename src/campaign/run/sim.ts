/**
 * The rules of running and jumping, without any picture. He runs by himself;
 * a tap is a jump, holding on makes it higher, and once more in the air is allowed.
 * Everything is in cats per second, so a level can be checked by a computer too.
 */
export interface Plat {
  x0: number;
  x1: number;
  y: number;
  /** cloud: sinks away after you land on it */
  kind: 'land' | 'cloud';
}
export interface Mob {
  /** sheep throw you up, mist puffs want to be jumped on */
  kind: 'sheep' | 'puff';
  x: number;
  y: number;
  /** how far it moves up and down in the air */
  bob?: number;
  /** and how far to the left and the right */
  roam?: number;
}
export interface Level {
  plats: Plat[];
  mobs: Mob[];
  /** the small lights */
  bits: [number, number][];
  /** three large stars, a little off the road */
  stars: [number, number][];
  lamps: { x: number; y: number }[];
  /** where something new comes: the world holds its breath until you tap */
  learn: { x: number; what: Learn }[];
  end: number;
  speed: number;
  /** how far you fall before you are caught */
  deep?: number;
}
export type Learn = 'jump' | 'hold' | 'double' | 'puff';
export type Happening =
  | { e: 'jump' | 'double' | 'land' | 'bump' | 'fall' | 'end'; i: number }
  | { e: 'sheep' | 'pop' | 'bit' | 'star' | 'lamp' | 'cloud'; i: number };

export const RULES = { jump: 12.6, double: 11, sheep: 18.4, pop: 12.4, up: 25, drop: 42, max: 22 };
const STEP = 1 / 120;

export class Sim {
  x = 0;
  y = 0;
  vy = 0;
  /** the piece of ground he is on; -1: in the air */
  on = 0;
  /** the last ground that carried him */
  safe = 0;
  left = 1;
  held = false;
  /** seconds: after bumping he blinks and nothing can touch him */
  hurt = 0;
  slow = 0;
  coyote = 0;
  want = 0;
  t = 0;
  over = false;
  /** he is being carried back by a cloud */
  lift = 0;
  liftFrom: [number, number] = [0, 0];
  liftTo: [number, number] = [0, 0];
  gotBit: Uint8Array;
  gotStar: Uint8Array;
  gone: Uint8Array;
  lit: Uint8Array;
  sink: Float32Array;
  private rest = 0;
  constructor(public l: Level) {
    this.gotBit = new Uint8Array(l.bits.length);
    this.gotStar = new Uint8Array(l.stars.length);
    this.gone = new Uint8Array(l.mobs.length);
    this.lit = new Uint8Array(l.lamps.length);
    this.sink = new Float32Array(l.plats.length);
    this.x = l.plats[0].x0 + 3;
    this.y = l.plats[0].y;
  }
  copy(): Sim {
    const s = Object.create(Sim.prototype) as Sim;
    Object.assign(s, this);
    for (const k of ['gotBit', 'gotStar', 'gone', 'lit'] as const) s[k] = this[k].slice();
    s.sink = this.sink.slice();
    return s;
  }
  press() {
    this.held = true;
    this.want = 0.13;
  }
  release() {
    this.held = false;
  }
  /** height of something that floats */
  mobY(m: Mob) {
    return m.y + (m.bob ? Math.sin(this.t * 2 + m.x) * m.bob : 0);
  }
  mobX(m: Mob) {
    return m.x + (m.roam ? Math.sin(this.t * 1.5 + m.x) * m.roam : 0);
  }
  platY(i: number) {
    const s = this.sink[i];
    return this.l.plats[i].y - (s > 0.45 ? (s - 0.45) ** 2 * 14 : 0);
  }
  step(dt: number, say: (h: Happening) => void) {
    this.rest += Math.min(dt, 0.1);
    while (this.rest >= STEP) {
      this.rest -= STEP;
      this.tick(STEP, say);
    }
  }
  private tick(dt: number, say: (h: Happening) => void) {
    const { l } = this;
    if (this.over) return;
    this.t += dt;
    for (let i = 0; i < this.sink.length; i++) if (this.sink[i] > 0) this.sink[i] += dt;
    if (this.lift > 0) {
      this.lift = Math.max(0, this.lift - dt / 0.85);
      const k = 1 - this.lift;
      const e = k * k * (3 - 2 * k);
      this.x = this.liftFrom[0] + (this.liftTo[0] - this.liftFrom[0]) * e;
      this.y = this.liftFrom[1] + (this.liftTo[1] - this.liftFrom[1]) * e + Math.sin(k * Math.PI) * 2.4;
      if (!this.lift) {
        this.on = this.safe;
        this.sink.fill(0);
        this.vy = 0;
        this.left = 1;
        this.hurt = 0.9;
      }
      return;
    }
    this.hurt = Math.max(0, this.hurt - dt);
    this.slow = Math.max(0, this.slow - dt);
    this.want = Math.max(0, this.want - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    if (this.want > 0) {
      if (this.on >= 0 || this.coyote > 0) {
        this.vy = RULES.jump;
        this.on = -1;
        this.coyote = this.want = 0;
        say({ e: 'jump', i: 0 });
      } else if (this.left > 0) {
        this.vy = RULES.double;
        this.left--;
        this.want = 0;
        say({ e: 'double', i: 0 });
      }
    }
    const before = this.y;
    let nx = this.x + l.speed * (this.slow > 0 ? 0.45 : 1) * dt;
    if (this.on < 0) {
      this.vy -= (this.vy > 0 && this.held ? RULES.up : RULES.drop) * dt;
      this.vy = Math.max(this.vy, -RULES.max);
      this.y += this.vy * dt;
    }
    // the side of something higher
    for (let i = 0; i < l.plats.length; i++) {
      const p = l.plats[i];
      if (p.kind !== 'land' || this.x > p.x0 - 0.3 || nx <= p.x0 - 0.3) continue;
      const up = this.platY(i) - this.y;
      if (up > 0.75) nx = p.x0 - 0.3;
      else if (up > 0 && this.vy <= 4) {
        this.y = this.platY(i);
        this.land(i, say);
      }
    }
    this.x = nx;
    if (this.on >= 0) {
      const p = l.plats[this.on];
      this.y = this.platY(this.on);
      if (this.x > p.x1 + 0.25 || this.sink[this.on] > 1.1) {
        this.on = -1;
        this.vy = 0;
        this.coyote = 0.11;
      }
    } else if (this.vy <= 0) {
      for (let i = 0; i < l.plats.length; i++) {
        const p = l.plats[i];
        const y = this.platY(i);
        if (this.x < p.x0 - 0.35 || this.x > p.x1 + 0.3 || before < y - 0.12 || this.y > y || this.sink[i] > 1.1) continue;
        this.y = y;
        this.land(i, say);
        break;
      }
    }
    for (let i = 0; i < l.mobs.length; i++) {
      const m = l.mobs[i];
      if (this.gone[i] || Math.abs(m.x - this.x) > 4) continue;
      const mx = this.mobX(m);
      if (Math.abs(mx - this.x) > 1.3) continue;
      const top = this.mobY(m) + 1.15;
      const over = this.vy < 0 && before > top - 0.55;
      if (Math.abs(mx - this.x) < 1.05 && this.y < top && this.y > top - 1.9) {
        if (over) {
          this.vy = m.kind === 'sheep' ? RULES.sheep : this.held ? RULES.pop + 1.6 : RULES.pop;
          this.left = 1;
          this.on = -1;
          if (m.kind === 'puff') this.gone[i] = 1;
          say({ e: m.kind === 'sheep' ? 'sheep' : 'pop', i });
        } else if (m.kind === 'puff' && !this.hurt && Math.abs(mx - this.x) < 0.8) {
          this.hurt = 1.3;
          this.slow = 0.5;
          this.gone[i] = 2;
          say({ e: 'bump', i });
        }
      }
    }
    for (let i = 0; i < l.bits.length; i++) {
      const [bx, by] = l.bits[i];
      if (!this.gotBit[i] && Math.abs(bx - this.x) < 0.95 && Math.abs(by - this.y - 0.9) < 1.35) {
        this.gotBit[i] = 1;
        say({ e: 'bit', i });
      }
    }
    for (let i = 0; i < l.stars.length; i++) {
      const [bx, by] = l.stars[i];
      if (!this.gotStar[i] && Math.abs(bx - this.x) < 1.2 && Math.abs(by - this.y - 0.9) < 1.6) {
        this.gotStar[i] = 1;
        say({ e: 'star', i });
      }
    }
    for (let i = 0; i < l.lamps.length; i++)
      if (!this.lit[i] && this.x > l.lamps[i].x - 0.4) {
        this.lit[i] = 1;
        say({ e: 'lamp', i });
      }
    if (this.y < l.plats[this.safe].y - (l.deep ?? 7.5)) {
      say({ e: 'fall', i: this.safe });
      const p = l.plats[this.safe];
      this.lift = 1;
      this.liftFrom = [this.x, this.y];
      this.liftTo = [Math.max(p.x0 + 0.6, Math.min(p.x1 - 4.6, this.x)), p.y];
    }
    if (this.x >= l.end && this.on >= 0) {
      this.over = true;
      say({ e: 'end', i: 0 });
    }
  }
  private land(i: number, say: (h: Happening) => void) {
    const hard = this.vy < -9;
    this.on = i;
    this.vy = 0;
    this.left = 1;
    if (this.l.plats[i].kind === 'land') {
      if (this.l.plats[i].x1 - this.l.plats[i].x0 > 5.5) this.safe = i;
    } else if (!this.sink[i]) {
      this.sink[i] = 0.001;
      say({ e: 'cloud', i });
    }
    say({ e: 'land', i: hard ? 1 : 0 });
  }
}

/** what a careful player would do now; also proves that a level can be finished */
export function plan(s: Sim): 'wait' | 'tap' | 'hold' | 'letgo' {
  const look = (first: 'wait' | 'tap' | 'hold', depth: number, from: Sim): number => {
    const c = from.copy();
    let worth = 0;
    const say = (h: Happening) => {
      if (h.e === 'fall') worth -= 1000;
      if (h.e === 'bump') worth -= 300;
      if (h.e === 'bit') worth += 2;
      if (h.e === 'star') worth += 40;
      if (h.e === 'pop') worth += 8;
      if (h.e === 'end') worth += 500;
    };
    if (first !== 'wait') c.press();
    const n = 15;
    for (let i = 0; i < n; i++) {
      if (first === 'tap' && i === 4) c.release();
      c.step(1 / 60, say);
      if (worth < -900) return worth - (n - i);
    }
    if (first === 'hold') c.release();
    if (!depth) {
      for (let i = 0; i < 50 && worth > -900; i++) c.step(1 / 60, say);
      return worth;
    }
    return worth + Math.max(look('wait', depth - 1, c), look('hold', depth - 1, c));
  };
  if (s.held && s.vy > 0) {
    const a = s.copy();
    const b = s.copy();
    b.release();
    return look('wait', 2, b) > look('wait', 2, a) ? 'letgo' : 'wait';
  }
  const w = look('wait', 3, s);
  const t = look('tap', 3, s);
  const h = look('hold', 3, s);
  const best = Math.max(w, t, h);
  return best === w ? 'wait' : best === h ? 'hold' : 'tap';
}
