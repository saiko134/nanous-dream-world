/**
 * Light, smoke, sparks and letters for the games that fly (Dream Wars and
 * Dudley Jump): drawn on the phone itself, right under the ready-made models.
 */
import { checkImage, getImage, putImage } from '../../core/imageCache';
import type { Pic } from './batch';

/** name: [width and height on the sheet, width in the sky] */
const LIGHT = {
  glow: [96, 96, 48],
  core: [64, 64, 32],
  ring: [192, 192, 96],
  wave: [192, 192, 96],
  spark: [96, 96, 48],
  streak: [32, 128, 14],
  dot: [32, 32, 14],
  star: [48, 48, 22],
  heart: [48, 48, 22],
  paw: [48, 48, 22],
  puff: [96, 96, 44],
  crown: [96, 76, 33],
  chunk0: [36, 36, 16],
  chunk1: [36, 36, 16],
  chunk2: [36, 36, 16],
  confetti: [20, 30, 9],
  shot: [52, 88, 20],
  bubble: [96, 96, 40],
  shield: [208, 208, 104],
  beam: [96, 32, 46],
  prop: [112, 40, 50],
  warn: [80, 80, 34],
  cloud: [240, 128, 190],
  planet0: [150, 150, 78],
  planet1: [210, 130, 108],
  planet2: [120, 120, 60],
  fog: [160, 160, 330],
  column: [64, 32, 40],
  flat: [16, 16, 16],
  arc: [160, 72, 64],
  arrow: [64, 44, 28],
  target: [160, 160, 72],
  soap: [96, 96, 40],
  swirl: [176, 72, 80],
  drop: [22, 44, 8],
  thread: [32, 64, 12],
  orb: [96, 96, 36],
} satisfies Record<string, [number, number, number]>;
export type LightName = keyof typeof LIGHT;

type C = CanvasRenderingContext2D;

function radial(c: C, x: number, y: number, r: number, stops: [number, string][]) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([k, s]) => g.addColorStop(k, s));
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}
function starPath(c: C, x: number, y: number, n: number, R: number, r: number, turn = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = turn + (i / (n * 2)) * Math.PI * 2;
    const q = i % 2 ? r : R;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
}

