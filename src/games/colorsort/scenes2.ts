/** Color Sort: the places of worlds 6 to 10 (see scene.ts). Calm in the middle, everything nice is around it. */
import { mulberry32 } from '../../core/util';
import { TAU, blob, box, cloud, counter, disc, down, plank, star, type C, type SceneRow } from './paint';

/** a filled path from points, round at the corners */
const poly = (c: C, color: string | CanvasGradient, ...p: [number, number][]) => {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of p) c.lineTo(x, y);
  c.closePath();
  c.fill();
};
const line = (c: C, color: string, width: number, draw: () => void) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.beginPath();
  draw();
  c.stroke();
};
const leaf = (c: C, x: number, y: number, len: number, wide: number, turn: number, a: string, vein: string) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = a;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(wide, -len * 0.25, wide * 0.8, -len * 0.8, 0, -len);
  c.bezierCurveTo(-wide * 0.8, -len * 0.8, -wide, -len * 0.25, 0, 0);
  c.fill();
  line(c, vein, Math.max(1, wide * 0.07), () => {
    c.moveTo(0, 0);
    c.lineTo(0, -len * 0.86);
    for (let k = 1; k < 5; k++) {
      const v = -len * 0.17 * k;
      c.moveTo(0, v);
      c.lineTo(wide * 0.5, v - len * 0.1);
      c.moveTo(0, v);
      c.lineTo(-wide * 0.5, v - len * 0.1);
    }
  });
  c.restore();
};
const bloom = (c: C, x: number, y: number, r: number, petal: string, heart = '#ffd65c', n = 6) => {
  for (let i = 0; i < n; i++) disc(c, x + Math.cos((i / n) * TAU) * r * 0.62, y + Math.sin((i / n) * TAU) * r * 0.62, r * 0.46, petal);
  disc(c, x, y, r * 0.38, heart);
};

