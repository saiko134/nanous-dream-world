/**
 * Jewel Dreams pictures in level order: per world the 5 originals (drawn
 * with simple shapes, below) followed by 20 newer ones from ./art.
 */
import type { Picture } from './types';
import { W1 } from './art/w1';
import { W2 } from './art/w2';
import { W3 } from './art/w3';
import { W4 } from './art/w4';
import { W5 } from './art/w5';
import { Pix, all, and, or, not, above, below, leftOf, rightOf, circle, ellipse, rect, poly, line, heart, star, type P } from './pixel';

const side =
  (cx: number, cy: number, ax: number, ay: number, t: number): P =>
  (x, y) =>
    (x - cx) * ax + (y - cy) * ay > t;
const ring = (cx: number, cy: number, r0: number, r1: number): P => and(circle(cx, cy, r1), not(circle(cx, cy, r0)));
const wave = (y0: number, amp: number, k: number, ph: number) => (x: number) => y0 + Math.sin(x * k + ph) * amp;

/* ------------------------------ World 1 ------------------------------ */

function strawberry() {
  const p = new Pix(13, 14);
  const body = and(or(ellipse(6.5, 7.4, 5.9, 4.3), poly([[0.9, 8], [12.1, 8], [6.5, 14]])), below(3.4));
  p.fill('#f0466b', body);
  p.recolor('#f0466b', '#c42a54', side(6.5, 8, 0.75, 0.65, 2.6));
  p.recolor(['#f0466b', '#c42a54'], '#ffe08a', and((x, y) => (Math.floor(x) + Math.floor(y) * 3) % 4 === 0, below(5), above(12.6), not(ellipse(4.2, 6.2, 1.4, 2, -0.5))));
  p.fill('#ff8fab', ellipse(4.1, 6.3, 1.2, 1.9, -0.5));
  p.fill('#5cc97a', or(ellipse(4.3, 3.7, 2.4, 0.95, 0.35), ellipse(8.7, 3.7, 2.4, 0.95, -0.35), ellipse(6.5, 4, 1.1, 1.5)));
  p.fill('#2f9e5a', or(line(6.5, 0.4, 6.5, 3, 1.1), and(or(ellipse(4.3, 3.7, 2.4, 0.95, 0.35), ellipse(8.7, 3.7, 2.4, 0.95, -0.35)), below(4.1))));
  return p.done('Strawberry');
}

function pinkHeart() {
  const p = new Pix(13, 12);
  p.fill('#ff7fb0', heart(6.5, 5.4, 5.45));
  p.recolor('#ff7fb0', '#f2579a', side(6.5, 5, 0.55, 0.8, 2.3));
  p.recolor('#ff7fb0', '#ffb3cf', ellipse(3.9, 3.4, 2.2, 1.5, -0.5));
  p.edge('#c2306a');
  p.fill('#fff0f6', or(circle(3.4, 3.1, 0.75), circle(5, 2.4, 0.45)));
  return p.done('Pink Heart');
}

function cherry() {
  const p = new Pix(13, 13);
  p.fill('#8a5a3c', or(line(4.3, 8, 7.4, 1.6, 1.05), line(9.6, 7.6, 7.4, 1.6, 1.05)));
  p.fill('#6ccf7e', ellipse(10, 2.4, 2.5, 1.1, -0.35));
  p.fill('#3fa463', and(ellipse(10, 2.4, 2.5, 1.1, -0.35), side(10, 2.4, 0.3, 1, 0.25)));
  p.fill('#e8335a', or(circle(4.2, 9.6, 3.1), circle(9.6, 9.2, 3.1)));
  p.recolor('#e8335a', '#a81f45', or(and(circle(4.2, 9.6, 3.1), side(4.2, 9.6, 0.7, 0.7, 1.15)), and(circle(9.6, 9.2, 3.1), side(9.6, 9.2, 0.7, 0.7, 1.15))));
  p.fill('#ffb0c2', or(circle(3.1, 8.5, 0.75), circle(8.5, 8.1, 0.75)));
  return p.done('Cherry');
}

function butterfly() {
  const p = new Pix(15, 12);
  const up = or(ellipse(4, 4.3, 3.7, 3.3, -0.5), ellipse(11, 4.3, 3.7, 3.3, 0.5));
  const low = or(ellipse(4.7, 8.7, 2.7, 2.3, 0.45), ellipse(10.3, 8.7, 2.7, 2.3, -0.45));
  p.fill('#b79cff', up);
  p.fill('#e6dcff', low);
  p.edge('#7b5cd6');
  p.fill('#ff9fd0', or(circle(3.6, 3.9, 1.15), circle(11.4, 3.9, 1.15), circle(4.6, 9, 0.75), circle(10.4, 9, 0.75)));
  p.fill('#4b3a7a', or(rect(7, 2.4, 8, 10.6), line(7.5, 2.6, 5.6, 0.4, 0.9), line(7.5, 2.6, 9.4, 0.4, 0.9)));
  return p.done('Butterfly');
}

function teddy() {
  const p = new Pix(14, 14);
  const B = '#c98b5a';
  const T = '#f0cfa5';
  p.fill(B, or(circle(3.2, 2.7, 2.05), circle(10.8, 2.7, 2.05), circle(7, 5.9, 4.4), ellipse(7, 11.7, 4.6, 2.6), ellipse(2.5, 10.5, 1.4, 2.1, 0.55), ellipse(11.5, 10.5, 1.4, 2.1, -0.55)));
  p.edge('#9a6237', all, [B]);
  p.fill(T, or(circle(3.2, 2.7, 0.95), circle(10.8, 2.7, 0.95), ellipse(7, 7.5, 2.05, 1.45), ellipse(7, 12, 2.3, 1.5)));
  p.dots('#3a2730', [
    [5, 5],
    [8, 5],
    [6, 7],
    [7, 7],
  ]);
  p.fill('#ff8fb8', or(poly([[4.3, 8.6], [7, 9.7], [4.3, 10.8]]), poly([[9.7, 8.6], [7, 9.7], [9.7, 10.8]])));
  return p.done('Teddy Bear');
}

