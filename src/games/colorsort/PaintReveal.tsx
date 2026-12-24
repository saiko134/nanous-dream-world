/** The painting is finished: it hangs in the light in its golden frame, before the results. */
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import '../../styles/paint.css';
import { Btn, burstAt } from '../../ui/components';
import { haptic, sfx } from '../../core/feedback';
import { useGame } from '../../core/store';
import { ART_COUNT, painted } from './special';
import { ArtPicture } from './ArtPicture';
import { PAINTINGS } from './paintings';

export function PaintReveal({ n, onNext, onGallery }: { n: number; onNext: () => void; onGallery: () => void }) {
  const made = useGame((s) => painted(s.flags));
  useEffect(() => {
    sfx('record');
    haptic('success');
    const t = [420, 900].map((ms, k) => setTimeout(() => burstAt(document.querySelector('.pr-frame'), 18 + k * 8, 150 + k * 40), ms));
    return () => t.forEach(clearTimeout);
  }, []);
  return createPortal(
    <div className="scrim pr-scrim" role="dialog" aria-modal="true" aria-label="A new painting">
      <i className="pr-rays" />
      <div className="pr-top ribbon">New painting!</div>
      <div className="pr-hang">
        <i className="pr-cord" />
        <div className="pr-frame pg-gold">
          <ArtPicture n={n} done now />
          <i className="pr-shine" />
        </div>
        <div className="pg-plate">
          <b>{PAINTINGS[n].name}</b>
          <small>by you and Dudley</small>
        </div>
      </div>
      <p className="pr-text">
        It hangs in Dudley&apos;s gallery now. <b>{made}</b> of {ART_COUNT} painted!
      </p>
      <div className="pr-actions">
        <Btn variant="gold" size="l" block shine sound="open" onClick={onNext}>
          LOVELY!
        </Btn>
        <Btn variant="cream" block sound="select" onClick={onGallery}>
          Visit the gallery
        </Btn>
      </div>
    </div>,
    document.body,
  );
}
