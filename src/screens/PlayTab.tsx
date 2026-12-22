/** PLAY tab: the floating dream island with the cat, the banner of the pass and the four games. */
import { useRef } from 'react';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { useNav, usePlayerLook } from '../app/nav';
import { useGame, completedCount, nextLevelIndex, gameTrophies, loadResume } from '../core/store';
import { GAMES, GAME_IDS, isLevelGame, levelCount, levelName, type GameId } from '../config/games';
import { BLOCKS_MAX_TROPHIES } from '../config/rewards';
import { Btn } from '../ui/components';
import { MapIcon, PlayIcon, TrophyIcon } from '../ui/icons';
import { GameLogo, MainLogo } from '../ui/Logo';
import { GAME_LOOK } from '../ui/gameLook';
import { HEADLINERS, LAST_TIER, PASS, tierProgress, waitingTiers } from '../config/battlepass';
import { DoomLogo, EnergyIcon, RewardArt } from '../ui/pass';
import { sfx, haptic } from '../core/feedback';
import { GamePreview } from './GamePreview';
import { formatNumber } from '../core/util';

export function PlayTab({ active }: { active: boolean }) {
  const look = usePlayerLook();
  const api = useRef<CatStageApi | null>(null);
  const startGame = useNav((s) => s.startGame);

  const openPortal = (name: string) => {
    const game = GAME_IDS.find((g) => name === `portal-${g}`);
    if (!game) return;
    sfx('whoosh');
    haptic('medium');
    api.current?.play('surprised');
    setTimeout(() => startGame(game, isLevelGame(game) ? nextLevelIndex(useGame.getState(), game) : 0), 260);
  };

  return (
    <div className="play-tab">
      <div className="island-wrap">
        <CatStage env="island" look={look} active={active} fade={46} onReady={(a) => (api.current = a)} onTapObject={openPortal} />
        <div className="island-logo">
          <MainLogo width={176} />
        </div>
      </div>
      <SeasonBanner />
      <div className="game-cards">
        {GAME_IDS.map((g) => (
          <GameCard key={g} game={g} />
        ))}
      </div>
    </div>
  );
}

/** The pass on the front page: its three outfits, how far you are and what waits for you. */
function SeasonBanner() {
  const push = useNav((s) => s.push);
  const pass = useGame((s) => s.pass);
  const waiting = waitingTiers(pass).length;
  const p = tierProgress(pass.energy);
  const [hex, panther, doctor] = HEADLINERS.map((t) => t.reward);
  return (
    <button
      className="season-banner"
      onClick={() => {
        sfx('open');
        haptic('soft');
        push({ kind: 'battlepass' });
      }}
      aria-label={`${PASS.name} pass, tier ${p.tier} of ${LAST_TIER}${waiting ? `, ${waiting} rewards to claim` : ''}`}
    >
      <span className="sb-sky" aria-hidden>
        <i className="sb-swirl" />
        <i className="ds-flash" />
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} className="ds-ember" style={{ left: `${40 + ((i * 23) % 58)}%`, animationDelay: `-${i * 1.1}s`, animationDuration: `${3.4 + (i % 3)}s`, ['--tint' as string]: '#35f07f' }} />
        ))}
      </span>
      <span className="sb-cats" aria-hidden>
        <span className="c1">
          <RewardArt reward={hex} size={84} />
        </span>
        <span className="c2">
          <RewardArt reward={panther} size={84} />
        </span>
        <span className="c0">
          <RewardArt reward={doctor} size={116} />
        </span>
      </span>
      <span className="sb-text">
        <DoomLogo width="100%" />
        <span className="sb-state">
          <EnergyIcon size={18} />
          {p.done ? (
            <b>Complete!</b>
          ) : pass.energy ? (
            <>
              Tier {p.tier} <b>/ {LAST_TIER}</b>
            </>
          ) : (
            <>
              Free pass <b>{LAST_TIER} rewards</b>
            </>
          )}
        </span>
        <span className="sb-bar">
          <i style={{ width: `${Math.max(3, p.part * 100)}%` }} />
        </span>
      </span>
      {waiting > 0 && <span className="sb-claim">CLAIM {waiting}</span>}
    </button>
  );
}

/** what the card says: where you are, how far you are */
function useCardFacts(game: GameId) {
  const save = useGame();
  const trophies = gameTrophies(save, game);
  if (!isLevelGame(game)) {
    const resume = !!loadResume(game, 0);
    return { trophies, level: 0, resume, small: resume ? 'Run paused' : 'Endless', big: save.blocks.best ? `Best ${formatNumber(save.blocks.best)}` : 'Beat your best', part: trophies / BLOCKS_MAX_TROPHIES };
  }
  const done = completedCount(save, game);
  const total = levelCount(game);
  const level = nextLevelIndex(save, game);
  const resume = !!loadResume(game, level);
  const all = done >= total;
  return { trophies, level, resume, small: all ? 'All clear!' : `Level ${level + 1}${resume ? ' · paused' : ''}`, big: all ? GAMES[game].tagline : levelName(game, level), part: done / total };
}

function GameCard({ game }: { game: GameId }) {
  const meta = GAMES[game];
  const f = useCardFacts(game);
  const startGame = useNav((s) => s.startGame);
  const push = useNav((s) => s.push);
  const look = GAME_LOOK[game];
  const play = () => {
    sfx('select');
    haptic('medium');
    startGame(game, f.level);
  };

  return (
    <div className={`game-card gc-${game}`}>
      <button className="gc-preview" onClick={play} aria-label={`Play ${meta.name}`} tabIndex={-1}>
        <GamePreview game={game} />
        <span className="gc-trophies">
          <TrophyIcon />
          {formatNumber(f.trophies)}
        </span>
        <span className="gc-logo">
          <GameLogo game={game} width={132} />
        </span>
      </button>
      {isLevelGame(game) && <Btn variant="cream" round size="s" className="gc-map" icon={<MapIcon />} ariaLabel={`${meta.name} levels`} onClick={() => push({ kind: 'levels', game })} />}
      <div className="gc-foot">
        <div className="gc-level">
          <span className="gc-lvl-num">{f.small}</span>
          <span className="gc-lvl-name">{f.big}</span>
          <span className={`bar ${look.bar}`}>
            <i style={{ width: `${Math.max(3, f.part * 100)}%` }} />
          </span>
        </div>
        <Btn variant={look.btn} round shine sound={null} className="gc-play" icon={<PlayIcon />} ariaLabel={f.resume ? `Continue ${meta.name}` : `Play ${meta.name}`} onClick={play} />
      </div>
    </div>
  );
}
