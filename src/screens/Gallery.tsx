/**
 * The shared collection: every finished Dream Room and every revealed jewel
 * artwork. Artworks can be hung in the rooms; rooms can be used as the
 * profile background.
 */
import { useState } from 'react';
import { useGame } from '../core/store';
import { LEVEL_GAMES, levelCount, levelId, levelName, worldOf, type LevelGameId } from '../config/games';
import { useThumbnail } from '../games/registry';
import { Btn, Modal, SectionTitle } from '../ui/components';
import { LockIcon, CheckIcon, HeartIcon } from '../ui/icons';
import { sfx, haptic } from '../core/feedback';
import { toast } from '../ui/toast';

const TEXTS: Record<LevelGameId, { title: string; empty: string; more: string }> = {
  dreamrooms: { title: 'Dream Rooms', empty: 'Finish a Dream Room to keep it here — and use it as your profile background.', more: 'rooms' },
  jeweldreams: { title: 'Jewel Art', empty: 'Reveal a jewel picture to frame it — and hang it in your Dream Rooms.', more: 'pictures' },
  colorsort: { title: 'Sorted Shelves', empty: 'Sort every tube of a level and the whole shelf shines here.', more: 'shelves' },
  fridgedreams: { title: 'Dream Fridges', empty: 'Pack a fridge to the last gap and it is kept here, light on.', more: 'fridges' },
};

function Tile({ game, index, done, onOpen, badge }: { game: LevelGameId; index: number; done: boolean; onOpen: () => void; badge?: string }) {
  const url = useThumbnail(game, index, done);
  return (
    <button className={`gal-tile gal-${game} ${done ? '' : 'is-locked'}`} onClick={done ? onOpen : () => sfx('error')} aria-label={done ? levelName(game, index) : 'Locked'}>
      <span className="gal-art">{done ? url ? <img src={url} alt="" draggable={false} /> : <i className="gal-wait" /> : <LockIcon />}</span>
      <span className="gal-name">{done ? levelName(game, index) : `Level ${index + 1}`}</span>
      {badge && <span className="gal-badge">{badge}</span>}
    </button>
  );
}

export function Gallery({ compact }: { compact?: boolean }) {
  const records = useGame((s) => s.records);
  const featuredArt = useGame((s) => s.featuredArt);
  const profileBg = useGame((s) => s.profileBackground);
  const [open, setOpen] = useState<{ game: LevelGameId; index: number } | null>(null);

  return (
    <div className={`gallery ${compact ? 'is-compact' : ''}`}>
      {LEVEL_GAMES.map((g) => {
        const n = levelCount(g);
        const done = Array.from({ length: n }, (_, i) => !!records[levelId(g, i)]?.completed);
        const count = done.filter(Boolean).length;
        // every finished piece, then just a peek at what comes next (filling the row)
        const locked = done.flatMap((d, i) => (d ? [] : [i]));
        const peek = locked.slice(0, 3 - (count % 3));
        const shown = new Set([...done.flatMap((d, i) => (d ? [i] : [])), ...peek]);
        const hidden = locked.length - peek.length;
        return (
          <div key={g} className="gal-section">
            <SectionTitle right={<span className="gal-count">{count}/{n}</span>}>{TEXTS[g].title}</SectionTitle>
            {count === 0 && (
              <p className="gal-empty">{TEXTS[g].empty}</p>
            )}
            <div className="gal-grid">
              {done.map((d, i) => shown.has(i) && (
                <Tile
                  key={i}
                  game={g}
                  index={i}
                  done={d}
                  badge={
                    g === 'jeweldreams' && featuredArt === levelId(g, i)
                      ? 'On display'
                      : g === 'dreamrooms' && profileBg === levelId(g, i)
                        ? 'Profile'
                        : undefined
                  }
                  onOpen={() => {
                    sfx('open');
                    setOpen({ game: g, index: i });
                  }}
                />
              ))}
            </div>
            {hidden > 0 && (
              <div className="gal-more">
                <LockIcon size={18} />
                {hidden} more {TEXTS[g].more} to discover
              </div>
            )}
          </div>
        );
      })}
      {open && <GalleryViewer game={open.game} index={open.index} onClose={() => setOpen(null)} />}
    </div>
  );
}

function GalleryViewer({ game, index, onClose }: { game: LevelGameId; index: number; onClose: () => void }) {
  const url = useThumbnail(game, index, true);
  const id = levelId(game, index);
  const featuredArt = useGame((s) => s.featuredArt);
  const profileBg = useGame((s) => s.profileBackground);
  const setFeaturedArt = useGame((s) => s.setFeaturedArt);
  const setProfileBackground = useGame((s) => s.setProfileBackground);
  const world = worldOf(game, index);
  const active = game === 'jeweldreams' ? featuredArt === id : profileBg === id;

  return (
    <Modal title={levelName(game, index)} onClose={onClose} className="gallery-viewer">
      <div className={`gv-frame gv-${game}`}>{url ? <img src={url} alt={levelName(game, index)} /> : <i className="gal-wait" />}</div>
      <p className="gv-meta">
        {world.name} · Level {index + 1}
      </p>
      <div className="gv-actions">
        {game === 'fridgedreams' || game === 'colorsort' ? null : active ? (
          <span className="equipped-badge">
            <CheckIcon /> {game === 'jeweldreams' ? 'Hanging in your rooms' : 'Your profile background'}
          </span>
        ) : (
          <Btn
            variant={game === 'jeweldreams' ? 'lav' : 'rose'}
            icon={<HeartIcon />}
            shine
            sound="equip"
            onClick={() => {
              haptic('success');
              if (game === 'jeweldreams') {
                setFeaturedArt(id);
                toast('This artwork now hangs in your Dream Rooms');
              } else {
                setProfileBackground(id);
                toast('New profile background set');
              }
            }}
          >
            {game === 'jeweldreams' ? 'Hang in my rooms' : 'Use as background'}
          </Btn>
        )}
      </div>
    </Modal>
  );
}
