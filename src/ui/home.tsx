/** Duddley's home as the rest of the game sees it: need icons, food pictures, what a level brings home. */
import { useEffect, useState } from 'react';
import { useNewPost } from '../services/houses';
import { useNav } from '../app/nav';
import { FOOD_MAP, ROOMS, type FoodId, type Need } from '../config/home';
import { craving, giftReady, isHappy, lowNeeds, passTime, waitingLevel, type HomeState } from '../core/care';
import { haptic, sfx } from '../core/feedback';
import { checkImage, getImage, putImage } from '../core/imageCache';
import { houseCalls } from '../core/layout';
import { useGame, type HomeGain } from '../core/store';
import { CoinIcon, HeartIcon, Svg } from './icons';

const OUT = '#3a2560';
type P = { size?: number; className?: string };

export const FoodNeedIcon = (p: P) => (
  <Svg {...p}>
    <path d="M12 20c1.5-5 5-8 8-7 1-3.5 7-3.5 8 0 3-1 6.5 2 8 7z" fill="url(#g-gold-deep)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <circle cx="19" cy="17" r="1.6" fill="#fff2c8" />
    <circle cx="27" cy="15.5" r="1.6" fill="#fff2c8" />
    <path d="M6 21h36l-4.2 16.5c-.4 1.5-1.7 2.5-3.2 2.5H13.4c-1.5 0-2.8-1-3.2-2.5z" fill="url(#g-rose)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M24 36c-4-2.6-5.6-4.5-5.6-6.6 0-1.7 1.3-2.9 2.9-2.9 1.1 0 2.1.6 2.7 1.6.6-1 1.6-1.6 2.7-1.6 1.6 0 2.9 1.2 2.9 2.9 0 2.1-1.6 4-5.6 6.6z" fill="#fff6e8" />
  </Svg>
);
export const FunNeedIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="22" cy="25" r="15.5" fill="url(#g-lav)" stroke={OUT} strokeWidth="2.4" />
    <path d="M9 20c8-2 18 3 23 16M12 14c9 0 20 8 24 18M8.5 28c5 0 12 4 15 11M20 10c7 2 14 8 17 15" fill="none" stroke="#fff" strokeWidth="2.2" opacity="0.75" strokeLinecap="round" />
    <path d="M33 36c4 4 9 3 10-1" fill="none" stroke={OUT} strokeWidth="5" strokeLinecap="round" />
    <path d="M33 36c4 4 9 3 10-1" fill="none" stroke="#a891ef" strokeWidth="2.2" strokeLinecap="round" />
  </Svg>
);
export const CleanNeedIcon = (p: P) => (
  <Svg {...p}>
    <path d="M24 5c7 9 13 15.5 13 23.5A13 13 0 0 1 11 28.5C11 20.5 17 14 24 5z" fill="url(#g-sky)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M17 28a7 7 0 0 0 6 7.5" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" opacity="0.9" />
    <circle cx="38" cy="12" r="4.5" fill="#fff" fillOpacity="0.55" stroke={OUT} strokeWidth="2" />
    <circle cx="8.5" cy="14" r="3" fill="#fff" fillOpacity="0.55" stroke={OUT} strokeWidth="1.8" />
  </Svg>
);
export const SleepNeedIcon = (p: P) => (
  <Svg {...p}>
    <path d="M29 6a18 18 0 1 0 13 26.5A15 15 0 0 1 29 6z" fill="url(#g-gold)" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M30 13h9l-8 9.5h9" fill="none" stroke={OUT} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M30 13h9l-8 9.5h9" fill="none" stroke="#e8deff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
export const NEED_ICON: Record<Need, (p: P) => React.ReactNode> = { food: FoodNeedIcon, fun: FunNeedIcon, clean: CleanNeedIcon, sleep: SleepNeedIcon };

/** A picture of food or furniture; they come ready-made, and are drawn here when one is missing. */
export function HomePic({ k, size = 64, className }: { k: string; size?: number; className?: string }) {
  const [url, setUrl] = useState<string | null>(() => getImage(k) ?? null);
  useEffect(() => {
    let alive = true;
    const draw = () =>
      void import('../home/pics').then((m) => {
        if (!alive) return;
        const made = getImage(k)?.startsWith('data:') ? getImage(k)! : m.homePic(k);
        putImage(k, made);
        setUrl(made);
      });
    const hit = getImage(k);
    if (hit) {
      setUrl(hit);
      checkImage(hit, k, draw);
    } else draw();
    return () => {
      alive = false;
    };
  }, [k]);
  return url ? (
    <img src={url} width={size} height={size} className={className} alt="" draggable={false} />
  ) : (
    <span className={className} style={{ width: size, height: size, display: 'inline-block' }} />
  );
}
export const FoodPic = ({ id, ...p }: { id: FoodId; size?: number; className?: string }) => <HomePic k={`food|${id}`} {...p} />;

/** The house as it is now: time goes on while you look at it. */
export function useLiveHome(every = 15_000): HomeState {
  const home = useGame((s) => s.home);
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), every);
    return () => clearInterval(t);
  }, [every]);
  return passTime(home);
}

