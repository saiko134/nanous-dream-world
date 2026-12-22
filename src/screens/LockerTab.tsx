/** LOCKER tab: the cat on a pedestal, try-on and equip skins & accessories, view the gallery. */
import { useEffect, useRef, useState } from 'react';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { useGame, completedCount, totalTrophies } from '../core/store';
import { useNav } from '../app/nav';
import {
  ACCESSORIES,
  ACCESSORY_MAP,
  RARITIES,
  SKINS,
  SKIN_MAP,
  SKIN_OCCUPIES,
  type AccessoryId,
  type AccessorySlot,
  type SkinDef,
  type SkinId,
} from '../config/cosmetics';
import { GAMES } from '../config/games';
import { Btn, CatAvatar, RarityChip } from '../ui/components';
import { CheckIcon, LockIcon, HangerIcon, CoinIcon } from '../ui/icons';
import { sfx, haptic } from '../core/feedback';
import type { CatLook } from '../cat/CatRig';
import { Gallery } from './Gallery';

type Sel = { kind: 'skin'; id: SkinId } | { kind: 'acc'; id: AccessoryId };

export function unlockText(skin: SkinDef): string {
  const u = skin.unlock;
  if (u.type === 'default') return 'Starter skin';
  if (u.type === 'shop') return 'Available in the Shop';
  if (u.type === 'levels') return `Clear ${u.count} ${GAMES[u.game].name} levels${u.price ? ' or buy it in the Shop' : ''}`;
  return `Reach ${u.total.toLocaleString('en-US')} trophies${u.price ? ' or buy it in the Shop' : ''}`;
}

function unlockProgress(skin: SkinDef, s: ReturnType<typeof useGame.getState>): [number, number] | null {
  const u = skin.unlock;
  if (u.type === 'levels') return [Math.min(u.count, completedCount(s, u.game)), u.count];
  if (u.type === 'trophies') return [Math.min(u.total, totalTrophies(s)), u.total];
  return null;
}

