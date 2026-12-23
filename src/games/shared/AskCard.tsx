/** Duddley asks something in the middle of a game: a card from the bottom, with his head on top of it. */
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePlayerLook } from '../../app/nav';
import { usePortrait } from '../../cat/portraits';
import { sfx } from '../../core/feedback';

interface Props {
  label: string;
  /** the little thing that floats next to his ear */
  badge: ReactNode;
  title: string;
  text: ReactNode;
  onClose: () => void;
  children: ReactNode;
}
export function AskCard({ label, badge, title, text, onClose, children }: Props) {
  const head = usePortrait(usePlayerLook(), 'head', 256);
  useEffect(() => {
    sfx('open');
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const outside = (e: React.PointerEvent) => {
    if (e.target !== e.currentTarget) return;
    sfx('close');
    onClose();
  };
  return createPortal(
    <div className="scrim hint-scrim" onPointerDown={outside}>
      <div className="hint-card" role="dialog" aria-modal="true" aria-label={label}>
        <div className="hint-head">
          <i className="hint-rays" />
          {head && <img src={head} alt="" draggable={false} />}
          <span className="hint-bulb">{badge}</span>
        </div>
        <h3>{title}</h3>
        <p>{text}</p>
        {children}
      </div>
    </div>,
    document.body,
  );
}
