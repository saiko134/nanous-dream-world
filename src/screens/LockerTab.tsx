/** LOCKER tab: everything you own. Try it on Duddley, wear it, decorate your podium, look at your gallery. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { useGame, totalTrophies } from '../core/store';
import { TAB, useNav } from '../app/nav';
import { ACCESSORIES, ACCESSORY_MAP, RARITIES, SKINS, SKIN_MAP, SKIN_OCCUPIES, type AccessoryId, type AccessorySlot, type SkinId } from '../config/cosmetics';
import { Btn, CatAvatar, RarityChip } from '../ui/components';
import { BrushIcon, CheckIcon, HangerIcon, LockIcon, TabShopIcon } from '../ui/icons';
import { EnergyIcon } from '../ui/pass';
import { CollectorCard } from '../ui/collect';
import { ChestPic } from '../ui/road';
import { PodiumBlock } from '../ui/PodiumBlock';
import { Sticker } from '../ui/stickers';
import { sfx, haptic } from '../core/feedback';
import type { CatLook } from '../cat/CatRig';
import { Gallery } from './Gallery';
import { useSeason } from '../ui/useSeason';

type Sel = { kind: 'skin'; id: SkinId } | { kind: 'acc'; id: AccessoryId };
type View = 'skins' | 'acc' | 'podium' | 'gallery';

const VIEWS: { id: View; label: string }[] = [
  { id: 'skins', label: 'Skins' },
  { id: 'acc', label: 'Accessories' },
  { id: 'podium', label: 'Podium' },
  { id: 'gallery', label: 'Gallery' },
];

export function LockerTab({ active }: { active: boolean }) {
  const s = useGame();
  const [view, setView] = useState<View>('skins');
  const [sel, setSel] = useState<Sel>({ kind: 'skin', id: s.equippedSkin });
  const api = useRef<CatStageApi | null>(null);
  const skins = SKINS.filter((d) => s.ownedSkins.includes(d.id));
  const accessories = ACCESSORIES.filter((d) => s.ownedAccessories.includes(d.id));

  // the look on the pedestal = what is being tried on
  const look: CatLook = (() => {
    if (sel.kind === 'skin') return { skin: sel.id, accessories: s.equipped };
    const a = ACCESSORY_MAP[sel.id];
    return { skin: s.equippedSkin, accessories: { ...s.equipped, [a.slot]: a.id } };
  })();

  // put on somewhere else (the shop, the pass): the pedestal follows
  useEffect(() => setSel({ kind: 'skin', id: s.equippedSkin }), [s.equippedSkin]);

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

  const d = sel.kind === 'skin' ? SKIN_MAP[sel.id] : ACCESSORY_MAP[sel.id];
  const rarity = RARITIES[d.rarity];
  const equipped = sel.kind === 'skin' ? s.equippedSkin === sel.id : s.equipped[ACCESSORY_MAP[sel.id].slot] === sel.id;
  const hiddenBy = sel.kind === 'acc' && SKIN_OCCUPIES[s.equippedSkin]?.includes(ACCESSORY_MAP[sel.id].slot) ? SKIN_MAP[s.equippedSkin].name : null;
  const fresh = (ids: readonly string[]) => ids.some((id) => s.newItems.includes(id));

  return (
    <div className="locker-tab" style={{ ['--rc' as any]: rarity.color, ['--rd' as any]: rarity.deep, ['--rg' as any]: rarity.glow }}>
      <div className="locker-stage">
        <div className="locker-rays" />
        <CatStage env="pedestal" look={look} active={active} turntable onReady={(a) => (api.current = a)} />
        <div className="locker-info">
          <span className="duddley-tag">Duddley</span>
          <RarityChip rarity={d.rarity} />
          <h2 className="t-stroke">{d.name}</h2>
          <p>{d.tagline}</p>
        </div>
        <div className="locker-action">
          {!equipped ? (
            <Btn variant="gold" shine icon={<HangerIcon />} sound={null} onClick={equip}>
              EQUIP
            </Btn>
          ) : sel.kind === 'acc' ? (
            <Btn variant="cream" size="s" onClick={() => unequip(ACCESSORY_MAP[sel.id].slot)}>
              Take off
            </Btn>
          ) : (
            <span className="equipped-badge">
              <CheckIcon /> EQUIPPED
            </span>
          )}
          {hiddenBy && <small className="hidden-note">Hidden while wearing {hiddenBy}</small>}
        </div>
      </div>

      <div className="locker-panel">
        <div className="chip-tabs" data-noswipe>
          {VIEWS.map((v) => (
            <button key={v.id} className={view === v.id ? 'on' : ''} onClick={() => (sfx('tab'), setView(v.id))}>
              {v.label}
              {fresh(v.id === 'skins' ? s.ownedSkins : v.id === 'acc' ? s.ownedAccessories : v.id === 'podium' ? s.ownedStickers : []) && <i className="tab-dot" />}
            </button>
          ))}
        </div>
        <div className="locker-scroll hidden-scroll">
          {(view === 'skins' || view === 'acc') && <CollectorCard />}
          {view === 'skins' && (
            <>
              <div className="item-grid">
                {skins.map((k) => (
                  <ItemTile
                    key={k.id}
                    look={{ skin: k.id }}
                    name={k.name}
                    rarity={k.rarity}
                    owned
                    equipped={s.equippedSkin === k.id}
                    selected={sel.kind === 'skin' && sel.id === k.id}
                    isNew={s.newItems.includes(k.id)}
                    onClick={() => select({ kind: 'skin', id: k.id })}
                  />
                ))}
              </div>
              <More album>{skins.length < 2 ? 'Every outfit you collect gets a place in here.' : skins.length < SKINS.length ? 'Looking for more outfits?' : null}</More>
            </>
          )}
          {view === 'acc' && (
            <>
              <div className="item-grid">
                {accessories.map((k) => (
                  <ItemTile
                    key={k.id}
                    look={{ skin: 'original', accessories: { [k.slot]: k.id } }}
                    name={k.name}
                    rarity={k.rarity}
                    owned
                    equipped={s.equipped[k.slot] === k.id}
                    selected={sel.kind === 'acc' && sel.id === k.id}
                    isNew={s.newItems.includes(k.id)}
                    onClick={() => select({ kind: 'acc', id: k.id })}
                  />
                ))}
              </div>
              <More>{!accessories.length ? 'Nothing here yet. Bows, crowns and goggles are waiting for you!' : accessories.length < ACCESSORIES.length ? 'Looking for more accessories?' : null}</More>
            </>
          )}
          {view === 'podium' && <MyPodium />}
          {view === 'gallery' && <Gallery compact />}
        </div>
      </div>
    </div>
  );
}

/** the way to things you do not have yet; the Locker itself only shows what is yours */
function More({ children, album }: { children: ReactNode; album?: boolean }) {
  const setTab = useNav((n) => n.setTab);
  const push = useNav((n) => n.push);
  const { over } = useSeason();
  if (!children) return null;
  return (
    <div className="lk-more">
      <p>{children}</p>
      <span>
        <Btn variant="lav" size="s" icon={<TabShopIcon />} sound="tab" onClick={() => setTab(TAB.shop)}>
          Shop
        </Btn>
        <Btn variant="gold" size="s" icon={<ChestPic kind={album ? 'big' : 'small'} size={28} />} sound="open" onClick={() => push({ kind: 'road', view: album ? 'album' : 'road' })}>
          {album ? 'Album' : 'Dream Road'}
        </Btn>
        {!over && (
          <Btn variant="mint" size="s" icon={<EnergyIcon size={24} />} sound="open" onClick={() => push({ kind: 'battlepass' })}>
            Pass
          </Btn>
        )}
      </span>
    </div>
  );
}

