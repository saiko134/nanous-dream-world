/** The street: whose door is open tonight. And the guest book: who came to see you. */
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { useNav } from '../app/nav';
import { NOTES, VISIT_GIFT_MAP, isOpened, unopened, type Guest, type GuestLine } from '../core/visits';

import { houseLevel, houseTitle } from '../config/furniture';
import { newYear } from '../config/newyear';

import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { formatNumber, hashString } from '../core/util';
import { SHUT, fetchPost, houses, useNewPost, usePost, type Door } from '../services/houses';
import { Btn, CatAvatar, Modal, burstAt, coinShower } from '../ui/components';
import { confetti } from '../ui/confetti';
import { BackIcon, CheckIcon, CoinIcon, HeartIcon } from '../ui/icons';
import { FoodPic } from '../ui/home';

/** wall, roof, door */
const PAINT: [string, string, string][] = [
  ['#ffd9e6', '#e2568f', '#8a4fd0'],
  ['#d9ecff', '#4b86d8', '#e8743b'],
  ['#e2f6df', '#3ea07a', '#c2408a'],
  ['#fff0cf', '#e08a34', '#3f79c9'],
  ['#ebdfff', '#7a55cf', '#2f9c86'],
  ['#ffe3d3', '#c9553f', '#4a5fc4'],
];

/** A little house of paint; `children` look out of the window. */
function LittleHouse({ id, shut, children }: { id: string; shut?: boolean; children?: ReactNode }) {
  const h = hashString(id);
  const [wall, roof, door] = PAINT[h % PAINT.length];
  const shape = (h >> 4) % 3;
  const { snow, party } = newYear();
  const top = shape === 0 ? 'M8 62L70 12 132 62Z' : shape === 1 ? 'M6 62C24 58 36 20 70 12 104 20 116 58 134 62Z' : 'M10 62L26 22H114L130 62Z';
  const cap =
    shape === 0
      ? 'M22 51L70 12 118 51C108 46 102 56 92 48 84 42 78 53 70 46 62 40 54 54 46 47 38 42 32 55 22 51Z'
      : shape === 1
        ? 'M28 47C40 30 48 18 70 12 92 18 100 30 112 47 102 43 98 52 88 45 80 40 78 50 70 44 62 39 56 51 48 44 40 40 36 51 28 47Z'
        : 'M20 37L26 22H114L120 37C110 34 106 44 96 38 88 34 84 44 74 38 64 33 58 44 48 38 38 33 32 42 20 37Z';
  return (
    <span className="st-house">
      <svg viewBox="0 0 140 140" aria-hidden>
        <ellipse cx="70" cy="132" rx="62" ry="6" fill="rgba(20,8,60,.35)" />
        <path d="M97 40V12h15v44z" fill={roof} stroke="#2a1650" strokeWidth="3" strokeLinejoin="round" />
        <rect x="19" y="56" width="102" height="76" rx="7" fill={wall} stroke="#2a1650" strokeWidth="3.500" />
        <path d="M21 118h98v7a6 6 0 0 1-6 6H27a6 6 0 0 1-6-6z" fill="#2a1650" opacity=".12" />
        <path d={top} fill={roof} stroke="#2a1650" strokeWidth="3.500" strokeLinejoin="round" />
        <path d={top} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="3" strokeDasharray="9 7" transform="translate(7 8) scale(.9)" />
        {snow && <path d={cap} fill="#fff" stroke="#c9dcf5" strokeWidth="1.500" />}
        {snow && <path d="M94 13c2-6 19-6 21 0 1 4-3 5-6 4-4 3-7 1-9 0-3 1-7 0-6-4z" fill="#fff" />}
        {/* the door */}
        <path d="M88 131V97a13 13 0 0 1 26 0v34z" fill={shut ? '#6f628c' : door} stroke="#2a1650" strokeWidth="3" />
        <circle cx="108" cy="114" r="2.600" fill="#ffe08a" />
        <path d="M94 95a7 7 0 0 1 14 0v6H94z" fill={shut ? '#50456c' : '#ffe9a0'} stroke="#2a1650" strokeWidth="2" />
        {/* a round window with light behind it */}
        <circle cx="54" cy="91" r="27" fill="#2a1650" />
        <circle cx="54" cy="91" r="24" fill={shut ? '#50456c' : '#ffe39a'} />
        {party && (
          <g>
            <path d="M22 62Q40 74 58 63T94 63T120 63" fill="none" stroke="#2a1650" strokeWidth="1.600" />
            {['#ff5f8f', '#ffd35e', '#57c9a6', '#6f8cff', '#ff9a4a', '#c56bff', '#57c9ff'].map((c, i) => (
              <circle key={c} cx={30 + i * 14} cy={[67.5, 68.5, 64.5, 67, 66.5, 65, 67][i]} r="3" fill={c} className="st-lamp" style={{ animationDelay: `${i * -0.3}s` }} />
            ))}
          </g>
        )}
      </svg>
      <span className="st-window">{children}</span>
      <svg viewBox="0 0 140 140" aria-hidden className="st-front">
        <circle cx="54" cy="91" r="25.500" fill="none" stroke="#fff" strokeWidth="3.500" />
        <path d="M27 116h54v6H27z" fill="#fff" stroke="#2a1650" strokeWidth="2.200" strokeLinejoin="round" />
        {[33, 42, 51, 60, 69].map((x, i) => (
          <g key={x}>
            <path d={`M${x + 3} 116v-5`} stroke="#3ea07a" strokeWidth="2.200" />
            <circle cx={x + 3} cy="110" r="3.600" fill={['#ff7fae', '#ffd35e', '#c56bff', '#ff9a4a', '#ff7fae'][i]} />
          </g>
        ))}
      </svg>
    </span>
  );
}

