/** Development tool: inspect the cat, every skin, pose and animation. */
import { useRef, useState } from 'react';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { SKINS, ACCESSORIES, type AccessoryId, type AccessorySlot, type SkinId } from '../config/cosmetics';
import type { CatAction, CatPose } from '../cat/CatRig';
import type { EnvKind } from '../scenes/environments';
import { catPortrait } from '../cat/portraits';
import { audio } from '../core/audio/engine';

export function DevCat() {
  const [skin, setSkin] = useState<SkinId | 'mystery'>('original');
  const [acc, setAcc] = useState<Partial<Record<AccessorySlot, AccessoryId>>>({});
  const [pose, setPose] = useState<CatPose>('sit');
  const [env, setEnv] = useState<EnvKind>('pedestal');
  const api = useRef<CatStageApi | null>(null);
  const look = { skin, accessories: acc };
  const btn: React.CSSProperties = { padding: '4px 8px', margin: 2, borderRadius: 8, border: '1px solid #fff6', background: '#0005', color: '#fff', fontSize: 12 };
  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column', background: 'var(--sky-gradient)' }} onPointerDown={() => audio.unlock()}>
      <CatStage env={env} look={look} pose={pose} turntable={env === 'pedestal'} style={{ flex: 1 }} onReady={(a) => (api.current = a)} />
      <div style={{ padding: 6, maxHeight: '42%', overflow: 'auto', background: '#0006' }}>
        <div>
          {(['island', 'pedestal', 'cushion'] as EnvKind[]).map((e) => (
            <button key={e} style={btn} onClick={() => setEnv(e)}>
              {e}
            </button>
          ))}
        </div>
        <div>
          {[...SKINS.map((s) => s.id), 'mystery' as const].map((s) => (
            <button key={s} style={{ ...btn, background: s === skin ? '#f6cb72' : '#0005' }} onClick={() => setSkin(s)}>
              {s}
            </button>
          ))}
        </div>
        <div>
          {ACCESSORIES.map((a) => (
            <button
              key={a.id}
              style={{ ...btn, background: acc[a.slot] === a.id ? '#f6cb72' : '#0005' }}
              onClick={() => setAcc((x) => ({ ...x, [a.slot]: x[a.slot] === a.id ? undefined : a.id }))}
            >
              {a.id}
            </button>
          ))}
        </div>
        <div>
          {(['sit', 'stand', 'loaf', 'sleep'] as CatPose[]).map((p) => (
            <button key={p} style={btn} onClick={() => setPose(p)}>
              {p}
            </button>
          ))}
        </div>
        <div>
          {(['blink', 'yawn', 'happy', 'surprised', 'purr', 'meow', 'pawReach', 'victory', 'nod', 'stretch'] as CatAction[]).map((a) => (
            <button key={a} style={btn} onClick={() => api.current?.play(a)}>
              {a}
            </button>
          ))}
          <button style={btn} onClick={() => api.current?.equipBurst()}>
            equip
          </button>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <img src={catPortrait(look, 'head', 128)} width={64} height={64} />
          <img src={catPortrait(look, 'full', 128)} width={64} height={64} />
          <img src={catPortrait(look, 'silhouette', 128)} width={64} height={64} />
          <img src={catPortrait(look, 'loaf', 128)} width={64} height={64} />
        </div>
      </div>
    </div>
  );
}