/* ------------------------------ World 2 ------------------------------ */

function sleepingKitten() {
  const p = new Pix(16, 13);
  p.fill('#ff9fc4', ellipse(8, 10.4, 7.7, 2.5));
  p.recolor('#ff9fc4', '#e57aa6', below(11));
  p.edge('#f2c46b', below(10.6));
  const K = '#2b2633';
  p.fill(K, or(ellipse(9.3, 7.7, 5.1, 2.7), circle(4.6, 6.9, 2.7), poly([[2, 5.6], [2.4, 2.4], [4.4, 4.5]]), poly([[4.7, 4.3], [6.6, 2.6], [6.9, 5.6]])));
  p.fill(K, and(ellipse(9.6, 8.7, 6.3, 2.4), not(ellipse(9.6, 8.3, 5.2, 1.5)), below(8.6)));
  p.recolor(K, '#4a4458', and(above(6.1), rightOf(7.4)));
  p.dots('#f7a1c0', [
    [3, 4],
    [5, 4],
    [4, 8],
  ]);
  p.dots('#b8a9d9', [
    [3, 7],
    [5, 7],
  ]);
  p.dots('#ffffff', [
    [11, 1],
    [12, 1],
    [13, 1],
    [12, 2],
    [11, 3],
    [12, 3],
    [13, 3],
    [14, 0],
    [15, 0],
  ]);
  return p.done('Sleeping Kitten');
}

function bunny() {
  const p = new Pix(14, 16);
  const W = '#ffffff';
  p.fill(W, or(ellipse(4.6, 3.7, 1.6, 3.6, -0.15), ellipse(9.4, 3.7, 1.6, 3.6, 0.15), circle(7, 8.7, 3.9), ellipse(7, 13.3, 4.5, 2.6), ellipse(4.3, 15.2, 1.6, 0.8), ellipse(9.7, 15.2, 1.6, 0.8)));
  p.edge('#e6e0ee', all, [W]);
  p.recolor(W, '#e6e0ee', and(rightOf(8.6), below(11.8)));
  p.fill('#ffb6cf', or(ellipse(4.6, 4.1, 0.65, 2.4, -0.15), ellipse(9.4, 4.1, 0.65, 2.4, 0.15), circle(4.3, 9.9, 0.7), circle(9.7, 9.9, 0.7)));
  p.dots('#3a2f55', [
    [5, 8],
    [8, 8],
  ]);
  p.dots('#ff7fa8', [
    [6, 9],
    [7, 9],
  ]);
  p.fill('#ff9a3d', line(9.6, 13.6, 12.6, 10.6, 1.7));
  p.dots('#e0782a', [
    [11, 11],
    [10, 13],
  ]);
  p.fill('#6ccf7e', or(ellipse(13.1, 9.6, 0.9, 0.5, -1), ellipse(12.4, 9.2, 0.9, 0.45, -1.8)));
  return p.done('Little Bunny');
}

function redPanda() {
  const p = new Pix(16, 14);
  const OR = '#e8743b';
  p.fill('#8a3b22', or(ellipse(3, 3.2, 2.2, 2.4, -0.5), ellipse(13, 3.2, 2.2, 2.4, 0.5)));
  p.fill('#fff4ea', or(ellipse(3.2, 3.5, 1, 1.2, -0.5), ellipse(12.8, 3.5, 1, 1.2, 0.5)));
  p.fill(OR, ellipse(8, 8, 6.5, 5.3));
  p.recolor(OR, '#f59a5f', ellipse(8, 5.2, 2.2, 2));
  p.fill('#fff4ea', or(circle(5.4, 5.6, 0.95), circle(10.6, 5.6, 0.95), ellipse(4.1, 9.7, 1.8, 1.5), ellipse(11.9, 9.7, 1.8, 1.5), ellipse(8, 10.4, 2.3, 1.7)));
  p.recolor('#fff4ea', '#f6d2ae', below(11.2));
  p.fill('#8a3b22', or(ellipse(5.5, 8.3, 0.8, 1.7, 0.4), ellipse(10.5, 8.3, 0.8, 1.7, -0.4)));
  p.dots('#2b2026', [
    [5, 7],
    [10, 7],
    [7, 9],
    [8, 9],
  ]);
  return p.done('Red Panda');
}

function penguin() {
  const p = new Pix(14, 16);
  const NV = '#2f3557';
  p.fill(NV, or(ellipse(7, 9.2, 5.5, 6.4), ellipse(1.7, 10.6, 0.95, 2.6, 0.3), ellipse(12.3, 10.6, 0.95, 2.6, -0.3)));
  p.recolor(NV, '#55608a', ellipse(4.6, 4.4, 1.8, 1.3, -0.4));
  p.fill('#ffffff', or(ellipse(7, 6.8, 3.7, 2.9), ellipse(7, 11.3, 3.9, 3.9)));
  p.recolor('#ffffff', '#e3e9f5', or(and(rightOf(9.2), below(9.5)), below(14)));
  p.dots(NV, [
    [5, 6],
    [8, 6],
  ]);
  p.fill('#ffad42', poly([[5.9, 7.3], [8.1, 7.3], [7, 8.9]]));
  p.fill('#e8465f', and(rect(1.4, 9.1, 12.6, 10.2), ellipse(7, 9.2, 5.6, 6.4)));
  p.fill('#e8465f', rect(9, 10, 10.4, 12.6));
  p.recolor('#e8465f', '#ffd1dc', (x) => Math.floor(x) % 3 === 0);
  p.fill('#ff8f2e', or(ellipse(4.7, 15.4, 1.6, 0.6), ellipse(9.3, 15.4, 1.6, 0.6)));
  return p.done('Baby Penguin');
}

