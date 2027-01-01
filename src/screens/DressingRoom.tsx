/**
 * Dudley's dressing room. On top he sits in front of the mirror; below it one
 * row of buttons shows what he has on, and opens everything that fits there.
 * One tap puts something on. Only what is yours hangs in here.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { lookKey, useAccessoryPicture, usePortrait, type PortraitKind } from '../cat/portraits';
import type { CatLook } from '../cat/CatRig';
import { TAB, useNav, usePlayerLook } from '../app/nav';
import { sameLook, useGame } from '../core/store';
import { ACCESSORIES, ACCESSORY_MAP, ACCESSORY_SLOTS, MAX_LOOKS, RARITIES, SKINS, SKIN_MAP, SKIN_OCCUPIES, type AccessoryId, type AccessorySlot, type Rarity, type SavedLook, type SkinId } from '../config/cosmetics';
import { KIND_NAME, STYLE_MAP, decodeStyle, encodeStyle, isFree, ownsStyle, styleOf, type CatStyle, type StyleItem, type StyleKind } from '../config/style';
import { sfx, haptic } from '../core/feedback';
import { RarityChip, burstAt } from '../ui/components';
import { CheckIcon, CloseIcon, HangerIcon, HeartIcon, PlusIcon } from '../ui/icons';
import { BackIcon, BowIcon, DiceIcon, EyeIcon, GlassesIcon, HatIcon, LooksIcon, NothingIcon, PawsIcon, TailIcon } from '../ui/lockerIcons';
import { CollectionButton, CollectionSheet } from '../ui/collection';
import { SeenAll } from '../ui/SeenAll';

type Rail = 'skin' | 'self' | AccessorySlot | 'looks';
const RAILS: { id: Rail; label: string; title: string; Icon: typeof HatIcon }[] = [
  { id: 'skin', label: 'Outfit', title: 'Outfits', Icon: HangerIcon },
  { id: 'self', label: 'Dudley', title: 'Dudley himself', Icon: EyeIcon },
  { id: 'head', label: 'Head', title: 'On his head', Icon: HatIcon },
  { id: 'face', label: 'Face', title: 'On his face', Icon: GlassesIcon },
  { id: 'neck', label: 'Neck', title: 'Around his neck', Icon: BowIcon },
  { id: 'back', label: 'Back', title: 'On his back', Icon: BackIcon },
  { id: 'paws', label: 'Paws', title: 'On his paws', Icon: PawsIcon },
  { id: 'tail', label: 'Tail', title: 'On his tail', Icon: TailIcon },
  { id: 'looks', label: 'Looks', title: 'My looks', Icon: LooksIcon },
];
/** halfway through his turn, with his back to you, the clothes change */
const TURN_MS = 250;

const colours = (skin: SkinId) => ({ '--a': SKIN_MAP[skin].theme[0], '--b': SKIN_MAP[skin].theme[1] }) as CSSProperties;
const rarityVars = (r: Rarity) => ({ '--rc': RARITIES[r].color, '--rd': RARITIES[r].deep }) as CSSProperties;
/** new things first, then the rarest */
const inOrder = <T extends { id: string; rarity: Rarity }>(list: T[], fresh: string[]) =>
  [...list].sort((a, b) => Number(fresh.includes(b.id)) - Number(fresh.includes(a.id)) || RARITIES[b.rarity].order - RARITIES[a.rarity].order);

