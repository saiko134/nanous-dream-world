/** Putting broken things together again. */
import { haptic, sfx } from '../../core/feedback';
import type { Plan, Play } from '../director';
import { arc, cheer, useArcade } from '../run/arcade';
import { bot } from '../bot';
import { Shards, type Picture } from '../overlays';

/* ---------------- broken: 8 and 36 ---------------- */

interface Broken {
  pic: Picture;
  seed: number;
  turned?: boolean;
  say?: string;
}
async function mend(p: Play, all: Broken[], o: { title: string; text: string; done: string }) {
  p.arcade(true);
  const total = all.reduce((a, b) => a + b.pic.nx * b.pic.ny, 0);
  let before = 0;
  let have = 0;
  let score = 0;
  let row = 0;
  const stars = [false, false, false];
  const hud = () => arc({ road: { k: have / total, marks: all.map((_, i) => all.slice(0, i + 1).reduce((a, b) => a + b.pic.nx * b.pic.ny, 0) / total).map((k) => ({ k, on: have / total >= k - 0.001 })) }, score, stars: [...stars] });
  arc({ ready: { title: o.title, text: o.text, how: 'drag' } });
  hud();
  await new Promise<void>((done) => {
    const go = () => {
      removeEventListener('pointerdown', go, true);
      arc({ ready: null });
      sfx('djGo', { gain: 0.5 });
      done();
    };
    addEventListener('pointerdown', go, true);
    bot(() => ({ do: 'tap', x: p.d.size.w / 2, y: p.d.size.h * 0.6 }));
  });
  for (const [i, b] of all.entries()) {
    if (b.say) cheer(b.say, 0.5, 0.36, true);
    if (b.turned) void p.wait(1.2).then(() => arc({ teach: 'Tik op een stuk om het te draaien' }));
    await new Promise<void>((done) =>
      p.mount(
        <Shards
          key={i}
          pic={b.pic}
          easy={p.help}
          seed={b.seed}
          turned={b.turned}
          onPiece={(n, x, y, first) => {
            have = before + n;
            row = first ? row + 1 : 0;
            score += first ? 2 : 1;
            if (n > 2) arc({ teach: null });
            if (row && row % 5 === 0) {
              cheer(`${row} op een rij!`, x, y, true);
              sfx('djTwinkle', { gain: 0.5 });
            }
            // a star for every third of what can be earned
            [0.3, 0.6, 0.88].forEach((k, q) => {
              if (stars[q] || score < total * 2 * k) return;
              stars[q] = true;
              sfx('djBigStar', { gain: 0.5 });
            });
            hud();
            p.cue(have / total);
          }}
          onDone={done}
        />,
      ),
    );
    before += b.pic.nx * b.pic.ny;
    sfx('homeTask', { pitch: 1 + i * 0.1 });
    haptic('success');
  }
  const got = stars.filter(Boolean).length;
  sfx('levelComplete');
  for (let i = 0; i < got; i++) sfx('streakStar', { delay: 0.25 + i * 0.28, pitch: 1 + i * 0.12 });
  arc({ result: { stars: got, of: 3, text: o.done }, road: null, score: null, stars: [], teach: null });
  await p.wait(2.3);
  arc({ ...useArcade.getInitialState() });
  p.mount(null);
  p.arcade(false);
}
const PAGE: Picture = {
  w: 300,
  h: 380,
  nx: 3,
  ny: 4,
  draw(g) {
    g.fillStyle = '#f8ecd0';
    g.fillRect(0, 0, 300, 380);
    const s = g.createRadialGradient(150, 190, 60, 150, 190, 270);
    s.addColorStop(0, 'rgba(190,130,60,0)');
    s.addColorStop(1, 'rgba(170,105,40,.42)');
    g.fillStyle = s;
    g.fillRect(0, 0, 300, 380);
    g.strokeStyle = 'rgba(70,110,170,.3)';
    for (let y = 92; y < 376; y += 28) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(300, y);
      g.stroke();
    }
    g.fillStyle = '#26355e';
    g.font = '400 33px "Grand Hotel", cursive';
    g.fillText('Logboek van de Amber', 22, 48);
    g.strokeStyle = '#a8443e';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(20, 60);
    g.lineTo(280, 60);
    g.stroke();
    g.font = '400 27px "Grand Hotel", cursive';
    ['Mist. Vijf boten, vijf kittens.', '', '', '', '', '', '', 'Iedereen thuis.'].forEach((l, i) => g.fillText(l, 22, 88 + i * 28));
    const names = ['Marigold', 'Otis', 'Teal', 'Dudley', 'Wren'];
    const colors = ['#d9741c', '#4b8038', '#1f857f', '#6b4fb0', '#c8527e'];
    names.forEach((n, i) => {
      const y = 122 + i * 30;
      g.fillStyle = colors[i];
      g.beginPath();
      g.moveTo(26, y - 10);
      g.lineTo(64, y - 10);
      g.lineTo(57, y + 2);
      g.lineTo(33, y + 2);
      g.fill();
      g.fillRect(43, y - 25, 3, 15);
      g.beginPath();
      g.moveTo(48, y - 24);
      g.lineTo(60, y - 13);
      g.lineTo(48, y - 13);
      g.fill();
      g.fillStyle = '#26355e';
      g.fillText(n, 78, y);
      g.fillText(n, 178, y);
      // a little cat next to the second name
      g.beginPath();
      g.arc(268, y - 8, 9, 0, 7);
      g.moveTo(260, y - 12);
      g.lineTo(261, y - 23);
      g.lineTo(268, y - 16);
      g.lineTo(275, y - 23);
      g.lineTo(276, y - 12);
      g.fill();
    });
    g.globalAlpha = 0.16;
    g.strokeStyle = '#7a4a20';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(226, 336, 34, 0.3, 6.1);
    g.stroke();
    g.globalAlpha = 1;
  },
};
const m8: Plan = {
  set: 'ambrose',
  cast: [['ambrose', 0.9, 0, 0.2, -0.3], ['mama', -1.6, 0.08, 1.3, 0.5, 'sit'], ['bobijn', 2.2, 2.9, 1.8, -0.4]],
  async play(p) {
    await mend(p, [
      { pic: { ...PAGE, nx: 2, ny: 3 }, seed: 4 },
      { pic: { ...PAGE, nx: 4, ny: 4 }, seed: 8, turned: true, say: 'O nee. De wind…' },
    ], { title: 'Een gescheurde bladzijde', text: 'Sleep elk stuk naar zijn plek.', done: 'Iedereen thuis' });
  },
};
const plate = (name: string, color: string, ny: number): Picture => ({
  w: 300,
  h: 150,
  nx: 3,
  ny,
  draw(g) {
    g.fillStyle = color;
    g.fillRect(0, 0, 300, 150);
    for (let y = 0; y < 150; y += 7) {
      g.fillStyle = `rgba(${y % 2 ? '255,255,255' : '30,10,30'},${0.05 + ((y * 13) % 7) * 0.012})`;
      g.fillRect(0, y, 300, 3.5);
    }
    g.strokeStyle = '#fff3d6';
    g.lineWidth = 5;
    g.strokeRect(11, 11, 278, 128);
    g.lineWidth = 1.6;
    g.strokeRect(19, 19, 262, 112);
    for (const x of [29, 271]) {
      g.fillStyle = '#e0b04c';
      g.beginPath();
      g.arc(x, 29, 5, 0, 7);
      g.fill();
    }
    g.fillStyle = '#fff6de';
    g.textAlign = 'center';
    g.font = `800 ${name.length > 6 ? 51 : 60}px "Baloo 2", sans-serif`;
    g.fillText(name, 150, 94);
    g.font = '400 23px "Grand Hotel", cursive';
    g.fillText('thuis in Zoutmuizen', 150, 121);
  },
});
const m36: Plan = {
  set: 'steiger',
  cast: [['ambrose', 1.9, 0, 0.3, -0.4], ['marigold', -1.9, 0, 1, 0.5, 'sit'], ['otis', -0.9, 0, 1.3, 0.3, 'sit'], ['klein', 0, 0, 1, 0.3, 'sit'], ['wren', 0.8, 0, 1.6, 0.1, 'sit']],
  async play(p) {
    const plates = [['Marigold', '#d9741c'], ['Otis', '#4b8038'], ['Teal', '#1f857f'], ['Dudley', '#7a5cc0'], ['Wren', '#c8527e']] as const;
    const one = plates.map(([n, c]) => plate(n, c, 2));
    /** several plates on one wall: whose piece is it? */
    const wall = (ps: Picture[], nx: number): Picture => ({
      w: 300,
      h: 162 * ps.length - 12,
      nx,
      ny: ps.length * 2,
      draw(g) {
        g.fillStyle = '#5a3826';
        g.fillRect(0, 0, 300, 162 * ps.length);
        ps.forEach((q, i) => {
          g.save();
          g.translate(0, i * 162);
          q.draw(g);
          g.restore();
        });
      },
    });
    await mend(p, [
      { pic: wall([one[0]], 3), seed: 9 },
      { pic: wall([one[1], one[2]], 3), seed: 11, turned: true, say: 'Otis en Teal door elkaar!' },
      { pic: wall([one[3], one[4]], 4), seed: 15, turned: true, say: 'Dudley en Wren!' },
    ], { title: 'De muur van de boten', text: 'De bordjes zijn gebroken. Leg elk stuk op zijn plek.', done: 'Vijf bordjes' });
  },
};

export const FEELS: Record<number, Plan> = { 8: m8, 36: m36 };