/** how many things are waiting at home: presents, a dream, and what he would like */
export function useHomeCalls(): number {
  const h = useLiveHome(60_000);
  const mail = useNewPost();
  return (mail ? 1 : 0) + (giftReady(h) ? 1 : 0) + (waitingLevel(h) ? 1 : 0) + (h.dream ? 1 : 0) + lowNeeds(h).length + houseCalls(h);
}

/** What this level or run did for Duddley: snacks, and the extra coins of a happy cat. */
export function HomeGainRow({ gain, show, onOpen }: { gain: HomeGain; show: boolean; onOpen: () => void }) {
  const home = useGame((s) => s.home);
  const goHome = useNav((s) => s.goHome);
  useEffect(() => {
    if (!show || !gain.foods.length) return;
    const t = setTimeout(() => sfx('itemPop'), 420);
    return () => clearTimeout(t);
  }, [show, gain]);
  if (!gain.foods.length && !gain.bonus) return null;
  const now = passTime(home);
  const kinds = [...new Set(gain.foods)];
  const [first] = kinds;
  const wish = !home.craved && gain.foods.includes(craving(home.day));
  const title =
    kinds.length > 1 ? kinds.map((f) => FOOD_MAP[f].name.split(' ').pop()).join(' + ') : first ? `${gain.foods.length > 1 ? `${gain.foods.length}× ` : ''}${FOOD_MAP[first].name}` : 'Happy cat bonus';
  return (
    <button
      className={`rs-home ${show ? 'show' : ''}`}
      onClick={() => {
        sfx('open');
        onOpen();
        goHome(first ? 'kitchen' : undefined);
      }}
      aria-label="Take it home to Duddley"
    >
      {kinds.map((f) => (
        <FoodPic key={f} id={f} size={44} className="rs-foodpic" />
      ))}
      <span className="rs-htext">
        <b>{title}</b>
        <small>{wish ? 'What he was dreaming of!' : gain.bonus ? 'For your happy Duddley' : isHappy(now) ? 'For Duddley' : 'A happy cat earns you +20% coins'}</small>
      </span>
      {gain.bonus > 0 && (
        <span className="rs-happy">
          +{gain.bonus}
          <CoinIcon size={18} />
        </span>
      )}
      <i>›</i>
    </button>
  );
}

/** On the front page Duddley thinks out loud: what he would like now, or what waits for you at home. */
export function HomeThought() {
  const h = useLiveHome(60_000);
  const goHome = useNav((s) => s.goHome);
  const [low] = lowNeeds(h);
  const present = giftReady(h) || waitingLevel(h) > 0;
  if (h.asleep !== null || (!low && !present && !h.dream)) return null;
  const Icon = low && !present ? NEED_ICON[low] : null;
  return (
    <button
      className="hub-thought"
      onClick={() => {
        sfx('open');
        haptic('light');
        goHome(present || !low ? undefined : ROOMS.find((r) => r.need === low)!.id);
      }}
      aria-label={present ? 'A present is waiting at home' : `Duddley would like: ${low ?? 'you'}`}
    >
      {Icon ? <Icon size={30} /> : <HeartIcon size={30} />}
    </button>
  );
}
