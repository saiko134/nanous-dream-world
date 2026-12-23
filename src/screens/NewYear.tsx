/** The last evening of the year, in the snow behind Duddley's house: you light the fireworks yourself. */
import { useEffect, useRef, useState } from 'react';
import '../styles/newyear.css';
import { useNav, usePlayerLook } from '../app/nav';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { SKIN_OCCUPIES } from '../config/cosmetics';
import { FINALE_AT, FINALE_COINS, HAT, HAT_YEAR, eveFlag, newYear, partyNow } from '../config/newyear';
import { haptic, sfx } from '../core/feedback';
import { useGame } from '../core/store';
import { formatNumber } from '../core/util';
import { FireShow } from '../newyear/show';
import { Btn, CatAvatar, Modal, coinShower } from '../ui/components';
import { confetti } from '../ui/confetti';
import { BackIcon, CoinIcon, HangerIcon } from '../ui/icons';

const two = (n: number) => String(n).padStart(2, '0');
/** how long until midnight: 3 days, or 04:12:33 */
export function untilText(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
}

export function NewYearScreen() {
  const pop = useNav((s) => s.pop);
  const onTop = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'newyear');
  const own = usePlayerLook();
  const hasHat = useGame((s) => s.ownedAccessories.includes(HAT));
  const [ny] = useState(() => newYear());
  const [left, setLeft] = useState(() => ny.midnight - partyNow());
  const [n, setN] = useState(0);
  const [on, setOn] = useState(false);
  const [say, setSay] = useState<{ text: string; id: number } | null>(null);
  const [wish, setWish] = useState(false);
  const [prize, setPrize] = useState(false);
  const [gift, setGift] = useState(() => ny.eve && ny.year === HAT_YEAR && !useGame.getState().flags[eveFlag(ny.year)]);
  const box = useRef<HTMLDivElement>(null);
  const fire = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const cat = useRef<CatStageApi | null>(null);
  const show = useRef<FireShow | null>(null);

  useEffect(() => {
    const cheer = { at: 0 };
    const s = new FireShow(fire.current!, back.current!, ny.eve, {
      boom(x, y, color, big) {
        const el = light.current;
        if (el) {
          el.style.setProperty('--c', color);
          el.animate([{ opacity: big ? 0.85 : 0.4 }, { opacity: 0 }], { duration: big ? 900 : 480, easing: 'ease-out' });
        }
        const c = cat.current?.cat;
        if (!c) return;
        const r = box.current!.getBoundingClientRect();
        c.lookAt(c.root.position.clone().set((x / r.width - 0.5) * 5, 3.4 - (y / r.height) * 2, 3));
        const now = performance.now();
        if (big && now - cheer.at > 2600) {
          cheer.at = now;
          cat.current?.play((['happy', 'victory', 'tap', 'happy'] as const)[Math.floor(Math.random() * 4)]);
        }
      },
      lit: (k) => setN(k),
      wait() {
        setSay({ text: ny.nights > 0 ? `Not yet! ${ny.nights === 1 ? 'Tomorrow evening' : `${ny.nights} more nights`}` : 'The show is over. See you next year!', id: Date.now() });
        cat.current?.play('nod');
      },
      finale(v) {
        setOn(v);
        if (v) return;
        setN(0);
        if (!useGame.getState().claimFinale(ny.year)) return;
        setPrize(true);
        sfx('purchase');
        coinShower(box.current, 22, 0.55);
      },
    });
    show.current = s;
    if (import.meta.env.DEV) Object.assign(window, { __fire: s });
    const fit = () => s.resize(box.current!.clientWidth, box.current!.clientHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box.current!);
    return () => {
      ro.disconnect();
      s.dispose();
    };
  }, [ny]);
  useEffect(() => {
    if (show.current) show.current.paused = !onTop;
  }, [onTop]);

  // the clock
  const rung = useRef(left <= 0);
  useEffect(() => {
    if (!ny.eve && !ny.soon) return;
    let last = Math.ceil((ny.midnight - partyNow()) / 1000);
    const t = setInterval(() => {
      const ms = ny.midnight - partyNow();
      const s = Math.ceil(ms / 1000);
      if (s === last) return;
      last = s;
      setLeft(ms);
      if (s > 0 && s <= 10) {
        sfx('lastTick', { pitch: 1 + (10 - s) * 0.035 });
        haptic('medium');
      }
      if (s <= 0 && !rung.current) {
        rung.current = true;
        sfx('midnight');
        setGift(false);
        setWish(true);
        haptic('success');
        confetti(120, ['#ffd36e', '#ff8fc4', '#ffffff', '#b79bff']);
        cat.current?.play('victory');
        show.current?.finale(ny.year);
        setTimeout(() => setWish(false), 9500);
      }
    }, 100);
    return () => clearInterval(t);
  }, [ny]);

  const at = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const sec = Math.ceil(left / 1000);
  const last = ny.eve && sec > 0 && sec <= 10;
  const full = n >= FINALE_AT;
  // his own clothes, with the hat of tonight on top when there is room for it
  const fits = !SKIN_OCCUPIES[own.skin]?.includes('head');
  const look = hasHat && fits ? { ...own, accessories: { ...own.accessories, head: HAT } } : own;
  return (
    <div className="full-screen ny-screen">
      <div className="ny-box is-abs" ref={box}>
        <canvas ref={back} className="ny-back" />
        <div className="ny-light" ref={light} />
        <div className="ny-cat">
          <CatStage env="cushion" look={look} active={onTop} tapToReact={false} onReady={(a) => (cat.current = a)} />
          {say && (
            <span className="ny-say" key={say.id} onAnimationEnd={() => setSay(null)}>
              {say.text}
            </span>
          )}
        </div>
        <canvas
          ref={fire}
          className="ny-fire"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            show.current?.down(...at(e));
          }}
          onPointerMove={(e) => show.current?.move(...at(e))}
          onPointerUp={() => show.current?.up()}
          onPointerCancel={() => show.current?.up()}
        />
      </div>
      <header className="screen-head ny-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" />
        <div className="ny-clock">
          {ny.nights > 0 && !ny.eve ? (
            <>
              <small>Fireworks in</small>
              <b>
                {ny.nights} {ny.nights === 1 ? 'night' : 'nights'}
              </b>
            </>
          ) : left > 0 && ny.eve ? (
            <>
              <small>{ny.year} begins in</small>
              <b>{untilText(left)}</b>
            </>
          ) : (
            <>
              <small>Happy new year!</small>
              <b>{ny.year}</b>
            </>
          )}
        </div>
      </header>
      {ny.eve && (
        <div className={`ny-meter is-abs ${full && !on ? 'is-full' : ''} ${on ? 'is-on' : ''}`}>
          {full && !on ? (
            <Btn variant="gold" size="l" shine sound="select" onClick={() => show.current?.finale(ny.year)}>
              GRAND FINALE
            </Btn>
          ) : on ? null : (
            <>
              <span>
                <i style={{ width: `${Math.max(5, (n / FINALE_AT) * 100)}%` }} />
              </span>
              <small>{n ? `Grand finale: ${n}/${FINALE_AT}` : 'Touch a rocket to light it, or tap the sky'}</small>
            </>
          )}
        </div>
      )}
      {!ny.eve && ny.nights > 0 && (
        <div className="ny-soon is-abs">
          <CatAvatar look={{ skin: 'original', accessories: { head: HAT } }} size={74} kind="head" ring={false} first />
          <span>
            <b>Come by on 31 December</b>
            <small>Light the fireworks yourself. Whoever plays that day gets the Midnight Party Hat, and it never comes back.</small>
          </span>
        </div>
      )}
      {last && (
        <b className="ny-count is-abs" key={sec}>
          {sec}
        </b>
      )}
      {wish && (
        <div className="ny-wish is-abs">
          <span>Happy New Year!</span>
        </div>
      )}
      {prize && (
        <div className="ny-prize is-abs" onAnimationEnd={() => setPrize(false)}>
          <CoinIcon size={30} /> +{formatNumber(FINALE_COINS)}
          <small>for the best show of the year</small>
        </div>
      )}
      {gift && (
        <HatGift
          onClose={() => {
            useGame.getState().setFlag(eveFlag(ny.year));
            setGift(false);
          }}
        />
      )}
    </div>
  );
}

