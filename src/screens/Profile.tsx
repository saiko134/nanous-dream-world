/** Player profile: cat, name (rename), id tag, stats, per-game progress and the collection. */
import { useState } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import { useGame, totalTrophies } from '../core/store';
import { Btn, CatAvatar, Modal } from '../ui/components';
import { BackIcon, EditIcon, TrophyIcon, CoinIcon } from '../ui/icons';
import { SkyBackdrop } from '../ui/Logo';
import { CollectionSection, DreamCard, GameCards, StatSection, joinedText } from '../ui/ProfileParts';
import { RankName } from '../ui/moon';
import { MOON_ON } from '../config/seasons';
import { RARITIES, SKIN_MAP } from '../config/cosmetics';
import { NAME_MAX, tagFromId, validateName } from '../core/names';
import { myEntry } from '../services/leaderboard';
import { formatNumber } from '../core/util';
import { useThumbnail } from '../games/registry';
import { Gallery } from './Gallery';
import { sfx, haptic } from '../core/feedback';
import { toast } from '../ui/toast';
import { LiveCats } from '../cat/LiveCats';
import { CatTalk, useTalk } from '../ui/CatTalk';
import { linesOf } from '../ui/catLines';

export function ProfileScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const look = usePlayerLook();
  const s = useGame();
  const [renaming, setRenaming] = useState(false);
  const bgIndex = s.profileBackground ? parseInt(s.profileBackground.slice(3), 10) - 1 : -1;
  const bg = useThumbnail('dreamrooms', Math.max(0, bgIndex), bgIndex >= 0);
  const me = myEntry(s);
  const talk = useTalk(() => (me ? linesOf(me, true) : []));
  if (!s.profile || !me?.card) return null;
  const rarity = SKIN_MAP[s.equippedSkin].rarity;

  return (
    <div className="full-screen profile-screen">
      <SkyBackdrop />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <h1 className="t-stroke">Profile</h1>
        <span style={{ width: 46 }} />
      </header>
      <div className="profile-scroll hidden-scroll">
        <div className="profile-card is-alive" style={{ ['--rc' as string]: RARITIES[rarity].color }}>
          <div className="pc-bg" style={bg ? { backgroundImage: `url(${bg})` } : undefined} />
          <i className="pc-rays" aria-hidden />
          <Motes n={12} />
          <LiveCats looks={[look]} above={0} onTap={talk.next} />
          <CatTalk talk={talk} />
          <div className="pc-cat" data-cat={0}>
            <CatAvatar look={look} kind="full" size={172} rarity={rarity} ring={false} />
          </div>
          <div className="pc-name">
            <h2 className="t-stroke">{MOON_ON ? <RankName rank={me.step} sign={34}>{s.profile.name}</RankName> : s.profile.name}</h2>
            <Btn round size="s" variant="cream" icon={<EditIcon />} ariaLabel="Rename" onClick={() => setRenaming(true)} />
          </div>
          <div className="pc-tag">
            #{tagFromId(s.profile.id)} · {joinedText(s.profile.createdAt)}
          </div>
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

        {MOON_ON && <DreamCard full={me.full} rank={me.step} onOpen={() => push({ kind: 'moon' })} />}
        <GameCards e={me} />
        <CollectionSection card={me.card} own />
        <StatSection e={me} card={me.card} />

        <Gallery />
      </div>
      {renaming && <RenameModal onClose={() => setRenaming(false)} />}
    </div>
  );
}

/** little lights that rise around him */
function Motes({ n }: { n: number }) {
  return (
    <div className="pc-motes" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          style={{ left: `${6 + ((i * 61.8) % 88)}%`, animationDelay: `${-((i * 1.13) % 6)}s`, animationDuration: `${4.6 + ((i * 0.71) % 2.6)}s`, ['--s' as string]: 0.6 + ((i * 0.29) % 0.9) }}
        />
      ))}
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
