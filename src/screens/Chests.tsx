/** Chests of the Dream Road that nobody opened yet: they come to you, and they cannot wait. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useNav, usePlayerLook } from '../app/nav';
import { CatStage, type CatStageApi } from '../cat/CatStage';
import { haptic, sfx } from '../core/feedback';
import { chestsToOpen, chestsWaiting } from '../core/road';
import { useGame } from '../core/store';
import { Btn, burstAt } from '../ui/components';
import { ChestPic, chestTint } from '../ui/road';

const BIG_WORDS = ['Something is moving in there…', 'He heard it rattle!', 'He has been sitting on it all day.', 'He already tried it with his paws.', 'It smells like a surprise.'];

export function ChestCall() {
  const pop = useNav((s) => s.pop);
  const push = useNav((s) => s.push);
  const onTop = useNav((s) => s.overlays[s.overlays.length - 1]?.kind === 'chests');
  const look = usePlayerLook();
  // what waited when it opened: it does not change while it slides away
  const [list] = useState(() => chestsWaiting(useGame.getState().road));
  const [many] = useState(() => chestsToOpen(useGame.getState().road));
  const [word] = useState(() => BIG_WORDS[Math.floor(Math.random() * BIG_WORDS.length)]);
  const cat = useRef<CatStageApi | null>(null);
  const first = useRef<HTMLButtonElement>(null);
  const best = list.some((c) => c.kind !== 'small') ? list.find((c) => c.kind !== 'small')! : list[0];
  useEffect(() => {
    sfx('chestHop');
    haptic('success');
    const drum = setInterval(() => {
      if (document.hidden) return;
      sfx('chestHop', { gain: 0.55 });
      haptic('light');
      burstAt(first.current, 6, 60);
    }, 2600);
    const wow = setInterval(() => cat.current?.play(Math.random() < 0.5 ? 'surprised' : 'happy'), 3900);
    return () => {
      clearInterval(drum);
      clearInterval(wow);
    };
  }, []);
  if (!best) return null;
  const open = () => {
    sfx('open');
    haptic('medium');
    pop();
    push({ kind: 'road', open: best.from });
  };
  // the best one in front, the others peep out behind it
  const pile = [best, ...list.filter((c) => c !== best)].slice(0, 3);
  return (
    <div className="full-screen cc-screen" style={{ '--glow': chestTint(best.kind).glow } as CSSProperties}>
      <span className="cc-rays is-abs" aria-hidden />
      <header>
        <h1 className="t-stroke">{many === 1 ? 'A chest for you!' : `${many} chests for you!`}</h1>
        <p>{word}</p>
      </header>
      <div className={`cc-pile n${pile.length}`}>
        {pile.map((c, i) => (
          <button key={i} ref={i ? undefined : first} className={`c${i}`} onClick={open} aria-label="Open the chest">
            <i className="cc-light" />
            <ChestPic kind={c.kind} size={i ? 128 : 206} />
          </button>
        ))}
        <span className="cc-cat">
          <CatStage env="cushion" look={look} active={onTop} onReady={(a) => (cat.current = a)} />
        </span>
      </div>
      <div className="cc-foot">
        <Btn variant="gold" size="l" shine sound={null} onClick={open}>
          {many === 1 ? 'OPEN IT!' : 'OPEN THEM!'}
        </Btn>
        <button className="cc-later" onClick={() => (sfx('close'), pop())}>
          Later
        </button>
      </div>
    </div>
  );
}
