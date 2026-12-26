/**
 * A podium block: number and score on top, below it the face that players
 * cover with their own stickers. The leaderboard, the editor and the Locker
 * all draw this one, so what you make is exactly what others see.
 */
import type { ReactNode, Ref } from 'react';
import type { PlacedSticker } from '../config/stickers';
import { formatNumber } from '../core/util';
import { StarIcon, TrophyIcon } from './icons';
import { StickerLayer } from './stickers';

export function PodiumBlock({
  place,
  num = place,
  score,
  points,
  value,
  sub,
  stickers,
  faceRef,
  children,
  className,
}: {
  /** gold, silver, bronze, or the lilac block of everybody else */
  place: 1 | 2 | 3 | 4;
  /** the number on it (0: no place yet) */
  num?: number;
  score: number;
  /** the score is a high score, not trophies */
  points?: boolean;
  /** something else than a number of trophies or points: how full the moon is */
  value?: ReactNode;
  sub?: ReactNode;
  stickers: readonly PlacedSticker[];
  /** the face itself (the editor measures it) */
  faceRef?: Ref<HTMLDivElement>;
  /** drawn over the stickers */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`podium-block pb${place} ${className ?? ''}`}>
      <div className="podium-top">
        <span className="podium-num">{num || '–'}</span>
        <span className="podium-score">
          {value ?? (
            <>
              {points ? <StarIcon /> : <TrophyIcon />} {score < 1e6 ? formatNumber(score) : `${(Math.floor(score / 1e4) / 100).toFixed(2)}M`}
              {sub && <small>{sub}</small>}
            </>
          )}
        </span>
      </div>
      <div className="podium-face" ref={faceRef}>
        {/* a paw carved into the front, until stickers cover it */}
        <svg className="podium-carving" viewBox="0 0 100 90" aria-hidden>
          <g>
            <ellipse cx="24" cy="38" rx="9.5" ry="13" transform="rotate(-22 24 38)" />
            <ellipse cx="41" cy="22" rx="10" ry="14" transform="rotate(-7 41 22)" />
            <ellipse cx="60" cy="22" rx="10" ry="14" transform="rotate(7 60 22)" />
            <ellipse cx="77" cy="38" rx="9.5" ry="13" transform="rotate(22 77 38)" />
            <path d="M50 42c13 0 26 15 26 27 0 11-9 14-16 11-7-3-13-3-20 0-7 3-16 0-16-11 0-12 13-27 26-27z" />
          </g>
        </svg>
        <StickerLayer list={stickers} />
        {children}
      </div>
      <i className="podium-foot" />
    </div>
  );
}
