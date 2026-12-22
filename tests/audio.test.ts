import { afterEach, expect, it, vi } from 'vitest';
import { audio } from '../src/core/audio/engine';

afterEach(() => vi.unstubAllGlobals());

it('sound keeps trying to start on every tap and ignores the iPhone silent switch', () => {
  const listeners: Record<string, () => void> = {};
  const session = { type: 'auto' };
  let resumes = 0;
  const node = (): any => ({ gain: {}, threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect: (n: unknown) => n, start() {} });
  class FakeContext {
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
  vi.stubGlobal('navigator', { audioSession: session });
  vi.stubGlobal('document', { hidden: false, addEventListener: (type: string, fn: () => void) => (listeners[type] = fn) });

  audio.unlock();
  expect(session.type).toBe('playback');
  expect(resumes).toBe(1);
  listeners.touchend();
  expect(resumes).toBe(2);
  (audio.ctx as any).state = 'interrupted';
  listeners.click();
  expect(resumes).toBe(3);
  (audio.ctx as any).state = 'running';
  listeners.click();
  expect(resumes).toBe(3);
});
