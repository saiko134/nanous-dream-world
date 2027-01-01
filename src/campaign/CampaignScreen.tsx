/** "Als eerste thuis": the quilt, the missions and the logbook, all on one stage. */
import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNav } from '../app/nav';
import { waitingPatches } from '../core/campaign';
import { haptic, sfx } from '../core/feedback';
import { setPlaying } from '../core/idle';
import { useGame } from '../core/store';
import { audio } from '../core/audio/engine';
import { Btn } from '../ui/components';
import { BulbIcon, MusicIcon, PauseIcon, PlayIcon, SoundIcon } from '../ui/icons';
import '../styles/campaign.css';
import { playAnim } from './animations';
import { ANIMS, CHAPTERS, MISSIONS } from './data';
import { ArcadeLayer, Finger, useArcade } from './run/arcade';
import { Director, missionOf, useUi } from './director';
import { DonePage, PatchDone } from './Done';
import { KindArt, MothArt, SPEAKERS } from './look';
import { Logbook } from './Logbook';
import { planOf } from './plans';
import { QuiltMap } from './QuiltMap';
import type { Line } from './types';

export type CampView = { at: 'map'; nr?: number } | { at: 'play'; nr: number } | { at: 'book' } | { at: 'anim'; nr: number } | { at: 'patch'; nr: number } | { at: 'back' };
const AWAY = 3 * 86_400_000;

export default function CampaignScreen({ go }: { go?: boolean }) {
  const pop = useNav((s) => s.pop);
  const [view, setView] = useState<CampView>(() => {
    const c = useGame.getState().camp;
    if (!go || c.done >= MISSIONS.length || waitingPatches(c).length) return { at: 'map' };
    return c.done && Date.now() - c.at > AWAY ? { at: 'back' } : { at: 'play', nr: c.done + 1 };
  });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    setPlaying(true);
    return () => {
      setPlaying(false);
      audio.setTheme('hub');
    };
  }, []);
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { __camp: setView });
  }, []);
  useEffect(() => {
    if (view.at === 'map' || view.at === 'book' || view.at === 'back') audio.setTheme('lullaby');
  }, [view.at]);
  // a finished patch comes before anything else
  const patch = useGame((s) => waitingPatches(s.camp)[0]);
  const play = (nr: number) => {
    setTurn((t) => t + 1);
    setView({ at: 'play', nr });
  };
  const home = useCallback((nr?: number) => setView({ at: 'map', nr }), []);

  return (
    <div className="camp">
      {view.at === 'map' && <QuiltMap key="map" nr={view.nr} onPlay={play} onBook={() => setView({ at: 'book' })} onClose={pop} onPatch={patch ? () => setView({ at: 'patch', nr: patch }) : undefined} />}
      {view.at === 'back' && <Back onPlay={play} onMap={() => home()} />}
      {view.at === 'book' && <Logbook onClose={() => home()} onAnim={(nr) => setView({ at: 'anim', nr })} />}
      {view.at === 'patch' && <PatchDone nr={view.nr} onNext={() => home()} />}
      {(view.at === 'play' || view.at === 'anim') && (
        <StageView
          key={`${view.at}-${view.nr}-${turn}`}
          nr={view.nr}
          only={view.at === 'anim'}
          onHome={() => (view.at === 'anim' ? setView({ at: 'book' }) : home(view.nr))}
          onAgain={() => play(view.nr)}
          onNext={() => {
            const w = waitingPatches(useGame.getState().camp)[0];
            if (w) return setView({ at: 'patch', nr: w });
            if (view.nr < MISSIONS.length) play(view.nr + 1);
            else home();
          }}
          onNight={pop}
        />
      )}
    </div>
  );
}

/** somebody who has been away for a few days reads first what was written down last */
function Back({ onPlay, onMap }: { onPlay(nr: number): void; onMap(): void }) {
  const done = useGame((s) => s.camp.done);
  const m = MISSIONS[done];
  return (
    <div className="cd">
      <h1 className="pd-h">Waar waren we?</h1>
      <div className="cd-page is-back">
        <span className="cd-day">Het logboek</span>
        {MISSIONS.slice(Math.max(0, done - 3), done).map((x, i) => (
          <p key={x.nr} className="lg-line" style={{ animation: `fade-a .6s ${0.3 + i * 0.7}s both` }}>
            <i>{x.nr}</i>
            <span>{x.log}</span>
          </p>
        ))}
      </div>
      <div className="cd-btns is-on">
        <Btn block size="l" shine icon={<PlayIcon size={22} />} sound="select" onClick={() => onPlay(done + 1)}>
          Verder
        </Btn>
        <span className="cd-next">
          Missie {m.nr} · {m.name}
        </span>
        <button className="cs-link" onClick={() => { sfx('tap'); onMap(); }}>
          Naar de deken
        </button>
      </div>
    </div>
  );
}

