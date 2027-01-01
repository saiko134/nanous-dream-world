/** Building a level piece by piece, from the left to the right. */
import { RULES, type Learn, type Level } from './sim';

export class Course {
  l: Level;
  /** the right end of what is there */
  x = 0;
  y = 0;
  constructor(speed = 6.4) {
    this.l = { plats: [], mobs: [], bits: [], stars: [], lamps: [], learn: [], end: 0, speed };
  }
  /** an island after a gap, higher or lower than the one before */
  land(len: number, gap = 0, dy = 0) {
    const x0 = this.x + gap;
    this.y += dy;
    this.l.plats.push({ x0, x1: x0 + len, y: this.y, kind: 'land' });
    this.x = x0 + len;
    return this;
  }
  cloud(len: number, gap: number, dy = 0) {
    const x0 = this.x + gap;
    this.y += dy;
    this.l.plats.push({ x0, x1: x0 + len, y: this.y, kind: 'cloud' });
    this.x = x0 + len;
    return this;
  }
  /** positions count back from the right end of the last piece */
  sheep(back: number) {
    this.l.mobs.push({ kind: 'sheep', x: this.x - back, y: this.y });
    return this;
  }
  puff(back: number, up = 0, bob = 0, roam = 0) {
    this.l.mobs.push({ kind: 'puff', x: this.x - back, y: this.y + up, bob, roam });
    return this;
  }
  row(back: number, n: number, up = 0.9, step = 1.15) {
    for (let i = 0; i < n; i++) this.l.bits.push([this.x - back + i * step, this.y + up]);
    return this;
  }
  /** lights along the jump that starts here */
  arc(back: number, v = RULES.jump, n = 6, from = 0) {
    const long = (v / RULES.up + Math.sqrt((v * v) / RULES.up / RULES.drop)) * 0.98;
    for (let i = 1; i <= n; i++) {
      const t = (long * i) / (n + 1);
      const up = v / RULES.up;
      const y = t < up ? v * t - (RULES.up / 2) * t * t : (v * v) / (2 * RULES.up) - (RULES.drop / 2) * (t - up) ** 2;
      this.l.bits.push([this.x - back + this.l.speed * t, this.y + from + y + 0.9]);
    }
    return this;
  }
  star(back: number, up: number) {
    this.l.stars.push([this.x - back, this.y + up]);
    return this;
  }
  lamp(back: number) {
    this.l.lamps.push({ x: this.x - back, y: this.y });
    return this;
  }
  learn(what: Learn, back: number) {
    this.l.learn.push({ x: this.x - back, what });
    return this;
  }
  end(back: number) {
    this.l.end = this.x - back;
    return this.l;
  }
}

/** mission 1: his garden in the clouds, up to the fence */
export function gardenRun(): Level {
  const c = new Course(6.5);
  // jumping
  c.land(19).row(9, 4).learn('jump', 0.9).arc(0.7);
  c.land(11, 3).row(8, 4).arc(0.7);
  c.land(9, 3.2, 1).row(7, 3).learn('hold', 0.9).arc(0.6);
  c.land(13, 4.4, 0.6).row(10, 4).lamp(4);
  // the sheep
  c.land(12, 3).sheep(5).arc(5, RULES.sheep, 9, 1.1).star(1.0, 8.2);
  c.land(11, 3.4, -0.6).row(9, 4).sheep(1.6).arc(1.6, RULES.sheep, 8, 1.1);
  c.land(14, 2.6, 4.2).row(11, 5).lamp(4);
  // what does not belong here
  c.land(17, 3, -1).learn('puff', 9.4).puff(6.2).arc(6.2, RULES.pop, 4, 1.1);
  c.land(18, 3.2).puff(12).puff(7.2).arc(12, RULES.pop, 4, 1.1).arc(7.2, RULES.pop, 4, 1.1);
  c.land(6.5, 3, 0.6).arc(0.6);
  c.land(13, 13.4, 0.4).row(10, 4).lamp(4);
  for (const [i, x] of [9.9, 5.6, 1.3].entries()) c.puff(13 + x, 0.2, 0.25).arc(13 + x, RULES.pop, 3, 1.3 + i * 0);
  // twice in the air, and clouds that do not stay
  c.land(11, 3, -0.8).learn('double', -1.9).arc(0.6);
  c.land(10, 6.4, 0.6).row(8, 4);
  c.cloud(3, 3, 0.5).row(2.4, 2).cloud(3, 3, 0.8).row(2.4, 2).cloud(3, 3, 0.8).row(2.4, 2).star(-1.9, 5.6);
  c.cloud(3, 3.4, -0.4).row(2.4, 2).cloud(3, 3, 0.7).row(2.4, 2);
  c.land(14, 3.2, -0.6).row(11, 5).lamp(4);
  // everything together
  c.land(13, 3.2).sheep(6).arc(6, RULES.sheep, 8, 1.1).puff(1.2);
  c.land(9, 4.4, 1).puff(4).arc(4, RULES.pop, 4, 1.1);
  c.cloud(2.8, 3.2, 0.8).row(2.2, 2).cloud(2.8, 3.2, 1).row(2.2, 2);
  c.land(8, 6.2, 0.4).sheep(1.5).arc(1.5, RULES.sheep, 8, 1.1).star(-3.6, 8.6);
  c.land(12, 7.4, 1.4).row(9, 3).puff(3.4);
  c.land(6, 5.2, -1).arc(0.6);
  c.land(24, 4.6, -0.6).row(20, 9).lamp(7);
  return c.end(5.2);
}

