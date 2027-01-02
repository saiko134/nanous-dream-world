/**
 * Generative, dreamy background music. Each theme is a small musical recipe
 * (key, mode, tempo, progression, instruments). A look-ahead scheduler writes
 * pads, bass, arpeggios and a music-box melody that is composed on the fly
 * from motifs, so it never loops audibly but always sounds like the same song.
 */
import type { AudioEngine } from './engine';
import { mulberry32 } from '../util';

export type MusicTheme =
  | 'hub'
  /** Dudley's house, awake and asleep */
  | 'home'
  | 'lullaby'
  | 'dr0'
  | 'dr1'
  | 'dr2'
  | 'dr3'
  | 'dr4'
  | 'dj0'
  | 'dj1'
  | 'dj2'
  | 'dj3'
  | 'dj4'
  | 'dj5'
  | 'dj6'
  | 'db0'
  | 'db1'
  | 'db2'
  | 'db3'
  | 'db4'
  | 'fd0'
  | 'fd1'
  | 'fd2'
  | 'fd3'
  | 'fd4'
  | 'fd5'
  | 'fd6'
  | 'fd7'
  | 'fd8'
  | 'fd9'
  | 'dw0'
  | 'dw1'
  | 'dw2'
  | 'dw3'
  | 'dw4'
  | 'dwb'
  | 'cs0'
  | 'cs1'
  | 'cs2'
  | 'cs3'
  | 'cs4'
  | 'cs5'
  | 'cs6'
  | 'cs7'
  | 'cs8'
  | 'cs9';

type Lead = 'musicbox' | 'celesta' | 'marimba' | 'flute' | 'harp' | 'glass';

