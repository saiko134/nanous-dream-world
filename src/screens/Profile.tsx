/** Player profile: cat, name (rename), id tag, stats, per-game progress and the collection. */
import { useState, type ReactNode } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import { useGame, completedCount, gameTrophies, totalTrophies } from '../core/store';
import { Btn, CatAvatar, Modal, SectionTitle } from '../ui/components';
import { BackIcon, EditIcon, TrophyIcon, CoinIcon, BoxIcon, GemIcon, HeartIcon, MoonIcon, StarIcon } from '../ui/icons';
import { GameLogo, SkyBackdrop } from '../ui/Logo';
import { GAME_LOOK } from '../ui/gameLook';
import { SKINS, SKIN_MAP, ACCESSORIES } from '../config/cosmetics';
import { GAME_IDS, isLevelGame, levelCount, type GameId } from '../config/games';
import { NAME_MAX, tagFromId, validateName } from '../core/names';
import { GAME_MAX_TROPHIES } from '../services/leaderboard';
import { formatNumber, formatTime } from '../core/util';
import { useThumbnail } from '../games/registry';
import { Gallery } from './Gallery';
import { sfx, haptic } from '../core/feedback';
import { toast } from '../ui/toast';

export function ProfileScreen() {
  const pop = useNav((s) => s.pop);
  const look = usePlayerLook();
  const s = useGame();
  const [renaming, setRenaming] = useState(false);
  const bgIndex = s.profileBackground ? parseInt(s.profileBackground.slice(3), 10) - 1 : -1;
  const bg = useThumbnail('dreamrooms', Math.max(0, bgIndex), bgIndex >= 0);
  if (!s.profile) return null;
  const rarity = SKIN_MAP[s.equippedSkin].rarity;

  const stats: [string, string, ReactNode][] = [
    ['Levels cleared', formatNumber(s.stats.levelsCompleted), <TrophyIcon size={24} />],
    ['Objects placed', formatNumber(s.stats.objectsPlaced), <HeartIcon size={24} />],
    ['Jewels placed', formatNumber(s.stats.gemsPlaced), <GemIcon size={24} color="#ff6f9d" />],
    ['Lines dissolved', formatNumber(s.stats.linesCleared), <StarIcon size={24} />],
    ['Groceries packed', formatNumber(s.stats.groceriesPacked), <BoxIcon size={24} />],
    ['Coins earned', formatNumber(s.stats.coinsEarned), <CoinIcon size={24} />],
    ['Time dreaming', formatTime(s.stats.playTimeMs), <MoonIcon size={24} />],
  ];

  return (
    <div className="full-screen profile-screen">
      <SkyBackdrop />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">Profile</h1>
        <span style={{ width: 46 }} />
      </header>
      <div className="profile-scroll hidden-scroll">
        <div className="profile-card">
          <div className="pc-bg" style={bg ? { backgroundImage: `url(${bg})` } : undefined} />
          <div className="pc-cat">
            <CatAvatar look={look} kind="full" size={150} rarity={rarity} ring={false} />
          </div>
          <div className="pc-name">
            <h2 className="t-stroke">{s.profile.name}</h2>
            <Btn round size="s" variant="cream" icon={<EditIcon />} ariaLabel="Rename" onClick={() => setRenaming(true)} />
          </div>
          <div className="pc-tag">#{tagFromId(s.profile.id)} · joined {new Date(s.profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</div>
          <div className="pc-totals">
            <span className="pill">
              <TrophyIcon className="pill-icon" />
              {formatNumber(totalTrophies(s))}
            </span>
            <span className="pill">
              <CoinIcon className="pill-icon" />
              {formatNumber(s.coins)}
            </span>
          </div>
        </div>

        <div className="pc-games">
          {GAME_IDS.map((g) => (
            <GameStat key={g} game={g} />
          ))}
        </div>

        <SectionTitle right={<span className="gal-count">{s.ownedSkins.length}/{SKINS.length}</span>}>Skins collected</SectionTitle>
        <div className="pc-skins">
          {SKINS.filter((k) => s.ownedSkins.includes(k.id)).map((k) => (
            <span key={k.id} className="pc-skin" title={k.name}>
              <CatAvatar look={{ skin: k.id }} size={46} rarity={k.rarity} />
            </span>
          ))}
        </div>

        <SectionTitle right={<span className="gal-count">{s.ownedAccessories.length}/{ACCESSORIES.length}</span>}>Accessories</SectionTitle>
        {!s.ownedAccessories.length && <p className="pc-none">None yet. Find them in the shop and in the free pass.</p>}
        <div className="pc-skins pc-accs">
          {ACCESSORIES.filter((a) => s.ownedAccessories.includes(a.id)).map((a) => (
            <span key={a.id} className="pc-skin" title={a.name}>
              <CatAvatar look={{ skin: 'original', accessories: { [a.slot]: a.id } }} size={46} rarity={a.rarity} kind="bust" />
            </span>
          ))}
        </div>

        <SectionTitle>Stats</SectionTitle>
        <div className="pc-stats">
          {stats.map(([k, v, icon]) => (
            <div key={k} className="pc-stat">
              <span className="pc-stat-icon">{icon}</span>
              <b>{v}</b>
              <small>{k}</small>
            </div>
          ))}
        </div>

        <Gallery />
      </div>
      {renaming && <RenameModal onClose={() => setRenaming(false)} />}
    </div>
  );
}

function GameStat({ game }: { game: GameId }) {
  const progress = useGame((s) => (isLevelGame(game) ? `${completedCount(s, game)}/${levelCount(game)} levels` : `best ${formatNumber(s.blocks.best)}`));
  const tr = useGame((s) => gameTrophies(s, game));
  return (
    <div className={`pc-game pcg-${game}`}>
      <GameLogo game={game} width={110} />
      <div className="pcg-row">
        <span>{progress}</span>
        <span>
          <TrophyIcon /> {formatNumber(tr)}/{formatNumber(GAME_MAX_TROPHIES(game))}
        </span>
      </div>
      <div className={`bar ${GAME_LOOK[game].bar}`}>
        <i style={{ width: `${(tr / GAME_MAX_TROPHIES(game)) * 100}%` }} />
      </div>
    </div>
  );
}

export function RenameModal({ onClose }: { onClose: () => void }) {
  const current = useGame((s) => s.profile?.name ?? '');
  const rename = useGame((s) => s.rename);
  const [name, setName] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const c = validateName(name);
    if (!c.ok) {
      setError(c.reason);
      sfx('error');
      haptic('medium');
      return;
    }
    const r = rename(name);
    if (!r.ok) {
      setError(r.reason ?? 'Please try another name.');
      return;
    }
    sfx('equip');
    haptic('success');
    toast(`You are now ${c.name}`);
    onClose();
  };
  return (
    <Modal
      title="Change name"
      onClose={onClose}
      footer={
        <>
          <Btn variant="cream" onClick={onClose} sound="close">
            Cancel
          </Btn>
          <Btn variant="gold" onClick={submit} sound={null}>
            SAVE
          </Btn>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className={`name-field ${error ? 'has-error' : ''}`}>
          <input
            value={name}
            maxLength={NAME_MAX}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            aria-label="New name"
          />
          <span className="name-count">
            {name.trim().length}/{NAME_MAX}
          </span>
        </div>
        <p className={`join-hint dark ${error ? 'is-error' : ''}`}>{error ?? 'Your id tag stays the same, so nobody can take over your profile.'}</p>
      </form>
    </Modal>
  );
}
