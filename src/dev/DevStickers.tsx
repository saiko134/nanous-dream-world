/** Development tool: all podium stickers, big and small. */
import { STICKERS } from '../config/stickers';
import { Sticker } from '../ui/stickers';

export function DevStickers() {
  return (
    <div className="dev-look" style={{ position: 'fixed', inset: 0, overflow: 'auto', background: 'linear-gradient(#f6cb72, #d9953b)', padding: 10 }}>
      <img alt="" src="data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%222%22 height=%222%22/>" width={2} height={2} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
        {STICKERS.map((s) => (
          <div key={s.id} style={{ textAlign: 'center' }}>
            <Sticker id={s.id} />
            <Sticker id={s.id} size={40} style={{ display: 'inline' }} />
            {s.name}
          </div>
        ))}
      </div>
    </div>
  );
}