/* ---------------- the stage with everything in front of it ---------------- */

function StageView({ nr, only, onHome, onAgain, onNext, onNight }: { nr: number; only: boolean; onHome(): void; onAgain(): void; onNext(): void; onNight(): void }) {
  const host = useRef<HTMLDivElement>(null);
  const dir = useRef<Director | null>(null);
  const phase = useUi((s) => s.phase);
  const grip = useUi((s) => s.grip);
  const pause = useUi((s) => s.pause);
  const home = useRef(onHome);
  home.current = onHome;

  useLayoutEffect(() => {
    const d = new Director(host.current!);
    dir.current = d;
    if (import.meta.env.DEV) Object.assign(window, { __dir: d, __ui: useUi });
    if (only) {
      const a = ANIMS.find((x) => x.nr === nr)!;
      void d.animation(a, playAnim).then(() => home.current());
    } else {
      const m = missionOf(nr);
      void d.run(m, planOf(m), { anims: playAnim });
    }
    return () => {
      dir.current = null;
      d.dispose();
    };
  }, [nr, only]);
  useEffect(() => {
    if (dir.current) dir.current.d.paused = pause;
  }, [pause]);

  const touch = (kind: 'down' | 'move' | 'up') => (e: React.PointerEvent) => {
    const s = useUi.getState();
    if (s.phase !== 'play' || s.pause) return;
    if (kind === 'down') e.currentTarget.setPointerCapture(e.pointerId);
    dir.current?.hands[kind]?.(e.clientX, e.clientY);
  };
  return (
    <div className={`camp-stage is-${phase}`}>
      <div className="camp-host" ref={host} />
      <Frame />
      <div className="camp-touch" onPointerDown={touch('down')} onPointerMove={touch('move')} onPointerUp={touch('up')} onPointerCancel={touch('up')} />
      <GameLayer />
      <Title />
      {phase === 'talk' && <div className="camp-tap" onPointerDown={() => dir.current?.tap()} />}
      <Talk />
      {phase === 'anim' && !grip && <AnimLayer onSkip={() => dir.current?.skipAnim()} />}
      {phase === 'play' && <Hud />}
      {(phase === 'talk' || phase === 'title') && (
        <button className="camp-pause" aria-label="Pauze" onClick={() => { sfx('tap'); useUi.setState({ pause: true }); }}>
          <PauseIcon size={22} />
        </button>
      )}
      <Grip onSkip={() => dir.current?.skipAnim()} />
      <Dark />
      {phase === 'done' && <DonePage onNext={onNext} onHome={onHome} onNight={onNight} />}
      <Offer onPick={(k) => (k === 'skip' ? dir.current?.skipIt() : dir.current?.accept(k === 'help'))} />
      <Pause onHome={onHome} onAgain={onAgain} />
    </div>
  );
}

/** what was long ago has the ragged edge of an old page, the dream a mist, tonight only the dark */
function Frame() {
  const m = useUi((s) => s.m);
  const phase = useUi((s) => s.phase);
  if (!m || phase === 'anim') return null;
  return <i className={`camp-frame is-${m.when}`} aria-hidden />;
}
const Dark = () => {
  const dark = useUi((s) => s.dark);
  return <i className={`camp-dark ${dark ? 'is-on' : ''}`} aria-hidden />;
};
function GameLayer() {
  const game = useUi((s) => s.game);
  const phase = useUi((s) => s.phase);
  return game && phase === 'play' ? <div className="camp-game">{game}</div> : null;
}

const WHEN = { now: 'Nu', then: 'Toen', dream: 'Een droom' };
function Title() {
  const m = useUi((s) => s.m);
  const phase = useUi((s) => s.phase);
  if (!m || phase !== 'title') return null;
  const ch = CHAPTERS[m.ch - 1];
  return (
    <div className={`camp-title is-${m.when}`} style={{ ['--c' as string]: ch.color }}>
      <span className="ct-when">{WHEN[m.when]}</span>
      <b className="ct-nr">{m.nr}</b>
      <h1>{m.name}</h1>
      <span className="ct-ch">{ch.name}</span>
    </div>
  );
}

