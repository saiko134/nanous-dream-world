/** The lighthouse of the story, as a small picture. */
import { LIT_AT } from '../core/campaign';

/** the colour of the story on the moon and the leaderboard */
export const STORY_DOT = '#ff8f5a';

/** a window for every level, and then the lamp */
export const TowerArt = ({ lit = LIT_AT, size = 36 }: { lit?: number; size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
    <g stroke="#3a1d5e" strokeWidth="2.400" strokeLinejoin="round">
      <path d="M12 45l4-29h16l4 29z" fill="#fff3df" />
      <path d="M15 9h18v8H15z" fill={lit >= LIT_AT ? '#ffe48a' : '#8f86b5'} />
      <path d="M12 10c4-5 8-7 12-9 4 2 8 4 12 9z" fill="#d3475f" />
    </g>
    {Array.from({ length: LIT_AT }, (_, i) => (
      <rect key={i} x={i % 2 ? 25.500 : 18.500} y={38.500 - Math.floor(i / 2) * 5} width="4" height="3.400" rx="1" fill={i < lit ? '#ffb02e' : '#b9aed6'} />
    ))}
  </svg>
);
