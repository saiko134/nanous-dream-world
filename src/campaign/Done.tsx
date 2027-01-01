/** After a mission: one line in the logbook, one stitch in the quilt, and now and then a parcel. */
import { useEffect, useState } from 'react';
import { FOOD_MAP } from '../config/home';
import { useAccessoryPicture } from '../cat/portraits';
import { ACCESSORY_MAP, type AccessoryId } from '../config/cosmetics';
import { HOUSE_MAP } from '../config/furniture';
import { KNOT, PATCH_COINS, PATCH_PRIZES, PER_PATCH, waitingParcels } from '../core/campaign';
import { haptic, sfx } from '../core/feedback';
import { useGame, type CampLoot } from '../core/store';
import { Btn, CountUp } from '../ui/components';
import { HomePic } from '../ui/home';
import { CoinIcon, StarIcon, TrophyIcon } from '../ui/icons';
import { CHAPTERS, MISSIONS, QUESTIONS } from './data';
import { useUi } from './director';
import { ParcelArt } from './look';
import { Patch } from './QuiltMap';

export function DonePage({ onNext, onHome, onNight }: { onNext(): void; onHome(): void; onNight(): void }) {
  const m = useUi((s) => s.m)!;
  const gain = useUi((s) => s.gain);
  const camp = useGame((s) => s.camp);
  const [parcel, setParcel] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const knot = m.nr % KNOT === 0;
  const last = m.nr === MISSIONS.length;
  // after something heavy nobody feels like unpacking
  const box = m.quiet ? undefined : waitingParcels(camp)[0];
  const asks = gain?.first ? QUESTIONS.filter((q) => q.at === m.nr) : [];
  const ends = gain?.first ? QUESTIONS.filter((q) => q.end === m.nr) : [];
  useEffect(() => {
    sfx('stamp', { gain: 0.3 });
    const a = setTimeout(() => {
      setStep(1);
      sfx('pieceClick');
      haptic('medium');
    }, 900);
    const b = setTimeout(() => {
      setStep(2);
      if (gain?.first && !m.quiet) sfx('coin');
    }, 1500);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [gain, m.quiet]);
  const row = Math.floor(((m.nr - 1) % PER_PATCH) / 5);
  return (
    <div className={`cd ${m.quiet ? 'is-quiet' : ''}`}>
      <div className="cd-page">
        <span className="cd-day">Logboek · missie {m.nr}</span>
        <p className="cd-log">
          <Ink text={m.log} />
        </p>
        {asks.map((q) => (
          <p key={q.q} className="cd-ask">
            {q.q}
          </p>
        ))}
        {ends.map((q) => (
          <p key={q.q} className="cd-ask is-known">
            {q.q}
          </p>
        ))}
      </div>
      <div className="cd-row" style={{ ['--r' as string]: row }}>
        <Patch ch={m.ch} done={step ? Math.max(camp.done, m.nr) : Math.max(camp.done, m.nr) - (gain?.first ? 1 : 0)} fresh={step && gain?.first ? m.nr : undefined} still />
      </div>
      {gain?.first ? (
        <div className={`cd-gain ${step > 1 ? 'is-on' : ''}`}>
          <span>
            <CoinIcon size={26} />
            <CountUp value={step > 1 ? gain.coins : 0} />
          </span>
          <span>
            <StarIcon size={26} />
            <CountUp value={step > 1 ? gain.energy : 0} />
          </span>
          <span>
            <TrophyIcon size={26} />
            <CountUp value={step > 1 ? gain.trophies : 0} />
          </span>
          {gain.double && <em>Eerste missie van vandaag: dubbel</em>}
        </div>
      ) : (
        <div className="cd-gain is-on">
          <em>Nog een keer beleefd</em>
        </div>
      )}
      <div className={`cd-btns ${step > 1 ? 'is-on' : ''}`}>
        {box && (
          <button className="cd-box" onClick={() => { sfx('homeGift'); setParcel(box); }}>
            <ParcelArt size={46} />
            <b>Er zit een pakje aan de knoop</b>
          </button>
        )}
        {last ? (
          <Btn block size="l" onClick={onNext}>
            Verder
          </Btn>
        ) : knot ? (
          <>
            <Btn block size="l" shine onClick={onNext}>
              Nog eentje
            </Btn>
            <Btn block variant="lav" onClick={onNight}>
              Welterusten
            </Btn>
          </>
        ) : (
          <Btn block size="l" shine onClick={onNext}>
            {gain?.first ? 'Verder' : `Missie ${m.nr + 1}`}
          </Btn>
        )}
        {!(knot && !last) && (
          <button className="cs-link" onClick={() => { sfx('tap'); onHome(); }}>
            Naar de deken
          </button>
        )}
      </div>
      {parcel && <ParcelSheet n={parcel} onClose={() => setParcel(null)} />}
    </div>
  );
}
/** as if somebody is writing it down */
const Ink = ({ text }: { text: string }) => (
  <>
    {[...text].map((c, i) => (
      <span key={i} style={{ animationDelay: `${0.12 + i * 0.016}s` }}>
        {c}
      </span>
    ))}
  </>
);

/* ---------------- parcels ---------------- */

const FOOD_NL: Record<string, string> = { fish: 'visje', milk: 'melk', cheese: 'kaas', cookie: 'koekje', cake: 'taart' };
export function ParcelSheet({ n, onClose }: { n: number; onClose(): void }) {
  const open = useGame((s) => s.campParcel);
  const [loot, setLoot] = useState<CampLoot | null>(null);
  const [busy, setBusy] = useState(false);
  const unpack = () => {
    if (busy) return;
    setBusy(true);
    sfx('boxShake');
    haptic('medium');
    setTimeout(() => {
      setLoot(open(n));
      sfx('drUnwrap');
      sfx('sparkle', { delay: 0.16 });
      haptic('success');
    }, 620);
  };
  const names: Record<string, number> = {};
  if (loot?.kind === 'food') for (const f of loot.foods) names[f] = (names[f] ?? 0) + 1;
  return (
    <div className="camp-sheet">
      <div className="cs-card cs-parcel">
        <button className={`cp-box ${busy && !loot ? 'is-busy' : ''} ${loot ? 'is-open' : ''}`} onClick={unpack} aria-label="Maak het pakje open">
          <ParcelArt size={124} open={!!loot} />
        </button>
        {!loot && <p>Tik op het pakje</p>}
        {loot?.kind === 'food' && (
          <>
            <h2>Eten voor Dudley</h2>
            <p>
              {Object.entries(names)
                .map(([f, k]) => `${k} × ${FOOD_NL[f] ?? FOOD_MAP[f as never]}`)
                .join(', ')}
            </p>
          </>
        )}
        {loot?.kind === 'turn' && (
          <>
            <h2>Nog een keer draaien</h2>
            <p>Het Dream Wheel draait vandaag nog één keer voor je.</p>
          </>
        )}
        {loot?.kind === 'piece' && (
          <>
            <h2>Een puzzelstukje</h2>
            <p>Het ligt al in je album van de Dream Road.</p>
          </>
        )}
        {loot?.kind === 'coins' && (
          <>
            <h2>{loot.coins.toLocaleString('nl-NL')} munten</h2>
            <p>Die zaten los in de knoop.</p>
          </>
        )}
        {loot && (
          <Btn block size="l" onClick={onClose}>
            Mooi
          </Btn>
        )}
      </div>
    </div>
  );
}

/* ---------------- a whole patch ---------------- */

/** what the presents are called in the story (in the rest of the game they have an English name) */
const NAMES: Record<string, string> = { mamasNeedle: 'Mama’s naald', stNest: 'Het nest van touw', marigoldShells: 'De schelpen van Marigold', stWeathercock: 'De oude weerhaan' };
const WearPic = ({ id }: { id: AccessoryId }) => {
  const url = useAccessoryPicture(id);
  return url ? <img src={url} width={54} height={54} alt="" draggable={false} /> : null;
};

export function PatchDone({ nr, onNext }: { nr: number; onNext(): void }) {
  const take = useGame((s) => s.campPatch);
  const [got, setGot] = useState(false);
  const c = CHAPTERS[nr - 1];
  const p = PATCH_PRIZES[nr] ?? {};
  useEffect(() => {
    sfx('setDone', { gain: 0.7 });
  }, []);
  return (
    <div className="cd is-patch" style={{ ['--c' as string]: c.color }}>
      <h1 className="pd-h">{c.name}</h1>
      <p className="pd-sub">Het lapje van {c.of} is dicht.</p>
      <div className="pd-lap">
        <Patch ch={nr} done={nr * PER_PATCH} still />
      </div>
      <div className="pd-prizes">
        {p.wear && ACCESSORY_MAP[p.wear] && (
          <span>
            <i className="pp-pic">
              <WearPic id={p.wear} />
            </i>
            <div>
              <small>Om te dragen</small>
              <b>{NAMES[p.wear]}</b>
            </div>
          </span>
        )}
        {p.decor && HOUSE_MAP[p.decor] && (
          <span>
            <i className="pp-pic">
              <HomePic k={`decor|${p.decor}`} size={54} />
            </i>
            <div>
              <small>Voor in huis</small>
              <b>{NAMES[p.decor]}</b>
            </div>
          </span>
        )}
        <span>
          <i className="pp-pic">
            <CoinIcon size={40} />
          </i>
          <div>
            <small>En ook</small>
            <b>{PATCH_COINS.toLocaleString('nl-NL')} munten</b>
          </div>
        </span>
      </div>
      <div className="cd-btns is-on">
        <Btn
          block
          size="l"
          shine
          onClick={() => {
            if (got) return;
            setGot(true);
            take(nr);
            sfx('coin');
            haptic('success');
            setTimeout(onNext, 420);
          }}
        >
          Bewaren
        </Btn>
      </div>
    </div>
  );
}