interface ThemeDef {
  bpm: number;
  root: number; // MIDI note of the tonic (octave 4 region)
  scale: number[]; // semitone offsets, 7 notes
  progression: number[]; // chord roots as scale degrees, one per bar
  meter: 3 | 4;
  lead: Lead;
  lead2?: Lead;
  arp: 'none' | 'harp' | 'pluck';
  perc: 'none' | 'shaker';
  swing: number;
  density: number; // 0..1 melody busyness
  padCutoff: number;
  seed: number;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const MIXO = [0, 2, 4, 5, 7, 9, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
/** five notes that always go together, the last two twice: chords still find their steps */
const PENTA = [0, 2, 4, 7, 7, 9, 12];

const WORLD_MOODS: Omit<ThemeDef, 'lead' | 'seed'>[] = [
  // 0 cozy / sweet
  { bpm: 74, root: 60, scale: MAJOR, progression: [0, 5, 3, 4], meter: 4, arp: 'harp', perc: 'none', swing: 0, density: 0.55, padCutoff: 1400 },
  // 1 city / animals — bouncy
  { bpm: 92, root: 67, scale: MAJOR, progression: [0, 3, 1, 4], meter: 4, arp: 'pluck', perc: 'shaker', swing: 0.16, density: 0.65, padCutoff: 1700 },
  // 2 vacation / moments — breezy mixolydian
  { bpm: 84, root: 62, scale: MIXO, progression: [0, 6, 3, 0], meter: 4, arp: 'pluck', perc: 'shaker', swing: 0.1, density: 0.55, padCutoff: 1600 },
  // 3 magical — floating dorian
  { bpm: 64, root: 57, scale: DORIAN, progression: [0, 3, 6, 4], meter: 4, arp: 'harp', perc: 'none', swing: 0, density: 0.4, padCutoff: 1100 },
  // 4 Nanou's — elegant waltz
  { bpm: 102, root: 58, scale: MAJOR, progression: [0, 5, 1, 4, 0, 3, 4, 4], meter: 3, arp: 'harp', perc: 'none', swing: 0, density: 0.5, padCutoff: 1500 },
];

/** each game plays the five moods with its own instruments (and here and there its own harmony) */
const GAME_TUNES: Record<string, { leads: Lead[]; lead2: Lead; shift: number; seed: number; mood?: (Partial<ThemeDef> | undefined)[] }> = {
  dr: { leads: ['celesta', 'marimba', 'marimba', 'flute', 'harp'], lead2: 'musicbox', shift: 0, seed: 100 },
  // hop, hop, hop: a tune with springs under it for every one of the seven worlds
  dj: {
    leads: ['marimba', 'musicbox', 'flute', 'marimba', 'glass', 'celesta', 'musicbox'],
    lead2: 'glass',
    shift: 0,
    seed: 700,
    mood: [
      { bpm: 108, root: 60, scale: MAJOR, progression: [0, 3, 4, 0, 5, 3, 1, 4], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.55, swing: 0.16, padCutoff: 1600 },
      { bpm: 112, root: 65, scale: LYDIAN, progression: [0, 1, 5, 4], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.6, swing: 0.16, padCutoff: 1800 },
      { bpm: 104, root: 57, scale: DORIAN, progression: [0, 3, 0, 6], meter: 4, arp: 'harp', perc: 'shaker', density: 0.5, swing: 0.1, padCutoff: 1400 },
      { bpm: 114, root: 62, scale: MIXO, progression: [0, 6, 3, 0], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.6, swing: 0.18, padCutoff: 1700 },
      { bpm: 108, root: 64, scale: LYDIAN, progression: [0, 4, 1, 5], meter: 4, arp: 'harp', perc: 'shaker', density: 0.5, swing: 0, padCutoff: 1900 },
      { bpm: 118, root: 55, scale: DORIAN, progression: [0, 5, 3, 4], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.6, swing: 0, padCutoff: 1500 },
      { bpm: 124, root: 60, scale: MAJOR, progression: [5, 3, 0, 4], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.68, swing: 0.08, padCutoff: 2000 },
    ],
  },
  // an endless climb: every sky is a little livelier than the one before
  db: {
    leads: ['marimba', 'musicbox', 'glass', 'harp', 'marimba'],
    lead2: 'glass',
    shift: 0,
    seed: 300,
    mood: [
      { bpm: 88, root: 62, scale: LYDIAN, progression: [0, 4, 5, 3], arp: 'pluck', perc: 'shaker', density: 0.5 },
      { bpm: 92, root: 64, scale: MAJOR, progression: [5, 3, 0, 4], arp: 'pluck', perc: 'shaker', density: 0.55 },
      { bpm: 96, root: 57, scale: DORIAN, progression: [0, 3, 0, 6], arp: 'harp', perc: 'shaker', density: 0.5 },
      { bpm: 100, root: 59, scale: MIXO, progression: [0, 6, 3, 4], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.6 },
      { bpm: 106, root: 65, scale: MAJOR, progression: [0, 4, 5, 3], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.65 },
    ],
  },
  // up in the air: quick and bright, and quicker with every new sky
  dw: {
    leads: ['glass', 'marimba', 'celesta', 'glass', 'musicbox'],
    lead2: 'marimba',
    shift: 0,
    seed: 500,
    mood: [
      { bpm: 118, root: 57, scale: DORIAN, progression: [0, 5, 3, 4], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.6, swing: 0 },
      { bpm: 122, root: 62, scale: MIXO, progression: [0, 6, 3, 0], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.65, swing: 0 },
      { bpm: 126, root: 55, scale: DORIAN, progression: [0, 6, 5, 4], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.6, swing: 0 },
      { bpm: 130, root: 59, scale: LYDIAN, progression: [0, 1, 5, 4], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.7, swing: 0 },
      { bpm: 136, root: 60, scale: MAJOR, progression: [5, 3, 0, 4], meter: 4, arp: 'pluck', perc: 'shaker', density: 0.7, swing: 0 },
    ],
  },
  // drops falling into glass
  cs: {
    leads: ['marimba', 'glass', 'celesta', 'harp', 'musicbox', 'flute', 'marimba', 'musicbox', 'harp', 'celesta'],
    lead2: 'glass',
    shift: 0,
    seed: 600,
    mood: [
      { bpm: 78, root: 64, scale: MAJOR, progression: [0, 3, 5, 4], arp: 'pluck', density: 0.42 },
      { bpm: 82, root: 62, scale: LYDIAN, progression: [0, 1, 0, 4], arp: 'pluck', density: 0.42 },
      { bpm: 72, root: 57, scale: DORIAN, progression: [0, 3, 6, 4], arp: 'harp', density: 0.4 },
      { bpm: 76, root: 59, scale: LYDIAN, progression: [0, 4, 1, 5], arp: 'harp', density: 0.4 },
      { bpm: 88, root: 60, scale: MAJOR, progression: [0, 5, 3, 4], meter: 4, arp: 'pluck', density: 0.45 },
      // greenhouse, café, snow, lanterns, clouds
      { bpm: 80, root: 65, scale: LYDIAN, progression: [0, 4, 1, 5], meter: 4, arp: 'harp', density: 0.44 },
      { bpm: 92, root: 58, scale: MIXO, progression: [0, 3, 6, 0], meter: 4, arp: 'pluck', perc: 'shaker', swing: 0.2, density: 0.46, padCutoff: 1300 },
      { bpm: 96, root: 62, scale: MAJOR, progression: [0, 5, 1, 4], meter: 3, arp: 'harp', density: 0.42, padCutoff: 1500 },
      { bpm: 78, root: 57, scale: PENTA, progression: [0, 4, 5, 3], meter: 4, arp: 'harp', perc: 'shaker', density: 0.46, padCutoff: 1200 },
      { bpm: 84, root: 60, scale: LYDIAN, progression: [0, 1, 5, 4, 0, 1, 3, 4], meter: 4, arp: 'harp', density: 0.5, padCutoff: 1700 },
    ],
  },
  // slow and sparse, so the little clicks of the fridge stay in front
  fd: {
    leads: ['celesta', 'marimba', 'musicbox', 'flute', 'glass', 'harp', 'marimba', 'celesta', 'flute', 'musicbox'],
    lead2: 'harp',
    shift: -2,
    seed: 400,
    mood: [
      { bpm: 66, density: 0.34, perc: 'none', padCutoff: 1100 },
      { bpm: 70, density: 0.34, perc: 'none', arp: 'harp', swing: 0.08 },
      { bpm: 74, density: 0.36, perc: 'none', arp: 'pluck' },
      { bpm: 62, density: 0.32 },
      { bpm: 84, density: 0.36 },
      // home, the high street, the big clean-up, opening day, Dudley's store
      { bpm: 68, root: 64, scale: MAJOR, progression: [0, 3, 5, 4], density: 0.34, perc: 'none', arp: 'harp', swing: 0, padCutoff: 1150 },
      { bpm: 86, root: 60, scale: MIXO, progression: [0, 6, 3, 0], density: 0.38, arp: 'pluck', swing: 0.16 },
      { bpm: 78, root: 65, scale: LYDIAN, progression: [0, 1, 4, 5], density: 0.36, perc: 'none', arp: 'pluck' },
      { bpm: 90, root: 62, scale: MAJOR, progression: [0, 5, 3, 4], meter: 4, density: 0.4, perc: 'shaker', arp: 'pluck', swing: 0.12 },
      { bpm: 72, root: 58, scale: LYDIAN, progression: [0, 4, 5, 3], meter: 4, density: 0.38, arp: 'harp', padCutoff: 1400 },
    ],
  },
};

const MINOR = [0, 2, 3, 5, 7, 8, 10];

function themeDef(t: MusicTheme): ThemeDef {
  // a boss: low, fast and in a hurry
  if (t === 'dwb')
    return {
      bpm: 152,
      root: 50,
      scale: MINOR,
      progression: [0, 0, 5, 6, 0, 3, 5, 4],
      meter: 4,
      lead: 'marimba',
      lead2: 'glass',
      arp: 'pluck',
      perc: 'shaker',
      swing: 0,
      density: 0.82,
      padCutoff: 2000,
      seed: 555,
    };
  if (t === 'home')
    return {
      bpm: 88,
      root: 65,
      scale: MAJOR,
      progression: [0, 3, 1, 4, 0, 5, 3, 4],
      meter: 4,
      lead: 'marimba',
      lead2: 'celesta',
      arp: 'pluck',
      perc: 'shaker',
      swing: 0.14,
      density: 0.5,
      padCutoff: 1500,
      seed: 71,
    };
  if (t === 'lullaby')
    return { bpm: 50, root: 60, scale: MAJOR, progression: [0, 3, 0, 4], meter: 3, lead: 'musicbox', lead2: 'glass', arp: 'none', perc: 'none', swing: 0, density: 0.34, padCutoff: 850, seed: 72 };
  if (t === 'hub')
    return {
      bpm: 70,
      root: 65,
      scale: LYDIAN,
      progression: [0, 1, 5, 4],
      meter: 4,
      lead: 'musicbox',
      lead2: 'celesta',
      arp: 'harp',
      perc: 'none',
      swing: 0,
      density: 0.5,
      padCutoff: 1300,
      seed: 11,
    };
  const game = t.slice(0, 2);
  const w = Number(t[2]);
  const mood = WORLD_MOODS[w % WORLD_MOODS.length];
  const g = GAME_TUNES[game];
  return { ...mood, ...(g.mood?.[w] ?? {}), lead: g.leads[w], lead2: g.lead2, root: (g.mood?.[w]?.root ?? mood.root) + g.shift, seed: g.seed + w };
}

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class MusicPlayer {
  private a: AudioEngine;
  private theme: MusicTheme | null = null;
  private def: ThemeDef | null = null;
  private bus: GainNode | null = null;
  private timer: number | null = null;
  private nextBarTime = 0;
  private bar = 0;
  private rand = mulberry32(1);
  private lastDegree = 4;
  private motif: { step: number; deg: number; len: number }[] = [];

  constructor(a: AudioEngine) {
    this.a = a;
  }

  setTheme(t: MusicTheme | null) {
    if (t === this.theme) return;
    const ctx = this.a.ctx!;
    // fade out the old bus
    if (this.bus) {
      const old = this.bus;
      old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.5);
      setTimeout(() => old.disconnect(), 3000);
    }
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    this.theme = t;
    if (!t) return;
    this.def = themeDef(t);
    this.rand = mulberry32(this.def.seed);
    this.bus = ctx.createGain();
    this.bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.bus.gain.setTargetAtTime(1, ctx.currentTime + 0.3, 0.8);
    const { dry, wet } = this.a.musicOut();
    this.bus.connect(dry);
    const send = ctx.createGain();
    send.gain.value = 0.9;
    this.bus.connect(send).connect(wet);
    this.bar = 0;
    this.motif = [];
    this.nextBarTime = ctx.currentTime + 0.35;
    this.timer = window.setInterval(() => this.tick(), 150);
    this.tick();
  }

  private tick() {
    const ctx = this.a.ctx;
    if (!ctx || !this.def || !this.bus) return;
    if (ctx.state !== 'running') return;
    const barDur = (60 / this.def.bpm) * this.def.meter;
    // if the tab was suspended, jump ahead instead of bursting notes
    if (this.nextBarTime < ctx.currentTime - 0.1) this.nextBarTime = ctx.currentTime + 0.05;
    while (this.nextBarTime < ctx.currentTime + 0.6) {
      this.scheduleBar(this.nextBarTime, barDur);
      this.nextBarTime += barDur;
      this.bar++;
    }
  }

  private noteOfDegree(deg: number, octave = 0): number {
    const d = this.def!;
    const n = d.scale.length;
    const o = Math.floor(deg / n);
    const i = ((deg % n) + n) % n;
    return d.root + d.scale[i] + 12 * (o + octave);
  }

  private scheduleBar(t: number, barDur: number) {
    const d = this.def!;
    const chordRoot = d.progression[this.bar % d.progression.length];
    const chord = [chordRoot, chordRoot + 2, chordRoot + 4, chordRoot + 6]; // 7th chord in scale degrees
    const beat = barDur / d.meter;

    // ---- pad (soft, wide) ----
    chord.slice(0, 4).forEach((deg, i) => {
      const m = this.noteOfDegree(deg, -1);
      this.pad(t, barDur * 1.05, mtof(m), i === 3 ? 0.012 : 0.02, d.padCutoff);
    });
    // ---- bass ----
    this.bass(t, beat * (d.meter === 3 ? 1.2 : 1.8), mtof(this.noteOfDegree(chordRoot, -2)));
    if (d.meter === 4 && d.perc === 'shaker') this.bass(t + beat * 2, beat * 1.5, mtof(this.noteOfDegree(chordRoot + 4, -2)));
    if (d.meter === 3) {
      // waltz: soft chord stabs on beats 2 and 3
      for (let b = 1; b < 3; b++) chord.slice(1, 3).forEach((deg) => this.pluck(t + beat * b, 0.35, mtof(this.noteOfDegree(deg, 0)), 0.018));
    }

    // ---- arpeggio ----
    if (d.arp !== 'none') {
      const steps = d.meter * 2;
      const pattern = d.meter === 3 ? [0, 1, 2, 3, 2, 1] : [0, 2, 1, 3, 2, 1, 3, 2];
      for (let s = 0; s < steps; s++) {
        if (d.meter === 4 && this.rand() < 0.18) continue;
        const swingOff = s % 2 === 1 ? d.swing * (beat / 2) : 0;
        const deg = chord[pattern[s % pattern.length] % 4];
        const time = t + s * (beat / 2) + swingOff;
        if (d.arp === 'harp') this.harp(time, 1.1, mtof(this.noteOfDegree(deg, 0)), 0.024);
        else this.pluck(time, 0.4, mtof(this.noteOfDegree(deg, 0)), 0.02);
      }
    }

    // ---- percussion ----
    if (d.perc === 'shaker') {
      for (let s = 0; s < d.meter * 2; s++) {
        const swingOff = s % 2 === 1 ? d.swing * (beat / 2) : 0;
        this.shaker(t + s * (beat / 2) + swingOff, s % 2 === 0 ? 0.018 : 0.03);
      }
    }

    // ---- melody: motif based, 4-bar phrases ----
    const phrasePos = this.bar % 4;
    if (phrasePos === 0 && (this.bar % 8 === 0 || this.motif.length === 0)) this.motif = this.makeMotif(d, chord);
    const sixteenth = beat / 4;
    let notes = this.motif;
    if (phrasePos === 2) notes = this.vary(this.motif, chord);
    if (phrasePos === 3) notes = this.cadence(d, chord);
    if (this.bar % 16 >= 12 && this.rand() < 0.5) notes = notes.filter((_, i) => i % 2 === 0); // breathe
    for (const n of notes) {
      const midi = this.noteOfDegree(n.deg, 1);
      const time = t + n.step * sixteenth + (n.step % 2 === 1 ? d.swing * sixteenth : 0);
      const lead = this.bar % 16 >= 8 && d.lead2 ? d.lead2 : d.lead;
      this.leadNote(lead, time, n.len * sixteenth, mtof(midi));
    }
  }

  private makeMotif(d: ThemeDef, chord: number[]) {
    const stepsPerBar = d.meter * 4;
    const rhythms4 = [
      [0, 4, 6, 8, 12],
      [0, 3, 6, 8, 10, 12],
      [0, 6, 8, 14],
      [2, 4, 8, 11, 12],
      [0, 4, 8, 10, 12, 14],
    ];
    const rhythms3 = [
      [0, 4, 8],
      [0, 6, 8, 10],
      [0, 4, 6, 8],
      [0, 2, 4, 8],
    ];
    const pool = d.meter === 3 ? rhythms3 : rhythms4;
    let rhythm = pool[Math.floor(this.rand() * pool.length)];
    if (this.rand() > d.density) rhythm = rhythm.filter((_, i) => i % 2 === 0 || i === rhythm.length - 1);
    const out: { step: number; deg: number; len: number }[] = [];
    let deg = this.lastDegree;
    rhythm.forEach((step, i) => {
      const strong = step % 4 === 0;
      const move = [-2, -1, -1, 1, 1, 2, 0][Math.floor(this.rand() * 7)];
      deg += move;
      if (strong) {
        // snap to nearest chord tone
        let best = deg;
        let bestDist = 99;
        for (const c of chord.slice(0, 3)) {
          for (const o of [-7, 0, 7]) {
            const cand = c + o;
            if (Math.abs(cand - deg) < bestDist) {
              bestDist = Math.abs(cand - deg);
              best = cand;
            }
          }
        }
        deg = best;
      }
      deg = Math.max(-2, Math.min(9, deg));
      const next = rhythm[i + 1] ?? stepsPerBar;
      out.push({ step, deg, len: Math.max(1, next - step) });
    });
    this.lastDegree = deg;
    return out;
  }

  private vary(m: { step: number; deg: number; len: number }[], chord: number[]) {
    return m.map((n, i) => (i === m.length - 1 ? { ...n, deg: chord[1] + (this.rand() < 0.5 ? 0 : 7) } : { ...n, deg: n.deg + (i % 2 ? 1 : 0) }));
  }

  private cadence(d: ThemeDef, chord: number[]) {
    const stepsPerBar = d.meter * 4;
    return [
      { step: 0, deg: chord[2], len: 4 },
      { step: 4, deg: chord[1], len: 4 },
      { step: 8, deg: chord[0], len: stepsPerBar - 8 },
    ];
  }

  /* ---------------- instruments ---------------- */

  private env(t: number, dur: number, peak: number, attack: number, release: number) {
    const g = this.a.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + Math.max(attack, dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
    return g;
  }

  private pad(t: number, dur: number, f: number, gain: number, cutoff: number) {
    const ctx = this.a.ctx!;
    const g = this.env(t, dur, gain, 0.7, 0.9);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    lp.Q.value = 0.4;
    lp.connect(g).connect(this.bus!);
    for (const [type, det, lvl] of [
      ['triangle', -7, 1],
      ['sawtooth', 6, 0.35],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = det;
      const og = ctx.createGain();
      og.gain.value = lvl;
      o.connect(og).connect(lp);
      o.start(t);
      o.stop(t + dur + 1.2);
    }
  }

  private bass(t: number, dur: number, f: number) {
    const ctx = this.a.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = this.env(t, dur, 0.09, 0.03, 0.3);
    o.connect(g).connect(this.bus!);
    o.start(t);
    o.stop(t + dur + 0.5);
  }

  private pluck(t: number, dur: number, f: number, gain: number) {
    const ctx = this.a.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(600, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(this.bus!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private harp(t: number, dur: number, f: number, gain: number) {
    this.pluck(t, dur, f, gain);
    const ctx = this.a.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f * 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain * 0.3, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.6);
    o.connect(g).connect(this.bus!);
    o.start(t);
    o.stop(t + dur);
  }

  private shaker(t: number, gain: number) {
    const ctx = this.a.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.a.noise();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    src.connect(hp).connect(g).connect(this.bus!);
    src.start(t, Math.random());
    src.stop(t + 0.1);
  }

  private leadNote(kind: Lead, t: number, dur: number, f: number) {
    const ctx = this.a.ctx!;
    const partials: Record<Lead, [number, number, number][]> = {
      // [ratio, gain, decay]
      musicbox: [
        [1, 0.05, 1.6],
        [3.0, 0.012, 0.5],
        [5.9, 0.006, 0.25],
      ],
      celesta: [
        [1, 0.045, 1.1],
        [4.0, 0.012, 0.35],
      ],
      marimba: [
        [1, 0.06, 0.5],
        [3.93, 0.012, 0.12],
      ],
      glass: [
        [1, 0.04, 1.4],
        [2.01, 0.014, 0.9],
        [3.5, 0.006, 0.4],
      ],
      harp: [
        [1, 0.045, 1.4],
        [2, 0.012, 0.7],
      ],
      flute: [[1, 0.035, 0]],
    };
    if (kind === 'flute') {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const vib = ctx.createOscillator();
      vib.frequency.value = 5.2;
      const vg = ctx.createGain();
      vg.gain.value = f * 0.006;
      vib.connect(vg).connect(o.frequency);
      const g = this.env(t, Math.max(0.2, dur * 0.95), 0.035, 0.07, 0.25);
      o.connect(g).connect(this.bus!);
      o.start(t);
      vib.start(t);
      o.stop(t + dur + 0.4);
      vib.stop(t + dur + 0.4);
      return;
    }
    for (const [ratio, gain, decay] of partials[kind]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(this.bus!);
      o.start(t);
      o.stop(t + decay + 0.05);
    }
  }
}
