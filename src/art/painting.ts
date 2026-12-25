/**
 * "Dudley's Big Dream": the painting that is cut into the 64 pieces of the
 * album (config/album.ts says what is on which piece). Only the workshop uses
 * this: scripts/bake-pics.mjs lets it paint once, and phones get the result.
 *
 * Eight worlds, two across and four down, that melt into each other. Dudley
 * sleeps in the middle on a cloud, and his dream swirls out of him.
 */
import { PAINTING } from '../config/album';
import { mulberry32 } from '../core/util';
import { S, TAU, cloud, crown, dot, glow, heightAt, land, mix, oval, petal, see, sheet, sky, sow, star, stream, stroke, tone, type C, type P } from './brush';
import { dudley, thing, type Sprite } from './models';
import { oil } from './oil';

/** pixels to a piece in the picture that phones get */
const OUT = 280;
export const W = PAINTING.across;
export const H = PAINTING.down * PAINTING.tall;
const PW = PAINTING.cols;
const PH = PAINTING.rows * PAINTING.tall;

/* ---------------- the eight worlds ---------------- */

export interface World {
  at: [number, number];
  /** the light in it: colour of the sun or moon, and what its shadows look like */
  sun: string;
  dusk: string;
  back: (c: C) => void;
}

export function pine(c: C, x: number, y: number, h: number, row: string[], snow: string | null, seed: number) {
  const rnd = mulberry32(seed);
  oval(c, x, y, h * 0.05, h * 0.07, '#4a2c3c');
  const tiers = 7;
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1);
    const ty = y - h * (0.1 + k * 0.8);
    const w = h * 0.3 * (1 - k * 0.86);
    for (let i = 0; i < 26; i++) {
      const u = rnd() * 2 - 1;
      const px = x + u * w;
      const py = ty + Math.abs(u) * h * 0.075 + (rnd() - 0.5) * h * 0.03;
      stroke(
        c,
        [
          [px, py - h * 0.03],
          [px + u * h * 0.03, py + h * 0.05],
        ],
        h * 0.026,
        tone(row, 0.5 - u * 0.4 + (rnd() - 0.5) * 0.3),
      );
    }
    if (snow)
      for (let i = 0; i < 9; i++) {
        const u = rnd() * 1.7 - 0.95;
        oval(c, x + u * w * 0.85, ty + Math.abs(u) * h * 0.06 - h * 0.02, h * 0.04, h * 0.016, snow, u * 0.5);
      }
  }
}
export function trunk(c: C, x: number, y0: number, y1: number, w: number, lean: number, row: string[], seed: number) {
  const rnd = mulberry32(seed);
  const at = (k: number): P => [x + lean * k + Math.sin(k * 5 + seed) * w * 0.35, y1 + (y0 - y1) * k];
  for (let i = 0; i < 46; i++) {
    const u = rnd() * 2 - 1;
    const wide = (k: number) => w * (0.5 + 0.55 * (1 - k) ** 3 + 0.12 * k);
    const pts = Array.from({ length: 7 }, (_, j): P => {
      const k = j / 6;
      const [px, py] = at(k);
      return [px + u * wide(k), py];
    });
    stroke(c, pts, w * 0.13, tone(row, 0.55 - u * 0.5 + (rnd() - 0.5) * 0.25));
  }
}
export function grass(c: C, pts: P[], n: number, h: number, row: string[], seed: number, depth = 0.05) {
  const rnd = mulberry32(seed);
  const [a, b] = [pts[0][0], pts[pts.length - 1][0]];
  for (let i = 0; i < n; i++) {
    const x = a + rnd() * (b - a);
    const y = heightAt(pts, x) + rnd() * depth;
    const s = h * (0.5 + rnd() * 0.8);
    stroke(
      c,
      [
        [x, y + 0.02],
        [x + (rnd() - 0.5) * s * 0.4, y - s * 0.6],
        [x + (rnd() - 0.4) * s * 0.9, y - s],
      ],
      0.013,
      tone(row, rnd()),
    );
  }
}
export function flowers(c: C, seed: number, n: number, x: number, y: number, w: number, h: number, colors: string[], s = 0.022) {
  sow(seed, n, x, y, w, h, (px, py, r) => {
    const col = colors[Math.floor(r() * colors.length)];
    for (let i = 0; i < 5; i++) dot(c, px + Math.cos((i / 5) * TAU) * s * 0.8, py + Math.sin((i / 5) * TAU) * s * 0.55, s * 0.6, mix(col, '#ffffff', i < 2 ? 0.3 : 0));
    dot(c, px, py, s * 0.42, '#ffe27a');
  });
}
export const mushroom = (c: C, x: number, y: number, s: number, color: string) => {
  oval(c, x, y - s * 0.4, s * 0.2, s * 0.45, '#fbe9d2');
  oval(c, x + s * 0.06, y - s * 0.4, s * 0.1, s * 0.42, '#dcbfae');
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y - s * 0.72, s * 0.62, s * 0.52, 0, Math.PI, TAU);
  c.fill();
  oval(c, x, y - s * 0.72, s * 0.62, s * 0.13, mix(color, '#3a1040', 0.35));
  for (const [a, b, r] of [
    [-0.3, -0.9, 0.09],
    [0.1, -1.02, 0.11],
    [0.36, -0.86, 0.07],
  ])
    oval(c, x + a * s, y + b * s, r * s, r * s * 0.7, '#fff6ea');
  glow(c, x, y - s * 0.6, s * 1.4, color, 0.28);
};