/* ---------------- 6: a greenhouse full of flowers ---------------- */
export function greenhouse(c: C, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  c.fillStyle = down(c, 0, floor, '#bfeaf5', '#dcf7e6', '#f3fbd8');
  c.fillRect(0, 0, W, H);
  // trees outside
  const r = mulberry32(61);
  for (let i = 0; i < 9; i++) blob(c, (i / 8) * W, floor - H * 0.05 - r() * H * 0.08, W * 0.2, 'rgba(134,205,132,.75)', 'rgba(134,205,132,0)');
  blob(c, W * 0.5, H * 0.24, W * 0.7, 'rgba(255,255,240,.85)', 'rgba(255,255,240,0)');
  // sunbeams
  for (const [x, k] of [
    [0.12, 0.2],
    [0.42, 0.13],
    [0.7, 0.18],
  ])
    poly(c, 'rgba(255,255,225,.32)', [W * x, 0], [W * (x + k), 0], [W * (x + k - 0.34), floor], [W * (x - 0.34), floor]);
  // the glass house
  const roof = H * 0.17;
  for (const [col, lw, dy] of [
    ['rgba(52,110,90,.22)', 9, 3],
    ['#ffffff', 7, 0],
  ] as const)
    line(c, col, lw, () => {
      c.moveTo(-6, roof + dy);
      c.quadraticCurveTo(W / 2, -roof * 0.55 + dy, W + 6, roof + dy);
      c.moveTo(-6, roof * 1.7 + dy);
      c.lineTo(W + 6, roof * 1.7 + dy);
      for (let i = 1; i < 6; i++) {
        const x = (W * i) / 6;
        const u = i / 6;
        c.moveTo(x, roof - roof * 1.55 * 2 * u * (1 - u) + dy);
        c.lineTo(x, floor);
      }
    });
  c.fillStyle = 'rgba(255,255,255,.2)';
  for (let i = 0; i < 6; i += 2) c.fillRect((W * i) / 6 + 6, roof * 1.7 + 6, W / 6 - 12, floor - roof * 1.7);
  // hanging baskets
  [
    [0.13, 0.115, '#ff9cc0', '#ffd0e2'],
    [0.87, 0.13, '#c6a6ff', '#e6d6ff'],
  ].forEach(([u, v, p, q]) => {
    const x = Number(u) * W;
    const y = H * Number(v) + 34;
    const k = W * 0.075;
    line(c, '#b98a54', 2, () => {
      for (const s of [-1, 0, 1]) {
        c.moveTo(x, y - k * 2.2);
        c.lineTo(x + s * k * 0.86, y);
      }
    });
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) / 4;
      line(c, i % 2 ? '#5fae5a' : '#7ec76a', 3.4, () => {
        c.moveTo(x + a * k * 0.7, y);
        c.quadraticCurveTo(x + a * k * 1.7, y - k * 0.2, x + a * k * 1.55, y + k * (0.7 + ((i * 3) % 4) * 0.32));
      });
      bloom(c, x + a * k * 1.52, y + k * (0.7 + ((i * 3) % 4) * 0.32), k * 0.26, String(i % 2 ? p : q));
    }
    c.fillStyle = down(c, y, y + k, '#d99a5c', '#a4663a');
    c.beginPath();
    c.arc(x, y, k * 0.92, 0, Math.PI);
    c.fill();
    for (let i = 0; i < 5; i++) bloom(c, x + (i - 2) * k * 0.42, y - k * (0.12 + (i % 2) * 0.22), k * 0.34, String(i % 2 ? q : p));
  });
  // big leaves reach in from both sides
  c.globalAlpha = 0.92;
  for (const s of [0, 1])
    for (let i = 0; i < 5; i++) {
      const x = s ? W + 8 : -8;
      const y = H * (0.42 + i * 0.105);
      leaf(c, x, y, W * (0.13 + (i % 3) * 0.022), W * 0.042, (s ? -1 : 1) * (0.95 + (i % 2) * 0.55), ['#6dbb6a', '#4f9f62', '#8ccf74'][i % 3], 'rgba(255,255,255,.35)');
    }
  c.globalAlpha = 1;
  for (const row of rows)
    plank(c, row, w, {
      top: '#ffffff',
      a: '#e9f6e4',
      b: '#a9cfa0',
      line: 'rgba(46,102,66,.55)',
      edge: (g, x0, x1, y, h) => {
        // ivy along the edge
        const n = Math.round((x1 - x0) / (w * 0.36));
        for (let i = 0; i < n; i++) {
          const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
          const l = w * [0.26, 0.42, 0.2, 0.34][i % 4];
          g.fillStyle = ['#6dbb6a', '#4f9f62', '#8ccf74'][i % 3];
          g.beginPath();
          g.moveTo(x - w * 0.13, y + h * 0.7);
          g.quadraticCurveTo(x - w * 0.12, y + h + l * 0.7, x, y + h + l);
          g.quadraticCurveTo(x + w * 0.12, y + h + l * 0.7, x + w * 0.13, y + h * 0.7);
          g.fill();
          if (i % 5 === 2) bloom(g, x, y + h + w * 0.08, w * 0.13, '#ff9cc0');
        }
      },
    });
  // the potting table
  counter(c, W, H, floor, '#d9a066', '#9c6338', 'rgba(84,46,20,.5)');
  for (let x = 0; x < W; x += 46) {
    c.fillStyle = 'rgba(84,46,20,.14)';
    c.fillRect(x, floor + 3, 2, H - floor);
  }
  const pot = (x: number, k: number, p: string) => {
    for (const [dx, dy] of [
      [-0.6, -1.5],
      [0, -2],
      [0.6, -1.4],
    ]) {
      line(c, '#5fae5a', 3, () => {
        c.moveTo(x, floor - k);
        c.quadraticCurveTo(x + dx * k * 0.4, floor + dy * k * 0.8, x + dx * k, floor + dy * k);
      });
      // tulips
      c.fillStyle = p;
      c.beginPath();
      c.ellipse(x + dx * k, floor + dy * k - k * 0.24, k * 0.3, k * 0.42, 0, 0, TAU);
      c.fill();
      poly(c, 'rgba(255,255,255,.32)', [x + dx * k - k * 0.08, floor + dy * k - k * 0.6], [x + dx * k + k * 0.08, floor + dy * k - k * 0.6], [x + dx * k, floor + dy * k + k * 0.1]);
    }
    poly(c, down(c, floor - k, floor + 4, '#e88a5c', '#b9582f'), [x - k * 0.72, floor - k], [x + k * 0.72, floor - k], [x + k * 0.52, floor + 5], [x - k * 0.52, floor + 5]);
    box(c, x - k * 0.82, floor - k * 1.12, k * 1.64, k * 0.32, 3, '#f09c6c');
  };
  pot(W * 0.075, 20, '#ff7fa8');
  pot(W * 0.93, 17, '#ffc93c');
}