const DRAW: Record<LightName, (c: C, w: number, h: number) => void> = {
  glow: (c, w) =>
    radial(c, w / 2, w / 2, w / 2, [
      [0, 'rgba(255,255,255,1)'],
      [0.25, 'rgba(255,255,255,.55)'],
      [0.6, 'rgba(255,255,255,.14)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
  core: (c, w) =>
    radial(c, w / 2, w / 2, w / 2, [
      [0, '#fff'],
      [0.45, '#fff'],
      [0.7, 'rgba(255,255,255,.4)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
  ring: (c, w) =>
    radial(c, w / 2, w / 2, w / 2, [
      [0, 'rgba(255,255,255,0)'],
      [0.76, 'rgba(255,255,255,0)'],
      [0.88, 'rgba(255,255,255,.95)'],
      [0.94, 'rgba(255,255,255,.5)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
  wave: (c, w) =>
    radial(c, w / 2, w / 2, w / 2, [
      [0, 'rgba(255,255,255,0)'],
      [0.35, 'rgba(255,255,255,.02)'],
      [0.82, 'rgba(255,255,255,.34)'],
      [0.93, 'rgba(255,255,255,1)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
  spark: (c, w) => {
    radial(c, w / 2, w / 2, w * 0.24, [
      [0, 'rgba(255,255,255,1)'],
      [0.4, 'rgba(255,255,255,.5)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    c.fillStyle = '#fff';
    starPath(c, w / 2, w / 2, 4, w * 0.49, w * 0.035);
    c.fill();
  },
  streak: (c, w, h) => {
    c.save();
    c.scale(1, h / w);
    radial(c, w / 2, w / 2, w / 2, [
      [0, '#fff'],
      [0.2, 'rgba(255,255,255,.8)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    c.restore();
  },
  dot: (c, w) => {
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.42, 0, 7);
    c.fill();
  },
  star: (c, w) => {
    c.fillStyle = '#fff';
    c.strokeStyle = '#fff';
    c.lineJoin = 'round';
    c.lineWidth = w * 0.12;
    starPath(c, w / 2, w * 0.53, 5, w * 0.36, w * 0.18);
    c.fill();
    c.stroke();
  },
  heart: (c, w) => {
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(w * 0.5, w * 0.88);
    c.bezierCurveTo(w * 0.1, w * 0.62, w * 0.02, w * 0.36, w * 0.14, w * 0.2);
    c.bezierCurveTo(w * 0.28, w * 0.04, w * 0.46, w * 0.12, w * 0.5, w * 0.28);
    c.bezierCurveTo(w * 0.54, w * 0.12, w * 0.72, w * 0.04, w * 0.86, w * 0.2);
    c.bezierCurveTo(w * 0.98, w * 0.36, w * 0.9, w * 0.62, w * 0.5, w * 0.88);
    c.fill();
  },
  paw: (c, w) => {
    c.fillStyle = '#fff';
    const e = (x: number, y: number, rx: number, ry: number, r = 0) => {
      c.beginPath();
      c.ellipse(x * w, y * w, rx * w, ry * w, r, 0, 7);
      c.fill();
    };
    e(0.5, 0.67, 0.25, 0.2);
    e(0.18, 0.44, 0.09, 0.13, -0.4);
    e(0.38, 0.24, 0.1, 0.14, -0.14);
    e(0.62, 0.24, 0.1, 0.14, 0.14);
    e(0.82, 0.44, 0.09, 0.13, 0.4);
  },
  crown: (c, w, h) => {
    c.beginPath();
    c.moveTo(12, h - 10);
    c.lineTo(7, 26);
    c.lineTo(28, 42);
    c.lineTo(w / 2, 11);
    c.lineTo(w - 28, 42);
    c.lineTo(w - 7, 26);
    c.lineTo(w - 12, h - 10);
    c.quadraticCurveTo(w / 2, h, 12, h - 10);
    c.closePath();
    const g = c.createLinearGradient(0, 8, 0, h);
    g.addColorStop(0, '#fff3a8');
    g.addColorStop(0.5, '#ffcf3d');
    g.addColorStop(1, '#f0941c');
    c.lineJoin = 'round';
    c.lineWidth = 9;
    c.strokeStyle = '#5a2a10';
    c.stroke();
    c.fillStyle = g;
    c.fill();
    c.fillStyle = '#e88a18';
    c.fillRect(15, h - 24, w - 30, 5);
    for (const [x, y, r, col] of [
      [9, 24, 6, '#ff7ab0'],
      [w / 2, 11, 7, '#7fd8ff'],
      [w - 9, 24, 6, '#ff7ab0'],
      [w / 2, h - 24, 7.5, '#ff4f6d'],
    ] as const) {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.lineWidth = 3.5;
      c.strokeStyle = '#5a2a10';
      c.stroke();
      c.fillStyle = col;
      c.fill();
      c.beginPath();
      c.arc(x - r * 0.3, y - r * 0.35, r * 0.32, 0, 7);
      c.fillStyle = '#fff';
      c.fill();
    }
  },
  puff: (c, w) => {
    for (const [x, y, r] of [
      [0.36, 0.42, 0.24],
      [0.62, 0.38, 0.25],
      [0.7, 0.62, 0.22],
      [0.42, 0.66, 0.26],
      [0.52, 0.52, 0.28],
    ])
      radial(c, x * w, y * w, r * w, [
        [0, 'rgba(255,255,255,.75)'],
        [0.6, 'rgba(255,255,255,.55)'],
        [1, 'rgba(255,255,255,0)'],
      ]);
  },
  chunk0: (c, w) =>
    chunk(c, w, [
      [0.2, 0.3],
      [0.56, 0.1],
      [0.88, 0.42],
      [0.7, 0.86],
      [0.26, 0.78],
    ]),
  chunk1: (c, w) =>
    chunk(c, w, [
      [0.14, 0.5],
      [0.4, 0.14],
      [0.84, 0.24],
      [0.86, 0.66],
      [0.46, 0.9],
    ]),
  chunk2: (c, w) =>
    chunk(c, w, [
      [0.3, 0.12],
      [0.8, 0.3],
      [0.74, 0.78],
      [0.2, 0.84],
    ]),
  confetti: (c, w, h) => {
    c.fillStyle = '#fff';
    c.beginPath();
    c.roundRect(w * 0.12, h * 0.1, w * 0.76, h * 0.8, w * 0.2);
    c.fill();
  },
  /** what Dudley shoots: a star with a tail of light */
  shot: (c, w, h) => {
    c.save();
    c.scale(1, h / w);
    radial(c, w / 2, w * 0.5, w * 0.5, [
      [0, 'rgba(255,255,255,.55)'],
      [0.5, 'rgba(255,255,255,.2)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    c.restore();
    const g = c.createLinearGradient(0, h * 0.3, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(w * 0.3, h * 0.32);
    c.quadraticCurveTo(w * 0.42, h * 0.7, w * 0.5, h * 0.98);
    c.quadraticCurveTo(w * 0.58, h * 0.7, w * 0.7, h * 0.32);
    c.fill();
    c.fillStyle = '#fff';
    c.strokeStyle = '#fff';
    c.lineJoin = 'round';
    c.lineWidth = w * 0.09;
    starPath(c, w / 2, h * 0.27, 5, w * 0.29, w * 0.15);
    c.fill();
    c.stroke();
  },
  bubble: (c, w) => {
    radial(c, w / 2, w / 2, w * 0.49, [
      [0, 'rgba(255,255,255,.1)'],
      [0.7, 'rgba(255,255,255,.22)'],
      [0.9, 'rgba(255,255,255,.8)'],
      [0.965, 'rgba(255,255,255,.95)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    c.strokeStyle = 'rgba(255,255,255,.95)';
    c.lineCap = 'round';
    c.lineWidth = w * 0.055;
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.36, Math.PI * 1.08, Math.PI * 1.36);
    c.stroke();
  },
  shield: (c, w) => {
    radial(c, w / 2, w / 2, w * 0.49, [
      [0, 'rgba(255,255,255,.04)'],
      [0.62, 'rgba(255,255,255,.1)'],
      [0.88, 'rgba(255,255,255,.42)'],
      [0.95, 'rgba(255,255,255,.95)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    // honeycomb, only near the edge
    c.save();
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.46, 0, 7);
    c.clip();
    c.lineWidth = 1.6;
    const s = w * 0.1;
    for (let j = -6; j <= 6; j++)
      for (let i = -6; i <= 6; i++) {
        const x = w / 2 + (i + (j % 2 ? 0.5 : 0)) * s * 1.73;
        const y = w / 2 + j * s * 1.5;
        const d = Math.hypot(x - w / 2, y - w / 2) / (w * 0.46);
        if (d > 1.1) continue;
        c.strokeStyle = `rgba(255,255,255,${Math.max(0, d - 0.3) * 0.75})`;
        starPath(c, x, y, 3, s, s);
        c.stroke();
      }
    c.restore();
  },
  /** a slice of the rainbow laser */
  beam: (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    const col = ['255,95,125', '255,160,70', '255,232,96', '255,255,255', '120,240,190', '110,190,255', '190,130,255'];
    g.addColorStop(0, `rgba(${col[0]},0)`);
    col.forEach((q, i) => g.addColorStop(0.12 + (i / (col.length - 1)) * 0.76, `rgba(${q},1)`));
    g.addColorStop(1, `rgba(${col[6]},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  },
  prop: (c, w, h) => {
    c.save();
    c.scale(1, h / w);
    radial(c, w / 2, w / 2, w * 0.49, [
      [0, 'rgba(255,255,255,.1)'],
      [0.6, 'rgba(255,255,255,.26)'],
      [0.86, 'rgba(255,255,255,.55)'],
      [0.95, 'rgba(255,255,255,.3)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    c.restore();
  },
  warn: (c, w) => {
    c.lineJoin = 'round';
    c.lineWidth = w * 0.13;
    c.strokeStyle = '#fff';
    c.fillStyle = '#ff4f6d';
    c.beginPath();
    c.moveTo(w * 0.5, w * 0.17);
    c.lineTo(w * 0.86, w * 0.8);
    c.lineTo(w * 0.14, w * 0.8);
    c.closePath();
    c.stroke();
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.roundRect(w * 0.455, w * 0.36, w * 0.09, w * 0.22, w * 0.045);
    c.fill();
    c.beginPath();
    c.arc(w * 0.5, w * 0.68, w * 0.055, 0, 7);
    c.fill();
  },
  cloud: (c, w, h) => {
    for (const [x, y, r] of [
      [0.22, 0.62, 0.17],
      [0.4, 0.44, 0.2],
      [0.6, 0.48, 0.2],
      [0.78, 0.62, 0.17],
      [0.5, 0.64, 0.18],
      [0.32, 0.66, 0.15],
      [0.67, 0.67, 0.15],
    ])
      radial(c, x * w, y * h, r * w, [
        [0, 'rgba(255,255,255,.6)'],
        [0.65, 'rgba(255,255,255,.42)'],
        [1, 'rgba(255,255,255,0)'],
      ]);
  },
  planet0: (c, w) => {
    radial(c, w / 2, w / 2, w / 2, [
      [0, 'rgba(255,190,220,.5)'],
      [0.72, 'rgba(255,170,215,.4)'],
      [1, 'rgba(255,170,215,0)'],
    ]);
    ball(c, w / 2, w / 2, w * 0.36, '#ffd0e2', '#e07ab0', '#8a3f8f');
    c.save();
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.36, 0, 7);
    c.clip();
    c.fillStyle = 'rgba(255,255,255,.32)';
    for (const [x, y, r] of [
      [0.38, 0.4, 0.07],
      [0.6, 0.34, 0.05],
      [0.58, 0.6, 0.09],
      [0.36, 0.66, 0.05],
    ]) {
      c.beginPath();
      c.arc(x * w, y * w, r * w, 0, 7);
      c.fill();
    }
    c.restore();
  },
  planet1: (c, w, h) => {
    const r = h * 0.36;
    c.save();
    c.translate(w / 2, h / 2);
    c.rotate(-0.3);
    const ring = (from: number, to: number) => {
      c.beginPath();
      c.ellipse(0, 0, w * 0.44, h * 0.15, 0, from, to);
      c.lineWidth = 11;
      c.strokeStyle = 'rgba(255,226,150,.85)';
      c.stroke();
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(255,255,255,.6)';
      c.stroke();
    };
    ring(Math.PI, Math.PI * 2);
    ball(c, 0, 0, r, '#d5f0ff', '#6fa8f0', '#39439c');
    c.save();
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.clip();
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.fillRect(-r, -r * 0.45, r * 2, r * 0.22);
    c.fillRect(-r, r * 0.15, r * 2, r * 0.14);
    c.restore();
    ring(0, Math.PI);
    c.restore();
  },
  planet2: (c, w) => {
    ball(c, w / 2, w / 2, w * 0.42, '#fff5c0', '#ffc24a', '#d2703a');
    c.fillStyle = 'rgba(190,96,40,.28)';
    for (const [x, y, r] of [
      [0.36, 0.4, 0.08],
      [0.62, 0.3, 0.05],
      [0.6, 0.62, 0.1],
      [0.4, 0.7, 0.05],
    ]) {
      c.beginPath();
      c.arc(x * w, y * w, r * w, 0, 7);
      c.fill();
    }
  },
  /** a column of light, stretched to any height: soft outside, brighter towards the edge */
  column: (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    for (const [k, a] of [
      [0, 0],
      [0.1, 0.14],
      [0.2, 0.75],
      [0.27, 1],
      [0.36, 0.82],
      [0.5, 0.74],
      [0.64, 0.82],
      [0.73, 1],
      [0.8, 0.75],
      [0.9, 0.14],
      [1, 0],
    ])
      g.addColorStop(k, `rgba(255,255,255,${a})`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  },
  flat: (c, w, h) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, h);
  },
  /** a wave of sound: a band that is bright on the outside (it bulges down) */
  arc: (c, w) => {
    const r = w * 0.62;
    const y = -w * 0.26;
    c.save();
    c.lineCap = 'round';
    for (const [d, line, a] of [
      [0, w * 0.13, 0.22],
      [0, w * 0.075, 0.6],
      [0, w * 0.034, 1],
      [w * 0.13, w * 0.026, 0.75],
      [w * 0.23, w * 0.018, 0.45],
    ]) {
      c.strokeStyle = `rgba(255,255,255,${a})`;
      c.lineWidth = line;
      c.beginPath();
      c.arc(w / 2, y, r - d, Math.PI * 0.24 + d / w, Math.PI * 0.76 - d / w);
      c.stroke();
    }
    c.restore();
  },
  /** three of these in a row say: this way */
  arrow: (c, w, h) => {
    c.strokeStyle = '#fff';
    c.lineWidth = h * 0.24;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(w * 0.16, h * 0.24);
    c.lineTo(w * 0.5, h * 0.76);
    c.lineTo(w * 0.84, h * 0.24);
    c.stroke();
  },
  target: (c, w) => {
    c.strokeStyle = '#fff';
    c.lineCap = 'round';
    c.lineWidth = w * 0.05;
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.36, 0, 7);
    c.stroke();
    c.lineWidth = w * 0.025;
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.2, 0, 7);
    c.stroke();
    c.lineWidth = w * 0.055;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      c.beginPath();
      c.moveTo(w / 2 + Math.cos(a) * w * 0.28, w / 2 + Math.sin(a) * w * 0.28);
      c.lineTo(w / 2 + Math.cos(a) * w * 0.45, w / 2 + Math.sin(a) * w * 0.45);
      c.stroke();
    }
    radial(c, w / 2, w / 2, w * 0.1, [
      [0, '#fff'],
      [0.5, '#fff'],
      [1, 'rgba(255,255,255,0)'],
    ]);
  },
  /** a soap bubble with a film of colours */
  soap: (c, w) => {
    radial(c, w / 2, w / 2, w * 0.48, [
      [0, 'rgba(210,240,255,.12)'],
      [0.66, 'rgba(190,225,255,.26)'],
      [0.88, 'rgba(255,255,255,.75)'],
      [0.95, 'rgba(255,255,255,.95)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    const cols = ['255,120,190', '255,200,110', '150,255,190', '120,200,255', '190,140,255'];
    c.lineWidth = w * 0.07;
    cols.forEach((q, i) => {
      c.strokeStyle = `rgba(${q},.62)`;
      c.beginPath();
      c.arc(w / 2, w / 2, w * 0.375, (i / 5) * Math.PI * 2, ((i + 1.15) / 5) * Math.PI * 2);
      c.stroke();
    });
    c.fillStyle = '#fff';
    c.beginPath();
    c.ellipse(w * 0.34, w * 0.32, w * 0.1, w * 0.055, -0.7, 0, 7);
    c.fill();
    c.beginPath();
    c.arc(w * 0.66, w * 0.68, w * 0.035, 0, 7);
    c.fill();
  },
  /** one storey of a whirlwind */
  swirl: (c, w, h) => {
    c.save();
    c.translate(w / 2, h / 2);
    c.scale(1, h / w);
    const g = c.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 0.47);
    g.addColorStop(0, 'rgba(255,255,255,.16)');
    g.addColorStop(0.7, 'rgba(255,255,255,.3)');
    g.addColorStop(0.9, 'rgba(255,255,255,.72)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, w * 0.47, 0, 7);
    c.fill();
    c.lineCap = 'round';
    for (const [r, from, to, line] of [
      [0.43, 0.2, 2.3, 0.05],
      [0.41, 2.9, 4.4, 0.04],
      [0.3, 1.1, 3.2, 0.035],
      [0.31, 4.2, 5.9, 0.03],
      [0.18, 0.1, 2.6, 0.03],
    ]) {
      c.strokeStyle = 'rgba(255,255,255,.95)';
      c.lineWidth = w * line;
      c.beginPath();
      c.arc(0, 0, w * r, from, to);
      c.stroke();
    }
    c.restore();
  },
  drop: (c, w, h) => {
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(w / 2, h * 0.04);
    c.quadraticCurveTo(w * 0.94, h * 0.6, w * 0.86, h * 0.76);
    c.arc(w / 2, h * 0.76, w * 0.36, 0, Math.PI);
    c.quadraticCurveTo(w * 0.06, h * 0.6, w / 2, h * 0.04);
    c.fill();
  },
  /** a piece of yarn */
  // something bad: dark, with a white edge, so it shows on every sky and between all the stars
  orb: (c, w) => {
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.47, 0, 7);
    c.fill();
    const g = c.createRadialGradient(w * 0.5, w * 0.5, w * 0.08, w / 2, w / 2, w * 0.4);
    g.addColorStop(0, '#5b2a9c');
    g.addColorStop(0.62, '#2c0f5e');
    g.addColorStop(1, '#140530');
    c.fillStyle = g;
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.395, 0, 7);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)';
    c.lineCap = 'round';
    c.lineWidth = w * 0.045;
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.3, 3.5, 4.5);
    c.stroke();
  },
  thread: (c, w, h) => {
    c.strokeStyle = '#fff';
    c.lineWidth = w * 0.24;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(w * 0.5, h * 0.06);
    c.bezierCurveTo(w * 1.1, h * 0.3, w * -0.1, h * 0.6, w * 0.5, h * 0.94);
    c.stroke();
  },
  fog: (c, w) =>
    radial(c, w / 2, w / 2, w / 2, [
      [0, 'rgba(255,255,255,.5)'],
      [0.5, 'rgba(255,255,255,.2)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
};
function chunk(c: C, w: number, p: number[][]) {
  c.lineJoin = 'round';
  c.lineWidth = w * 0.12;
  c.strokeStyle = '#d8d8e6';
  c.fillStyle = '#ffffff';
  c.beginPath();
  p.forEach(([x, y]) => c.lineTo(x * w, y * w));
  c.closePath();
  c.stroke();
  c.fill();
}
function ball(c: C, x: number, y: number, r: number, light: string, mid: string, dark: string) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  g.addColorStop(0, light);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, dark);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}

const image = (url: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = no;
    im.src = url;
  });

/** a ready-made picture; if it is missing (no internet), the phone draws it itself */
export async function picture(key: string, draw: () => Promise<HTMLCanvasElement>): Promise<CanvasImageSource> {
  const hit = getImage(key);
  if (hit)
    try {
      return await image(hit);
    } catch {
      checkImage(hit, key, () => undefined);
    }
  const cv = await draw();
  putImage(key, cv.toDataURL('image/webp', 0.9));
  return cv;
}

/** turns a place on a sheet of `W` by `H` dots into a picture */
export const on =
  (W: number, H: number) =>
  (x: number, y: number, w: number, h: number, uw: number, uh: number, ax = 0.5, ay = 0.5): Pic => ({ u0: x / W, v0: y / H, u1: (x + w) / W, v1: (y + h) / H, w: uw, h: uh, ax, ay });

/** the free part of a sheet, filled row by row */
export function paper(c: C, W: number, H: number, from: number) {
  const pic = on(W, H);
  let x = 4;
  let y = from;
  let row = 0;
  const room = (w: number, h: number) => {
    if (x + w + 4 > W) {
      x = 4;
      y += row + 5;
      row = 0;
    }
    const at = [x, y] as const;
    x += w + 5;
    row = Math.max(row, h);
    return at;
  };
  return {
    /** a piece of another picture, `uw` wide in the sky */
    picture(im: CanvasImageSource, sx: number, sy: number, w: number, h: number, uw: number, ax = 0.5, ay = 0.5): Pic {
      const [px, py] = room(w, h);
      c.drawImage(im, sx, sy, w, h, px, py, w, h);
      return pic(px, py, w, h, uw, (uw * h) / w, ax, ay);
    },
    lights(): Record<LightName, Pic> {
      const l = {} as Record<LightName, Pic>;
      for (const n of (Object.keys(LIGHT) as LightName[]).sort((a, b) => LIGHT[b][1] - LIGHT[a][1])) {
        const [w, h, uw] = LIGHT[n];
        const [px, py] = room(w, h);
        c.save();
        c.translate(px, py);
        c.beginPath();
        c.rect(0, 0, w, h);
        c.clip();
        DRAW[n](c, w, h);
        c.restore();
        l[n] = pic(px, py, w, h, uw, (uw * h) / w);
      }
      // the beam is stretched to any length: only its middle row counts
      for (const n of ['beam', 'column'] as const) l[n].v0 = l[n].v1 = (l[n].v0 + l[n].v1) / 2;
      // … and of this one only the heart: it has no edge at all
      l.flat.u0 = l.flat.u1 = (l.flat.u0 + l.flat.u1) / 2;
      l.flat.v0 = l.flat.v1 = (l.flat.v0 + l.flat.v1) / 2;
      return l;
    },
    letters(all: string): Record<string, Pic> {
      const digits: Record<string, Pic> = {};
      c.font = '800 44px "Baloo 2", system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      for (const g of all) {
        const w = Math.ceil(c.measureText(g).width) + 12;
        const [px, py] = room(w, 52);
        c.lineWidth = 9;
        c.strokeStyle = '#3a1a6c';
        c.strokeText(g, px + w / 2, py + 28);
        c.fillStyle = '#fff';
        c.fillText(g, px + w / 2, py + 28);
        digits[g] = pic(px, py, w, 52, w / 2.8, 52 / 2.8);
      }
      return digits;
    },
    check(name: string) {
      if (import.meta.env.DEV && y + row > H) console.error(`${name}: the sheet is full`, y + row);
      return y + row;
    },
  };
}

type Unpackable = CanvasImageSource & TexImageSource;
/** Unpacked beside the game: handing it to the graphics chip then costs next to nothing, also in the middle of a flight. */
export async function unpacked(image: Unpackable): Promise<Unpackable> {
  if (!(image instanceof HTMLImageElement)) return image;
  try {
    return await createImageBitmap(await (await fetch(image.src)).blob(), { premultiplyAlpha: 'premultiply' });
  } catch {
    await image.decode().catch(() => undefined);
    return image;
  }
}