function HatGift({ onClose }: { onClose: () => void }) {
  const own = usePlayerLook();
  const fits = !SKIN_OCCUPIES[own.skin]?.includes('head');
  useEffect(() => {
    const t = setTimeout(() => {
      sfx('unlock');
      haptic('success');
      confetti(60, ['#ffd36e', '#ff8fc4', '#b79bff', '#ffffff']);
    }, 420);
    return () => clearTimeout(t);
  }, []);
  return (
    <Modal onClose={onClose} title="New Year's Eve!">
      <div className="ny-gift">
        <span className="ny-hat">
          <i className="ps-halo" />
          <CatAvatar look={fits ? { ...own, accessories: { ...own.accessories, head: HAT } } : { skin: 'original', accessories: { head: HAT } }} size={196} kind="full" ring={false} first />
        </span>
        <b>The Midnight Party Hat is yours</b>
        <p>Only for who plays tonight. It will never come back, so take good care of it!</p>
        <div className="ny-acts">
          {fits && (
            <Btn
              variant="mint"
              icon={<HangerIcon />}
              sound={null}
              onClick={() => {
                sfx('equip');
                useGame.getState().equipAccessory('head', HAT);
                useGame.getState().clearNew(HAT);
                onClose();
              }}
            >
              WEAR IT
            </Btn>
          )}
          <Btn variant="gold" shine sound="open" onClick={onClose}>
            TO THE FIREWORKS
          </Btn>
        </div>
      </div>
    </Modal>
  );
}