function retriever() {
  const p = new Pix(16, 15);
  const head = or(ellipse(8, 6.2, 4.7, 4.6), ellipse(8, 9.6, 4.1, 3.4));
  p.fill('#e9b25c', head);
  p.recolor('#e9b25c', '#f5c978', and(ellipse(8, 4, 3.2, 2.2), above(5)));
  p.fill('#f8e2b8', or(ellipse(8, 10.4, 3, 2.4), ellipse(8, 3.9, 0.8, 1.6)));
  p.fill('#a8692a', or(ellipse(2.6, 7.4, 1.9, 4.1, 0.28), ellipse(13.4, 7.4, 1.9, 4.1, -0.28)));
  p.fill('#3b2a22', ellipse(8, 9.2, 1.4, 0.85));
  p.fill('#ff8fa8', and(ellipse(8, 12.1, 0.9, 1.1), below(11.4)));
  p.dots('#2b2026', [
    [5, 6],
    [10, 6],
  ]);
  p.fill('#e8465f', rect(3.6, 13.1, 12.4, 14.2));
  p.set(8, 13, '#ffd55a');
  return p.done('Golden Retriever');
}/* ------------------------------ World 3 ------------------------------ */

function roseBouquet() {
  const p = new Pix(18, 20);
  const cone = poly([[2.6, 9], [15.4, 9], [10.3, 19.9], [7.7, 19.9]]);
  p.fill('#6ccf7e', or(ellipse(2.8, 7.8, 2.5, 1, 0.6), ellipse(15.2, 7.8, 2.5, 1, -0.6), ellipse(4.6, 3.6, 2, 0.9, 1.1), ellipse(13.4, 3.6, 2, 0.9, -1.1)));
  p.edge('#3f9a5c', below(7));
  p.fill('#fff3e2', cone);
  p.recolor('#fff3e2', '#ead1b5', or(and(leftOf(9), below(11)), line(9, 9, 9, 20, 0.6)));
  const roses: [number, number, number, string, string, string][] = [
    [6.4, 6.3, 2.7, '#ff5c8a', '#d93a6c', '#ffb3c8'],
    [11.6, 6.3, 2.7, '#ff5c8a', '#d93a6c', '#ffb3c8'],
    [9, 3.2, 2.5, '#ff5c8a', '#d93a6c', '#ffb3c8'],
    [3.9, 9.4, 1.9, '#ffb38a', '#f08a5c', '#ffb3c8'],
    [14.1, 9.4, 1.9, '#ffb38a', '#f08a5c', '#ffb3c8'],
  ];
  for (const [x, y, r, a, b, c] of roses) {
    p.fill(a, circle(x, y, r));
    p.fill(b, ring(x, y, r * 0.38, r * 0.62));
    p.fill(c, circle(x - r * 0.35, y - r * 0.35, r * 0.28));
  }
  p.fill('#ff8fb8', or(and(cone, rect(0, 12.7, 18, 13.9)), ellipse(7.1, 13.3, 1.6, 0.9, 0.5), ellipse(10.9, 13.3, 1.6, 0.9, -0.5)));
  p.fill('#d9578f', or(line(8.6, 14, 7, 17.2, 0.9), line(9.4, 14, 11, 17.2, 0.9), circle(9, 13.3, 0.7)));
  return p.done('Rose Bouquet');
}

function strawberryCake() {
  const p = new Pix(18, 18);
  p.fill('#f4f1fb', ellipse(9, 16.4, 8.8, 1.5));
  p.edge('#c9c2e6', below(16.4));
  p.fill('#f6d6a8', rect(2.4, 8, 15.6, 15.8));
  p.recolor('#f6d6a8', '#e8bf85', rightOf(13.6));
  p.fill('#fffaf0', or(rect(2.4, 10.5, 15.6, 11.3), rect(2.4, 13.1, 15.6, 13.9)));
  p.fill('#ffc1d6', or(rect(2.4, 6.6, 15.6, 8.4), ellipse(9, 6.6, 6.6, 1.3), circle(3.4, 8.7, 0.75), circle(6, 8.9, 0.85), circle(9, 8.7, 0.75), circle(12, 8.9, 0.85), circle(14.6, 8.7, 0.75)));
  p.recolor('#ffc1d6', '#f59ab8', or(and(ellipse(9, 6.6, 6.6, 1.3), not(ellipse(9, 6.4, 5.4, 0.8))), rightOf(14.2)));
  const berries: [number, number][] = [
    [5.4, 4.8],
    [9, 4.2],
    [12.6, 4.8],
  ];
  for (const [x, y] of berries) {
    p.fill('#f0466b', circle(x, y, 1.5));
    p.fill('#ff9db4', circle(x - 0.55, y - 0.45, 0.5));
    p.fill('#5cc97a', ellipse(x, y - 1.6, 0.9, 0.45));
  }
  return p.done('Strawberry Cake');
}

