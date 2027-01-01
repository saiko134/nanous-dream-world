/**
 * The story on the main menu: where you are, Dudley with his quilt round him,
 * and from the third mission on old Bobijn, who has something to say every day.
 */
import { useState } from 'react';
import * as THREE from 'three';
import type { Cat } from '../cat/CatRig';
import { drape, gold, mesh, pack } from '../cat/parts';
import { useNav } from '../app/nav';
import { dayKey } from '../config/battlepass';
import { isLit, waitingPatches, type CampState } from '../core/campaign';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import type { HeroFace } from '../ui/hero';
import { CHAPTERS, MISSIONS } from './data';
import { MothArt } from './look';

const LAP = ['#2f4a9c', '#e29424', '#6a3fae', '#9c2f58', '#27767e', '#e8b838', '#8450c4', '#3c62b4', '#b4527e', '#4a2c90', '#d9822a'];
/** een deken van lapjes, met stiksels en een eigen patroon per lapje */
function quilt() {
  const c = document.createElement('canvas');
  const W = (c.width = 1024), H = (c.height = 512), nx = 9, ny = 5, w = W / nx, h = H / ny;
  const g = c.getContext('2d')!;
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) {
      const i = (x * 5 + y * 7) % LAP.length;
      g.save();
      g.translate(x * w, y * h);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      g.fillStyle = LAP[i];
      g.fillRect(0, 0, w, h);
      g.fillStyle = g.strokeStyle = 'rgba(255,250,235,.5)';
      g.lineWidth = 7;
      const k = (x + y * 2) % 4;
      if (k === 0) for (let a = 0; a < 12; a++) { g.beginPath(); g.arc(18 + (a % 4) * 28, 20 + Math.floor(a / 4) * 32, 6, 0, 7); g.fill(); }
      else if (k === 1) for (let a = -4; a < 9; a++) { g.beginPath(); g.moveTo(a * 26, 0); g.lineTo(a * 26 + h, h); g.stroke(); }
      else if (k === 2) { g.globalAlpha = 0.6; for (let a = 0; a < 5; a++) { g.fillRect(a * 28, 0, 9, h); g.fillRect(0, a * 28, w, 9); } }
      g.globalAlpha = 1;
      const s = g.createLinearGradient(0, 0, 0, h);
      s.addColorStop(0, 'rgba(40,10,70,.32)'); s.addColorStop(0.16, 'rgba(40,10,70,0)'); s.addColorStop(0.86, 'rgba(40,10,70,0)'); s.addColorStop(1, 'rgba(40,10,70,.32)');
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
      g.setLineDash([11, 8]);
      g.lineWidth = 4;
      g.strokeStyle = '#fff6de';
      g.strokeRect(8, 8, w - 16, h - 16);
      g.restore();
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const line = (pts: THREE.Vector3[], r: number, n: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 7);

function dress(cat: Cat) {
  // half van je af, zodat je de deken ziet
  cat.root.rotation.y = -1.12;
  const g = new THREE.Group();
  g.position.set(0, -0.01, 0);
  cat.anchors.neck.add(g);
  const d = drape({ arc: 4.7, path: [[0.38, 0], [0.56, -0.2], [0.74, -0.47], [0.87, -0.72], [0.99, -0.88], [1.1, -0.93]], folds: 7, amp: 0.05 });
  mesh(d.geo, new THREE.MeshStandardMaterial({ map: quilt(), color: '#cfc2e6', envMapIntensity: 0.4, vertexColors: true, roughness: 1, side: THREE.DoubleSide }), g);
  const band = new THREE.MeshStandardMaterial({ color: '#ffd98a', roughness: 0.85 });
  mesh(line(d.hem, 0.026, 120), band, g);
  for (const e of [d.left, d.right]) mesh(line(e, 0.026, 40), band, g);
  // een rol om de hals, met een knoop
  mesh(new THREE.TorusGeometry(0.41, 0.085, 14, 60), new THREE.MeshStandardMaterial({ color: '#8a5fd0', roughness: 0.95 }), g, [0, -0.01, 0.01], [Math.PI / 2, 0, 0], [1, 1, 0.8]);
  pack(g);
  mesh(new THREE.SphereGeometry(0.085, 20, 14), gold(), cat.anchors.neck, [0, -0.07, 0.47], [0, 0, 0], [1, 1, 0.55]);
}

export const Logo = () => (
  <svg className="main-logo" viewBox="-8 -4 172 90" width="196" style={{ display: 'block', overflow: 'visible', height: 'auto' }} aria-label="Als eerste thuis">
    <defs>
      <linearGradient id="cf-o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffdf0" /><stop offset="0.36" stopColor="#ffe08a" /><stop offset="0.7" stopColor="#ffab45" /><stop offset="1" stopColor="#f0783c" /></linearGradient>
      <radialGradient id="cf-g"><stop offset="0" stopColor="#fff3c0" /><stop offset="1" stopColor="#ffc860" stopOpacity="0" /></radialGradient>
    </defs>
    <g stroke="#3a1d5e" strokeLinejoin="round" style={{ paintOrder: 'stroke' }}>
      <text x="1" y="29" fontFamily="'Grand Hotel', cursive" fontSize="37" fill="#fff" strokeWidth="7">Als eerste</text>
      <g fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="50" letterSpacing="1" fill="url(#cf-o)" strokeWidth="8"><text x="3" y="72">THU</text><text x="119" y="72">S</text></g>
    </g>
    <g transform="translate(109.500 72)">
      <path d="M-7.500 0L-5.200-25.500H5.200L7.500 0zM-6.500-25.500v-9.500c1.500-4 4-5.500 6.500-7 2.500 1.500 5 3 6.500 7v9.500z" fill="#3a1d5e" stroke="#3a1d5e" strokeWidth="8" strokeLinejoin="round" />
      <path d="M-7.500 0L-5.200-25.500H5.200L7.500 0z" fill="url(#cf-o)" />
      <path d="M-6.900-6.500l.6-6.300H6.300l.6 6.300z" fill="#d3475f" />
      <rect x="-4.200" y="-34.500" width="8.400" height="8" fill="#fffbe0" />
      <path d="M-6.500-35c1.500-4 4-5.500 6.500-7 2.500 1.500 5 3 6.500 7z" fill="#d3475f" />
      <circle cy="-30" r="15" fill="url(#cf-g)" opacity="0.6" />
    </g>
  </svg>
);

/** the quilt, very small */
const QuiltArt = () => (
  <svg viewBox="0 0 48 48" width="30" height="30" aria-hidden>
    <g stroke="#4a2410" strokeWidth="2.400" strokeLinejoin="round">
      <path d="M6 8q9-3 18 0v16H6z" fill="#d3475f" />
      <path d="M24 8q9 3 18 0v16H24z" fill="#3f74dc" />
      <path d="M6 24h18v17q-9-3-18 0z" fill="#2f9a86" />
      <path d="M24 24h18v17q-9 3-18 0z" fill="#ffc04a" />
    </g>
    <path d="M10 12h10M28 13h10M10 36h10M28 37h10M10 28h10M28 28h10" stroke="#fff6de" strokeWidth="1.800" strokeDasharray="2.600 2.400" />
  </svg>
);

/** What the menu shows. Nothing as long as the lamp of the lighthouse is not lit yet. */
export function faceOf(save: { camp: CampState; records: Parameters<typeof isLit>[0] }): HeroFace | null {
  const { camp, records } = save;
  if (!isLit(records, camp)) return null;
  const push = useNav.getState().push;
  const map = { art: <QuiltArt />, label: 'De deken met alle missies', onGo: () => push({ kind: 'campaign' }) };
  const nr = camp.done + 1;
  const m = MISSIONS[nr - 1];
  const base = { logo: <Logo />, dress, side: camp.done >= 3 ? <Bobijn /> : undefined };
  if (waitingPatches(camp).length) return { ...base, small: CHAPTERS[waitingPatches(camp)[0] - 1].name, big: 'Je lapje is klaar', go: 'Bekijk', onGo: map.onGo };
  // everything there is has been played: he sleeps until there is more
  if (!m) return { ...base, small: `${camp.done} missies gespeeld`, big: 'Wordt vervolgd', go: 'De deken', onGo: map.onGo, asleep: true };
  return {
    ...base,
    small: camp.done ? `Hoofdstuk ${m.ch} · Missie ${nr}` : 'Het verhaal van Dudley',
    big: m.name,
    go: camp.done ? 'Verder' : 'Begin',
    onGo: () => push({ kind: 'campaign', go: true }),
    also: camp.done ? map : undefined,
  };
}

/* ---------------- Bobijn ---------------- */

/** one a day; the number is how far you have to be */
const SAYS: [from: number, text: string][] = [
  [3, 'Goedenavond, meneer. Ik heb op uw lamp gepast.'],
  [3, 'U bent vroeg, meneer. Of ik ben laat. Dat verschilt per dag.'],
  [3, 'Ik heb vannacht een hoekje wol geproefd. Eén hoekje. Het was het beste.'],
  [3, 'Een draad raakt nooit kwijt, meneer. Hij ligt alleen ergens anders.'],
  [3, 'Mijn linkervleugel zegt dat het gaat regenen. De rechter zegt nooit iets.'],
  [3, 'Niet te dicht bij de lamp, meneer. Dat zeg ik tegen mezelf.'],
  [3, 'U had weer een koud neusje vannacht. Ik heb de punt erover gelegd.'],
  [3, 'Vandaag telt dubbel, meneer. De eerste steek altijd.'],
  [7, 'Vijf uit, vijf in. Dat is een mooie dag, zou Ambrose zeggen.'],
  [10, 'Uw zus telt schelpen, ik tel vouwen. We komen er allebei nooit uit.'],
  [10, 'Ik hield van de oranje. Die gaf altijd de helft van zijn vis aan mij. Ik lust geen vis.'],
  [14, 'Sommigen luisteren met hun poten, meneer. Daar kunnen oren nog wat van leren.'],
  [14, 'Het is stil vandaag. Gewoon stil. Dat is iets anders.'],
  [21, 'Ik ken dat liedje nog, meneer. Alleen het eind schiet me niet te binnen.'],
  [26, 'Een mooi lapje, dat eerste. Kijk er af en toe even naar.'],
  [33, 'Van het dak af ziet u mijn huis, meneer. Derde vouw van links.'],
  [41, 'Er ligt een lampion bij de kade. Ik vlieg er expres omheen.'],
  [50, 'Ik weet hoe het verder gaat, meneer. Maar niet vandaag.'],
];
const SEEN = 'ndw-bobijn';
/** (Otis and Marigold stand in his lines from the tenth mission, when you have met them) */
export function lineOfToday(done: number, day = dayKey()): string {
  const list = SAYS.filter((s) => s[0] <= done);
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) || 0;
  return list[(n * 7) % list.length][1];
}
function Bobijn() {
  const done = useGame((s) => s.camp.done);
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState(() => localStorage.getItem(SEEN) !== dayKey());
  return (
    <div className={`hero-moth ${open ? 'is-open' : ''} ${fresh ? 'is-fresh' : ''}`}>
      {open && (
        <p onClick={() => setOpen(false)}>{lineOfToday(done)}</p>
      )}
      <button
        aria-label="Bobijn wil iets zeggen"
        aria-expanded={open}
        onClick={() => {
          sfx(open ? 'close' : 'tap', { gain: 0.6 });
          haptic('light');
          setOpen(!open);
          setFresh(false);
          localStorage.setItem(SEEN, dayKey());
        }}
      >
        <MothArt size={42} />
      </button>
    </div>
  );
}
