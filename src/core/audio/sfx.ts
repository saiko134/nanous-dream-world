/**
 * Sound-effect recipes. Each recipe schedules oscillators / filtered noise at
 * time `t` and returns its duration in seconds. Material-specific sounds give
 * Dream Rooms objects their tactile feel; crystal sounds drive Jewel Dreams.
 */
import type { AudioEngine } from './engine';

export interface SfxOpts {
  /** pitch multiplier, or a semitone step for stepped sounds */
  pitch?: number;
  gain?: number;
  pan?: number;
  delay?: number;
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
  src.connect(f).connect(g).connect(a.out(s.pan ?? 0, s.wet ?? 0.6));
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
    for (let i = 0; i < 4; i++)
      noise(a, t + i * 0.022, { dur: 0.05, gain: 0.12 * g, type: 'highpass', freq: 2600 + i * 400, wet: 0.2 });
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
    for (let i = 0; i < 5; i++)
      noise(a, t + 0.14 + i * 0.03, { dur: 0.04, gain: 0.05, type: 'highpass', freq: 3500 + i * 300, wet: 0.3 });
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

  /** a small wooden tick-tock for the last seconds */
  clockTick: (a, t, o) => {
    const p = o.pitch ?? 1;
    const g = o.gain ?? 1;
    bell(a, t, 1180 * p, 0.09, 0.12 * g, [1, 2.4], 0, 0.3);
    noise(a, t, { dur: 0.025, gain: 0.1 * g, type: 'bandpass', freq: 2600 * p, Q: 3, wet: 0.1 });
    return 0.1;
  },
  clockWarn: (a, t) => {
    [880, 1174.66, 880].forEach((f, i) => bell(a, t + i * 0.13, f, 0.4, 0.08, [1, 2.4], 0, 0.7));
    return 0.6;
  },
  timeUp: (a, t) => {
    for (let i = 0; i < 6; i++) bell(a, t + i * 0.07, i % 2 ? 1480 : 1318.5, 0.25, 0.08, [1, 2.76], 0, 0.8);
    [523.25, 466.16, 392].forEach((f, i) => tone(a, t + 0.5 + i * 0.2, { freq: f, dur: 0.4, gain: 0.1, type: 'triangle', wet: 0.6 }));
    return 1.5;
  },
  /** seconds flowing back onto the clock */
  timeBonus: (a, t, o) => {
    const f = 1318.5 * pentaRatio(o.pitch ?? 0);
    bell(a, t, f, 0.25, 0.06, [1, 2], 0, 0.8);
    bell(a, t + 0.05, f * 1.5, 0.35, 0.06, [1, 2], 0, 0.8);
    return 0.4;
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