const WORLDS: World[] = [
  {
    at: [0, 0],
    sun: '#ffe9ff',
    dusk: '#2a1d78',
    back(c) {
      sky(c, -0.2, -0.2, 5, 3.6, [
        [0, '#0b0936'],
        [0.35, '#221869'],
        [0.7, '#4b2f9c'],
        [1, '#7c4bb8'],
      ]);
      // clouds of stars
      const r = mulberry32(5);
      for (let i = 0; i < 150; i++) {
        const u = r();
        const x = -0.2 + u * 4.9;
        const y = 1.55 - u * 0.95 + Math.sin(u * 7) * 0.22 + (r() - 0.5) * 0.9;
        glow(c, x, y, 0.22 + r() * 0.5, ['#ff5fb8', '#7a5cff', '#3fb6ff', '#ff9a7a', '#b06bff'][Math.floor(r() * 5)], 0.07 + r() * 0.09);
      }
      sow(8, 520, -0.1, -0.1, 4.9, 3, (x, y, q) => dot(c, x, y, 0.004 + q() ** 4 * 0.014, ['#ffffff', '#ffe9b8', '#bfe0ff'][Math.floor(q() * 3)]));
      sow(21, 15, 0.1, 0.05, 4.2, 1.6, (x, y, q) => star(c, x, y, 0.06 + q() * 0.1, '#ffffff', 0.9));
      // the ringed planet
      const [px, py, pr] = [0.62, 0.6, 0.36];
      glow(c, px, py, 0.95, '#ff9a5c', 0.35);
      const ring = (front: boolean) => {
        c.save();
        c.translate(px, py);
        c.rotate(-0.32);
        c.scale(1, 0.27);
        for (const [q, w, col] of [
          [0.66, 0.09, '#ffd9a0'],
          [0.56, 0.06, '#f2a06a'],
          [0.49, 0.04, '#ffe9c8'],
        ] as const) {
          c.strokeStyle = col;
          c.lineWidth = w;
          c.beginPath();
          c.arc(0, 0, q, front ? 0 : Math.PI, front ? Math.PI : TAU);
          c.stroke();
        }
        c.restore();
      };
      ring(false);
      c.save();
      c.beginPath();
      c.arc(px, py, pr, 0, TAU);
      c.clip();
      const pg = c.createRadialGradient(px - 0.14, py - 0.16, 0.03, px, py, pr * 1.15);
      pg.addColorStop(0, '#ffe2a8');
      pg.addColorStop(0.45, '#ff9d5e');
      pg.addColorStop(1, '#a83a5e');
      c.fillStyle = pg;
      c.fillRect(px - 1, py - 1, 2, 2);
      for (let i = 0; i < 9; i++)
        stroke(
          c,
          [
            [px - 0.45, py - 0.26 + i * 0.075],
            [px, py - 0.32 + i * 0.075 + 0.03],
            [px + 0.45, py - 0.5 + i * 0.075],
          ],
          0.028,
          see(['#fff0cf', '#d9585f', '#ffb87a'][i % 3], 0.42),
        );
      c.restore();
      ring(true);
      // a small blue one, and a pink one far away
      for (const [x, y, q, a, b] of [
        [3.86, 1.42, 0.13, '#a8f0ff', '#2f63d0'],
        [1.62, 1.35, 0.075, '#ffd0f0', '#b0489a'],
        [3.05, 0.13, 0.06, '#fff0b8', '#d08a3a'],
      ] as const) {
        const g = c.createRadialGradient(x - q * 0.4, y - q * 0.4, q * 0.1, x, y, q);
        g.addColorStop(0, a);
        g.addColorStop(1, b);
        glow(c, x, y, q * 2.6, a, 0.25);
        oval(c, x, y, q, q, g);
      }
      // the moon he stands on
      const moon: P[] = [
        [-0.4, 2.12],
        [0.4, 1.97],
        [1.2, 1.9],
        [2, 1.96],
        [2.7, 2.14],
        [3.3, 2.32],
        [4, 2.44],
        [4.9, 2.7],
      ];
      glow(c, 1.2, 2.3, 2.3, '#c9b8ff', 0.22);
      land(c, moon, 3.5, ['#f4ecff', '#cbbcf2', '#8f7fd2', '#5d4bb0'], { seed: 4, dabs: 900, dab: 0.06, rim: '#ffffff', edge: 0.045 });
      for (const [x, y, q] of [
        [0.98, 2.13, 0.13],
        [1.95, 2.2, 0.17],
        [2.95, 2.42, 0.1],
        [0.25, 2.36, 0.15],
        [1.35, 2.42, 0.2],
        [2.35, 2.52, 0.12],
        [3.62, 2.55, 0.14],
      ]) {
        oval(c, x, y, q, q * 0.34, '#8272c8');
        oval(c, x + q * 0.12, y + q * 0.08, q * 0.8, q * 0.22, '#b3a3e6');
        stroke(
          c,
          [
            [x - q, y + 0.01],
            [x, y + q * 0.36],
            [x + q, y + 0.01],
          ],
          0.018,
          '#fbf6ff',
        );
      }
    },
  },
  {
    at: [1, 0],
    sun: '#e8f6ff',
    dusk: '#1f3f88',
    back(c) {
      sky(c, 3.2, -0.2, 5, 3.6, [
        [0, '#141c5e'],
        [0.28, '#26489c'],
        [0.55, '#5fa6dc'],
        [0.8, '#c9ecf8'],
        [1, '#ffffff'],
      ]);
      sow(12, 210, 3.3, -0.1, 4.9, 1.1, (x, y, q) => dot(c, x, y, 0.004 + q() ** 4 * 0.011, '#ffffff'));
      // northern lights
      const r = mulberry32(31);
      for (const [y0, amp, a, b, seed] of [
        [0.62, 0.16, '#5effb8', '#38c8ff', 1],
        [0.4, 0.13, '#8affd8', '#c97aff', 4],
      ] as const)
        for (let i = 0; i < 190; i++) {
          const x = 3.3 + (i / 190) * 4.9;
          const y = y0 + Math.sin(x * 1.7 + seed) * amp + Math.sin(x * 3.9 + seed * 2) * amp * 0.4;
          const h = 0.32 + r() * 0.38;
          const g = c.createLinearGradient(0, y - h, 0, y + 0.06);
          g.addColorStop(0, see(b, 0));
          g.addColorStop(0.55, see(b, 0.16));
          g.addColorStop(0.92, see(a, 0.42));
          g.addColorStop(1, see(a, 0));
          c.save();
          c.globalCompositeOperation = 'lighter';
          c.fillStyle = g;
          c.fillRect(x, y - h, 0.034, h + 0.06);
          c.restore();
        }
      // the moon, behind the sleigh
      glow(c, 5.42, 0.58, 1.0, '#fff3d0', 0.5);
      oval(c, 5.42, 0.58, 0.4, 0.4, '#fff6dc');
      for (const [x, y, q] of [
        [5.3, 0.48, 0.08],
        [5.55, 0.7, 0.1],
        [5.52, 0.42, 0.05],
        [5.28, 0.72, 0.05],
      ])
        oval(c, x, y, q, q * 0.9, see('#f0d9b0', 0.7));
      // mountains
      const peak = (x: number, y: number, w: number, h: number, dark: string, light: string, seed: number) => {
        const q = mulberry32(seed);
        const ridge: P[] = [
          [x, y - h],
          [x + w * 0.06, y - h * 0.72],
          [x - w * 0.02, y - h * 0.45],
          [x + w * 0.1, y - h * 0.2],
          [x + w * 0.04, y],
        ];
        c.fillStyle = light;
        c.beginPath();
        c.moveTo(x - w, y);
        c.lineTo(x - w * 0.55, y - h * 0.48);
        c.lineTo(x - w * 0.4, y - h * 0.52);
        c.lineTo(x, y - h);
        c.lineTo(x + w * 0.42, y - h * 0.55);
        c.lineTo(x + w * 0.56, y - h * 0.5);
        c.lineTo(x + w, y);
        c.fill();
        c.fillStyle = dark;
        c.beginPath();
        ridge.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
        c.lineTo(x + w, y);
        c.lineTo(x + w * 0.56, y - h * 0.5);
        c.lineTo(x + w * 0.42, y - h * 0.55);
        c.fill();
        for (let i = 0; i < 60; i++) {
          const k = q();
          const u = (q() * 2 - 1) * k;
          const [a, b] = [x + u * w * 0.85, y - h * (1 - k)];
          stroke(
            c,
            [
              [a, b],
              [a + (u > 0.05 ? 1 : -1) * 0.05 + 0.01, b + 0.09 + q() * 0.08],
            ],
            0.02,
            see(u > 0.05 ? (q() < 0.5 ? '#5b84c4' : '#cfe4fa') : q() < 0.6 ? '#ffffff' : '#a9c8ec', 0.6),
          );
        }
      };
      peak(4.3, 1.7, 0.9, 0.85, '#6f93cf', '#cfe2f8', 1);
      peak(7.7, 1.55, 1.1, 1.0, '#5f86c8', '#d9e9fb', 2);
      peak(6.35, 1.65, 1.15, 0.98, '#6a90d0', '#eef6ff', 3);
      cloud(c, 5.4, 1.52, 2.2, 0.26, '#ffffff', '#9dc0ea', 3, 0.75);
      const far: P[] = [
        [3.1, 1.95],
        [4.2, 1.72],
        [5.3, 1.7],
        [6, 1.3],
        [6.6, 1.12],
        [7.3, 1.17],
        [8.2, 1.1],
      ];
      land(c, far, 3.4, ['#ffffff', '#dcecfb', '#a9cbee', '#8fb4e4'], { seed: 7, dabs: 800, rim: '#ffffff', edge: 0.05 });
      for (const [x, y, h, s] of [
        [4.18, 1.78, 0.46, 1],
        [4.62, 1.75, 0.36, 2],
        [6.02, 1.42, 0.42, 3],
        [5.1, 1.76, 0.42, 4],
        [5.42, 1.8, 0.33, 5],
        [7.98, 1.2, 0.36, 6],
        [3.8, 1.9, 0.5, 12],
      ])
        pine(c, x, y, h, ['#123a5c', '#2c6f7e', '#7fc0b8'], '#ffffff', s);
      const near: P[] = [
        [3.1, 2.3],
        [4.1, 2.12],
        [5, 2.06],
        [5.9, 2.12],
        [6.8, 2.0],
        [7.5, 1.92],
        [8.2, 1.98],
      ];
      land(c, near, 3.6, ['#ffffff', '#eaf5ff', '#bcd9f6', '#a3c4ee'], { seed: 9, dabs: 1100, rim: '#ffffff', edge: 0.06 });
      for (const [x, y, h, s] of [
        [6.08, 2.1, 0.6, 7],
        [6.95, 2.02, 0.5, 8],
        [7.9, 2.02, 0.66, 9],
        [5.98, 2.2, 0.36, 10],
      ])
        pine(c, x, y, h, ['#0f3450', '#27697a', '#8accc0'], '#ffffff', s);
    },
  },
  {
    at: [0, 1],
    sun: '#d8ffd0',
    dusk: '#1c1650',
    back(c) {
      sky(c, -0.2, 2, 5, 3.6, [
        [0, '#3a2a86'],
        [0.3, '#3b3f98'],
        [0.55, '#3f7a94'],
        [0.8, '#5aa882'],
        [1, '#6fb878'],
      ]);
      glow(c, 2.3, 3.3, 1.9, '#b8ffd8', 0.42);
      glow(c, 2.3, 3.2, 0.9, '#fff6c0', 0.35);
      // far trees in the mist
      for (const [x, w, k, s] of [
        [0.95, 0.09, 0.15, 1],
        [1.95, 0.07, 0.35, 2],
        [2.55, 0.08, 0.3, 3],
        [3.0, 0.1, 0.12, 4],
        [3.95, 0.13, 0.05, 5],
        [0.35, 0.12, 0.05, 6],
      ])
        trunk(
          c,
          x,
          2.1,
          3.85,
          w,
          0.08,
          ['#23275f', '#3d5a8a', '#6fae9f'].map((q) => mix(q, '#8fd8c0', k)),
          s,
        );
      // rays of light
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [x, w, a] of [
        [1.1, 0.2, 0.1],
        [1.7, 0.3, 0.13],
        [2.5, 0.26, 0.12],
        [3.1, 0.18, 0.09],
      ]) {
        const g = c.createLinearGradient(0, 2.4, 0, 4.6);
        g.addColorStop(0, see('#fffbd0', a * 2.2));
        g.addColorStop(1, see('#c8ffd8', 0));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x + 0.5, 2.3);
        c.lineTo(x + 0.5 + w * 0.5, 2.3);
        c.lineTo(x + w - 0.4, 4.7);
        c.lineTo(x - 0.4 - w * 0.4, 4.7);
        c.fill();
      }
      c.restore();
      const hill: P[] = [
        [-0.3, 3.62],
        [0.7, 3.56],
        [1.6, 3.6],
        [2.5, 3.66],
        [3.4, 3.58],
        [4.9, 3.7],
      ];
      land(c, hill, 4.8, ['#a8e88a', '#5bb86c', '#2f8068', '#255e62'], { seed: 14, dabs: 900, rim: '#d8ffae' });
      grass(c, hill, 260, 0.09, ['#2f8a5c', '#8fdc72', '#d8ff9c'], 3, 0.1);
      // the brook
      const brook: P[] = [
        [2.14, 3.62],
        [2.28, 3.72],
        [2.04, 3.86],
        [2.3, 4.08],
        [1.96, 4.38],
        [2.2, 4.8],
        [2.0, 5.3],
      ];
      stream(c, brook, 0.05, 0.66, ['#1c5a70', '#2f94b0', '#5cc8d8', '#a8f0f0']);
      sow(4, 46, 1.95, 3.9, 0.3, 1.1, (x, y, q) =>
        stroke(
          c,
          [
            [x, y],
            [x + 0.05 + q() * 0.07, y - 0.004],
          ],
          0.01,
          see('#ffffff', 0.75),
        ),
      );
      for (const [x, y, s] of [
        [1.92, 4.06, 0.05],
        [2.42, 4.2, 0.06],
        [1.78, 4.42, 0.08],
        [2.5, 4.55, 0.07],
      ]) {
        oval(c, x, y, s * 1.3, s * 0.8, '#5a5a8a');
        oval(c, x - s * 0.2, y - s * 0.25, s * 0.9, s * 0.45, '#b8b8d8');
      }
      const front: P[] = [
        [-0.3, 4.62],
        [0.6, 4.52],
        [1.3, 4.6],
        [1.75, 4.78],
        [2.5, 4.74],
        [3.3, 4.6],
        [4.9, 4.7],
      ];
      land(c, front, 6, ['#8fdc78', '#3f9f62', '#1f6a5a', '#1a4a54'], { seed: 15, dabs: 900, rim: '#ccffa0' });
      grass(c, front, 340, 0.13, ['#1f7a50', '#6fce68', '#c8ff8c'], 6, 0.2);
      // two giants at the sides, leaves above
      trunk(c, -0.02, 2.2, 4.75, 0.26, 0.12, ['#1c1238', '#4a2f5c', '#8a5a78', '#c98f8a'], 9);
      crown(c, 0.15, 2.72, 0.75, 0.36, ['#123a4a', '#1f6a5a', '#4fb068', '#b8f07a'], 420, 0.075, 5);
      crown(c, 1.45, 2.5, 0.95, 0.24, ['#123a4a', '#1c5f58', '#3f9a62', '#9fe070'], 360, 0.07, 6);
      crown(c, 3.0, 2.52, 0.9, 0.26, ['#143c50', '#226a60', '#4aa868', '#a8e878'], 360, 0.07, 7);
      for (const [x, y, s, col] of [
        [0.98, 3.78, 0.13, '#ff5f7f'],
        [2.86, 3.8, 0.12, '#8f6bff'],
        [3.02, 3.86, 0.08, '#ff9ad0'],
        [0.18, 4.72, 0.16, '#6fd8ff'],
        [1.05, 4.86, 0.1, '#ffb04a'],
        [2.98, 4.86, 0.11, '#ff5f7f'],
        [2.0, 3.72, 0.07, '#ffd35c'],
      ] as const)
        mushroom(c, x, y, s, col);
      flowers(c, 9, 70, 0.1, 3.72, 3.9, 0.75, ['#ffffff', '#ff9ad8', '#b8a0ff', '#8fe0ff']);
      flowers(c, 10, 60, 0.1, 4.75, 3.2, 0.5, ['#ffffff', '#ff9ad8', '#ffd35c', '#8fe0ff'], 0.028);
    },
  },
  {
    at: [1, 1],
    sun: '#fff0e0',
    dusk: '#7a2a62',
    back(c) {
      sky(c, 3.2, 2, 5, 3.6, [
        [0, '#e6d8fa'],
        [0.25, '#ffd0e4'],
        [0.5, '#ffe3dc'],
        [0.75, '#fff0dc'],
        [1, '#ffe0ea'],
      ]);
      glow(c, 6.15, 3.05, 1.3, '#fff2c8', 0.6, 'source-over');
      oval(c, 6.15, 3.02, 0.3, 0.3, '#ff8f8a');
      oval(c, 6.12, 2.99, 0.26, 0.26, '#ffa898');
      // mountains in the mist, one behind the other
      for (const [pts, a, b] of [
        [
          [
            [3.2, 3.2],
            [4.2, 2.98],
            [4.9, 3.1],
            [5.5, 2.72],
            [5.9, 2.95],
            [6.9, 3.08],
            [7.6, 2.82],
            [8.3, 3.0],
          ],
          '#c9b3e6',
          '#ffdce8',
        ],
        [
          [
            [3.2, 3.42],
            [4, 3.2],
            [5, 3.36],
            [5.9, 3.2],
            [6.7, 3.36],
            [7.5, 3.15],
            [8.3, 3.3],
          ],
          '#d894bd',
          '#ffd8e2',
        ],
      ] as [P[], string, string][])
        land(c, pts, 3.75, [a, mix(a, b, 0.6), b], { seed: 3, dabs: 260, dab: 0.05 });
      cloud(c, 4.6, 3.3, 1.5, 0.2, '#ffffff', '#ffc4d8', 5, 0.8);
      cloud(c, 7.2, 3.28, 1.6, 0.18, '#ffffff', '#ffc4d8', 6, 0.8);
      // the lake
      const g = c.createLinearGradient(0, 3.5, 0, 4.5);
      g.addColorStop(0, '#ffe9e4');
      g.addColorStop(0.35, '#f5bcd6');
      g.addColorStop(1, '#8f8ed8');
      c.fillStyle = g;
      c.fillRect(3.1, 3.5, 5.3, 1.2);
      sow(6, 300, 3.2, 3.53, 5, 0.95, (x, y, q) =>
        stroke(
          c,
          [
            [x, y],
            [x + 0.07 + q() * 0.16, y + (q() - 0.5) * 0.008],
          ],
          0.012,
          see(q() < 0.6 ? '#ffffff' : '#c86ca8', 0.42),
        ),
      );
      for (let i = 0; i < 26; i++)
        stroke(
          c,
          [
            [6.15 - 0.16 + ((i * 7) % 5) * 0.025, 3.54 + i * 0.03],
            [6.15 + 0.12 + ((i * 3) % 7) * 0.025, 3.54 + i * 0.03],
          ],
          0.014,
          see('#ff9c92', 0.55),
        );
      const shore: P[] = [
        [3.1, 3.72],
        [3.9, 3.66],
        [4.7, 3.7],
        [4.95, 3.8],
        [5.08, 3.98],
        [5.14, 4.5],
      ];
      land(c, shore, 4.5, ['#c8e89a', '#8fc87c', '#5a9a78'], { seed: 5, dabs: 260, dab: 0.05, rim: '#f2ffc0' });
      const right: P[] = [
        [5.92, 4.6],
        [6.0, 4.0],
        [6.2, 3.8],
        [6.8, 3.7],
        [7.5, 3.74],
        [8.3, 3.68],
      ];
      land(c, right, 4.6, ['#d2ec9a', '#9bd07e', '#5fa27c'], { seed: 6, dabs: 420, dab: 0.055, rim: '#f6ffc8' });
      const front: P[] = [
        [3.1, 4.6],
        [4.3, 4.5],
        [5.1, 4.42],
        [6, 4.5],
        [7, 4.4],
        [8.3, 4.46],
      ];
      land(c, front, 6, ['#d8f09c', '#92cc78', '#5a9f74', '#4a8a78'], { seed: 16, dabs: 1000, rim: '#faffcc' });
      grass(c, front, 300, 0.09, ['#5aa468', '#a8dc78', '#f0ffb0'], 8, 0.24);
      grass(c, right, 130, 0.07, ['#5aa468', '#a8dc78', '#f0ffb0'], 12, 0.12);
      flowers(c, 17, 110, 4.9, 4.5, 3.3, 0.6, ['#ffffff', '#ff9ac0', '#ffd0e0', '#ff7fa8']);
      // branches that reach in from above
      const twig = (pts: P[], w: number) => {
        stroke(c, pts, w, '#5a2f48');
        stroke(
          c,
          pts.map(([x, y]): P => [x - 0.008, y - w * 0.3]),
          w * 0.4,
          '#a8687c',
        );
      };
      twig(
        [
          [4.0, 2.42],
          [4.6, 2.62],
          [5.1, 2.6],
          [5.65, 2.72],
        ],
        0.045,
      );
      twig(
        [
          [4.6, 2.62],
          [4.85, 2.78],
          [5.05, 2.94],
        ],
        0.03,
      );
      for (const [x, y, rx, ry, n, s] of [
        [4.35, 2.52, 0.4, 0.14, 130, 1],
        [4.95, 2.6, 0.3, 0.12, 100, 2],
        [5.5, 2.68, 0.24, 0.1, 80, 3],
        [5.02, 2.92, 0.13, 0.08, 40, 4],
      ])
        crown(c, x, y, rx, ry, ['#d04a86', '#ff86b4', '#ffc0d8', '#fff4f8'], n, 0.045, s);
    },
  },
  {
    at: [0, 2],
    sun: '#fff4e0',
    dusk: '#a03a78',
    back(c) {
      sky(c, -0.2, 4.6, 5, 3.6, [
        [0, '#ffd8f0'],
        [0.3, '#ffe6f4'],
        [0.55, '#fff4e6'],
        [1, '#ffd9ea'],
      ]);
      // a sugar rainbow
      ['#ff7fa8', '#ffb45c', '#ffe27a', '#9fe6a0', '#8fd0ff', '#c4a4ff'].forEach((col, i) => {
        c.strokeStyle = see(col, 0.62);
        c.lineWidth = 0.075;
        c.beginPath();
        c.arc(1.75, 6.55, 1.62 - i * 0.072, Math.PI, TAU);
        c.stroke();
      });
      for (const [x, y, w, s] of [
        [0.35, 5.5, 0.9, 1],
        [2.0, 5.3, 0.7, 2],
        [3.0, 5.62, 0.8, 3],
      ])
        cloud(c, x, y, w, 0.24, '#ffffff', '#ffb0d8', s, 0.95);
      const far: P[] = [
        [-0.3, 6.15],
        [0.5, 5.98],
        [1.2, 6.12],
        [2, 5.95],
        [2.8, 6.1],
        [3.6, 5.98],
        [4.9, 6.15],
      ];
      land(c, far, 7.2, ['#fff0fa', '#ffc4e0', '#ff9cc8', '#f47fb4'], { seed: 21, dabs: 700, rim: '#ffffff', edge: 0.07 });
      // icing runs down the hills
      const drip = (pts: P[], n: number, seed: number, col: string, h: number) => {
        const r = mulberry32(seed);
        for (let i = 0; i < n; i++) {
          const x = pts[0][0] + ((i + 0.5) / n) * (pts[pts.length - 1][0] - pts[0][0]);
          const y = heightAt(pts, x);
          const l = h * (0.4 + r());
          stroke(
            c,
            [
              [x, y + 0.02],
              [x, y + l],
            ],
            0.075,
            col,
          );
          dot(c, x, y + l, 0.045, col);
          dot(c, x - 0.012, y + l - 0.01, 0.014, '#ffffff');
        }
      };
      drip(far, 40, 3, '#fff6fc', 0.13);
      for (const [x, y, h, col] of [
        [1.06, 6.16, 0.34, '#ff6fa8'],
        [1.98, 6.06, 0.28, '#8fd8ff'],
        [3.05, 6.14, 0.36, '#ffb84a'],
        [0.12, 6.16, 0.3, '#a88cff'],
        [3.5, 6.2, 0.26, '#7fdc9c'],
      ] as const) {
        stroke(
          c,
          [
            [x, y],
            [x, y - h],
          ],
          0.026,
          '#ffffff',
        );
        dot(c, x, y - h, 0.095, col);
        c.strokeStyle = '#ffffffcc';
        c.lineWidth = 0.018;
        c.beginPath();
        for (let a = 0; a < 11; a += 0.3) c.lineTo(x + Math.cos(a) * a * 0.0075, y - h + Math.sin(a) * a * 0.0075);
        c.stroke();
      }

      const near: P[] = [
        [-0.3, 6.92],
        [0.6, 6.78],
        [1.5, 6.86],
        [2.4, 6.72],
        [3.3, 6.86],
        [4.9, 6.75],
      ];
      land(c, near, 8.2, ['#fff6e8', '#ffd6e2', '#ffadcb', '#ff8fbf'], { seed: 22, dabs: 900, rim: '#ffffff', edge: 0.07 });
      drip(near, 44, 5, '#ffffff', 0.11);
      // the chocolate river
      stream(
        c,
        [
          [2.02, 6.02],
          [1.92, 6.16],
          [2.12, 6.34],
          [1.9, 6.56],
          [2.1, 6.86],
          [1.92, 7.2],
          [2.12, 7.9],
        ],
        0.06,
        0.46,
        ['#fff0e0', '#4a1e12', '#6f321c', '#9a5230', '#c98050'],
      );
      sow(41, 210, -0.1, 6.95, 4.6, 0.95, (x, y, q) => {
        const a = q() * TAU;
        stroke(
          c,
          [
            [x, y],
            [x + Math.cos(a) * 0.035, y + Math.sin(a) * 0.02],
          ],
          0.017,
          ['#ff5f98', '#5fc8ff', '#ffd23c', '#7fe08a', '#a87cff', '#ffffff'][Math.floor(q() * 6)],
        );
      });
    },
  },
  {
    at: [1, 2],
    sun: '#ffe2a0',
    dusk: '#8a3a28',
    back(c) {
      sky(c, 3.2, 4.6, 5, 3.6, [
        [0, '#ffc9a8'],
        [0.25, '#ffd59a'],
        [0.5, '#ffe9b0'],
        [1, '#ffd890'],
      ]);
      glow(c, 7.25, 5.42, 1.7, '#fff2b0', 0.7, 'source-over');
      oval(c, 7.25, 5.42, 0.29, 0.29, '#fffbe0');
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        const q = i % 2 ? 0.42 : 0.5;
        stroke(
          c,
          [
            [7.25 + Math.cos(a) * 0.34, 5.42 + Math.sin(a) * 0.34],
            [7.25 + Math.cos(a) * q, 5.42 + Math.sin(a) * q],
          ],
          0.02,
          '#fff6c8',
        );
      }
      cloud(c, 5.2, 5.38, 0.9, 0.14, '#fff6e0', '#ffb98a', 8, 0.8);
      cloud(c, 6.35, 5.22, 0.7, 0.1, '#fff6e0', '#ffb98a', 9, 0.7);
      const a: P[] = [
        [3.1, 6.0],
        [4.4, 5.94],
        [5.4, 6.08],
        [6.3, 5.96],
        [7.2, 6.08],
        [8.3, 5.9],
      ];
      land(c, a, 7.2, ['#ffdf96', '#f7bd68', '#e29a4c', '#cf8040'], { seed: 31, dabs: 600, rim: '#fff4c4', edge: 0.045 });
      const b: P[] = [
        [3.1, 6.42],
        [4.5, 6.5],
        [5.6, 6.3],
        [6.6, 6.52],
        [7.5, 6.3],
        [8.3, 6.42],
      ];
      land(c, b, 7.6, ['#ffe8a4', '#f9c470', '#e39c4e', '#c97a3e'], { seed: 32, dabs: 700, rim: '#fff6cc', edge: 0.05 });
      // palms
      for (const [x, y, h, lean, s] of [
        [5.62, 6.52, 0.56, -0.08, 1],
        [5.82, 6.56, 0.4, 0.09, 3],
        [7.08, 6.48, 0.42, 0.1, 2],
      ] as const) {
        const top: P = [x + lean, y - h];
        for (let i = 0; i < 12; i++)
          stroke(
            c,
            [
              [x + lean * (i / 12) ** 1.6, y - (h * i) / 12],
              [x + lean * ((i + 1) / 12) ** 1.6, y - (h * (i + 1)) / 12],
            ],
            0.045 - i * 0.0012,
            i % 2 ? '#a8683a' : '#7a4428',
          );
        const r = mulberry32(s);
        for (let i = 0; i < 9; i++) {
          const an = -Math.PI * (0.02 + (i / 8) * 0.96);
          const l = h * (0.5 + r() * 0.14);
          const tip: P = [top[0] + Math.cos(an) * l, top[1] + Math.sin(an) * l * 0.45 + 0.1 + Math.abs(Math.cos(an)) * 0.1];
          const mid: P = [top[0] + Math.cos(an) * l * 0.55, top[1] + Math.sin(an) * l * 0.62 - 0.03];
          stroke(c, [top, mid, tip], 0.034, tone(['#1f6a4a', '#4fae5c', '#b8e070'], (i % 3) / 2));
          for (let k = 0.25; k < 1; k += 0.13) {
            const px = top[0] + (tip[0] - top[0]) * k;
            const py = top[1] + (mid[1] - top[1]) * Math.sin(k * Math.PI) * 1.1 + (tip[1] - top[1]) * k * k;
            stroke(
              c,
              [
                [px, py],
                [px + 0.012, py + 0.055],
              ],
              0.014,
              tone(['#1f6a4a', '#4fae5c', '#b8e070'], r()),
            );
          }
        }
      }
      const f: P[] = [
        [3.1, 6.95],
        [4.2, 6.84],
        [5.2, 6.94],
        [6.2, 6.8],
        [7.1, 6.92],
        [8.3, 6.82],
      ];
      land(c, f, 8.3, ['#ffefb2', '#fccf7a', '#ebaa58', '#d68c48'], { seed: 33, dabs: 900, rim: '#fff9d8', edge: 0.055 });
      // the wind draws lines in the sand
      for (let i = 0; i < 34; i++) {
        const y = 7.0 + i * 0.032;
        stroke(
          c,
          Array.from({ length: 14 }, (_, k): P => [3.2 + k * 0.4, y + Math.sin(k * 1.1 + i * 0.6) * 0.02]),
          0.01,
          see(i % 2 ? '#fff6cc' : '#c87a3c', 0.35),
        );
      }
    },
  },
  {
    at: [0, 3],
    sun: '#d0fff8',
    dusk: '#0a2f6a',
    back(c) {
      sky(c, -0.2, 7, 5, 3.2, [
        [0, '#9ff2ee'],
        [0.18, '#48d2de'],
        [0.42, '#1c98c8'],
        [0.7, '#1666a4'],
        [1, '#123f80'],
      ]);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [x, w, a] of [
        [0.3, 0.3, 0.2],
        [0.95, 0.2, 0.15],
        [1.5, 0.42, 0.2],
        [2.3, 0.24, 0.16],
        [3.0, 0.34, 0.18],
        [3.7, 0.2, 0.13],
      ]) {
        const g = c.createLinearGradient(0, 7.4, 0, 9.7);
        g.addColorStop(0, see('#d8fff2', a * 1.7));
        g.addColorStop(1, see('#7fe8ff', 0));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x, 7.3);
        c.lineTo(x + w, 7.3);
        c.lineTo(x + w * 1.8 + 0.35, 9.8);
        c.lineTo(x + 0.05, 9.8);
        c.fill();
      }
      c.restore();
      // rocks far away
      for (const [x, y, w, h, s] of [
        [-0.05, 9.2, 0.5, 0.95, 1],
        [3.95, 9.2, 0.6, 1.1, 2],
        [2.05, 9.25, 0.7, 0.4, 3],
      ])
        crown(c, x, y, w, h * 0.6, ['#0f3f7c', '#1a5c9a', '#2f86b8'], 190, 0.1, s);
      // schools of little fish
      const fish = (x: number, y: number, s: number, a: string, b: string, d: number) => {
        c.save();
        c.translate(x, y);
        c.scale(d, 1);
        c.fillStyle = b;
        c.beginPath();
        c.moveTo(-s * 0.7, 0);
        c.lineTo(-s * 1.4, -s * 0.5);
        c.lineTo(-s * 1.4, s * 0.5);
        c.fill();
        oval(c, 0, 0, s, s * 0.52, a);
        oval(c, -s * 0.1, -s * 0.16, s * 0.7, s * 0.2, see('#ffffff', 0.5));
        dot(c, s * 0.55, -s * 0.08, s * 0.12, '#12264a');
        c.restore();
      };
      sow(7, 17, 1.05, 8.45, 0.95, 0.4, (x, y, q) => fish(x, y, 0.045 + q() * 0.02, ['#ffb03a', '#ffd35c'][Math.floor(q() * 2)], '#ff7a3a', 1));
      sow(9, 12, 2.9, 8.72, 0.8, 0.3, (x, y, q) => fish(x, y, 0.04 + q() * 0.02, '#ff8fc0', '#d84a9a', -1));
      const bed: P[] = [
        [-0.3, 9.42],
        [0.7, 9.36],
        [1.6, 9.44],
        [2.5, 9.36],
        [3.3, 9.46],
        [4.9, 9.36],
      ];
      land(c, bed, 10.2, ['#ffe9b4', '#e8c088', '#b08a8a', '#6f6f9f'], { seed: 41, dabs: 800, dab: 0.05, rim: '#fffbdc', edge: 0.04 });
      const r = mulberry32(12);
      for (let i = 0; i < 46; i++) {
        // sea grass that sways
        const x = -0.1 + r() * 4.6;
        const y = 9.44 + r() * 0.3;
        const h = 0.3 + r() * 0.75;
        if (x > 1.15 && x < 3.2 && h > 0.6) continue;
        const col = tone(
          [
            ['#0f5a5c', '#28a878', '#a8f088'],
            ['#5a1f6a', '#b04aa0', '#ff9ad0'],
            ['#8a2f3a', '#e8604a', '#ffb87a'],
          ][i % 5 === 1 ? 1 : i % 7 === 2 ? 2 : 0],
          r(),
        );
        stroke(
          c,
          Array.from({ length: 6 }, (_, k): P => [x + Math.sin(k * 1.2 + i) * 0.035 * k * 0.6, y - (h * k) / 5]),
          0.045,
          col,
        );
      }
      for (const [x, y, q, col] of [
        [0.98, 9.62, 0.13, '#ff7f9a'],
        [2.02, 9.55, 0.1, '#ffa04a'],
        [3.02, 9.62, 0.14, '#c07aff'],
        [3.84, 9.55, 0.13, '#ff7f9a'],
        [0.1, 9.72, 0.17, '#ffb04a'],
      ] as const)
        for (let i = 0; i < 11; i++) {
          const a = -Math.PI * (0.08 + (i / 10) * 0.84);
          stroke(
            c,
            [
              [x, y],
              [x + Math.cos(a) * q * 0.7, y + Math.sin(a) * q],
              [x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q * 1.7],
            ],
            0.032,
            tone([mix(col, '#40104a', 0.35), col, mix(col, '#ffffff', 0.5)], i / 10),
          );
        }
      sow(14, 75, 0, 7.9, 4, 1.8, (x, y, q) => {
        const s = 0.012 + q() ** 2 * 0.05;
        c.strokeStyle = see('#e8ffff', 0.85);
        c.lineWidth = 0.008;
        c.beginPath();
        c.arc(x, y, s, 0, TAU);
        c.stroke();
        oval(c, x, y, s, s, see('#bff4ff', 0.22));
        dot(c, x - s * 0.35, y - s * 0.35, s * 0.26, '#ffffff');
      });
    },
  },
  {
    at: [1, 3],
    sun: '#ffe6c0',
    dusk: '#174a5e',
    back(c) {
      sky(c, 3.2, 7, 5, 3.2, [
        [0, '#ffcf98'],
        [0.12, '#ffb98a'],
        [0.26, '#ff9f8e'],
        [0.4, '#e88fa8'],
        [1, '#c884b0'],
      ]);
      glow(c, 5.95, 8.2, 1.5, '#fff0a8', 0.75, 'source-over');
      oval(c, 5.95, 8.18, 0.27, 0.27, '#fff8d0');
      for (const [x, y, w, s] of [
        [4.5, 7.86, 0.9, 11],
        [5.6, 7.72, 0.8, 12],
        [7.5, 7.75, 1.2, 13],
      ])
        cloud(c, x, y, w, 0.17, '#fff2dc', '#f08a90', s, 0.9);
      // the sea
      const g = c.createLinearGradient(0, 8.22, 0, 9.4);
      g.addColorStop(0, '#ffd9a0');
      g.addColorStop(0.14, '#6fd0c0');
      g.addColorStop(0.5, '#23a3a8');
      g.addColorStop(1, '#127a92');
      c.fillStyle = g;
      c.fillRect(3.1, 8.22, 5.3, 1.6);
      sow(15, 420, 3.2, 8.24, 5, 1.05, (x, y, q) => {
        const k = (y - 8.24) / 1.05;
        stroke(
          c,
          [
            [x, y],
            [x + 0.05 + k * 0.1, y - 0.012 - k * 0.012],
            [x + 0.1 + k * 0.2, y],
          ],
          0.008 + k * 0.012,
          see(q() < 0.55 ? '#d8fff0' : q() < 0.5 ? '#0c6a84' : '#ffdf9c', 0.5),
        );
      });
      for (let i = 0; i < 22; i++)
        stroke(
          c,
          [
            [5.95 - 0.2 + ((i * 5) % 7) * 0.03, 8.25 + i * 0.032],
            [5.95 + 0.14 + ((i * 3) % 5) * 0.03, 8.25 + i * 0.032],
          ],
          0.016,
          see('#fff4b8', 0.75),
        );
      // a rock with a tuft of palms, and the fort
      crown(c, 4.42, 8.72, 0.3, 0.32, ['#4a2f4a', '#8a5a5c', '#d89a7a', '#ffd6a0'], 230, 0.065, 3);
      const fort: P[] = [
        [6.95, 9.2],
        [7.02, 8.62],
        [7.3, 8.4],
        [7.8, 8.38],
        [8.3, 8.34],
      ];
      land(c, fort, 9.6, ['#e8b48a', '#b87a64', '#80504e', '#5c3a48'], { seed: 44, dabs: 420, dab: 0.06, rim: '#ffe6b8', edge: 0.04 });
      crown(c, 7.9, 8.4, 0.35, 0.05, ['#2f7a50', '#6fc060', '#d0f080'], 100, 0.04, 8);
      // the beach
      const wet: P[] = [
        [3.1, 9.12],
        [4.1, 9.2],
        [5.1, 9.12],
        [6, 9.24],
        [7, 9.14],
        [8.3, 9.2],
      ];
      stroke(c, wet, 0.16, '#ffffff');
      stroke(
        c,
        wet.map(([x, y]): P => [x, y - 0.06]),
        0.05,
        see('#d8fff4', 0.8),
      );
      land(
        c,
        wet.map(([x, y]): P => [x, y + 0.04]),
        10.2,
        ['#f2d6a0', '#ffdf9c', '#f4bd74', '#d99a5c'],
        { seed: 45, dabs: 900, dab: 0.05, rim: '#fffbe4', edge: 0.04 },
      );
      sow(46, 46, 4, 9.35, 4, 0.6, (x, y, q) => {
        const col = ['#fff4e4', '#ffb0b8', '#ffd98a', '#e8a0d0'][Math.floor(q() * 4)];
        oval(c, x, y, 0.024, 0.016, col, q() * 3);
        dot(c, x - 0.006, y - 0.005, 0.005, '#ffffff');
      });
      // gulls
      for (const [x, y, s] of [
        [4.95, 7.98, 0.1],
        [5.18, 7.9, 0.07],
        [7.05, 7.98, 0.085],
      ])
        for (const d of [1, -1])
          stroke(
            c,
            [
              [x, y],
              [x + d * s * 0.5, y - s * 0.38],
              [x + d * s, y - s * 0.12],
            ],
            0.018,
            '#ffffff',
          );
    },
  },
];

