/** How far the collection is: a round button in the Locker, and the page behind it with the way to everything that is missing. */
import type { ReactNode } from 'react';
import { TAB, useNav } from '../app/nav';
import { ACCESSORIES, ACCESSORY_MAP, SKINS, type AccessorySlot } from '../config/cosmetics';
import { COLLECTABLE, collected, collectorProgress } from '../config/collector';
import { STICKERS } from '../config/stickers';
import { STYLE_EXTRAS } from '../config/style';
import { sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { GiftIcon } from '../home/icons';
import { useParcels } from './collect';
import { Modal } from './components';
import { CoinIcon, HangerIcon, StarIcon, TabShopIcon } from './icons';
import { BackIcon, BowIcon, EyeIcon, GlassesIcon, HatIcon, PawsIcon, TailIcon } from './lockerIcons';
import { EnergyIcon } from './pass';
import { ChestPic } from './road';
import { useSeason } from './useSeason';

/** a ring that fills up; it hops when presents are waiting */
export function CollectionButton({ onOpen }: { onOpen: () => void }) {
  const n = useGame(collected);
  const waiting = useParcels().length;
  return (
    <button
      className={`lk-round ${waiting ? 'is-ready' : ''}`}
      onClick={() => {
        sfx('open');
        if (waiting) useNav.getState().push({ kind: 'collect' });
        else onOpen();
      }}
      aria-label={waiting ? `${waiting} presents are waiting` : `My collection: ${n} of ${COLLECTABLE}`}
    >
      <svg className="lk-ring" viewBox="0 0 54 54" aria-hidden>
        <circle cx="27" cy="27" r="24.500" />
        <circle className="on" cx="27" cy="27" r="24.500" pathLength={100} strokeDasharray={`${(n / COLLECTABLE) * 100} 100`} />
      </svg>
      {waiting ? <GiftIcon size={32} /> : <StarIcon size={31} />}
      <small>{waiting ? 'OPEN' : `${n}/${COLLECTABLE}`}</small>
      {waiting > 0 && <em>{waiting}</em>}
    </button>
  );
}

export function CollectionSheet({ onClose }: { onClose: () => void }) {
  const { setTab, push } = useNav.getState();
  const n = useGame(collected);
  const skins = useGame((s) => s.ownedSkins.length);
  const things = useGame((s) => s.ownedAccessories);
  const stickers = useGame((s) => s.ownedStickers.length);
  const own = useGame((s) => s.ownedStyle.length);
  const { over } = useSeason();
  const p = collectorProgress(n);
  const of = (slot: AccessorySlot): [number, number] => [things.filter((id) => ACCESSORY_MAP[id].slot === slot).length, ACCESSORIES.filter((a) => a.slot === slot).length];
  const rows: [string, ReactNode, [number, number]][] = [
    ['Outfits', <HangerIcon size={30} />, [skins, SKINS.length]],
    ['Eyes and more', <EyeIcon size={30} />, [own, STYLE_EXTRAS.length]],
    ['Head', <HatIcon size={30} />, of('head')],
    ['Face', <GlassesIcon size={30} />, of('face')],
    ['Neck', <BowIcon size={30} />, of('neck')],
    ['Back', <BackIcon size={30} />, of('back')],
    ['Paws', <PawsIcon size={30} />, of('paws')],
    ['Tail', <TailIcon size={30} />, of('tail')],
    ['Stickers', <StarIcon size={30} />, [stickers, STICKERS.length]],
  ];
  const go = (f: () => void) => () => {
    sfx('open');
    onClose();
    f();
  };
  const ways: [string, string, ReactNode, () => void][] = [
    ['Shop', 'outfits and more', <TabShopIcon size={42} />, () => setTab(TAB.shop)],
    ['Dream Road', 'surprise chests', <ChestPic kind="small" size={46} />, () => push({ kind: 'road' })],
    ['Album', 'special outfits', <ChestPic kind="big" size={46} />, () => push({ kind: 'road', view: 'album' })],
  ];
  if (!over) ways.push(['Free pass', 'only this season', <EnergyIcon size={40} />, () => push({ kind: 'battlepass' })]);
  return (
    <Modal title="My collection" onClose={onClose} className="lk-sheet">
      <div className="lk-total">
        <b>
          {n}
          <small>/{COLLECTABLE}</small>
        </b>
        <span>
          <i className="lk-bar">
            <i style={{ width: `${Math.max(3, p.part * 100)}%` }} />
          </i>
          {p.next ? (
            <small>
              {p.next.at - n} more for {p.next.coins} <CoinIcon size={16} />
            </small>
          ) : (
            <small>You found everything!</small>
          )}
        </span>
      </div>
      <ul className="lk-rows">
        {rows.map(([name, icon, [have, all]]) => (
          <li key={name} className={have === all ? 'is-full' : ''}>
            {icon}
            <b>{name}</b>
            <i className="lk-bar">
              <i style={{ width: `${(have / all) * 100}%` }} />
            </i>
            <span>
              {have}/{all}
            </span>
          </li>
        ))}
      </ul>
      {n < COLLECTABLE && (
        <>
          <h3>Where to find more</h3>
          <div className="lk-ways">
            {ways.map(([name, line, icon, f]) => (
              <button key={name} onClick={go(f)}>
                {icon}
                <span>
                  <b>{name}</b>
                  <small>{line}</small>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
