import type * as THREE from 'three';
import type { Ground, LandStyle, TubeStyle } from './kit';
import type { Course, Mover } from './physics';
import type { MusicTheme } from '../../core/audio/engine';

/** what a world can use while it is being built */
export interface Site {
  c: Course;
  group: THREE.Group;
  time: { value: number };
  /** called for every picture */
  tick: (f: (t: number, dt: number) => void) => void;
  add: <T extends THREE.Object3D>(o: T, x?: number, y?: number, z?: number, turn?: number, size?: number) => T;
  /** stands on the ground next to the course, out of the way; gives back how many found a place */
  scatter: (n: number, r: number, make: (i: number) => THREE.Object3D, o?: { gap?: number; far?: number; y?: number; turn?: boolean }) => THREE.Object3D[];
  take: (x: number, z: number, r: number) => void;
  rnd: () => number;
}
export interface Theme {
  music: MusicTheme;
  sky: { top: string; horizon: string; glsl?: string };
  light: { key: string; power: number; from?: [number, number, number]; up: string; down: string; soft: number; fill?: string; rim?: string; env: number };
  ground: Ground;
  land: LandStyle;
  rim: TubeStyle;
  /** the top of the thing behind the basket that has to be in sight */
  hero?: [x: number, y: number, z: number];
  /** from which side the first look is taken (left is below 0) */
  turn?: number;
  ball: string;
  flag: string;
  /** the weave of the basket, and the cushion in it */
  basket?: [string, string, string];
  /** the round patch you start from, and its stitches */
  tee: [string, string];
  /** how bright the side sounds: 0 snow, 1 glass */
  wall: number;
  /** the colour of the dust the ball kicks up */
  dust: string;
  /** everything else */
  build: (s: Site) => void;
  /** what Dudley sits on; his paws are at 0 */
  seat: (s: Site) => THREE.Object3D;
  button?: (r: number, i: number, s: Site) => THREE.Object3D;
  spool?: (r: number, i: number, s: Site) => THREE.Object3D;
  /** lies along x; its middle at the height of the ball */
  mover?: (m: Mover, i: number, s: Site) => THREE.Object3D;
  /** the strip that pulls: painted 128 wide and 128 long, pointing up */
  ribbon?: (g: CanvasRenderingContext2D) => void;
  /** in: lies flat in its hole; out: its mouth to +x */
  portal?: (i: number, s: Site) => { in: THREE.Object3D; out: THREE.Object3D };
  /** falls over when it is hit */
  pin?: (r: number, i: number, s: Site) => THREE.Object3D;
  /** what he says when all of them are gone */
  cheer?: string;
  /** throws the ball up */
  jump?: (r: number, i: number, s: Site) => THREE.Object3D;
  /** the part of the floor that turns; its top at 0 */
  disc?: (r: number, i: number, s: Site) => THREE.Object3D;
  /** lies along x, `long` wide, its foot at 0: it goes down when the ball has been on the plate */
  gate?: (long: number, s: Site) => THREE.Object3D;
  plate?: (s: Site) => THREE.Object3D;
  /** the colour of the stripes in the wind, or of the bubbles in the current */
  wind?: string;
  /** somebody was hit */
  hit?: (what: 'button' | 'spool', i: number) => void;
}