function MyPodium() {
  const push = useNav((n) => n.push);
  const score = useGame((g) => totalTrophies(g));
  const podium = useGame((g) => g.podium);
  const owned = useGame((g) => g.ownedStickers);
  const { over } = useSeason();
  return (
    <div className="lk-podium">
      <button className="lk-block" onClick={() => (sfx('open'), push({ kind: 'podium' }))} aria-label="Decorate my podium">
        <PodiumBlock place={1} score={score} stickers={podium} />
      </button>
      <div className="lk-side">
        <p>{owned.length ? 'Your place on the leaderboard, decorated by you.' : `Win stickers in the big chests on the Dream Road${over ? '' : ' and in the free pass'}, and decorate your place on the leaderboard.`}</p>
        {owned.length > 0 && (
          <span className="lk-stickers">
            {owned.map((id) => (
              <Sticker key={id} id={id} size={40} />
            ))}
          </span>
        )}
        <Btn variant="gold" size="s" shine icon={owned.length ? <BrushIcon /> : over ? <ChestPic kind="big" size={28} /> : <EnergyIcon size={24} />} sound="open" onClick={() => push({ kind: owned.length ? 'podium' : over ? 'road' : 'battlepass' })}>
          {owned.length ? 'Decorate' : over ? 'Dream Road' : 'To the pass'}
        </Btn>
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
