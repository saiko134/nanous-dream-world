/** Mama's quilt is the map: every patch a chapter, every stitch a mission, a parcel at every knot. */
import { useEffect, useState } from 'react';
import { KNOT, PER_PATCH, waitingParcels } from '../core/campaign';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { Btn } from '../ui/components';
import { BackIcon, CheckIcon, LockIcon, PlayIcon } from '../ui/icons';
import { CHAPTERS, MISSIONS } from './data';
import { ClothDefs, KindArt, NeedleArt, ParcelArt } from './look';
import { ParcelSheet } from './Done';
import { toast } from '../ui/toast';

/** the patches to come: only their colour, as if seen through a fog */
const LATER = ['#4b8038', '#1f857f', '#b8322e', '#6b5a8a', '#56788f', '#8a7350', '#b8567c', '#8a6ad0'];
const TOTAL = 10;
const SIZE = 340;
/** where stitch `i` of a patch is: to and fro, five on a row */
export const stitchAt = (i: number) => {
  const row = Math.floor(i / 5);
  const k = i % 5;
  const col = row % 2 ? 4 - k : k;
  return { x: 42 + col * 64, y: 44 + row * 63 + Math.sin(col * 1.7 + row) * 5 };
};

export function Patch({ ch, done, next, onPick, pick, fresh, still }: { ch: number; done: number; next?: number; onPick?(nr: number): void; pick?: number; /** the stitch that is made right now */ fresh?: number; still?: boolean }) {
  const c = CHAPTERS[ch - 1];
  const camp = useGame((s) => s.camp);
  const parcels = waitingParcels(camp);
  const from = (ch - 1) * PER_PATCH;
  const into = Math.max(0, Math.min(PER_PATCH, done - from));
  const full = into === PER_PATCH;
  const id = `lap${ch}`;
  const pts = Array.from({ length: PER_PATCH }, (_, i) => stitchAt(i));
  const line = (a: number, b: number) => pts.slice(a, b).map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('');
  return (
    <svg className={`patch ${full ? 'is-full' : ''}`} viewBox={`-10 -10 ${SIZE + 20} ${SIZE + 20}`} aria-label={`Lapje ${ch}, ${c.name}`}>
      <ClothDefs id={id} color={c.color} kind={ch} />
      <path d={`M6 3Q${SIZE / 2} -4 ${SIZE - 5} 4Q${SIZE + 3} ${SIZE / 2} ${SIZE - 4} ${SIZE - 5}Q${SIZE / 2} ${SIZE + 4} 4 ${SIZE - 4}Q-4 ${SIZE / 2} 6 3z`} fill={full ? c.color : '#8d8798'} className="patch-cloth" />
      {!full && into > 0 && (
        <g>
          <clipPath id={`${id}-c`}>
            <rect x="0" y="0" width={SIZE} height={12 + Math.ceil(into / 5) * 63} rx="6" />
          </clipPath>
          <rect x="3" y="3" width={SIZE - 7} height={SIZE - 7} fill={c.color} clipPath={`url(#${id}-c)`} />
        </g>
      )}
      <rect x="3" y="3" width={SIZE - 7} height={SIZE - 7} rx="5" fill={`url(#${id}-p)`} />
      <rect x="3" y="3" width={SIZE - 7} height={SIZE - 7} rx="5" fill={`url(#${id}-g)`} />
      <rect x="12" y="12" width={SIZE - 24} height={SIZE - 24} rx="5" fill="none" stroke={full ? '#fff3d6' : '#ffffff66'} strokeWidth="2.600" strokeDasharray="9 7" />
      <path d={line(0, PER_PATCH)} fill="none" stroke="#1c1030" strokeOpacity=".28" strokeWidth="5" strokeDasharray="2 9" strokeLinecap="round" />
      {into > 1 && <path d={line(0, into)} fill="none" stroke="#fff3d6" strokeWidth="4" strokeLinecap="round" strokeDasharray="13 8" />}
      {pts.map((p, i) => {
        const nr = from + i + 1;
        const on = nr <= done;
        const is = nr === next;
        const knot = (i + 1) % KNOT === 0;
        const box = parcels.includes(nr / KNOT);
        const open = on || is;
        return (
          <g
            key={nr}
            transform={`translate(${p.x} ${p.y})`}
            className={`st ${on ? 'is-on' : ''} ${is ? 'is-next' : ''} ${pick === nr ? 'is-pick' : ''} ${fresh === nr ? 'is-fresh' : ''}`}
            role={open && onPick ? 'button' : undefined}
            aria-label={open ? `Missie ${nr}` : undefined}
            onClick={onPick ? () => onPick(nr) : undefined}
          >
            <circle r="29" fill="transparent" />
            <circle r={knot ? 21 : 17} className="st-disc" />
            {knot && !on && <g transform="translate(-13 -15)"><ParcelArt size={26} /></g>}
            {(!knot || on) && <text y="6">{nr}</text>}
            {box && <g className="st-box" transform="translate(4 -32)"><ParcelArt size={30} /></g>}
            {is && !still && <g className="st-needle"><NeedleArt /></g>}
          </g>
        );
      })}
    </svg>
  );
}

