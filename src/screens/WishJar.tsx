/** Dudley's Wish Jar: a star for every level where one of his wishes came true, and what the stars are worth. */
import { useState, type ReactNode } from 'react';
import '../styles/jar.css';
import { rewardName, type PassReward } from '../config/battlepass';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { mulberry32 } from '../core/util';
import { WISH_GIFTS, WISH_LEVELS, giftFlag, starsIn } from '../games/colorsort/special';
import { Btn, Modal, burstAt } from '../ui/components';
import { confetti } from '../ui/confetti';
import { CheckIcon } from '../ui/icons';
import { RewardArt } from '../ui/pass';

const STAR = 'M0-10l2.900 6.500 7.100.700-5.300 4.700 1.600 6.900L0 5.200l-6.300 3.600 1.600-6.900-5.300-4.700 7.100-.700z';
/** a wishing star */
export const WishStar = ({ size = 24, className }: { size?: number; className?: string }) => (
  <svg viewBox="-13 -13 26 26" width={size} height={size} className={className} aria-hidden>
    <path d={STAR} fill="#ffd23f" stroke="#8a4a0c" strokeWidth="2.600" strokeLinejoin="round" />
    <path d="M-5-2.500L-1.500-3 0-6.500" fill="none" stroke="#fff6cf" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** where the stars lie: they fill the jar from the bottom, a little untidy */
const PLACES = (() => {
  const r = mulberry32(50);
  const out: { x: number; y: number; a: number; c: string }[] = [];
  for (let row = 0; out.length < WISH_LEVELS.length; row++) {
    const n = row % 2 ? 6 : 7;
    for (let i = 0; i < n && out.length < WISH_LEVELS.length; i++)
      out.push({
        x: 100 + (i - (n - 1) / 2) * 20.5 + (r() - 0.5) * 5,
        y: 196 - row * 16.2 + (r() - 0.5) * 4,
        a: r() * 72,
        c: ['#ffd23f', '#ff9ac8', '#8fd8ff', '#b9f08a', '#c9a6ff'][Math.floor(r() * 5)],
      });
  }
  return out;
})();

function Jar({ stars }: { stars: number }) {
  return (
    <svg viewBox="0 0 200 232" className="jar-art" aria-hidden>
      <defs>
        <linearGradient id="jarGlass" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.750" />
          <stop offset="0.250" stopColor="#d8f1ff" stopOpacity="0.220" />
          <stop offset="0.800" stopColor="#c9d6ff" stopOpacity="0.250" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.600" />
        </linearGradient>
        <radialGradient id="jarGlow">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="1" stopColor="#ffd23f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="150" rx="98" ry="84" fill="url(#jarGlow)" opacity={0.25 + (stars / WISH_LEVELS.length) * 0.7} />
      <path d="M46 48h108c4 14 26 22 26 48v98c0 18-10 26-26 26H46c-16 0-26-8-26-26V96c0-26 22-34 26-48z" fill="#5a3a9c" opacity="0.200" />
      {PLACES.slice(0, stars).map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.a}) scale(1.150)`} className="jar-star" style={{ animationDelay: `${Math.min(i, 24) * 26}ms` }}>
          <path d={STAR} fill={p.c} stroke="#7a3f12" strokeWidth="1.900" strokeLinejoin="round" />
          <path d="M-5-2.500L-1.500-3 0-6.500" fill="none" stroke="#fff" strokeOpacity="0.850" strokeWidth="1.700" strokeLinecap="round" />
        </g>
      ))}
      <path d="M46 48h108c4 14 26 22 26 48v98c0 18-10 26-26 26H46c-16 0-26-8-26-26V96c0-26 22-34 26-48z" fill="url(#jarGlass)" stroke="#8f7ad0" strokeWidth="5" strokeLinejoin="round" />
      <path d="M36 94c0-14 12-20 17-30M33 108v66" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity="0.850" />
      {/* a lid of cork, and a label round its neck */}
      <path d="M52 16h96c5 0 8 3 8 8v22H44V24c0-5 3-8 8-8z" fill="#d99a5b" stroke="#7a4a22" strokeWidth="5" strokeLinejoin="round" />
      <path d="M60 27h34M104 34h30M58 38h20" stroke="#a86a34" strokeWidth="3.500" strokeLinecap="round" />
      <path d="M40 50h120" stroke="#ff6f9f" strokeWidth="9" strokeLinecap="round" />
      <path d="M100 52c-13-12-30-9-28 2s18 9 28-2zM100 52c13-12 30-9 28 2s-18 9-28-2z" fill="#ff8fb6" stroke="#b52a68" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="100" cy="52" r="6" fill="#ffd23f" stroke="#b52a68" strokeWidth="3" />
    </svg>
  );
}

/** The presents for so many stars, and a button for the ones you have earned. Also for his notes in Fridge Dreams. */
export function StarGifts({ gifts, stars, taken: isTaken, claim, sign, from }: { gifts: { at: number; reward: PassReward }[]; stars: number; taken: (at: number) => boolean; claim: (at: number) => PassReward | null; sign: ReactNode; /** what lights up when a present comes out */ from: string }) {
  const [got, setGot] = useState<PassReward | null>(null);
  return (
    <>
      <ul className="jar-gifts">
        {gifts.map((g) => {
          const taken = isTaken(g.at);
          const ready = stars >= g.at && !taken;
          return (
            <li key={g.at} className={taken ? 'is-got' : ready ? 'is-ready' : ''}>
              <span className="jar-at">
                {sign} {g.at}
              </span>
              <span className="jar-pic">
                <RewardArt reward={g.reward} size={54} />
              </span>
              <b>{rewardName(g.reward)}</b>
              {taken ? (
                <CheckIcon size={26} />
              ) : ready ? (
                <Btn
                  size="s"
                  variant="gold"
                  shine
                  sound={null}
                  onClick={() => {
                    const r = claim(g.at);
                    if (!r) return;
                    setGot(r);
                    sfx('unlock');
                    haptic('success');
                    confetti(40, ['#ffd23f', '#ff9ac8', '#8fd8ff', '#ffffff']);
                    burstAt(document.querySelector(from), 20, 120);
                  }}
                >
                  TAKE IT
                </Btn>
              ) : (
                <i>{g.at - stars} to go</i>
              )}
            </li>
          );
        })}
      </ul>
      {got && (
        <p className="jar-got" role="status">
          {rewardName(got)}: {got.kind === 'coins' ? 'in your purse!' : got.kind === 'decor' ? 'in the cupboard of his house!' : 'in your Locker!'}
        </p>
      )}
    </>
  );
}

export function WishJar({ onClose }: { onClose: () => void }) {
  const flags = useGame((s) => s.flags);
  const claimWish = useGame((s) => s.claimWish);
  const stars = starsIn(flags);
  const next = WISH_GIFTS.find((g) => stars < g.at);
  return (
    <Modal title="Wish Jar" onClose={onClose} className="jar-sheet">
      <div className="jar-top">
        <Jar stars={stars} />
        <div className="jar-text">
          <b>
            {stars}
            <small>/{WISH_LEVELS.length}</small>
          </b>
          <p>
            {stars
              ? next
                ? `${next.at - stars} more ${next.at - stars === 1 ? 'star' : 'stars'} for the next present.`
                : 'All his wishes came true. All of them!'
              : 'Make one of Dudley’s wishes come true, and a star drops into his jar.'}
          </p>
          <small className="jar-where">
            <WishStar size={18} /> on the map: here he makes a wish
          </small>
        </div>
      </div>
      <StarGifts gifts={WISH_GIFTS} stars={stars} taken={(at) => !!flags[giftFlag(at)]} claim={claimWish} sign={<WishStar size={19} />} from=".jar-art" />
    </Modal>
  );
}
