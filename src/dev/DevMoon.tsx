/** Every phase of Dudley's moon and the signs of the ranks, big and small. */
import { RANKS } from '../config/moon';
import { DudleyMoon, MoonBar, MoonMini, MoonPct, RankEmblem, RankName } from '../ui/moon';

export function DevMoon() {
  const full = [0, 120, 1500, 3400, 5000, 6300, 8000, 9400, 9990, 10000];
  return (
    <div style={{ background: '#1a1240', color: '#fff', minHeight: '100vh', padding: 16, display: 'grid', gap: 14, fontWeight: 800 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {full.map((f) => (
          <div key={f} style={{ textAlign: 'center' }}>
            <DudleyMoon full={f} size={150} glow />
            <div>
              <MoonMini full={f} size={22} /> <MoonPct full={f} digits={2} />
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {RANKS.map((r, i) => (
          <div key={r} style={{ textAlign: 'center' }}>
            <RankEmblem rank={i} size={150} />
            <div>
              <RankEmblem rank={i} size={46} /> <RankEmblem rank={i} size={26} /> <RankEmblem rank={i} size={18} /> <RankEmblem rank={i} size={46} off />
            </div>
            <div style={{ fontSize: 17 }}>
              <RankName rank={i}>Dudley Fan</RankName>
            </div>
            <small>{r}</small>
          </div>
        ))}
      </div>
      {[300, 2600, 4730, 10000].map((f) => (
        <div key={f} style={{ width: 360, padding: '10px 20px' }}>
          <MoonBar full={f} rank={Math.floor(f / 2000)} />
          <div style={{ height: 30 }} />
          <MoonBar full={f} rank={Math.floor(f / 2000)} big mark={3500} />
        </div>
      ))}
    </div>
  );
}