/* ---------------- words ---------------- */

/** the words come one after the other, as if somebody is saying them */
function Words({ text, full }: { text: string; full: boolean }) {
  let n = 0;
  return (
    <>
      {text.split(' ').map((w, i) => {
        const at = n;
        n += w.length + 1;
        return (
          <span key={i} style={full ? undefined : { animation: `cb-word .22s ${at * 0.027}s both` }}>
            {w}{' '}
          </span>
        );
      })}
    </>
  );
}
function Talk() {
  const line = useUi((s) => s.line);
  const full = useUi((s) => s.full);
  const quiet = useUi((s) => s.phase === 'anim');
  const n = line?.n;
  useEffect(() => {
    if (!line || full) return;
    const t = setTimeout(() => useUi.getState().line?.n === n && useUi.setState({ full: true }), line.text.length * 27 + 260);
    return () => clearTimeout(t);
  }, [n, line, full]);
  if (!line) return null;
  return (
    <div key={line.n} className={`cb ${styleOf(line)}`} style={{ ['--c' as string]: SPEAKERS[line.who] ?? '#6b5a8a', ['--x' as string]: `${Math.round(line.x * 100)}%` }}>
      {name(line) && <b>{name(line)}</b>}
      <p>
        <Words text={line.text} full={full} />
      </p>
      {!quiet && full && <i className="cb-more" />}
    </div>
  );
}
const styleOf = (l: Line) => (!l.who ? 'is-seen' : l.who === 'De Stilte' ? 'is-stil' : l.who === 'Dudley vertelt' ? 'is-told' : l.who === 'Logboek' || l.who.startsWith('Briefje') ? 'is-paper' : '');
const name = (l: Line) => (l.who === 'De Stilte' ? '' : l.who === 'Stem' ? '…' : l.who === 'Dudley vertelt' ? 'Dudley' : l.who);

function Hud() {
  const m = useUi((s) => s.m)!;
  const have = useUi((s) => s.have);
  const of = useUi((s) => s.of);
  const aside = useUi((s) => s.aside);
  const hint = useUi((s) => s.hint);
  const tip = useUi((s) => s.tip);
  const own = useUi((s) => s.own);
  const begun = useArcade((s) => !s.ready && !s.result);
  if (own)
    return (
      <>
        <ArcadeLayer />
        <div className="ch is-own">
          <button className="ch-btn" aria-label="Pauze" onClick={() => { sfx('tap'); useUi.setState({ pause: true }); }}>
            <PauseIcon size={22} />
          </button>
          {hint && begun && (
            <button className="ch-btn ar-lamp" aria-label="Hint" onClick={() => { sfx('hint'); hint(); }}>
              <BulbIcon size={24} />
            </button>
          )}
          {aside && (
            <div key={aside.n} className={`ch-aside ${styleOf(aside)}`} style={{ ['--c' as string]: SPEAKERS[aside.who] ?? '#6b5a8a' }}>
              {name(aside) && <b>{name(aside)}</b>}
              <span>{aside.text}</span>
            </div>
          )}
        </div>
      </>
    );
  return (
    <div className="ch">
      <div className="ch-row">
        <button className="ch-btn" aria-label="Pauze" onClick={() => { sfx('tap'); useUi.setState({ pause: true }); }}>
          <PauseIcon size={22} />
        </button>
        <div className="ch-task">
          <KindArt kind={m.kind} size={26} />
          <span>{m.task}</span>
        </div>
        <button className={`ch-btn ${hint ? '' : 'is-off'}`} aria-label="Hint" disabled={!hint} onClick={() => { sfx('hint'); haptic('light'); hint?.(); }}>
          <BulbIcon size={25} lit={!!hint} />
        </button>
      </div>
      {of > 0 && of <= 12 && (
        <div className="ch-dots" aria-label={`${have} van ${of}`}>
          {Array.from({ length: of }, (_, i) => (
            <i key={i} className={i < have ? 'is-on' : ''} />
          ))}
        </div>
      )}
      {of > 12 && (
        <div className="ch-count">
          <i style={{ width: `${(have / of) * 100}%` }} />
          <b>
            {have} / {of}
          </b>
        </div>
      )}
      {tip && <div className="ch-tip" key={tip}>{tip}</div>}
      {aside && (
        <div key={aside.n} className={`ch-aside ${styleOf(aside)}`} style={{ ['--c' as string]: SPEAKERS[aside.who] ?? '#6b5a8a' }}>
          {name(aside) && <b>{name(aside)}</b>}
          <span>{aside.text}</span>
        </div>
      )}
    </div>
  );
}