/* ---------------- 7: a little café ---------------- */
export function cocoaCafe(c: C, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  c.fillStyle = down(c, 0, floor, '#fff0d8', '#ffe2bf', '#f9cfa0');
  c.fillRect(0, 0, W, H);
  // wallpaper with little beans, panels below
  const bean = (x: number, y: number, k: number, turn: number, a: string, b: string) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.fillStyle = a;
    c.beginPath();
    c.ellipse(0, 0, k * 0.66, k, 0, 0, TAU);
    c.fill();
    line(c, b, k * 0.2, () => {
      c.moveTo(0, -k * 0.8);
      c.quadraticCurveTo(k * 0.35, 0, 0, k * 0.8);
    });
    c.restore();
  };
  for (let y = 0, q = 0; y < floor * 0.62; y += 34, q++) for (let x = (q % 2) * 26; x < W; x += 52) bean(x, y, 6, 0.6, 'rgba(190,120,64,.15)', 'rgba(255,240,216,.8)');
  const rail = floor * 0.64;
  c.fillStyle = down(c, rail, floor, '#c98a5c', '#b0714a');
  c.fillRect(0, rail, W, floor - rail);
  for (let x = 6; x < W; x += 62) {
    box(c, x, rail + 16, 50, floor - rail - 26, 5, 'rgba(94,48,26,.16)');
    box(c, x + 3, rail + 19, 44, floor - rail - 32, 4, 'rgba(255,226,190,.13)');
  }
  c.fillStyle = '#e8b27e';
  c.fillRect(0, rail - 5, W, 10);
  c.fillStyle = 'rgba(94,48,26,.28)';
  c.fillRect(0, rail + 5, W, 4);
  blob(c, W / 2, H * 0.3, W * 0.75, 'rgba(255,252,240,.7)', 'rgba(255,252,240,0)');
  // a blackboard with today's cup
  const bw = Math.min(W * 0.24, 108);
  const bh = bw * 1.16;
  const by = H * 0.2;
  box(c, W * 0.03, by, bw, bh, 7, '#a5683c');
  box(c, W * 0.03 + 6, by + 6, bw - 12, bh - 12, 4, '#38463f');
  const cx = W * 0.03 + bw / 2;
  line(c, 'rgba(255,255,255,.82)', 2.2, () => {
    c.moveTo(cx - bw * 0.2, by + bh * 0.5);
    c.lineTo(cx - bw * 0.15, by + bh * 0.72);
    c.lineTo(cx + bw * 0.13, by + bh * 0.72);
    c.lineTo(cx + bw * 0.18, by + bh * 0.5);
    c.closePath();
    c.moveTo(cx + bw * 0.19, by + bh * 0.54);
    c.arc(cx + bw * 0.2, by + bh * 0.6, bw * 0.065, -1.4, 1.6);
    for (const dx of [-0.08, 0.06]) {
      c.moveTo(cx + bw * dx, by + bh * 0.42);
      c.quadraticCurveTo(cx + bw * (dx + 0.07), by + bh * 0.35, cx + bw * dx, by + bh * 0.27);
    }
    c.moveTo(cx - bw * 0.26, by + bh * 0.83);
    c.lineTo(cx + bw * 0.26, by + bh * 0.83);
  });
  // a window in the evening sun
  const wx = W * 0.97 - bw;
  box(c, wx, by - 4, bw, bh + 8, 8, '#fff7ea');
  c.fillStyle = down(c, by, by + bh, '#ffc48f', '#ffe6b8', '#ffd3a0');
  c.fillRect(wx + 7, by + 3, bw - 14, bh - 6);
  disc(c, wx + bw * 0.6, by + bh * 0.56, bw * 0.15, '#fff6d0');
  c.fillStyle = 'rgba(214,120,90,.55)';
  for (const [dx, q, h] of [
    [0.08, 0.2, 0.26],
    [0.29, 0.2, 0.4],
    [0.52, 0.17, 0.22],
    [0.72, 0.2, 0.34],
  ])
    c.fillRect(wx + bw * dx, by + bh * (1 - h) - 3, bw * q, bh * h);
  c.fillStyle = '#fff7ea';
  c.fillRect(wx + bw / 2 - 2.5, by, 5, bh);
  c.fillRect(wx, by + bh * 0.46, bw, 5);
  // lamps
  for (const [u, l] of [
    [0.2, 0.11],
    [0.5, 0.07],
    [0.8, 0.12],
  ]) {
    const x = W * u;
    const y = H * l + 22;
    line(c, '#5e3a28', 2.4, () => {
      c.moveTo(x, 0);
      c.lineTo(x, y);
    });
    blob(c, x, y + 18, W * 0.2, 'rgba(255,224,140,.7)', 'rgba(255,224,140,0)');
    c.fillStyle = down(c, y - 6, y + 18, '#e8704f', '#b94a35');
    c.beginPath();
    c.moveTo(x - 9, y - 5);
    c.quadraticCurveTo(x - 27, y + 2, x - 29, y + 17);
    c.lineTo(x + 29, y + 17);
    c.quadraticCurveTo(x + 27, y + 2, x + 9, y - 5);
    c.fill();
    disc(c, x, y + 19, 7.5, '#fff6cf');
  }
  for (const row of rows)
    plank(c, row, w, {
      top: '#e9b384',
      a: '#b87746',
      b: '#7f4b2a',
      line: 'rgba(58,26,14,.75)',
      edge: (g, x0, x1, y, h) => {
        // cups hang from little hooks
        const n = Math.max(3, Math.round((x1 - x0) / (w * 1.5)));
        for (let i = 0; i < n; i++) {
          const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
          const k = w * 0.17;
          g.strokeStyle = ['#ff9c8a', '#8fd3c4', '#ffd27a', '#c9b0f2'][i % 4];
          g.lineWidth = Math.max(1.6, k * 0.32);
          g.beginPath();
          g.arc(x - k * 0.1, y + h + k * 0.9, k * 0.5, 0, TAU);
          g.stroke();
          box(g, x + k * 0.25, y + h + k * 0.35, k * 1.5, k * 1.2, k * 0.34, g.strokeStyle as string);
        }
      },
    });
  counter(c, W, H, floor, '#8f5434', '#54301e', 'rgba(40,16,8,.6)');
  const r = mulberry32(17);
  for (let i = 0; i < 16; i++) bean(r() * W, floor + 18 + r() * Math.max(10, H - floor - 24), 6 + r() * 2, r() * 6, '#4a2716', '#7d4a2c');
  // two hot cups with cream
  const cup = (x: number, k: number, col: string) => {
    box(c, x - k * 1.1, floor - 4, k * 2.2, 6, 3, '#fff7ea');
    line(c, col, k * 0.24, () => c.arc(x + k * 0.82, floor - k * 0.72, k * 0.34, -1.4, 1.6));
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - k * 0.82, floor - k * 1.3);
    c.lineTo(x + k * 0.82, floor - k * 1.3);
    c.quadraticCurveTo(x + k * 0.8, floor - 3, x, floor - 3);
    c.quadraticCurveTo(x - k * 0.8, floor - 3, x - k * 0.82, floor - k * 1.3);
    c.fill();
    for (const [dx, dy, q] of [
      [-0.42, -1.36, 0.36],
      [0.4, -1.36, 0.36],
      [0, -1.62, 0.42],
    ])
      disc(c, x + dx * k, floor + dy * k, q * k, '#fffaf0');
    for (const s of [-0.3, 0.3])
      line(c, 'rgba(255,255,255,.55)', 3, () => {
        c.moveTo(x + s * k, floor - k * 2.3);
        c.bezierCurveTo(x + s * k + 8, floor - k * 2.8, x + s * k - 8, floor - k * 3.3, x + s * k, floor - k * 3.8);
      });
  };
  cup(W * 0.085, 17, '#ff9c8a');
  cup(W * 0.92, 15, '#8fd3c4');
}

