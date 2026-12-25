/** Artwork the pass uses in several places: its logo, sky, energy and reward pictures. */
import { memo, useId, type CSSProperties } from 'react';
import { PASS, TIERS, rewardRarity, type PassReward } from '../config/battlepass';
import { decodeStyle } from '../config/style';
import { ACCESSORY_MAP, SKIN_OCCUPIES, type AccessorySlot, type SkinId } from '../config/cosmetics';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import type { CatLook } from '../cat/CatRig';
import { KIND_OF, catPortrait } from '../cat/portraits';
import { addJob } from '../core/idle';
import { CatAvatar } from './components';
import { HomePic } from './home';
import { CoinIcon } from './icons';
import { LondonLogo, LondonSky } from './passLondon';
import { ChestPic } from './road';
import { Sticker } from './stickers';

const LONDON = PASS.id === 'london2027';
/** the stage the rewards of this season stand on */
export const PASS_ENV = LONDON ? 'london' : 'doom';
/** the colour of the weather on the stage: each outfit brings its own */
export const SKIN_TINT: Partial<Record<SkinId, string>> = {
  drDuddley: '#35f07f', crimsonHex: '#ff2f55', pantherPrincess: '#8f5bff',
  palaceGuard: '#ff4a5a', barnabyWick: '#4fe0c8', juniperQuill: '#d98aff', bigDudley: '#ffcf6a', herMeowjesty: '#b07bff',
};
export const PASS_TINT = LONDON ? '#ffc65a' : '#35f07f';
const DOOM_TINT = PASS_TINT;
const RARE_TINT = { common: '#ff9a7a', rare: '#6fb8ff', epic: '#c08aff', legendary: '#ffc65a', mythic: '#ff8ac8' };
export function rewardTint(r: PassReward): string {
  if (r.kind === 'skin') return SKIN_TINT[r.id] ?? DOOM_TINT;
  if (LONDON) return RARE_TINT[rewardRarity(r)];
  if (r.kind === 'style' || r.kind === 'decor' || r.kind === 'chest') return DOOM_TINT;
  if (r.kind === 'coins') return '#ffb52e';
  if (r.kind === 'accessory') return ({ hexHalo: '#ff2f55', moonclaw: '#8f5bff', starVisor: '#e04bff', stormHelm: '#4aa8ff' } as Partial<Record<string, string>>)[r.id] ?? DOOM_TINT;
  return (
    ({ kaboom: '#ff7a2a', hexHeart: '#ff2f55', thunder: '#4aa8ff', clawMarks: '#8f5bff', nightPaw: '#8f5bff', doomPlanet: '#ff7a2a', meow: '#a76bff' } as Partial<Record<string, string>>)[r.id] ??
    DOOM_TINT
  );
}

/** how the cat shows a reward: an outfit by itself, an accessory on what you wear */
export function rewardLook(r: PassReward, mine: CatLook, hides: (skin: string, slot: string) => boolean): CatLook {
  if (r.kind === 'skin') return { skin: r.id };
  // (his eyes are best seen without a mask or a helmet)
  if (r.kind === 'style') return { skin: hides(mine.skin, 'face') ? 'original' : mine.skin, accessories: { ...mine.accessories, face: undefined, style: styleCode(r.id) } };
  if (r.kind !== 'accessory') return mine;
  const slot = ACCESSORY_MAP[r.id].slot;
  return hides(mine.skin, slot) ? { skin: 'original', accessories: { [slot]: r.id } } : { skin: mine.skin, accessories: { ...mine.accessories, [slot]: r.id } };
}

