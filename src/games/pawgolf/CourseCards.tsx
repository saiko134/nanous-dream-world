/** The courses of one world on the level map: a picture of every place you go to. */
import { levelId, levelName } from '../../config/games';
import { goalsOf } from '../../core/goals';
import { isLevelUnlocked, useGame } from '../../core/store';
import { sfx } from '../../core/feedback';
import { usePlayerLook } from '../../app/nav';
import { CatAvatar } from '../../ui/components';
import { LockIcon, StarIcon } from '../../ui/icons';
import { coursePic } from './pics';
import './cards.css';

export function CourseCards({ from, n, next, onOpen }: { from: number; n: number; next: number; onOpen: (level: number) => void }) {
  const records = useGame((s) => s.records);
  const flags = useGame((s) => s.flags);
  const look = usePlayerLook();
  return (
    <div className="pg-grid">
      {Array.from({ length: n }, (_, k) => {
        const i = from + k;
        const open = isLevelUnlocked({ records }, 'pawgolf', i);
        const goals = goalsOf({ records, flags }, 'pawgolf', i);
        const here = i === next && !records[levelId('pawgolf', i)]?.completed;
        return (
          <button
            key={i}
            data-level={i}
            className={`pg-card ${here ? 'next' : ''} ${open ? '' : 'is-locked'}`}
            onClick={() => {
              sfx(open ? 'open' : 'error');
              onOpen(i);
            }}
          >
            <span className="pg-pic">
              <img src={coursePic(i)} alt="" draggable={false} loading="lazy" decoding="async" />
              {!open && (
                <i className="pg-lock">
                  <LockIcon size={34} />
                </i>
              )}
            </span>
            <span className="pg-no">{i + 1}</span>
            {here && (
              <span className="pg-you" aria-hidden>
                <CatAvatar look={look} size={42} />
              </span>
            )}
            <b>{levelName('pawgolf', i)}</b>
            <span className="pg-stars">
              {goals.map((g) => (
                <StarIcon key={g.kind} size={23} empty={!g.got} style={g.got ? undefined : { opacity: 0.22 }} />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** under the last world: this is not the end */
export const MoreCourses = () => (
  <p className="pg-more">
    <b>More courses are on their way</b>
    <span>Dudley tests every single hole himself.</span>
  </p>
);
