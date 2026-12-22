/**
 * SHOP tab: cosmetics for coins earned in the games. No real money, no ads.
 * Featured item of the day (20% off), skins, accessories and collections.
 * Every purchase: preview on your own cat → confirm → animation → Locker.
 */
import { useRef, useState } from 'react';
import { completedCount, totalTrophies, useGame } from '../core/store';
import { GAMES } from '../config/games';
import { useNav, usePlayerLook } from '../app/nav';
import { DoomLogo, EnergyIcon } from '../ui/pass';
import { Sticker } from '../ui/stickers';
import { useCountdown } from '../ui/useCountdown';
import {
  ACCESSORY_MAP,
  SHOP_ACCESSORIES,
  COLLECTIONS,
  RARITIES,
  SKINS,
  SKIN_MAP,
  skinPrice,
  type AccessoryId,
  type CollectionDef,
  type Rarity,
  type SkinId,
} from '../config/cosmetics';
import { Btn, CatAvatar, Modal, RarityChip, SectionTitle, burstAt, CountUp } from '../ui/components';
import { CoinIcon, CheckIcon, HangerIcon, SparkleIcon } from '../ui/icons';
import { ItemTile } from './LockerTab';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import type { CatLook } from '../cat/CatRig';
import { sfx, haptic } from '../core/feedback';
import { hashString } from '../core/util';
import type { ShopItem } from '../core/store';

const FEATURED_DISCOUNT = 0.2;

function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/** The featured skin of the day: deterministic per calendar day. */
function featuredSkin(): SkinId {
  const pool = SKINS.filter((s) => skinPrice(s) !== null);
  return pool[hashString(dayKey()) % pool.length].id;
}


export function collectionPrice(c: CollectionDef, ownedSkins: SkinId[], ownedAcc: AccessoryId[]) {
  let sum = 0;
  for (const k of c.skins) if (!ownedSkins.includes(k)) sum += skinPrice(SKIN_MAP[k]) ?? 0;
  for (const a of c.accessories) if (!ownedAcc.includes(a)) sum += ACCESSORY_MAP[a].price ?? 0;
  return { full: sum, price: Math.round((sum * (1 - c.discount)) / 10) * 10 };
}

interface Offer {
  item: ShopItem;
  name: string;
  rarity: Rarity;
  tagline: string;
  price: number;
  fullPrice?: number;
  look: CatLook;
}

