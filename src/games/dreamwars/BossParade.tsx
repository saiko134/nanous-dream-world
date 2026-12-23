/** All six bosses side by side for the update window. Two of them keep themselves to themselves until you meet them. */
import { useEffect, useRef } from 'react';
import { bossArt } from './art';
import { paintBoss } from './bosses/portrait';
import { calmPose, type BossAct } from './bosses/rigs';
import type { BossKind } from './world';

const LINE: { kind: BossKind; x: number; y: number; k: number; act: BossAct; secret?: boolean }[] = [
  { kind: 'kraken', x: 70, y: 196, k: 1.02, act: 'move', secret: true },
  { kind: 'duck', x: 632, y: 196, k: 1.02, act: 'move', secret: true },
  { kind: 'moon', x: 172, y: 104, k: 1.08, act: 'big' },
  { kind: 'woof', x: 530, y: 112, k: 1.04, act: 'move' },
  { kind: 'cucumber', x: 432, y: 206, k: 1.24, act: 'two' },
  { kind: 'vacuum', x: 274, y: 220, k: 1.24, act: 'one' },
];

export default function BossParade() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let gone = false;
    void Promise.all(LINE.map((b) => bossArt(b.kind).catch(() => null))).then((arts) => {
      const c = ref.current?.getContext('2d');
      if (gone || !c) return;
      c.imageSmoothingQuality = 'high';
      LINE.forEach((b, i) => {
        const art = arts[i];
        if (!art) return;
        const pose = { ...calmPose(1.4 + i), act: b.act, wind: 0.45, rage: b.secret ? 0 : 0.5, lx: b.x < 350 ? 0.4 : -0.4, ly: -0.5 };
        if (!b.secret) return paintBoss(c, b.kind, art.image, pose, b.x, b.y, b.k);
        // only his outline, and a question mark
        const cv = document.createElement('canvas');
        cv.width = 700;
        cv.height = 340;
        const q = cv.getContext('2d')!;
        paintBoss(q, b.kind, art.image, pose, b.x, b.y, b.k);
        q.globalCompositeOperation = 'source-in';
        q.fillStyle = '#1d1048';
        q.fillRect(0, 0, 700, 340);
        c.drawImage(cv, 0, 0);
      });
      c.font = "800 78px 'Baloo 2', sans-serif";
      c.textAlign = 'center';
      c.lineWidth = 12;
      c.lineJoin = 'round';
      c.strokeStyle = '#1d1048';
      c.fillStyle = '#ffd45c';
      for (const b of LINE)
        if (b.secret) {
          c.strokeText('?', b.x + (b.x < 350 ? -14 : 18), b.y + 60);
          c.fillText('?', b.x + (b.x < 350 ? -14 : 18), b.y + 60);
        }
      ref.current!.classList.add('is-there');
    });
    return () => void (gone = true);
  }, []);
  return <canvas ref={ref} width={700} height={340} className="upd-bosses" />;
}
