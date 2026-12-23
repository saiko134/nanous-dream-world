/** The shelf with the six boss plushies, and the outfit that waits for who has them all. */
import { useEffect, useRef, useState } from 'react';
import '../styles/road.css';
import '../styles/plush.css';
import { useNav } from '../app/nav';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { BOSS_NAMES } from '../config/bosses';
import { RARITIES, SKIN_MAP } from '../config/cosmetics';
import { BOSS_SUIT, PLUSHES } from '../config/furniture';
import { haptic, sfx } from '../core/feedback';
import { plushCount } from '../core/plush';
import { useGame } from '../core/store';
import { Btn, CatAvatar, burstAt } from '../ui/components';
import { confetti } from '../ui/confetti';
import { HomePic } from '../ui/home';
import { BackIcon, CheckIcon, HangerIcon, LockIcon, PlayIcon, TabHomeIcon } from '../ui/icons';

const suit = SKIN_MAP[BOSS_SUIT];

export function PlushScreen({ pick: first }: { pick?: string }) {
  const pop = useNav((s) => s.pop);
  const onTop = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'plushes');
  const home = useGame((s) => s.home);
  const got = useGame((s) => s.ownedSkins.includes(BOSS_SUIT));
  const worn = useGame((s) => s.equippedSkin === BOSS_SUIT);
  const n = plushCount(home);
  const [pick, setPick] = useState(first ?? PLUSHES.find((p) => !home.owned.includes(p.id))?.id ?? PLUSHES[0].id);
  const [alive, setAlive] = useState(false);
  const [turned, setTurned] = useState(false);
  const api = useRef<CatStageApi | null>(null);
  const hero = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = setTimeout(() => setTurned(true), 260);
    return () => clearTimeout(t);
  }, []);
  const claim = () => {
    if (!useGame.getState().claimBossSuit()) return;
    sfx('unlock');
    sfx('confetti');
    haptic('success');
    confetti(80, ['#ff2f8f', '#ffd36e', '#8f6bff', '#ffffff']);
    burstAt(hero.current, 30, 170);
    api.current?.equipBurst();
  };
  const wear = () => {
    sfx('equip');
    haptic('success');
    useGame.getState().equipSkin(BOSS_SUIT);
    useGame.getState().clearNew(BOSS_SUIT);
    api.current?.equipBurst();
  };
  const p = PLUSHES.find((x) => x.id === pick)!;
  const mine = home.owned.includes(p.id);
  const stands = home.stuff.some((t) => t.id === p.id);
  const tries = home.tries[p.boss] ?? 0;
  const fight = () => {
    const nav = useNav.getState();
    nav.closeAll();
    nav.startGame('dreamwars');
  };
  return (
    <div className="full-screen pg-screen pl-screen">
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">Boss plushies</h1>
        <span className="pg-count">
          {n}/{PLUSHES.length}
        </span>
      </header>
      <div className="pg-hero" ref={hero}>
        <i className="ps-halo pg-halo" />
        <span className={`pg-wait ${alive ? 'is-gone' : ''}`} aria-hidden>
          <CatAvatar look={{ skin: BOSS_SUIT }} size={236} kind="full" ring={false} first />
        </span>
        {turned && <CatStage env="pedestal" look={{ skin: BOSS_SUIT }} active={onTop} turntable fade={30} onReady={(a) => (api.current = a)} onShown={() => setAlive(true)} className="pg-stage" />}
        <span className="pg-name">
          <small>{got ? 'Yours!' : `${RARITIES[suit.rarity].label} outfit for all six`}</small>
          <b className="t-stroke-s">{suit.name}</b>
        </span>
      </div>
      <div className="pl-shelf">
        {PLUSHES.map((x) => {
          const has = home.owned.includes(x.id);
          return (
            <button
              key={x.id}
              className={`${has ? 'is-mine' : ''} ${x.id === pick ? 'on' : ''}`}
              aria-label={has ? x.name : `${x.name}, not won yet`}
              onClick={() => {
                sfx(has ? 'homeSqueak' : 'tap', { pitch: 0.9 + PLUSHES.indexOf(x) * 0.09 });
                haptic('light');
                setPick(x.id);
              }}
            >
              <HomePic k={`decor|${x.id}`} size={96} />
              {has ? <CheckIcon size={22} /> : <LockIcon size={20} />}
            </button>
          );
        })}
      </div>
      <div className="pl-card" key={p.id}>
        <span>
          <b>{p.name}</b>
          <small>{mine ? (stands ? 'He lives in your house. Tap him there!' : 'He waits in the cupboard of your house.') : tries ? `Beaten ${tries === 1 ? 'once' : `${tries} times`}, no plush yet. Your chance grows!` : `Beat ${BOSS_NAMES[p.boss]} in Dream Wars and he may leave it behind.`}</small>
        </span>
        {mine && (
          <Btn
            variant="cream"
            icon={<TabHomeIcon />}
            sound="open"
            onClick={() => {
              const nav = useNav.getState();
              nav.closeAll();
              nav.goHome(undefined, stands ? undefined : p.id);
            }}
          >
            {stands ? 'VISIT' : 'PLACE'}
          </Btn>
        )}
      </div>
      <div className="pg-foot">
        {n === PLUSHES.length && !got ? (
          <Btn variant="gold" size="l" shine sound={null} onClick={claim}>
            CLAIM
          </Btn>
        ) : got ? (
          worn ? (
            <span className="equipped-badge">
              <CheckIcon /> WEARING IT
            </span>
          ) : (
            <Btn variant="mint" shine icon={<HangerIcon />} sound={null} onClick={wear}>
              WEAR IT
            </Btn>
          )
        ) : (
          <Btn variant="gold" size="l" shine icon={<PlayIcon />} sound="open" onClick={fight}>
            FIGHT BOSSES
          </Btn>
        )}
      </div>
    </div>
  );
}