/* ---------------- 8: a village in the snow ---------------- */
export function snowVillage(c: C, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  c.fillStyle = down(c, 0, floor, '#2c4a94', '#5f86cf', '#b4cdf2', '#f2dcea');
  c.fillRect(0, 0, W, H);
  // northern lights
  for (const [y, a, col] of [
    [0.16, 0.07, 'rgba(130,255,214,'],
    [0.23, 0.05, 'rgba(170,190,255,'],
    [0.3, 0.045, 'rgba(255,170,226,'],
  ] as const) {
    const g = c.createLinearGradient(0, H * (y - 0.1), 0, H * (y + 0.08));
    g.addColorStop(0, `${col}0)`);
    g.addColorStop(0.75, `${col}.42)`);
    g.addColorStop(1, `${col}0)`);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, H * y);
    c.bezierCurveTo(W * 0.3, H * (y - a * 1.6), W * 0.6, H * (y + a), W, H * (y - a * 0.7));
    c.lineTo(W, H * (y - 0.12));
    c.bezierCurveTo(W * 0.6, H * (y - 0.03), W * 0.3, H * (y - 0.17), 0, H * (y - 0.11));
    c.fill();
  }
  const r = mulberry32(88);
  for (let i = 0; i < 46; i++) disc(c, r() * W, r() * H * 0.34, 0.6 + r() * 1.1, 'rgba(255,255,255,.85)');
  blob(c, W * 0.84, H * 0.12, W * 0.24, 'rgba(255,250,220,.75)', 'rgba(255,250,220,0)');
  disc(c, W * 0.84, H * 0.12, W * 0.055, '#fffbe6');
  // hills, firs and houses with a light on
  const hill = (y: number, a: string, b: string, k: number) => {
    c.fillStyle = down(c, y - H * 0.05, floor, a, b);
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(W * 0.25, y - H * 0.06 * k, W * 0.45, y + H * 0.035 * k, W * 0.65, y - H * 0.02 * k);
    c.bezierCurveTo(W * 0.82, y - H * 0.055 * k, W * 0.92, y, W, y - H * 0.03 * k);
    c.lineTo(W, floor + 4);
    c.lineTo(0, floor + 4);
    c.fill();
  };
  const fir = (x: number, y: number, k: number, col: string) => {
    for (let i = 0; i < 3; i++) {
      const t = y - k * (0.5 + i * 0.62);
      poly(c, col, [x - k * (0.72 - i * 0.18), t + k * 0.5], [x, t - k * 0.62], [x + k * (0.72 - i * 0.18), t + k * 0.5]);
      poly(
        c,
        'rgba(255,255,255,.88)',
        [x - k * (0.3 - i * 0.06), t - k * 0.13],
        [x, t - k * 0.62],
        [x + k * (0.3 - i * 0.06), t - k * 0.13],
        [x + k * 0.08, t - k * 0.03],
        [x - k * 0.1, t - k * 0.04],
      );
    }
  };
  const house = (x: number, y: number, k: number, col: string) => {
    blob(c, x, y - k * 0.4, k * 1.9, 'rgba(255,214,130,.5)', 'rgba(255,214,130,0)');
    box(c, x - k * 0.7, y - k, k * 1.4, k * 1.05, 2, col);
    box(c, x + k * 0.26, y - k * 2, k * 0.26, k * 0.6, 1, '#8a5a52');
    poly(c, '#ffffff', [x - k * 0.98, y - k * 0.9], [x, y - k * 1.92], [x + k * 0.98, y - k * 0.9], [x + k * 0.8, y - k * 0.78], [x, y - k * 1.5], [x - k * 0.8, y - k * 0.78]);
    poly(c, '#f6faff', [x - k * 0.95, y - k * 0.88], [x, y - k * 1.9], [x + k * 0.95, y - k * 0.88]);
    box(c, x - k * 0.44, y - k * 0.7, k * 0.34, k * 0.38, 2, '#ffe08a');
    box(c, x + k * 0.12, y - k * 0.7, k * 0.34, k * 0.72, 3, '#ffcf6a');
  };
  c.globalAlpha = 0.9;
  hill(floor * 0.6, '#9db9ea', '#c4d6f6', 1);
  for (const [u, k] of [
    [0.05, 26],
    [0.14, 19],
    [0.9, 24],
    [0.98, 30],
  ])
    fir(W * u, floor * 0.62, k, '#4f79b4');
  house(W * 0.24, floor * 0.63, 17, '#e88f8a');
  house(W * 0.78, floor * 0.61, 19, '#8f9fe0');
  hill(floor * 0.77, '#dfeafd', '#f4f8ff', -1);
  house(W * 0.09, floor * 0.84, 25, '#f0a878');
  fir(W * 0.95, floor * 0.86, 34, '#3f6aa8');
  c.globalAlpha = 1;
  for (let i = 0; i < 80; i++) {
    c.globalAlpha = 0.4 + r() * 0.5;
    disc(c, r() * W, r() * floor, 1 + r() * 2.1, '#fff');
  }
  c.globalAlpha = 1;
  for (const row of rows)
    plank(c, row, w, {
      top: '#ffffff',
      a: '#d3e9ff',
      b: '#8fb9ea',
      line: 'rgba(40,78,150,.55)',
      edge: (g, x0, x1, y, h) => {
        // icicles
        const n = Math.round((x1 - x0) / (w * 0.3));
        const d = (x1 - x0 - w * 0.3) / n;
        for (let i = 0; i < n; i++) {
          const x = x0 + w * 0.15 + i * d;
          poly(g, 'rgba(196,228,255,.95)', [x, y + h * 0.8], [x + d, y + h * 0.8], [x + d * 0.5, y + h + w * [0.34, 0.18, 0.46, 0.24, 0.12][i % 5]]);
          poly(g, 'rgba(255,255,255,.85)', [x + d * 0.24, y + h * 0.8], [x + d * 0.5, y + h * 0.8], [x + d * 0.46, y + h + w * [0.2, 0.1, 0.28, 0.12, 0.05][i % 5]]);
        }
      },
    });
  // a thick blanket of snow
  c.fillStyle = down(c, floor - 12, H, '#ffffff', '#dceafc', '#b3cdf0');
  c.beginPath();
  c.moveTo(0, floor - 4);
  c.bezierCurveTo(W * 0.2, floor - 16, W * 0.4, floor + 8, W * 0.62, floor - 4);
  c.bezierCurveTo(W * 0.8, floor - 14, W * 0.92, floor + 4, W, floor - 8);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.fill();
  for (let i = 0; i < W / 7; i++) disc(c, r() * W, floor + 8 + r() * (H - floor), 0.8 + r() * 1.1, i % 3 ? '#fff' : 'rgba(110,150,220,.4)');
  // a snowman with a scarf
  const sx = W * 0.92;
  disc(c, sx, floor - 6, 17, '#ffffff');
  disc(c, sx, floor - 30, 12, '#ffffff');
  box(c, sx - 11, floor - 23, 22, 6, 3, '#f0566e');
  box(c, sx + 3, floor - 21, 6, 15, 3, '#f0566e');
  for (const s of [-1, 1]) disc(c, sx + s * 4, floor - 33, 1.7, '#2f3350');
  poly(c, '#ff9a3c', [sx, floor - 31], [sx - 10, floor - 28], [sx, floor - 27.4]);
  box(c, sx - 10, floor - 43, 20, 4, 2, '#3f4a86');
  box(c, sx - 7, floor - 56, 14, 14, 2, '#3f4a86');
}