function pinkCamera() {
  const p = new Pix(20, 16);
  const body = and(rect(0.6, 4, 19.4, 14.8), not(or(circle(0.6, 4, 0.7), circle(19.4, 4, 0.7), circle(0.6, 14.8, 0.7), circle(19.4, 14.8, 0.7))));
  p.fill('#ffb3cf', body);
  p.recolor('#ffb3cf', '#ff8fb8', above(6.2));
  p.recolor('#ffb3cf', '#f07aa6', below(13.6));
  p.fill('#ffd55a', rect(2.8, 2.4, 5.8, 4));
  p.fill('#fff7c2', rect(13.8, 2.2, 17.4, 4));
  p.fill('#5b4a7a', circle(10, 9.4, 4.7));
  p.fill('#8f7fb8', circle(10, 9.4, 3.7));
  p.fill('#3a5a9a', circle(10, 9.4, 2.7));
  p.fill('#6fb3ff', circle(10.4, 9.8, 1.4));
  p.fill('#ffffff', or(circle(8.8, 8.2, 0.7), circle(17.6, 6.9, 0.5)));
  p.fill('#e8465f', heart(16.3, 11.3, 1.45));
  return p.done('Pink Camera');
}

function sunsetBeach() {
  const p = new Pix(20, 18);
  p.bands(0, 9.6, ['#7d6ad6', '#c27fd9', '#ff8fb8', '#ffc08a']);
  p.fill('#fff0b3', and(circle(10, 9.6, 3.3), above(9.6)));
  p.fill('#ffd1e6', or(ellipse(4.2, 3, 2.7, 0.8), ellipse(15.6, 5, 2.2, 0.7)));
  p.bands(9.6, 13.4, ['#5aa8e0', '#3f7fc2']);
  p.fill('#fff0b3', and(rect(7.5, 9.6, 12.5, 13.2), (x, y) => (Math.floor(y) % 2 === 0) === (Math.floor(x) % 3 === 0)));
  p.bands(13.4, 18, ['#ffe3b8', '#f2c98f']);
  p.fill('#9a6237', line(16.6, 17.6, 14.6, 7.4, 1.3));
  p.fill('#5cc97a', or(ellipse(12.4, 7.6, 2.6, 0.8, 0.35), ellipse(16.8, 7.4, 2.6, 0.8, -0.35), ellipse(14.6, 5.9, 0.8, 1.9), ellipse(12.8, 6.3, 2.2, 0.7, -0.6)));
  p.fill('#2f9e5a', or(ellipse(16.4, 6.4, 2.2, 0.7, 0.6), and(ellipse(12.4, 7.6, 2.6, 0.8, 0.35), below(7.8))));
  return p.done('Sunset Beach');
}

function cherryTree() {
  const p = new Pix(20, 20);
  p.bands(0, 15, ['#bfe6ff', '#dff3ff']);
  p.bands(15, 20, ['#8fd99a', '#5cc97a']);
  p.fill('#8a5a3c', or(poly([[8.6, 19], [11.4, 19], [10.8, 10], [9.2, 10]]), line(10, 12, 6, 8.5, 1.2), line(10, 11.5, 14.4, 8, 1.2)));
  p.recolor('#8a5a3c', '#6b4128', rightOf(10.4));
  const canopy = or(circle(10, 6, 5.4), circle(5, 8, 3.6), circle(15, 8, 3.6), circle(6.6, 4, 3.2), circle(13.4, 4, 3.2));
  p.fill('#ffb3cf', canopy);
  p.recolor('#ffb3cf', '#f58ab3', or(side(10, 6, 0.4, 1, 2.4), and(circle(5, 8, 3.6), below(9.4)), and(circle(15, 8, 3.6), below(9.4))));
  p.recolor('#ffb3cf', '#ffd9e8', or(circle(7.6, 3.2, 1.6), circle(12, 2.8, 1.3), circle(4.2, 6.8, 1)));
  p.dots('#ffffff', [
    [3, 13],
    [6, 15],
    [15, 13],
    [17, 15],
    [12, 16],
    [2, 2],
    [18, 3],
  ]);
  return p.done('Cherry Blossom Tree');
}

/* ------------------------------ World 4 ------------------------------ */