/* ---------------- everything that stands in it ---------------- */

export interface Put {
  kind: string;
  v?: number;
  /** where its foot is, and how high it is */
  x: number;
  y: number;
  h: number;
  yaw?: number;
  pitch?: number;
  rot?: number;
  /** false: it floats · a number: how dark and wide its shadow is */
  shade?: false | number;
  /** a mirror image in the water below it */
  water?: boolean;
  /** drawn before the others, whatever its place */
  behind?: boolean;
}
export const p = (kind: string, v: number, x: number, y: number, h: number, o: Partial<Put> = {}): Put => ({ kind, v, x, y, h, ...o });

const THINGS: Put[] = [
  /* space */
  p('starShard', 0, 1.62, 0.92, 0.5, { yaw: 12, pitch: 8, rot: -0.28, shade: false }),
  p('rocket', 0, 2.62, 1.38, 1.3, { yaw: 25, pitch: 6, rot: 0.5, shade: false }),
  p('ufo', 1, 3.56, 0.78, 0.46, { yaw: 20, pitch: 12, rot: -0.12, shade: false }),
  p('moonRover', 0, 0.56, 2.24, 0.52, { yaw: 48, pitch: 14 }),
  p('spaceFlag', 0, 1.5, 2.06, 0.76, { yaw: 14, pitch: 6 }),
  p('astronaut', 0, 2.45, 2.36, 0.72, { yaw: 14, pitch: 10 }),
  p('alien', 0, 3.42, 2.44, 0.5, { yaw: -14, pitch: 10 }),
  /* winter */
  p('reindeer', 0, 4.6, 0.9, 0.62, { yaw: -58, pitch: 4, rot: 0.1, shade: false }),
  p('sleigh', 0, 5.5, 0.92, 0.5, { yaw: -62, pitch: 8, rot: 0.08, shade: false }),
  p('polarBear', 0, 6.62, 1.36, 0.52, { yaw: 38, pitch: 10 }),
  p('igloo', 0, 7.42, 1.54, 0.68, { yaw: 4, pitch: 12 }),
  p('penguin', 0, 4.62, 2.42, 0.62, { yaw: 24, pitch: 10 }),
  p('penguin', 0, 4.18, 2.36, 0.36, { yaw: 48, pitch: 10 }),
  p('bigSnowman', 0, 5.5, 2.4, 0.95, { yaw: 12, pitch: 8 }),
  p('nutcracker', 0, 6.5, 2.42, 0.98, { yaw: 14, pitch: 8 }),
  p('candyCanes', 0, 7.45, 2.44, 0.86, { yaw: 22, pitch: 8 }),
  p('giftPile', 0, 7.02, 2.48, 0.32, { yaw: 30, pitch: 14 }),
  /* fairy */
  p('fairyDoor', 0, 0.62, 3.86, 1.08, { yaw: 14, pitch: 10 }),
  p('mushroomHouse', 0, 1.52, 3.84, 1.12, { yaw: 18, pitch: 10 }),
  p('flowerLamp', 0, 2.62, 3.86, 1.12, { yaw: 30, pitch: 6 }),
  p('fireflyJar', 0, 3.5, 3.5, 0.6, { yaw: 20, pitch: 8, shade: false }),
  p('giantFern', 0, 3.72, 3.9, 0.42, { yaw: 20, pitch: 14 }),
  p('toadstoolTable', 0, 0.55, 4.86, 0.56, { yaw: 20, pitch: 12 }),
  p('unicorn', 1, 1.52, 4.86, 1.0, { yaw: 38, pitch: 8 }),
  p('dragonfly', 0, 2.56, 4.92, 0.72, { yaw: 30, pitch: 12 }),
  /* blossom */
  p('koiFlag', 0, 4.48, 3.78, 1.2, { yaw: 12, pitch: 5 }),
  p('torii', 0, 5.48, 3.98, 1.08, { yaw: 16, pitch: 6, shade: false, water: true }),
  p('stoneLantern', 0, 6.46, 3.9, 0.82, { yaw: 24, pitch: 8 }),
  p('cherryTree', 0, 7.32, 4.02, 1.62, { yaw: 24, pitch: 8 }),
  p('daruma', 0, 5.52, 4.84, 0.56, { yaw: 12, pitch: 10 }),
  p('wagasa', 0, 5.98, 4.72, 0.72, { yaw: 30, pitch: 4, behind: true }),
  p('taikoDrum', 0, 6.56, 4.9, 0.74, { yaw: 34, pitch: 10 }),
  p('waterBasin', 0, 7.48, 4.9, 0.72, { yaw: 24, pitch: 14 }),
  /* candy */
  p('lollipopTree', 0, 0.52, 6.38, 1.12, { yaw: 14, pitch: 6 }),
  p('cottonTree', 1, 1.5, 6.36, 1.1, { yaw: 20, pitch: 6 }),
  p('iceCreamTower', 0, 2.46, 6.42, 1.14, { yaw: 20, pitch: 8 }),
  p('gummyBear', 2, 0.52, 7.3, 0.72, { yaw: 24, pitch: 10 }),
  p('donutRing', 0, 1.52, 7.24, 0.7, { yaw: 26, pitch: 10 }),
  p('chocolateFountain', 0, 2.52, 7.28, 1.0, { yaw: 20, pitch: 12 }),
  p('cupcakeTower', 0, 3.5, 7.26, 0.86, { yaw: 20, pitch: 10 }),
  p('jellyBeans', 0, 3.05, 6.92, 0.36, { yaw: 20, pitch: 10 }),
  /* desert */
  p('flyingCarpet', 0, 5.72, 5.8, 0.36, { yaw: 34, pitch: 20, rot: -0.12, shade: false }),
  p('pyramids', 0, 6.44, 6.44, 0.86, { yaw: 24, pitch: 10, shade: 0.4 }),
  p('bigCactus', 0, 7.56, 6.5, 0.86, { yaw: 14, pitch: 6 }),
  p('camel', 0, 4.55, 7.22, 0.92, { yaw: 40, pitch: 8 }),
  p('desertTent', 2, 5.5, 7.22, 0.86, { yaw: 28, pitch: 10 }),
  p('clayPots', 0, 6.3, 7.12, 0.56, { yaw: 24, pitch: 12 }),
  p('magicLamp', 0, 6.62, 7.28, 0.34, { yaw: 26, pitch: 14 }),
  p('sphinxCat', 0, 7.46, 7.26, 0.84, { yaw: 38, pitch: 12 }),
  /* the sea */
  p('jellyfish', 0, 0.52, 8.56, 0.86, { yaw: 14, pitch: 2, shade: false }),
  p('seaTurtle', 0, 1.5, 8.38, 0.44, { yaw: 34, pitch: 18, rot: -0.16, shade: false }),
  p('submarine', 0, 2.52, 8.62, 0.88, { yaw: 40, pitch: 8, rot: 0.05, shade: false }),
  p('pufferFish', 0, 3.5, 8.4, 0.54, { yaw: 24, pitch: 4, shade: false }),
  p('coralFan', 0, 0.5, 9.76, 0.92, { yaw: 20, pitch: 6 }),
  p('giantClam', 0, 1.52, 9.82, 0.5, { yaw: 24, pitch: 16 }),
  p('octopus', 1, 2.5, 9.8, 0.84, { yaw: 16, pitch: 10 }),
  p('seahorse', 0, 3.5, 9.74, 1.02, { yaw: 22, pitch: 4 }),
  p('starfish', 0, 2.02, 9.88, 0.14, { yaw: 10, pitch: 34 }),
  p('amphora', 0, 3.02, 9.86, 0.34, { yaw: 30, pitch: 10, rot: 0.9 }),
  /* the cove */
  p('pirateFlag', 0, 4.42, 8.56, 0.88, { yaw: 14, pitch: 4 }),
  p('captainParrot', 0, 5.46, 8.78, 0.86, { yaw: 18, pitch: 8, shade: false, water: true }),
  p('pirateShip', 0, 6.42, 8.86, 1.12, { yaw: 48, pitch: 6, shade: false, water: true }),
  p('cannon', 0, 7.54, 8.66, 0.5, { yaw: -42, pitch: 10 }),
  p('coconutPalm', 0, 7.9, 9.3, 1.0, { yaw: 20, pitch: 6, behind: true }),
  p('helm', 0, 4.5, 9.76, 0.82, { yaw: 24, pitch: 6 }),
  p('rumBarrels', 0, 5.5, 9.78, 0.7, { yaw: 30, pitch: 10 }),
  p('treasureChest', 0, 6.44, 9.8, 0.5, { yaw: 26, pitch: 14 }),
  p('pirateHat', 0, 6.9, 9.88, 0.3, { yaw: 16, pitch: 10, rot: 0.12 }),
  p('swordRack', 0, 7.52, 9.8, 0.82, { yaw: 24, pitch: 8 }),
  p('crab', 0, 5.02, 9.86, 0.18, { yaw: 20, pitch: 20 }),
];

