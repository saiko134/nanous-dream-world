/** World 5 · Nanou's Collection — 20 extra pictures (large, rich, glamorous). */
import type { Picture } from '../types';
import { sprite } from './sprite';
import { MASTERPIECES } from './master';
import { Pix, all, and, or, not, above, below, leftOf, rightOf, circle, ellipse, rect, poly, line, heart, star, type P } from '../pixel';

const ring = (cx: number, cy: number, r0: number, r1: number): P => and(circle(cx, cy, r1), not(circle(cx, cy, r0)));

function eiffelSunset() {
  const p = new Pix(22, 24);
  const sky = ['#5b4aa6', '#7a58b4', '#a465b4', '#d475a8', '#f08aa0', '#ffa98e', '#ffc98a'];
  p.bands(0, 20.5, sky, all);
  const sun = circle(11, 16, 4.4);
  p.fill('#ffe39a', sun);
  p.fill('#fff6dc', circle(11, 16, 2.6));
  const T = '#3a1f3d';
  p.fill(
    T,
    poly([
      [10.5, 0.6],
      [11.5, 0.6],
      [12.3, 8],
      [14.4, 14.6],
      [17.6, 21],
      [14.6, 21],
      [12.6, 17],
      [9.4, 17],
      [7.4, 21],
      [4.4, 21],
      [7.6, 14.6],
      [9.7, 8],
    ]),
  );
  // the arch between the legs shows the sun again
  const arch = and(ellipse(11, 21.6, 2.9, 4.4), below(17.2));
  p.bands(0, 20.5, sky, arch);
  p.fill('#ffe39a', and(arch, sun));
  p.fill('#5d2f5a', or(rect(8.2, 8, 13.8, 8.9), rect(6.6, 14.6, 15.4, 15.6)));
  p.dots('#ffd84a', [
    [11, 3],
    [11, 6],
    [10, 11],
    [12, 11],
    [9, 13],
    [13, 13],
    [8, 18],
    [14, 18],
  ]);
  p.fill('#2a1a3d', rect(0, 21, 22, 24));
  p.fill('#4a2a55', rect(0, 20.6, 22, 21.4));
  p.fill('#5aa9ff', and(rect(0, 22.4, 22, 23), (x) => Math.floor(x) % 3 !== 0));
  p.dots('#fff6dc', [
    [2, 2],
    [18, 1],
    [15, 4],
    [4, 6],
  ]);
  return p.done('Eiffel Sunset');
}

function goldenMirror() {
  const p = new Pix(20, 25);
  const frame = and(ellipse(10, 13, 8.4, 10.4), not(ellipse(10, 13.2, 6.5, 8.5)));
  p.fill('#ffc44d', frame);
  p.edge('#b8821c', all, ['#ffc44d']);
  p.bands(4.5, 22, ['#e6dcff', '#d9c8ff', '#f3c9e6', '#ffd1e1', '#ffc0d6'], ellipse(10, 13.2, 6.5, 8.5));
  p.fill('#ffffff', and(ellipse(10, 13.2, 6.5, 8.5), or(line(5.5, 10, 8.5, 6.4, 0.9), line(6, 13, 10.4, 7.6, 0.8))));
  p.fill('#ffc44d', or(heart(10, 1.6, 1.9), circle(10, 24, 1.2), circle(1.4, 13, 1.1), circle(18.6, 13, 1.1)));
  p.fill('#f0466b', or(circle(10, 1.8, 0.7), circle(10, 3.2, 0.6)));
  p.fill('#5aa9ff', or(circle(3.2, 7, 0.6), circle(16.8, 7, 0.6), circle(3.2, 19, 0.6), circle(16.8, 19, 0.6)));
  return p.done('Golden Mirror');
}

function handbag() {
  const p = new Pix(22, 21);
  const chain = and(ring(11, 8.6, 6.1, 7.2), above(8.4));
  p.fill('#ffc44d', and(chain, (x, y) => (Math.floor(x) + Math.floor(y)) % 2 === 0));
  p.fill('#b8821c', and(chain, (x, y) => (Math.floor(x) + Math.floor(y)) % 2 === 1));
  const body = poly([
    [3, 8],
    [19, 8],
    [20.6, 19.4],
    [1.4, 19.4],
  ]);
  p.fill('#ff8fb8', body);
  p.recolor('#ff8fb8', '#e2578f', and(body, (x, y) => Math.floor(x + y) % 4 === 0 || Math.floor(x - y + 40) % 4 === 0));
  p.recolor(['#ff8fb8', '#e2578f'], '#c2306a', and(body, rightOf(18.4)));
  p.recolor(['#ff8fb8', '#e2578f'], '#ffb3cf', and(body, leftOf(3.8), above(16)));
  const flap = poly([
    [2.8, 8],
    [19.2, 8],
    [18.6, 12],
    [11, 14.4],
    [3.4, 12],
  ]);
  p.fill('#f2579a', flap);
  p.recolor('#f2579a', '#c2306a', and(flap, below(12.4)));
  p.fill('#ffc44d', circle(11, 13.4, 1.6));
  p.fill('#fff3a8', circle(10.6, 13, 0.6));
  p.fill('#8c1f3d', rect(1.4, 19.4, 20.6, 20.2));
  return p.done('Designer Handbag');
}

