/** One outfit or accessory in the shop, in the colour of its rarity. */
import type { ReactNode } from 'react';
import { RARITIES } from '../config/cosmetics';
import type { CatLook } from '../cat/CatRig';
import { CatAvatar } from './components';
import { CheckIcon, LockIcon } from './icons';

export function ItemTile({
  look,
  name,
  rarity,
  owned,
  equipped,
  selected,
  isNew,
  onClick,
  price,
}: {
  look: CatLook;
  name: string;
  rarity: keyof typeof RARITIES;
  owned: boolean;
  equipped?: boolean;
  selected?: boolean;
  isNew?: boolean;
  onClick: () => void;
  price?: ReactNode;
}) {
  const r = RARITIES[rarity];
  return (
    <button
      className={`item-tile rar-${rarity} ${owned ? '' : 'is-locked'} ${selected ? 'is-selected' : ''}`}
      style={{ ['--rc' as any]: r.color, ['--rd' as any]: r.deep, ['--rg' as any]: r.glow }}
      onClick={onClick}
    >
      <span className="it-art">
        <CatAvatar look={look} size={78} rarity={rarity} ring={false} kind={look.accessories && Object.keys(look.accessories).length ? 'bust' : 'full'} />
      </span>
      <span className={`it-name ${name.length > 13 ? 'is-long' : ''}`}>{name}</span>
      {price !== undefined ? <span className="it-price">{price}</span> : null}
      {equipped && (
        <span className="it-equipped" aria-label="Equipped">
          <CheckIcon />
        </span>
      )}
      {!owned && price === undefined && (
        <span className="it-lock">
          <LockIcon />
        </span>
      )}
      {isNew && <span className="it-new">NEW</span>}
    </button>
  );
}
