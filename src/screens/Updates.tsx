/** "What's new": the update log for players, newest version first. */
import { Suspense, lazy, useEffect } from 'react';
import { TAB, useNav, usePlayerLook } from '../app/nav';
import { useGame } from '../core/store';
import { SEEN_FLAG, UPDATES, type UpdateTag } from '../config/updates';
import { Btn, CatAvatar, Modal } from '../ui/components';
import { ChestPic } from '../ui/road';
import { BenArt } from '../ui/bigben';
import { CogIcon, HeartIcon, StarIcon } from '../ui/icons';
import { isThere } from '../core/bigben';
import { storyOpen } from '../core/campaign';
import { HomePic } from '../ui/home';
import { GameLogo, SleepyCloud } from '../ui/Logo';
import { getImage } from '../core/imageCache';
import { usePortrait } from '../cat/portraits';
import type { AccessoryId } from '../config/cosmetics';
import { ThingPic } from './DressingRoom';
import { HAS_BACKUP } from '../services/backup';

const BossParade = lazy(() => import('../games/dreamwars/BossParade'));
const StoryNews = lazy(() => import('../campaign/News'));
const PaintShow = lazy(() => import('../games/colorsort/PaintShow').then((m) => ({ default: m.PaintShow })));
const JumpPreview = lazy(() => import('../games/dudleyjump/JumpPreview').then((m) => ({ default: m.JumpPreview })));

/** what stands in the living room of the picture: where, how high, how big */
const HOUSE: [string, number, number, number][] = [
  ['hTvCinema', 23, 44, 96],
  ['cherryTree', 6, 26, 104],
  ['hJukebox', 80, 30, 92],
  ['plKraken', 94, 6, 70],
  ['hTunnel', 20, -4, 70],
];
/** the shop windows of the picture: levels of Fridge Dreams (from 0), the one in the middle in front */
const STREET = [156, 129, 150, 152, 154];
/** what floats around the mirror */
const AROUND: AccessoryId[] = ['pinkBow', 'chefHat', 'heartGlasses', 'rubberDuck', 'goldenKey', 'propellerCap'];
const TAGS: Record<UpdateTag, string> = { new: 'NEW', better: 'BETTER', fixed: 'FIXED' };