const lipstick = () =>
  sprite(
    'Red Lipstick',
    [
      'qqqqqqq',
      'qpqqqrr',
      'pppqrrr',
      'qpqqrrr',
      'qqqrrpr',
      'qqqrprr',
      'qqqrprr',
      'qqqrprr',
      'qqqrprr',
      'qqqrprr',
      'qqqRRRR',
      'qqzzzzz',
      'qqZzlzz',
      'qqzzzzz',
      'qkkkkkk',
      'qkKkkkk',
      'qkKkkkk',
      'qkKkkzk',
      'qkKkzzz',
      'qkKkkzk',
      'qkKkkkk',
      'qkkkkkk',
      'qzzzzzz',
      'qZZZZZZ',
      'qqqqqqq',
    ],
    'm',
  );

function pearlNecklace() {
  const p = new Pix(22, 22);
  p.bands(0, 22, ['#2a1d4f', '#30215a', '#372664', '#3e2b6e'], all);
  p.fill('#4a3478', ellipse(11, 5, 9, 4));
  for (let i = 0; i <= 16; i++) {
    const t = -Math.PI / 2 + (i / 16) * Math.PI;
    const x = 11 + Math.sin(t) * 8.6;
    const y = 2.4 + Math.cos(t) * 12;
    p.fill('#f4efff', circle(x, y, 0.95));
    p.fill('#ffffff', circle(x - 0.3, y - 0.3, 0.45));
  }
  p.fill('#ffc44d', or(circle(11, 15.8, 1), rect(10.4, 15, 11.6, 16.8)));
  p.fill('#f0466b', poly([
    [8.6, 17],
    [13.4, 17],
    [11, 21.4],
  ]));
  p.fill('#ff8fb8', poly([
    [9.6, 17],
    [11.6, 17],
    [10.6, 19.2],
  ]));
  p.edge('#b8821c', all, ['#f0466b']);
  p.dots('#fff3a8', [
    [3, 19],
    [19, 18],
    [2, 9],
    [20, 10],
  ]);
  return p.done('Pearl Necklace');
}

function macaronTower() {
  const p = new Pix(20, 23);
  const shells: [string, string][] = [
    ['#ff8fb8', '#e2578f'],
    ['#b79cff', '#7b5cd6'],
    ['#b6efa8', '#5cc97a'],
    ['#fff3a8', '#e0a21c'],
    ['#bfe6ff', '#5aa9ff'],
    ['#ffc9a8', '#ff9a3c'],
  ];
  for (let k = 0; k < 5; k++) {
    const y = 3 + k * 3;
    const x0 = 8 - k * 2;
    for (let i = 0; i <= k; i++) {
      const [a, b] = shells[(k + i * 2) % shells.length];
      const x = x0 + i * 4;
      p.fill(a, rect(x + 0.2, y, x + 3.8, y + 0.9));
      p.fill('#fff6dc', rect(x + 0.6, y + 1, x + 3.4, y + 1.9));
      p.fill(b, rect(x + 0.2, y + 2, x + 3.8, y + 2.9));
      p.set(x, y, '');
      p.set(x + 3, y, '');
    }
  }
  p.fill('#f0466b', or(heart(10, 1.2, 1.5)));
  p.fill('#5cc97a', rect(9.6, 2.2, 10.4, 3));
  p.fill('#dfe3ea', rect(0, 18, 20, 18.9));
  p.fill('#a3abbd', rect(1, 19, 19, 19.9));
  p.fill('#ffc44d', or(rect(8.6, 20, 11.4, 21.9), rect(6, 22, 14, 22.9)));
  return p.done('Macaron Tower');
}

/** Paint text rows (one char per cell, '.' = leave) onto a Pix at (ox, oy). */
function stamp(p: Pix, rows: string[], ox: number, oy: number, pal: Record<string, string>) {
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && pal[ch] && p.set(ox + x, oy + y, pal[ch])));
}