const worldAt = (x: number, y: number, worlds: World[]) => worlds.find((w) => w.at[0] === (x < PW ? 0 : 1) && w.at[1] === Math.min(3, Math.floor(y / PH)))!;

/** a cut-out in the light of its world: tinted, darker at the foot, a bright edge on the upper left */
export function inLight(s: Sprite, w: World, px: number): HTMLCanvasElement {
  const wd = Math.max(1, Math.round((s.w / s.h) * px));
  const g = sheet(wd, Math.round(px));
  g.imageSmoothingQuality = 'high';
  g.drawImage(s.img, 0, 0, wd, px);
  g.globalCompositeOperation = 'source-atop';
  const d = g.createLinearGradient(wd * 0.2, 0, wd * 0.8, px);
  d.addColorStop(0, see(w.sun, 0.22));
  d.addColorStop(0.45, see(w.sun, 0));
  d.addColorStop(1, see(w.dusk, 0.2));
  g.fillStyle = d;
  g.fillRect(0, 0, wd, px);
  // the side away from the light is deeper: white things on snow need that
  g.globalCompositeOperation = 'multiply';
  const e = g.createLinearGradient(wd * 0.1, px * 0.1, wd * 0.95, px * 0.8);
  e.addColorStop(0, '#ffffff');
  e.addColorStop(0.4, '#ffffff');
  e.addColorStop(1, mix(w.dusk, '#ffffff', 0.68));
  g.fillStyle = e;
  g.fillRect(0, 0, wd, px);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(s.img, 0, 0, wd, px);
  return g.canvas;
}