const Snowfall = () => (
  <span className="st-snow is-abs" aria-hidden>
    {Array.from({ length: 26 }, (_, i) => (
      <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `-${(i * 1.7) % 11}s`, animationDuration: `${8 + (i % 5) * 1.6}s`, ['--s' as string]: `${2 + (i % 4)}px` }} />
    ))}
  </span>
);

export function StreetScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const onTop = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'street');
  const [list, setList] = useState<Door[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  const fresh = useNewPost();
  const shut = useGame((s) => !!s.flags[SHUT]);
  const setFlag = useGame((s) => s.setFlag);
  useEffect(() => {
    if (!onTop) return;
    let alive = true;
    setFailed(false);
    houses.doors().then(
      (d) => alive && setList(d),
      () => alive && setFailed(true),
    );
    void fetchPost(true).catch(() => undefined);
    return () => void (alive = false);
  }, [onTop, turn]);
  // friends you have not seen today first
  const doors = useMemo(() => [...(list ?? [])].sort((a, b) => Number(a.petted && a.gifted) - Number(b.petted && b.gifted)), [list]);
  return (
    <div className="full-screen st-screen">
      <span className="st-sky is-abs" aria-hidden>
        <i className="st-moon" />
        {Array.from({ length: 22 }, (_, i) => (
          <i key={i} className="st-star" style={{ left: `${(i * 41) % 98}%`, top: `${(i * 23) % 60}%`, animationDelay: `-${(i % 7) * 0.5}s` }} />
        ))}
      </span>
      <span className="st-ground is-abs" aria-hidden>
        <svg viewBox="0 0 390 210" preserveAspectRatio="xMidYMax slice">
          <path d="M-10 120C60 70 120 96 190 88S320 50 400 96V220H-10z" fill={newYear().snow ? '#b9b4ea' : '#7f6cc4'} />
          {[
            [40, 100, 1],
            [74, 92, 0.72],
            [318, 80, 0.8],
            [352, 86, 1.08],
          ].map(([x, y, k], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
              <path d="M-4 0h8v12h-8z" fill="#5a3a5c" />
              <path d="M0-56L15-30H9L20-10H12L24 6H-24L-12-10H-20L-9-30H-15z" fill="#3f6f88" stroke="#2a1650" strokeWidth="2.500" strokeLinejoin="round" />
              {newYear().snow && <path d="M0-56L10-39C5-34 2-41-2-37-5-34-8-36-10-39zM-9-30L-14-20C-6-14-4-22 2-18 7-15 10-17 14-20L9-30z" fill="#fff" />}
            </g>
          ))}
          <path d="M-10 156C70 118 150 150 220 140S340 116 400 138V220H-10z" fill={newYear().snow ? '#f2f0ff' : '#9c86dc'} />
          <path d="M150 220C160 188 232 180 214 158 206 148 190 146 196 140 226 142 262 152 262 166 262 188 236 196 250 220z" fill={newYear().snow ? '#d3cdf3' : '#c7b2f0'} />
          {[112, 296].map((x) => (
            <g key={x}>
              <circle cx={x} cy="86" r="34" fill="#ffe39a" opacity=".22" />
              <path d={`M${x - 3} 92h6v66h-6z`} fill="#2a1650" />
              <path d={`M${x - 9} 78h18l-3 17h-12z`} fill="#ffe9a8" stroke="#2a1650" strokeWidth="2.500" strokeLinejoin="round" />
              <path d={`M${x - 12} 78l12-10 12 10z`} fill="#2a1650" />
              {newYear().snow && <path d={`M${x - 9} 74l9-8 9 8c-4 3-6-1-9 1s-6 2-9-1z`} fill="#fff" />}
            </g>
          ))}
        </svg>
      </span>
      {newYear().snow && <Snowfall />}
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">Dream Street</h1>
        <Btn
          round
          variant="lav"
          icon={<BookIcon size={30} />}
          sound="open"
          onClick={() => push({ kind: 'guestbook' })}
          ariaLabel={fresh ? `Guest book, ${fresh} new` : 'Guest book'}
          className="st-book"
        >
          {fresh > 0 && <i className="st-new">{fresh}</i>}
        </Btn>
      </header>
      <div className="st-scroll hidden-scroll">
        <p className="st-lead">Ring a doorbell! Stroke their Duddley and leave a present.</p>
        {failed ? (
          <div className="st-none">
            <b>The street is foggy</b>
            <small>No connection right now.</small>
            <Btn variant="gold" onClick={() => setTurn((n) => n + 1)}>
              TRY AGAIN
            </Btn>
          </div>
        ) : !list ? (
          <div className="st-none">
            <b className="st-wait">Knock, knock…</b>
          </div>
        ) : !list.length ? (
          <div className="st-none">
            <LittleHouse id="nobody" shut />
            <b>You are the first one here!</b>
            <small>A house appears as soon as another player has decorated one.</small>
          </div>
        ) : (
          <div className="st-row">
            {doors.map((d, i) => {
              const level = houseLevel(d.cosy).level;
              return (
                <button
                  key={d.id}
                  className={`st-door ${d.petted && d.gifted ? 'is-done' : ''}`}
                  style={{ '--i': Math.min(i, 9) } as CSSProperties}
                  onClick={() => {
                    sfx('homeKnock');
                    sfx('homeKnock', { delay: 0.16, pitch: 1.12 });
                    haptic('light');
                    push({ kind: 'visit', id: d.id, name: d.name });
                  }}
                  aria-label={`Visit ${d.name}, house level ${level}`}
                >
                  <LittleHouse id={d.id}>
                    <CatAvatar look={{ skin: d.skin, accessories: d.accessories }} size={56} ring={false} />
                  </LittleHouse>
                  <b className="t-stroke-s">{d.name}</b>
                  <small>
                    Level {level} · {houseTitle(level)}
                  </small>
                  <span className="st-facts">
                    <em>
                      <HeartIcon size={17} /> {formatNumber(d.pets)}
                    </em>
                    <em className={d.gifted ? 'is-on' : ''}>{d.gifted ? <CheckIcon size={16} /> : <PresentIcon size={18} />}</em>
                  </span>
                  {d.example && <i className="st-ex">example</i>}
                </button>
              );
            })}
          </div>
        )}
        <label className="st-own">
          <span>
            <b>{shut ? 'Your door is closed' : 'Your door is open'}</b>
            <small>{shut ? 'Nobody can see your house.' : 'Other players can look at your house, but never change anything.'}</small>
          </span>
          <button
            className={`toggle ${shut ? '' : 'on'}`}
            aria-pressed={!shut}
            aria-label="Visitors are welcome"
            onClick={() => {
              setFlag(SHUT, !shut);
              sfx(shut ? 'select' : 'close');
            }}
          />
        </label>
      </div>
    </div>
  );
}

