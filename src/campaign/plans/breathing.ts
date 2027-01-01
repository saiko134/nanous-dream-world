/** Breathing with somebody: five kittens, the sea, and Wren. */
import * as THREE from 'three';
import { sfx } from '../../core/feedback';
import { audio } from '../../core/audio/engine';
import { damp } from '../../core/util';
import { breathe } from '../beat/breath';
import type { Plan } from '../director';
import { MOODS } from '../diorama';
import { halo } from '../kit';
import type { Who } from '../actors';

const m7: Plan = {
  set: 'toren',
  theme: 'lullaby',
  cast: [['mama', 0.1, 0.3, 0.5, 0, 'loaf'], ['marigold', -0.75, 0.3, 1.5, 0.3, 'sleep'], ['otis', -0.25, 0.3, 1.9, 0.1, 'sleep'], ['teal', 0.4, 0.3, 1.9, -0.1, 'sleep'], ['klein', 0.95, 0.3, 1.5, -0.3, 'sleep'], ['wren', 0.1, 0.34, 1.35, 0, 'sleep']],
  view: { at: [0.1, 1.3, 0.9], w: 4.4, h: 4.6, pitch: 0.42 },
  async play(p) {
    const { d } = p;
    audio.setTheme(null);
    const small: Who[] = ['marigold', 'otis', 'teal', 'klein'];
    for (const w of [...small, 'wren'] as Who[]) d.actors.get(w)!.root.scale.multiplyScalar(0.8);
    d.look({ at: [0.1, 0.9, 1], w: 4.2, h: 5.6, pitch: 0.46 }, false, 1.6);
    const mama = d.actors.get('mama')!;
    p.arcade(true);
    await breathe(p, {
      title: 'Adem met mama mee',
      text: 'Houd vast: in. Laat los: uit. Blijf met je licht op de lijn.',
      n: 8,
      slow: 5.2,
      color: '#ffc27a',
      marks: [0.25, 0.5, 0.75, 1],
      done: 'Vier bolletjes van niets',
      air: (k, near) => {
        if (mama.cat) mama.cat.act.squash = 1 + k * 0.07;
        d.setLamp([0, 3.2 - k * 0.4, 1], (near ? 0.6 : 0.35) + k * 0.5);
      },
      good: (n) => {
        // every second breath somebody wakes up
        if (n % 2) return;
        const i = n / 2;
        const a = d.actors.get(small[i - 1])!;
        a.pose('loaf', 0.6);
        a.cat?.play('yawn');
        sfx('homeSqueak', { pitch: 1.9 + i * 0.1, gain: 0.5 });
        p.next();
        d.fx.burst('heart', a.root.position.clone().setY(1.1), { n: 6, color: '#ffb0c8', speed: 0.8, size: 0.26, life: 1.1, up: 0.8 });
      },
    });
    p.arcade(false);
    if (mama.cat) mama.cat.act.squash = 1;
  },
  stay: true,
};