export async function place(c: C, q: Put, worlds: World[] = WORLDS) {
  const w = worldAt(q.x, q.y - 0.02, worlds);
  const s = await thing(q.kind, q.v ?? 0, q.yaw ?? 24, q.pitch ?? 10, q.h * S * 1.9, mix('#fff0dc', w.sun, 0.6));
  const im = inLight(s, w, q.h * S);
  const wide = (im.width / im.height) * q.h;
  if (q.shade !== false) {
    c.save();
    c.filter = `blur(${0.03 * S}px)`;
    c.globalAlpha = 0.55 * (q.shade ?? 1);
    oval(c, q.x + wide * 0.12, q.y - 0.012, wide * 0.52, Math.min(0.12, wide * 0.11), w.dusk);
    c.restore();
  }
  c.save();
  c.translate(q.x, q.y);
  if (q.rot) {
    c.translate(0, -q.h / 2);
    c.rotate(q.rot);
    c.translate(0, q.h / 2);
  }
  if (q.water) {
    c.save();
    c.scale(1, -0.55);
    c.globalAlpha = 0.4;
    c.filter = 'blur(2px)';
    c.drawImage(im, -wide / 2, -q.h - 0.02, wide, q.h);
    c.restore();
  }
  // a thin dark line around it, as a painter would draw it
  c.filter = `drop-shadow(0 0 ${0.007 * S}px ${see(w.dusk, 0.85)}) drop-shadow(0 0 ${0.016 * S}px ${see(w.dusk, 0.45)})`;
  c.drawImage(im, -wide / 2, -q.h, wide, q.h);
  c.restore();
}