/** a row of things that bounce, over a hole without any ground */
function bounces(c: Course, n: number, gap = 6.6, first = 3.4) {
  for (let i = 0; i < n; i++) {
    c.l.mobs.push({ kind: 'sheep', x: c.x + first + i * gap, y: c.y - 1 });
    if (i) c.row(-first - (i - 0.5) * gap + 1.1, 3, 4.6, 1.1);
  }
  return first + (n - 1) * gap;
}

/** mission 17: three little fish, and the dog they belong to */
export function jettyRun(): Level {
  const c = new Course(6.9);
  c.l.deep = 5.4;
  c.land(16).row(9, 5).arc(0.7);
  c.land(10, 3.2).row(8, 5).arc(0.6);
  c.land(13, 3.4, 0.7).learn('puff', 9).puff(5.4, 0, 0, 0.5).arc(5.4, RULES.pop, 4, 1.1);
  c.land(8, 3.4).row(6, 3).arc(0.6);
  c.cloud(3.2, 3.2).row(2.5, 2).cloud(3.2, 3.2).row(2.5, 2);
  c.land(13, 3.2, 0.5).row(11, 5).star(-1.6, 3.9).lamp(5);
  // the crabs of low tide
  c.land(19, 3.6, -0.7).puff(14, 0, 0, 0.9).puff(8.6, 0, 0, 0.9).puff(3.2).arc(14, RULES.pop, 4, 1.1).arc(8.6, RULES.pop, 4, 1.1).arc(3.2, RULES.pop, 5, 1.1);
  c.land(9, 4.2).row(7, 4).arc(0.6);
  // the buoys
  let far = bounces(c, 2);
  c.land(12, far + 4.2, 1).row(10, 5).arc(0.6).lamp(3);
  c.land(8, 5.8, 0.4).row(6, 3).star(-2.6, 5);
  c.land(11, 5.6, -1).puff(5, 0, 0, 1.4).arc(5, RULES.pop, 4, 1.1);
  c.cloud(3, 3.2).row(2.4, 2).cloud(3, 3.4, 0.5).row(2.4, 2).cloud(3, 3.4, 0.5).row(2.4, 2).cloud(3, 3.4, -0.4).row(2.4, 2);
  c.land(12, 3.2, -0.3).row(10, 5).lamp(5);
  // and now he is really awake
  c.land(7, 3.6).arc(0.6).land(7, 4).arc(0.6).land(7, 4).row(5, 3);
  far = bounces(c, 3);
  c.land(13, far + 4.4, 0.4).puff(7).puff(2.2).arc(7, RULES.pop, 4, 1.1).arc(2.2, RULES.pop, 5, 1.1);
  c.land(8, 5, 0.5).row(6, 3).star(-2.4, 5.2);
  c.land(9, 5.6, -0.8).row(7, 4).arc(0.6);
  c.land(22, 3.6, -0.4).row(18, 9).lamp(7);
  return c.end(5);
}

/** mission 26: downhill, on a chest, on one roller skate */
export function streetRun(): Level {
  const c = new Course(7.7);
  c.land(18).row(10, 5).arc(0.7);
  c.land(12, 3.4, -1).row(10, 6).arc(0.7);
  c.land(14, 3.8, -1).puff(5.6).arc(5.6, RULES.pop, 4, 1.1);
  c.land(11, 3.6, -1.2).row(9, 5).lamp(4.5).arc(0.6);
  // a mattress somebody put at the road
  c.land(13, 3.8, -1).row(11, 4).sheep(2).arc(2, RULES.sheep, 9, 1.1).star(-4.6, 8.4);
  c.land(13, 9.6, 1.4).row(7, 4).arc(0.6);
  c.land(8, 5.6, -1.6).row(6, 3).arc(0.6).land(8, 5.6, -1.6).row(6, 3).arc(0.6);
  c.land(15, 4, -1.4).puff(8.6).puff(3).arc(8.6, RULES.pop, 4, 1.1).arc(3, RULES.pop, 4, 1.1).lamp(11.8);
  // the road is open; the planks hold for a moment
  c.cloud(3.4, 3.6, -0.6).row(2.7, 2).cloud(3.4, 3.8, -0.6).row(2.7, 2).cloud(3.4, 3.8, -0.6).row(2.7, 2);
  c.land(12, 3.6, -0.6).row(10, 5).lamp(4).arc(0.6);
  c.land(11, 7.2, -2).row(9, 4).star(-2.8, 5);
  c.land(10, 6.2, -1).puff(4).arc(4, RULES.pop, 4, 1.1);
  c.land(12, 4, -1.4).sheep(1.6).arc(1.6, RULES.sheep, 9, 1.1);
  c.land(10, 9.8, 1).row(8, 4).arc(0.6).lamp(3.6);
  for (let i = 0; i < 4; i++) c.land(6.4, 4.2, -1.5).row(4.6, 3).arc(0.6);
  c.cloud(3.4, 3.8, -0.4).row(2.7, 2).cloud(3.4, 3.8, 0.7).row(2.7, 2).star(-2, 4.4);
  c.land(17, 4.4, -1).puff(10.5).puff(5).arc(10.5, RULES.pop, 4, 1.1).arc(5, RULES.pop, 4, 1.1);
  c.land(26, 4.4, -1.4).row(22, 12).lamp(8);
  return c.end(5.4);
}