/** 'eyes:crown' as it is written on what he wears */
const styleCode = (id: string) => id.split(':')[1];
const covered = (skin: string, slot: string) => !!SKIN_OCCUPIES[skin as SkinId]?.includes(slot as AccessorySlot);
/** Puts a reward on right away; an outfit that covers its spot goes first, or nothing would show. */
export function wearReward(r: PassReward) {
  const s = useGame.getState();
  if (r.kind === 'skin') s.equipSkin(r.id);
  else if (r.kind === 'accessory') {
    const { slot } = ACCESSORY_MAP[r.id];
    if (covered(s.equippedSkin, slot)) s.equipSkin('original');
    s.equipAccessory(slot, r.id);
  }
  if (r.kind === 'style') s.setStyle({ ...decodeStyle(s.equipped.style), eyes: styleCode(r.id), eyes2: undefined });
  if (r.kind !== 'coins' && r.kind !== 'chest') s.clearNew(r.id);
  sfx('equip');
  haptic('success');
}
export function isWorn(r: PassReward, s: { equippedSkin: SkinId; equipped: Partial<Record<AccessorySlot | 'style', string | null>> }): boolean {
  if (r.kind === 'skin') return s.equippedSkin === r.id;
  if (r.kind === 'style') return decodeStyle(s.equipped.style).eyes === styleCode(r.id);
  if (r.kind !== 'accessory') return false;
  const { slot } = ACCESSORY_MAP[r.id];
  return s.equipped[slot] === r.id && !covered(s.equippedSkin, slot);
}

/* ---------------- the wordmark ---------------- */

const FONT = { fontFamily: "'Baloo 2', sans-serif", fontWeight: 800, fontSize: 88 } as const;

