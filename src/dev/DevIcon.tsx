/**
 * Dev tool (#/dev/icon?size=512&mask=1): the app icon, composed from the real
 * 3D cat portrait. scripts/make-icons.mjs screenshots this page into
 * public/icons. Not reachable from the game UI.
 */
import { useEffect, useState } from 'react';
import { catPortrait } from '../cat/portraits';

export function DevIcon() {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const size = Number(q.get('size') ?? 512);
  const mask = q.get('mask') === '1';
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setUrl(catPortrait({ skin: 'original', accessories: {} }, 'head', 1024)), 200);
    return () => clearTimeout(t);
  }, []);
  // maskable icons keep the important part inside the central 80 % circle
  const catScale = mask ? 0.8 : 1.02;
  const stars: [number, number, number][] = [
    [0.14, 0.16, 0.022],
    [0.84, 0.12, 0.016],
    [0.9, 0.34, 0.012],
    [0.1, 0.42, 0.012],
    [0.22, 0.08, 0.01],
  ];
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#111', display: 'grid', placeItems: 'start', zIndex: 100 }}>
      <div
        id="icon"
        data-ready={url ? '1' : '0'}
        style={{
          position: 'relative',
          width: size,
          height: size,
          overflow: 'hidden',
          background: 'radial-gradient(75% 70% at 50% 38%, #ffe3ef 0%, #f5a6c8 32%, #a983e6 68%, #3b2a7a 100%)',
        }}
      >
        {/* moon */}
        <div
          style={{
            position: 'absolute',
            left: size * (mask ? 0.66 : 0.7),
            top: size * (mask ? 0.14 : 0.07),
            width: size * 0.16,
            height: size * 0.16,
            borderRadius: '50%',
            boxShadow: `${size * 0.035}px ${-size * 0.02}px 0 0 #ffe7a6`,
            filter: `drop-shadow(0 0 ${size * 0.03}px rgba(255,231,166,.8))`,
          }}
        />
        {stars.map(([x, y, r], i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: size * x,
              top: size * y,
              width: size * r * 2,
              height: size * r * 2,
              background: '#fffbe8',
              clipPath: 'polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%)',
              opacity: mask && (x < 0.15 || x > 0.85) ? 0 : 0.95,
            }}
          />
        ))}
        {url && (
          <img
            src={url}
            alt=""
            style={{
              position: 'absolute',
              left: '50%',
              top: mask ? '52%' : '50%',
              width: size * catScale,
              height: size * catScale,
              transform: 'translate(-50%, -50%)',
              filter: `drop-shadow(0 ${size * 0.02}px ${size * 0.03}px rgba(40,20,80,.35))`,
            }}
          />
        )}
        {/* cloud in front: the cat sits in it */}
        {[
          [0.12, 0.13, 0.15],
          [0.88, 0.12, 0.14],
          [0.3, 0.06, 0.12],
          [0.7, 0.06, 0.12],
        ].map(([x, b, r], i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: size * (x - r),
              bottom: size * (b - r),
              width: size * r * 2,
              height: size * r * 2,
              borderRadius: '50%',
              background: 'radial-gradient(60% 60% at 45% 35%, #ffffff, #f3e8ff 65%, #dccbf7)',
            }}
          />
        ))}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: -size * 0.09,
            width: size * 1.25,
            height: size * 0.27,
            transform: 'translateX(-50%)',
            borderRadius: '50%',
            background: 'radial-gradient(60% 70% at 50% 35%, #ffffff, #f3e8ff 60%, #d9c8f5)',
            boxShadow: `0 ${-size * 0.01}px ${size * 0.05}px rgba(255,255,255,.6)`,
          }}
        />
        {!mask && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              boxShadow: `inset 0 0 0 ${size * 0.018}px rgba(246,203,114,.9), inset 0 0 ${size * 0.08}px rgba(255,255,255,.35)`,
              borderRadius: size * 0.22,
            }}
          />
        )}
      </div>
    </div>
  );
}