export function QuiltMap({ nr, onPlay, onBook, onClose, onPatch }: { nr?: number; onPlay(nr: number): void; onBook(): void; onClose(): void; onPatch?(): void }) {
  const camp = useGame((s) => s.camp);
  const next = Math.min(MISSIONS.length, camp.done + 1);
  const all = camp.done >= MISSIONS.length;
  const [ch, setCh] = useState(MISSIONS[(nr ?? next) - 1].ch);
  const [pick, setPick] = useState(nr && nr <= camp.done ? nr : next);
  const [parcel, setParcel] = useState<number | null>(null);
  const parcels = waitingParcels(camp);
  const m = MISSIONS[pick - 1];
  const c = CHAPTERS[ch - 1];
  useEffect(() => {
    if (m.ch !== ch) setPick(Math.min(next, ch * PER_PATCH));
  }, [ch]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (n: number) => {
    const box = n / KNOT;
    if (parcels.includes(box)) {
      sfx('homeGift');
      return setParcel(box);
    }
    if (n > next || (n === next && all && n > camp.done)) {
      sfx('error', { gain: 0.5 });
      return toast('Eerst de steek hiervoor');
    }
    sfx('select');
    haptic('light');
    setPick(n);
  };
  return (
    <div className="qm">
      <header className="qm-head">
        <button className="ch-btn" onClick={() => { sfx('close'); onClose(); }} aria-label="Terug">
          <BackIcon size={24} />
        </button>
        <h1>
          Als eerste <b>thuis</b>
        </h1>
        <button className="ch-btn" onClick={() => { sfx('open'); onBook(); }} aria-label="Logboek">
          <BookArt />
        </button>
      </header>
      <div className="qm-quilt" role="tablist">
        {Array.from({ length: TOTAL }, (_, i) => {
          // along the top to the right, and back along the bottom
          const at = i < 5 ? i : 14 - i;
          const real = CHAPTERS[at];
          const on = real && camp.done >= at * PER_PATCH;
          const into = real ? Math.max(0, Math.min(1, (camp.done - at * PER_PATCH) / PER_PATCH)) : 0;
          return (
            <button
              key={at}
              role="tab"
              aria-selected={at + 1 === ch}
              className={`qm-lap ${at + 1 === ch ? 'is-at' : ''} ${on ? '' : 'is-later'} ${at === 9 ? 'is-torn' : ''}`}
              style={{ ['--c' as string]: real?.color ?? LATER[at - 2], ['--k' as string]: into }}
              aria-label={real ? `Lapje ${at + 1}, ${real.name}` : `Lapje ${at + 1}, komt later`}
              onClick={() => {
                if (!on) {
                  sfx('error', { gain: 0.4 });
                  return toast(real ? 'Eerst het lapje hiervoor' : 'Dit lapje komt later');
                }
                sfx('tap');
                setCh(at + 1);
              }}
            >
              <i />
              {into >= 1 && <CheckIcon size={18} />}
              {!real && <LockIcon size={14} />}
            </button>
          );
        })}
      </div>
      <div className="qm-main">
        <div className="qm-name">
          <b>{c.name}</b>
          <span>
            {Math.max(0, Math.min(PER_PATCH, camp.done - (ch - 1) * PER_PATCH))} van {PER_PATCH} steken
          </span>
        </div>
        <Patch ch={ch} done={camp.done} next={all ? undefined : next} pick={pick} onPick={choose} />
      </div>
      <footer className="qm-foot">
        {onPatch ? (
          <Btn block size="l" shine onClick={onPatch}>
            Je lapje is klaar
          </Btn>
        ) : (
          <>
            <div className="qm-pick" key={pick}>
              <KindArt kind={m.kind} size={34} />
              <div>
                <b>{m.name}</b>
                <span>{all && pick === MISSIONS.length ? 'Wordt vervolgd. Dudley slaapt even.' : m.goal}</span>
              </div>
            </div>
            <Btn block size="l" shine={pick === next && !all} icon={<PlayIcon size={22} />} sound="select" onClick={() => onPlay(pick)}>
              {pick <= camp.done ? 'Nog een keer' : `Missie ${pick}`}
            </Btn>
          </>
        )}
      </footer>
      {parcel && <ParcelSheet n={parcel} onClose={() => setParcel(null)} />}
    </div>
  );
}
export const BookArt = () => (
  <svg viewBox="0 0 48 48" width="27" height="27" aria-hidden>
    <path d="M8 9c6-2 12-1 16 3 4-4 10-5 16-3v28c-6-2-12-1-16 3-4-4-10-5-16-3z" fill="#fff3d8" stroke="#6a4324" strokeWidth="3" strokeLinejoin="round" />
    <path d="M24 12v28M13 17c3-.6 5 0 7 1.300M13 24c3-.6 5 0 7 1.300M35 17c-3-.6-5 0-7 1.300M35 24c-3-.6-5 0-7 1.300" fill="none" stroke="#b58a5c" strokeWidth="2.400" strokeLinecap="round" />
  </svg>
);