/** the finger that holds on, the white of the storm and the name of the story */
function Grip({ onSkip }: { onSkip(): void }) {
  const grip = useUi((s) => s.grip);
  const held = useUi((s) => s.gripped);
  const white = useUi((s) => s.white);
  const card = useUi((s) => s.card);
  const seen = useGame((s) => s.camp.seen.includes(1));
  const [at, setAt] = useState<[number, number] | null>(null);
  const put = (on: boolean) => (e: ReactPointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (on) haptic('medium');
    setAt(on ? [e.clientX - r.left, e.clientY - r.top] : null);
    useUi.setState({ gripped: on });
  };
  return (
    <>
      <div className="camp-white" style={{ opacity: white }} />
      {grip && (
        <div className="grip" onPointerDown={put(true)} onPointerUp={put(false)} onPointerCancel={put(false)}>
          {at && <i style={{ left: at[0], top: at[1] }} />}
          {!held && (
            <div className="grip-ask">
              <Finger how="hold" />
              <b>{grip}</b>
            </div>
          )}
          {seen && (
            <button className="ca-skip" onPointerDown={(e) => e.stopPropagation()} onClick={onSkip}>
              Overslaan
            </button>
          )}
        </div>
      )}
      {card && (
        <div className="camp-card">
          <b>{card}</b>
        </div>
      )}
    </>
  );
}

function AnimLayer({ onSkip }: { onSkip(): void }) {
  const [hold, setHold] = useState(false);
  const t = useRef(0);
  const stop = () => {
    clearTimeout(t.current);
    setHold(false);
  };
  return (
    <div
      className="camp-anim"
      onPointerDown={() => {
        setHold(true);
        t.current = window.setTimeout(() => {
          haptic('light');
          onSkip();
        }, 900);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
    >
      <span className={`ca-skip ${hold ? 'is-held' : ''}`}>
        <i />
        Houd vast om over te slaan
      </span>
    </div>
  );
}

/* ---------------- sheets ---------------- */

function Offer({ onPick }: { onPick(k: 'help' | 'skip' | 'no'): void }) {
  const on = useUi((s) => s.offer);
  if (!on) return null;
  return (
    <div className="camp-sheet">
      <div className="cs-card">
        <MothArt size={104} />
        <p>
          <b>Bobijn</b>Zal ik even helpen, meneer?
        </p>
        <Btn block size="l" onClick={() => onPick('help')}>
          Graag
        </Btn>
        <Btn block variant="lav" onClick={() => onPick('no')}>
          Ik kan het zelf
        </Btn>
        <button className="cs-link" onClick={() => onPick('skip')}>
          Sla deze over. Dat mag gewoon.
        </button>
      </div>
    </div>
  );
}
function Pause({ onHome, onAgain }: { onHome(): void; onAgain(): void }) {
  const on = useUi((s) => s.pause && !s.offer);
  const m = useUi((s) => s.m);
  const music = useGame((s) => s.settings.music);
  const sound = useGame((s) => s.settings.sfx);
  const set = useGame((s) => s.setSetting);
  if (!on) return null;
  const go = (f?: () => void) => () => {
    useUi.setState({ pause: false });
    f?.();
  };
  return (
    <div className="camp-sheet">
      <div className="cs-card">
        <h2>Even pauze</h2>
        {m && (
          <p className="cs-small">
            Missie {m.nr} · {m.name}
          </p>
        )}
        <Btn block size="l" onClick={go()}>
          Verder
        </Btn>
        <Btn block variant="lav" onClick={go(onAgain)}>
          Opnieuw beginnen
        </Btn>
        <Btn block variant="lav" onClick={go(onHome)}>
          Naar de deken
        </Btn>
        <div className="cs-row">
          <button className="ch-btn" aria-label={music ? 'Muziek uit' : 'Muziek aan'} onClick={() => set('music', !music)}>
            <MusicIcon size={26} off={!music} />
          </button>
          <button className="ch-btn" aria-label={sound ? 'Geluid uit' : 'Geluid aan'} onClick={() => set('sfx', !sound)}>
            <SoundIcon size={26} off={!sound} />
          </button>
        </div>
      </div>
    </div>
  );
}
