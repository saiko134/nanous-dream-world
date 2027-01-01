/**
 * Sound-effect recipes. Each recipe schedules oscillators / filtered noise at
 * time `t` and returns its duration in seconds. Material-specific sounds give
 * Dream Rooms objects their tactile feel; crystal sounds sparkle in the rest.
 */
import type { AudioEngine } from './engine';

export interface SfxOpts {
  /** pitch multiplier, or a semitone step for stepped sounds */
  pitch?: number;
  gain?: number;
  pan?: number;
  delay?: number;
  /** how long a pouring sound lasts */
  dur?: number;
  minGap?: number;
  important?: boolean;
}

type Recipe = (a: AudioEngine, t: number, o: SfxOpts) => number;

interface ToneSpec {
  type?: OscillatorType;
  freq: number;
  freqEnd?: number;
  dur: number;
  gain?: number;
  attack?: number;
  pan?: number;
  wet?: number;
  detune?: number;
  glide?: number;
}

function tone(a: AudioEngine, t: number, s: ToneSpec) {
  const ctx = a.ctx!;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = s.type ?? 'sine';
  o.frequency.setValueAtTime(s.freq, t);
  if (s.freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, s.freqEnd), t + (s.glide ?? s.dur));
  if (s.detune) o.detune.value = s.detune;
  const peak = s.gain ?? 0.2;
  const att = s.attack ?? 0.004;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + s.dur);
  o.connect(g).connect(a.out(s.pan ?? 0, s.wet ?? 1));
  o.start(t);
  o.stop(t + s.dur + 0.05);
}

/** Inharmonic bell / crystal with a few partials. */
function bell(a: AudioEngine, t: number, freq: number, dur: number, gain = 0.15, partials = [1, 2.76, 5.4], pan = 0, wet = 1) {
  partials.forEach((p, i) => {
    tone(a, t, { freq: freq * p, dur: dur / (1 + i * 0.6), gain: gain / (1 + i * 1.4), attack: 0.002, pan, wet });
  });
}

interface NoiseSpec {
  dur: number;
  gain?: number;
  type?: BiquadFilterType;
  freq: number;
  freqEnd?: number;
  Q?: number;
  attack?: number;
  pan?: number;
  wet?: number;
}

function noise(a: AudioEngine, t: number, s: NoiseSpec) {
  const ctx = a.ctx!;
  const src = ctx.createBufferSource();
  src.buffer = a.noise();
  const f = ctx.createBiquadFilter();
  f.type = s.type ?? 'bandpass';
  f.frequency.setValueAtTime(s.freq, t);
  if (s.freqEnd) f.frequency.exponentialRampToValueAtTime(s.freqEnd, t + s.dur);
  f.Q.value = s.Q ?? 1;
  const g = ctx.createGain();
  const att = s.attack ?? 0.003;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(s.gain ?? 0.2, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + s.dur);
  src
    .connect(f)
    .connect(g)
    .connect(a.out(s.pan ?? 0, s.wet ?? 0.6));
  src.start(t, Math.random() * 1.5);
  src.stop(t + s.dur + 0.05);
}

// Pentatonic ladder (major pentatonic, ratios from root)
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
export function pentaRatio(step: number): number {
  step = Number.isFinite(step) ? Math.round(step) : 0;
  const oct = Math.floor(step / 5);
  const idx = ((step % 5) + 5) % 5;
  return PENTA[idx] * Math.pow(2, oct);
}

const mat = (pick: boolean) => ({
  textile: ((a, t, o) => {
    const g = (o.gain ?? 1) * (pick ? 0.6 : 1);
    noise(a, t, { dur: 0.12, gain: 0.22 * g, type: 'lowpass', freq: 700, freqEnd: 300, wet: 0.2 });
    tone(a, t, { freq: 150, freqEnd: 90, dur: 0.12, gain: 0.22 * g, wet: 0.1 });
    return 0.2;
  }) as Recipe,
  wood: ((a, t, o) => {
    const g = (o.gain ?? 1) * (pick ? 0.55 : 1);
    const f = 210 * (o.pitch ?? 1);
    bell(a, t, f, 0.16, 0.26 * g, [1, 2.32, 4.1], 0, 0.3);
    noise(a, t, { dur: 0.04, gain: 0.18 * g, type: 'bandpass', freq: 1400, Q: 2, wet: 0.2 });
    if (!pick) tone(a, t + 0.005, { freq: 95, freqEnd: 60, dur: 0.14, gain: 0.25 * g, wet: 0.1 });
    return 0.25;
  }) as Recipe,
  glass: ((a, t, o) => {
    const g = (o.gain ?? 1) * (pick ? 0.5 : 1);
    const f = 2300 * (o.pitch ?? 1);
    bell(a, t, f, 0.45, 0.12 * g, [1, 1.58, 2.37, 3.1], 0, 1);
    if (!pick) bell(a, t + 0.07, f * 1.19, 0.3, 0.06 * g, [1, 2.1], 0, 1);
    return 0.5;
  }) as Recipe,
  ceramic: ((a, t, o) => {
    const g = (o.gain ?? 1) * (pick ? 0.5 : 1);
    const f = 1250 * (o.pitch ?? 1);
    bell(a, t, f, 0.22, 0.16 * g, [1, 1.71, 2.9], 0, 0.6);
    noise(a, t, { dur: 0.03, gain: 0.12 * g, type: 'highpass', freq: 3000, wet: 0.2 });
    if (!pick) tone(a, t, { freq: 180, freqEnd: 120, dur: 0.08, gain: 0.12 * g, wet: 0.1 });
    return 0.3;
  }) as Recipe,
  metal: ((a, t, o) => {
    const g = (o.gain ?? 1) * (pick ? 0.5 : 1);
    const f = 880 * (o.pitch ?? 1);
    bell(a, t, f, 0.7, 0.12 * g, [1, 2.76, 5.4, 8.9], 0, 1);
    return 0.7;
  }) as Recipe,
  paper: ((a, t, o) => {
    const g = (o.gain ?? 1) * (pick ? 0.6 : 1);
    for (let i = 0; i < 4; i++) noise(a, t + i * 0.022, { dur: 0.05, gain: 0.12 * g, type: 'highpass', freq: 2600 + i * 400, wet: 0.2 });
    if (!pick) tone(a, t, { freq: 240, freqEnd: 140, dur: 0.06, gain: 0.12 * g, wet: 0.1 });
    return 0.2;
  }) as Recipe,
  plant: ((a, t, o) => {
    const g = (o.gain ?? 1) * (pick ? 0.6 : 1);
    noise(a, t, { dur: 0.18, gain: 0.14 * g, type: 'bandpass', freq: 2200, freqEnd: 1400, Q: 0.8, wet: 0.3 });
    noise(a, t + 0.05, { dur: 0.12, gain: 0.08 * g, type: 'bandpass', freq: 3400, Q: 1.2, wet: 0.3 });
    if (!pick) tone(a, t, { freq: 130, freqEnd: 80, dur: 0.12, gain: 0.2 * g, wet: 0.1 });
    return 0.25;
  }) as Recipe,
  plastic: ((a, t, o) => {
    const g = (o.gain ?? 1) * (pick ? 0.55 : 1);
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 430 * p, freqEnd: 300 * p, dur: 0.06, gain: 0.16 * g, type: 'triangle', wet: 0.15 });
    noise(a, t, { dur: 0.045, gain: 0.16 * g, type: 'bandpass', freq: 2100 * p, Q: 1.6, wet: 0.15 });
    if (!pick) tone(a, t + 0.012, { freq: 150, freqEnd: 105, dur: 0.07, gain: 0.16 * g, wet: 0.05 });
    return 0.12;
  }) as Recipe,
  soft: ((a, t, o) => {
    const g = (o.gain ?? 1) * (pick ? 0.6 : 1);
    tone(a, t, { freq: 230, freqEnd: 120, dur: 0.16, gain: 0.24 * g, wet: 0.15 });
    noise(a, t, { dur: 0.1, gain: 0.1 * g, type: 'lowpass', freq: 900, wet: 0.1 });
    return 0.2;
  }) as Recipe,
});

const PICK = mat(true);
const PLACE = mat(false);

export type Material = keyof typeof PICK;