function swan() {
  const p = new Pix(24, 19);
  p.bands(0, 12, ['#6a50b0', '#8a5cb4', '#b46ab0', '#dc7ca8'], all);
  p.fill('#ffd84a', circle(19.5, 3.5, 2.4));
  p.fill('#fff3a8', circle(19.5, 3.5, 1.3));
  p.bands(12, 19, ['#4b3a9c', '#40318c', '#35287c', '#2b216c'], all);
  p.fill('#9a86f0', and(below(13), (x, y) => (Math.floor(x) * 7 + Math.floor(y) * 3) % 11 === 0));
  stamp(
    p,
    [
      '...wwww..............',
      '.oowkwww.............',
      'oO...www.............',
      '......ww.............',
      '......ww.............',
      '.....ww..............',
      '....ww.............w.',
      '....ww............ww.',
      '....wwwwwwwWwwwwwwwww',
      '...wwwwwwWWwwwwWWwwww',
      '...wwwwwwwWWWwwwWWWww',
      '....wwwwwwwwWWWWwwww.',
      '......WWWWWWWWWWWW...',
      '.......qqqqqqqqqq....',
    ],
    1,
    0,
    { w: '#ffffff', W: '#e3dcef', k: '#2b2140', o: '#ff9a3c', O: '#2b2140', q: '#b9a8f0' },
  );
  return p.done('Graceful Swan');
}

function peacock() {
  const p = new Pix(24, 22);
  const fan = and(circle(12, 16, 11.6), above(17));
  p.fill('#1a8f8a', fan);
  p.recolor('#1a8f8a', '#2f9e5a', and(fan, (x, y) => Math.floor(Math.atan2(y - 16, x - 12) * 5 + 50) % 2 === 0));
  const eye = (r: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const t = Math.PI + ((i + 0.5) / n) * Math.PI;
      const x = 12 + Math.cos(t) * r;
      const y = 16 + Math.sin(t) * r;
      p.fill('#ffc44d', circle(x, y, 1.6));
      p.fill('#3fd6c6', circle(x, y, 1.1));
      p.fill('#2f6fd1', circle(x, y, 0.6));
    }
  };
  eye(9.8, 7);
  eye(6.4, 5);
  p.fill('#2f6fd1', ellipse(12, 15.6, 2.2, 4));
  p.fill('#5aa9ff', ellipse(11.6, 14.6, 1, 2.2));
  p.fill('#2f6fd1', or(circle(12, 10.6, 1.4), line(12, 11, 12, 13, 1.4)));
  p.fill('#ffffff', circle(11.6, 10.4, 0.5));
  p.fill('#ff9a3c', poly([
    [12.8, 10.6],
    [14.2, 11],
    [12.8, 11.4],
  ]));
  p.fill('#ffc44d', or(circle(11, 7.6, 0.5), circle(12, 7.2, 0.5), circle(13, 7.6, 0.5), line(12, 8, 12, 9.4, 0.5)));
  p.fill('#5d6478', or(line(11, 19.4, 10.4, 21.4, 0.6), line(13, 19.4, 13.6, 21.4, 0.6)));
  p.fill('#5cc97a', rect(0, 21, 24, 22));
  return p.done('Peacock');
}

function carousel() {
  const p = new Pix(23, 22);
  const canopy = poly([
    [11.5, 1.6],
    [0.4, 8.6],
    [22.6, 8.6],
  ]);
  p.fill('#f0466b', canopy);
  p.recolor('#f0466b', '#fff6dc', and(canopy, (x, y) => Math.floor(((x - 11.5) / Math.max(1, y - 1.6)) * 3.2 + 100) % 2 === 0));
  p.fill('#ffc44d', or(rect(11, 0, 12, 1.8), rect(0.4, 8.6, 22.6, 9.5)));
  p.fill('#ff8fb8', poly([
    [12, 0],
    [14.4, 0.6],
    [12, 1.2],
  ]));
  for (let k = 0; k < 11; k++) p.fill(k % 2 ? '#f0466b' : '#ffc44d', circle(1.5 + k * 2, 10, 0.75));
  const poles = [3.5, 8.5, 14.5, 19.5];
  poles.forEach((x, i) => {
    p.fill('#ffc44d', rect(x - 0.1, 10.6, x + 0.8, 18));
    const y = 14.4 + (i % 2 ? 1 : -0.6);
    const dir = i < 2 ? 1 : -1;
    p.fill('#ffffff', or(ellipse(x + 0.35, y, 2, 1), ellipse(x + 0.35 + dir * 1.8, y - 1.2, 0.8, 1), line(x - 1, y + 0.6, x - 1, y + 2, 0.6), line(x + 1.6, y + 0.6, x + 1.6, y + 2, 0.6)));
    p.fill(i % 2 ? '#5aa9ff' : '#b79cff', rect(x - 0.4, y - 1, x + 1.1, y - 0.2));
    p.fill('#ffc44d', rect(x - 0.1, y - 1.2, x + 0.8, y + 1.2));
  });
  p.fill('#ff8fb8', rect(0, 18, 23, 19.9));
  p.fill('#ffc44d', rect(0, 20, 23, 20.9));
  p.fill('#fff3a8', and(rect(0, 18.4, 23, 19.2), (x) => Math.floor(x) % 3 === 1));
  p.fill('#e2578f', rect(0, 21, 23, 21.9));
  return p.done('Carousel');
}