export function LockerTab({ active }: { active: boolean }) {
  const s = useGame();
  const setTab = useNav((n) => n.setTab);
  const [view, setView] = useState<'skins' | 'acc' | 'gallery'>('skins');
  const [sel, setSel] = useState<Sel>({ kind: 'skin', id: s.equippedSkin });
  const api = useRef<CatStageApi | null>(null);

  // the look on the pedestal = what is being tried on
  const look: CatLook = (() => {
    if (sel.kind === 'skin') return { skin: sel.id, accessories: s.equipped };
    const a = ACCESSORY_MAP[sel.id];
    return { skin: s.equippedSkin, accessories: { ...s.equipped, [a.slot]: a.id } };
  })();

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    api.current?.cat.fx.burst('sparkle', 8);
    api.current?.play('happy');
  }, [sel.kind, sel.id]);

  const select = (next: Sel) => {
    sfx('select', { pitch: next.kind === 'acc' ? 1.15 : 1 });
    haptic('soft');
    setSel(next);
    if (s.newItems.includes(next.id)) s.clearNew(next.id);
  };

  const equip = () => {
    if (sel.kind === 'skin') s.equipSkin(sel.id);
    else s.equipAccessory(ACCESSORY_MAP[sel.id].slot, sel.id);
    sfx('equip');
    haptic('success');
    api.current?.equipBurst();
  };
  const unequip = (slot: AccessorySlot) => {
    s.equipAccessory(slot, null);
    sfx('close');
    haptic('soft');
  };

  // details for the selected item
  let title = '';
  let rarity = RARITIES.common;
  let rarityId: keyof typeof RARITIES = 'common';
  let tagline = '';
  let owned = false;
  let equipped = false;
  let lock = '';
  let progress: [number, number] | null = null;
  let hiddenBy: string | null = null;
  if (sel.kind === 'skin') {
    const d = SKIN_MAP[sel.id];
    title = d.name;
    rarityId = d.rarity;
    tagline = d.tagline;
    owned = s.ownedSkins.includes(d.id);
    equipped = s.equippedSkin === d.id;
    lock = unlockText(d);
    progress = unlockProgress(d, s);
  } else {
    const d = ACCESSORY_MAP[sel.id];
    title = d.name;
    rarityId = d.rarity;
    tagline = d.tagline;
    owned = s.ownedAccessories.includes(d.id);
    equipped = s.equipped[d.slot] === d.id;
    lock = 'Available in the Shop';
    if (SKIN_OCCUPIES[s.equippedSkin]?.includes(d.slot)) hiddenBy = SKIN_MAP[s.equippedSkin].name;
  }
  rarity = RARITIES[rarityId];

  return (
    <div className="locker-tab" style={{ ['--rc' as any]: rarity.color, ['--rd' as any]: rarity.deep, ['--rg' as any]: rarity.glow }}>
      <div className="locker-stage">
        <div className="locker-rays" />
        <CatStage env="pedestal" look={look} active={active} turntable onReady={(a) => (api.current = a)} />
        <div className="locker-info">
          <span className="duddley-tag">Duddley</span>
          <RarityChip rarity={rarityId} />
          <h2 className="t-stroke">{title}</h2>
          <p>{tagline}</p>
        </div>
        <div className="locker-action">
          {owned ? (
            equipped ? (
              sel.kind === 'acc' ? (
                <Btn variant="cream" size="s" onClick={() => unequip(ACCESSORY_MAP[sel.id].slot)}>
                  Take off
                </Btn>
              ) : (
                <span className="equipped-badge">
                  <CheckIcon /> EQUIPPED
                </span>
              )
            ) : (
              <Btn variant="gold" shine icon={<HangerIcon />} sound={null} onClick={equip}>
                EQUIP
              </Btn>
            )
          ) : (
            <div className="lock-box">
              <span className="lock-text">
                <LockIcon /> {lock}
              </span>
              {progress && (
                <div className="lock-progress">
                  <div className="bar bar-lav">
                    <i style={{ width: `${(progress[0] / progress[1]) * 100}%` }} />
                  </div>
                  <small>
                    {progress[0].toLocaleString('en-US')}/{progress[1].toLocaleString('en-US')}
                  </small>
                </div>
              )}
              {(sel.kind === 'acc' || SKIN_MAP[sel.id as SkinId]?.unlock.type !== 'default') && (
                <Btn variant="mint" size="s" icon={<CoinIcon />} onClick={() => setTab(2)}>
                  Shop
                </Btn>
              )}
            </div>
          )}
          {hiddenBy && <small className="hidden-note">Hidden while wearing {hiddenBy}</small>}
        </div>
      </div>

      <div className="locker-panel">
        <div className="chip-tabs" data-noswipe>
          <button className={view === 'skins' ? 'on' : ''} onClick={() => (sfx('tab'), setView('skins'))}>
            Skins {s.ownedSkins.length}/{SKINS.length}
          </button>
          <button className={view === 'acc' ? 'on' : ''} onClick={() => (sfx('tab'), setView('acc'))}>
            Accessories
          </button>
          <button className={view === 'gallery' ? 'on' : ''} onClick={() => (sfx('tab'), setView('gallery'))}>
            Gallery
          </button>
        </div>
        <div className="locker-scroll hidden-scroll">
          {view === 'skins' && (
            <div className="item-grid">
              {SKINS.map((d) => {
                const own = s.ownedSkins.includes(d.id);
                return (
                  <ItemTile
                    key={d.id}
                    look={{ skin: d.id }}
                    name={d.name}
                    rarity={d.rarity}
                    owned={own}
                    equipped={s.equippedSkin === d.id}
                    selected={sel.kind === 'skin' && sel.id === d.id}
                    isNew={s.newItems.includes(d.id)}
                    onClick={() => select({ kind: 'skin', id: d.id })}
                  />
                );
              })}
            </div>
          )}
          {view === 'acc' && (
            <div className="item-grid">
              {ACCESSORIES.map((d) => (
                <ItemTile
                  key={d.id}
                  look={{ skin: 'original', accessories: { [d.slot]: d.id } }}
                  name={d.name}
                  rarity={d.rarity}
                  owned={s.ownedAccessories.includes(d.id)}
                  equipped={s.equipped[d.slot] === d.id}
                  selected={sel.kind === 'acc' && sel.id === d.id}
                  isNew={s.newItems.includes(d.id)}
                  onClick={() => select({ kind: 'acc', id: d.id })}
                />
              ))}
            </div>
          )}
          {view === 'gallery' && <Gallery compact />}
        </div>
      </div>
    </div>
  );
}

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
  price?: React.ReactNode;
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
      <span className="it-name">{name}</span>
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