/* ---------------- 9: a night full of lanterns ---------------- */
export function lanternNight(c: C, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  c.fillStyle = down(c, 0, floor, '#241447', '#5a2263', '#b8435f', '#ff9a5f');
  c.fillRect(0, 0, W, H);
  const r = mulberry32(94);
  for (let i = 0; i < 54; i++) disc(c, r() * W, r() * H * 0.42, 0.5 + r() * 1.2, i % 5 ? 'rgba(255,255,255,.8)' : '#ffe39a');
  // the moon behind the pagodas
  const mr = W * 0.24;
  blob(c, W * 0.5, H * 0.34, mr * 2.1, 'rgba(255,214,150,.55)', 'rgba(255,214,150,0)');
  disc(c, W * 0.5, H * 0.34, mr, '#ffe6b4');
  for (const [dx, dy, q] of [
    [-0.35, -0.2, 0.2],
    [0.3, 0.25, 0.26],
    [0.1, -0.45, 0.13],
  ])
    disc(c, W * 0.5 + dx * mr, H * 0.34 + dy * mr, q * mr, 'rgba(240,180,120,.32)');
  const pagoda = (x: number, base: number, k: number, floors: number, col: string, glow: string) => {
    for (let i = 0; i < floors; i++) {
      const y = base - i * k * 0.95;
      const q = k * (1 - i * 0.13);
      box(c, x - q * 0.62, y - k * 0.95, q * 1.24, k * 0.97, 0, col);
      for (const s of [-0.32, 0, 0.32]) box(c, x + s * q - q * 0.08, y - k * 0.6, q * 0.16, k * 0.36, 2, glow);
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x - q * 1.14, y - k * 0.98);
      c.quadraticCurveTo(x - q * 0.62, y - k * 0.98, x - q * 0.42, y - k * 1.3);
      c.lineTo(x + q * 0.42, y - k * 1.3);
      c.quadraticCurveTo(x + q * 0.62, y - k * 0.98, x + q * 1.14, y - k * 0.98);
      c.quadraticCurveTo(x, y - k * 0.8, x - q * 1.14, y - k * 0.98);
      c.fill();
    }
    line(c, col, 3, () => {
      c.moveTo(x, base - floors * k * 0.95 - k * 0.2);
      c.lineTo(x, base - floors * k * 0.95 - k * 0.95);
    });
  };
  const land = floor * 0.8;
  c.globalAlpha = 0.75;
  pagoda(W * 0.13, land, W * 0.09, 4, '#5c2150', 'rgba(255,206,120,.9)');
  pagoda(W * 0.88, land, W * 0.1, 3, '#5c2150', 'rgba(255,206,120,.9)');
  c.globalAlpha = 1;
  for (let i = 0; i < 12; i++) disc(c, (i / 11) * W, land + 10, W * (0.05 + (i % 3) * 0.012), '#4a1a48');
  c.fillStyle = '#4a1a48';
  c.fillRect(0, land + 8, W, floor - land);
  // the river with the lights of the festival
  c.fillStyle = down(c, land + 24, floor, '#6a2a62', '#a83f62', '#e8785a');
  c.fillRect(0, land + 26, W, floor - land);
  for (let i = 0; i < 26; i++) box(c, r() * W, land + 32 + r() * (floor - land - 34), 12 + r() * 26, 2.2, 1, ['rgba(255,220,150,.6)', 'rgba(255,160,120,.5)', 'rgba(255,255,255,.26)'][i % 3]);
  // lanterns
  const lantern = (x: number, y: number, k: number, a: string, b: string, long = true) => {
    blob(c, x, y, k * 3, 'rgba(255,190,100,.55)', 'rgba(255,190,100,0)');
    box(c, x - k * 0.42, y - k * 0.98, k * 0.84, k * 0.22, 2, '#e8b64a');
    c.fillStyle = down(c, y - k * 0.8, y + k * 0.8, a, b, a);
    c.beginPath();
    c.ellipse(x, y, k, k * 0.8, 0, 0, TAU);
    c.fill();
    line(c, 'rgba(255,240,190,.5)', 1.3, () => {
      for (const q of [0.35, 0.72]) c.ellipse(x, y, k * q, k * 0.8, 0, 0, TAU);
    });
    box(c, x - k * 0.42, y + k * 0.76, k * 0.84, k * 0.2, 2, '#e8b64a');
    if (long)
      line(c, '#ffcf6a', 2, () => {
        for (const s of [-0.2, 0, 0.2]) {
          c.moveTo(x + s * k, y + k * 0.96);
          c.lineTo(x + s * k * 1.4, y + k * 1.7);
        }
      });
  };
  line(c, 'rgba(255,214,150,.8)', 1.8, () => {
    c.moveTo(0, 12);
    c.quadraticCurveTo(W / 2, 70, W, 12);
  });
  const n = Math.max(5, Math.round(W / 74));
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const y = 12 + 116 * u * (1 - u);
    lantern(u * W, y + 20, 15, ['#ff5a4c', '#ffb43c', '#ff7fa0'][i % 3], ['#ffb27a', '#ffe59a', '#ffc6d0'][i % 3]);
  }
  c.globalAlpha = 0.9;
  for (const [u, v, k] of [
    [0.06, 0.4, 11],
    [0.17, 0.3, 7.5],
    [0.93, 0.36, 12],
    [0.84, 0.27, 7],
    [0.03, 0.58, 8.5],
    [0.97, 0.56, 9],
  ])
    lantern(W * u, H * v, k, '#ff8a4c', '#ffe08a', false);
  c.globalAlpha = 1;
  for (const row of rows)
    plank(c, row, w, {
      top: '#ff8a72',
      a: '#c92f3f',
      b: '#86172f',
      line: 'rgba(60,8,24,.8)',
      edge: (g, x0, x1, y, h) => {
        box(g, x0 + w * 0.1, y + h - w * 0.04, x1 - x0 - w * 0.2, w * 0.1, w * 0.04, '#f0bf52');
        // golden tassels
        for (const x of [x0 + w * 0.3, (x0 + x1) / 2, x1 - w * 0.3]) {
          disc(g, x, y + h + w * 0.12, w * 0.09, '#f7cf6a');
          g.strokeStyle = '#ffcf6a';
          g.lineWidth = Math.max(1, w * 0.035);
          g.beginPath();
          for (const s of [-0.08, -0.03, 0.03, 0.08]) {
            g.moveTo(x + s * w * 0.6, y + h + w * 0.18);
            g.lineTo(x + s * w, y + h + w * 0.48);
          }
          g.stroke();
        }
      },
    });
  counter(c, W, H, floor, '#8a2340', '#4c0f2c', 'rgba(255,200,110,.55)');
  c.fillStyle = 'rgba(247,207,106,.75)';
  for (let x = 8; x < W; x += 34) {
    c.fillRect(x, floor + 12, 20, 2.4);
    c.fillRect(x, floor + 12, 2.4, 12);
    c.fillRect(x + 17.6, floor + 12, 2.4, 12);
    c.fillRect(x + 6, floor + 18, 8, 2.4);
  }
  // water lilies at both ends
  for (const [u, k] of [
    [0.08, 17],
    [0.93, 14],
  ]) {
    const x = W * u;
    for (const [q, col] of [
      [1, '#ff8fb8'],
      [0.66, '#ffc3d8'],
    ] as const)
      for (let i = 0; i < 5; i++) leaf(c, x, floor + 2, k * 1.5 * q, k * 0.42 * q, (i - 2) * 0.55, col, 'rgba(255,255,255,.35)');
    disc(c, x, floor - 2, k * 0.24, '#ffe08a');
  }
}