function crystalCastle() {
  const p = new Pix(22, 22);
  p.bands(0, 19, ['#221a58', '#33277a', '#4a3596', '#6b47ae']);
  p.dots('#fff7c2', [
    [1, 2],
    [7, 1],
    [14, 2],
    [20, 9],
    [1, 11],
    [8, 8],
  ]);
  p.fill('#fff3c4', circle(18.6, 3.2, 1.9));
  const towers = or(rect(2.5, 8, 6.5, 19.5), rect(15.5, 8, 19.5, 19.5), rect(8.5, 5, 13.5, 19.5));
  const wall = or(rect(5, 12, 17, 19.5), and(rect(5, 11, 17, 12), (x) => Math.floor(x) % 2 === 0));
  p.fill('#eef0ff', or(towers, wall));
  p.recolor('#eef0ff', '#b9c6ff', or(and(rightOf(5), leftOf(6.5)), and(rightOf(12), leftOf(13.5)), and(rightOf(18), leftOf(19.5)), and(below(15.5), rightOf(13.5), leftOf(15.5))));
  p.fill('#ff9fd0', or(poly([[1.8, 8.2], [7.2, 8.2], [4.5, 2.4]]), poly([[14.8, 8.2], [20.2, 8.2], [17.5, 2.4]]), poly([[7.8, 5.2], [14.2, 5.2], [11, 0.2]])));
  p.recolor('#ff9fd0', '#d6589b', or(and(rightOf(4.6), leftOf(7.5)), and(rightOf(11.1), leftOf(14.5)), and(rightOf(17.6), leftOf(21))));
  p.set(4, 1, '#ff5c8a');
  p.set(17, 1, '#ff5c8a');
  p.fill('#ffd55a', or(rect(4, 10, 5, 12), rect(17, 10, 18, 12), rect(10, 7, 12, 9), rect(7, 14, 8, 16), rect(14, 14, 15, 16)));
  p.fill('#7b5cd6', and(rect(9.6, 15, 12.4, 19.5), not(and(circle(11, 15.6, 1.5), above(15.6)))));
  p.fill('#ffffff', or(ellipse(4, 20.6, 5.5, 2), ellipse(11, 21.4, 7, 1.8), ellipse(18, 20.6, 5.5, 2)));
  p.recolor('#ffffff', '#ddd4ff', below(21));
  p.fill('#7fe3f0', or(poly([[0.2, 21.4], [1.6, 15.4], [3, 21.4]]), poly([[19, 21.4], [20.4, 14.8], [21.8, 21.4]])));
  p.recolor('#7fe3f0', '#3fb8d6', or(and(rightOf(1.6), leftOf(3)), rightOf(20.4)));
  return p.done('Crystal Castle');
}
function moonlightCat() {
  const p = new Pix(22, 22);
  p.bands(0, 17, ['#22308a', '#4334b8', '#8f38ea']);
  p.fill('#fff3c4', circle(15.5, 5.6, 3.7));
  p.fill('#f2d98a', or(circle(16.6, 6.6, 0.9), circle(14.4, 4.4, 0.6), and(circle(15.5, 5.6, 3.7), side(15.5, 5.6, 0.7, 0.7, 2))));
  p.dots('#ffffff', [
    [2, 2],
    [5, 5],
    [9, 1],
    [20, 11],
    [1, 10],
    [11, 6],
  ]);
  p.dots('#ffd55a', [
    [7, 3],
    [19, 1],
    [3, 13],
  ]);
  p.bands(17, 22, ['#b3546f', '#8a3b5c']);
  p.recolor(['#b3546f', '#8a3b5c'], '#6b2a45', (x, y) => Math.floor(y) % 2 === 0 && (Math.floor(x) + Math.floor(y / 2)) % 3 === 0);
  const K = '#14111f';
  p.fill(K, or(ellipse(8, 14.4, 3.6, 3.1), circle(8, 9.4, 2.6), poly([[5.6, 9], [5.8, 5.6], [7.6, 7.6]]), poly([[8.4, 7.6], [10.2, 5.6], [10.4, 9]]), and(ellipse(12.2, 16.2, 3, 1.4), not(ellipse(12.2, 15.6, 2.2, 0.9)))));
  p.edge('#3a3360', and(rightOf(8.6), above(16.4)), [K]);
  p.dots('#ffb238', [
    [6, 9],
    [9, 9],
  ]);
  p.dots('#fff2b0', [
    [6, 8],
    [9, 8],
  ]);
  p.dots('#f7a1c0', [[7, 10]]);
  return p.done('Moonlight Cat');
}

function enchantedForest() {
  const p = new Pix(22, 22);
  p.bands(0, 14, ['#d9f3ff', '#f0faff']);
  p.fill('#2f7f6a', or(poly([[0, 14], [3, 3], [6, 14]]), poly([[15, 14], [19, 2], [22, 14]]), poly([[6, 14], [9.5, 5], [13, 14]])));
  p.fill('#3f9a5c', or(poly([[-1, 18], [3.5, 6], [8, 18]]), poly([[14, 18], [18.5, 6.5], [23, 18]])));
  p.fill('#6ccf7e', or(circle(11, 9, 3.4), circle(8.6, 11, 2.6), circle(13.4, 11, 2.6)));
  p.recolor('#6ccf7e', '#a6e8a0', or(circle(10, 7.6, 1.3), circle(8, 10, 0.8)));
  p.bands(14, 22, ['#8fd99a', '#6ccf7e'], not(or(poly([[-1, 18], [3.5, 6], [8, 18]]), poly([[14, 18], [18.5, 6.5], [23, 18]]))));
  p.fill('#8a5a3c', or(rect(10.2, 12, 11.8, 16), rect(3, 17.6, 4, 19), rect(18, 17.6, 19, 19)));
  p.recolor('#8a5a3c', '#6b4128', rightOf(11.2));
  p.fill('#f2d9b0', poly([[9, 22], [13, 22], [12, 16], [10, 16]]));
  p.recolor('#f2d9b0', '#e0bf8a', (x, y) => (Math.floor(x) + Math.floor(y)) % 3 === 0);
  p.fill('#fff1dc', or(rect(5.6, 19.2, 6.4, 21), rect(15.6, 19.6, 16.4, 21)));
  p.fill('#ff5c6c', or(and(ellipse(6, 19.2, 1.7, 1.2), above(19.4)), and(ellipse(16, 19.6, 1.5, 1.1), above(19.8))));
  p.dots('#ffffff', [
    [5, 18],
    [16, 18],
  ]);
  p.dots('#fff27a', [
    [2, 11],
    [7, 3],
    [14, 4],
    [20, 15],
    [15, 9],
    [6, 13],
  ]);
  p.dots('#b79cff', [
    [1, 20],
    [8, 21],
    [14, 21],
    [20, 20],
    [18, 21],
  ]);
  return p.done('Enchanted Forest');
}

