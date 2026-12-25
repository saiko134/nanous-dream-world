/** One free turn a day on the Dream Wheel. Push it with your finger, or press the button. */
import { useEffect, useRef, useState } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { setOf } from '../config/album';
import { FURN_MAP } from '../config/furniture';
import { haptic, sfx } from '../core/feedback';
import { countIn, isFull } from '../core/road';
import { useGame } from '../core/store';
import { GOLDEN_EVERY, SLICES, canTurn, isGolden, type Turn } from '../core/wheel';
import { Btn, CountUp, burstAt, coinShower } from '../ui/components';
import { confetti } from '../ui/confetti';
import { HomePic } from '../ui/home';
import { BackIcon, CoinIcon } from '../ui/icons';
import { PieceArt } from '../ui/painting';
import { useCountdown } from '../ui/useCountdown';
import { PEGS, WheelArt } from '../ui/wheel';

const STEP = 360 / PEGS;

export function WheelScreen() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const onTop = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'wheel');
  const look = usePlayerLook();
  const wheel = useGame((s) => s.wheel);
  const road = useGame((s) => s.road);
  const free = canTurn(wheel);
  /** the wheel on show stays the one you turned, until you leave */
  const [turns] = useState(wheel.turns);
  const golden = isGolden(turns);
  const [state, setState] = useState<'ready' | 'turning' | 'won' | 'done'>(free ? 'ready' : 'done');
  const [turn, setTurn] = useState<Turn | null>(null);
  const left = useCountdown(true, state === 'done');
  const disc = useRef<HTMLDivElement>(null);
  const flap = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const cat = useRef<CatStageApi | null>(null);
  const spin = useRef({ r: 0, flap: 0, fv: 0, raf: 0, from: 0, to: 0, t0: 0, dur: 0, peg: 0, idle: true, last: 0 });
  const drag = useRef<{ a: number; r: number; v: number; t: number; moved: number } | null>(null);

  // one loop: the wheel, and the leather flap that rattles along its pegs
  useEffect(() => {
    const s = spin.current;
    const loop = (now: number) => {
      s.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - (s.last || now)) / 1000);
      s.last = now;
      const before = s.r;
      if (s.dur) {
        const u = Math.min(1, (now - s.t0) / s.dur);
        s.r = s.from + (s.to - s.from) * (1 - Math.pow(1 - u, 3.4));
        if (u >= 1) {
          s.dur = 0;
          s.r = s.to;
          landed.current();
        }
      } else if (s.idle && !drag.current) s.r += dt * 7;
      const peg = Math.floor(s.r / STEP);
      const speed = Math.abs(s.r - before) / Math.max(0.001, dt);
      if (peg !== s.peg) {
        s.peg = peg;
        if (!s.idle || drag.current) {
          s.fv = (s.r > before ? -1 : 1) * Math.min(900, 260 + speed * 1.6);
          sfx('wheelTick', { pitch: 0.8 + Math.min(0.7, speed / 900), gain: 0.5 + Math.min(0.5, speed / 500), minGap: 28 });
          if (speed < 240) haptic('light');
        }
      }
      s.fv += (-s.flap * 520 - s.fv * 16) * dt;
      s.flap = Math.max(-46, Math.min(46, s.flap + s.fv * dt));
      if (disc.current) disc.current.style.transform = `rotate(${(s.r % 360).toFixed(2)}deg)`;
      if (flap.current) flap.current.style.transform = `rotate(${s.flap.toFixed(1)}deg)`;
    };
    s.raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(s.raf);
  }, []);

  const go = (dir: 1 | -1 = 1) => {
    if (state !== 'ready') return;
    const t = useGame.getState().turnWheel();
    if (!t) return;
    const s = spin.current;
    setTurn(t);
    setState('turning');
    s.idle = false;
    s.from = s.r;
    // the arrow is at the top: turned by r, the place at -r lies underneath it
    const rest = ((((-t.at - s.r) % 360) + 360) % 360) as number;
    s.to = dir > 0 ? s.r + 360 * 6 + rest : s.r - 360 * 7 + rest;
    s.t0 = performance.now();
    s.dur = golden ? 7600 : 6400;
    sfx('whoosh');
    haptic('medium');
    cat.current?.play('surprised');
  };
  const landed = useRef<() => void>(() => undefined);
  landed.current = () => {
    if (!turn) return;
    const big = SLICES[turn.slice].kind === 'jackpot' || SLICES[turn.slice].kind === 'piece' || golden;
    sfx(big ? 'fanfare' : 'unlock');
    haptic('success');
    confetti(big ? 110 : 46, [...SLICES[turn.slice].color, '#ffffff', '#ffd36e']);
    cat.current?.play('victory');
    setTimeout(() => setState('won'), 420);
  };
  useEffect(() => {
    if (state === 'won') burstAt(card.current, 18, 120);
  }, [state]);

  const angle = (e: React.PointerEvent) => {
    const r = disc.current!.getBoundingClientRect();
    return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
  };
  const collect = () => {
    if (turn?.coins) {
      coinShower(card.current, Math.min(26, 8 + turn.coins / 40), 0.8);
      sfx('purchase');
    } else sfx('select');
    setState('done');
  };
  const piece = turn?.pieces[0];
  const page = piece ? setOf(piece) : null;
  const days = turns % GOLDEN_EVERY;
  return (
    <div className={`full-screen wh-screen is-${state} ${golden ? 'is-golden' : ''}`}>
      <span className="wh-rays is-abs" aria-hidden />
      <header className="screen-head">
        <Btn round variant="lav" icon={<BackIcon />} sound="close" onClick={pop} ariaLabel="Back" disabled={state === 'turning'} />
        <h1 className="t-stroke">{golden ? 'Golden Wheel' : 'Dream Wheel'}</h1>
        <span className="wh-gap" />
      </header>
      <div className="wh-days" aria-label={golden ? 'The golden turn: everything is double' : `${GOLDEN_EVERY - 1 - days} turns until the golden one`}>
        {Array.from({ length: GOLDEN_EVERY }, (_, i) => (
          <i key={i} className={`${i < days || (i === days && state !== 'ready') ? 'on' : ''} ${i === days && state === 'ready' ? 'now' : ''} ${i === GOLDEN_EVERY - 1 ? 'gold' : ''}`}>
            {i === GOLDEN_EVERY - 1 ? '×2' : ''}
          </i>
        ))}
        <small>{golden ? 'Everything is double!' : 'Every 7th turn is a golden one'}</small>
      </div>
      <div className="wh-stand">
        <span className="wh-legs" aria-hidden />
        <div
          className="wh-disc"
          ref={disc}
          onPointerDown={(e) => {
            if (state !== 'ready') return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { a: angle(e), r: spin.current.r, v: 0, t: performance.now(), moved: 0 };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const a = angle(e);
            let step = a - d.a;
            if (step > 180) step -= 360;
            if (step < -180) step += 360;
            const now = performance.now();
            d.v = d.v * 0.6 + (step / Math.max(8, now - d.t)) * 1000 * 0.4;
            d.a = a;
            d.t = now;
            d.moved += Math.abs(step);
            spin.current.r += step;
          }}
          onPointerUp={() => {
            const d = drag.current;
            drag.current = null;
            if (d && (Math.abs(d.v) > 60 || d.moved < 2)) go(d.v < -60 ? -1 : 1);
          }}
          onPointerCancel={() => (drag.current = null)}
        >
          <WheelArt golden={golden} won={state === 'won' || (state === 'done' && turn) ? turn?.slice : null} />
        </div>
        <i className="wh-flap" ref={flap} />
      </div>
      <div className="wh-foot">
        <div className="wh-cat">
          <CatStage env="cushion" look={look} active={onTop} onReady={(a) => (cat.current = a)} />
        </div>
        {state === 'ready' && (
          <div className="wh-go">
            <small>One free turn every day</small>
            <Btn variant="gold" size="l" shine sound={null} onClick={() => go()}>
              SPIN
            </Btn>
          </div>
        )}
        {state === 'turning' && <div className="wh-go wh-hope">{golden ? 'Double, double, double…' : 'Round and round…'}</div>}
        {state === 'won' && turn && (
          <div className="wh-prize" ref={card}>
            <span className="wh-what">
              {turn.pieces.map((id) => (
                <PieceArt key={id} id={id} size={92} />
              ))}
              {turn.decor.map((id, i) => (
                <HomePic key={i} k={`decor|${id}`} size={turn.decor.length > 1 ? 66 : 88} />
              ))}
              {turn.coins > 0 && <CoinIcon size={58} />}
            </span>
            <span className="wh-text">
              {turn.coins > 0 && (
                <b>
                  +<CountUp value={turn.coins} />
                </b>
              )}
              {!turn.coins && <b>{piece ? (turn.pieces.length > 1 ? '2 new pieces!' : 'A new piece!') : turn.decor.length > 1 ? `${turn.decor.length} for his house` : FURN_MAP[turn.decor[0]].name}</b>}
              <small>
                {piece && page
                  ? isFull(road, page)
                    ? `${page.name} is complete!`
                    : `${page.name}: ${countIn(road, page)} of ${page.pictures.length}`
                  : turn.decor.length
                    ? "For Dudley's house"
                    : SLICES[turn.slice].kind === 'jackpot'
                      ? 'JACKPOT!'
                      : 'coins for you'}
              </small>
            </span>
            {piece && page ? (
              <Btn
                variant="mint"
                sound="open"
                onClick={() => {
                  setState('done');
                  push({ kind: 'road', page: page.id });
                }}
              >
                SEE IT
              </Btn>
            ) : (
              <Btn variant="mint" shine sound={null} onClick={collect}>
                COLLECT
              </Btn>
            )}
          </div>
        )}
        {state === 'done' && (
          <div className="wh-go">
            <small>The next turn in</small>
            <b className="wh-left">{left}</b>
          </div>
        )}
      </div>
    </div>
  );
}
