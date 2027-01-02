/**
 * The dream shop. Every day at midnight there are other things on the shelves
 * (config/shop.ts). For coins earned in the games: no real money, no ads.
 * Tap something → try it on your own Dudley → buy it → Locker. What is too
 * expensive today can be kept behind the counter. Above it all, for one week:
 * the Dudley Romanoff Bundle, for less.
 */
import { useEffect, useReducer, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import '../styles/shop.css';
import { useMenu, useNav, usePlayerLook } from '../app/nav';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import type { CatLook } from '../cat/CatRig';
import { useAccessoryPicture, usePortrait, type PortraitKind } from '../cat/portraits';
import { HEADLINERS, TIERS } from '../config/battlepass';
import { MOON_ON } from '../config/seasons';
import { MAX_PLACED, STICKER_SIZE, type StickerId } from '../config/stickers';
import { ACCESSORY_MAP, RARITIES, SHOP_SET_MAP, SKIN_MAP, SKIN_OCCUPIES, type AccessoryId, type AccessorySlot, type CollectionDef, type Rarity } from '../config/cosmetics';
import { about, discountOf, heldIn, keyOf, offerAt, priceOf, priceOfSet, shelves, shopDay, shopNow, type Offer as Week, type Shelves, type ShopThing } from '../config/shop';
import { KIND_NAME, STYLE_MAP, decodeStyle, encodeStyle, type StyleKind } from '../config/style';
import { sfx, haptic } from '../core/feedback';
import { useMoon } from '../core/moon';
import { totalTrophies, useGame, type ShopItem } from '../core/store';
import { Btn, CatAvatar, CountUp, Modal, RarityChip, burstAt } from '../ui/components';
import { BrushIcon, CheckIcon, CoinIcon, HangerIcon, HeartIcon, SparkleIcon } from '../ui/icons';
import { BackIcon, BowIcon, EyeIcon, GlassesIcon, HatIcon, PawsIcon, TailIcon } from '../ui/lockerIcons';
import { EnergyIcon, PassLogo, RewardArt } from '../ui/pass';
import { MoonValue } from '../ui/moon';
import { PodiumBlock } from '../ui/PodiumBlock';
import { Sticker } from '../ui/stickers';
import { Countdown } from '../ui/useCountdown';
import { useSeason } from '../ui/useSeason';

/** a set as he would wear it: its own suit, if it has one */
const setLook = (c: CollectionDef): CatLook => ({ skin: c.skin ?? 'original', accessories: Object.fromEntries(c.accessories.map((a) => [ACCESSORY_MAP[a].slot, a])) });

const PLACE: Record<AccessorySlot, typeof HatIcon> = { head: HatIcon, face: GlassesIcon, neck: BowIcon, back: BackIcon, paws: PawsIcon, tail: TailIcon };
const VIEW: Record<StyleKind, PortraitKind> = { eyes: 'eyes', pupil: 'eyes', ears: 'head', tail: 'tail' };
const rarityVars = (r: Rarity) => ({ '--rc': RARITIES[r].color, '--rd': RARITIES[r].deep, '--rg': RARITIES[r].glow }) as CSSProperties;

type Save = ReturnType<typeof useGame.getState>;
const isMine = (x: ShopThing, s: Save) => (x.kind === 'accessory' ? s.ownedAccessories.includes(x.id) : x.kind === 'sticker' ? s.ownedStickers.includes(x.id) : s.ownedStyle.includes(x.id));

/** how it looks on your own Dudley; whatever would cover it goes off for a moment */
function tryOn(x: ShopThing, mine: CatLook): CatLook {
  const worn = mine.accessories ?? {};
  const covered = SKIN_OCCUPIES[mine.skin] ?? [];
  if (x.kind === 'accessory') {
    const { slot } = ACCESSORY_MAP[x.id];
    return { skin: covered.includes(slot) ? 'original' : mine.skin, accessories: { ...worn, [slot]: x.id } };
  }
  if (x.kind === 'sticker') return mine; // (that one goes on his podium)
  const { kind, key } = STYLE_MAP[x.id];
  const style = { ...decodeStyle(worn.style), [kind]: key };
  if (kind === 'eyes') delete style.eyes2;
  const { face: _f, head: _h, ...rest } = worn;
  const inTheWay = kind === 'tail' ? covered.includes('tail') : covered.includes('face') || covered.includes('head');
  return { skin: inTheWay ? 'original' : mine.skin, accessories: { ...(kind === 'tail' ? worn : rest), style: encodeStyle(style) } };
}

/** what is on the price tag, and what it was yesterday */
interface Offer {
  item: ShopItem;
  thing?: ShopThing;
  name: string;
  rarity: Rarity;
  tagline: string;
  price: number;
  fullPrice?: number;
  look: CatLook;
  kind?: ReactNode;
  /** what is in it, for a set with a suit */
  pieces?: ReactNode;
}

export function ShopTab({ active }: { active: boolean }) {
  const s = useMenu((x) => x);
  const mine = usePlayerLook();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [, newDay] = useReducer((n: number) => n + 1, 0);
  const today = shelves(shopDay());
  const next = shelves(today.day + 1);
  const held = heldIn(s.flags);
  const { seeShop } = s;
  useEffect(() => {
    if (active) seeShop(today.day);
  }, [active, today.day, seeShop]);
  // the clock of the offer: only while somebody can see it
  const [now, setNow] = useState(shopNow);
  const deal = offerAt(now);
  useEffect(() => {
    if (!active || !deal) return;
    setNow(shopNow());
    const t = setInterval(() => setNow(shopNow()), 1000);
    return () => clearInterval(t);
  }, [active, deal]);

  const open = (x: ShopThing) => {
    const a = about(x);
    const price = priceOf(x, today);
    sfx('open');
    setOffer({ item: x, thing: x, name: a.name, rarity: a.rarity, tagline: a.tagline, price, fullPrice: a.price ?? price, look: tryOn(x, mine), kind: <Where x={x} /> });
  };
  const card = (x: ShopThing) => <ShopCard key={keyOf(x)} x={x} today={today} mine={isMine(x, s)} coins={s.coins} held={!!held && keyOf(held) === keyOf(x)} onOpen={() => open(x)} />;

  return (
    <div className="shop-tab">
      <div className="shop-scroll hidden-scroll" data-scroll>
        <header className="sh-front">
          <div className="sh-awning" aria-hidden />
          <h1 className="t-stroke">Dream Shop</h1>
          <span className="sh-clock">
            New things in{' '}
            <b>
              <Countdown running={active} onNewDay={newDay} />
            </b>
          </span>
        </header>

        {deal && <OfferCard week={deal} now={now} onOpen={setOffer} />}

        <Window x={today.star} price={priceOf(today.star, today)} mine={isMine(today.star, s)} look={tryOn(today.star, mine)} onOpen={() => open(today.star)} />

        <div className="sh-paper">
          {held && !isMine(held, s) && <Saving x={held} price={priceOf(held, today)} coins={s.coins} onOpen={() => open(held)} />}

          <Shelf title="To wear" icon={<HangerIcon />}>
            {today.things.map(card)}
          </Shelf>
          <Shelf title="Eyes, ears & tail" icon={<EyeIcon />}>
            {today.self.map(card)}
          </Shelf>
          <Shelf title="Podium stickers" icon={<BrushIcon />}>
            {today.stickers.map(card)}
          </Shelf>

          <section className="sh-shelf">
            <h2>
              <SparkleIcon /> Set of the day
            </h2>
            <SetCard c={today.set} onOpen={setOffer} />
          </section>

          <section className="sh-shelf">
            <h2>
              <HeartIcon /> Coming tomorrow
            </h2>
            <div className="sh-peek">
              {[next.star, next.things[5], next.self[2], next.stickers[1]].map((x) => (
                <span key={keyOf(x)} style={rarityVars(about(x).rarity)}>
                  <Pic x={x} />
                </span>
              ))}
            </div>
          </section>

          <PassCard />
          <p className="sh-foot">Coins are earned by playing the games. There are no real-money purchases.</p>
        </div>
      </div>
      {offer && <PurchaseModal offer={offer} onClose={() => setOffer(null)} />}
    </div>
  );
}

/* ---------------- on the shelves ---------------- */

function Shelf({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="sh-shelf">
      <h2>
        {icon} {title}
      </h2>
      <div className="sh-grid">{children}</div>
    </section>
  );
}

/** the thing itself, or Dudley with it when it cannot be taken off */
function Pic({ x }: { x: ShopThing }) {
  if (x.kind === 'accessory') return <ThingPic id={x.id} />;
  if (x.kind === 'sticker') return <Sticker id={x.id} className="sh-sticker" />;
  const { kind, key } = STYLE_MAP[x.id];
  return <CatPic look={{ skin: 'original', accessories: { style: encodeStyle({ [kind]: key }) } }} kind={VIEW[kind]} />;
}
function ThingPic({ id }: { id: AccessoryId }) {
  const url = useAccessoryPicture(id);
  return url ? <img src={url} alt="" draggable={false} /> : <i className="lk-wait" />;
}
function CatPic({ look, kind }: { look: CatLook; kind: PortraitKind }) {
  const url = usePortrait(look, kind, 256);
  return url ? <img className="is-cat" src={url} alt="" draggable={false} /> : <i className="lk-wait" />;
}
/** where he wears it */
function Where({ x }: { x: ShopThing }) {
  if (x.kind === 'style') return <>{KIND_NAME[STYLE_MAP[x.id].kind]}</>;
  if (x.kind === 'sticker') return <>Podium sticker</>;
  return <>{{ head: 'On his head', face: 'On his face', neck: 'Around his neck', back: 'On his back', paws: 'On his paws', tail: 'On his tail' }[ACCESSORY_MAP[x.id].slot]}</>;
}

function ShopCard({ x, today, mine, coins, held, onOpen }: { x: ShopThing; today: Shelves; mine: boolean; coins: number; held: boolean; onOpen: () => void }) {
  const a = about(x);
  const price = priceOf(x, today);
  const off = discountOf(x, today);
  const Icon = x.kind === 'accessory' ? PLACE[ACCESSORY_MAP[x.id].slot] : null;
  return (
    <button className={`sh-card rar-${a.rarity} ${mine ? 'is-mine' : ''}`} style={rarityVars(a.rarity)} onClick={onOpen}>
      <span className="sh-art">
        <Pic x={x} />
        {Icon && (
          <i className="sh-place">
            <Icon size={20} />
          </i>
        )}
      </span>
      <span className="sh-name">{a.name}</span>
      {mine ? (
        <span className="sh-mine">
          <CheckIcon size={15} /> Yours
        </span>
      ) : (
        <PriceTag price={price} afford={coins >= price} />
      )}
      {!mine && off > 0 && <em className="sh-off">-{Math.round(off * 100)}%</em>}
      {held && !mine && (
        <i className="sh-heart">
          <HeartIcon size={20} />
        </i>
      )}
    </button>
  );
}

/** things at the back of him: he stands sideways, or you would not see what you buy */
const sideways = (x: ShopThing) => (x.kind === 'accessory' ? ['tail', 'back'].includes(ACCESSORY_MAP[x.id].slot) : x.kind === 'style' && STYLE_MAP[x.id].kind === 'tail');

/** the shop window: your own Dudley with the best of today, at a lower price */
function Window({ x, price, mine, look, onOpen }: { x: ShopThing; price: number; mine: boolean; look: CatLook; onOpen: () => void }) {
  const d = about(x);
  const full = d.price ?? price;
  return (
    <button className={`sh-window rar-${d.rarity}`} style={rarityVars(d.rarity)} onClick={onOpen}>
      <span className="feat-rays" />
      <span className="sh-star">
        <SparkleIcon size={16} /> STAR OF THE DAY
      </span>
      <span className="sh-doll">
        <CatAvatar look={look} size={168} kind={sideways(x) ? 'tail' : 'full'} ring={false} first />
      </span>
      <span className="sh-tell">
        <RarityChip rarity={d.rarity} />
        <b className="t-stroke">{d.name}</b>
        <small>{d.tagline}</small>
        {mine ? (
          <span className="sh-mine">
            <CheckIcon size={16} /> Yours
          </span>
        ) : (
          <span className="sh-deal">
            <s>{full.toLocaleString('en-US')}</s>
            <PriceTag price={price} />
            <em>-30%</em>
          </span>
        )}
      </span>
    </button>
  );
}

/** what the shop keeps for you, and how far you are */
function Saving({ x, price, coins, onOpen }: { x: ShopThing; price: number; coins: number; onOpen: () => void }) {
  const a = about(x);
  const part = Math.min(1, coins / price);
  const ready = part >= 1;
  return (
    <button className={`sh-saving ${ready ? 'is-ready' : ''}`} style={rarityVars(a.rarity)} onClick={onOpen}>
      <span className="sh-savepic">
        <Pic x={x} />
      </span>
      <span className="sh-savetext">
        <small>{ready ? 'You have enough!' : 'Kept for you'}</small>
        <b>{a.name}</b>
        <i className="lk-bar">
          <i style={{ width: `${Math.max(4, part * 100)}%` }} />
        </i>
        <span>
          {Math.min(coins, price).toLocaleString('en-US')} of {price.toLocaleString('en-US')} <CoinIcon size={16} />
        </span>
      </span>
    </button>
  );
}

/** what opens when a set is tapped */
function setOffer(c: CollectionDef, full: number, price: number): Offer {
  return {
    item: { kind: 'collection', id: c.id },
    name: c.name,
    rarity: c.skin ? SKIN_MAP[c.skin].rarity : 'epic',
    tagline: c.tagline,
    price,
    fullPrice: full,
    look: setLook(c),
    kind: c.skin ? `Bundle · ${c.accessories.length + 1} things` : 'Set',
    pieces: c.skin ? <Pieces c={c} /> : undefined,
  };
}

function SetCard({ c, onOpen }: { c: CollectionDef; onOpen: (o: Offer) => void }) {
  const s = useMenu((x) => x);
  const { full, price, off } = priceOfSet(c, s.ownedAccessories, s.ownedSkins);
  return (
    <button
      className="sh-set"
      style={{ '--a': c.theme[0], '--b': c.theme[1] } as CSSProperties}
      onClick={() => {
        sfx('open');
        onOpen(setOffer(c, full, price));
      }}
    >
      <CatAvatar look={setLook(c)} size={112} kind="full" ring={false} />
      <span className="sh-settext">
        <b className="t-stroke-s">{c.name}</b>
        <small>{[...(c.skin ? [`${SKIN_MAP[c.skin].name} suit`] : []), ...c.accessories.map((a) => ACCESSORY_MAP[a].name)].join(' · ')}</small>
        {full === 0 ? (
          <span className="sh-mine">
            <CheckIcon size={16} /> Complete
          </span>
        ) : (
          <span className="sh-deal">
            {off > 0 && <s>{full.toLocaleString('en-US')}</s>}
            <PriceTag price={price} afford={s.coins >= price} />
            {off > 0 && <em>-{Math.round(off * 100)}%</em>}
          </span>
        )}
      </span>
    </button>
  );
}

/** "6d 23h", "5h 12m", "4m 08s" */
function timeLeft(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m ${String(s % 60).padStart(2, '0')}s`;
}

/** the suit and the five things of a bundle, small, side by side */
function Pieces({ c }: { c: CollectionDef }) {
  const suit = usePortrait({ skin: c.skin! }, 'head', 160);
  return (
    <span className="sho-pieces">
      <i className="is-suit" style={rarityVars(SKIN_MAP[c.skin!].rarity)}>
        {suit ? <img src={suit} alt="" draggable={false} /> : <i className="lk-wait" />}
      </i>
      {c.accessories.map((a) => (
        <i key={a} style={rarityVars(ACCESSORY_MAP[a].rarity)} title={ACCESSORY_MAP[a].name}>
          <ThingPic id={a} />
        </i>
      ))}
    </span>
  );
}

/** for one week: a bundle with a suit, for less */
function OfferCard({ week, now, onOpen }: { week: Week; now: number; onOpen: (o: Offer) => void }) {
  const s = useMenu((x) => x);
  const c = week.set;
  const { full, price, off } = priceOfSet(c, s.ownedAccessories, s.ownedSkins, now);
  const mine = full === 0;
  return (
    <button
      className={`sh-offer is-${c.id} ${mine ? 'is-mine' : ''}`}
      onClick={() => {
        sfx('open');
        haptic('soft');
        onOpen(setOffer(c, full, price));
      }}
    >
      <span className="sho-web" aria-hidden />
      <span className="sho-ribbon">
        <SparkleIcon size={15} /> LIMITED TIME · <b>{timeLeft(week.ends - now)}</b>
      </span>
      <span className="sho-doll">
        <CatAvatar look={setLook(c)} size={176} kind="full" ring={false} first />
      </span>
      <span className="sho-tell">
        <RarityChip rarity="mythic" />
        <b className="t-stroke">{c.name}</b>
        <small>
          The {SKIN_MAP[c.skin!].name} suit and {WORDS[c.accessories.length] ?? c.accessories.length} things to wear. Also one by one, with anything.
        </small>
        <Pieces c={c} />
        {mine ? (
          <span className="sh-mine">
            <CheckIcon size={16} /> Yours
          </span>
        ) : (
          <span className="sh-deal">
            <s>{full.toLocaleString('en-US')}</s>
            <PriceTag price={price} afford={s.coins >= price} />
            <em>-{Math.round(off * 100)}%</em>
          </span>
        )}
      </span>
    </button>
  );
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];

/** some things are not for sale: they are earned */
export function PassCard() {
  const push = useNav((n) => n.push);
  const clock = useSeason();
  if (clock.over) return null;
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
        <RewardArt reward={HEADLINERS.at(-1)!.reward} size={78} />
        <Sticker id={(TIERS.find((t) => t.reward.kind === 'sticker')!.reward as { id: StickerId }).id} size={52} />
      </span>
      <span className="pc-text">
        <PassLogo width={150} />
        <small>Outfits, accessories and stickers that are never for sale. Earn them for free by playing: {clock.left} left.</small>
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

/* ---------------- trying on and buying ---------------- */

/** a sticker on your own podium, as everybody on the leaderboard would see it */
function OnPodium({ id }: { id: StickerId }) {
  const podium = useGame((s) => s.podium);
  const score = useGame((s) => totalTrophies(s));
  const { full } = useMoon();
  return (
    <span className="pm-podium">
      <i className="pm-beams" aria-hidden />
      <PodiumBlock place={1} score={score} value={MOON_ON ? <MoonValue full={full} /> : undefined} stickers={[...podium.filter((p) => p.s !== id).slice(0, MAX_PLACED - 1), { s: id, x: 50, y: 50, r: -5, z: STICKER_SIZE.max }]} />
    </span>
  );
}

function isOwned(item: ShopItem, s: Save) {
  if (item.kind !== 'collection') return isMine(item, s);
  const c = SHOP_SET_MAP[item.id];
  return c.accessories.every((a) => s.ownedAccessories.includes(a)) && (!c.skin || s.ownedSkins.includes(c.skin));
}

function PurchaseModal({ offer, onClose }: { offer: Offer; onClose: () => void }) {
  const s = useMenu((x) => x);
  const [stage, setStage] = useState<'view' | 'confirm' | 'buying' | 'done'>(isOwned(offer.item, s) ? 'done' : 'view');
  const [error, setError] = useState<string | null>(null);
  const push = useNav((n) => n.push);
  const api = useRef<CatStageApi | null>(null);
  const buyRef = useRef<HTMLDivElement>(null);
  const owned = isOwned(offer.item, s);
  const short = Math.max(0, offer.price - s.coins);
  const { item, thing } = offer;
  const held = heldIn(s.flags);
  const kept = !!thing && !!held && keyOf(held) === keyOf(thing);

  const confirm = () => {
    if (stage !== 'confirm') return;
    setStage('buying');
    const r = s.buy(item, offer.price);
    if (!r.ok) {
      setError(r.reason ?? 'Purchase failed.');
      sfx('error');
      setStage('view');
      return;
    }
    if (kept) s.hold(null);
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
    if (item.kind === 'sticker') {
      // on the block right away (if there is room), and there you move it to where you want it
      const on = s.podium;
      if (on.length < MAX_PLACED && !on.some((p) => p.s === item.id)) s.setPodium([...on, { s: item.id, x: 50, y: 50, r: -5, z: 130 }]);
      sfx('open');
      onClose();
      push({ kind: 'podium' });
      return;
    }
    if (item.kind === 'accessory') s.equipAccessory(ACCESSORY_MAP[item.id].slot, item.id);
    else if (item.kind === 'style') s.setStyle(decodeStyle(offer.look.accessories?.style));
    else {
      const c = SHOP_SET_MAP[item.id];
      s.equipSkin(c.skin ?? 'original');
      for (const a of c.accessories) s.equipAccessory(ACCESSORY_MAP[a].slot, a);
    }
    sfx('equip');
    haptic('success');
    api.current?.equipBurst();
    setTimeout(onClose, 700);
  };

  const isEquipped =
    item.kind === 'accessory' ? s.equipped[ACCESSORY_MAP[item.id].slot] === item.id : item.kind === 'style' ? decodeStyle(s.equipped.style)[STYLE_MAP[item.id].kind] === STYLE_MAP[item.id].key : false;

  return (
    <Modal title={offer.name} onClose={onClose} className="purchase-modal">
      <div className="pm-stage" style={rarityVars(offer.rarity)}>
        {item.kind === 'sticker' ? (
          <OnPodium id={item.id} />
        ) : (
          <>
            <CatStage env="pedestal" look={offer.look} turntable onReady={(a) => (api.current = a)} />
            <span className="pm-try">On your own Dudley · drag to spin</span>
          </>
        )}
      </div>
      <div className="pm-info">
        <span className="pm-chips">
          <RarityChip rarity={offer.rarity} />
          {offer.kind && <i>{offer.kind}</i>}
        </span>
        <p>{offer.tagline}</p>
        {offer.pieces}
      </div>
      <div className="pm-buy" ref={buyRef}>
        {stage === 'done' || owned ? (
          <div className="pm-done">
            <span className="pm-owned">
              <CheckIcon /> {stage === 'done' && !error ? (item.kind === 'sticker' ? 'It is yours!' : 'Added to your Locker!') : 'In your Locker'}
            </span>
            {!isEquipped ? (
              <Btn variant="gold" shine icon={item.kind === 'sticker' ? <BrushIcon /> : <HangerIcon />} sound={null} onClick={equipNow}>
                {item.kind === 'sticker' ? 'STICK IT ON' : item.kind === 'collection' ? 'WEAR SET' : 'WEAR IT NOW'}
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
            <div className="pm-row">
              {thing && (
                <Btn
                  variant={kept ? 'rose' : 'cream'}
                  icon={<HeartIcon />}
                  sound={null}
                  onClick={() => {
                    sfx(kept ? 'close' : 'select');
                    s.hold(kept ? null : thing);
                  }}
                >
                  {kept ? 'Kept' : 'Keep it'}
                </Btn>
              )}
              <Btn variant="gold" shine={!short} disabled={!!short} icon={<CoinIcon />} onClick={() => setStage('confirm')}>
                {offer.fullPrice && offer.fullPrice > offer.price ? <s className="pm-was">{offer.fullPrice.toLocaleString('en-US')}</s> : null} {offer.price.toLocaleString('en-US')}
              </Btn>
            </div>
            {short > 0 && (
              <small className="pm-short">
                {short.toLocaleString('en-US')} more coins to go. {thing && (kept ? 'The shop keeps it for you.' : 'Let the shop keep it until you have enough!')}
              </small>
            )}
            {error && <small className="pm-short">{error}</small>}
          </div>
        )}
      </div>
    </Modal>
  );
}