function fantasyButterfly() {
  const p = new Pix(22, 18);
  const up = (k: number) => or(ellipse(5.8, 6.4, 5.4 * k, 5 * k, -0.5), ellipse(16.2, 6.4, 5.4 * k, 5 * k, 0.5));
  const low = (k: number) => or(ellipse(7, 13, 3.9 * k, 3.4 * k, 0.5), ellipse(15, 13, 3.9 * k, 3.4 * k, -0.5));
  const cols = ['#5a49b8', '#7b5cd6', '#b79cff', '#ff9fd0', '#ffd1e6'];
  cols.forEach((c, i) => p.fill(c, up(1 - i * 0.17)));
  ['#3fb8d6', '#7fe3f0', '#d9f7ff'].forEach((c, i) => p.fill(c, low(1 - i * 0.28)));
  p.fill('#ffd55a', or(circle(3.4, 4.2, 0.8), circle(18.6, 4.2, 0.8), circle(6.4, 14.6, 0.7), circle(15.6, 14.6, 0.7)));
  p.fill('#ffffff', or(circle(5, 9.2, 0.6), circle(17, 9.2, 0.6)));
  p.fill('#2b2246', or(ellipse(11, 9.8, 0.9, 6), line(11, 4, 8, 0.6, 0.9), line(11, 4, 14, 0.6, 0.9)));
  p.recolor('#2b2246', '#4b3a7a', and(rect(10.5, 4, 11.5, 15), (x, y) => Math.floor(y) % 2 === 0));
  p.dots('#fff2b0', [
    [1, 1],
    [20, 1],
    [1, 16],
    [20, 16],
  ]);
  return p.done('Fantasy Butterfly');
}

function northernLights() {
  const p = new Pix(22, 20);
  p.bands(0, 14, ['#0f1638', '#16224f', '#1e3366', '#27477d']);
  const top = wave(4.4, 1.6, 0.45, 0.4);
  const auroraCols = ['#ff8fd0', '#b79cff', '#3fd6c6', '#5cf0a8'];
  auroraCols.forEach((c, i) => p.fill(c, (x, y) => y > top(x) + i * 1.2 && y < top(x) + (i + 1) * 1.2 + 0.4 && y < 12));
  p.dots('#ffffff', [
    [2, 1],
    [7, 2],
    [13, 1],
    [19, 2],
    [4, 12],
    [17, 11],
  ]);
  p.fill('#3a4a7a', or(poly([[-1, 17], [5, 8.6], [11, 17]]), poly([[9, 17], [16, 7.6], [23, 17]])));
  p.recolor('#3a4a7a', '#56679c', or(and(rightOf(5), leftOf(11)), rightOf(16)));
  p.fill('#eaf2ff', or(poly([[3.4, 10.8], [5, 8.6], [6.6, 10.8]]), poly([[14.2, 10], [16, 7.6], [17.8, 10]])));
  p.bands(16, 20, ['#f2f6ff', '#c9d6f2']);
  p.fill('#1f4a4a', or(poly([[1, 18], [2.5, 13], [4, 18]]), poly([[18, 18.4], [19.5, 13.4], [21, 18.4]]), poly([[5, 18.6], [6, 15], [7, 18.6]])));
  return p.done('Northern Lights');
}

/* ------------------------------ World 5 ------------------------------ */

function parisNight() {
  const p = new Pix(24, 26);
  p.bands(0, 20, ['#1b1a4a', '#252160', '#33297a', '#4a3390', '#6b3f9c']);
  p.dots('#fff7c2', [
    [2, 2],
    [6, 5],
    [9, 1],
    [21, 8],
    [15, 2],
    [3, 10],
    [7, 12],
  ]);
  p.fill('#fff3c4', circle(19.5, 4, 2.5));
  p.fill('#f2d98a', and(circle(19.5, 4, 2.5), side(19.5, 4, 0.7, 0.7, 1)));
  p.fill('#9c7fc2', or(ellipse(4.5, 7.5, 3, 0.8), ellipse(18, 9.6, 3.4, 0.8)));
  const legs = and(poly([[6.4, 21], [17.6, 21], [12.7, 7.6], [11.3, 7.6]]), not(and(ellipse(12, 21, 3.4, 4.6), above(21))));
  const spire = or(poly([[11.1, 7.8], [12.9, 7.8], [12.35, 1.6], [11.65, 1.6]]), rect(11.8, 0.4, 12.2, 1.6));
  p.fill('#f2c25a', or(legs, spire));
  p.recolor('#f2c25a', '#c98f34', rightOf(12.2));
  p.fill('#ffe9a8', or(rect(8.2, 15.2, 15.8, 16.2), rect(10.2, 10.6, 13.8, 11.4)));
  p.set(11, 0, '#ff5c8a');
  p.fill('#2b2246', or(rect(0, 15, 5, 21), rect(19, 14, 24, 21)));
  p.recolor('#2b2246', '#3a2f5c', or(rightOf(21.5), and(rightOf(2.5), leftOf(5))));
  p.fill('#ffd27a', and(or(rect(0, 15, 5, 21), rect(19, 14, 24, 21)), (x, y) => Math.floor(x) % 2 === 1 && Math.floor(y) % 2 === 0 && y > 15.5));
  p.fill('#2f5a4a', or(circle(6.2, 19.6, 1.3), circle(17.8, 19.6, 1.3)));
  p.fill('#14111f', or(rect(1, 21, 1.6, 22), rect(22.4, 21, 23, 22)));
  p.bands(21, 26, ['#2a3a7a', '#3f57a8']);
  p.fill('#ffd27a', and(rect(9, 21.5, 15, 25.5), (x, y) => (Math.floor(x) + Math.floor(y) * 2) % 3 === 0));
  return p.done('Paris at Night');
}
function luxuryCrown() {
  const p = new Pix(24, 20);
  p.fill('#b3325f', ellipse(12, 16.4, 11.6, 3.4));
  p.recolor('#b3325f', '#8a1f45', below(17.6));
  p.recolor('#b3325f', '#d9578f', ellipse(8, 14.6, 4, 0.9));
  p.fill('#ffd98a', or(circle(0.8, 17, 0.8), circle(23.2, 17, 0.8)));
  const spikes = poly([[4, 12], [4, 6], [7, 9], [9.5, 3], [12, 7.4], [14.5, 3], [17, 9], [20, 6], [20, 12]]);
  p.fill('#e8b04e', or(spikes, rect(4, 11, 20, 14.4)));
  p.recolor('#e8b04e', '#c98a2e', or(rightOf(16.6), below(13.6)));
  p.recolor('#e8b04e', '#ffd98a', or(and(rect(4, 11, 20, 11.8)), leftOf(5.2)));
  p.recolor(['#e8b04e', '#ffd98a', '#c98a2e'], '#fff2c2', or(circle(9.5, 5.4, 0.6), circle(14.5, 5.4, 0.6), circle(5.5, 9.5, 0.6)));
  const gem = (x: number, y: number, a: string, b: string) => {
    p.fill(a, circle(x, y, 1.05));
    p.set(Math.floor(x - 0.5), Math.floor(y - 0.5), b);
  };
  gem(12, 12.6, '#e8335a', '#ff8fa8');
  gem(7.4, 12.6, '#3f7fe0', '#8fc2ff');
  gem(16.6, 12.6, '#2fb37a', '#8fe8b8');
  gem(12, 8.6, '#8a5cd6', '#c9b0ff');
  p.fill('#fff8f0', or(circle(4, 5.6, 0.75), circle(20, 5.6, 0.75), circle(9.5, 2.6, 0.75), circle(14.5, 2.6, 0.75), circle(12, 6.8, 0.6)));
  p.dots('#e6dccf', [
    [4, 6],
    [20, 6],
    [14, 3],
  ]);
  p.fill('#7a1535', or(line(0.8, 15.6, 3.2, 14.6, 0.6), line(23.2, 15.6, 20.8, 14.6, 0.6)));
  p.dots('#ffffff', [
    [2, 2],
    [21, 1],
    [1, 9],
    [22, 10],
  ]);
  return p.done('Luxury Crown');
}

