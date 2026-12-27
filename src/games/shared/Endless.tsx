/** What the two endless games share: the trophy ring at the top and the panel after a run. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePlayerLook } from '../../app/nav';
import { usePortrait } from '../../cat/portraits';
import type { EndlessGameId } from '../../config/games';
import { ENDLESS_MAX_TROPHIES, endlessPart, endlessTrophies } from '../../config/rewards';
import { haptic, sfx } from '../../core/feedback';
import { endlessOf, gameTrophies, useGame, type EndlessSummary } from '../../core/store';
import { formatNumber } from '../../core/util';
import { Btn, CountUp, burstAt, coinShower } from '../../ui/components';
import { CheckIcon, CoinIcon, CrownIcon, RestartIcon, TabPlayIcon, TrophyIcon } from '../../ui/icons';
import { EnergyGain, toMenu } from './GameUI';
import { HomeGainRow } from '../../ui/home';
import { CogGainRow } from '../../ui/bigben';
import { RoadGainRow } from '../../ui/road';
import { MoonGainRow } from '../../ui/moonHub';
import { MOON_ON } from '../../config/seasons';

/** The trophies of this run (every run starts at zero), and how far it is to the next one. `points`: the score of this run, `kept`: how much of it was booked already when the screen opened (a run that was put away). */
export function TrophyRing({ game, points, kept = 0 }: { game: EndlessGameId; points: number; kept?: number }) {
  const [before] = useState(() => Math.max(0, endlessOf(useGame.getState(), game).lifetime - kept));
  const lifetime = before + points;
  const pace = useGame((s) => s.pace);
  const n = Math.max(0, endlessTrophies(game, lifetime, pace) - endlessTrophies(game, before, pace));
  const capped = endlessTrophies(game, lifetime, pace) >= ENDLESS_MAX_TROPHIES;
  const part = capped ? 1 : endlessPart(game, lifetime, pace);
  const [gain, setGain] = useState<{ id: number; n: number } | null>(null);
  const prev = useRef(n);
  useEffect(() => {
    const d = n - prev.current;
    prev.current = n;
    if (d <= 0) return;
    setGain((g) => ({ id: (g?.id ?? 0) + 1, n: d }));
    // only for a good line in Dream Blocks: anywhere else they come one by one, and there the number is enough
    if (game === 'dreamblocks' && d > 1) sfx('trophy', { pitch: 1.15, gain: 0.35 });
    const t = setTimeout(() => setGain(null), 1200);
    return () => clearTimeout(t);
  }, [n, game]);
  return (
    <div className="db-trophy" aria-label={`${n} trophies this run`}>
      <span className="db-ring">
        <svg viewBox="0 0 44 44" aria-hidden>
          <circle cx="22" cy="22" r="18.5" />
          <circle className="on" cx="22" cy="22" r="18.5" pathLength={100} strokeDasharray={`${part * 100} 100`} />
        </svg>
        <TrophyIcon size={24} />
      </span>
      <b key={`n${n}`}>{formatNumber(n)}</b>
      {gain && <i key={`g${gain.id}`}>+{gain.n}</i>}
    </div>
  );
}

export function EndlessResults({
  game,
  summary,
  ribbon,
  line,
  facts,
  extra,
  onAgain,
  onHome,
}: {
  game: EndlessGameId;
  summary: EndlessSummary<{ points: number }>;
  ribbon: string;
  line: string;
  facts: ReactNode[];
  /** what else came out of this run */ extra?: (show: boolean) => ReactNode;
  onAgain: () => void;
  onHome: () => void;
}) {
  const [step, setStep] = useState(0);
  const look = usePlayerLook();
  const portrait = usePortrait(look, 'full', 256);
  const lifetime = useGame((s) => endlessOf(s, game).lifetime);
  const total = useGame((s) => gameTrophies(s, game));
  const pace = useGame((s) => s.pace);
  const { points } = summary.run;
  const gained = total - endlessTrophies(game, lifetime - points, pace);
  useEffect(() => {
    const t = [setTimeout(() => setStep(1), 300), setTimeout(() => setStep(2), 1150), setTimeout(() => setStep(3), 1750)];
    return () => t.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (step === 1) sfx('coin', { pitch: 0.8 });
    if (step === 2) {
      sfx(summary.newBest ? 'record' : 'trophy');
      haptic(summary.newBest ? 'success' : 'light');
      if (summary.newBest) burstAt(document.querySelector('.db-res-score'), 22, 130);
    }
    if (step === 3) {
      sfx('trophy', { pitch: 1.2 });
      if (summary.coins) coinShower(document.querySelector('.rs-reward-coins'), Math.min(12, 4 + Math.round(summary.coins / 12)));
    }
  }, [step, summary]);
  return (
    <div className="results-scrim db-results">
      <div className="results-card">
        <div className="rs-ribbon ribbon">{ribbon}</div>
        {portrait && <img className="rs-cat" src={portrait} alt="" draggable={false} />}
        <div className="rs-level">{line}</div>
        <div className={`db-res-score ${summary.newBest && step >= 2 ? 'best' : ''}`}>
          <CountUp value={step >= 1 ? points : 0} duration={900} />
        </div>
        <div className="db-res-best">
          {summary.newBest ? (
            step >= 2 && <span className="rs-record">{summary.previousBest ? `New best! (was ${formatNumber(summary.previousBest)})` : 'Your first best score!'}</span>
          ) : (
            <span className="db-res-was">
              <CrownIcon size={18} /> Best {formatNumber(summary.best)}
            </span>
          )}
        </div>
        {MOON_ON && <MoonGainRow show={step >= 3} onOpen={onHome} />}
        <div className={`rs-rewards ${step >= 3 ? 'show' : ''}`}>
          <div className="rs-reward">
            <TrophyIcon />
            <b>
              +<CountUp value={step >= 3 ? gained : 0} />
            </b>
            <span>trophies</span>
          </div>
          <div className="rs-reward rs-reward-coins">
            <CoinIcon />
            <b>
              <CountUp value={step >= 3 ? summary.coins : 0} />
            </b>
            <span>coins</span>
          </div>
        </div>
        {extra?.(step >= 3)}
        <HomeGainRow gain={summary.home} show={step >= 3} onOpen={onHome} />
        <EnergyGain gain={summary.pass} show={step >= 3} onOpen={onHome} />
        <RoadGainRow gain={summary.road} show={step >= 3} onOpen={onHome} />
        <CogGainRow cogs={summary.cogs} show={step >= 3} onOpen={onHome} />
        <div className="rs-facts">
          {facts.map((f, i) => (
            <span key={i}>
              <CheckIcon /> {f}
            </span>
          ))}
        </div>
        <p className="db-res-note">
          Every point you ever score counts: {formatNumber(total)}/{formatNumber(ENDLESS_MAX_TROPHIES)} trophies
        </p>
        <div className="rs-actions">
          <Btn variant="gold" size="l" block shine icon={<RestartIcon />} onClick={onAgain} sound="open">
            PLAY AGAIN
          </Btn>
          <Btn variant="cream" block icon={<TabPlayIcon size={30} />} onClick={() => toMenu(onHome)}>
            All games
          </Btn>
        </div>
      </div>
    </div>
  );
}