const m37: Plan = {
  set: 'rotsen',
  cast: [['mama', 1.2, 0.02, 1.4, -0.3, 'sit'], ['klein', -1, 0.02, 1.2, 0.3, 'sit']],
  async play(p) {
    const { d } = p;
    const water = d.place.group.children.find((c) => (c as THREE.Mesh).position.y === -2.1)!;
    const mama = d.cast('mama', [0.75, -2.9, 7.4], -0.5);
    const kit = d.cast('klein', [-0.35, -2.45, 7.7], 0.5);
    mama.pose('stand', 0);
    kit.pose('loaf', 0);
    d.look({ at: [0.1, -1.6, 7], w: 4.8, h: 6, pitch: 0.36 }, true);
    let k = 0;
    p.tick((dt, t) => {
      // the sea comes up as you breathe in
      const y = Math.sin(t * 1.3) * 0.05 + k * 0.42;
      water.position.y = -2.1 + y * 0.5;
      kit.root.position.y = -2.45 + y;
      kit.root.rotation.z = Math.sin(t * 1.5) * 0.1;
      kit.root.rotation.x = -0.18 * k;
      mama.root.position.y = -2.9 + y * 0.4;
      if (kit.cat) kit.cat.act.ears = damp(kit.cat.act.ears, -0.6 + k * 0.3, 3, dt);
    });
    p.arcade(true);
    await breathe(p, {
      title: 'Drijf mee met de golven',
      text: 'Houd vast als de golf komt. Laat los als hij zakt.',
      n: 12,
      slow: 4.3,
      color: '#8fe0f0',
      sea: true,
      // after a few small ones comes a large one
      deep: (i) => [0.7, 0.8, 1, 0.7, 1.25, 0.8, 1, 1.3, 0.75, 1.1][i % 10],
      marks: [0.5, 1],
      done: 'Hij zwemt! Staand.',
      air: (x) => (k = x),
      good: () => {
        sfx('homeSplash', { gain: 0.2, pitch: 0.7 });
        d.fx.burst('bubble', new THREE.Vector3(0.1, -1.9, 8), { n: 9, color: '#e6fbff', speed: 1.2, size: 0.2, life: 1 });
      },
    });
    p.arcade(false);
    water.position.y = -2.1;
  },
  end: { set: 'rotsen', cast: [['mama', 0.75, -2.9, 7.4, -0.4, 'stand'], ['klein', -0.5, -2.62, 7.8, 0.4, 'stand']], view: { at: [0.1, -1.7, 7], w: 4.6, h: 5, pitch: 0.28 } },
};

const m49: Plan = {
  set: 'toren',
  mood: 'night',
  theme: 'lullaby',
  cast: [['mama', -1.9, 0, 1.6, 0.6, 'sit'], ['klein', 0.55, 0.72, 1.6, -0.5, 'loaf'], ['wren', -0.15, 0.78, 1.7, 0.3, 'loaf']],
  view: { at: [-0.2, 1.5, 0.8], w: 5, h: 5.2, pitch: 0.28 },
  async play(p) {
    const { d } = p;
    audio.setTheme(null);
    d.look({ at: [0.2, 1, 1.4], w: 3.5, h: 4.8, pitch: 0.38 }, false, 1.4);
    const wren = d.actors.get('wren')!;
    const kit = d.actors.get('klein')!;
    const warm = halo('#ffb060', 3.4, [0.2, 0.9, 1.4], 0);
    d.scene.add(warm);
    let cold = 1;
    p.tick((dt) => {
      if (wren.cat) wren.cat.act.shiver = damp(wren.cat.act.shiver, cold, 3, dt);
      (warm.material as THREE.SpriteMaterial).opacity = damp((warm.material as THREE.SpriteMaterial).opacity, (1 - cold) * 0.5, 2, dt);
    });
    d.light({ ...MOODS.night, hemi: 0.9, lampK: 30 });
    p.arcade(true);
    await breathe(p, {
      title: 'Adem met haar mee',
      text: 'Ze rilt. Blijf bij haar tot de lijn weer rustig is.',
      n: 11,
      slow: 4.5,
      color: '#ffb884',
      shiver: (good) => 1 - good / 11,
      marks: [1],
      done: 'Ze rilt niet meer',
      air: (k) => {
        if (kit.cat) kit.cat.act.squash = 1 + k * 0.06;
        if (wren.cat) wren.cat.act.squash = 1 + k * 0.06;
      },
      good: (i) => (cold = 1 - i / 11),
    });
    p.arcade(false);
    d.scene.remove(warm);
  },
  end: { set: 'toren', mood: 'night', cast: [['mama', -1.7, 0, 2.0, 0.7, 'sit'], ['klein', 0.55, 0.72, 1.6, -0.5, 'loaf'], ['wren', -0.15, 0.78, 1.7, 0.3, 'loaf']], view: { at: [-0.1, 1.4, 1], w: 4.4, h: 4.8, pitch: 0.28 } },
};

export const BREATHS: Record<number, Plan> = { 7: m7, 37: m37, 49: m49 };