function roseGarden() {
  const p = new Pix(24, 24);
  p.bands(0, 14, ['#ffd1e6', '#ffe6f0', '#fff5f8']);
  p.fill('#2f9e5a', or(rect(0, 10, 6, 18), rect(18, 10, 24, 18), circle(3, 10, 3), circle(21, 10, 3)));
  p.recolor('#2f9e5a', '#5cc97a', (x, y) => (Math.floor(x) * 2 + Math.floor(y)) % 5 === 0);
  const arch = and(or(rect(6.5, 6, 8, 18), rect(16, 6, 17.5, 18), and(ring(12, 7, 4, 5.5), above(7))), not(rect(0, 18, 24, 24)));
  p.fill('#ffffff', arch);
  p.recolor('#ffffff', '#e6dcef', or(rightOf(16.8), and(rightOf(7.2), leftOf(8.2))));
  p.fill('#8fd99a', or(and(ring(12, 7, 4.2, 5.3), above(7), (x, y) => (Math.floor(x) + Math.floor(y)) % 2 === 0), rect(6.6, 8, 7.4, 17.6)));
  p.bands(18, 24, ['#a6e8a0', '#8fd99a']);
  p.fill('#f2d9b0', poly([[10, 18], [14, 18], [17, 24], [7, 24]]));
  p.recolor('#f2d9b0', '#e0bf8a', (x, y) => (Math.floor(x) + Math.floor(y)) % 3 === 0);
  const roses: [number, number, string][] = [
    [2, 11, '#e8335a'],
    [4.4, 14, '#ff6f91'],
    [1.6, 16, '#ffb3c8'],
    [22, 11, '#ff6f91'],
    [19.6, 14, '#e8335a'],
    [22.4, 16, '#ffb3c8'],
    [9, 4, '#ff6f91'],
    [15, 4, '#e8335a'],
    [12, 1.6, '#ffb3c8'],
    [7.2, 10, '#e8335a'],
    [16.8, 12, '#ff6f91'],
  ];
  for (const [x, y, c] of roses) {
    p.fill(c, circle(x, y, 1.1));
    p.fill('#b3204a', circle(x + 0.3, y + 0.3, 0.4));
  }
  p.fill('#c9c2e6', or(rect(2, 19.4, 5.6, 20.2), rect(18.4, 19.4, 22, 20.2)));
  p.fill('#9e93c9', or(rect(2.2, 20.2, 2.8, 21.6), rect(4.8, 20.2, 5.4, 21.6), rect(18.6, 20.2, 19.2, 21.6), rect(21.2, 20.2, 21.8, 21.6)));
  p.dots('#ffd55a', [
    [10, 12],
    [14, 14],
    [20, 3],
  ]);
  return p.done('Romantic Rose Garden');
}