/** Eight worlds that melt into each other. */
export function blend(c: C, worlds: World[]) {
  for (const w of worlds) {
    const l = sheet(W * S, H * S);
    l.scale(S, S);
    w.back(l);
    // soft, wandering edges where the next world begins
    const m = sheet(W * 20, H * 20);
    const im = m.createImageData(W * 20, H * 20);
    const soft = 0.34;
    for (let y = 0; y < H * 20; y++)
      for (let x = 0; x < W * 20; x++) {
        const [u, v] = [(x + 0.5) / 20, (y + 0.5) / 20];
        const wob = Math.sin(u * 3.1 + v * 2.2) * 0.13 + Math.sin(u * 7.3 - v * 5.1) * 0.06;
        const l0 = w.at[0] ? u - PW + wob : 9;
        const r0 = w.at[0] ? 9 : PW - u - wob;
        const t0 = w.at[1] ? v - w.at[1] * PH + wob * 0.8 : 9;
        const b0 = w.at[1] < 3 ? (w.at[1] + 1) * PH - v - wob * 0.8 : 9;
        const k = Math.min(1, Math.max(0, (Math.min(l0, r0, t0, b0) + soft) / (soft * 2)));
        im.data[(y * W * 20 + x) * 4 + 3] = 255 * k * k * (3 - 2 * k);
      }
    m.putImageData(im, 0, 0);
    l.globalCompositeOperation = 'destination-in';
    l.imageSmoothingQuality = 'high';
    l.drawImage(m.canvas, 0, 0, W, H);
    // the first worlds lie below: whatever is thin at an edge shows the one before it
    c.drawImage(l.canvas, 0, 0, W, H);
  }
}