/* ---------------- the guest book ---------------- */

const ago = (t: number) => {
  const m = Math.max(0, Math.round((Date.now() - t) / 60_000));
  return m < 2 ? 'just now' : m < 60 ? `${m} min ago` : m < 36 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
};

export function GuestBook() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const lines = usePost((s) => s.lines);
  const post = useGame((s) => s.home.post);
  const openPost = useGame((s) => s.openPost);
  const [won, setWon] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    void fetchPost(true)
      .catch(() => undefined)
      .finally(() => setBusy(false));
  }, []);
  const fresh = unopened(post, lines);
  const take = (list: GuestLine[], from: Element | null) => {
    const haul = openPost(list, lines);
    setWon((w) => ({ ...w, ...Object.fromEntries(list.map((l) => [l.n, true])) }));
    haptic('success');
    burstAt(from, 14, 80);
    if (haul.coins) {
      sfx('coin');
      coinShower(from, Math.min(20, 6 + haul.coins / 20), 0.6);
    }
    if (haul.foods.length) sfx('homeGift');
    if (haul.hearts) sfx('homeHeart', { pitch: 3 });
    if (list.length > 2) confetti(40);
  };
  return (
    <Modal title="Guest book" onClose={pop} className="gb-modal">
      {!lines.length ? (
        <div className="gb-none">
          <BookIcon size={92} />
          <b>{busy ? 'Turning the pages…' : 'Nobody came by yet'}</b>
          <small>Visit somebody else and write “Come and visit me too!”</small>
        </div>
      ) : (
        <ul className="gb-list hidden-scroll">
          {lines.map((l) => {
            const shut = !isOpened(post, l);
            const g = l.kind === 'gift' ? VISIT_GIFT_MAP[l.gift ?? ''] : null;
            return (
              <li key={l.n} className={`${shut ? 'is-new' : ''} ${won[l.n] ? 'is-won' : ''}`}>
                <GuestFace g={l.guest} onClick={() => push({ kind: 'visit', id: l.guest.id, name: l.guest.name })} />
                <span className="gb-text">
                  <b>{l.guest.name}</b>
                  <small>{g ? `“${NOTES[l.note ?? 0] ?? NOTES[0]}”` : 'stroked Duddley'}</small>
                  <i>{ago(l.at)}</i>
                </span>
                {l.kind === 'pet' ? (
                  <button className="gb-get is-heart" disabled={!shut} onClick={(e) => take([l], e.currentTarget)} aria-label={shut ? 'Take the hearts' : 'Taken'}>
                    <HeartIcon size={34} />
                    {shut && <em>+2</em>}
                  </button>
                ) : shut ? (
                  <button className="gb-get" onClick={(e) => take([l], e.currentTarget)} aria-label="Open the present">
                    <PresentIcon size={46} hue={l.n} />
                    <em>OPEN</em>
                  </button>
                ) : (
                  <span className="gb-got">{g?.food ? <FoodPic id={g.food} size={44} /> : <CoinIcon size={34} />}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="gb-foot">
        {fresh.length > 1 && (
          <Btn variant="gold" shine sound={null} onClick={() => take(fresh, document.querySelector('.gb-list'))}>
            OPEN ALL {fresh.length}
          </Btn>
        )}
        <Btn
          variant="lav"
          sound="open"
          onClick={() => {
            pop();
            if (!useNav.getState().overlays.some((o) => o.kind === 'street')) push({ kind: 'street' });
          }}
        >
          To the street
        </Btn>
      </div>
    </Modal>
  );
}
const GuestFace = ({ g, onClick }: { g: Guest; onClick: () => void }) => (
  <button className="gb-face" onClick={() => (sfx('open'), onClick())} aria-label={`Visit ${g.name}`}>
    <CatAvatar look={{ skin: g.skin, accessories: g.accessories }} size={48} />
  </button>
);

/* ---------------- small pictures ---------------- */

export function PresentIcon({ size = 24, hue = 0 }: { size?: number; hue?: number }) {
  const [paper, ribbon] = [
    ['#ff7fae', '#fff3d6'],
    ['#7f8cff', '#ffd35e'],
    ['#57c9a6', '#ffffff'],
    ['#ffb84d', '#e2397f'],
  ][hue % 4];
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
      <g stroke="#2a1650" strokeWidth="2.600" strokeLinejoin="round">
        <path d="M24 15C14 2 5 10 12 15zM24 15C34 2 43 10 36 15z" fill={ribbon} />
        <rect x="8" y="22" width="32" height="21" rx="3" fill={paper} />
        <rect x="5" y="14" width="38" height="10" rx="3" fill={paper} />
        <path d="M20.500 14h7v29h-7z" fill={ribbon} />
      </g>
      <path d="M9 17h9M12 27v9" stroke="#fff" strokeOpacity=".6" strokeWidth="2.200" strokeLinecap="round" />
    </svg>
  );
}
export const BookIcon = ({ size = 24 }: { size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
    <g stroke="#2a1650" strokeWidth="2.600" strokeLinejoin="round">
      <path d="M9 7h26a5 5 0 0 1 5 5v29H13a5 5 0 0 1-5-5V8z" fill="#ff7fae" />
      <path d="M12 34h28v7H13a3.500 3.500 0 0 1-1-7z" fill="#fff6e4" />
    </g>
    <path d="M26 28c-9-6-8-13-3.500-13 2 0 3.500 2 3.500 3 0-1 1.500-3 3.500-3C34 15 35 22 26 28z" fill="#fff" />
    <path d="M13 10v20" stroke="#fff" strokeOpacity=".55" strokeWidth="2.400" strokeLinecap="round" />
  </svg>
);
export const DoorIcon = ({ size = 24 }: { size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
    <g stroke="#2a1650" strokeWidth="2.600" strokeLinejoin="round">
      <path d="M5 23L24 6l19 17z" fill="#ff7fae" />
      <path d="M9 22h30v20H9z" fill="#ffe9c9" />
      <path d="M18 42V31a6 6 0 0 1 12 0v11z" fill="#7a55cf" />
    </g>
    <circle cx="26.500" cy="36" r="1.500" fill="#ffe08a" />
    <path d="M24 21c-6-4-5.500-8-2.500-8 1.500 0 2.500 1.200 2.500 2 0-.800 1-2 2.500-2 3 0 3.500 4-2.500 8z" fill="#fff" />
  </svg>
);
