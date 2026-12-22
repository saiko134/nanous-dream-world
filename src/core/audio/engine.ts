/**
 * AudioEngine — all sound is synthesised live with the Web Audio API, so every
 * effect and every piece of music is original and costs zero download bytes.
 *
 * Buses: master ← (music → musicGain) + (sfx → sfxGain), with a shared
 * generated-impulse reverb and a gentle compressor on the master.
 */
import { SFX, type SfxName, type SfxOpts } from './sfx';
import { MusicPlayer, type MusicTheme } from './music';

class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  musicGain!: GainNode;
  sfxGain!: GainNode;
  reverb!: ConvolverNode;
  reverbSend!: GainNode;
  musicReverbSend!: GainNode;
  private noiseBuf: AudioBuffer | null = null;
  private music: MusicPlayer | null = null;
  private musicEnabled = true;
  private sfxEnabled = true;
  private musicVol = 0.55;
  private sfxVol = 0.85;
  private pendingTheme: MusicTheme | null = null;
  private voices = 0;
  private lastPlayed = new Map<string, number>();

  /** Must be called from a user gesture (tap) to satisfy autoplay policies. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      // iPhone: count as media playback, otherwise the silent switch mutes the whole game
      const session = (navigator as any).audioSession;
      if (session) {
        try {
          session.type = 'playback';
        } catch {
          /* older Safari: the silent switch stays in charge */
        }
      }
      this.ctx = new Ctx({ latencyHint: 'interactive' });
      this.build();
    }
    this.wake();
    // iOS: play a silent buffer inside the gesture
    const b = this.ctx.createBuffer(1, 1, 22050);
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.connect(this.ctx.destination);
    s.start(0);
    if (this.pendingTheme) {
      const t = this.pendingTheme;
      this.pendingTheme = null;
      this.setTheme(t);
    }
  }

  /** Resumes unless already running; iOS also uses the state 'interrupted' (calls, Siri, app switch). */
  private wake = () => {
    if (this.ctx && this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {});
  };

  get ready() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  private build() {
    const ctx = this.ctx!;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(comp).connect(ctx.destination);

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = this.musicEnabled ? this.musicVol * 0.5 : 0;
    this.musicGain.connect(this.master);
    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVol : 0;
    this.sfxGain.connect(this.master);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(2.8, 2.6);
    const revOut = ctx.createGain();
    revOut.gain.value = 0.9;
    this.reverb.connect(revOut).connect(this.master);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = this.sfxEnabled ? 0.22 * this.sfxVol : 0;
    this.reverbSend.connect(this.reverb);
    this.musicReverbSend = ctx.createGain();
    this.musicReverbSend.gain.value = this.musicEnabled ? 0.5 * this.musicVol * 0.5 : 0;
    this.musicReverbSend.connect(this.reverb);

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend().catch(() => {});
      else this.wake();
    });
    // a phone may refuse the first attempt or stop the sound later: every tap tries again
    for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
      document.addEventListener(type, this.wake, { capture: true, passive: true });
    }
  }

  private makeImpulse(seconds: number, decay: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // low-passed noise for a soft, warm tail
        lp = lp * 0.6 + (Math.random() * 2 - 1) * 0.4;
        d[i] = lp * Math.pow(1 - t, decay) * (i < 200 ? i / 200 : 1);
      }
    }
    return buf;
  }

  noise(): AudioBuffer {
    if (!this.noiseBuf) {
      const ctx = this.ctx!;
      const len = ctx.sampleRate * 2;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.noiseBuf;
  }

  play(name: SfxName, opts: SfxOpts = {}) {
    if (!this.ctx || !this.sfxEnabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // de-duplicate identical sounds fired in the same few ms
    const key = name + (opts.pitch ?? '');
    const last = this.lastPlayed.get(key) ?? -1;
    if (now - last < (opts.minGap ?? 0.012)) return;
    this.lastPlayed.set(key, now);
    if (this.voices > 28 && !opts.important) return;
    const recipe = SFX[name];
    if (!recipe) return;
    this.voices++;
    const dur = recipe(this, now + (opts.delay ?? 0), opts) ?? 0.5;
    setTimeout(() => (this.voices = Math.max(0, this.voices - 1)), (dur + (opts.delay ?? 0)) * 1000 + 50);
  }

  /** Output node for sfx with optional stereo pan + reverb send. */
  out(pan = 0, wet = 1): AudioNode {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.value = 1;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p).connect(this.sfxGain);
      if (wet > 0) {
        const w = ctx.createGain();
        w.gain.value = wet;
        p.connect(w).connect(this.reverbSend);
      }
    } else {
      g.connect(this.sfxGain);
      if (wet > 0) {
        const w = ctx.createGain();
        w.gain.value = wet;
        g.connect(w).connect(this.reverbSend);
      }
    }
    return g;
  }

  musicOut(): { dry: AudioNode; wet: AudioNode } {
    return { dry: this.musicGain, wet: this.musicReverbSend };
  }

  setTheme(theme: MusicTheme | null) {
    if (!this.ctx) {
      this.pendingTheme = theme;
      return;
    }
    if (!this.music) this.music = new MusicPlayer(this);
    this.music.setTheme(theme);
  }

  setMusic(enabled: boolean, volume = this.musicVol) {
    this.musicEnabled = enabled;
    this.musicVol = volume;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const v = enabled ? volume * 0.5 : 0;
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setTargetAtTime(v, t, 0.25);
    this.musicReverbSend.gain.setTargetAtTime(v * 0.5, t, 0.25);
  }

  setSfx(enabled: boolean, volume = this.sfxVol) {
    this.sfxEnabled = enabled;
    this.sfxVol = volume;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(enabled ? volume : 0, t, 0.05);
    this.reverbSend.gain.setTargetAtTime(enabled ? 0.22 * volume : 0, t, 0.05);
  }

  /** Briefly lower the music (e.g. during fanfares). */
  duck(amount = 0.35, seconds = 2) {
    if (!this.ctx || !this.musicEnabled) return;
    const t = this.ctx.currentTime;
    const v = this.musicVol * 0.5;
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setTargetAtTime(v * amount, t, 0.08);
    this.musicGain.gain.setTargetAtTime(v, t + seconds, 0.6);
  }
}

export const audio = new AudioEngine();
export type { AudioEngine };
export type { SfxName } from './sfx';
export type { MusicTheme } from './music';
