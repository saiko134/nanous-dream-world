/** The door to the story for the rest of the game (src/campaign/visits.tsx). It is loaded when somebody has come that far. */
import { lazy, Suspense } from 'react';
import { useGame } from '../core/store';

export const storyVisits = () => import('../campaign/visits');
const Whisper = lazy(() => storyVisits().then((m) => ({ default: ({ seed }: { seed: number }) => (m.isEvening() ? <m.Whisper seed={seed} /> : null) })));

/** two kittens who whisper in a finished room, after the first patch of the quilt */
export function RoomVisit({ seed }: { seed: number }) {
  const on = useGame((s) => s.camp.prizes.includes(1));
  return on ? (
    <Suspense fallback={null}>
      <Whisper seed={seed} />
    </Suspense>
  ) : null;
}
