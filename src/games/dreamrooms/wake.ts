/**
 * Where the room is awake. Everything that finds its place lets the colour run
 * out over the floor and up the walls. This keeps a small map of it (floor, left
 * wall and right wall in one picture), which the walls and the floor look up
 * while they are drawn (see `wake` in three/softMaterial.ts).
 */
import * as THREE from 'three';
import { WAKE } from '../../three/softMaterial';
import { daylight } from './dream';

export const N = 80;

interface Wave {
  x: number;
  y: number;
  z: number;
  reach: number;
  t: number;
  dur: number;
}

/** Paints a ball of light into the map: floor in red, left wall in green, right wall in blue. */
export function paintBall(data: Uint8Array, size: { W: number; H: number; D: number }, x: number, y: number, z: number, r: number, indoors = true) {
  const soft = 0.34;
  const plane = (ch: number, u: number, v: number, away: number, U: number, V: number) => {
    // where the ball touches this plane
    const rr = r * r - away * away;
    if (rr <= 0.0004) return;
    const rad = Math.sqrt(rr);
    const du = U / N;
    const dv = V / N;
    const i0 = Math.max(0, Math.floor((u - rad) / du));
    const i1 = Math.min(N - 1, Math.ceil((u + rad) / du));
    const j0 = Math.max(0, Math.floor((v - rad) / dv));
    const j1 = Math.min(N - 1, Math.ceil((v + rad) / dv));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d = Math.hypot((i + 0.5) * du - u, (j + 0.5) * dv - v);
        const k = Math.min(1, (rad - d) / soft);
        if (k <= 0) continue;
        const at = (j * N + i) * 4 + ch;
        const val = Math.round(k * k * (3 - 2 * k) * 255);
        if (val > data[at]) data[at] = val;
      }
  };
  plane(0, x, z, indoors ? Math.max(0, y) : 0, size.W, size.D);
  if (!indoors) return;
  plane(1, z, y, Math.max(0, x), size.D, size.H);
  plane(2, x, y, Math.max(0, z), size.W, size.H);
}

export class WakeMap {
  readonly data = new Uint8Array(N * N * 4);
  private tex: THREE.DataTexture;
  private waves: Wave[] = [];
  private all = { from: 0, to: 0, t: 1, dur: 1 };
  /** how much light the morning brings by itself, also to corners where nothing stands */
  private day = 0;
  private dayGoal = 0;

  constructor(
    private size: { W: number; H: number; D: number },
    private indoors: boolean,
    night: [number, number, number],
  ) {
    this.tex = new THREE.DataTexture(this.data, N, N, THREE.RGBAFormat);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.tex.needsUpdate = true;
    WAKE.wakeMap.value = this.tex;
    WAKE.wakeSize.value.set(size.W, size.H, size.D);
    WAKE.wakeIn.value = indoors ? 1 : 0;
    WAKE.wakeAll.value = 0;
    WAKE.wakeFront.value = 0;
    WAKE.wakeNight.value.set(...night);
  }

  /** the colour runs out from here (at once, for a room that is picked up again) */
  from(x: number, y: number, z: number, reach: number, instant = false) {
    if (instant) {
      paintBall(this.data, this.size, x, y, z, reach, this.indoors);
      this.tex.needsUpdate = true;
    } else this.waves.push({ x, y, z, reach, t: 0, dur: 0.75 + reach * 0.16 });
  }

  /** the whole room, in one go */
  everything(instant = false, dur = 1.6) {
    this.all = instant ? { from: 1, to: 1, t: 1, dur: 1 } : { from: WAKE.wakeAll.value, to: 1, t: 0, dur };
    if (instant) WAKE.wakeAll.value = 1;
  }

  /** this part of the room is done: outside it is getting light */
  morning(part: number, instant = false) {
    this.dayGoal = daylight(part);
    if (instant) this.day = WAKE.wakeAll.value = this.dayGoal;
  }

  /** Dudley walks around in a little light of his own */
  carry(p: THREE.Vector3) {
    WAKE.wakeCat.value.set(p.x, p.y + 0.2, p.z, 0.98 + Math.sin(performance.now() / 900) * 0.04);
  }

  update(dt: number) {
    this.day += (this.dayGoal - this.day) * Math.min(1, dt * 1.2);
    if (this.all.to < 1) WAKE.wakeAll.value = this.day;
    if (this.all.t < 1) {
      this.all.t = Math.min(1, this.all.t + dt / this.all.dur);
      const u = this.all.t;
      WAKE.wakeAll.value = this.all.from + (this.all.to - this.all.from) * u * u * (3 - 2 * u);
    }
    // the edge of the light shimmers while it moves
    const goal = this.waves.length ? 1 : 0;
    WAKE.wakeFront.value += (goal - WAKE.wakeFront.value) * Math.min(1, dt * (goal ? 12 : 2.4));
    if (!this.waves.length) return;
    let n = 0;
    for (const w of this.waves) {
      w.t += dt;
      const u = Math.min(1, w.t / w.dur);
      paintBall(this.data, this.size, w.x, w.y, w.z, w.reach * (1 - (1 - u) ** 3), this.indoors);
      if (u < 1) this.waves[n++] = w;
    }
    this.waves.length = n;
    this.tex.needsUpdate = true;
  }

  dispose() {
    this.tex.dispose();
    // (the next room may have moved in already)
    if (WAKE.wakeMap.value !== this.tex) return;
    WAKE.wakeAll.value = 1;
    WAKE.wakeMap.value = null;
    WAKE.wakeCat.value.w = 0;
  }
}