export function UpdatesScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const startGame = useNav((s) => s.startGame);
  const goHome = useNav((s) => s.goHome);
  const setTab = useNav((s) => s.setTab);
  const look = usePlayerLook();
  const setFlag = useGame((s) => s.setFlag);
  const latest = UPDATES[0].show;
  const to = latest?.to;
  const there = useGame((s) => isThere(s.ben));
  const nowhere = typeof to === 'object' && ((to.kind === 'backup' && !HAS_BACKUP) || (to.kind === 'clock' && !there));
  const show = nowhere ? undefined : latest;
  const lit = useGame((s) => storyOpen(s.records, s.camp));
  const asleep = usePortrait({ skin: 'original' }, 'sleep', 384);
  useEffect(() => setFlag(SEEN_FLAG), [setFlag]);

  return (
    <Modal
      title="What's new"
      onClose={pop}
      className="updates-modal"
      footer={
        show ? (
          <>
            <Btn variant="cream" sound="select" onClick={pop}>
              Close
            </Btn>
            <Btn
              variant="gold"
              block
              shine
              sound="open"
              onClick={() => {
                pop();
                if (show.to === 'home') goHome();
                else if (show.to === 'locker') setTab(TAB.locker);
                else if (show.to === 'shop') setTab(TAB.shop);
                else if (typeof show.to === 'string') startGame(show.to);
                // (until the lamp burns the lighthouse on the front page says what to do)
                else if (show.to.kind === 'campaign' && !lit) setTab(TAB.play);
                else push(show.to);
              }}
            >
              {show.button}
            </Btn>
          </>
        ) : (
          <Btn variant="gold" block shine sound="select" onClick={pop}>
            Let&apos;s play!
          </Btn>
        )
      }
    >
      {UPDATES.map((u, i) => (
        <section key={u.version} className={`upd ${i === 0 ? 'is-latest' : ''}`}>
          <header>
            <span className="upd-version">{u.version}</span>
            <span className="upd-title">
              <b>{u.title}</b>
              <small>{u.date}</small>
            </span>
          </header>
          {i === 0 && u.show?.bosses && (
            <div className="upd-show is-bosses" aria-hidden>
              <i />
              <Suspense fallback={null}>
                <BossParade />
              </Suspense>
            </div>
          )}
          {i === 0 && u.show?.story && (
            <div className="upd-show is-story" aria-hidden>
              <Suspense fallback={null}>
                <StoryNews />
              </Suspense>
            </div>
          )}
          {i === 0 && u.show?.jump && (
            <div className="upd-show is-jump" aria-hidden>
              <Suspense fallback={null}>
                <JumpPreview />
              </Suspense>
              <GameLogo game="dudleyjump" width={150} />
            </div>
          )}
          {i === 0 && u.show?.house && (
            <div className="upd-show is-house" aria-hidden>
              <i className="uh-floor" />
              {HOUSE.map(([id, x, y, size], n) => (
                <span key={id} style={{ left: `${x}%`, bottom: y, animationDelay: `${250 + n * 90}ms` }}>
                  <HomePic k={`decor|${id}`} size={size} />
                </span>
              ))}
              <CatAvatar look={{ skin: 'original' }} kind="full" size={142} ring={false} className="uh-cat" />
            </div>
          )}
          {i === 0 && u.show?.street && (
            <div className="upd-show is-street" aria-hidden>
              <i />
              {STREET.map((n, k) => (
                <img key={n} src={getImage(`level|fridgedreams:${n}`)} alt="" draggable={false} style={{ ['--k' as string]: k - 2, ['--far' as string]: Math.abs(k - 2) }} />
              ))}
            </div>
          )}
          {i === 0 && u.show?.easel && (
            <div className="upd-show is-easel" aria-hidden>
              <i />
              <Suspense fallback={null}>
                <PaintShow width={196} />
              </Suspense>
              <CatAvatar look={{ skin: 'original' }} kind="full" size={112} ring={false} className="ue-cat" />
            </div>
          )}
          {i === 0 && u.show?.mirror && (
            <div className="upd-show is-mirror" aria-hidden>
              <i className="um-glass">
                {Array.from({ length: 16 }, (_, k) => (
                  <i key={k} style={{ ['--k' as string]: k }} />
                ))}
              </i>
              {AROUND.map((id, k) => (
                <span key={id} style={{ ['--k' as string]: k }}>
                  <ThingPic id={id} />
                </span>
              ))}
              <CatAvatar look={look} kind="full" size={150} ring={false} first className="um-cat" />
            </div>
          )}
          {i === 0 && u.show?.clock && (
            <div className="upd-show is-clock" aria-hidden>
              {Array.from({ length: 9 }, (_, k) => (
                <CogIcon key={k} className="uc-cog" />
              ))}
              <BenArt at={5.4} />
              <span className="ben-zz">
                <b>z</b>
                <b>z</b>
              </span>
              {(['captainCosmo', 'original', 'rockStar', 'strawberry'] as const).map((skin) => (
                <CatAvatar key={skin} look={{ skin }} kind="full" size={74} ring={false} />
              ))}
            </div>
          )}
          {i === 0 && u.show?.note && (
            <div className="upd-show is-note" aria-hidden>
              <i />
              <CatAvatar look={{ skin: 'original' }} kind="full" size={136} ring={false} className="ut-cat" />
              <span className="ut-paper">
                <b>“Best friends”</b>
                <span>
                  <img src={getImage('good|sandwich|0')} alt="" draggable={false} />
                  <HeartIcon size={27} />
                  <img src={getImage('good|broccoli|0')} alt="" draggable={false} />
                </span>
                <small>side by side, please!</small>
                <StarIcon size={42} />
              </span>
            </div>
          )}
          {i === 0 && u.show && !u.show.story && !u.show.note && !u.show.clock && !u.show.mirror && !u.show.bosses && !u.show.house && !u.show.jump && !u.show.street && !u.show.easel && !u.show.skins.length && (
            <div className="upd-show is-dream" aria-hidden>
              {asleep && <img src={asleep} alt="" />}
              <SleepyCloud />
              <span className="bk-code">
                <span>DVDL</span>
                <span>EYZZ</span>
                <span>ZZZZ</span>
              </span>
            </div>
          )}
          {i === 0 && u.show && u.show.skins.length > 0 && (
            <div className="upd-show" aria-hidden>
              <span className={`upd-row ${u.show.skins.length < 4 ? 'is-few' : ''}`} style={{ ['--mid' as string]: (u.show.skins.length - 1) / 2, ...(u.show.size ? { ['--gap' as string]: '33%' } : {}) }}>
                {u.show.skins.map((id, n) => (
                  <span key={id} style={{ ['--n' as string]: n }}>
                    <CatAvatar look={{ skin: id, accessories: u.show!.wear }} kind="full" size={u.show!.size ?? (u.show!.skins.length < 4 ? 172 : 84)} ring={false} />
                  </span>
                ))}
              </span>
              {!u.show.wear && <ChestPic kind="big" open size={104} className="upd-chest" />}
            </div>
          )}
          <ul>
            {u.items.map((it) => (
              <li key={it.text}>
                <span className={`upd-tag t-${it.tag}`}>{TAGS[it.tag]}</span>
                <span>{it.text}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Modal>
  );
}