export const SFX = {
  /* ---------------- the story ---------------- */
  /** one soft note; pitch is in hertz */
  storyNote: (a, t, o) => {
    const f = o.pitch ?? 440;
    const g = o.gain ?? 1;
    tone(a, t, { type: 'triangle', freq: f, dur: 1.5, gain: 0.17 * g, attack: 0.012 });
    tone(a, t, { freq: f * 2, dur: 0.9, gain: 0.06 * g, attack: 0.006 });
    tone(a, t, { freq: f * 3.01, dur: 0.35, gain: 0.022 * g });
    return 1.5;
  },
  /** a tone you feel more than you hear */
  storyWind: (a, t, o) => {
    const g = o.gain ?? 1;
    const p = o.pitch ?? 1;
    noise(a, t, { dur: 2.6, gain: 0.2 * g, type: 'bandpass', freq: 260 * p, freqEnd: 620 * p, Q: 1.6, attack: 0.9, wet: 0.5 });
    noise(a, t, { dur: 2.2, gain: 0.05 * g, type: 'bandpass', freq: 1300 * p, freqEnd: 900 * p, Q: 5, attack: 0.8, wet: 0.6 });
    return 2.6;
  },
  storyHum: (a, t, o) => {
    const f = o.pitch ?? 110;
    const g = o.gain ?? 1;
    tone(a, t, { type: 'triangle', freq: f, dur: 0.5, gain: 0.26 * g, attack: 0.03 });
    tone(a, t, { freq: f * 2, dur: 0.4, gain: 0.07 * g, attack: 0.03 });
    return 0.5;
  },
  /** a paw on a wooden floor */
  storyTap: (a, t, o) => {
    const g = o.gain ?? 1;
    tone(a, t, { freq: 190 * (o.pitch ?? 1), freqEnd: 88, dur: 0.16, gain: 0.5 * g, glide: 0.08 });
    tone(a, t, { type: 'triangle', freq: 620 * (o.pitch ?? 1), freqEnd: 300, dur: 0.05, gain: 0.12 * g });
    return 0.2;
  },
  /** the smallest sneeze there is */
  storySneeze: (a, t, o) => {
    const g = o.gain ?? 1;
    tone(a, t, { freq: 1500, freqEnd: 2300, dur: 0.12, gain: 0.05 * g, attack: 0.05 });
    tone(a, t + 0.16, { type: 'triangle', freq: 2700, freqEnd: 900, dur: 0.13, gain: 0.16 * g, glide: 0.1 });
    return 0.4;
  },
  tap: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 620 * p, freqEnd: 340 * p, dur: 0.09, gain: 0.2 * (o.gain ?? 1), wet: 0.2 });
    noise(a, t, { dur: 0.02, gain: 0.05, type: 'highpass', freq: 4000, wet: 0 });
    return 0.12;
  },
  tab: (a, t) => {
    noise(a, t, { dur: 0.2, gain: 0.08, type: 'bandpass', freq: 500, freqEnd: 2600, Q: 1.4, wet: 0.4 });
    bell(a, t + 0.05, 1046.5, 0.35, 0.08, [1, 2], 0, 1);
    bell(a, t + 0.1, 1568, 0.4, 0.06, [1, 2], 0, 1);
    return 0.45;
  },
  open: (a, t) => {
    [784, 988, 1175].forEach((f, i) => bell(a, t + i * 0.045, f, 0.4, 0.07, [1, 2], 0, 1));
    return 0.5;
  },
  close: (a, t) => {
    [1175, 880].forEach((f, i) => bell(a, t + i * 0.05, f, 0.3, 0.06, [1, 2], 0, 1));
    return 0.35;
  },
  coin: (a, t, o) => {
    const p = o.pitch ?? 1;
    bell(a, t, 1975 * p, 0.35, 0.1, [1, 2.5, 4.2], 0, 0.8);
    bell(a, t + 0.06, 2637 * p, 0.45, 0.09, [1, 2.5], 0, 0.8);
    return 0.5;
  },
  tick: (a, t, o) => {
    tone(a, t, { freq: 2400 * (o.pitch ?? 1), dur: 0.04, gain: 0.06, wet: 0.2 });
    return 0.05;
  },
  unlock: (a, t) => {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => bell(a, t + i * 0.07, f, 0.9, 0.09, [1, 2, 3.01], 0, 1));
    noise(a, t, { dur: 0.9, gain: 0.05, type: 'highpass', freq: 6000, attack: 0.3, wet: 1 });
    return 1.3;
  },
  select: (a, t, o) => {
    bell(a, t, 1318.5 * (o.pitch ?? 1), 0.35, 0.09, [1, 2.01, 3.5], 0, 1);
    return 0.4;
  },
  equip: (a, t) => {
    noise(a, t, { dur: 0.5, gain: 0.1, type: 'bandpass', freq: 400, freqEnd: 5000, Q: 0.8, attack: 0.2, wet: 0.8 });
    [659.25, 830.6, 987.8, 1318.5].forEach((f, i) => bell(a, t + 0.32 + i * 0.05, f, 1.0, 0.08, [1, 2, 3], 0, 1));
    return 1.4;
  },
  purchase: (a, t) => {
    noise(a, t, { dur: 0.08, gain: 0.15, type: 'bandpass', freq: 1800, Q: 2, wet: 0.2 });
    bell(a, t + 0.05, 1568, 0.5, 0.11, [1, 2.4, 4], 0, 1);
    bell(a, t + 0.13, 2093, 0.7, 0.11, [1, 2.4, 4], 0, 1);
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(a, t + 0.3 + i * 0.06, f, 0.6, 0.05, [1, 2], 0, 1));
    return 1.0;
  },
  /* ---- the Dream Road: chests and picture cards ---- */
  chestRattle: (a, t) => {
    // something inside wants out: wood and coins, faster and faster
    [0, 0.13, 0.24, 0.33, 0.41, 0.48, 0.54].forEach((d, i) => {
      noise(a, t + d, { dur: 0.05, gain: 0.13, type: 'bandpass', freq: 420 + i * 60, Q: 2, wet: 0.1 });
      tone(a, t + d, { freq: 150 + i * 14, freqEnd: 90, dur: 0.06, gain: 0.13, wet: 0 });
      bell(a, t + d + 0.012, 2600 + (i % 3) * 420, 0.12, 0.022 + i * 0.004, [1, 2.7], 0, 0.6);
    });
    noise(a, t, { dur: 0.62, gain: 0.05, type: 'bandpass', freq: 500, freqEnd: 4200, Q: 1.2, attack: 0.5, wet: 0.5 });
    return 0.66;
  },
  chestOpen: (a, t, o) => {
    const rich = (o.pitch ?? 1) > 1;
    // latch, hinge, and then the light
    noise(a, t, { dur: 0.06, gain: 0.2, type: 'bandpass', freq: 1700, Q: 1.6, wet: 0.1 });
    tone(a, t, { freq: 190, freqEnd: 62, dur: 0.22, gain: 0.3, wet: 0.1 });
    tone(a, t + 0.02, { freq: 340, freqEnd: 760, dur: 0.2, gain: 0.035, type: 'triangle', wet: 0.4 });
    noise(a, t + 0.03, { dur: 1.2, gain: 0.07, type: 'highpass', freq: 5200, attack: 0.12, wet: 1 });
    const notes = rich ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093] : [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => bell(a, t + 0.06 + i * 0.05, f, 1.1, 0.085, [1, 2, 3.01], 0, 1));
    // coins raining down
    for (let i = 0; i < (rich ? 16 : 10); i++) bell(a, t + 0.35 + i * 0.07 + (i % 3) * 0.02, 2100 + ((i * 613) % 1500), 0.2, 0.026, [1, 2.6, 4.1], 0, 0.9);
    return 1.7;
  },
  /** a card turns over; `pitch` counts them */
  /** out of the sky: a whistle that comes closer */
  chestFall: (a, t) => {
    tone(a, t, { freq: 1500, freqEnd: 190, dur: 0.62, gain: 0.09, attack: 0.1, type: 'triangle', wet: 0.7 });
    noise(a, t, { dur: 0.64, gain: 0.12, type: 'bandpass', freq: 3200, freqEnd: 420, Q: 1.1, attack: 0.5, wet: 0.5 });
    return 0.66;
  },
  /** half a ton of gold on the floor */
  chestLand: (a, t) => {
    tone(a, t, { freq: 120, freqEnd: 30, dur: 0.6, gain: 0.46, wet: 0.15 });
    noise(a, t, { dur: 0.42, gain: 0.24, type: 'lowpass', freq: 1100, freqEnd: 110, wet: 0.4 });
    bell(a, t + 0.01, 190, 0.35, 0.14, [1, 2.3, 4.1, 6.2], 0, 0.4);
    for (let i = 0; i < 9; i++) bell(a, t + 0.05 + i * 0.045 + Math.random() * 0.02, 2100 + Math.random() * 1900, 0.18, 0.028, [1, 2.7], Math.random() - 0.5, 0.7);
    return 0.8;
  },
  /** a blow that breaks a chain; pitch 0, 1, 2 = harder every time */
  chestHit: (a, t, o) => {
    const n = o.pitch ?? 0;
    tone(a, t, { freq: 170 + n * 22, freqEnd: 40, dur: 0.34, gain: 0.38, wet: 0.15 });
    noise(a, t, { dur: 0.09, gain: 0.24, type: 'bandpass', freq: 1900 + n * 500, Q: 0.8, wet: 0.4 });
    noise(a, t, { dur: 0.3, gain: 0.12, type: 'highpass', freq: 4200, wet: 0.7 });
    bell(a, t, 620 + n * 90, 0.8, 0.09, [1, 1.47, 2.09, 2.56, 3.9], 0, 0.8);
    for (let i = 0; i < 12; i++) bell(a, t + 0.05 + i * 0.05 + Math.random() * 0.04, 1500 + Math.random() * 2600, 0.13, 0.03, [1, 2.32], (Math.random() - 0.5) * 1.4, 0.6);
    [392, 493.88, 587.33].forEach((f) => tone(a, t + 0.02, { freq: f * Math.pow(2, (n * 2) / 12), dur: 0.55, gain: 0.032, type: 'sawtooth', attack: 0.01, wet: 0.8 }));
    return 0.9;
  },
  /** everything winds up, faster and faster, and then nothing: `dur` seconds */
  chestCharge: (a, t, o) => {
    const d = o.dur ?? 2.4;
    noise(a, t, { dur: d, gain: 0.14, type: 'bandpass', freq: 180, freqEnd: 6200, Q: 1.3, attack: d * 0.94, wet: 0.6 });
    tone(a, t, { freq: 48, freqEnd: 210, dur: d, gain: 0.24, attack: d * 0.9, wet: 0.2 });
    for (const [f, det] of [
      [98, -7],
      [98, 8],
      [147, 0],
    ])
      tone(a, t, { freq: f, freqEnd: f * 6, dur: d, gain: 0.036, attack: d * 0.92, type: 'sawtooth', detune: det, wet: 0.6 });
    // ticks that run into one another
    let at = 0;
    let gap = 0.24;
    for (let i = 0; at < d - 0.05 && i < 46; i++) {
      const u = at / d;
      tone(a, t + at, { freq: 330 * Math.pow(2, u * 2.4), dur: 0.09, gain: 0.036 + u * 0.06, type: 'square', wet: 0.5, pan: i % 2 ? 0.35 : -0.35 });
      tone(a, t + at, { freq: 90 + u * 70, freqEnd: 50, dur: 0.09, gain: 0.09 + u * 0.13, wet: 0.05 });
      at += gap;
      gap = Math.max(0.045, gap * 0.9);
    }
    return d;
  },
  /** the bang itself; pitch 2 = something special is in it */
  chestBoom: (a, t, o) => {
    const rich = (o.pitch ?? 1) > 1;
    tone(a, t, { freq: 190, freqEnd: 26, dur: 1.5, gain: 0.5, glide: 0.8, wet: 0.2 });
    tone(a, t, { freq: 95, freqEnd: 34, dur: 0.9, gain: 0.2, type: 'triangle', wet: 0.1 });
    noise(a, t, { dur: 1.1, gain: 0.29, type: 'lowpass', freq: 5200, freqEnd: 160, wet: 0.7 });
    noise(a, t, { dur: 2.4, gain: 0.1, type: 'highpass', freq: 5400, attack: 0.01, wet: 1 });
    // a great open chord, and bells that run up it
    const root = rich ? 293.66 : 261.63;
    [0.5, 1, 1.25, 1.5, 2, 2.25, 3].forEach((k, i) => {
      tone(a, t + 0.03, { freq: root * k, dur: 2.7, gain: 0.034, type: 'sawtooth', attack: 0.03, detune: i % 2 ? 6 : -6, wet: 1, pan: ((i % 3) - 1) * 0.4 });
      tone(a, t + 0.03, { freq: root * k, dur: 2.9, gain: 0.04, type: 'triangle', attack: 0.05, wet: 1 });
    });
    for (let i = 0; i < (rich ? 14 : 10); i++) bell(a, t + 0.12 + i * 0.055, root * 2 * pentaRatio(i), 1, 0.045, [1, 2, 3.01], ((i % 5) - 2) * 0.25, 1);
    for (let i = 0; i < 22; i++) bell(a, t + 0.35 + Math.random() * 1.5, 1900 + Math.random() * 2600, 0.16, 0.022, [1, 2.7], Math.random() * 1.6 - 0.8, 0.8);
    return 3;
  },
  /** a comet spirals up; pitch = which one */
  orbRise: (a, t, o) => {
    const d = o.dur ?? 0.8;
    const f = 330 * pentaRatio(o.pitch ?? 0);
    tone(a, t, { freq: f, freqEnd: f * 3, dur: d, gain: 0.1, attack: d * 0.6, type: 'triangle', wet: 1 });
    noise(a, t, { dur: d, gain: 0.08, type: 'bandpass', freq: 900, freqEnd: 5200, Q: 1.6, attack: d * 0.7, wet: 0.8 });
    const n = Math.round(d / 0.075);
    for (let i = 0; i < n; i++) bell(a, t + i * 0.075, f * 2 * pentaRatio(i), 0.35, 0.035, [1, 2.01], i % 2 ? 0.5 : -0.5, 1);
    return d + 0.2;
  },
  /** a card that spins itself dizzy and then stops */
  cardSpin: (a, t, o) => {
    const d = o.dur ?? 1;
    let at = 0;
    let gap = 0.055;
    for (let i = 0; at < d && i < 22; i++) {
      noise(a, t + at, { dur: 0.07, gain: 0.13, type: 'bandpass', freq: 2600 - (at / d) * 1300, Q: 1.2, wet: 0.35, pan: i % 2 ? 0.4 : -0.4 });
      at += gap;
      gap *= 1.13;
    }
    tone(a, t + d * 0.55, { freq: 220, freqEnd: 660, dur: d * 0.5, gain: 0.07, attack: d * 0.4, type: 'triangle', wet: 0.8 });
    return d;
  },
  /** it turns over with a bang; pitch 0–4 = how good it is */
  cardSlam: (a, t, o) => {
    const n = o.pitch ?? 1;
    tone(a, t, { freq: 150, freqEnd: 38, dur: 0.4 + n * 0.08, gain: 0.32 + n * 0.035, wet: 0.15 });
    noise(a, t, { dur: 0.12, gain: 0.2, type: 'bandpass', freq: 1500, Q: 0.7, wet: 0.3 });
    if (n >= 2) noise(a, t, { dur: 0.9 + n * 0.2, gain: 0.06 + n * 0.012, type: 'highpass', freq: 5600, wet: 1 });
    const chords = [
      [523.25, 783.99],
      [440, 523.25, 659.25],
      [523.25, 659.25, 783.99, 1046.5],
      [587.33, 739.99, 880, 1174.7, 1480],
      [587.33, 739.99, 880, 1108.7, 1480, 1760],
    ];
    const notes = chords[Math.max(0, Math.min(4, Math.round(n)))];
    notes.forEach((f, i) => {
      bell(a, t + 0.02 + i * 0.045, f, 1.1 + n * 0.15, 0.062, [1, 2, 3.01], ((i % 3) - 1) * 0.3, 1);
      if (n >= 2) tone(a, t + 0.01, { freq: f / 2, dur: 1 + n * 0.25, gain: 0.024, type: 'sawtooth', attack: 0.015, detune: i % 2 ? 7 : -7, wet: 0.9 });
    });
    return 1.3;
  },
  /** NEW! */
  stamp: (a, t) => {
    tone(a, t, { freq: 210, freqEnd: 70, dur: 0.16, gain: 0.4, wet: 0.1 });
    noise(a, t, { dur: 0.05, gain: 0.26, type: 'bandpass', freq: 1200, Q: 0.9, wet: 0.2 });
    [1318.5, 1760].forEach((f, i) => bell(a, t + 0.03 + i * 0.06, f, 0.5, 0.06, [1, 2], 0, 1));
    return 0.5;
  },
  /** one coin on the counter; pitch climbs along */
  coinTick: (a, t, o) => {
    bell(a, t, 1318.5 * Math.pow(2, (o.pitch ?? 0) / 12), 0.2, 0.06, [1, 2.7], 0, 0.6);
    return 0.12;
  },
  /** badum */
  heartbeat: (a, t) => {
    for (const [d, g] of [
      [0, 0.5],
      [0.17, 0.38],
    ]) {
      tone(a, t + d, { freq: 74, freqEnd: 38, dur: 0.26, gain: g, wet: 0.2 });
      tone(a, t + d, { freq: 130, freqEnd: 60, dur: 0.1, gain: g * 0.4, type: 'triangle', wet: 0.1 });
    }
    return 0.5;
  },
  drumRoll: (a, t, o) => {
    const d = o.dur ?? 1.6;
    for (let x = 0, i = 0; x < d; x += 0.042, i++) {
      const u = x / d;
      noise(a, t + x, { dur: 0.055, gain: 0.05 + 0.15 * u * u, type: 'bandpass', freq: 1700 + u * 900, Q: 0.6, wet: 0.35, pan: i % 2 ? 0.2 : -0.2 });
      if (i % 2 === 0) tone(a, t + x, { freq: 165, freqEnd: 110, dur: 0.05, gain: 0.05 + 0.1 * u, wet: 0.1 });
    }
    noise(a, t, { dur: d, gain: 0.07, type: 'highpass', freq: 6400, attack: d * 0.9, wet: 1 });
    return d;
  },
  /** trumpets for something special; pitch = rarity 0–4, higher is longer and grander */
  fanfare: (a, t, o) => {
    const n = Math.max(0, Math.min(4, Math.round(o.pitch ?? 0)));
    const brass = (at: number, f: number, dur: number, g = 0.04) => {
      for (const det of [-8, 0, 9]) tone(a, t + at, { freq: f, dur, gain: g * 0.55, type: 'sawtooth', attack: 0.018, detune: det, wet: 0.9 });
      tone(a, t + at, { freq: f / 2, dur, gain: g, type: 'triangle', attack: 0.02, wet: 0.5 });
    };
    tone(a, t, { freq: 170, freqEnd: 30, dur: 1.3, gain: 0.42, glide: 0.7, wet: 0.2 });
    noise(a, t, { dur: 2 + n * 0.3, gain: 0.09, type: 'highpass', freq: 5000, wet: 1 });
    // ta-ta-ta-taaa
    const line: [number, number, number][] = [
      [0, 392, 0.16],
      [0.14, 392, 0.16],
      [0.28, 523.25, 0.16],
      [0.42, 659.25, n > 1 ? 0.34 : 1.3],
    ];
    if (n > 1) line.push([0.78, 587.33, 0.18], [0.94, 783.99, 1.5]);
    if (n > 2) line.push([1.26, 1046.5, 1.6]);
    line.forEach(([at, f, d]) => {
      brass(at, f, d);
      if (d > 0.3) [1.25, 1.5].forEach((k) => brass(at, f * k, d, 0.019));
    });
    const end = line[line.length - 1][0];
    [130.81, 196, 261.63, 329.63, 392].forEach((f) => tone(a, t + end, { freq: f, dur: 2.2, gain: 0.036, type: 'triangle', attack: 0.04, wet: 1 }));
    for (let i = 0; i < 9 + n * 3; i++) bell(a, t + 0.4 + i * 0.075, 1046.5 * pentaRatio(i % 10), 0.8, 0.04, [1, 2, 3.01], ((i % 5) - 2) * 0.3, 1);
    return 3;
  },
  /** a paw that is quicker than you */
  pawGrab: (a, t) => {
    noise(a, t, { dur: 0.2, gain: 0.18, type: 'bandpass', freq: 700, freqEnd: 2600, Q: 1, attack: 0.12, wet: 0.2 });
    tone(a, t + 0.2, { freq: 260, freqEnd: 120, dur: 0.1, gain: 0.24, wet: 0.05 });
    noise(a, t + 0.42, { dur: 0.26, gain: 0.16, type: 'bandpass', freq: 2400, freqEnd: 600, Q: 1, attack: 0.05, wet: 0.2 });
    return 0.7;
  },
  cardFlip: (a, t, o) => {
    noise(a, t, { dur: 0.09, gain: 0.13, type: 'bandpass', freq: 1500, freqEnd: 3600, Q: 1.1, wet: 0.2 });
    noise(a, t + 0.1, { dur: 0.03, gain: 0.12, type: 'highpass', freq: 2600, wet: 0.1 });
    bell(a, t + 0.11, 784 * pentaRatio(o.pitch ?? 0), 0.4, 0.06, [1, 2.01], 0, 1);
    return 0.5;
  },
  /** one that is new for the album */
  cardNew: (a, t, o) => {
    const f = 1046.5 * pentaRatio(o.pitch ?? 0);
    [1, 1.25, 1.5].forEach((k, i) => bell(a, t + i * 0.05, f * k, 0.6, 0.06, [1, 2, 3.01], 0, 1));
    noise(a, t, { dur: 0.35, gain: 0.03, type: 'highpass', freq: 7000, attack: 0.08, wet: 1 });
    return 0.7;
  },
  /** a piece of the puzzle drops into its place */
  pieceClick: (a, t) => {
    noise(a, t, { dur: 0.04, gain: 0.3, type: 'bandpass', freq: 1700, Q: 1.4, wet: 0.1 });
    tone(a, t, { freq: 230, freqEnd: 110, dur: 0.1, gain: 0.32, type: 'triangle', wet: 0.1 });
    [1174.7, 1568].forEach((f, i) => bell(a, t + 0.05 + i * 0.07, f, 0.5, 0.065, [1, 2.01], 0, 1));
    return 0.6;
  },
  /** a chest lands on the results */
  chestHop: (a, t) => {
    tone(a, t, { freq: 240, freqEnd: 620, dur: 0.12, gain: 0.16, wet: 0.2 });
    tone(a, t + 0.16, { freq: 170, freqEnd: 80, dur: 0.14, gain: 0.26, wet: 0.05 });
    noise(a, t + 0.16, { dur: 0.05, gain: 0.15, type: 'bandpass', freq: 700, Q: 1.4, wet: 0.1 });
    [1046.5, 1318.5, 1568].forEach((f, i) => bell(a, t + 0.2 + i * 0.055, f, 0.6, 0.07, [1, 2, 3], 0, 1));
    return 0.95;
  },
  /** paws on the road */
  roadStep: (a, t, o) => {
    tone(a, t, { freq: 300 * (o.pitch ?? 1), freqEnd: 170, dur: 0.055, gain: 0.1, wet: 0.15 });
    bell(a, t, 1568 * (o.pitch ?? 1), 0.16, 0.018, [1, 2], 0, 1);
    return 0.12;
  },
  error: (a, t) => {
    tone(a, t, { freq: 392, freqEnd: 330, dur: 0.13, gain: 0.14, type: 'triangle', wet: 0.2 });
    tone(a, t + 0.12, { freq: 311, freqEnd: 262, dur: 0.18, gain: 0.12, type: 'triangle', wet: 0.2 });
    return 0.32;
  },
  boxShake: (a, t) => {
    noise(a, t, { dur: 0.16, gain: 0.12, type: 'lowpass', freq: 900, wet: 0.1 });
    tone(a, t, { freq: 110, freqEnd: 80, dur: 0.1, gain: 0.12, wet: 0 });
    return 0.2;
  },
  boxOpen: (a, t) => {
    // cardboard flaps: two soft papery thwacks + low thump + crinkle
    noise(a, t, { dur: 0.09, gain: 0.24, type: 'bandpass', freq: 650, Q: 1.3, wet: 0.2 });
    noise(a, t + 0.08, { dur: 0.1, gain: 0.2, type: 'bandpass', freq: 820, Q: 1.3, wet: 0.2 });
    tone(a, t, { freq: 120, freqEnd: 70, dur: 0.16, gain: 0.24, wet: 0.05 });
    for (let i = 0; i < 5; i++) noise(a, t + 0.14 + i * 0.03, { dur: 0.04, gain: 0.05, type: 'highpass', freq: 3500 + i * 300, wet: 0.3 });
    return 0.35;
  },
  itemPop: (a, t) => {
    tone(a, t, { freq: 280, freqEnd: 980, dur: 0.14, gain: 0.18, glide: 0.09, wet: 0.4 });
    bell(a, t + 0.08, 1568, 0.35, 0.06, [1, 2], 0, 1);
    return 0.4;
  },
  wrong: (a, t) => {
    tone(a, t, { freq: 420, freqEnd: 240, dur: 0.18, gain: 0.14, type: 'sine', wet: 0.2 });
    tone(a, t + 0.15, { freq: 300, freqEnd: 330, dur: 0.12, gain: 0.07, type: 'sine', wet: 0.2 });
    return 0.3;
  },
  sparkle: (a, t, o) => {
    const base = 1568 * (o.pitch ?? 1);
    [0, 2, 4].forEach((s, i) => bell(a, t + i * 0.045, base * pentaRatio(s), 0.35, 0.05, [1, 2.01], 0, 1));
    return 0.45;
  },
  /** a soft marimba note; `pitch` is a pentatonic step, so placements play a tune */
  chime: (a, t, o) => {
    const f = 523.25 * pentaRatio(o.pitch ?? 0);
    const g = o.gain ?? 1;
    tone(a, t, { freq: f, dur: 0.55, gain: 0.11 * g, attack: 0.003, wet: 0.7, pan: o.pan });
    tone(a, t, { freq: f * 4, dur: 0.09, gain: 0.03 * g, attack: 0.002, wet: 0.7, pan: o.pan });
    tone(a, t, { freq: f * 2, dur: 0.3, gain: 0.035 * g, type: 'triangle', wet: 0.9, pan: o.pan });
    return 0.6;
  },
  /** the dragged thing finds its spot: a small magnetic clunk */
  snap: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 1500 * p, freqEnd: 2600 * p, dur: 0.06, gain: 0.05, wet: 0.4, glide: 0.04 });
    tone(a, t, { freq: 160, freqEnd: 110, dur: 0.07, gain: 0.08, wet: 0.05 });
    return 0.08;
  },
  /** Dream Rooms: colour runs out over the floor (a breath of air with a glimmer in it) */
  drWake: (a, t, o) => {
    const g = o.gain ?? 1;
    noise(a, t, { dur: 0.7, gain: 0.035 * g, type: 'bandpass', freq: 500, freqEnd: 3800, Q: 0.7, attack: 0.2, wet: 0.9 });
    bell(a, t + 0.16, 1046.5 * (o.pitch ?? 1), 0.9, 0.022 * g, [1, 1.5, 2], 0, 1);
    return 0.8;
  },
  /** a lamp goes on */
  drLamp: (a, t) => {
    noise(a, t, { dur: 0.025, gain: 0.16, type: 'bandpass', freq: 2600, Q: 2, wet: 0.1 });
    [523.25, 784, 1318.5].forEach((f, i) => bell(a, t + 0.05 + i * 0.03, f, 0.9, 0.035, [1, 2], 0, 1));
    return 0.9;
  },
  /** little bubbles */
  drBubbles: (a, t) => {
    for (let i = 0; i < 6; i++) tone(a, t + i * 0.055 + Math.random() * 0.02, { freq: 420 + Math.random() * 500, freqEnd: 900 + Math.random() * 800, dur: 0.07, gain: 0.07, glide: 0.06, wet: 0.5 });
    return 0.45;
  },
  /** an instrument tries itself out; `pitch` is a pentatonic step */
  drTune: (a, t, o) => {
    const p = o.pitch ?? 0;
    [0, 2, 4, 7].forEach((s, i) => {
      const f = 392 * pentaRatio(p + s);
      tone(a, t + i * 0.11, { freq: f, dur: 0.5, gain: 0.08, type: 'triangle', attack: 0.004, wet: 0.8 });
      tone(a, t + i * 0.11, { freq: f * 2, dur: 0.25, gain: 0.025, attack: 0.003, wet: 0.8 });
    });
    return 0.95;
  },
  /** hot and tasty */
  drSteam: (a, t) => {
    noise(a, t, { dur: 0.5, gain: 0.05, type: 'highpass', freq: 3600, attack: 0.12, wet: 0.5 });
    tone(a, t + 0.04, { freq: 880, freqEnd: 1174, dur: 0.22, gain: 0.03, wet: 0.7 });
    return 0.5;
  },
  /** a plant shoots up, a toy jumps */
  drBoing: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 210 * p, freqEnd: 640 * p, dur: 0.16, gain: 0.09, glide: 0.13, wet: 0.3 });
    tone(a, t + 0.16, { freq: 520 * p, freqEnd: 390 * p, dur: 0.12, gain: 0.05, wet: 0.3 });
    return 0.3;
  },
  /** Dudley thinks of something */
  drWish: (a, t) => {
    bell(a, t, 987.77, 0.5, 0.06, [1, 2], 0, 1);
    bell(a, t + 0.13, 1318.5, 0.7, 0.06, [1, 2], 0, 1);
    return 0.8;
  },
  /** ... and there it is */
  drWishDone: (a, t) => {
    [783.99, 987.77, 1318.5, 1568].forEach((f, i) => bell(a, t + i * 0.07, f, 0.6, 0.06, [1, 2, 3.01], 0, 1));
    return 0.9;
  },
  /** wrapping paper */
  drUnwrap: (a, t) => {
    for (let i = 0; i < 7; i++) noise(a, t + i * 0.024, { dur: 0.05, gain: 0.1, type: 'highpass', freq: 2200 + i * 420, wet: 0.3 });
    [1046.5, 1568, 2093].forEach((f, i) => bell(a, t + 0.12 + i * 0.05, f, 0.5, 0.05, [1, 2], 0, 1));
    return 0.7;
  },
  /** the paw is full */
  drMagicReady: (a, t) => {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(a, t + i * 0.06, f, 0.9, 0.055, [1, 2, 3.01], 0, 1));
    noise(a, t, { dur: 0.9, gain: 0.03, type: 'highpass', freq: 6500, attack: 0.3, wet: 1 });
    return 1.2;
  },
  /** everything takes off and swirls around the room */
  drMagic: (a, t) => {
    noise(a, t, { dur: 1.5, gain: 0.12, type: 'bandpass', freq: 260, freqEnd: 3400, Q: 0.8, attack: 0.5, wet: 0.7 });
    tone(a, t, { freq: 130, freqEnd: 523, dur: 1.2, gain: 0.07, type: 'triangle', glide: 1.1, attack: 0.2, wet: 0.6 });
    for (let i = 0; i < 12; i++) bell(a, t + 0.1 + i * 0.085, 523.25 * pentaRatio(i), 0.4, 0.03, [1, 2], Math.sin(i * 1.1) * 0.6, 1);
    return 1.7;
  },
  /** a group (a shelf and everything on it) is complete */
  setDone: (a, t) => {
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(a, t + i * 0.055, f, 0.7, 0.06, [1, 2, 3.01], 0, 1));
    noise(a, t, { dur: 0.6, gain: 0.04, type: 'highpass', freq: 7000, attack: 0.15, wet: 1 });
    return 0.9;
  },
  /** halfway & almost-there fanfare */
  milestone: (a, t) => {
    [
      [659.25, 783.99, 1046.5],
      [783.99, 987.77, 1318.5],
    ].forEach((c, ci) => c.forEach((f, i) => bell(a, t + ci * 0.16 + i * 0.03, f, ci ? 1.1 : 0.5, 0.06, [1, 2, 3.01], 0, 1)));
    return 1.3;
  },
  /** party popper */
  confetti: (a, t) => {
    noise(a, t, { dur: 0.08, gain: 0.2, type: 'bandpass', freq: 1600, Q: 0.7, wet: 0.3 });
    tone(a, t, { freq: 300, freqEnd: 1200, dur: 0.1, gain: 0.08, wet: 0.3, glide: 0.08 });
    for (let i = 0; i < 6; i++) noise(a, t + 0.06 + i * 0.035, { dur: 0.05, gain: 0.04, type: 'highpass', freq: 4500 + i * 500, wet: 0.6 });
    return 0.4;
  },
  hint: (a, t) => {
    [1046.5, 1568, 2093].forEach((f, i) => bell(a, t + i * 0.09, f, 0.6, 0.07, [1, 2], 0, 1));
    return 0.8;
  },
  undo: (a, t) => {
    noise(a, t, { dur: 0.16, gain: 0.08, type: 'bandpass', freq: 2400, freqEnd: 600, Q: 1.2, wet: 0.3 });
    tone(a, t, { freq: 700, freqEnd: 420, dur: 0.14, gain: 0.07, wet: 0.2 });
    return 0.2;
  },
  whoosh: (a, t) => {
    noise(a, t, { dur: 0.35, gain: 0.1, type: 'bandpass', freq: 300, freqEnd: 2400, Q: 0.9, attack: 0.12, wet: 0.4 });
    return 0.4;
  },
  gemSelect: (a, t, o) => {
    const p = o.pitch ?? 1;
    [1568, 2349, 3136].forEach((f, i) => tone(a, t + i * 0.012, { freq: f * p, dur: 0.5, gain: 0.05, attack: 0.02, wet: 1, detune: (i - 1) * 6 }));
    noise(a, t, { dur: 0.3, gain: 0.03, type: 'highpass', freq: 7000, attack: 0.05, wet: 1 });
    return 0.5;
  },
  gemLand: (a, t, o) => {
    const step = o.pitch ?? 0;
    const f = 1046.5 * pentaRatio(step);
    tone(a, t, { freq: f, dur: 0.16, gain: 0.075 * (o.gain ?? 1), wet: 0.9, pan: o.pan });
    tone(a, t, { freq: f * 2.71, dur: 0.07, gain: 0.03 * (o.gain ?? 1), wet: 0.9, pan: o.pan });
    return 0.18;
  },
  gemStore: (a, t, o) => {
    const f = 660 * pentaRatio(o.pitch ?? 0);
    tone(a, t, { freq: f, dur: 0.12, gain: 0.07, wet: 0.5, type: 'triangle' });
    noise(a, t, { dur: 0.03, gain: 0.04, type: 'highpass', freq: 5000, wet: 0.2 });
    return 0.14;
  },
  colorDone: (a, t) => {
    [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(a, t + i * 0.075, f, 1.0, 0.085, [1, 2, 3.01], 0, 1));
    [783.99, 987.77, 1174.66].forEach((f) => tone(a, t + 0.35, { freq: f, dur: 1.2, gain: 0.035, attack: 0.08, wet: 1 }));
    return 1.6;
  },
  slotUnlock: (a, t) => {
    tone(a, t, { freq: 200, freqEnd: 600, dur: 0.12, gain: 0.15, wet: 0.3 });
    bell(a, t + 0.1, 1318.5, 0.6, 0.08, [1, 2, 3], 0, 1);
    return 0.7;
  },
  levelComplete: (a, t) => {
    a.duck(0.15, 3.2);
    const chords = [
      [523.25, 659.25, 783.99],
      [587.33, 739.99, 880.0],
      [659.25, 830.61, 987.77],
      [783.99, 987.77, 1174.66, 1567.98],
    ];
    chords.forEach((c, ci) => {
      c.forEach((f, i) => bell(a, t + ci * 0.32 + i * 0.05, f, ci === 3 ? 2.2 : 0.9, 0.07, [1, 2, 3.01], 0, 1));
      c.forEach((f) => tone(a, t + ci * 0.32, { freq: f / 2, dur: ci === 3 ? 2.4 : 0.7, gain: 0.03, attack: 0.05, type: 'triangle', wet: 1 }));
    });
    noise(a, t + 0.96, { dur: 1.6, gain: 0.05, type: 'highpass', freq: 6500, attack: 0.2, wet: 1 });
    return 3.2;
  },
  record: (a, t) => {
    for (let i = 0; i < 10; i++) bell(a, t + i * 0.035, 880 * pentaRatio(i), 0.5, 0.045, [1, 2], 0, 1);
    [1046.5, 1318.5, 1568, 2093].forEach((f) => tone(a, t + 0.4, { freq: f, dur: 1.6, gain: 0.04, attack: 0.05, wet: 1 }));
    return 2;
  },
  leaderboard: (a, t) => {
    for (let i = 0; i < 6; i++) bell(a, t + i * 0.05, 659.25 * pentaRatio(i), 0.6, 0.05, [1, 2], 0, 1);
    noise(a, t, { dur: 0.5, gain: 0.04, type: 'bandpass', freq: 3000, Q: 0.6, attack: 0.15, wet: 1 });
    return 0.9;
  },
  trophy: (a, t) => {
    bell(a, t, 1318.5, 0.8, 0.1, [1, 2.4, 3.9], 0, 1);
    bell(a, t + 0.08, 1975.5, 0.9, 0.08, [1, 2.4], 0, 1);
    return 1;
  },
  meow: (a, t, o) => {
    const ctx = a.ctx!;
    const p = o.pitch ?? 1;
    const dur = 0.42;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520 * p, t);
    osc.frequency.linearRampToValueAtTime(760 * p, t + 0.12);
    osc.frequency.linearRampToValueAtTime(560 * p, t + dur);
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.value = 6;
    f1.frequency.setValueAtTime(500, t);
    f1.frequency.linearRampToValueAtTime(900, t + 0.15);
    f1.frequency.linearRampToValueAtTime(650, t + dur);
    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.Q.value = 8;
    f2.frequency.setValueAtTime(2300, t);
    f2.frequency.linearRampToValueAtTime(1300, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.05);
    g.gain.setValueAtTime(0.3, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const sum = ctx.createGain();
    sum.gain.value = 1;
    osc.connect(f1).connect(sum);
    osc.connect(f2).connect(sum);
    sum.connect(g).connect(a.out(0, 0.5));
    osc.start(t);
    osc.stop(t + dur + 0.05);
    return dur;
  },
  purr: (a, t) => {
    const ctx = a.ctx!;
    const dur = 1.4;
    const src = ctx.createBufferSource();
    src.buffer = a.noise();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    const am = ctx.createGain();
    am.gain.value = 0;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 26;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.5;
    lfo.connect(lfoGain).connect(am.gain);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.25);
    g.gain.setValueAtTime(0.5, t + dur - 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp).connect(am).connect(g).connect(a.out(0, 0));
    src.start(t);
    lfo.start(t);
    src.stop(t + dur);
    lfo.stop(t + dur);
    return dur;
  },
  /* --- Dream Blocks --- */
  blockPick: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 420 * p, freqEnd: 720 * p, dur: 0.09, gain: 0.12, glide: 0.06, wet: 0.3 });
    noise(a, t, { dur: 0.05, gain: 0.05, type: 'highpass', freq: 3800, wet: 0.2 });
    return 0.1;
  },
  /** a cushion plopping onto a mattress, with a tiny wooden knock in it */
  blockLand: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 210 * p, freqEnd: 92 * p, dur: 0.15, gain: 0.32, glide: 0.09, wet: 0.12 });
    bell(a, t, 640 * p, 0.09, 0.09, [1, 2.4], 0, 0.3);
    noise(a, t, { dur: 0.07, gain: 0.15, type: 'lowpass', freq: 1100, wet: 0.12 });
    return 0.18;
  },
  blockDeal: (a, t, o) => {
    const f = 587.33 * pentaRatio(o.pitch ?? 0);
    tone(a, t, { freq: f, dur: 0.16, gain: 0.07, type: 'triangle', wet: 0.6 });
    tone(a, t, { freq: 240, freqEnd: 420, dur: 0.07, gain: 0.06, wet: 0.2 });
    return 0.18;
  },
  /** one block bursting; `pitch` is a step, so a line runs up the scale */
  blockPop: (a, t, o) => {
    const f = 698.46 * pentaRatio(o.pitch ?? 0);
    const g = o.gain ?? 1;
    tone(a, t, { freq: f * 0.7, freqEnd: f * 1.5, dur: 0.06, gain: 0.1 * g, glide: 0.04, wet: 0.5 });
    noise(a, t, { dur: 0.025, gain: 0.08 * g, type: 'highpass', freq: 3200, wet: 0.2 });
    return 0.08;
  },
  /** a whole line: a warm chord that climbs with the streak */
  blockClear: (a, t, o) => {
    const s = o.pitch ?? 0;
    const g = o.gain ?? 1;
    const root = 392 * pentaRatio(Math.min(9, s));
    [1, 5 / 4, 3 / 2, 2].forEach((r, i) => bell(a, t + i * 0.04, root * r, 0.85, 0.085 * g, [1, 2, 3.01], 0, 1));
    tone(a, t, { freq: root / 2, dur: 0.55, gain: 0.1 * g, type: 'triangle', wet: 0.6 });
    noise(a, t, { dur: 0.45, gain: 0.07 * g, type: 'bandpass', freq: 900, freqEnd: 6500, Q: 0.7, attack: 0.05, wet: 0.8 });
    return 1;
  },
  glint: (a, t, o) => {
    const f = 1568 * pentaRatio(o.pitch ?? 0);
    bell(a, t, f, 0.3, 0.045, [1, 2.01], 0, 1);
    return 0.3;
  },
  pawSwipe: (a, t) => {
    noise(a, t, { dur: 0.55, gain: 0.3, type: 'bandpass', freq: 260, freqEnd: 2600, Q: 0.7, attack: 0.2, wet: 0.4 });
    tone(a, t + 0.08, { freq: 90, freqEnd: 190, dur: 0.4, gain: 0.14, wet: 0.2 });
    return 0.6;
  },
  munch: (a, t) => {
    for (let i = 0; i < 3; i++) {
      noise(a, t + i * 0.11, { dur: 0.055, gain: 0.16, type: 'bandpass', freq: 1500 - i * 180, Q: 1.4, wet: 0.15 });
      tone(a, t + i * 0.11, { freq: 260 - i * 20, freqEnd: 170, dur: 0.05, gain: 0.08, wet: 0.1 });
    }
    return 0.4;
  },
  catReady: (a, t) => {
    [784, 988, 1175, 1568, 1976].forEach((f, i) => bell(a, t + i * 0.06, f, 0.8, 0.07, [1, 2, 3.01], 0, 1));
    return 1.1;
  },
  /** the quilt falls asleep: a lullaby running down */
  nap: (a, t) => {
    a.duck(0.3, 3);
    [1046.5, 880, 783.99, 659.25, 587.33, 523.25].forEach((f, i) => bell(a, t + i * 0.24, f, 1.1, 0.075, [1, 2, 3.01], 0, 1));
    [261.63, 329.63, 392].forEach((f) => tone(a, t + 1.44, { freq: f, dur: 1.6, gain: 0.05, attack: 0.1, type: 'triangle', wet: 1 }));
    return 3;
  },

  /* --- Fridge Dreams: little sounds up close --- */
  /** sliding along a glass shelf: tk-tk-tk */
  shelfSlide: (a, t, o) => {
    const p = o.pitch ?? 1;
    for (let i = 0; i < 4; i++) {
      noise(a, t + i * 0.033, { dur: 0.018, gain: 0.13 * (o.gain ?? 1), type: 'bandpass', freq: 2500 * p + i * 160, Q: 2.4, wet: 0.12 });
      tone(a, t + i * 0.033, { freq: 1050 * p + i * 60, dur: 0.018, gain: 0.05 * (o.gain ?? 1), wet: 0.1 });
    }
    return 0.15;
  },
  /** the click of something that fits exactly */
  fitClick: (a, t, o) => {
    const p = o.pitch ?? 1;
    noise(a, t, { dur: 0.012, gain: 0.3, type: 'bandpass', freq: 3400 * p, Q: 1.2, wet: 0.1 });
    tone(a, t, { freq: 1700 * p, freqEnd: 900 * p, dur: 0.03, gain: 0.14, wet: 0.15 });
    noise(a, t + 0.045, { dur: 0.016, gain: 0.2, type: 'bandpass', freq: 2300 * p, Q: 1.4, wet: 0.1 });
    tone(a, t + 0.045, { freq: 230, freqEnd: 130, dur: 0.07, gain: 0.2, wet: 0.08 });
    return 0.13;
  },
  /** the rubber seal lets go, the light comes on */
  fridgeOpen: (a, t) => {
    noise(a, t, { dur: 0.09, gain: 0.26, type: 'lowpass', freq: 520, wet: 0.1 });
    tone(a, t, { freq: 130, freqEnd: 70, dur: 0.12, gain: 0.26, wet: 0.1 });
    noise(a, t + 0.08, { dur: 0.5, gain: 0.07, type: 'bandpass', freq: 500, freqEnd: 1700, Q: 0.7, attack: 0.15, wet: 0.4 });
    [1318.5, 1760].forEach((f, i) => bell(a, t + 0.34 + i * 0.07, f, 0.5, 0.045, [1, 2], 0, 0.8));
    return 0.9;
  },
  fridgeClose: (a, t) => {
    noise(a, t, { dur: 0.3, gain: 0.07, type: 'bandpass', freq: 1500, freqEnd: 420, Q: 0.8, attack: 0.1, wet: 0.3 });
    tone(a, t + 0.28, { freq: 118, freqEnd: 52, dur: 0.24, gain: 0.42, wet: 0.15 });
    noise(a, t + 0.28, { dur: 0.08, gain: 0.26, type: 'lowpass', freq: 700, wet: 0.15 });
    noise(a, t + 0.31, { dur: 0.16, gain: 0.05, type: 'lowpass', freq: 300, wet: 0.1 });
    return 0.6;
  },
  /** wooden doors, a lid or a rolling blind */
  cupboardOpen: (a, t) => {
    tone(a, t, { freq: 210, freqEnd: 150, dur: 0.07, gain: 0.2, wet: 0.12 });
    for (let i = 0; i < 9; i++) noise(a, t + 0.05 + i * 0.045, { dur: 0.035, gain: 0.05 + (i % 2) * 0.02, type: 'bandpass', freq: 620 + i * 95, Q: 3, wet: 0.2 });
    [1046.5, 1568].forEach((f, i) => bell(a, t + 0.46 + i * 0.07, f, 0.45, 0.045, [1, 2], 0, 0.8));
    return 0.9;
  },
  cupboardClose: (a, t) => {
    for (let i = 0; i < 6; i++) noise(a, t + i * 0.045, { dur: 0.035, gain: 0.05, type: 'bandpass', freq: 1150 - i * 95, Q: 3, wet: 0.2 });
    tone(a, t + 0.28, { freq: 190, freqEnd: 95, dur: 0.14, gain: 0.36, wet: 0.15 });
    noise(a, t + 0.28, { dur: 0.05, gain: 0.2, type: 'bandpass', freq: 900, Q: 1.2, wet: 0.15 });
    tone(a, t + 0.37, { freq: 230, freqEnd: 140, dur: 0.07, gain: 0.13, wet: 0.15 });
    return 0.6;
  },
  shelfDone: (a, t, o) => {
    const root = 659.25 * pentaRatio(o.pitch ?? 0);
    [1, 5 / 4, 3 / 2, 2].forEach((r, i) => bell(a, t + i * 0.05, root * r, 0.7, 0.065, [1, 2.01, 3], 0, 1));
    noise(a, t, { dur: 0.5, gain: 0.04, type: 'highpass', freq: 6500, attack: 0.12, wet: 1 });
    return 0.8;
  },
  basketDown: (a, t) => {
    tone(a, t, { freq: 150, freqEnd: 80, dur: 0.14, gain: 0.24, wet: 0.1 });
    for (let i = 0; i < 6; i++) noise(a, t + 0.01 + i * 0.024, { dur: 0.03, gain: 0.08, type: 'bandpass', freq: 1300 + i * 170, Q: 2.2, wet: 0.15 });
    return 0.25;
  },

  /* --- Dream Wars: a toy box at war, so everything squeaks, pops and rings --- */
  /** very soft: it sounds seven times a second */
  warsPew: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 1180 * p, freqEnd: 520 * p, dur: 0.06, gain: 0.035, glide: 0.05, type: 'triangle', wet: 0.15 });
    return 0.06;
  },
  warsHit: (a, t, o) => {
    tone(a, t, { freq: 340 * (o.pitch ?? 1), freqEnd: 210, dur: 0.05, gain: 0.06, glide: 0.03, wet: 0.1 });
    return 0.05;
  },
  /** pops in a row climb the scale */
  warsPop: (a, t, o) => {
    const f = 523.25 * pentaRatio(o.pitch ?? 0);
    const g = o.gain ?? 1;
    tone(a, t, { freq: f * 0.6, freqEnd: f * 1.4, dur: 0.08, gain: 0.13 * g, glide: 0.05, wet: 0.35 });
    bell(a, t + 0.01, f, 0.22, 0.05 * g, [1, 2.01], 0, 0.7);
    noise(a, t, { dur: 0.05, gain: 0.09 * g, type: 'highpass', freq: 2600, wet: 0.25 });
    return 0.2;
  },
  warsCrack: (a, t) => {
    noise(a, t, { dur: 0.16, gain: 0.2, type: 'lowpass', freq: 1500, freqEnd: 300, wet: 0.2 });
    tone(a, t, { freq: 150, freqEnd: 60, dur: 0.18, gain: 0.24, glide: 0.12, wet: 0.15 });
    return 0.2;
  },
  warsBang: (a, t) => {
    noise(a, t, { dur: 0.42, gain: 0.3, type: 'lowpass', freq: 2200, freqEnd: 160, wet: 0.35 });
    tone(a, t, { freq: 130, freqEnd: 42, dur: 0.4, gain: 0.36, glide: 0.25, wet: 0.2 });
    [1318.5, 1568, 2093].forEach((f, i) => bell(a, t + 0.05 + i * 0.04, f, 0.4, 0.035, [1, 2], 0, 1));
    return 0.5;
  },
  warsDust: (a, t, o) => {
    bell(a, t, 1760 * (o.pitch ?? 1), 0.16, 0.035, [1, 2.01], 0, 0.8);
    return 0.12;
  },
  warsPower: (a, t) => {
    [0, 2, 4, 7].forEach((n, i) => {
      const f = 523.25 * pentaRatio(n);
      tone(a, t + i * 0.055, { freq: f, freqEnd: f * 1.02, dur: 0.16, gain: 0.09, type: 'triangle', wet: 0.6 });
      bell(a, t + i * 0.055, f * 2, 0.35, 0.045, [1, 2], 0, 1);
    });
    noise(a, t, { dur: 0.35, gain: 0.05, type: 'highpass', freq: 5200, attack: 0.12, wet: 0.8 });
    return 0.6;
  },
  warsLaser: (a, t) => {
    tone(a, t, { freq: 180, freqEnd: 1400, dur: 0.5, gain: 0.12, glide: 0.4, type: 'sawtooth', wet: 0.4 });
    tone(a, t, { freq: 361, freqEnd: 2810, dur: 0.5, gain: 0.05, glide: 0.4, type: 'triangle', wet: 0.6 });
    [0, 2, 4, 5, 7, 9].forEach((n, i) => bell(a, t + 0.16 + i * 0.05, 1046.5 * pentaRatio(n), 0.5, 0.04, [1, 2], 0, 1));
    return 0.9;
  },
  warsHeart: (a, t) => {
    [659.25, 830.61, 987.77, 1318.5].forEach((f, i) => bell(a, t + i * 0.085, f, 0.7, 0.085, [1, 2, 3], 0, 0.9));
    return 0.9;
  },
  warsFish: (a, t) => {
    noise(a, t, { dur: 0.14, gain: 0.05, type: 'bandpass', freq: 700, freqEnd: 2400, Q: 1.2, wet: 0.2 });
    tone(a, t, { freq: 300, freqEnd: 680, dur: 0.09, gain: 0.04, wet: 0.2 });
    return 0.14;
  },
  warsWarn: (a, t) => {
    [0, 0.13].forEach((d) => tone(a, t + d, { freq: 880, freqEnd: 860, dur: 0.09, gain: 0.07, type: 'square', wet: 0.2 }));
    return 0.25;
  },
  warsCharge: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 110 * p, freqEnd: 330 * p, dur: 0.55, gain: 0.1, glide: 0.5, type: 'sawtooth', attack: 0.15, wet: 0.3 });
    return 0.55;
  },
  warsBoss: (a, t) => {
    a.duck(0.3, 2.2);
    [0, 0.42, 0.84].forEach((d) => {
      tone(a, t + d, { freq: 233, freqEnd: 220, dur: 0.3, gain: 0.15, type: 'sawtooth', wet: 0.35 });
      tone(a, t + d, { freq: 311, freqEnd: 294, dur: 0.3, gain: 0.1, type: 'square', wet: 0.35 });
    });
    tone(a, t + 1.2, { freq: 82, freqEnd: 41, dur: 1, gain: 0.34, wet: 0.4 });
    noise(a, t + 1.2, { dur: 0.8, gain: 0.14, type: 'lowpass', freq: 700, freqEnd: 90, wet: 0.5 });
    return 2.2;
  },
  /** he lands: the whole sky jumps */
  warsSlam: (a, t) => {
    a.duck(0.35, 0.9);
    tone(a, t, { freq: 120, freqEnd: 28, dur: 0.9, gain: 0.5, glide: 0.35, wet: 0.3 });
    noise(a, t, { dur: 0.6, gain: 0.34, type: 'lowpass', freq: 2600, freqEnd: 90, wet: 0.4 });
    for (const [i, f] of [196, 277, 392].entries()) bell(a, t + 0.01, f, 0.9 - i * 0.2, 0.09, [1, 2.76, 5.4], 0, 0.9);
    return 1;
  },
  warsRage: (a, t) => {
    a.duck(0.35, 1.2);
    tone(a, t, { freq: 70, freqEnd: 190, dur: 0.9, gain: 0.24, glide: 0.8, type: 'sawtooth', attack: 0.08, wet: 0.4 });
    tone(a, t, { freq: 74, freqEnd: 201, dur: 0.9, gain: 0.18, glide: 0.8, type: 'square', attack: 0.08, wet: 0.4 });
    // the kettle boils over
    noise(a, t + 0.1, { dur: 1, gain: 0.12, type: 'bandpass', freq: 2600, freqEnd: 6200, Q: 3, attack: 0.3, wet: 0.6 });
    tone(a, t + 0.2, { freq: 1500, freqEnd: 2500, dur: 0.8, gain: 0.05, attack: 0.25, wet: 0.7 });
    return 1.2;
  },
  /** a turbine that starts up */
  bossVacuum: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 90 * p, freqEnd: 640 * p, dur: 1, gain: 0.15, glide: 0.6, type: 'sawtooth', attack: 0.06, wet: 0.3 });
    tone(a, t, { freq: 137 * p, freqEnd: 970 * p, dur: 1, gain: 0.07, glide: 0.6, type: 'triangle', attack: 0.06, wet: 0.4 });
    noise(a, t, { dur: 1.1, gain: 0.2, type: 'bandpass', freq: 320 * p, freqEnd: 2600 * p, Q: 1.4, attack: 0.2, wet: 0.35 });
    return 1.1;
  },
  /** a bugle with a cucumber in it */
  bossCucumber: (a, t, o) => {
    const p = o.pitch ?? 1;
    [392, 523.25, 659.25, 523.25, 783.99].forEach((f, i) => {
      const d = [0, 0.13, 0.26, 0.39, 0.5][i];
      const n = i === 4 ? 0.5 : 0.13;
      tone(a, t + d, { freq: f * p, freqEnd: f * p * (i === 4 ? 0.94 : 1.01), dur: n, gain: 0.13, type: 'square', attack: 0.012, wet: 0.4 });
      tone(a, t + d, { freq: f * p * 2.01, dur: n, gain: 0.04, type: 'sawtooth', attack: 0.012, wet: 0.4 });
    });
    return 1;
  },
  /** somebody very old and very heavy is woken up */
  bossMoon: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 170 * p, freqEnd: 74 * p, dur: 1.1, gain: 0.26, glide: 0.9, type: 'sawtooth', attack: 0.12, wet: 0.5 });
    tone(a, t, { freq: 86 * p, freqEnd: 38 * p, dur: 1.2, gain: 0.3, glide: 0.9, attack: 0.1, wet: 0.4 });
    noise(a, t + 0.05, { dur: 0.9, gain: 0.12, type: 'bandpass', freq: 700 * p, freqEnd: 260, Q: 2.4, attack: 0.15, wet: 0.5 });
    return 1.2;
  },
  /** WOOF. WOOF. */
  bossWoof: (a, t, o) => {
    const p = o.pitch ?? 1;
    for (const d of [0, 0.24]) {
      tone(a, t + d, { freq: 330 * p, freqEnd: 105 * p, dur: 0.2, gain: 0.26, glide: 0.13, type: 'sawtooth', attack: 0.012, wet: 0.35 });
      tone(a, t + d, { freq: 160 * p, freqEnd: 62 * p, dur: 0.22, gain: 0.3, glide: 0.14, type: 'square', attack: 0.01, wet: 0.3 });
      noise(a, t + d, { dur: 0.13, gain: 0.22, type: 'bandpass', freq: 950 * p, freqEnd: 380, Q: 1.1, wet: 0.35 });
    }
    return 0.6;
  },
  /** bubbles from very deep down */
  bossKraken: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 62 * p, freqEnd: 128 * p, dur: 1.1, gain: 0.26, glide: 0.6, type: 'sawtooth', attack: 0.1, wet: 0.5 });
    for (let i = 0; i < 7; i++) tone(a, t + i * 0.13, { freq: (150 + (i % 3) * 60) * p, freqEnd: (320 + (i % 2) * 130) * p, dur: 0.14, gain: 0.15, glide: 0.1, wet: 0.6 });
    noise(a, t, { dur: 0.9, gain: 0.1, type: 'lowpass', freq: 500, freqEnd: 180, attack: 0.1, wet: 0.5 });
    return 1.1;
  },
  /** QUACK, through a megaphone */
  bossDuck: (a, t, o) => {
    const p = o.pitch ?? 1;
    for (const [d, n] of [
      [0, 0.17],
      [0.21, 0.34],
    ] as const) {
      tone(a, t + d, { freq: 470 * p, freqEnd: 300 * p, dur: n, gain: 0.17, glide: n, type: 'sawtooth', attack: 0.01, wet: 0.35 });
      tone(a, t + d, { freq: 476 * p * 1.5, freqEnd: 460 * p, dur: n, gain: 0.1, glide: n, type: 'square', attack: 0.01, wet: 0.35 });
      noise(a, t + d, { dur: n, gain: 0.16, type: 'bandpass', freq: 1500 * p, freqEnd: 1000 * p, Q: 4, wet: 0.3 });
    }
    return 0.6;
  },
  warsThrow: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 210 * p, freqEnd: 480 * p, dur: 0.13, gain: 0.1, glide: 0.09, type: 'triangle', wet: 0.25 });
    noise(a, t, { dur: 0.12, gain: 0.07, type: 'bandpass', freq: 900 * p, freqEnd: 2100 * p, Q: 1.2, wet: 0.2 });
    return 0.13;
  },
  warsBark: (a, t) => {
    tone(a, t, { freq: 300, freqEnd: 92, dur: 0.24, gain: 0.27, glide: 0.15, type: 'sawtooth', attack: 0.01, wet: 0.45 });
    tone(a, t, { freq: 96, freqEnd: 44, dur: 0.34, gain: 0.32, wet: 0.3 });
    noise(a, t, { dur: 0.16, gain: 0.2, type: 'bandpass', freq: 880, freqEnd: 330, Q: 1.1, wet: 0.45 });
    return 0.35;
  },
  warsTwist: (a, t) => {
    noise(a, t, { dur: 0.85, gain: 0.17, type: 'bandpass', freq: 380, freqEnd: 1500, Q: 3.2, attack: 0.16, wet: 0.5 });
    noise(a, t + 0.12, { dur: 0.7, gain: 0.1, type: 'bandpass', freq: 900, freqEnd: 420, Q: 5, attack: 0.12, wet: 0.5 });
    return 0.9;
  },
  warsFuse: (a, t) => {
    tone(a, t, { freq: 330, freqEnd: 920, dur: 0.24, gain: 0.1, glide: 0.18, type: 'triangle', wet: 0.3 });
    noise(a, t + 0.04, { dur: 1.1, gain: 0.05, type: 'highpass', freq: 4200, attack: 0.05, wet: 0.2 });
    return 1.1;
  },
  /** a road of moonlight */
  warsRay: (a, t) => {
    a.duck(0.5, 1.6);
    for (const [f, g] of [
      [110, 0.17],
      [165, 0.11],
      [220.8, 0.09],
      [331, 0.05],
    ] as const)
      tone(a, t, { freq: f, freqEnd: f * 1.04, dur: 1.9, gain: g, type: 'sawtooth', attack: 0.03, wet: 0.5 });
    noise(a, t, { dur: 1.8, gain: 0.1, type: 'bandpass', freq: 1900, freqEnd: 3400, Q: 1.2, wet: 0.6 });
    [1046.5, 1568, 2093].forEach((f, i) => bell(a, t + i * 0.05, f, 1.2, 0.05, [1, 2, 3.01], 0, 1));
    return 1.9;
  },
  /** whip and thud */
  warsArm: (a, t) => {
    noise(a, t, { dur: 0.1, gain: 0.16, type: 'bandpass', freq: 3200, freqEnd: 700, Q: 1.4, wet: 0.2 });
    tone(a, t + 0.05, { freq: 140, freqEnd: 40, dur: 0.38, gain: 0.4, glide: 0.2, wet: 0.25 });
    noise(a, t + 0.05, { dur: 0.22, gain: 0.2, type: 'lowpass', freq: 800, freqEnd: 140, wet: 0.25 });
    return 0.4;
  },
  /** somebody turns a tap */
  warsValve: (a, t) => {
    [0, 0.11, 0.22].forEach((d, i) => tone(a, t + d, { freq: 1250 + i * 190, freqEnd: 1500 + i * 190, dur: 0.09, gain: 0.05, type: 'triangle', wet: 0.4 }));
    noise(a, t + 0.3, { dur: 0.7, gain: 0.06, type: 'bandpass', freq: 500, freqEnd: 1300, Q: 2, attack: 0.3, wet: 0.3 });
    return 1;
  },
  warsWater: (a, t) => {
    noise(a, t, { dur: 0.95, gain: 0.26, type: 'lowpass', freq: 5200, freqEnd: 1100, attack: 0.02, wet: 0.35 });
    noise(a, t, { dur: 0.8, gain: 0.12, type: 'bandpass', freq: 1700, freqEnd: 900, Q: 0.8, wet: 0.5 });
    tone(a, t, { freq: 150, freqEnd: 60, dur: 0.3, gain: 0.2, wet: 0.2 });
    return 0.95;
  },
  warsWreck: (a, t, o) => {
    const p = o.pitch ?? 1;
    noise(a, t, { dur: 0.26, gain: 0.2, type: 'lowpass', freq: 2100 * p, freqEnd: 180, wet: 0.35 });
    tone(a, t, { freq: 150 * p, freqEnd: 50, dur: 0.22, gain: 0.24, glide: 0.14, wet: 0.2 });
    return 0.28;
  },
  warsBossDown: (a, t) => {
    a.duck(0.25, 2.4);
    for (let i = 0; i < 6; i++) {
      noise(a, t + i * 0.13, { dur: 0.32, gain: 0.24, type: 'lowpass', freq: 2400 - i * 250, freqEnd: 140, wet: 0.4 });
      tone(a, t + i * 0.13, { freq: 160 - i * 14, freqEnd: 46, dur: 0.3, gain: 0.26, wet: 0.2 });
    }
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => bell(a, t + 0.8 + i * 0.085, f, 1.2, 0.085, [1, 2, 3.01], 0, 1));
    return 2.6;
  },
  warsOuch: (a, t) => {
    a.duck(0.45, 0.8);
    tone(a, t, { freq: 620, freqEnd: 150, dur: 0.32, gain: 0.2, glide: 0.28, type: 'triangle', wet: 0.3 });
    noise(a, t, { dur: 0.24, gain: 0.22, type: 'lowpass', freq: 1300, freqEnd: 200, wet: 0.2 });
    SFX.meow(a, t + 0.05, { pitch: 1.35 });
    return 0.6;
  },
  warsShieldPop: (a, t) => {
    tone(a, t, { freq: 500, freqEnd: 1500, dur: 0.09, gain: 0.16, glide: 0.06, wet: 0.4 });
    [1318.5, 1760, 2349].forEach((f, i) => bell(a, t + 0.03 + i * 0.03, f, 0.4, 0.05, [1, 2], 0, 1));
    return 0.4;
  },
  /** a MEOW as big as the sky */
  warsMeow: (a, t) => {
    a.duck(0.2, 1.6);
    SFX.meow(a, t, { pitch: 0.62 });
    SFX.meow(a, t + 0.03, { pitch: 0.93 });
    SFX.meow(a, t + 0.06, { pitch: 1.24 });
    tone(a, t, { freq: 70, freqEnd: 34, dur: 1.1, gain: 0.42, wet: 0.35 });
    noise(a, t + 0.05, { dur: 1, gain: 0.24, type: 'bandpass', freq: 300, freqEnd: 4200, Q: 0.6, attack: 0.1, wet: 0.7 });
    [523.25, 783.99, 1046.5, 1568].forEach((f, i) => bell(a, t + 0.35 + i * 0.07, f, 1, 0.06, [1, 2, 3.01], 0, 1));
    return 1.6;
  },
  /** a balloon goes: one dry smack, and the rubber after it */
  balloon: (a, t, o) => {
    const p = (o.pitch as number) ?? 1;
    noise(a, t, { dur: 0.07, gain: 0.55, type: 'highpass', freq: 900 * p, attack: 0.001 });
    tone(a, t, { type: 'triangle', freq: 520 * p, freqEnd: 90, dur: 0.09, gain: 0.34, attack: 0.001 });
    noise(a, t + 0.05, { dur: 0.16, gain: 0.08, freq: 3200 * p, freqEnd: 1500, Q: 5 });
    return 0.25;
  },
  /** the flap of the wheel against a peg */
  wheelTick: (a, t, o) => {
    const p = (o.pitch as number) ?? 1;
    const k = o.gain ?? 1;
    tone(a, t, { type: 'square', freq: 1250 * p, freqEnd: 520 * p, dur: 0.028, gain: 0.07 * k, attack: 0.001, wet: 0.4 });
    noise(a, t, { dur: 0.022, gain: 0.16 * k, type: 'bandpass', freq: 2600 * p, Q: 2, attack: 0.001, wet: 0.4 });
    return 0.04;
  },
  /** Big Ben: one stroke of a very big bell (gain: from far away) */
  benStrike: (a, t, o) => {
    const k = o.gain ?? 1;
    const f = 164.8 * ((o.pitch as number) ?? 1);
    if (k > 0.6) a.duck(0.3, 2.4);
    // the hammer, and then everything a bell of thirteen tons has to say
    noise(a, t, { dur: 0.05, gain: 0.2 * k, type: 'bandpass', freq: 1500, Q: 0.9, wet: 0.3 });
    tone(a, t, { freq: f * 1.02, freqEnd: f, dur: 0.12, gain: 0.2 * k, type: 'triangle', wet: 0.3 });
    ([[0.5, 5.2, 0.17], [1, 4.4, 0.2], [1.189, 3.4, 0.12], [1.5, 2.6, 0.06], [2, 3, 0.13], [2.52, 1.7, 0.05], [3.01, 1.5, 0.05], [4.1, 1, 0.035], [5.43, 0.6, 0.025]] as const).forEach(([p, dur, g], i) => {
      tone(a, t, { freq: f * p, dur, gain: g * k, attack: 0.004, wet: 0.9, pan: (i % 2 ? 1 : -1) * 0.12 });
      // two that are almost the same: that slow beating in the air
      if (i < 5) tone(a, t, { freq: f * p * 1.0035, dur: dur * 0.9, gain: g * 0.55 * k, attack: 0.006, wet: 0.9 });
    });
    return 3;
  },
  /** the little bells before the big one: a tune of our own */
  benChime: (a, t, o) => {
    const k = o.gain ?? 1;
    [659.25, 830.61, 987.77, 739.99, 1108.73, 987.77].forEach((f, i) => bell(a, t + i * 0.17, f, 1.5, 0.085 * k, [1, 2, 2.4, 3.01], (i - 2.5) * 0.12, 1));
    return 1.2;
  },
  /** a cog clicks into place */
  cogTurn: (a, t, o) => {
    const p = (o.pitch as number) ?? 1;
    const k = o.gain ?? 1;
    for (let i = 0; i < 3; i++) {
      noise(a, t + i * 0.07, { dur: 0.03, gain: 0.14 * k, type: 'bandpass', freq: (1500 + i * 420) * p, Q: 3, attack: 0.001, wet: 0.3 });
      tone(a, t + i * 0.07, { type: 'square', freq: (520 + i * 130) * p, freqEnd: 260 * p, dur: 0.03, gain: 0.035 * k, attack: 0.001, wet: 0.3 });
    }
    bell(a, t + 0.2, 1174.66 * p, 0.5, 0.06 * k, [1, 2.32, 4.2], 0, 0.7);
    return 0.3;
  },
  /** the fuse is lit */
  fuse: (a, t, o) => {
    const p = (o.pitch as number) ?? 1;
    noise(a, t, { dur: 0.1, gain: 0.16, type: 'highpass', freq: 2400 * p, attack: 0.004 });
    noise(a, t + 0.05, { dur: 0.72, gain: 0.09, type: 'bandpass', freq: 5200 * p, freqEnd: 7400 * p, Q: 1.2, attack: 0.05 });
    return 0.8;
  },
  /** up it goes, whistling */
  rocketUp: (a, t, o) => {
    const p = (o.pitch as number) ?? 1;
    const k = o.gain ?? 1;
    noise(a, t, { dur: 0.7, gain: 0.13 * k, type: 'bandpass', freq: 900 * p, freqEnd: 3600 * p, Q: 0.8, attack: 0.03 });
    tone(a, t + 0.05, { freq: 980 * p, freqEnd: 2350 * p, dur: 0.72, gain: 0.032 * k, attack: 0.12, wet: 1.4 });
    tone(a, t + 0.05, { type: 'triangle', freq: 985 * p, freqEnd: 2390 * p, dur: 0.72, gain: 0.02 * k, attack: 0.12, detune: 9 });
    return 0.8;
  },
  /** right above your head: you feel it in your tummy */
  fireBang: (a, t, o) => {
    const p = (o.pitch as number) ?? 1;
    const k = o.gain ?? 1;
    const pan = o.pan ?? 0;
    tone(a, t, { freq: 138 * p, freqEnd: 34, dur: 0.62, gain: 0.5 * k, attack: 0.003, pan });
    noise(a, t, { dur: 0.13, gain: 0.34 * k, type: 'highpass', freq: 700 * p, attack: 0.001, pan });
    noise(a, t + 0.01, { dur: 0.95, gain: 0.26 * k, type: 'lowpass', freq: 1500 * p, freqEnd: 160, attack: 0.004, pan, wet: 1.5 });
    for (let i = 0; i < 9; i++) noise(a, t + 0.28 + Math.random() * 0.8, { dur: 0.025, gain: 0.07 * k, type: 'highpass', freq: 3200, pan: pan + (Math.random() - 0.5) * 0.6 });
    return 1.3;
  },
  /** popcorn in the sky */
  crackle: (a, t) => {
    for (let i = 0; i < 26; i++) noise(a, t + Math.pow(Math.random(), 0.8) * 0.85, { dur: 0.022, gain: 0.05 + Math.random() * 0.1, type: 'highpass', freq: 2400 + Math.random() * 2600, attack: 0.001, pan: (Math.random() - 0.5) * 1.4 });
    return 1;
  },
  /** the last seconds of the year */
  lastTick: (a, t, o) => {
    const p = (o.pitch as number) ?? 1;
    tone(a, t, { type: 'triangle', freq: 190 * p, freqEnd: 120 * p, dur: 0.22, gain: 0.4, attack: 0.002 });
    bell(a, t, 660 * p, 0.5, 0.12);
    return 0.5;
  },
  /** twelve o'clock */
  midnight: (a, t) => {
    for (let i = 0; i < 4; i++) bell(a, t + i * 0.62, 196, 2.6, 0.34, [1, 2, 2.4, 3.01, 4.5]);
    return 4;
  },
  /** fireworks behind the hills */
  farBang: (a, t, o) => {
    const p = (o.pitch as number) ?? 1;
    const k = o.gain ?? 0.4;
    tone(a, t, { freq: 96 * p, freqEnd: 38, dur: 0.5, gain: 0.26 * k, attack: 0.012 });
    noise(a, t, { dur: 0.6, gain: 0.16 * k, type: 'lowpass', freq: 620 * p, freqEnd: 140, attack: 0.012 });
    for (let i = 0; i < 5; i++) noise(a, t + 0.3 + i * 0.07 + Math.random() * 0.05, { dur: 0.03, gain: 0.05 * k, type: 'highpass', freq: 2600 });
    return 0.9;
  },
  warsWave: (a, t, o) => {
    const s = o.pitch ?? 0;
    [0, 2, 4].forEach((n, i) => bell(a, t + i * 0.09, 587.33 * pentaRatio(n + (s % 5)), 0.6, 0.075, [1, 2, 3.01], 0, 0.9));
    return 0.8;
  },
  warsMult: (a, t, o) => {
    const f = 440 * pentaRatio((o.pitch ?? 1) * 2);
    [1, 5 / 4, 3 / 2, 2].forEach((r, i) => bell(a, t + i * 0.04, f * r, 0.6, 0.07, [1, 2], 0, 1));
    return 0.7;
  },
  warsGold: (a, t) => {
    for (let i = 0; i < 9; i++) bell(a, t + i * 0.05, 1046.5 * pentaRatio(i), 0.4, 0.05, [1, 2.01], 0, 1);
    return 0.9;
  },
  /** a little lightning from the paws */
  warsBolt: (a, t, o) => {
    const p = o.pitch ?? 1;
    noise(a, t, { dur: 0.09, gain: 0.1, type: 'highpass', freq: 3200 * p, wet: 0.3 });
    tone(a, t, { freq: 2100 * p, freqEnd: 320, dur: 0.1, gain: 0.06, glide: 0.08, type: 'sawtooth', wet: 0.3 });
    return 0.14;
  },
  /** stars bounce off a boss who is busy with something bigger */
  warsPing: (a, t) => {
    bell(a, t, 1760 * (0.96 + Math.random() * 0.1), 0.18, 0.035, [1, 2.7], 0, 0.7);
    return 0.2;
  },
  /** three presents out of the wreck */
  warsPick: (a, t) => {
    [523.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => bell(a, t + i * 0.055, f, 0.9, 0.075, [1, 2, 3.01], 0, 1));
    noise(a, t, { dur: 0.6, gain: 0.07, type: 'bandpass', freq: 900, freqEnd: 5200, Q: 0.7, attack: 0.15, wet: 0.6 });
    return 1.1;
  },
  /* ---------------- Dudley Jump ---------------- */
  /** paws on a step: soft, because it sounds every second */
  djHop: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 190 * p, freqEnd: 410 * p, dur: 0.1, gain: 0.1, glide: 0.08, wet: 0.15 });
    noise(a, t, { dur: 0.05, gain: 0.05, type: 'lowpass', freq: 900, wet: 0.1 });
    return 0.12;
  },
  /** a spring that keeps wobbling for a moment */
  djSpring: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 220 * p, freqEnd: 980 * p, dur: 0.24, gain: 0.15, glide: 0.2, type: 'triangle', wet: 0.3 });
    for (let i = 0; i < 6; i++) tone(a, t + 0.05 + i * 0.045, { freq: (620 + (i % 2) * 210) * p, freqEnd: (560 + (i % 2) * 210) * p, dur: 0.05, gain: 0.05 * (1 - i / 7), type: 'triangle', wet: 0.3 });
    return 0.4;
  },
  djWhee: (a, t) => {
    tone(a, t, { freq: 520, freqEnd: 1560, dur: 0.6, gain: 0.05, glide: 0.5, wet: 0.5 });
    noise(a, t, { dur: 0.6, gain: 0.08, type: 'bandpass', freq: 700, freqEnd: 4200, Q: 0.8, attack: 0.12, wet: 0.5 });
    return 0.6;
  },
  /** right in the middle: every one in a row a step higher */
  djPurrfect: (a, t, o) => {
    const f = 659.25 * pentaRatio(o.pitch ?? 0);
    bell(a, t, f, 0.4, 0.085, [1, 2, 3.01], 0, 0.9);
    bell(a, t + 0.055, f * 1.5, 0.45, 0.055, [1, 2.01], 0, 1);
    return 0.4;
  },
  djTwinkle: (a, t, o) => {
    bell(a, t, 1046.5 * pentaRatio(o.pitch ?? 0), 0.2, 0.036, [1, 2.01], 0, 0.8);
    return 0.14;
  },
  djBigStar: (a, t) => {
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(a, t + i * 0.045, f, 0.5, 0.05, [1, 2.01], 0, 1));
    return 0.6;
  },
  djPower: (a, t) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(a, t + i * 0.05, f, 0.55, 0.075, [1, 2], 0, 0.9));
    noise(a, t, { dur: 0.35, gain: 0.07, type: 'bandpass', freq: 1200, freqEnd: 5200, Q: 0.8, attack: 0.08, wet: 0.5 });
    return 0.6;
  },
  djThrow: (a, t, o) => {
    const p = o.pitch ?? 1;
    noise(a, t, { dur: 0.12, gain: 0.08, type: 'bandpass', freq: 1500 * p, freqEnd: 4600 * p, Q: 1.2, wet: 0.25 });
    bell(a, t + 0.02, 1760 * p, 0.18, 0.04, [1, 2.01], 0, 0.7);
    return 0.16;
  },
  /** on the head of a nightmare: a squeak and a boing */
  djStomp: (a, t) => {
    tone(a, t, { freq: 1300, freqEnd: 420, dur: 0.12, gain: 0.12, glide: 0.1, type: 'triangle', wet: 0.2 });
    tone(a, t + 0.03, { freq: 160, freqEnd: 520, dur: 0.18, gain: 0.18, glide: 0.14, wet: 0.2 });
    [783.99, 1174.66].forEach((f, i) => bell(a, t + 0.06 + i * 0.05, f, 0.35, 0.06, [1, 2.01], 0, 0.8));
    return 0.35;
  },
  djCrunch: (a, t) => {
    for (let i = 0; i < 4; i++) noise(a, t + i * 0.024, { dur: 0.05, gain: 0.14 - i * 0.02, type: 'bandpass', freq: 1500 + (i % 2) * 900, Q: 1.4, wet: 0.12 });
    tone(a, t, { freq: 240, freqEnd: 120, dur: 0.08, gain: 0.1, wet: 0.1 });
    return 0.16;
  },
  djPop: (a, t) => {
    tone(a, t, { freq: 420, freqEnd: 1250, dur: 0.07, gain: 0.12, glide: 0.05, wet: 0.25 });
    noise(a, t + 0.03, { dur: 0.05, gain: 0.07, type: 'highpass', freq: 3200, wet: 0.3 });
    return 0.12;
  },
  djPuff: (a, t) => {
    noise(a, t, { dur: 0.3, gain: 0.12, type: 'lowpass', freq: 1300, freqEnd: 300, attack: 0.02, wet: 0.3 });
    return 0.3;
  },
  djBalloon: (a, t) => {
    noise(a, t, { dur: 0.5, gain: 0.08, type: 'bandpass', freq: 500, freqEnd: 1900, Q: 0.8, attack: 0.1, wet: 0.4 });
    [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => bell(a, t + i * 0.08, f, 0.6, 0.05, [1, 2], 0, 1));
    return 0.8;
  },
  djRocket: (a, t) => {
    noise(a, t, { dur: 1.3, gain: 0.2, type: 'bandpass', freq: 300, freqEnd: 2600, Q: 0.7, attack: 0.1, wet: 0.35 });
    tone(a, t, { freq: 110, freqEnd: 420, dur: 1, gain: 0.1, glide: 0.9, type: 'sawtooth', wet: 0.3 });
    return 1.3;
  },
  djLand: (a, t) => {
    noise(a, t, { dur: 0.3, gain: 0.12, type: 'lowpass', freq: 1000, freqEnd: 260, wet: 0.25 });
    tone(a, t, { freq: 260, freqEnd: 130, dur: 0.16, gain: 0.14, wet: 0.15 });
    return 0.3;
  },
  /** the meter is full */
  djRush: (a, t) => {
    a.duck(0.35, 1.2);
    noise(a, t, { dur: 0.9, gain: 0.16, type: 'bandpass', freq: 500, freqEnd: 6000, Q: 0.7, attack: 0.25, wet: 0.5 });
    for (let i = 0; i < 12; i++) bell(a, t + i * 0.045, 523.25 * pentaRatio(i), 0.6, 0.06, [1, 2, 3.01], 0, 1);
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => bell(a, t + 0.58, f, 1.3, 0.07, [1, 2, 3.01], 0, 1));
    return 1.8;
  },
  /** through the clouds into a new world */
  djWorld: (a, t) => {
    noise(a, t, { dur: 0.8, gain: 0.12, type: 'bandpass', freq: 700, freqEnd: 3600, Q: 0.6, attack: 0.2, wet: 0.6 });
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(a, t + 0.1 + i * 0.09, f, 0.9, 0.08, [1, 2, 3.01], 0, 1));
    [523.25, 783.99, 1318.5].forEach((f) => bell(a, t + 0.62, f, 1.4, 0.06, [1, 2, 3.01], 0, 1));
    return 1.8;
  },
  djSaved: (a, t) => {
    tone(a, t, { freq: 700, freqEnd: 180, dur: 0.2, gain: 0.12, glide: 0.18, type: 'triangle', wet: 0.3 });
    noise(a, t + 0.14, { dur: 0.35, gain: 0.18, type: 'lowpass', freq: 1200, freqEnd: 260, wet: 0.3 });
    tone(a, t + 0.18, { freq: 170, freqEnd: 900, dur: 0.42, gain: 0.15, glide: 0.36, wet: 0.35 });
    [783.99, 1046.5, 1318.5].forEach((f, i) => bell(a, t + 0.32 + i * 0.07, f, 0.6, 0.06, [1, 2], 0, 1));
    return 0.9;
  },
  djPillow: (a, t) => {
    noise(a, t, { dur: 0.4, gain: 0.24, type: 'lowpass', freq: 900, freqEnd: 180, wet: 0.25 });
    tone(a, t, { freq: 170, freqEnd: 80, dur: 0.24, gain: 0.24, wet: 0.15 });
    tone(a, t + 0.2, { freq: 190, freqEnd: 330, dur: 0.12, gain: 0.08, wet: 0.2 });
    return 0.5;
  },
  djGo: (a, t) => {
    tone(a, t, { freq: 200, freqEnd: 900, dur: 0.3, gain: 0.14, glide: 0.26, type: 'triangle', wet: 0.3 });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(a, t + 0.1 + i * 0.07, f, 0.6, 0.06, [1, 2], 0, 1));
    return 0.8;
  },
  /** the propeller starts and off he goes */
  warsGo: (a, t) => {
    for (let i = 0; i < 7; i++) noise(a, t + i * (0.075 - i * 0.006), { dur: 0.05, gain: 0.09, type: 'bandpass', freq: 380 + i * 90, Q: 1.5, wet: 0.2 });
    noise(a, t + 0.35, { dur: 0.7, gain: 0.14, type: 'bandpass', freq: 400, freqEnd: 2800, Q: 0.8, attack: 0.2, wet: 0.5 });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(a, t + 0.4 + i * 0.07, f, 0.6, 0.06, [1, 2], 0, 1));
    return 1.1;
  },
  warsOver: (a, t) => {
    a.duck(0.2, 2.6);
    noise(a, t, { dur: 0.5, gain: 0.26, type: 'lowpass', freq: 1800, freqEnd: 120, wet: 0.4 });
    tone(a, t, { freq: 760, freqEnd: 110, dur: 1.1, gain: 0.12, glide: 1, type: 'triangle', wet: 0.5 });
    [783.99, 659.25, 523.25, 392].forEach((f, i) => bell(a, t + 0.75 + i * 0.2, f, 1, 0.08, [1, 2, 3.01], 0, 1));
    return 2.4;
  },

  /* --- Color Sort: glass, sand, pearls and syrup --- */
  csPick: (a, t, o) => {
    const p = o.pitch ?? 1;
    bell(a, t, 1480 * p, 0.16, 0.05, [1, 2.4], 0, 0.5);
    tone(a, t, { freq: 420 * p, freqEnd: 640 * p, dur: 0.08, gain: 0.09, glide: 0.06, wet: 0.2 });
    return 0.15;
  },
  csDown: (a, t, o) => {
    const g = o.gain ?? 1;
    bell(a, t, 980, 0.12, 0.05 * g, [1, 2.7], 0, 0.3);
    tone(a, t, { freq: 190, freqEnd: 120, dur: 0.09, gain: 0.16 * g, wet: 0.1 });
    return 0.12;
  },
  /** dry and whispering, a little higher the fuller the tube gets */
  csSand: (a, t, o) => {
    const d = o.dur ?? 0.4;
    const p = o.pitch ?? 1;
    const g = o.gain ?? 1;
    noise(a, t, { dur: d + 0.08, gain: 0.17 * g, type: 'bandpass', freq: 2300 * p, freqEnd: 3700 * p, Q: 0.9, attack: 0.05, wet: 0.2 });
    noise(a, t, { dur: d, gain: 0.07 * g, type: 'highpass', freq: 5600, attack: 0.04, wet: 0.3 });
    // single grains against the glass
    for (let i = 0; i < d * 24; i++) bell(a, t + 0.05 + Math.random() * d, 2600 + Math.random() * 1900, 0.04, 0.012 * g, [1], 0, 0.4);
    return d;
  },
  /** glug, glug, glug: every gulp higher than the one before */
  csSyrup: (a, t, o) => {
    const d = o.dur ?? 0.4;
    const g = o.gain ?? 1;
    const n = Math.max(2, Math.round(d / 0.082));
    for (let i = 0; i < n; i++) {
      const f = (270 + i * 38) * (o.pitch ?? 1) * (i % 2 ? 1.12 : 1);
      tone(a, t + 0.05 + (i * d) / n, { freq: f, freqEnd: f * 1.75, dur: 0.085, gain: 0.15 * g, glide: 0.06, wet: 0.25 });
    }
    noise(a, t, { dur: d, gain: 0.045 * g, type: 'bandpass', freq: 700, freqEnd: 1300, Q: 1.4, attack: 0.05, wet: 0.2 });
    return d;
  },
  csHop: (a, t) => {
    tone(a, t, { freq: 330, freqEnd: 760, dur: 0.1, gain: 0.1, glide: 0.08, wet: 0.2 });
    return 0.1;
  },
  /** a pearl on glass; higher in the tube, higher in the scale */
  csPearl: (a, t, o) => {
    const f = 587.33 * pentaRatio(o.pitch ?? 1);
    const g = o.gain ?? 1;
    bell(a, t, f, 0.26, 0.11 * g, [1, 2.76, 5.1], 0, 0.6);
    tone(a, t, { freq: 240, freqEnd: 130, dur: 0.06, gain: 0.14 * g, wet: 0.1 });
    return 0.2;
  },
  /** plop goes the stopper, and a chord that climbs with every finished tube */
  csCork: (a, t, o) => {
    const n = o.pitch ?? 1;
    tone(a, t, { freq: 240, freqEnd: 560, dur: 0.07, gain: 0.26, glide: 0.05, wet: 0.2 });
    noise(a, t, { dur: 0.05, gain: 0.1, type: 'bandpass', freq: 1500, Q: 1.5, wet: 0.2 });
    [0, 2, 4].forEach((k, i) => bell(a, t + 0.06 + i * 0.07, 523.25 * pentaRatio(n - 1 + k), 0.7, 0.085, [1, 2, 3.01], 0, 0.9));
    noise(a, t + 0.08, { dur: 0.5, gain: 0.035, type: 'highpass', freq: 6000, attack: 0.12, wet: 0.9 });
    return 0.6;
  },
  csReveal: (a, t) => {
    [0, 3, 5].forEach((k, i) => bell(a, t + i * 0.045, 1174.7 * pentaRatio(k), 0.35, 0.04, [1, 2], 0, 1));
    return 0.3;
  },
  /** a yawn, and awake */
  csWake: (a, t) => {
    tone(a, t, { freq: 300, freqEnd: 520, dur: 0.28, gain: 0.09, glide: 0.14, type: 'triangle', wet: 0.4 });
    [0, 2, 4, 5].forEach((k, i) => bell(a, t + 0.2 + i * 0.06, 783.99 * pentaRatio(k), 0.5, 0.06, [1, 2], 0, 1));
    return 0.7;
  },
  csTube: (a, t) => {
    tone(a, t, { freq: 200, freqEnd: 700, dur: 0.16, gain: 0.2, glide: 0.12, wet: 0.3 });
    [0, 2, 4, 7].forEach((k, i) => bell(a, t + 0.08 + i * 0.05, 880 * pentaRatio(k), 0.45, 0.055, [1, 2.76], 0, 0.9));
    return 0.5;
  },
  csUndo: (a, t) => {
    tone(a, t, { freq: 660, freqEnd: 330, dur: 0.14, gain: 0.08, glide: 0.12, type: 'triangle', wet: 0.3 });
    return 0.14;
  },
  /** no, but kindly */
  csNo: (a, t) => {
    tone(a, t, { freq: 262, freqEnd: 233, dur: 0.1, gain: 0.13, type: 'triangle', wet: 0.2 });
    tone(a, t + 0.09, { freq: 220, freqEnd: 196, dur: 0.14, gain: 0.12, type: 'triangle', wet: 0.2 });
    return 0.25;
  },
  csBurst: (a, t, o) => {
    const f = 523.25 * pentaRatio(o.pitch ?? 0);
    tone(a, t, { freq: f * 0.5, freqEnd: f * 1.2, dur: 0.1, gain: 0.14, glide: 0.06, wet: 0.3 });
    noise(a, t, { dur: 0.22, gain: 0.08, type: 'bandpass', freq: 1400, freqEnd: 4200, Q: 0.8, wet: 0.4 });
    bell(a, t + 0.02, f * 2, 0.6, 0.055, [1, 2, 3.01], 0, 1);
    return 0.3;
  },
  csDone: (a, t) => {
    a.duck(0.35, 1.8);
    noise(a, t, { dur: 0.45, gain: 0.08, type: 'bandpass', freq: 500, freqEnd: 3600, Q: 0.8, attack: 0.3, wet: 0.5 });
    [523.25, 659.25, 783.99].forEach((f) => tone(a, t + 0.42, { freq: f, dur: 1.1, gain: 0.05, attack: 0.03, type: 'triangle', wet: 0.9 }));
    return 1.2;
  },

  /** the streak star is won: a little ladder of bells with a glittery tail */
  streakStar: (a, t) => {
    [0, 2, 4, 5, 7].forEach((n, i) => bell(a, t + i * 0.075, 659.25 * pentaRatio(n), 0.5, 0.075, [1, 2, 3.01], 0, 0.9));
    for (let i = 0; i < 6; i++) bell(a, t + 0.42 + i * 0.05, 2093 * pentaRatio(i), 0.3, 0.03, [1, 2], 0, 1);
    return 1.2;
  },

  /* ---------------- at home with Dudley ---------------- */
  homeCrunch: (a, t, o) => {
    const p = o.pitch ?? 1;
    for (let i = 0; i < 3; i++) noise(a, t + i * 0.055, { dur: 0.05, gain: 0.2 - i * 0.04, type: 'bandpass', freq: (1500 + Math.random() * 900) * p, Q: 1.6, wet: 0.12 });
    tone(a, t, { freq: 190 * p, freqEnd: 110, dur: 0.07, gain: 0.14, type: 'triangle', wet: 0.1 });
    return 0.2;
  },
  homeSoft: (a, t, o) => {
    const p = o.pitch ?? 1;
    noise(a, t, { dur: 0.09, gain: 0.13, type: 'lowpass', freq: 900 * p, freqEnd: 380, wet: 0.12 });
    tone(a, t + 0.03, { freq: 250 * p, freqEnd: 150 * p, dur: 0.09, gain: 0.13, wet: 0.12 });
    noise(a, t + 0.1, { dur: 0.05, gain: 0.07, type: 'bandpass', freq: 1200 * p, Q: 2, wet: 0.12 });
    return 0.2;
  },
  homeLap: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 620 * p, freqEnd: 1150 * p, dur: 0.06, gain: 0.1, glide: 0.045, wet: 0.2 });
    noise(a, t, { dur: 0.06, gain: 0.09, type: 'bandpass', freq: 1900 * p, Q: 3, wet: 0.2 });
    return 0.12;
  },
  homeIce: (a, t, o) => {
    const p = o.pitch ?? 1;
    noise(a, t, { dur: 0.07, gain: 0.15, type: 'highpass', freq: 3200, wet: 0.2 });
    bell(a, t + 0.01, 2100 * p, 0.2, 0.05, [1, 1.6], 0, 0.6);
    return 0.2;
  },
  homeYum: (a, t) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(a, t + i * 0.07, f, 0.4, 0.09, [1, 2, 3.01], 0, 0.8));
    return 0.6;
  },
  homeNope: (a, t) => {
    tone(a, t, { freq: 420, freqEnd: 330, dur: 0.14, gain: 0.12, type: 'triangle', wet: 0.3 });
    tone(a, t + 0.15, { freq: 340, freqEnd: 250, dur: 0.18, gain: 0.12, type: 'triangle', wet: 0.3 });
    return 0.35;
  },
  homeSqueak: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 900 * p, freqEnd: 1500 * p, dur: 0.07, gain: 0.1, type: 'triangle', wet: 0.2 });
    tone(a, t + 0.09, { freq: 1500 * p, freqEnd: 820 * p, dur: 0.12, gain: 0.09, type: 'triangle', wet: 0.2 });
    return 0.24;
  },
  homeBoing: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 150 * p, freqEnd: 260 * p, dur: 0.12, gain: 0.2, wet: 0.15 });
    noise(a, t, { dur: 0.12, gain: 0.07, type: 'lowpass', freq: 700, wet: 0.15 });
    return 0.2;
  },
  homeKnock: (a, t, o) => {
    const p = o.pitch ?? 1;
    tone(a, t, { freq: 420 * p, freqEnd: 260 * p, dur: 0.06, gain: 0.2, wet: 0.2 });
    noise(a, t, { dur: 0.03, gain: 0.1, type: 'bandpass', freq: 1500 * p, Q: 1, wet: 0.15 });
    return 0.1;
  },
  homeLeaf: (a, t) => {
    for (let i = 0; i < 3; i++) noise(a, t + i * 0.06, { dur: 0.09, gain: 0.07, type: 'highpass', freq: 2600 + i * 500, attack: 0.02, wet: 0.2 });
    return 0.3;
  },
  homeScratch: (a, t) => {
    for (let i = 0; i < 3; i++) noise(a, t + i * 0.09, { dur: 0.07, gain: 0.13, type: 'bandpass', freq: 1700 + i * 260, freqEnd: 900, Q: 1.4, wet: 0.12 });
    return 0.3;
  },
  homeStep: (a, t, o) => {
    noise(a, t, { dur: 0.05, gain: 0.05, type: 'lowpass', freq: 640 * (o.pitch ?? 1), wet: 0.12 });
    return 0.06;
  },
  homeSplash: (a, t, o) => {
    const g = o.gain ?? 1;
    noise(a, t, { dur: 0.5, gain: 0.24 * g, type: 'bandpass', freq: 700, freqEnd: 2600, Q: 0.7, attack: 0.02, wet: 0.5 });
    for (let i = 0; i < 6; i++) tone(a, t + 0.12 + i * 0.05, { freq: 500 + Math.random() * 700, freqEnd: 1300, dur: 0.07, gain: 0.05 * g, glide: 0.06, wet: 0.4 });
    return 0.6;
  },
  homeScrub: (a, t, o) => {
    const p = (o.pitch ?? 1) * (0.92 + Math.random() * 0.16);
    noise(a, t, { dur: 0.13, gain: 0.1, type: 'bandpass', freq: 1300 * p, freqEnd: 2300 * p, Q: 1.4, attack: 0.03, wet: 0.2 });
    tone(a, t + 0.02, { freq: 760 * p, freqEnd: 1120 * p, dur: 0.1, gain: 0.035, glide: 0.09, attack: 0.02, wet: 0.2 });
    return 0.14;
  },
  homeBubble: (a, t, o) => {
    const p = (o.pitch ?? 1) * (0.85 + Math.random() * 0.5);
    tone(a, t, { freq: 620 * p, freqEnd: 1750 * p, dur: 0.07, gain: 0.12, glide: 0.05, wet: 0.5 });
    return 0.08;
  },
  /** played over and over while the water runs: the pieces melt together */
  homeShower: (a, t) => {
    noise(a, t, { dur: 0.55, gain: 0.1, type: 'bandpass', freq: 2600, freqEnd: 2300, Q: 0.5, attack: 0.16, wet: 0.25 });
    for (let i = 0; i < 3; i++) tone(a, t + Math.random() * 0.4, { freq: 900 + Math.random() * 900, freqEnd: 1900, dur: 0.04, gain: 0.02, wet: 0.4 });
    return 0.5;
  },
  homeRub: (a, t, o) => {
    noise(a, t, { dur: 0.16, gain: 0.12, type: 'lowpass', freq: 1000 * (o.pitch ?? 1), freqEnd: 500, attack: 0.05, wet: 0.12 });
    return 0.16;
  },
  homeShake: (a, t) => {
    for (let i = 0; i < 9; i++) noise(a, t + i * 0.06, { dur: 0.055, gain: 0.13 - i * 0.009, type: 'bandpass', freq: 1100 + (i % 2) * 700, Q: 1, pan: i % 2 ? 0.4 : -0.4, wet: 0.3 });
    return 0.6;
  },
  /** squeaky clean */
  homeClean: (a, t) => {
    a.duck(0.4, 1.4);
    tone(a, t, { freq: 1300, freqEnd: 2100, dur: 0.12, gain: 0.07, glide: 0.1, wet: 0.4 });
    tone(a, t + 0.14, { freq: 1500, freqEnd: 2500, dur: 0.12, gain: 0.07, glide: 0.1, wet: 0.4 });
    [0, 2, 4, 5, 7, 9].forEach((n, i) => bell(a, t + 0.3 + i * 0.07, 783.99 * pentaRatio(n), 0.6, 0.07, [1, 2, 3.01], 0, 1));
    return 1.2;
  },
  homeKick: (a, t, o) => {
    const f = 330 * pentaRatio(o.pitch ?? 0);
    tone(a, t, { freq: 170, freqEnd: 80, dur: 0.1, gain: 0.24, wet: 0.1 });
    bell(a, t + 0.01, f * 2, 0.3, 0.09, [1, 2, 3.01], 0, 0.7);
    return 0.3;
  },
  homeBounce: (a, t, o) => {
    tone(a, t, { freq: 210, freqEnd: 110, dur: 0.09, gain: 0.16 * (o.gain ?? 1), wet: 0.12 });
    return 0.1;
  },
  homeJingle: (a, t, o) => {
    for (let i = 0; i < 3; i++) bell(a, t + i * 0.045, (2600 + Math.random() * 500) * (o.pitch ?? 1), 0.16, 0.03, [1, 1.51], 0, 0.6);
    return 0.2;
  },
  homeBoxIn: (a, t) => {
    noise(a, t, { dur: 0.16, gain: 0.2, type: 'lowpass', freq: 900, freqEnd: 260, wet: 0.2 });
    tone(a, t, { freq: 140, freqEnd: 75, dur: 0.14, gain: 0.24, wet: 0.1 });
    return 0.2;
  },
  homeSlide: (a, t, o) => {
    noise(a, t, { dur: 0.24, gain: 0.1, type: 'bandpass', freq: 700 * (o.pitch ?? 1), freqEnd: 1100, Q: 0.8, attack: 0.06, wet: 0.2 });
    return 0.24;
  },
  homeLampOff: (a, t) => {
    noise(a, t, { dur: 0.02, gain: 0.2, type: 'highpass', freq: 2600, wet: 0.2 });
    [659.25, 523.25, 392].forEach((f, i) => bell(a, t + 0.08 + i * 0.13, f, 0.7, 0.07, [1, 2], 0, 1));
    return 0.8;
  },
  homeLampOn: (a, t) => {
    noise(a, t, { dur: 0.02, gain: 0.2, type: 'highpass', freq: 3000, wet: 0.2 });
    [523.25, 659.25, 880].forEach((f, i) => bell(a, t + 0.05 + i * 0.09, f, 0.6, 0.08, [1, 2], 0, 1));
    return 0.6;
  },
  homeSnore: (a, t) => {
    noise(a, t, { dur: 0.9, gain: 0.035, type: 'bandpass', freq: 260, freqEnd: 420, Q: 3, attack: 0.5, wet: 0.2 });
    noise(a, t + 1.05, { dur: 0.9, gain: 0.03, type: 'bandpass', freq: 900, freqEnd: 420, Q: 2, attack: 0.2, wet: 0.2 });
    return 2;
  },
  homeHeart: (a, t, o) => {
    bell(a, t, 880 * pentaRatio(o.pitch ?? 0), 0.35, 0.05, [1, 2], 0, 0.9);
    return 0.3;
  },
  homeTask: (a, t) => {
    [659.25, 987.77].forEach((f, i) => bell(a, t + i * 0.1, f, 0.5, 0.09, [1, 2, 3.01], 0, 0.8));
    return 0.5;
  },
  homeGift: (a, t) => {
    a.duck(0.35, 2);
    noise(a, t, { dur: 0.3, gain: 0.14, type: 'bandpass', freq: 500, freqEnd: 2600, Q: 0.8, attack: 0.2, wet: 0.4 });
    [0, 2, 4, 5, 7, 9, 10].forEach((n, i) => bell(a, t + 0.26 + i * 0.06, 523.25 * pentaRatio(n), 0.7, 0.085, [1, 2, 3.01], 0, 1));
    [261.63, 329.63, 392].forEach((f) => tone(a, t + 0.28, { freq: f, dur: 1.3, gain: 0.06, attack: 0.03, type: 'triangle', wet: 0.9 }));
    return 1.5;
  },
  pick: (a, t, o) => PICK.wood(a, t, o),
  place: (a, t, o) => PLACE.wood(a, t, o),
} satisfies Record<string, Recipe>;

export type SfxName = keyof typeof SFX;

export function playMaterial(a: AudioEngine, kind: 'pick' | 'place', m: Material, o: SfxOpts = {}) {
  if (!a.ctx || a.ctx.state !== 'running') return;
  const r = (kind === 'pick' ? PICK : PLACE)[m] ?? PICK.wood;
  r(a, a.ctx.currentTime + (o.delay ?? 0), o);
}
