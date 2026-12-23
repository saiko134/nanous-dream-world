/**
 * The announcement of a new season, shown once: lightning, the logo, and the
 * three outfits taking turns on the stage.
 */
import { useEffect, useRef, useState } from 'react';
import { useNav } from '../app/nav';
import { HEADLINERS, LAST_TIER, PASS, SEASON_FLAG, type PassReward } from '../config/battlepass';
import { ACCESSORIES, SKIN_MAP } from '../config/cosmetics';
import { STICKERS } from '../config/stickers';
import { useGame } from '../core/store';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { sfx, haptic } from '../core/feedback';
import { Btn, RarityChip } from '../ui/components';
import { ClockIcon, CloseIcon } from '../ui/icons';
import { useSeason } from '../ui/useSeason';
import { DoomLogo, DoomSky, RewardArt, rewardTint } from '../ui/pass';

/** the big prize opens and closes the show */
const SHOW = [...HEADLINERS].reverse();
const FACTS: { reward: PassReward; big: string; small: string }[] = [
  { reward: { kind: 'skin', id: 'crimsonHex' }, big: String(HEADLINERS.length), small: 'outfits' },
  { reward: { kind: 'accessory', id: 'portalGoggles' }, big: String(ACCESSORIES.filter((a) => a.price === null && !a.from).length), small: 'accessories' },
  { reward: { kind: 'sticker', id: 'portal' }, big: String(STICKERS.filter((s) => !s.from).length), small: 'podium stickers' },
];

export function SeasonScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const top = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'season');
  const setFlag = useGame((s) => s.setFlag);
  const clock = useSeason();
  const [i, setI] = useState(0);
  const [touched, setTouched] = useState(false);
  const api = useRef<CatStageApi | null>(null);
  const t = SHOW[i];
  const id = (t.reward as { kind: 'skin'; id: keyof typeof SKIN_MAP }).id;
  const tint = rewardTint(t.reward);

  useEffect(() => {
    setFlag(SEASON_FLAG);
    sfx('whoosh');
    const a = setTimeout(() => {
      sfx('milestone');
      haptic('medium');
      api.current?.strike();
      api.current?.play('happy');
    }, 520);
    return () => clearTimeout(a);
  }, [setFlag]);

  // the next one arrives by itself, until you pick one
  useEffect(() => {
    if (!top || touched) return;
    const next = setTimeout(() => show((i + 1) % SHOW.length), i === 0 ? 4600 : 3600);
    return () => clearTimeout(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, top, touched]);

  const show = (n: number) => {
    setI(n);
    api.current?.strike();
    api.current?.equipBurst();
  };

  return (
    <div className="full-screen ss-screen" style={{ ['--tint' as string]: tint }}>
      <DoomSky tint={tint} embers={16} />
      <Btn round size="s" variant="lav" className="ss-close is-abs" icon={<CloseIcon />} sound="close" onClick={pop} ariaLabel="Close" />
      <div className="ss-title">
        <span className="ss-new">NEW SEASON</span>
        <DoomLogo width="100%" />
        <p>{PASS.tagline}</p>
      </div>
      <div className="ss-stage">
        <CatStage env="doom" look={{ skin: id }} tint={tint} fade={44} active={top} turntable onReady={(a) => (api.current = a)} />
        <i className="ps-flash" key={i} />
        <div className="ss-who" key={`w${i}`}>
          <span>
            <b className="ps-tierchip">TIER {t.tier}</b>
            <RarityChip rarity={SKIN_MAP[id].rarity} />
          </span>
          <h2 className="t-stroke">{SKIN_MAP[id].name}</h2>
        </div>
      </div>
      <div className="ss-dots">
        {SHOW.map((x, n) => (
          <button
            key={x.tier}
            className={n === i ? 'on' : ''}
            aria-label={`Show ${SKIN_MAP[(x.reward as { id: keyof typeof SKIN_MAP }).id].name}`}
            onClick={() => {
              sfx('select', { pitch: 0.9 + n * 0.12 });
              haptic('soft');
              setTouched(true);
              show(n);
            }}
          />
        ))}
      </div>
      <div className="ss-facts">
        {FACTS.map((f) => (
          <span key={f.small}>
            <RewardArt reward={f.reward} size={52} />
            <span>
              <b>{f.big}</b>
              <small>{f.small}</small>
            </span>
          </span>
        ))}
      </div>
      <div className="ss-go">
        <Btn
          variant="gold"
          size="l"
          block
          shine
          sound="open"
          onClick={() => {
            pop();
            push({ kind: 'battlepass', tier: LAST_TIER });
          }}
        >
          SEE ALL {LAST_TIER} REWARDS
        </Btn>
        <small>
          Completely free. Every game you play fills the pass.
          <b className="ss-ends">
            <ClockIcon /> Only {PASS.weeks} weeks: {clock.left} left
          </b>
        </small>
      </div>
    </div>
  );
}
