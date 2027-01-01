/** Two games that were there already, played inside the story: pouring paint and furnishing a room. */
import { useEffect, useRef, useState } from 'react';
import '../styles/games.css';
import { SortGame } from '../games/colorsort/engine';
import { sortLevel, type SortLevel } from '../games/colorsort/levels';
import { DreamRoomGame, type DRSnapshot } from '../games/dreamrooms/engine';
import { wallArt } from '../games/dreamrooms/roomScene';
import type { Material } from '../games/colorsort/materials';
import { useGame } from '../core/store';
import { RestartIcon, TubeIcon, UndoIcon } from '../ui/icons';
import { bot } from './bot';
import { useUi } from './director';
import { roomOf } from './rooms';

const hold = (set: (p: boolean) => void) => useUi.subscribe((s, was) => s.pause !== was.pause && set(s.pause));

/** a mix of the other game that is known to come out, in the colours of the story */
export function paintLevel(index: number, colors: number[], material: Material): SortLevel {
  const l = sortLevel(index);
  const to = new Map(l.set.map((c, i) => [c, colors[i]]));
  return { ...l, material, set: colors, tubes: l.tubes.map((t) => ({ ...t, units: t.units.map((c) => to.get(c)!) })) };
}

export function PaintGame({ level, world, onTube, onDone }: { level: SortLevel; world: number; onTube(n: number): void; onDone(): void }) {
  const host = useRef<HTMLDivElement>(null);
  const game = useRef<SortGame | null>(null);
  const cb = useRef({ onTube, onDone });
  cb.current = { onTube, onDone };
  const [try_, setTry] = useState(0);
  const [can, setCan] = useState({ undo: false, tube: true, moved: false, stuck: false });
  useEffect(() => {
    const el = host.current!;
    const g = new SortGame(el, level, world, null, useGame.getState().settings.symbols, false, {
      onSave: () => {},
      onTube: () => {},
      onAskTube: () => g.addTube(),
      onCat: () => {},
      onWish: () => {},
      onComplete: () => cb.current.onDone(),
    });
    game.current = g;
    const see = () => {
      const s = g.getSnapshot();
      setCan({ undo: s.canUndo, tube: !s.extra, moved: s.moves > 0, stuck: !!s.stuck });
      cb.current.onTube(s.finished);
    };
    const off = g.subscribe(see);
    see();
    const size = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      const wide = Math.min(W - 20, 620);
      const top = H < 640 ? 118 : 150;
      const foot = 92;
      g.setLayout(W, H, { x: (W - wide) / 2, y: top, w: wide, h: H - foot - top }, H - foot + 12);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const un = hold((p) => g.setPaused(p));
    useUi.setState({
      hint: () => {
        if (!g.hint()) return;
        useUi.setState({ tip: 'Dit liep vast. We beginnen opnieuw' });
        setTry((n) => n + 1);
      },
    });
    if (import.meta.env.DEV) {
      let n = 0;
      bot(() => {
        if (n++ % 6 === 0 && g.getSnapshot().phase === 'play') g.devSolve(1);
        return { do: 'wait' };
      });
    }
    return () => {
      off();
      un();
      ro.disconnect();
      bot(null);
      useUi.setState({ hint: null });
      g.dispose();
    };
  }, [level, world, try_]);
  return (
    <div className="ov-own">
      <div className="cs-stage" ref={host} />
      <div className="ov-tools">
        <button className={can.undo ? '' : 'is-off'} disabled={!can.undo} onClick={() => game.current?.undo()}>
          <UndoIcon size={24} />
          Terug
        </button>
        <button className={can.moved ? (can.stuck ? 'is-call' : '') : 'is-off'} disabled={!can.moved} onClick={() => setTry((n) => n + 1)}>
          <RestartIcon size={24} />
          Opnieuw
        </button>
        <button className={can.tube ? (can.stuck ? 'is-call' : '') : 'is-off'} disabled={!can.tube} onClick={() => game.current?.addTube()}>
          <TubeIcon size={24} />
          Extra pot
        </button>
      </div>
    </div>
  );
}

export function RoomGame({ nr, onPlace, onDone }: { nr: number; onPlace(n: number): void; onDone(): void }) {
  const host = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLButtonElement>(null);
  const [snap, setSnap] = useState<DRSnapshot | null>(null);
  const game = useRef<DreamRoomGame | null>(null);
  const cb = useRef({ onPlace, onDone });
  cb.current = { onPlace, onDone };
  useEffect(() => {
    const el = host.current!;
    const g = new DreamRoomGame(el, roomOf(nr), { skin: 'original' }, wallArt, null, { onSave: () => {}, onComplete: () => cb.current.onDone() }, 0, false);
    game.current = g;
    const see = () => {
      const s = g.getSnapshot();
      setSnap(s);
      cb.current.onPlace(s.placed);
    };
    const off = g.subscribe(see);
    see();
    const size = () => {
      const r = el.getBoundingClientRect();
      const b = box.current!.getBoundingClientRect();
      g.setLayout({ top: r.height < 640 ? 122 : 158, bottom: r.bottom - b.top - 14, left: 10, right: 10 }, { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height });
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const un = hold((p) => g.setPaused(p));
    useUi.setState({ hint: () => void g.hint() });
    if (import.meta.env.DEV) {
      Object.assign(window, { __dr: g });
      let n = 0;
      bot(() => {
        const s = g.getSnapshot();
        const r = el.getBoundingClientRect();
        const b = box.current!.getBoundingClientRect();
        if (s.phase !== 'play' || n++ % 8) return { do: 'wait' };
        for (const a of g.devAir()) {
          const t = a.mode === 'air' ? g.devTarget(a.uid) : null;
          if (t) return { do: 'drag', x: r.left + a.x, y: r.top + a.y, tx: r.left + t.x, ty: r.top + t.y };
        }
        return s.boxState !== 'none' ? { do: 'tap', x: b.left + b.width / 2, y: b.top + b.height * 0.6 } : { do: 'wait' };
      });
    }
    return () => {
      off();
      un();
      ro.disconnect();
      bot(null);
      useUi.setState({ hint: null });
      g.dispose();
    };
  }, [nr]);
  const shut = !snap || snap.boxState === 'none' || snap.phase !== 'play';
  return (
    <div className={`ov-own ov-room is-${nr}`}>
      <div className="dr-stage" ref={host} />
      <button ref={box} className={`dr-box-hit ${shut ? 'gone' : ''}`} onPointerDown={() => game.current?.tapBox()} aria-label="Open de doos">
        {!shut && <span className="dr-box-badge">{snap.inBox + 0}</span>}
      </button>
    </div>
  );
}
