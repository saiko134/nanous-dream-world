/** Bath water, pots of paint, and the rooms of the story. */
import { audio } from '../../core/audio/engine';
import { sfx } from '../../core/feedback';
import { bowl } from '../kit';
import type { Cast, Plan } from '../director';
import { PaintGame, RoomGame, paintLevel } from '../games';
import { thing } from '../sets';

const paint = (set: Plan['set'], cast: Cast[], of: number, world: number, level: () => ReturnType<typeof paintLevel>, tip: string, extra: Partial<Plan> = {}): Plan => ({
  set,
  cast,
  async play(p) {
    p.count(0, of);
    p.tip(tip);
    const l = level();
    let was = 0;
    await new Promise<void>((done) =>
      p.mount(
        <PaintGame
          level={l}
          world={world}
          onTube={(n) => {
            if (n === was) return;
            if (n > was) p.tip('');
            was = n;
            p.count(n, of);
            p.cue(n / of);
          }}
          onDone={done}
        />,
      ),
    );
    await p.wait(0.6);
  },
  ...extra,
});
const KITS: Cast[] = [['marigold', -2, 0, 1.1, 0.5, 'sit'], ['otis', -1, 0, 1.6, 0.3, 'sit'], ['klein', 0.2, 0, 1.9, 0, 'sit'], ['wren', 1.2, 0, 1.8, -0.2, 'sit'], ['teal', 2.1, 0, 1.1, -0.5, 'sit']];

/* strawberry 0, tangerine 1, lemon 2, lime 3, emerald 4, aqua 5, sky 6, blue 7, grape 8, orchid 9, cocoa 10, milk 11 */
const m16 = paint('ambrose', [['mama', 0.4, 0.08, 0.1, 0, 'sit'], ...KITS], 6, 6, () => paintLevel(11, [1, 4, 5, 6, 9, 2], 'fizz'), 'Giet gelijk bij gelijk');
const m35 = paint('steiger', [['ambrose', 1.8, 0, -0.2, -0.3], ['mama', -2.7, 0, 0.2, 0.4, 'sit'], ...KITS], 7, 1, () => paintLevel(15, [1, 4, 5, 9, 8, 0, 11], 'syrup'), 'Giet gelijk bij gelijk');
const m43 = paint('steiger', [['visser', 1.9, 0, -0.1, -0.3], ['teal', 0.1, 0, 0.6, 0.3, 'sit'], ['marigold', -2, 0, 1.2, 0.5, 'sit'], ['otis', -1.1, 0, 1.7, 0.3, 'sit'], ['klein', 0.9, 0, 1.8, -0.2, 'sit'], ['wren', 1.9, 0, 1.7, -0.3, 'sit']], 7, 2, () => paintLevel(50, [9, 2, 6, 4, 0, 8, 10], 'syrup'), 'Giet gelijk bij gelijk');

const room = (nr: number, of: number, set: Plan['set'], cast: Cast[], extra: Partial<Plan> & { tip?: string } = {}): Plan => ({
  set,
  cast,
  async play(p) {
    p.count(0, of);
    p.tip(extra.tip ?? 'Tik op de doos, en zet alles op zijn plek');
    p.d.out();
    audio.setTheme(nr === 20 || nr === 45 ? 'lullaby' : nr === 38 ? 'dr3' : 'dr0');
    await new Promise<void>((done) =>
      p.mount(
        <RoomGame
          nr={nr}
          onPlace={(n) => {
            p.count(n, of);
            p.cue(n / of);
            if (n > 0) p.tip('');
          }}
          onDone={done}
        />,
      ),
    );
    sfx('sparkle', { gain: 0.4 });
    await p.wait(1.6);
  },
  ...extra,
});
const BED: Cast[] = [['klein', -0.35, 0.34, 1.4, 0.3, 'loaf'], ['wren', 0.5, 0.34, 1.5, -0.3, 'loaf'], ['mama', -1.7, 0.3, 0.5, 0.2, 'sleep'], ['otis', 1.3, 0.34, 0.9, 0, 'sleep']];

const m9 = room(9, 12, 'toren', [['ambrose', 2.3, 0, -0.1, -0.4], ['mama', -0.2, 0, 2.3, 0.2, 'loaf']], {
  end: { set: 'toren', cast: [['ambrose', 2.4, 0, -0.1, -0.4], ['mama', 0.1, 0.34, 0.4, 0, 'sleep'], ['marigold', -0.8, 0.36, 1.4, 0.2, 'sleep'], ['otis', 1, 0.36, 1.3, -0.2, 'sleep'], ['klein', 0.1, 0.36, 1.8, 0, 'sleep']] },
});
const m18 = room(18, 16, 'regen', KITS, { end: { set: 'regen', cast: [['ambrose', 1.5, 0, -0.1, -0.3], ...KITS] } });
const m20 = room(20, 12, 'toren', BED, { mood: 'night', end: { set: 'toren', mood: 'night', cast: [['klein', -0.35, 0.34, 1.4, 0.3, 'loaf'], ['wren', 0.5, 0.34, 1.5, -0.3, 'sleep'], ['mama', -1.7, 0.3, 0.5, 0.2, 'sleep'], ['otis', 1.3, 0.34, 0.9, 0, 'sleep']], view: { at: [0.1, 1.5, 0.7], w: 4.8, h: 5.2, pitch: 0.24 } } });
const ROCKS: Cast[] = [['mama', -0.9, 0.02, 0.5, 0.2, 'sit'], ['papa', 0.9, 0.02, 0.4, -0.2, 'sit'], ['marigold', -2.3, 0.02, 1, 0.5, 'sit'], ['otis', -1.3, 0.02, 1.6, 0.3, 'sit'], ['klein', -0.1, 0.02, 1.7, 0, 'sit'], ['wren', 1, 0.02, 1.7, -0.2, 'sit'], ['teal', 2.2, 0.02, 1, -0.5, 'sit']];
const m28 = room(28, 18, 'rotsen', ROCKS, {
  cast: [['dudley', -0.6, 0.02, 1.6, 0.3, 'sit'], ['bobijn', 1.4, 2.1, 1, -0.4]],
  end: { set: 'rotsen', cast: ROCKS, beats: { 0: (d) => ROCKS.forEach(([, x, y, z]) => d.scene.add(thing((b) => bowl(b, [0, 0, 0], 0.26, '#e9dcc8', 'milk'), [x * 1.02, y, z + 0.75]))) } },
});
const m38 = room(38, 14, 'toren', BED, { mood: 'night', end: { set: 'toren', mood: 'night', cast: [['klein', -0.35, 0.34, 1.4, 0.3, 'sleep'], ['wren', 0.5, 0.34, 1.5, -0.3, 'loaf'], ['mama', -1.7, 0.3, 0.5, 0.2, 'sleep'], ['otis', 1.3, 0.34, 0.9, 0, 'sleep']], view: { at: [0.1, 1.5, 0.7], w: 4.8, h: 5.2, pitch: 0.24 } } });
const m45 = room(45, 18, 'toren', BED, { mood: 'night' });

export const GAMES: Record<number, Plan> = { 9: m9, 16: m16, 18: m18, 20: m20, 28: m28, 35: m35, 38: m38, 43: m43, 45: m45 };
