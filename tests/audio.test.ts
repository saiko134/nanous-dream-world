import { afterEach, expect, it, vi } from 'vitest';
import { audio } from '../src/core/audio/engine';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('sound keeps trying to start on every tap and ignores the iPhone silent switch', () => {
  const listeners: Record<string, () => void> = {};
  const session = { type: 'auto' };
  let resumes = 0;
  let built = 0;
  let plays = 0;
  vi.useFakeTimers();
  const node = (): any => ({ gain: {}, threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect: (n: unknown) => n, start() {} });
  class FakeContext {
    constructor() {
      built++;
    }
    currentTime = 0;
    close = () => Promise.resolve();
    state = 'suspended';
    sampleRate = 100;
    destination = {};
    resume() {
      resumes++;
      return Promise.reject(new Error('refused'));
    }
    createGain = node;
    createDynamicsCompressor = node;
    createConvolver = node;
    createBufferSource = node;
    createBuffer = (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) });
  }
  vi.stubGlobal('window', { AudioContext: FakeContext });
  vi.stubGlobal('navigator', { audioSession: session, userAgent: 'iPhone' });
  const media = { paused: true, loop: false, src: '', setAttribute() {}, play: () => (plays++, (media.paused = false), Promise.resolve()), pause: () => (media.paused = true) };
  vi.stubGlobal('document', { hidden: false, createElement: () => media, addEventListener: (type: string, fn: () => void) => (listeners[type] = fn) });

  audio.unlock();
  expect(session.type).toBe('playback');
  expect(resumes).toBe(1);
  // the silent media track runs from the first tap on
  expect(plays).toBe(1);
  expect(media.loop).toBe(true);
  expect(media.src).toMatch(/^data:audio\/wav;base64,UklGR/);
  listeners.touchend();
  expect(resumes).toBe(2);
  (audio.ctx as any).state = 'interrupted';
  listeners.click();
  expect(resumes).toBe(3);
  (audio.ctx as any).state = 'running';
  listeners.click();
  expect(resumes).toBe(3);
  expect(built).toBe(1);

  // "running", but the clock stands still: the next tap builds a new sound system
  vi.advanceTimersByTime(1300);
  listeners.click();
  expect(built).toBe(2);
  expect(audio.ctx!.state).toBe('suspended');
});