/** mission 40: the market, and the shortest way is over it */
export function marketRun(): Level {
  const c = new Course(6.8);
  c.l.deep = 6;
  c.land(16).row(9, 5).arc(0.7);
  c.land(9, 3.2, 0.6).row(7, 4).arc(0.6);
  c.land(9, 3.4, -0.8).row(7, 4).lamp(4);
  let far = bounces(c, 2);
  c.land(10, far + 4.2, 0.6).row(8, 4).star(-2, 4.6);
  c.land(13, 4.4, 0.4).puff(6).arc(6, RULES.pop, 4, 1.1);
  c.cloud(3.2, 3.4, 0.6).row(2.5, 2).cloud(3.2, 3.4, 0.8).row(2.5, 2).cloud(3.2, 3.4, 0.8).row(2.5, 2);
  c.land(12, 3.4, 0.4).row(10, 5).lamp(4.4).arc(0.6);
  c.land(7, 5.4, -1.4).row(5, 3).arc(0.6).land(7, 5.4, -1.2).row(5, 3);
  far = bounces(c, 3);
  c.land(11, far + 4.4, 1).row(9, 4).lamp(4).star(-2.6, 5.2);
  // the gulls want the fish as well
  c.land(18, 5.4, -1).puff(13, 0, 0.2).puff(7.8, 0, 0.2).puff(2.6).arc(13, RULES.pop, 4, 1.1).arc(7.8, RULES.pop, 4, 1.1).arc(2.6, RULES.pop, 5, 1.1);
  c.land(10, 4.4, 0.8).row(8, 4).lamp(3.4).arc(0.6);
  c.cloud(3, 3.4, 0.4).row(2.4, 2).cloud(3, 3.4, 0.6).row(2.4, 2);
  far = bounces(c, 2);
  c.land(8, far + 4.2, 0.4).row(6, 3).arc(0.6);
  c.land(8, 8, -1.2).row(6, 3).star(-2.6, 5);
  c.land(12, 5.6, -0.8).puff(5).arc(5, RULES.pop, 4, 1.1);
  c.land(24, 3.6, -0.8).row(20, 10).lamp(7.4);
  return c.end(5.2);
}

/** mission 47: where her feet went; the sea is right behind */
export function beachRun(): Level {
  const c = new Course(6.7);
  c.l.deep = 4.2;
  c.land(17).row(12, 8).arc(0.7);
  c.land(12, 3.2, 0.3).row(10, 7).lamp(3);
  // here she hopped
  for (let i = 0; i < 3; i++) c.land(6, 3.2, i % 2 ? -0.5 : 0.5).row(4.4, 3).arc(0.6);
  c.land(13, 3.4, 0.2).puff(6, 0, 0, 1.2).arc(6, RULES.pop, 4, 1.1).row(11, 3);
  c.cloud(3.2, 3.2, -0.2).row(2.5, 2).cloud(3.2, 3.3, 0.3).row(2.5, 2).cloud(3.2, 3.3, 0.3).row(2.5, 2).star(-1.9, 4.2);
  c.land(12, 3.3, -0.2).row(10, 7).lamp(3.4).arc(0.6);
  // here she started running
  c.land(15, 4.4).row(13, 10).arc(0.6);
  let far = bounces(c, 2, 6.4);
  c.land(11, far + 4.2, 0.4).row(9, 5).lamp(3);
  c.cloud(3, 3.3).row(2.4, 2).cloud(3, 3.5, 0.5).row(2.4, 2).cloud(3, 3.5, -0.5).row(2.4, 2).cloud(3, 3.5, 0.5).row(2.4, 2);
  c.land(9, 5, -0.4).row(7, 4).star(-2.4, 5);
  c.land(14, 5.4, 0.3).puff(8, 0, 0, 1).puff(2.8).arc(8, RULES.pop, 4, 1.1).arc(2.8, RULES.pop, 5, 1.1);
  c.land(10, 5, -0.3).row(8, 6).lamp(3.4);
  far = bounces(c, 3, 6.4);
  c.land(8, far + 4.2, 0.3).row(6, 4).star(-2.6, 5);
  c.cloud(3, 5.4).row(2.4, 2).cloud(3, 3.5).row(2.4, 2).cloud(3, 3.5).row(2.4, 2);
  c.land(24, 3.4).row(21, 14).lamp(6.5);
  return c.end(4.6);
}