function dreamIsland() {
  const p = new Pix(26, 24);
  p.bands(0, 14, ['#8fd3ff', '#b8e4ff', '#dff3ff']);
  p.fill('#fff27a', circle(21, 4, 2.6));
  p.fill('#ffd55a', ring(21, 4, 2.6, 3.3));
  p.fill('#ffffff', or(ellipse(5, 4, 3.4, 1.1), ellipse(7, 3, 1.8, 1), ellipse(15, 7, 2.8, 0.9)));
  p.recolor('#ffffff', '#e6f1ff', or(and(ellipse(5, 4, 3.4, 1.1), below(4.4)), and(ellipse(15, 7, 2.8, 0.9), below(7.3))));
  p.bands(14, 24, ['#8fdcff', '#5ab8f0', '#3f9fe0']);
  p.fill('#c9a98a', poly([[6, 19], [20, 19], [17, 23.4], [9, 23.4]]));
  p.recolor('#c9a98a', '#a8876a', or(rightOf(15), (x, y) => (Math.floor(x) + Math.floor(y)) % 4 === 0));
  p.fill('#ffe3b8', ellipse(13, 17.4, 8.6, 2.6));
  p.recolor('#ffe3b8', '#f2c98f', below(18.4));
  p.fill('#5cc97a', and(ellipse(13, 15.4, 6, 2.2), above(16.6)));
  p.recolor('#5cc97a', '#3f9a5c', or(rightOf(16.6), and(above(14), rightOf(14))));
  p.fill('#fff3e2', rect(10, 11.4, 14, 15));
  p.fill('#ff8fb8', poly([[9, 11.6], [15, 11.6], [12, 8.6]]));
  p.fill('#9a6237', or(rect(11.6, 13, 12.4, 15), line(18, 16, 19, 7, 1.1)));
  p.fill('#3f9a5c', or(ellipse(17, 7.4, 2.6, 0.8, 0.4), ellipse(21, 7.4, 2.6, 0.8, -0.4), ellipse(19, 6, 0.8, 1.8)));
  p.fill('#e8465f', heart(5, 10, 1.4));
  p.fill('#9a6237', line(5, 11.6, 6.6, 15.4, 0.5));
  return p.done('Dream Island');
}

function dreamerPortrait() {
  const p = new Pix(24, 26);
  p.bands(0, 26, ['#ffd1e6', '#f3c6f0', '#d9c8ff', '#c3b2f5']);
  const K = '#1c1726';
  p.fill(K, or(ellipse(12, 22, 7.4, 4.6), circle(12, 13, 6), poly([[6.4, 11], [6.6, 4.4], [10.4, 8]]), poly([[13.6, 8], [17.4, 4.4], [17.6, 11]])));
  p.recolor(K, '#3a3349', or(and(circle(12, 13, 6), side(12, 13, 0.7, 0.7, 3.6)), and(ellipse(12, 22, 7.4, 4.6), rightOf(16))));
  p.edge('#5a5070', and(rightOf(14), above(20)), [K, '#3a3349']);
  p.fill('#f7a1c0', or(poly([[7.4, 9.4], [7.5, 6], [9.4, 8]]), poly([[14.6, 8], [16.5, 6], [16.6, 9.4]])));
  const eye = (x: number) => {
    p.fill('#c97a1a', ellipse(x, 13.2, 1.9, 2.1));
    p.fill('#ffb238', ellipse(x, 13.2, 1.45, 1.65));
    p.fill(K, ellipse(x, 13.4, 0.85, 1.3));
    p.fill('#ffffff', circle(x - 0.6, 12.3, 0.45));
  };
  eye(9.4);
  eye(14.6);
  p.fill('#e57a9a', poly([[11.2, 15.8], [12.8, 15.8], [12, 16.8]]));
  p.fill('#ffffff', or(line(4.2, 15.4, 8.4, 16.2, 0.4), line(19.8, 15.4, 15.6, 16.2, 0.4), line(4.4, 17.4, 8.4, 16.8, 0.4), line(19.6, 17.4, 15.6, 16.8, 0.4)));
  p.fill('#ffd55a', poly([[8.6, 6.4], [8.6, 3], [10.3, 4.6], [12, 1.6], [13.7, 4.6], [15.4, 3], [15.4, 6.4]]));
  p.recolor('#ffd55a', '#fff2c2', or(circle(12, 2.2, 0.6), and(rect(8.6, 5.6, 15.4, 6.4), (x) => Math.floor(x) % 2 === 0)));
  p.set(11, 4, '#3fb8d6');
  p.set(12, 4, '#3fb8d6');
  p.fill('#fff8f0', and(ring(12, 15.4, 5.2, 6.1), below(18.6), (x) => Math.floor(x) % 2 === 0));
  p.fill('#e8335a', or(ellipse(10.2, 19.4, 1.6, 0.9, 0.4), ellipse(13.8, 19.4, 1.6, 0.9, -0.4)));
  p.set(11, 19, '#b3204a');
  p.set(12, 19, '#b3204a');
  const frame = or(rect(0, 0, 24, 1.4), rect(0, 24.6, 24, 26), rect(0, 0, 1.4, 26), rect(22.6, 0, 24, 26));
  p.fill('#e8b04e', frame);
  p.recolor('#e8b04e', '#ffd98a', or(above(0.9), leftOf(0.9)));
  p.recolor('#e8b04e', '#b9832e', or(below(25.1), rightOf(23.1)));
  p.fill('#8a5c2e', and(or(rect(1.4, 1.4, 22.6, 2), rect(1.4, 24, 22.6, 24.6), rect(1.4, 1.4, 2, 24.6), rect(22, 1.4, 22.6, 24.6))));
  p.fill('#e8335a', or(circle(1, 1, 0.9), circle(23, 1, 0.9), circle(1, 25, 0.9), circle(23, 25, 0.9)));
  return p.done('Portrait of a Dreamer');
}

const ORIGINAL: (() => Picture)[] = [
  strawberry,
  pinkHeart,
  cherry,
  butterfly,
  teddy,
  sleepingKitten,
  bunny,
  redPanda,
  penguin,
  retriever,
  roseBouquet,
  strawberryCake,
  pinkCamera,
  sunsetBeach,
  cherryTree,
  crystalCastle,
  moonlightCat,
  enchantedForest,
  fantasyButterfly,
  northernLights,
  parisNight,
  luxuryCrown,
  roseGarden,
  dreamIsland,
  dreamerPortrait,
];

const EXTRA: (() => Picture)[][] = [W1, W2, W3, W4, W5];

/** Every level's picture, in level order. */
export const PICTURES: (() => Picture)[] = EXTRA.flatMap((extra, w) => [...ORIGINAL.slice(w * 5, w * 5 + 5), ...extra]);

void star;
