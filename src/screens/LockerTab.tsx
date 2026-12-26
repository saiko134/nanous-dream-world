/**
 * LOCKER tab: everything that is yours. Three places, each with the whole
 * screen to itself: the dressing room, your podium and your pictures.
 */
import { useState } from 'react';
import '../styles/locker.css';
import { useGame } from '../core/store';
import { sfx } from '../core/feedback';
import { HangerIcon, PodiumIcon } from '../ui/icons';
import { FrameIcon } from '../ui/lockerIcons';
import { DressingRoom } from './DressingRoom';
import { LockerGallery } from './LockerGallery';
import { LockerPodium } from './LockerPodium';
import { slideTabs } from '../ui/slide';

const PLACES = [
  { id: 'clothes', label: 'CLOTHES', Icon: HangerIcon },
  { id: 'podium', label: 'PODIUM', Icon: PodiumIcon },
  { id: 'gallery', label: 'GALLERY', Icon: FrameIcon },
] as const;
type Place = (typeof PLACES)[number]['id'];

export function LockerTab({ active }: { active: boolean }) {
  const [place, setPlace] = useState<Place>('clothes');
  const freshSticker = useGame((s) => s.ownedStickers.some((id) => s.newItems.includes(id)));
  const freshClothes = useGame((s) => [...s.ownedSkins, ...s.ownedAccessories].some((id) => s.newItems.includes(id)));
  const at = PLACES.findIndex((p) => p.id === place);
  const go = (id: Place) => {
    if (place === id) return;
    sfx('tab');
    setPlace(id);
  };
  return (
    <div className={`locker-tab in-${place}`}>
      {/* the dressing room stays ready behind the others: its 3D picture takes a moment to make */}
      <DressingRoom active={active && place === 'clothes'} hidden={place !== 'clothes'} />
      {place === 'podium' && <LockerPodium />}
      {place === 'gallery' && <LockerGallery />}
      <div className="lk-switch" role="tablist" style={{ ['--at' as string]: at }} {...slideTabs(PLACES.length, at, (i) => go(PLACES[i].id))}>
        {PLACES.map(({ id, label, Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={place === id}
            onClick={() => go(id)}
          >
            <Icon size={21} />
            {label}
            {place !== id && (id === 'podium' ? freshSticker : id === 'clothes' && freshClothes) && <i className="lk-dot" />}
          </button>
        ))}
      </div>
    </div>
  );
}