export function DressingRoom({ active, hidden }: { active: boolean; hidden: boolean }) {
  const s = useGame();
  const wearing = usePlayerLook();
  const [rail, setRail] = useState<Rail>('skin');
  const [sheet, setSheet] = useState(false);
  /** what the name plate is about: the last thing he put on */
  const [last, setLast] = useState<{ kind: 'skin'; id: SkinId } | { kind: 'acc'; id: AccessoryId } | { kind: 'style'; id: string }>({ kind: 'skin', id: s.equippedSkin });
  const api = useRef<CatStageApi | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // the clothes change while he turns around
  const [shown, setShown] = useState<CatLook>(wearing);
  const key = lookKey(wearing);
  const seen = useRef(active);
  seen.current = active;
  useEffect(() => {
    const t = setTimeout(() => setShown(wearing), seen.current ? TURN_MS : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const covered = SKIN_OCCUPIES[s.equippedSkin] ?? [];
  const plate = last.kind === 'style' ? STYLE_MAP[last.id] : last.kind === 'acc' && s.equipped[ACCESSORY_MAP[last.id].slot] === last.id ? ACCESSORY_MAP[last.id] : SKIN_MAP[s.equippedSkin];

  const twirl = () => {
    sfx('equip');
    haptic('success');
    api.current?.equipBurst();
  };
  const wearSkin = (id: SkinId) => {
    s.clearNew(id);
    setLast({ kind: 'skin', id });
    if (s.equippedSkin === id) return hello();
    s.equipSkin(id);
    twirl();
  };
  const wearThing = (id: AccessoryId) => {
    const { slot } = ACCESSORY_MAP[id];
    s.clearNew(id);
    if (s.equipped[slot] === id) return takeOff(slot);
    setLast({ kind: 'acc', id });
    s.equipAccessory(slot, id);
    if (covered.includes(slot)) {
      sfx('select');
      haptic('soft');
    } else twirl();
  };
  const restyle = (next: CatStyle, item: StyleItem) => {
    if (s.newItems.includes(item.id)) s.clearNew(item.id);
    if (encodeStyle(next) === (s.equipped.style ?? '')) return hello();
    setLast({ kind: 'style', id: item.id });
    s.setStyle(next);
    twirl();
  };
  const takeOff = (slot: AccessorySlot) => {
    if (!s.equipped[slot]) return;
    s.equipAccessory(slot, null);
    setLast({ kind: 'skin', id: s.equippedSkin });
    sfx('close');
    haptic('soft');
    api.current?.play('twitch');
  };
  const wearLook = (l: SavedLook) => {
    setLast({ kind: 'skin', id: l.skin });
    if (sameLook(l, wearing as SavedLook)) return hello();
    s.wearLook(l);
    twirl();
  };
  /** he has it on already */
  const hello = () => {
    sfx('select');
    haptic('soft');
    api.current?.cat.fx.burst('sparkle', 6);
    api.current?.play('happy');
  };
  const surprise = () => {
    const pick = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];
    let next: SavedLook = { skin: s.equippedSkin, accessories: {} };
    for (let i = 0; i < 12; i++) {
      const skin = pick(s.ownedSkins);
      const accessories: SavedLook['accessories'] = {};
      for (const slot of ACCESSORY_SLOTS) {
        const fits = s.ownedAccessories.filter((id) => ACCESSORY_MAP[id].slot === slot);
        if (fits.length && !SKIN_OCCUPIES[skin]?.includes(slot) && Math.random() < 0.62) accessories[slot] = pick(fits);
      }
      // his own eyes change along, when there are any to choose from
      const own: CatStyle = {};
      for (const kind of ['eyes', 'pupil', 'ears', 'tail'] as const) {
        const fits = s.ownedStyle.filter((id) => STYLE_MAP[id].kind === kind);
        if (fits.length && Math.random() < 0.5) own[kind] = STYLE_MAP[pick(fits)].key;
      }
      const code = encodeStyle(own);
      next = { skin, accessories: code ? { ...accessories, style: code } : accessories };
      if (!sameLook(next, wearing as SavedLook)) break;
    }
    wearLook(next);
  };

  const open = (r: Rail) => {
    if (r === rail) return;
    sfx('tab', { pitch: 1 + RAILS.findIndex((x) => x.id === r) * 0.04 });
    setRail(r);
    scroller.current?.scrollTo({ top: 0 });
  };

  const theme = SKIN_MAP[s.equippedSkin].theme;
  const fresh = (r: Rail) =>
    r === 'self' ? s.ownedStyle.some((id) => s.newItems.includes(id)) : r === 'skin' ? s.ownedSkins.some((id) => s.newItems.includes(id)) : r !== 'looks' && s.ownedAccessories.some((id) => ACCESSORY_MAP[id].slot === r && s.newItems.includes(id));

  return (
    <div className="lk-room" style={{ ...colours(s.equippedSkin), ...(hidden ? { visibility: 'hidden' } : null) }} aria-hidden={hidden || undefined}>
      <div className="lk-stage">
        <CatStage env="closet" look={shown} active={active} turntable tint={theme.join(',')} onReady={(a) => (api.current = a)} />
        <div className="lk-corner is-left">
          <CollectionButton onOpen={() => setSheet(true)} />
        </div>
        {s.ownedSkins.length + s.ownedAccessories.length + s.ownedStyle.length > 2 && (
          <div className="lk-corner is-right">
            <button className="lk-round" onClick={surprise} aria-label="Surprise me: a random outfit">
              <DiceIcon size={32} />
              <small>surprise</small>
            </button>
          </div>
        )}
        <div className="lk-plate" key={plate.id}>
          <RarityChip rarity={plate.rarity} />
          <b>{plate.name}</b>
          <small>{plate.tagline}</small>
        </div>
      </div>

      <div className="lk-panel">
        <div className="lk-rails h-scroll hidden-scroll" role="tablist" aria-label="What he is wearing" data-scroll>
          {RAILS.map(({ id, label, Icon }) => (
            <button key={id} role="tab" aria-selected={rail === id} aria-label={label} className={`lk-rail ${rail === id ? 'on' : ''}`} onClick={(e) => {
                const el = e.currentTarget;
                const row = el.parentElement!;
                row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
                open(id);
              }}>
              <span className="lk-pic">
                {id === 'skin' ? (
                  <SkinPic look={{ skin: s.equippedSkin }} />
                ) : id === 'self' ? (
                  <StylePic code={s.equipped.style ?? ''} kind="eyes" />
                ) : id !== 'looks' && s.equipped[id] ? (
                  <span className={covered.includes(id) ? 'is-covered' : undefined}>
                    <ThingPic id={s.equipped[id]} />
                  </span>
                ) : (
                  <span className={id === 'looks' ? 'lk-ghost is-real' : 'lk-ghost'}>
                    <Icon size={id === 'looks' ? 44 : 34} />
                  </span>
                )}
                {fresh(id) && <i className="lk-dot" />}
              </span>
              <small>{label}</small>
            </button>
          ))}
        </div>

        <div className="lk-scroll hidden-scroll" data-scroll ref={scroller} key={rail}>
          {rail === 'skin' ? (
            <Outfits worn={s.equippedSkin} onWear={wearSkin} onMore={() => setSheet(true)} />
          ) : rail === 'self' ? (
            <Himself code={s.equipped.style ?? ''} onChange={restyle} />
          ) : rail === 'looks' ? (
            <Looks onWear={wearLook} />
          ) : (
            <Things
              slot={rail}
              coveredBy={covered.includes(rail) ? SKIN_MAP[s.equippedSkin].name : null}
              onWear={wearThing}
              onNone={() => takeOff(rail)}
              onMore={() => setSheet(true)}
              onOutfit={() => open('skin')}
            />
          )}
        </div>
      </div>
      {sheet && <CollectionSheet onClose={() => setSheet(false)} />}
    </div>
  );
}

/* ---------------- the pictures ---------------- */

function SkinPic({ look, first }: { look: CatLook; first?: boolean }) {
  const url = usePortrait(look, 'full', 256, first);
  return url ? <img className="is-cat" src={url} alt="" draggable={false} /> : <i className="lk-wait" />;
}
export function ThingPic({ id }: { id: AccessoryId }) {
  const url = useAccessoryPicture(id);
  return url ? <img src={url} alt="" draggable={false} /> : <i className="lk-wait" />;
}

/** Dudley without clothes, with these eyes, ears and tail */
export function StylePic({ code, kind }: { code: string; kind: PortraitKind }) {
  const url = usePortrait({ skin: 'original', accessories: code ? { style: code } : {} }, kind, 256);
  return url ? <img className="is-cat" src={url} alt="" draggable={false} /> : <i className="lk-wait" />;
}
/** from where each part looks its best */
export const STYLE_VIEW: Record<StyleKind, PortraitKind> = { eyes: 'eyes', pupil: 'eyes', ears: 'head', tail: 'tail' };

/* ---------------- what hangs on the rail ---------------- */

/** (the first one of a page also has the button that clears every NEW at once) */
function Head({ children, n, of, note, first = true }: { children: ReactNode; n?: number; of?: number; note?: string; first?: boolean }) {
  return (
    <div className="lk-head">
      <h3>{children}</h3>
      {of !== undefined && (
        <span className="lk-count" aria-label={`${n} of ${of}`}>
          <b>{n}</b>/{of}
        </span>
      )}
      {note && <small>{note}</small>}
      {first && <SeenAll />}
    </div>
  );
}

function Card({
  name,
  rarity,
  worn,
  isNew,
  thing,
  style,
  onClick,
  children,
}: {
  name: string;
  rarity: Rarity;
  worn: boolean;
  isNew?: boolean;
  thing?: boolean;
  style?: CSSProperties;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button className={`lk-card rar-${rarity} ${thing ? 'is-thing' : ''} ${worn ? 'on' : ''}`} style={{ ...rarityVars(rarity), ...style }} onClick={onClick} aria-pressed={worn}>
      <span className="lk-art">{children}</span>
      <span className="lk-name">{name}</span>
      {worn && (
        <span className="lk-worn">
          <CheckIcon size={17} />
        </span>
      )}
      {isNew && <span className="it-new">NEW</span>}
    </button>
  );
}

const More = ({ onClick }: { onClick: () => void }) => (
  <button
    className="lk-card is-more"
    onClick={() => {
      sfx('open');
      onClick();
    }}
  >
    <span className="lk-art">
      <PlusIcon size={40} />
    </span>
    <span className="lk-name">Find more</span>
  </button>
);

function Outfits({ worn, onWear, onMore }: { worn: SkinId; onWear: (id: SkinId) => void; onMore: () => void }) {
  const owned = useGame((s) => s.ownedSkins);
  const newItems = useGame((s) => s.newItems);
  // (the order is made once: nothing jumps away under your finger)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(
    () =>
      inOrder(
        SKINS.filter((d) => owned.includes(d.id)),
        useGame.getState().newItems,
      ),
    [owned],
  );
  return (
    <>
      <Head n={list.length} of={SKINS.length}>
        Outfits
      </Head>
      <div className="lk-grid">
        {list.map((d) => (
          <Card key={d.id} name={d.name} rarity={d.rarity} worn={worn === d.id} isNew={newItems.includes(d.id)} style={colours(d.id)} onClick={() => onWear(d.id)}>
            <SkinPic look={{ skin: d.id }} />
          </Card>
        ))}
        {list.length < SKINS.length && <More onClick={onMore} />}
      </div>
    </>
  );
}

type Side = 'both' | 'left' | 'right';
const PARTS: StyleKind[] = ['eyes', 'pupil', 'ears', 'tail'];

/** his own eyes (two of the same, or each its own colour), pupils, ears and tail */
function Himself({ code, onChange }: { code: string; onChange: (next: CatStyle, item: StyleItem) => void }) {
  const owned = useGame((s) => s.ownedStyle);
  const newItems = useGame((s) => s.newItems);
  const { setTab } = useNav.getState();
  const [side, setSide] = useState<Side>('both');
  const now = decodeStyle(code);
  // the key of an item: what he has on this place (amber is what he was born with)
  const right = now.eyes ?? 'amber';
  const left = now.eyes2 ?? right;
  const worn = (d: StyleItem) => {
    if (d.kind === 'eyes') return side === 'both' ? left === d.key && right === d.key : (side === 'left' ? left : right) === d.key;
    return (now[d.kind] ?? (d.kind === 'pupil' ? 'round' : 'classic')) === d.key;
  };
  const put = (d: StyleItem) => {
    if (d.kind !== 'eyes') return onChange({ ...now, [d.kind]: d.key }, d);
    if (side === 'both') return onChange({ ...now, eyes: d.key === 'amber' ? undefined : d.key, eyes2: undefined }, d);
    onChange(side === 'left' ? { ...now, eyes: right, eyes2: d.key } : { ...now, eyes: d.key, eyes2: left }, d);
  };
  return (
    <>
      {PARTS.map((kind) => {
        const all = styleOf(kind);
        const list = all.filter((d) => ownsStyle(owned, d.id));
        return (
          <section key={kind} className="lk-part">
            <Head n={list.length} of={all.length} first={kind === PARTS[0]}>
              {KIND_NAME[kind]}
            </Head>
            {kind === 'eyes' && list.length > 1 && (
              <div className="lk-sides" role="tablist" aria-label="Which eye">
                {(['left', 'both', 'right'] as const).map((x) => (
                  <button key={x} role="tab" aria-selected={side === x} className={side === x ? 'on' : ''} onClick={() => (sfx('tab'), setSide(x))}>
                    {x === 'both' ? 'Both eyes' : x === 'left' ? 'Left eye' : 'Right eye'}
                  </button>
                ))}
              </div>
            )}
            <div className="lk-grid">
              {list.map((d) => (
                <Card key={d.id} name={d.name} rarity={d.rarity} worn={worn(d)} isNew={newItems.includes(d.id)} thing onClick={() => put(d)}>
                  <StylePic code={isFree(d.id) && d.kind !== 'eyes' ? '' : encodeStyle({ [kind]: d.key })} kind={STYLE_VIEW[kind]} />
                </Card>
              ))}
              {list.length < all.length && <More onClick={() => setTab(TAB.shop)} />}
            </div>
          </section>
        );
      })}
    </>
  );
}

function Things({
  slot,
  coveredBy,
  onWear,
  onNone,
  onMore,
  onOutfit,
}: {
  slot: AccessorySlot;
  coveredBy: string | null;
  onWear: (id: AccessoryId) => void;
  onNone: () => void;
  onMore: () => void;
  onOutfit: () => void;
}) {
  const owned = useGame((s) => s.ownedAccessories);
  const newItems = useGame((s) => s.newItems);
  const worn = useGame((s) => s.equipped[slot]);
  const total = ACCESSORIES.filter((d) => d.slot === slot).length;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(
    () =>
      inOrder(
        ACCESSORIES.filter((d) => d.slot === slot && owned.includes(d.id)),
        useGame.getState().newItems,
      ),
    [owned, slot],
  );
  const { title, Icon } = RAILS.find((r) => r.id === slot)!;
  return (
    <>
      <Head n={list.length} of={total}>
        {title}
      </Head>
      {coveredBy && list.length > 0 && (
        <button className="lk-note" onClick={onOutfit}>
          <span>
            <b>{coveredBy} covers this spot.</b> What you pick shows up with another outfit.
          </span>
          <em>Outfits</em>
        </button>
      )}
      <div className="lk-grid">
        {list.length > 0 ? (
          <button className={`lk-card is-none ${worn ? '' : 'on'}`} onClick={onNone} aria-pressed={!worn}>
            <span className="lk-art">
              <NothingIcon size={46} />
            </span>
            <span className="lk-name">Nothing</span>
            {!worn && (
              <span className="lk-worn">
                <CheckIcon size={17} />
              </span>
            )}
          </button>
        ) : (
          <div className="lk-empty">
            <Icon size={56} />
            <p>
              <b>Nothing here yet</b>
              There are {total} of these to find for Dudley.
            </p>
          </div>
        )}
        {list.map((d) => (
          <Card key={d.id} name={d.name} rarity={d.rarity} worn={worn === d.id} isNew={newItems.includes(d.id)} thing onClick={() => onWear(d.id)}>
            <ThingPic id={d.id} />
          </Card>
        ))}
        {list.length < total && <More onClick={onMore} />}
      </div>
    </>
  );
}

function Looks({ onWear }: { onWear: (l: SavedLook) => void }) {
  const looks = useGame((s) => s.looks);
  const saveLook = useGame((s) => s.saveLook);
  const dropLook = useGame((s) => s.dropLook);
  const now = usePlayerLook() as SavedLook;
  const kept = looks.some((l) => sameLook(l, now));
  const full = looks.length >= MAX_LOOKS;
  return (
    <>
      <Head n={looks.length} of={MAX_LOOKS}>
        My looks
      </Head>
      <div className="lk-grid">
        <button
          className={`lk-card is-save ${kept || full ? 'is-done' : ''}`}
          disabled={kept || full}
          onClick={(e) => {
            if (!saveLook()) return;
            sfx('unlock');
            haptic('success');
            burstAt(e.currentTarget, 16, 80);
          }}
        >
          <span className="lk-art">{kept ? <CheckIcon size={38} /> : <HeartIcon size={46} />}</span>
          <span className="lk-name">{kept ? 'Saved' : full ? 'All full' : 'Save this look'}</span>
        </button>
        {looks.map((l) => {
          const on = sameLook(l, now);
          return (
            <div key={lookKey(l)} className="lk-slot">
              <Card name={SKIN_MAP[l.skin].name} rarity={SKIN_MAP[l.skin].rarity} worn={on} style={colours(l.skin)} onClick={() => onWear(l)}>
                <SkinPic look={l} />
              </Card>
              {/* only the one he is wearing can go: no accidents */}
              {on && (
                <button
                  className="lk-drop"
                  aria-label="Remove this look"
                  onClick={() => {
                    sfx('close');
                    haptic('soft');
                    dropLook(l);
                  }}
                >
                  <CloseIcon size={15} />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {!looks.length && <p className="lk-tip">Dress him up, save it here, and put the whole outfit on again with one tap.</p>}
    </>
  );
}
