/** The door with Dudley's notes: one for every level of Fridge Dreams where he asked something, and what the stars are worth. */
import '../styles/jar.css';
import { useGame } from '../core/store';
import { NOTE_ROWS, type NoteKind } from '../games/fridgedreams/noteList';
import { NOTE_GIFTS, NOTE_LEVELS, noteFlag, noteGiftFlag, notesIn } from '../games/fridgedreams/notePrizes';
import { Modal } from '../ui/components';
import { StarGifts } from './WishJar';

const PAPER = ['#fff3c4', '#ffd9e6', '#d8f0ff', '#dcf7d6', '#eadcff'];
/** what a note is about, in one small drawing */
const SIGN: Record<NoteKind, string> = {
  friends: 'M12 19C5 14 4 10.500 4.300 8.300 4.700 5 9 3.500 12 7c3-3.500 7.300-2 7.700 1.300.300 2.200-.700 5.700-7.700 10.700z',
  shelf: 'M12 3l2.600 5.700 6.200.700-4.600 4.200 1.300 6.100L12 16.600l-5.500 3.100 1.300-6.100-4.600-4.200 6.200-.700z',
  nap: 'M5 6h8l-8 9h8M15 12h5l-5 6h5',
  tower: 'M8 4h8v7H8zM5 12h14v8H5z',
  bare: 'M12 3v9M8 9l4 4 4-4M4 19h16',
  fight: 'M14 2L5 13h6l-2 9 10-12h-6z',
};
const LINES: NoteKind[] = ['nap', 'bare'];

/** a note under a magnet, with a small folded corner. Drawn in a box of 24 */
export const NoteMark = ({ size = 24, kind, paper = PAPER[0], className }: { size?: number; kind?: NoteKind; paper?: string; className?: string }) => (
  <svg viewBox="0 0 24 25" width={size} height={size} className={className} aria-hidden>
    <path d="M3 4.500h18v13.500l-5 5H3z" fill={paper} stroke="#7a3f12" strokeWidth="1.900" strokeLinejoin="round" />
    <path d="M21 18h-5v5" fill="#fff" fillOpacity="0.700" stroke="#7a3f12" strokeWidth="1.600" strokeLinejoin="round" />
    {kind ? (
      <g transform="translate(5.600 7.200) scale(0.550)">
        <path d={SIGN[kind]} fill={LINES.includes(kind) ? 'none' : '#ff5f8f'} stroke="#c22a5e" strokeWidth={LINES.includes(kind) ? 3.4 : 1.4} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ) : (
      <path d="M12 9l1.700 3.600 3.900.500-2.900 2.700.700 3.800-3.400-1.900-3.400 1.900.700-3.800-2.900-2.700 3.900-.500z" fill="#ffd23f" stroke="#8a4a0c" strokeWidth="1.200" strokeLinejoin="round" />
    )}
    <circle cx="12" cy="4" r="3.200" fill="#ff5f8f" stroke="#9c1f4b" strokeWidth="1.400" />
  </svg>
);

const ALL = NOTE_LEVELS.map((level, i) => ({ level, kind: NOTE_ROWS.get(level)![1], x: 24 + (i % 6) * 26.4 + ((i * 7) % 5) - 2, y: (i < 24 ? 21 : 41) + Math.floor(i / 6) * 25.5, a: ((i * 37) % 17) - 8, paper: PAPER[(i * 3) % PAPER.length] }));

function Door({ flags }: { flags: Record<string, boolean | undefined> }) {
  return (
    <svg viewBox="0 0 200 276" className="jar-art note-door" aria-hidden>
      <defs>
        <linearGradient id="doorMint" x1="0" x2="1">
          <stop offset="0" stopColor="#c9f7e6" />
          <stop offset="0.550" stopColor="#93e6cb" />
          <stop offset="1" stopColor="#5fc7a8" />
        </linearGradient>
      </defs>
      <path d="M30 262h20v8H30zM150 262h20v8h-20z" fill="#3d8d78" stroke="#1f5a4a" strokeWidth="4" strokeLinejoin="round" />
      <rect x="6" y="6" width="188" height="258" rx="22" fill="url(#doorMint)" stroke="#1f5a4a" strokeWidth="6" />
      <path d="M8 130h184" stroke="#1f5a4a" strokeWidth="5" />
      <path d="M18 24c0-5 3-8 8-8h60M18 150c0-5 3-8 8-8h40" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.750" />
      <rect x="180" y="84" width="8" height="34" rx="4" fill="#f4fffb" stroke="#1f5a4a" strokeWidth="3" />
      <rect x="180" y="142" width="8" height="46" rx="4" fill="#f4fffb" stroke="#1f5a4a" strokeWidth="3" />
      {ALL.map((n, i) =>
        flags[noteFlag(n.level)] ? (
          <g key={n.level} transform={`translate(${n.x} ${n.y}) rotate(${n.a})`} className="jar-star" style={{ animationDelay: `${Math.min(i, 24) * 26}ms` }}>
            <svg x="-12" y="-9" width="24" height="25" viewBox="0 0 24 25" overflow="visible">
              <NoteMark size={24} kind={n.kind} paper={n.paper} />
            </svg>
          </g>
        ) : (
          <rect key={n.level} x={n.x - 8.500} y={n.y - 5} width="17" height="18" rx="3" transform={`rotate(${n.a} ${n.x} ${n.y})`} fill="#1f5a4a" opacity="0.130" />
        ),
      )}
    </svg>
  );
}

export function NoteDoor({ onClose }: { onClose: () => void }) {
  const flags = useGame((s) => s.flags);
  const claim = useGame((s) => s.claimNote);
  const stars = notesIn(flags);
  const next = NOTE_GIFTS.find((g) => stars < g.at);
  return (
    <Modal title="Dudley's notes" onClose={onClose} className="jar-sheet">
      <div className="jar-top">
        <Door flags={flags} />
        <div className="jar-text">
          <b>
            {stars}
            <small>/{NOTE_LEVELS.length}</small>
          </b>
          <p>
            {stars
              ? next
                ? `${next.at - stars} more ${next.at - stars === 1 ? 'star' : 'stars'} for the next present.`
                : 'You did everything he asked. Everything!'
              : 'Do what Dudley asks on his note, and it goes on the door, with a star.'}
          </p>
          <small className="jar-where">
            <NoteMark size={19} /> on the map: here is a note
          </small>
        </div>
      </div>
      <StarGifts gifts={NOTE_GIFTS} stars={stars} taken={(at) => !!flags[noteGiftFlag(at)]} claim={claim} sign={<NoteMark size={20} />} from=".note-door" />
    </Modal>
  );
}