/* ---------------- the dream itself ---------------- */

/** the light that swirls out of the sleeping cat, through all the worlds */
function dream(c: C, cx: number, cy: number) {
  const r = mulberry32(77);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let arm = 0; arm < 3; arm++)
    for (let i = 0; i < 90; i++) {
      const u0 = 0.12 + r() * 0.8;
      const wide = (r() - 0.5) * (0.12 + u0 * 0.42);
      const at = (u: number): P => {
        const a = (arm / 3) * TAU + 0.5 + u * 5.2;
        const d = 1.15 + u * 3.7 + wide;
        return [cx + Math.cos(a) * d * 0.94, cy + Math.sin(a) * d * 1.12];
      };
      const len = 0.03 + r() * 0.06;
      const col = ['#fff0b0', '#ffc8f0', '#b8f0ff', '#ffffff'][Math.floor(r() * 4)];
      stroke(
        c,
        Array.from({ length: 6 }, (_, k) => at(u0 + (len * k) / 5)),
        0.012 + r() * 0.02,
        see(col, 0.3 * (1 - u0 * 0.55)),
      );
      if (i % 5 === 0) {
        const [x, y] = at(u0);
        glow(c, x, y, 0.07 + r() * 0.07, col, 0.5);
        dot(c, x, y, 0.013, '#ffffff');
      }
    }
  c.restore();
}

