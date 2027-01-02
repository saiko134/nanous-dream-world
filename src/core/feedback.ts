/**
 * Feedback = sound + haptics, always respecting the player's settings.
 * Haptics: Vibration API on Android; on iOS (no Vibration API) we use the
 * native switch-control haptic that Safari 18+ fires inside user gestures.
 */
import { audio, type SfxName } from './audio/engine';
import { playMaterial, type Material, type SfxOpts } from './audio/sfx';
import { useGame } from './store';

let iosSwitch: HTMLLabelElement | null = null;
const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

function iosTick() {
  if (canVibrate) return;
  if (!iosSwitch) {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.id = 'ndw-haptic';
    input.style.display = 'none';
    const label = document.createElement('label');
    label.htmlFor = 'ndw-haptic';
    label.style.display = 'none';
    document.body.append(input, label);
    iosSwitch = label;
  }
  iosSwitch.click();
}

export type HapticKind = 'light' | 'medium' | 'success' | 'soft' | 'slam' | 'rumble';

export function haptic(kind: HapticKind = 'light') {
  if (!useGame.getState().settings.haptics) return;
  try {
    if (canVibrate) {
      const p: Record<HapticKind, number | number[]> = {
        soft: 6,
        light: 10,
        medium: 18,
        success: [12, 40, 18],
        slam: [34, 24, 14],
        // a chest that winds itself up: closer and closer together
        rumble: [8, 190, 9, 160, 10, 130, 12, 105, 13, 85, 15, 66, 17, 50, 19, 38, 22, 28, 25, 20, 30, 14, 40, 10, 60],
      };
      navigator.vibrate(p[kind]);
    } else {
      iosTick();
    }
  } catch {
    /* not supported */
  }
}

export function sfx(name: SfxName, opts?: SfxOpts) {
  audio.play(name, opts);
}

export function materialSfx(kind: 'pick' | 'place', m: Material, opts?: SfxOpts) {
  if (!useGame.getState().settings.sfx) return;
  playMaterial(audio, kind, m, opts);
}

/** Standard UI tap: soft pop + light haptic. */
export function tapFx(pitch = 1) {
  audio.play('tap', { pitch });
  haptic('soft');
}

/** Keep the audio engine in sync with saved settings. */
export function bindAudioSettings() {
  let last: unknown;
  const apply = () => {
    const s = useGame.getState().settings;
    if (s === last) return;
    last = s;
    audio.setMusic(s.music, s.musicVolume);
    audio.setSfx(s.sfx, s.sfxVolume);
  };
  apply();
  return useGame.subscribe(apply);
}