/** DOOMSDAY: the two Os are the eyes of somebody who is not amused */
const DoomLogo = memo(function DoomLogo({ width = 300, className, style }: { width?: number | string; className?: string; style?: CSSProperties }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const url = (n: string) => `url(#dl${u}${n})`;
  const letters = (p: object) => (
    <g {...FONT} {...p}>
      <text x="13" y="84" textLength="50" lengthAdjust="spacingAndGlyphs">
        D
      </text>
      <text x="190" y="84" textLength="248" lengthAdjust="spacingAndGlyphs">
        MSDAY
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 450 108" width={width} className={`doom-logo ${className ?? ''}`} style={style} role="img" aria-label="Doomsday">
      <defs>
        <linearGradient id={`dl${u}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.1" stopColor="#ffffff" />
          <stop offset="0.42" stopColor="#d6f5e0" />
          <stop offset="0.5" stopColor="#4f8a64" />
          <stop offset="0.74" stopColor="#b9e8c9" />
          <stop offset="1" stopColor="#efffef" />
        </linearGradient>
        <radialGradient id={`dl${u}i`} cx="0.5" cy="0.55" r="0.52">
          <stop offset="0" stopColor="#f3ffd9" />
          <stop offset="0.45" stopColor="#8dffb4" />
          <stop offset="0.8" stopColor="#18ce57" />
          <stop offset="1" stopColor="#045d24" />
        </radialGradient>
        <linearGradient id={`dl${u}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#aebbc6" />
          <stop offset="1" stopColor="#5d6a76" />
        </linearGradient>
      </defs>
      {/* the same outline for letters and eyes: dark, a line of light, dark */}
      {letters({ fill: '#04150b', stroke: '#04150b', strokeWidth: 21, strokeLinejoin: 'round' })}
      <g fill="#04150b">
        <circle cx="97" cy="57" r="41" />
        <circle cx="158" cy="57" r="41" />
        <path d="M58 6L132 36L196 6V46H58Z" stroke="#04150b" strokeWidth="13" strokeLinejoin="round" />
      </g>
      {letters({ fill: '#2ee675', stroke: '#2ee675', strokeWidth: 12, strokeLinejoin: 'round' })}
      {letters({ fill: '#063518', stroke: '#063518', strokeWidth: 6.5, strokeLinejoin: 'round' })}
      {letters({ fill: url('f') })}
      {[97, 158].map((x) => (
        <g key={x}>
          <circle cx={x} cy="57" r="33.5" fill="#36f780" />
          <circle cx={x} cy="57" r="29.5" fill="#04311a" />
          <circle cx={x} cy="57" r="26.5" fill={url('i')} />
          <ellipse cx={x} cy="58" rx="7" ry="20" fill="#04150b" />
          <circle cx={x - 9} cy="50" r="5.4" fill="#fff" />
          <circle cx={x + 8} cy="68" r="2.8" fill="#fff" opacity="0.85" />
        </g>
      ))}
      {/* steel brows, frowning */}
      <g stroke="#04311a" strokeWidth="3.4" strokeLinejoin="round" fill={url('b')}>
        <path d="M60 14C74 11 98 18 123 40L119 51C100 38 78 32 58 34Z" />
        <path d="M195 14C181 11 157 18 132 40L136 51C155 38 177 32 197 34Z" />
      </g>
      <g fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity="0.85">
        <path d="M66 19C80 18 96 24 111 35" />
        <path d="M189 19C175 18 159 24 144 35" />
      </g>
    </svg>
  );
});

const CRYSTAL = LONDON ? ['#c8102e', '#3a0818', '#ff7a6a', '#ffd9b8'] : ['#079439', '#02220e', '#32f77d', '#a9fcc9'];
/** pass energy: a sliver of lightning in a crystal */
export function EnergyIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={className} aria-hidden>
      <path d="M24 2.5L42 13V35L24 45.5L6 35V13Z" fill={CRYSTAL[0]} stroke={CRYSTAL[1]} strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 6L39 14.6V24H9V14.6Z" fill={CRYSTAL[2]} />
      <path d="M24 6L39 14.6L24 24L9 14.6Z" fill={CRYSTAL[3]} opacity="0.75" />
      <path d="M27.5 9L14 26.5H22.5L19 39.5L34 21H25.4Z" fill="#fffde0" stroke={CRYSTAL[1]} strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------------- pictures of rewards ---------------- */

export function CoinPile({ amount, size = 60 }: { amount: number; size?: number }) {
  // more coins, a higher pile
  const n = amount >= 400 ? 6 : amount >= 200 ? 4 : 3;
  const spots = [
    [0.5, 0.66, 0.62],
    [0.27, 0.72, 0.5],
    [0.74, 0.72, 0.5],
    [0.42, 0.42, 0.5],
    [0.66, 0.44, 0.46],
    [0.53, 0.22, 0.42],
  ];
  return (
    <span className="coin-pile" style={{ width: size, height: size }}>
      {spots.slice(0, n).map(([x, y, s], i) => (
        <CoinIcon key={i} className="cp-coin" style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${s * 100}%`, zIndex: i < 3 ? 3 - i : 0 }} />
      ))}
    </span>
  );
}

/** from where a thing is seen best on Dudley */
export function RewardArt({ reward, size = 64 }: { reward: PassReward; size?: number }) {
  if (reward.kind === 'coins') return <CoinPile amount={reward.amount} size={size} />;
  if (reward.kind === 'sticker') return <Sticker id={reward.id} size={size} />;
  if (reward.kind === 'skin') return <CatAvatar look={{ skin: reward.id }} size={size} kind="full" ring={false} />;
  if (reward.kind === 'style') return <CatAvatar look={{ skin: 'original', accessories: { style: styleCode(reward.id) } }} size={size} kind="eyes" ring={false} />;
  if (reward.kind === 'decor') return <HomePic k={`decor|${reward.id}`} size={size} />;
  if (reward.kind === 'chest') return <ChestPic kind={reward.chest} size={size} />;
  const { slot } = ACCESSORY_MAP[reward.id];
  return <CatAvatar look={{ skin: 'original', accessories: { [slot]: reward.id } }} size={size} kind={KIND_OF[slot]} ring={false} />;
}

/** Everything the pass shows, drawn ahead in quiet moments on the hub (kept on the device, so only once). */
export function preparePass(quiet: () => boolean) {
  for (const t of [...TIERS].sort((a, b) => Number(b.reward.kind === 'skin') - Number(a.reward.kind === 'skin'))) {
    const r = t.reward;
    if (r.kind === 'skin') addJob(() => void catPortrait({ skin: r.id }, 'full', 128), quiet);
    if (r.kind === 'accessory') addJob(() => void catPortrait({ skin: 'original', accessories: { [ACCESSORY_MAP[r.id].slot]: r.id } }, KIND_OF[ACCESSORY_MAP[r.id].slot], 128), quiet);
  }
}

/* ---------------- the sky ---------------- */

const ROCKS = [
  { x: 6, y: 16, s: 46, d: 0 },
  { x: 87, y: 11, s: 34, d: 1.2 },
  { x: 91, y: 47, s: 54, d: 2.1 },
  { x: 3, y: 55, s: 38, d: 0.7 },
  { x: 74, y: 78, s: 26, d: 1.7 },
  { x: 20, y: 84, s: 30, d: 2.6 },
];

/** Slow bands of light. A tiny picture blown up by the graphics chip: a CSS gradient this big would fill a phone's memory. */
function paintSwirl(c: HTMLCanvasElement | null) {
  const g = c?.getContext('2d');
  if (!c || !g || !('createConicGradient' in g)) return;
  const k = g.createConicGradient(0, 128, 128);
  const bands: [number, string][] = [
    [24, '150,170,255,.17'],
    [88, '115,250,167,.13'],
    [156, '170,130,255,.2'],
    [226, '150,170,255,.13'],
    [306, '115,250,167,.16'],
  ];
  k.addColorStop(0, 'rgba(150,170,255,0)');
  for (const [deg, col] of bands) {
    k.addColorStop((deg - 22) / 360, `rgba(${col.replace(/,[^,]*$/, '')},0)`);
    k.addColorStop(deg / 360, `rgba(${col})`);
    k.addColorStop((deg + 30) / 360, `rgba(${col.replace(/,[^,]*$/, '')},0)`);
  }
  k.addColorStop(1, 'rgba(150,170,255,0)');
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = k;
  g.fillRect(0, 0, 256, 256);
}

/** Stormy sky behind everything of the pass. Only transforms and opacity move, so it stays smooth. */
function DoomSky({ tint = DOOM_TINT, rocks = true, embers = 12 }: { tint?: string; rocks?: boolean; embers?: number }) {
  return (
    <div className="doom-sky is-abs" style={{ ['--tint' as string]: tint }} aria-hidden>
      <canvas className="ds-swirl" width={256} height={256} ref={paintSwirl} />
      <i className="ds-glow" />
      <i className="ds-flash" />
      {rocks &&
        ROCKS.map((r, i) => (
          <svg key={i} viewBox="0 0 60 60" className="ds-rock" style={{ left: `${r.x}%`, top: `${r.y}%`, width: r.s, animationDelay: `-${r.d * 2}s`, animationDuration: `${6 + (i % 3)}s` }}>
            <path d="M8 26L20 8L42 6L54 24L48 46L28 55L10 44Z" fill="#26233a" />
            <path d="M8 26L20 8L42 6L34 24L18 32Z" fill="#474266" />
            <path d="M34 24L42 6L54 24L48 46L36 38Z" fill="#322e4a" />
            <path d="M10 44L18 32L36 38L48 46L28 55Z" fill="#191727" />
            <path d="M18 32L34 24L36 38Z" fill="#3b3658" />
          </svg>
        ))}
      {Array.from({ length: embers }, (_, i) => (
        <i
          key={i}
          className="ds-ember"
          style={{ left: `${(i * 37 + 9) % 97}%`, animationDelay: `-${(i * 1.37) % 7}s`, animationDuration: `${5.5 + (i % 4) * 1.1}s`, scale: `${0.6 + (i % 3) * 0.35}` }}
        />
      ))}
    </div>
  );
}

/** the wordmark and the sky of the season that is on */
export const PassLogo = LONDON ? LondonLogo : DoomLogo;
export const PassSky = LONDON ? LondonSky : DoomSky;
