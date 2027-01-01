/**
 * The family in the rest of the game: after the first patch two kittens whisper
 * in a finished room when it is evening, after the second Wren rides along on
 * his back in Dudley Jump.
 */
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { disposeObject } from '../three/builder';
import { useEnv } from '../three/env';
import { dreamyLights, snapshot } from '../three/stage';
import { sfx } from '../core/feedback';
import { actor } from './actors';
import { Face } from './faces';

/** dark enough to whisper */
export const isEvening = (h = new Date().getHours()) => h >= 18 || h < 7;

type Talk = [who: 'klein' | 'wren' | 'otis' | 'marigold' | 'teal', text: string][];
const TALKS: Talk[] = [
  [['wren', 'Slaapt hij al?'], ['klein', 'Nee. Hij doet alsof.'], ['wren', 'Dat kan ik ook.']],
  [['otis', 'Ruik jij ook koekjes?'], ['marigold', 'Dat is het kleed, Otis.'], ['otis', 'Lekker kleed.']],
  [['marigold', 'Eén stoel. Twee lampen.'], ['wren', 'En wij.'], ['marigold', 'Jullie tel ik altijd het eerst.']],
  [['wren', 'Mogen we hier wonen?'], ['klein', 'Het is maar een droom.'], ['wren', 'Dat vroeg ik niet.']],
  [['otis', 'Wie ligt er in het midden?'], ['wren', 'Ik.'], ['otis', 'Je lag gisteren ook al in het midden.']],
  [['klein', 'Die lamp moet aan blijven.'], ['wren', 'Waarom?'], ['klein', 'Gewoon. Dan weten ze het.']],
  [['marigold', 'Zachtjes. Teal slaapt.'], ['otis', 'Teal is doof.'], ['marigold', 'Zachtjes lopen dan.']],
];

/** two heads over the edge of the picture, who think nobody hears them */
export function Whisper({ seed }: { seed: number }) {
  const talk = TALKS[seed % TALKS.length];
  const [n, setN] = useState(-1);
  useEffect(() => {
    const t = setTimeout(
      () => {
        setN((k) => (k >= talk.length ? -1 : k + 1));
        if (n + 1 < talk.length) sfx('meow', { pitch: 1.9 + (n % 2) * 0.14, gain: 0.1 });
      },
      n < 0 ? 1300 : n >= talk.length ? 7000 : 2700,
    );
    return () => clearTimeout(t);
  }, [n, talk.length]);
  const two = Array.from(new Set(talk.map((x) => x[0])));
  const line = talk[n];
  return (
    <div className="st-whisper" aria-hidden>
      {line && (
        <p key={n} className={line[0] === two[0] ? 'is-left' : 'is-right'}>
          {line[1]}
        </p>
      )}
      {two.map((w, i) => (
        <span key={w} className={`${i ? 'is-right' : 'is-left'} ${line?.[0] === w ? 'is-on' : ''}`}>
          <Face who={w} size={66} />
        </span>
      ))}
    </div>
  );
}

/** Wren, holding on tight */
export function wrenPicture(size = 160): string {
  const scene = new THREE.Scene();
  useEnv(scene, 0.5);
  scene.add(dreamyLights({ shadow: false }).group);
  const a = actor('wren', true);
  a.pose('sit', 0);
  a.look(new THREE.Vector3(1.4, 1.4, 5));
  a.root.rotation.y = 0.35;
  scene.add(a.root);
  for (let i = 0; i < 40; i++) a.update(1 / 30, i / 30);
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(a.cat!.head);
  const mid = box.getCenter(new THREE.Vector3());
  const half = (box.max.y - box.min.y) * 0.78;
  const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 60);
  cam.position.set(mid.x, mid.y - half * 0.2, half / Math.tan((10 * Math.PI) / 180));
  cam.lookAt(mid.x, mid.y - half * 0.28, 0);
  const url = snapshot(scene, cam, size, size);
  a.dispose();
  disposeObject(a.root);
  return url;
}
