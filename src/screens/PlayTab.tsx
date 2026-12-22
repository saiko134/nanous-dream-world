/** PLAY tab: the floating dream island with the cat, the Battle Pass teaser and the four games. */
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
import { usePortrait } from '../cat/portraits';
import { PASS_TEASER } from '../config/battlepass';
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
      <BattlePassBanner />
      <div className="game-cards">
        {GAME_IDS.map((g) => (
          <GameCard key={g} game={g} />
        ))}
      </div>
    </div>
  );
}

function BattlePassBanner() {
  const push = useNav((s) => s.push);
  const sil = usePortrait({ skin: 'mystery' }, 'silhouette', 128);
  return (
    <button
      className="bp-banner"
      onClick={() => {
        sfx('open');
        haptic('soft');
        push({ kind: 'battlepass' });
      }}
      aria-label={`${PASS_TEASER.title} — coming soon`}
    >
      <span className="bp-shine" />
      <span className="bp-emblem">
        <PassEmblem />
      </span>
      <span className="bp-text">
        <b className="t-gold">{PASS_TEASER.title.toUpperCase()}</b>
        <small>{PASS_TEASER.subtitle}</small>
      </span>
      <span className="bp-soon">COMING SOON</span>
      <span className="bp-sil">
        {sil && <img src={sil} alt="" draggable={false} />}
        <i>?</i>
      </span>
      <span className="bp-sparks" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (
          <i key={i} style={{ left: `${8 + i * 13}%`, animationDelay: `${i * 0.43}s` }} />
        ))}
      </span>
    </button>
  );
}

export function PassEmblem({ size = 46 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
      <defs>
        <radialGradient id="pe-core" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#6d58c9" />
          <stop offset="1" stopColor="#1d1446" />
        </radialGradient>
      </defs>
      <path d="M32 2l7 9 11-2 1 11 10 6-6 9 6 9-10 6-1 11-11-2-7 9-7-9-11 2-1-11-10-6 6-9-6-9 10-6 1-11 11 2z" fill="url(#g-gold)" stroke="#7a5016" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="32" cy="32" r="17" fill="url(#pe-core)" stroke="#fff1cf" strokeWidth="2" />
      <path d="M39 22a11 11 0 1 0 2 17 9 9 0 1 1-2-17z" fill="url(#g-gold)" />
      <path d="M27 24l1.4 3 3.1.4-2.3 2 .6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2 3.1-.4z" fill="#fff8d6" />
    </svg>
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