/* ---------------- 10: the palace above the clouds ---------------- */
export function cloudPalace(c: C, W: number, H: number, rows: SceneRow[], w: number, floor: number) {
  c.fillStyle = down(c, 0, floor, '#7f8df0', '#b9a6f6', '#ffc4dc', '#ffe9b8');
  c.fillRect(0, 0, W, H);
  // rays of the rising sun
  const sx = W * 0.5;
  const sy = floor * 0.78;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, floor);
  c.clip();
  for (let i = 0; i < 18; i++) {
    const a = Math.PI + (i / 17) * Math.PI;
    poly(
      c,
      i % 2 ? 'rgba(255,250,214,.2)' : 'rgba(255,250,214,.07)',
      [sx, sy],
      [sx + Math.cos(a - 0.075) * H, sy + Math.sin(a - 0.075) * H],
      [sx + Math.cos(a + 0.075) * H, sy + Math.sin(a + 0.075) * H],
    );
  }
  c.restore();
  blob(c, sx, sy, W * 0.85, 'rgba(255,248,214,.85)', 'rgba(255,248,214,0)');
  const r = mulberry32(100);
  for (let i = 0; i < 30; i++) star(c, r() * W, r() * H * 0.3, 1.4 + r() * 2.6, 'rgba(255,255,255,.85)', r() * 2);
  // towers left and right
  const tower = (x: number, base: number, k: number, h: number, roof: string) => {
    c.fillStyle = c.createLinearGradient(x - k, 0, x + k, 0);
    (c.fillStyle as CanvasGradient).addColorStop(0, '#fffaf0');
    (c.fillStyle as CanvasGradient).addColorStop(1, '#e3cdf0');
    c.fillRect(x - k * 0.6, base - h, k * 1.2, h);
    box(c, x - k * 0.76, base - h - k * 0.12, k * 1.52, k * 0.26, 3, '#f7cf6a');
    // an onion roof with a star
    c.fillStyle = down(c, base - h - k * 1.9, base - h, '#ffffff', roof);
    c.beginPath();
    c.moveTo(x - k * 0.66, base - h - k * 0.1);
    c.bezierCurveTo(x - k * 1.15, base - h - k * 0.9, x - k * 0.3, base - h - k * 1.1, x, base - h - k * 1.8);
    c.bezierCurveTo(x + k * 0.3, base - h - k * 1.1, x + k * 1.15, base - h - k * 0.9, x + k * 0.66, base - h - k * 0.1);
    c.fill();
    star(c, x, base - h - k * 1.98, k * 0.3, '#ffd65c');
    for (let y = base - h + k * 0.7; y < base - k; y += k * 1.35) {
      c.fillStyle = '#8f7be0';
      c.beginPath();
      c.arc(x, y, k * 0.22, Math.PI, TAU);
      c.rect(x - k * 0.22, y, k * 0.44, k * 0.4);
      c.fill();
    }
  };
  const base = floor * 0.93;
  c.globalAlpha = 0.95;
  tower(W * 0.045, base, W * 0.075, floor * 0.5, '#ff9cc4');
  tower(W * 0.17, base, W * 0.05, floor * 0.28, '#8fc6ff');
  tower(W * 0.96, base, W * 0.08, floor * 0.56, '#a58cf5');
  tower(W * 0.83, base, W * 0.05, floor * 0.3, '#ffc27a');
  c.globalAlpha = 1;
  // a small rainbow from tower to tower
  c.globalAlpha = 0.42;
  ['#ff9db0', '#ffd08f', '#fff0a4', '#b9efc4', '#a9d4ff', '#d0bcff'].forEach((k, i) =>
    line(c, k, W * 0.016, () => c.ellipse(W / 2, floor * 0.6, W * (0.37 - i * 0.016), floor * (0.42 - i * 0.012), 0, Math.PI, TAU)),
  );
  c.globalAlpha = 1;
  for (const [u, v, k, a] of [
    [0.12, 0.7, 0.1, 0.95],
    [0.9, 0.66, 0.11, 0.95],
    [0.02, 0.9, 0.12, 1],
    [0.32, 0.94, 0.1, 0.9],
    [0.66, 0.95, 0.11, 0.9],
    [0.98, 0.9, 0.13, 1],
    [0.24, 0.2, 0.06, 0.75],
    [0.78, 0.15, 0.07, 0.75],
  ])
    cloud(c, W * u, floor * v, W * k, `rgba(255,255,255,${a})`);
  for (const row of rows)
    plank(c, row, w, {
      top: '#ffffff',
      a: '#fbeefb',
      b: '#cdb4ea',
      line: 'rgba(110,76,170,.55)',
      edge: (g, x0, x1, y, h) => {
        box(g, x0 + w * 0.06, y + h - w * 0.05, x1 - x0 - w * 0.12, w * 0.1, w * 0.05, '#f7cf6a');
        // pearls on a golden thread
        const n = Math.round((x1 - x0) / (w * 1.1));
        const d = (x1 - x0 - w * 0.4) / n;
        g.strokeStyle = '#f0c04a';
        g.lineWidth = Math.max(1, w * 0.035);
        g.beginPath();
        for (let i = 0; i < n; i++) {
          const x = x0 + w * 0.2 + i * d;
          g.moveTo(x, y + h);
          g.quadraticCurveTo(x + d / 2, y + h + w * 0.5, x + d, y + h);
        }
        g.stroke();
        for (let i = 0; i < n; i++) disc(g, x0 + w * 0.2 + (i + 0.5) * d, y + h + w * 0.27, w * 0.085, i % 2 ? '#ffffff' : '#ffd9ea');
      },
    });
  // a floor of clouds
  c.fillStyle = down(c, floor - 10, H, '#ffffff', '#f4e4ff', '#d4bdf4');
  c.fillRect(0, floor + 2, W, H - floor);
  c.fillStyle = '#ffffff';
  c.beginPath();
  for (let x = -10, i = 0; x < W + 30; x += 30, i++) {
    c.moveTo(x + 40, floor + 8);
    c.arc(x, floor + 8, 16 + (i % 3) * 5, 0, TAU);
  }
  c.fill();
  for (let i = 0; i < 9; i++) star(c, r() * W, floor + 26 + r() * Math.max(8, H - floor - 36), 4 + r() * 4, ['#ffd65c', '#ff9cc4', '#a58cf5'][i % 3], r() * 2);
}
