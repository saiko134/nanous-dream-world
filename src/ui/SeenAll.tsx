/**
 * One tap, and nothing in the Locker is called new any more: outfits, things to
 * wear, eyes and stickers, all at once and without trying anything on. Only
 * there while something is new; the number on the LOCKER button goes with it.
 */
import { useGame } from '../core/store';
import { haptic, sfx } from '../core/feedback';
import { burstAt } from './components';
import { CheckIcon } from './icons';

export function SeenAll() {
  const n = useGame((s) => s.newItems.length);
  if (!n) return null;
  return (
    <button
      className="lk-seen"
      aria-label={`Mark all ${n} new things as seen`}
      onClick={(e) => {
        sfx('select', { pitch: 1.15 });
        haptic('success');
        burstAt(e.currentTarget, 12, 60);
        useGame.getState().clearNew();
      }}
    >
      <CheckIcon size={19} />
      <span className="is-long">Mark all seen</span>
      <span className="is-short">All seen</span>
    </button>
  );
}
