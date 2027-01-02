/**
 * AudioEngine — all sound is synthesised live with the Web Audio API, so every
 * effect and every piece of music is original and costs zero download bytes.
 *
 * Buses: master ← (music → musicGain) + (sfx → sfxGain), with a shared
 * generated-impulse reverb and a gentle compressor on the master.
 */
import { SFX, type SfxName, type SfxOpts } from './sfx';
import { MusicPlayer, type MusicTheme } from './music';
import { chime, wavUrl } from './wav';

/* The recipes are written softly; these bring them to a level that is easy to
   hear on a phone speaker. The limiter at the end keeps loud moments clean. */
const MUSIC_LEVEL = 2.6;
const SFX_LEVEL = 2;

const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent ?? '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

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
  private theme: MusicTheme | null = null;
  /** iPhone: a silent media track that keeps the game audible with the ringer off */
  private channel: HTMLAudioElement | null = null;
  private bound = false;
  private watching = false;
  /** the phone claims to play, but the clock stands still: start over at the next tap */
  private stuck = false;
  private rebuilds = 0;
  /** last node before the speaker (for measuring) */
  tail!: AudioNode;
  private voices = 0;
  private lastPlayed = new Map<string, number>();

  /** Must be called from a user gesture (tap) to satisfy autoplay policies. */
  unlock() {
    if (this.stuck) this.scrap();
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
    this.bind();
    this.openChannel();
    this.wake();
    // iOS: play a silent buffer inside the gesture
    const b = this.ctx.createBuffer(1, 1, 22050);
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.connect(this.ctx.destination);
    s.start(0);
    if (this.theme && !this.music) this.setTheme(this.theme);
    this.watch();
    if (this.mute) this.rest();
  }

  /** Every tap: phones may refuse the first attempt or stop the sound later. */
  private onTap = () => {
    if (!this.ctx) return;
    if (this.stuck) return this.unlock();
    this.openChannel();
    this.wake();
    this.watch();
  };

  private bind() {
    if (this.bound) return;
    this.bound = true;
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.channel?.pause();
        this.ctx.suspend().catch(() => {});
      } else if (!this.mute) {
        this.openChannel();
        this.wake();
      }
    });
    for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
      document.addEventListener(type, this.onTap, { capture: true, passive: true });
    }
  }

  /**
   * The iPhone's silent switch mutes sound made in code, but not media. While
   * a (silent) media track plays, the whole page counts as media.
   */
  private openChannel() {
    if (!isIOS() || this.mute) return;
    if (!this.channel) {
      const a = document.createElement('audio');
      a.setAttribute('x-webkit-airplay', 'deny');
      a.setAttribute('playsinline', '');
      a.loop = true;
      a.src = wavUrl(1, 8000, () => 0);
      this.channel = a;
    }
    if (this.channel.paused) this.channel.play().catch(() => {});
  }

  /** Did the sound really start after this tap? */
  private watch() {
    const ctx = this.ctx;
    if (!ctx || this.mute || this.watching || this.rebuilds >= 3) return;
    this.watching = true;
    const before = ctx.currentTime;
    setTimeout(() => {
      this.watching = false;
      if (this.ctx === ctx && !document.hidden && !this.mute) this.stuck = ctx.state !== 'running' || ctx.currentTime === before;
    }, 1200);
  }

  /** Throw the sound system away; the next line of unlock() builds a new one. */
  private scrap() {
    this.stuck = false;
    this.rebuilds++;
    try {
      this.music?.setTheme(null);
      this.ctx?.close().catch(() => {});
    } catch {
      /* it was broken anyway */
    }
    this.ctx = null;
    this.music = null;
    this.noiseBuf = null;
    this.voices = 0;
    this.lastPlayed.clear();
  }

  /**
   * Settings → Sound check. Plays a low chime through the game's own sound
   * system and then a high one as an ordinary media file, and reports what the
   * phone says about both.
   */
  async soundCheck(): Promise<string> {
    this.unlock();
    // must start inside the tap, so the file itself begins with a silence
    const file = new Audio(wavUrl(2.4, 16000, (t) => (t < 1.3 ? 0 : chime(t - 1.3, 1046.5, 1568))));
    const media = file.play().then(
      () => 'ok',
      (e) => (e as Error).name || 'refused',
    );
    const ctx = this.ctx;
    if (!ctx) return 'no sound system';
    // (also when everything is off: somebody wants to hear it now)
    ctx.resume().catch(() => {});
    for (let i = 0; i < 10 && ctx.state !== 'running'; i++) await new Promise((r) => setTimeout(r, 60));
    const t0 = ctx.currentTime;
    if (ctx.state === 'running') {
      [523.25, 783.99].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const t = t0 + 0.05 + i * 0.22;
        o.type = 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.5, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.85);
      });
    }
    await new Promise((r) => setTimeout(r, 500));
    const clock = ctx.currentTime > t0 ? '' : ', clock stopped';
    const state = ctx.state;
    setTimeout(() => this.rest(), 1500);
    return `game ${state}${clock} · ${Math.round(ctx.sampleRate / 100) / 10} kHz · media ${await media}${isIOS() ? ' · iOS' : ''}`;
  }

  /** Resumes unless already running; iOS also uses the state 'interrupted' (calls, Siri, app switch). */
  private wake = () => {
    if (this.ctx && !this.mute && this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {});
  };

  /** there is nothing to hear: music and sounds are both off */
  private get mute() {
    return !(this.musicEnabled && this.musicVol > 0) && !(this.sfxEnabled && this.sfxVol > 0);
  }
  /** Everything off: then the whole sound system sleeps, and costs no battery. */
  private rest() {
    if (!this.ctx) return;
    if (!this.mute) {
      this.openChannel();
      return this.wake();
    }
    this.channel?.pause();
    this.ctx.suspend().catch(() => {});
  }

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
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -4;
    limit.knee.value = 3;
    limit.ratio.value = 20;
    limit.attack.value = 0.002;
    limit.release.value = 0.12;
    this.master.connect(comp).connect(limit).connect(ctx.destination);
    this.tail = limit;

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = this.musicLevel();
    this.musicGain.connect(this.master);
    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = this.sfxLevel();
    this.sfxGain.connect(this.master);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(2.8, 2.6);
    const revOut = ctx.createGain();
    revOut.gain.value = 0.9;
    this.reverb.connect(revOut).connect(this.master);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.22 * this.sfxLevel();
    this.reverbSend.connect(this.reverb);
    this.musicReverbSend = ctx.createGain();
    this.musicReverbSend.gain.value = 0.5 * this.musicLevel();
    this.musicReverbSend.connect(this.reverb);
  }

  private musicLevel = () => (this.musicEnabled ? this.musicVol * MUSIC_LEVEL : 0);
  private sfxLevel = () => (this.sfxEnabled ? this.sfxVol * SFX_LEVEL : 0);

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
    this.theme = theme;
    if (!this.ctx) return;
    if (!this.music) this.music = new MusicPlayer(this);
    // (music that is switched off is not made either)
    this.music.setTheme(this.musicEnabled && this.musicVol > 0 ? theme : null);
  }

  setMusic(enabled: boolean, volume = this.musicVol) {
    this.musicEnabled = enabled;
    this.musicVol = volume;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const v = this.musicLevel();
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setTargetAtTime(v, t, 0.25);
    this.musicReverbSend.gain.setTargetAtTime(v * 0.5, t, 0.25);
    this.setTheme(this.theme);
    this.rest();
  }

  setSfx(enabled: boolean, volume = this.sfxVol) {
    this.sfxEnabled = enabled;
    this.sfxVol = volume;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(this.sfxLevel(), t, 0.05);
    this.reverbSend.gain.setTargetAtTime(0.22 * this.sfxLevel(), t, 0.05);
    this.rest();
  }

  /** Briefly lower the music (e.g. during fanfares). */
  duck(amount = 0.35, seconds = 2) {
    if (!this.ctx || !this.musicEnabled) return;
    const t = this.ctx.currentTime;
    const v = this.musicLevel();
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setTargetAtTime(v * amount, t, 0.08);
    this.musicGain.gain.setTargetAtTime(v, t + seconds, 0.6);
  }
}

export const audio = new AudioEngine();
export type { AudioEngine };
export type { SfxName } from './sfx';
export type { MusicTheme } from './music';
