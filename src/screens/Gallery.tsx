/**
 * The shared collection: every finished course, shelf and fridge, and the Dream
 * Rooms of who was there. Courses and rooms can be the profile background.
 */
import { useState } from 'react';
import { useGame } from '../core/store';
import { LEVEL_GAMES, levelCount, levelId, levelName, worldOf, type WallId } from '../config/games';
import { useThumbnail } from '../games/registry';
import { Btn, Modal, SectionTitle } from '../ui/components';
import { LockIcon, CheckIcon, HeartIcon } from '../ui/icons';
import { sfx, haptic } from '../core/feedback';
import { toast } from '../ui/toast';

const TEXTS: Record<WallId, { title: string; empty: string; more: string }> = {
  pawgolf: { title: 'Dudley Golf', empty: 'Finish a course and its picture hangs here. You can use it as your profile background.', more: 'courses' },
  dreamrooms: { title: 'Dream Rooms', empty: '', more: '' },
  colorsort: { title: 'Sorted Shelves', empty: 'Sort every tube of a level and the whole shelf shines here.', more: 'shelves' },
  fridgedreams: { title: 'Fridge Dreams', empty: 'Pack a place to the last gap and it is kept here, lights on.', more: 'places' },
};

function Tile({ game, index, done, onOpen, badge }: { game: WallId; index: number; done: boolean; onOpen: () => void; badge?: string }) {
  const url = useThumbnail(game, index, done);
  return (
    <button className={`gal-tile gal-${game} ${done ? '' : 'is-locked'}`} onClick={done ? onOpen : () => sfx('error')} aria-label={done ? levelName(game, index) : 'Locked'}>
      <span className="gal-art">{done ? url ? <img src={url} alt="" draggable={false} /> : <i className="gal-wait" /> : <LockIcon />}</span>
      <span className="gal-name">{done ? levelName(game, index) : `Level ${index + 1}`}</span>
      {badge && <span className="gal-badge">{badge}</span>}
    </button>
  );
}

/** these may hang behind your cat on your profile */
export const isBackdrop = (g: WallId) => g === 'pawgolf' || g === 'dreamrooms';

export function Gallery() {
  const records = useGame((s) => s.records);
  const profileBg = useGame((s) => s.profileBackground);
  const [open, setOpen] = useState<{ game: WallId; index: number } | null>(null);

  return (
    <div className="gallery">
      {([...LEVEL_GAMES, 'dreamrooms'] as WallId[]).map((g) => {
        const n = levelCount(g);
        const done = Array.from({ length: n }, (_, i) => !!records[levelId(g, i)]?.completed);
        const count = done.filter(Boolean).length;
        // (nobody can finish more of these)
        const closed = g === 'dreamrooms';
        if (closed && !count) return null;
        // every finished piece, then just a peek at what comes next (filling the row)
        const locked = closed ? [] : done.flatMap((d, i) => (d ? [] : [i]));
        const peek = locked.slice(0, 3 - (count % 3));
        const shown = new Set([...done.flatMap((d, i) => (d ? [i] : [])), ...peek]);
        const hidden = locked.length - peek.length;
        return (
          <div key={g} className="gal-section">
            <SectionTitle right={<span className="gal-count">{closed ? count : `${count}/${n}`}</span>}>{TEXTS[g].title}</SectionTitle>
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
                    isBackdrop(g) && profileBg === levelId(g, i)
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

export function GalleryViewer({ game, index, onClose }: { game: WallId; index: number; onClose: () => void }) {
  const url = useThumbnail(game, index, true);
  const id = levelId(game, index);
  const profileBg = useGame((s) => s.profileBackground);
  const setProfileBackground = useGame((s) => s.setProfileBackground);
  const world = worldOf(game, index);
  const active = profileBg === id;

  return (
    <Modal title={levelName(game, index)} onClose={onClose} className="gallery-viewer">
      <div className={`gv-frame gv-${game}`}>{url ? <img src={url} alt={levelName(game, index)} /> : <i className="gal-wait" />}</div>
      <p className="gv-meta">
        {world.name} · Level {index + 1}
      </p>
      <div className="gv-actions">
        {!isBackdrop(game) ? null : active ? (
          <span className="equipped-badge">
            <CheckIcon /> Your profile background
          </span>
        ) : (
          <Btn
            variant="rose"
            icon={<HeartIcon />}
            shine
            sound="equip"
            onClick={() => {
              haptic('success');
              setProfileBackground(id);
              toast('New profile background set');
            }}
          >
            Use as background
          </Btn>
        )}
      </div>
    </Modal>
  );
}
