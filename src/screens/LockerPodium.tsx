/** The podium in the Locker: just as the leaderboard shows it, big, with all your stickers below. */
import { useNav, usePlayerLook } from '../app/nav';
import { RARITIES } from '../config/cosmetics';
import { STICKERS, STICKER_MAP } from '../config/stickers';
import { sfx } from '../core/feedback';
import { totalTrophies, useGame } from '../core/store';
import { Btn, CatAvatar } from '../ui/components';
import { BrushIcon } from '../ui/icons';
import { EnergyIcon } from '../ui/pass';
import { PodiumBlock } from '../ui/PodiumBlock';
import { MoonValue } from '../ui/moon';
import { useMoon } from '../core/moon';
import { MOON_ON } from '../config/seasons';
import { ChestPic } from '../ui/road';
import { SeenAll } from '../ui/SeenAll';
import { Sticker } from '../ui/stickers';
import { useSeason } from '../ui/useSeason';

export function LockerPodium() {
  const push = useNav((n) => n.push);
  const look = usePlayerLook();
  const name = useGame((s) => s.profile?.name ?? '');
  const score = useGame((s) => totalTrophies(s));
  const { full } = useMoon();
  const podium = useGame((s) => s.podium);
  const owned = useGame((s) => s.ownedStickers);
  const newItems = useGame((s) => s.newItems);
  const { over } = useSeason();
  const edit = () => {
    sfx('open');
    push({ kind: 'podium' });
  };
  return (
    <div className="lk-podium">
      <i className="lk-beams" aria-hidden />
      <button className="lk-pod" onClick={edit} aria-label="Decorate my podium">
        <span className="podium-cat">
          <CatAvatar look={look} kind="full" size={190} ring={false} first />
        </span>
        <span className="podium-name">
          <b>{name}</b>
        </span>
        <PodiumBlock place={1} score={score} value={MOON_ON ? <MoonValue full={full} /> : undefined} stickers={podium}>
          {!podium.length && owned.length > 0 && <span className="lk-invite">Tap to decorate</span>}
        </PodiumBlock>
      </button>
      <div className="lk-panel lk-tray">
        <div className="lk-head">
          <h3>My stickers</h3>
          <span className="lk-count">
            <b>{owned.length}</b>/{STICKERS.length}
          </span>
          <SeenAll />
          {owned.length > 0 && (
            <Btn variant="gold" size="s" shine icon={<BrushIcon />} sound="open" onClick={() => push({ kind: 'podium' })}>
              DECORATE
            </Btn>
          )}
        </div>
        {owned.length ? (
          <div className="lk-stickers hidden-scroll" data-scroll>
            {[...owned].reverse().map((id) => {
              const c = RARITIES[STICKER_MAP[id].rarity];
              return (
                <button key={id} style={{ ['--rc' as string]: c.color, ['--rd' as string]: c.deep }} onClick={edit} aria-label={STICKER_MAP[id].name}>
                  <Sticker id={id} size={52} />
                  {newItems.includes(id) && <span className="it-new">NEW</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="lk-nosticker">
            <span className="pe-ghosts">
              <Sticker id="portal" size={50} />
              <Sticker id="kaboom" size={50} />
              <Sticker id="badFish" size={50} />
            </span>
            <p>Stickers make this block yours. Everybody on the leaderboard sees it!</p>
            <span className="lk-two">
              {!over && (
                <Btn variant="mint" size="s" icon={<EnergyIcon size={22} />} sound="open" onClick={() => push({ kind: 'battlepass' })}>
                  Free pass
                </Btn>
              )}
              <Btn variant="gold" size="s" icon={<ChestPic kind="big" size={28} />} sound="open" onClick={() => push({ kind: 'road' })}>
                Dream Road
              </Btn>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
