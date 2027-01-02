/** Things that more than one world of Dudley Golf uses. */
import * as THREE from 'three';
import type { ModelBuilder } from '../../three/builder';
import { SoftMaterial } from '../../three/softMaterial';
import { TAU, canvas, model, shaded, texture, type G } from './kit';
import type { Site } from './theme';

export const PI = Math.PI;
export type B = ModelBuilder;

/** something painted, on a flat board; `bright`: it gives light itself */
export function sign(w: number, h: number, draw: (g: G, W: number, H: number) => void, bright = true, px = 220) {
  const [cv, g] = canvas(Math.round(w * px), Math.round(h * px));
  draw(g, cv.width, cv.height);
  const map = texture(cv, false);
  const mat = bright ? new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true }) : new SoftMaterial({ map, rough: 0.8, transparent: true });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}
/** a round thing that is painted: lies flat, its middle at 0 */
export function plateau(r: number, draw: (g: G, R: number) => void, mat: ConstructorParameters<typeof SoftMaterial>[0] = {}, px = 512) {
  const [cv, g] = canvas(px, px);
  g.translate(px / 2, px / 2);
  draw(g, px / 2);
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 72), new SoftMaterial({ map: texture(cv, false), rough: 0.6, ...mat }));
  m.rotation.x = -PI / 2;
  m.receiveShadow = true;
  return m;
}
/** big friendly letters */
export function write(g: G, text: string, x: number, y: number, size: number, fill: string, edge = '', wide = 0.16) {
  g.font = `900 ${size}px "Baloo 2", system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = size * wide;
    g.strokeText(text, x, y);
  }
  g.fillStyle = fill;
  g.fillText(text, x, y);
}
/** two cat ears and a face: for idols, moons and signs. Size 1 = a head of radius 1 */
export function catFace(g: G, x: number, y: number, s: number, fur: string, eye: string, dark = '#1a1026') {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = fur;
  for (const k of [-1, 1]) {
    g.beginPath();
    g.moveTo(k * 0.92, -0.2);
    g.lineTo(k * 0.86, -1.24);
    g.lineTo(k * 0.18, -0.82);
    g.fill();
  }
  g.beginPath();
  g.ellipse(0, 0, 1, 0.88, 0, 0, TAU);
  g.fill();
  for (const k of [-1, 1]) {
    g.fillStyle = eye;
    g.beginPath();
    g.ellipse(k * 0.42, -0.05, 0.25, 0.29, 0, 0, TAU);
    g.fill();
    g.fillStyle = dark;
    g.beginPath();
    g.ellipse(k * 0.4, -0.03, 0.12, 0.2, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(k * 0.4 - 0.05, -0.13, 0.05, 0.06, 0, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#ff8fb0';
  g.beginPath();
  g.ellipse(0, 0.27, 0.09, 0.065, 0, 0, TAU);
  g.fill();
  g.restore();
}
/** something that hangs in the air and moves up and down a little */
export function bob(s: Site, o: THREE.Object3D, high = 0.08, speed = 1, seed = 0) {
  const y = o.position.y;
  s.tick((t) => {
    o.position.y = y + Math.sin(t * speed + seed) * high;
  });
  return o;
}
/** a flat ring of something, standing up (for wheels and swirls) */
export const shadedModel = (make: (b: B) => void, cast = true) => shaded(model(make), cast);