/** The picture before the brushes go over it. */
export async function compose(): Promise<HTMLCanvasElement> {
  const c = sheet(W * S, H * S);
  c.scale(S, S);
  c.imageSmoothingQuality = 'high';
  blend(c, WORLDS);
  // clouds hide where one world ends
  for (const [x, y, w, h, a, b, s] of [
    [0.5, 2.62, 1.5, 0.3, '#b9a8f0', '#4a3a9c', 1],
    [1.95, 2.72, 1.5, 0.28, '#a89ae8', '#43379a', 2],
    [3.35, 2.68, 1.4, 0.32, '#d0c0fa', '#6a5ab8', 3],
    [4.75, 2.66, 1.5, 0.32, '#ffffff', '#b8c4f0', 4],
    [6.1, 2.7, 1.6, 0.3, '#ffffff', '#d8bce8', 5],
    [7.5, 2.66, 1.4, 0.32, '#ffffff', '#c8c8f4', 6],
    [0.45, 5.14, 1.4, 0.3, '#ffeaf8', '#c88ad0', 7],
    [1.7, 5.18, 1.3, 0.28, '#fff2fa', '#d894d0', 8],
    [2.7, 5.22, 1.0, 0.24, '#ffffff', '#e8a8d8', 9],
    [5.6, 5.12, 1.2, 0.24, '#fff8ec', '#f8b8a8', 10],
    [6.7, 5.1, 1.2, 0.24, '#fff8ec', '#f8b0a0', 11],
    [7.7, 5.12, 1.0, 0.26, '#fffaf0', '#f8b8a0', 12],
  ] as const)
    cloud(c, x, y, w, h, a, b, s, 0.96);
  dream(c, 4, 5);
  // the surface of the sea, below the sweets
  const wave: P[] = Array.from({ length: 26 }, (_, i) => [-0.2 + i * 0.172, 7.56 + Math.sin(i * 1.45) * 0.045 + (i > 21 ? (i - 21) ** 2 * 0.03 : 0)]);
  stroke(
    c,
    wave.map(([x, y]): P => [x, y + 0.05]),
    0.12,
    see('#7ff0ee', 0.75),
  );
  stroke(c, wave, 0.075, '#ffffff');
  sow(3, 130, -0.1, 7.5, 4.1, 0.14, (x, y, q) => dot(c, x, y, 0.008 + q() * 0.024, see('#ffffff', 0.9)));
  // the desert ends in rocks above the cove
  crown(c, 4.75, 7.56, 1.0, 0.1, ['#8a4a3c', '#c87c50', '#f4b870', '#ffe6a8'], 260, 0.07, 21);
  crown(c, 6.7, 7.55, 1.4, 0.09, ['#8a4a3c', '#c87c50', '#f4b870', '#ffe6a8'], 320, 0.07, 22);
  crown(c, 4.06, 9.1, 0.24, 0.62, ['#2f3060', '#5f5078', '#a07488', '#e8b89a'], 260, 0.1, 23);
  crown(c, 4.0, 8.3, 0.13, 0.85, ['#2f3060', '#5f5078', '#a07488', '#f0c4a0'], 230, 0.085, 24);
  crown(c, 4.0, 7.62, 0.26, 0.07, ['#2f8a60', '#7fd070', '#e0f890'], 90, 0.045, 25);

  // light behind and around what floats
  glow(c, 2.6, 0.75, 0.85, '#ffb0d8', 0.4);
  glow(c, 3.55, 0.66, 0.6, '#9affd8', 0.35);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const beam = c.createLinearGradient(0, 0.7, 0, 2.3);
  beam.addColorStop(0, see('#b8ffd8', 0.5));
  beam.addColorStop(1, see('#b8ffd8', 0));
  c.fillStyle = beam;
  c.beginPath();
  c.moveTo(3.42, 0.74);
  c.lineTo(3.7, 0.74);
  c.lineTo(3.82, 2.36);
  c.lineTo(3.08, 2.36);
  c.fill();
  c.restore();
  // the tails of the star and of the rocket
  for (let i = 0; i < 40; i++)
    stroke(
      c,
      [
        [1.5 - i * 0.004, 0.62 + (i % 9) * 0.02 - 0.08],
        [1.05, 0.42 + (i % 9) * 0.025 - 0.08],
        [0.98 - (i % 7) * 0.05, 0.16 + (i % 9) * 0.02 - 0.1],
      ],
      0.02,
      see(['#ffe27a', '#fff6d0', '#ffa85c'][i % 3], 0.35),
    );
  sow(17, 70, 1.9, 1.15, 0.5, 0.55, (x, y, q) => {
    const k = 1 - Math.min(1, Math.abs((x - 2.3) * 0.88 + (y - 1.25) * 0.48) * 1.6);
    dot(c, x, y, 0.03 + q() * 0.07 * k, see(['#ff8a3c', '#ffd35c', '#ffffff', '#ff5f8a'][Math.floor(q() * 4)], 0.55 * k));
  });
  const things = [...THINGS].sort((a, b) => Number(!!b.behind) - Number(!!a.behind) || Math.floor(a.y / PAINTING.tall) - Math.floor(b.y / PAINTING.tall) || a.y - b.y);
  for (const q of things) await place(c, q);
  // reins from the reindeer to the sleigh, and gold dust behind it
  for (const d of [0, 0.05])
    stroke(
      c,
      [
        [4.72, 0.6 + d],
        [5.0, 0.72 + d],
        [5.24, 0.7 + d],
      ],
      0.014,
      '#ffd35c',
    );
  sow(18, 80, 5.6, 0.4, 1.2, 0.6, (x, y, q) => {
    const k = 1 - (x - 5.6) / 1.2;
    if (Math.abs(y - (0.8 - (x - 5.6) * 0.22)) < 0.12 * (1.4 - k)) star(c, x, y, 0.03 + q() * 0.05, ['#ffe27a', '#ffffff', '#ffc0e8'][Math.floor(q() * 3)], k);
  });
  // what glows
  for (const [x, y, q, col, a] of [
    [3.5, 3.24, 0.62, '#fff08a', 0.55],
    [2.72, 3.12, 0.5, '#9ab8ff', 0.5],
    [6.46, 3.45, 0.34, '#ffd98a', 0.5],
    [0.52, 3.55, 0.28, '#ffe08a', 0.4],
    [1.5, 3.62, 0.3, '#ffcf8a', 0.35],
    [2.4, 8.2, 0.55, '#fff2b0', 0.4],
    [6.5, 9.45, 0.42, '#ffe27a', 0.45],
    [6.68, 7.1, 0.3, '#ffe27a', 0.4],
    [0.5, 8.0, 0.5, '#ffb0e0', 0.35],
  ] as const)
    glow(c, x, y, q, col, a);
  sow(19, 60, 0.2, 2.9, 3.6, 2, (x, y, q) => {
    glow(c, x, y, 0.05 + q() * 0.05, '#e8ff8a', 0.8);
    dot(c, x, y, 0.011, '#fffff0');
  });

  /* Dudley, asleep on his cloud */
  glow(c, 4, 4.75, 1.7, '#fff2c8', 0.55, 'source-over');
  glow(c, 4, 4.75, 1.25, '#ffd0f0', 0.4);
  cloud(c, 4, 5.58, 2.6, 0.74, '#ffffff', '#c9a4ec', 31);
  const cat = await dudley('sleep', 60, 15, 1400, '#fff0e0');
  const ch = 1.46;
  const im = inLight(cat, { ...WORLDS[3], sun: '#ffe0f4', dusk: '#5a3a9a' }, ch * S);
  const cw = (im.width / im.height) * ch;
  c.save();
  c.filter = `blur(${0.04 * S}px)`;
  oval(c, 4.05, 5.48, cw * 0.47, 0.13, see('#7a4ab0', 0.6));
  c.restore();
  // a soft line of light, so black fur stands out against anything
  c.save();
  c.filter = `drop-shadow(0 0 ${0.03 * S}px #fff0d0) drop-shadow(0 0 ${0.07 * S}px #ffc8f0)`;
  c.drawImage(im, 4 - cw / 2, 5.54 - ch, cw, ch);
  c.restore();
  cloud(c, 3.18, 5.66, 0.9, 0.32, '#ffffff', '#d8b8f0', 32);
  cloud(c, 4.85, 5.68, 0.95, 0.32, '#ffffff', '#d0b4f0', 33);
  cloud(c, 4.0, 5.74, 1.1, 0.24, '#ffffff', '#dcc0f4', 34);
  // his z's
  c.save();
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#8a5ad0';
  c.lineJoin = 'round';
  for (const [x, y, s, a] of [
    [3.12, 4.3, 0.16, -0.2],
    [2.98, 4.1, 0.23, 0.12],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.beginPath();
    for (const [u, v] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, -0.24],
      [-0.08, 0.24],
      [0.5, 0.24],
      [0.5, 0.5],
      [-0.5, 0.5],
      [-0.5, 0.24],
      [0.08, -0.24],
      [-0.5, -0.24],
    ])
      c.lineTo(u * s, v * s);
    c.closePath();
    c.lineWidth = s * 0.22;
    c.stroke();
    c.fill();
    c.restore();
  }
  c.restore();
  // stars around him
  for (const [x, y, s] of [
    [2.92, 4.72, 0.13],
    [5.08, 4.3, 0.15],
    [4.62, 3.95, 0.09],
    [5.24, 5.12, 0.1],
    [2.8, 5.32, 0.09],
    [3.78, 3.86, 0.1],
  ])
    star(c, x, y, s, '#ffffff');

  /* what drifts in front of everything */
  sow(22, 150, 4.05, 0.1, 3.95, 2.5, (x, y, q) => dot(c, x, y, 0.01 + q() ** 3 * 0.03, see('#ffffff', 0.9)));
  sow(23, 110, 4.6, 2.7, 3.4, 2.4, (x, y, q) => petal(c, x, y, 0.028 + q() * 0.024, q() * TAU, ['#ff9cc2', '#ffc4da', '#ffffff', '#ff7fae'][Math.floor(q() * 4)]));
  sow(24, 40, 4.2, 5.4, 3.8, 1.9, (x, y, q) => glow(c, x, y, 0.03 + q() * 0.04, '#fff6c0', 0.7));
  // a warm varnish, a little darker towards the edges
  const v = c.createRadialGradient(4, 5, 2.6, 4, 5, 6.9);
  v.addColorStop(0, see('#3a1040', 0));
  v.addColorStop(1, see('#2a0a3c', 0.3));
  c.fillStyle = v;
  c.fillRect(0, 0, W, H);
  return c.canvas;
}

const done: Partial<Record<1 | 2, Promise<HTMLCanvasElement>>> = {};
export const painting = (vol: 1 | 2 = 1) => (done[vol] ??= (vol === 1 ? compose() : import('./painting2').then((m) => m.compose2())).then((c) => oil(c)));

/** One page of it with a margin all around, because the knobs of the pieces stick out: `edge` is a part of a piece. */
export async function panel(at: [number, number], edge: number, vol: 1 | 2 = 1): Promise<HTMLCanvasElement> {
  const all = await painting(vol);
  const m = Math.round(edge * OUT);
  const g = sheet(PW * OUT + m * 2, PH * OUT + m * 2);
  g.fillStyle = '#3a2560';
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(all, m - at[0] * PW * OUT, m - at[1] * PH * OUT, W * OUT, H * OUT);
  return g.canvas;
}