export function ShopTab({ active }: { active: boolean }) {
  const s = useGame();
  const myLook = usePlayerLook();
  const [offer, setOffer] = useState<Offer | null>(null);
  const countdown = useCountdown(true);
  const feat = featuredSkin();
  const featDef = SKIN_MAP[feat];
  const featFull = skinPrice(featDef) ?? 0;
  const featPrice = Math.round((featFull * (1 - FEATURED_DISCOUNT)) / 10) * 10;
  const featOwned = s.ownedSkins.includes(feat);

  const skinOffer = (id: SkinId): Offer => {
    const d = SKIN_MAP[id];
    const full = skinPrice(d) ?? 0;
    const isFeat = id === feat;
    return {
      item: { kind: 'skin', id },
      name: d.name,
      rarity: d.rarity,
      tagline: d.tagline,
      price: isFeat ? featPrice : full,
      fullPrice: isFeat ? full : undefined,
      look: { skin: id, accessories: myLook.accessories },
    };
  };

  return (
    <div className="shop-tab">
      <div className="shop-scroll hidden-scroll">
        <div className="shop-head">
          <h1 className="t-stroke">Dream Shop</h1>
          <p>Spend the coins you earn in the games. Cosmetic only.</p>
        </div>

        {/* Featured */}
        <button
          className={`featured rar-${featDef.rarity}`}
          style={{ ['--t1' as any]: featDef.theme[0], ['--t2' as any]: featDef.theme[1], ['--rc' as any]: RARITIES[featDef.rarity].color }}
          onClick={() => {
            sfx('open');
            setOffer(skinOffer(feat));
          }}
        >
          <span className="feat-rays" />
          <span className="feat-label">
            <SparkleIcon /> FEATURED TODAY
          </span>
          <span className="feat-art">
            <CatAvatar look={{ skin: feat, accessories: myLook.accessories }} size={150} kind="full" rarity={featDef.rarity} ring={false} />
          </span>
          <span className="feat-info">
            <RarityChip rarity={featDef.rarity} />
            <b className="t-stroke">{featDef.name}</b>
            <small>{featDef.tagline}</small>
            {featOwned ? (
              <span className="feat-owned">
                <CheckIcon /> Owned
              </span>
            ) : (
              <span className="feat-price">
                <s>{featFull.toLocaleString('en-US')}</s>
                <span className="price-tag">
                  <CoinIcon /> {featPrice.toLocaleString('en-US')}
                </span>
                <em>-{Math.round(FEATURED_DISCOUNT * 100)}%</em>
              </span>
            )}
            <span className="feat-timer">New featured skin in {countdown}</span>
          </span>
        </button>

        <SectionTitle>Skins</SectionTitle>
        <div className="item-grid">
          {SKINS.filter((d) => skinPrice(d) !== null).map((d) => {
            const own = s.ownedSkins.includes(d.id);
            const o = skinOffer(d.id);
            return (
              <ItemTile
                key={d.id}
                look={{ skin: d.id }}
                name={d.name}
                rarity={d.rarity}
                owned={own}
                equipped={s.equippedSkin === d.id}
                onClick={() => {
                  sfx('open');
                  setOffer(o);
                }}
                price={own ? <span className="owned-tag">Owned</span> : <PriceTag price={o.price} afford={s.coins >= o.price} />}
              />
            );
          })}
        </div>

        <SectionTitle>Accessories</SectionTitle>
        <div className="item-grid">
          {SHOP_ACCESSORIES.map((d) => {
            const own = s.ownedAccessories.includes(d.id);
            return (
              <ItemTile
                key={d.id}
                look={{ skin: 'original', accessories: { [d.slot]: d.id } }}
                name={d.name}
                rarity={d.rarity}
                owned={own}
                onClick={() => {
                  sfx('open');
                  setOffer({
                    item: { kind: 'accessory', id: d.id },
                    name: d.name,
                    rarity: d.rarity,
                    tagline: d.tagline,
                    price: d.price,
                    look: { skin: s.equippedSkin === 'royal' && d.slot !== 'face' ? 'original' : s.equippedSkin, accessories: { ...myLook.accessories, [d.slot]: d.id } },
                  });
                }}
                price={own ? <span className="owned-tag">Owned</span> : <PriceTag price={d.price} afford={s.coins >= d.price} />}
              />
            );
          })}
        </div>

        <PassCard />

        <SectionTitle>Collections</SectionTitle>
        <div className="collections">
          {COLLECTIONS.map((c) => {
            const { full, price } = collectionPrice(c, s.ownedSkins, s.ownedAccessories);
            const complete = full === 0;
            const look: CatLook = { skin: c.skins[0], accessories: Object.fromEntries(c.accessories.map((a) => [ACCESSORY_MAP[a].slot, a])) };
            return (
              <button
                key={c.id}
                className="collection-card"
                style={{ ['--t1' as any]: c.theme[0], ['--t2' as any]: c.theme[1] }}
                onClick={() => {
                  sfx('open');
                  setOffer({ item: { kind: 'collection', id: c.id }, name: c.name, rarity: 'epic', tagline: c.tagline, price, fullPrice: full, look });
                }}
              >
                <span className="cc-art">
                  <CatAvatar look={look} size={92} kind="full" rarity="epic" ring={false} />
                </span>
                <span className="cc-info">
                  <b className="t-stroke-s">{c.name}</b>
                  <small>{c.tagline}</small>
                  <span className="cc-items">
                    {c.skins.map((k) => (
                      <i key={k}>{SKIN_MAP[k].name}</i>
                    ))}
                    {c.accessories.map((a) => (
                      <i key={a}>{ACCESSORY_MAP[a].name}</i>
                    ))}
                  </span>
                  {complete ? (
                    <span className="owned-tag">Complete</span>
                  ) : (
                    <span className="cc-price">
                      <s>{full.toLocaleString('en-US')}</s>
                      <PriceTag price={price} afford={s.coins >= price} />
                      <em>-{Math.round(c.discount * 100)}%</em>
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <p className="shop-foot">Coins are earned by playing the games. There are no real-money purchases.</p>
      </div>
      {offer && <PurchaseModal offer={offer} onClose={() => setOffer(null)} active={active} />}
    </div>
  );
}

/** some things are not for sale: they are earned */
export function PassCard() {
  const push = useNav((n) => n.push);
  return (
    <button
      className="pass-card"
      onClick={() => {
        sfx('open');
        haptic('soft');
        push({ kind: 'battlepass' });
      }}
    >
      <span className="pc-art">
        <CatAvatar look={{ skin: 'original', accessories: { head: 'stormHelm' } }} size={74} kind="bust" ring={false} />
        <Sticker id="badFish" size={56} />
      </span>
      <span className="pc-text">
        <DoomLogo width={150} />
        <small>Outfits, accessories and podium stickers you cannot buy. Earn them for free by playing.</small>
      </span>
      <EnergyIcon size={30} />
    </button>
  );
}

export function PriceTag({ price, afford = true }: { price: number; afford?: boolean }) {
  return (
    <span className={`price-tag ${afford ? '' : 'is-short'}`}>
      <CoinIcon /> {price.toLocaleString('en-US')}
    </span>
  );
}

/** some outfits also come free with enough levels or trophies: say so before anybody pays */
function freeWay(id: SkinId, s: ReturnType<typeof useGame.getState>): { text: string; have: number; need: number } | null {
  const u = SKIN_MAP[id].unlock;
  if (u.type === 'levels') return { text: `Or free: clear ${u.count} ${GAMES[u.game].name} levels`, have: Math.min(u.count, completedCount(s, u.game)), need: u.count };
  if (u.type === 'trophies') return { text: `Or free: reach ${u.total.toLocaleString('en-US')} trophies`, have: Math.min(u.total, totalTrophies(s)), need: u.total };
  return null;
}

function isOwned(item: ShopItem, s: ReturnType<typeof useGame.getState>) {
  if (item.kind === 'skin') return s.ownedSkins.includes(item.id);
  if (item.kind === 'accessory') return s.ownedAccessories.includes(item.id);
  const c = COLLECTIONS.find((x) => x.id === item.id)!;
  return c.skins.every((k) => s.ownedSkins.includes(k)) && c.accessories.every((a) => s.ownedAccessories.includes(a));
}

function PurchaseModal({ offer, onClose }: { offer: Offer; onClose: () => void; active: boolean }) {
  const s = useGame();
  const [stage, setStage] = useState<'view' | 'confirm' | 'buying' | 'done'>(isOwned(offer.item, s) ? 'done' : 'view');
  const [error, setError] = useState<string | null>(null);
  const api = useRef<CatStageApi | null>(null);
  const buyRef = useRef<HTMLDivElement>(null);
  const owned = isOwned(offer.item, s);
  const short = Math.max(0, offer.price - s.coins);
  const free = offer.item.kind === 'skin' && !owned ? freeWay(offer.item.id, s) : null;

  const confirm = () => {
    if (stage !== 'confirm') return;
    setStage('buying');
    const r = s.buy(offer.item, offer.price);
    if (!r.ok) {
      setError(r.reason ?? 'Purchase failed.');
      sfx('error');
      setStage('view');
      return;
    }
    sfx('purchase');
    haptic('success');
    burstAt(buyRef.current, 26, 140);
    setTimeout(() => {
      api.current?.equipBurst();
      sfx('unlock');
      setStage('done');
    }, 450);
  };

  const equipNow = () => {
    const it = offer.item;
    if (it.kind === 'skin') s.equipSkin(it.id);
    else if (it.kind === 'accessory') s.equipAccessory(ACCESSORY_MAP[it.id].slot, it.id);
    else {
      const c = COLLECTIONS.find((x) => x.id === it.id)!;
      s.equipSkin(c.skins[0]);
      for (const a of c.accessories) s.equipAccessory(ACCESSORY_MAP[a].slot, a);
    }
    sfx('equip');
    haptic('success');
    api.current?.equipBurst();
    setTimeout(onClose, 700);
  };

  const isEquipped =
    offer.item.kind === 'skin'
      ? s.equippedSkin === offer.item.id
      : offer.item.kind === 'accessory'
        ? s.equipped[ACCESSORY_MAP[offer.item.id].slot] === offer.item.id
        : false;

  return (
    <Modal title={offer.name} onClose={onClose} className="purchase-modal">
      <div className="pm-stage" style={{ ['--rc' as any]: RARITIES[offer.rarity].color, ['--rg' as any]: RARITIES[offer.rarity].glow }}>
        <CatStage env="pedestal" look={offer.look} turntable onReady={(a) => (api.current = a)} />
        <span className="pm-try">Preview on Duddley · drag to spin</span>
      </div>
      <div className="pm-info">
        <RarityChip rarity={offer.rarity} />
        <p>{offer.tagline}</p>
        {free && (
          <div className="pm-free">
            <span>{free.text}</span>
            <span className="bar bar-mint">
              <i style={{ width: `${(free.have / free.need) * 100}%` }} />
            </span>
            <b>
              {free.have.toLocaleString('en-US')}/{free.need.toLocaleString('en-US')}
            </b>
          </div>
        )}
      </div>
      <div className="pm-buy" ref={buyRef}>
        {stage === 'done' || owned ? (
          <div className="pm-done">
            <span className="pm-owned">
              <CheckIcon /> {stage === 'done' && !error ? 'Added to your Locker!' : 'In your Locker'}
            </span>
            {!isEquipped && offer.item.kind !== 'collection' ? (
              <Btn variant="gold" shine icon={<HangerIcon />} sound={null} onClick={equipNow}>
                EQUIP NOW
              </Btn>
            ) : offer.item.kind === 'collection' ? (
              <Btn variant="gold" shine icon={<HangerIcon />} sound={null} onClick={equipNow}>
                WEAR SET
              </Btn>
            ) : (
              <Btn variant="cream" onClick={onClose}>
                Close
              </Btn>
            )}
          </div>
        ) : stage === 'confirm' || stage === 'buying' ? (
          <div className="pm-confirm">
            <span>
              Spend <PriceTag price={offer.price} /> on {offer.name}?
            </span>
            <div className="pm-row">
              <Btn variant="cream" onClick={() => setStage('view')} sound="close">
                Cancel
              </Btn>
              <Btn variant="mint" shine sound={null} disabled={stage === 'buying'} onClick={confirm}>
                CONFIRM
              </Btn>
            </div>
          </div>
        ) : (
          <div className="pm-view">
            <div className="pm-balance">
              Your coins: <CoinIcon /> <CountUp value={s.coins} />
            </div>
            {short > 0 ? (
              <>
                <Btn variant="gold" disabled icon={<CoinIcon />}>
                  {offer.price.toLocaleString('en-US')}
                </Btn>
                <small className="pm-short">You need {short.toLocaleString('en-US')} more coins — play a level to earn them!</small>
              </>
            ) : (
              <Btn variant="gold" size="l" shine icon={<CoinIcon />} onClick={() => setStage('confirm')}>
                {offer.fullPrice && offer.fullPrice > offer.price ? (
                  <>
                    <s className="pm-was">{offer.fullPrice.toLocaleString('en-US')}</s> {offer.price.toLocaleString('en-US')}
                  </>
                ) : (
                  offer.price.toLocaleString('en-US')
                )}
              </Btn>
            )}
            {error && <small className="pm-short">{error}</small>}
          </div>
        )}
      </div>
    </Modal>
  );
}