const jewelryBox = () =>
  sprite(
    'Jewelry Box',
    [
      '..PPPPPPPPP',
      '.Pppppppppp',
      '.Ppuuuuuuuu',
      '.Ppuwuuuuuu',
      '.Ppuuwuuuuu',
      '.Ppuuuuuuuu',
      '.Ppuuuuuuuu',
      '.PPPPPPPPPP',
      'zzzzzzzzzzz',
      'zVwvwvwvzzv',
      'zVvwvwvzrzv',
      'zVvvvvvvzvv',
      'zzzzzzzzzzz',
      'Ppppppppppz',
      'Ppqppppppzk',
      'Ppppppppppz',
      'Ppppppppppp',
      'PPPPPPPPPPP',
      'zz.........',
    ],
    'M',
  );

function roseWindow() {
  const p = new Pix(24, 24);
  const C = 12;
  const at = (x: number, y: number) => ({ r: Math.hypot(x - C, y - C), a: (Math.atan2(y - C, x - C) + Math.PI * 2) % (Math.PI * 2) });
  const outer = ['#f0466b', '#5aa9ff', '#ffd84a', '#5cc97a', '#b79cff', '#ff9a3c'];
  const inner = ['#3fd6c6', '#ff8fb8'];
  p.fill('#b8821c', (x, y) => at(x, y).r <= 11.8);
  for (let i = 0; i < 12; i++)
    p.fill(outer[i % outer.length], (x, y) => {
      const { r, a } = at(x, y);
      return r > 7.6 && r < 10.7 && Math.floor(a / (Math.PI / 6)) === i;
    });
  for (let i = 0; i < 6; i++)
    p.fill(inner[i % 2], (x, y) => {
      const { r, a } = at(x, y);
      return r > 4.3 && r < 7.2 && Math.floor(a / (Math.PI / 3)) === i;
    });
  p.fill('#ff8fb8', (x, y) => at(x, y).r < 4);
  p.fill('#fff3a8', (x, y) => at(x, y).r < 1.7);
  // lead lines
  p.fill('#2b2140', (x, y) => {
    const { r, a } = at(x, y);
    const seg = a / (Math.PI / 6);
    const nearSpoke = Math.abs(seg - Math.round(seg)) * r * (Math.PI / 6) < 0.42 && r > 7.4 && r < 10.8;
    const nearRing = Math.abs(r - 7.4) < 0.45 || Math.abs(r - 4.15) < 0.4;
    return nearSpoke || nearRing;
  });
  p.fill('#ffffff', (x, y) => {
    const { r, a } = at(x, y);
    return r > 8.4 && r < 9.2 && Math.abs((a / (Math.PI / 6)) % 1 - 0.5) < 0.12;
  });
  return p.done('Rose Window');
}

function ferrisWheel() {
  const p = new Pix(24, 24);
  p.bands(0, 24, ['#5b4aa6', '#7a58b4', '#a465b4', '#d475a8', '#f08aa0', '#ffb08e'], all);
  p.dots('#fff6dc', [
    [2, 2],
    [21, 3],
    [4, 8],
    [20, 9],
  ]);
  const cx = 12;
  const cy = 10.4;
  p.fill('#5d2f5a', or(line(cx, cy, 6.4, 21.4, 1.2), line(cx, cy, 17.6, 21.4, 1.2)));
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4;
    p.fill('#f4efff', line(cx, cy, cx + Math.cos(t) * 8.4, cy + Math.sin(t) * 8.4, 0.6));
  }
  p.fill('#ffffff', ring(cx, cy, 8, 9));
  p.fill('#ffd84a', and(ring(cx, cy, 8, 9), (x, y) => (Math.floor(x) + Math.floor(y)) % 3 === 0));
  p.fill('#ffc44d', circle(cx, cy, 1.4));
  const cabins = ['#f0466b', '#5aa9ff', '#ffd84a', '#5cc97a', '#b79cff', '#ff9a3c', '#ff8fb8', '#3fd6c6'];
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4 + Math.PI / 8;
    const x = cx + Math.cos(t) * 8.5;
    const y = cy + Math.sin(t) * 8.5 + 1;
    p.fill(cabins[i], rect(x - 1.1, y - 0.6, x + 1.1, y + 1));
  }
  p.fill('#2a1a3d', rect(0, 21.4, 24, 24));
  p.fill('#ffd84a', and(rect(0, 22.4, 24, 23), (x) => Math.floor(x) % 4 === 1));
  return p.done('Ferris Wheel');
}

function paperLanterns() {
  const p = new Pix(24, 20);
  p.bands(0, 20, ['#191540', '#221a52', '#2e2166', '#3b2a72', '#4b3380'], all);
  p.dots('#fff6dc', [
    [2, 1],
    [9, 2],
    [17, 1],
    [22, 4],
    [5, 16],
    [19, 17],
    [12, 18],
  ]);
  const sag = (x: number) => 2.6 + Math.sin((x / 24) * Math.PI) * 3.2;
  p.fill('#a3abbd', (x, y) => Math.abs(y - sag(x)) < 0.5);
  const lanterns: [number, string, string, number][] = [
    [3.6, '#f0466b', '#b8274f', 1.6],
    [8.6, '#ff9a3c', '#d9661c', 1.9],
    [13.6, '#ff8fb8', '#e2578f', 2.2],
    [18.8, '#ffd84a', '#e0a21c', 1.8],
  ];
  for (const [x, a, b, ry] of lanterns) {
    const top = sag(x) + 1.4;
    const cyy = top + ry * 2.2;
    p.fill('#ffc44d', rect(x - 0.9, top - 0.9, x + 0.9, top));
    const body = ellipse(x, cyy, 2.3, ry * 1.9);
    p.fill(a, body);
    p.recolor(a, b, and(body, (xx) => Math.abs(xx - x) > 0.6 && Math.floor(xx - x + 10) % 2 === 0));
    p.fill('#fff3a8', and(body, ellipse(x, cyy, 0.7, ry)));
    p.fill('#ffc44d', rect(x - 0.9, cyy + ry * 1.9, x + 0.9, cyy + ry * 1.9 + 0.9));
    p.fill(b, line(x, cyy + ry * 1.9 + 1, x, cyy + ry * 1.9 + 2.6, 0.5));
  }
  return p.done('Paper Lanterns');
}

const royalCat = () =>
  sprite(
    'Royal Black Cat',
    [
      '......z...z',
      '...k..zz.zz',
      '...kk.zzzzr',
      '...kpkZZZZZ',
      '...kkkkkkkk',
      '..kkkkkkkkk',
      '..kkzzzkkkk',
      '..kkzkzkkkk',
      '..kkzzzkkkk',
      '.wkkkkkkkkp',
      '..wkkkkkkKk',
      '...kkkkkkkk',
      '....kkkkkkk',
      '.....zzzzzr',
      '....kkkkkkk',
      '...kkkkkkkk',
      '...kkkkkkkk',
      '..kkkkkkkkk',
      '...KKkkkKKk',
      '.pppppppppp',
      'ppppqpppppp',
      'pPppppppppp',
      '.PPPPPPPPPP',
      'z..........',
    ],
    'm',
  );

const mansion = () =>
  sprite(
    'Dream Mansion',
    [
      '..z..........',
      '..V..........',
      '.VVV.........',
      '.VVV.......VV',
      'VVVVV.....VVV',
      'ppppp....VVVV',
      'pbbbp...VVVVV',
      'pbcbp..VVVVVV',
      'ppppp.VVVVVVV',
      'ppppppppppppp',
      'pbbpppbbppbbp',
      'pcbpppcbppcbp',
      'ppppppppppppp',
      'zzzzzzzzzzzzz',
      'pbbpppbbpppnn',
      'pcbpppcbpppnn',
      'pppppppppppnn',
      'PPPPPPPPPPPnn',
      'ggrgggrggggxx',
      'GgggGggggGgxx',
    ],
    'M',
  );

/** 15 glamorous pictures, then the five giant masterpieces that end the game. */
export const W5: (() => Picture)[] = [
  eiffelSunset,
  goldenMirror,
  handbag,
  lipstick,
  pearlNecklace,
  macaronTower,
  swan,
  peacock,
  carousel,
  jewelryBox,
  roseWindow,
  ferrisWheel,
  paperLanterns,
  royalCat,
  mansion,
  ...MASTERPIECES,
];
