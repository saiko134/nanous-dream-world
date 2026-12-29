/**
 * Dudley's notes: in fifty fridges a note hangs on the door with one thing he
 * would love, on top of getting everything in. Six kinds, each about things you
 * can point at. A note is always read off a packing that really exists, so it
 * can be done every time; missing it never stops the level.
 *
 * No drawing in here: the same rules serve the game, the hint and the
 * automatic players that chose the notes (tests/tune/notes.tune.ts).
 */
import { GOODS, cellsOf, type GoodId } from './goods';
import type { FridgeLevel, Spot } from './logic';
import { NOTE_ROWS, type NoteKind } from './noteList';

export type { NoteKind };

export interface Note {
  kind: NoteKind;
  /** the things it is about (none for a nap) */
  things: number[];
  /** shelf, nap: where */
  bay: number;
  /** nap: the left one of the two columns his cushion lies in */
  x: number;
}

/** how wide his cushion is, in cells */
export const CUSHION = 2;

/** todo: not there yet. fine: good, as long as it stays that way. broken: not like this. done: it came true. */
export type Mood = 'todo' | 'fine' | 'broken' | 'done';
export interface NoteState {
  mood: Mood;
  /** for every thing of the note: does it stand the way he likes it? */
  parts: boolean[];
}

type Spots = readonly (Spot | null)[];
const cellsAt = (l: FridgeLevel, i: number, s: Spot) => cellsOf(l.things[i].good, s.turned).cells.map(([x, y]) => [s.x + x, s.y + y] as const);
/** cells of a that touch cells of b when they move one step */
const touches = (l: FridgeLevel, spots: Spots, a: number, b: number, dx: number, dy: number) => {
  const [p, q] = [spots[a], spots[b]];
  if (!p || !q || p.bay !== q.bay) return false;
  const other = cellsAt(l, b, q);
  return cellsAt(l, a, p).some(([x, y]) => other.some(([u, v]) => u === x + dx && v === y + dy));
};
/** side by side on the same shelf */
export const isBeside = (l: FridgeLevel, spots: Spots, a: number, b: number) => touches(l, spots, a, b, 1, 0) || touches(l, spots, a, b, -1, 0);
/** a stands right on b */
export const standsOn = (l: FridgeLevel, spots: Spots, a: number, b: number) => touches(l, spots, a, b, 0, -1);
/** what lies on his cushion (or above it, where his ears go) */
export const onCushion = (l: FridgeLevel, n: Note, spots: Spots) => spots.flatMap((s, i) => (s && s.bay === n.bay && cellsAt(l, i, s).some(([x]) => x >= n.x && x < n.x + CUSHION) ? [i] : []));

/** How does his note look, with everything where it stands now? */
export function noteState(l: FridgeLevel, spots: Spots, n: Note | null = l.note): NoteState {
  if (!n) return { mood: 'todo', parts: [] };
  const all = spots.every(Boolean);
  const { things: t } = n;
  const mood = (parts: boolean[], bad: boolean, open: Mood = 'todo'): NoteState => ({ parts, mood: bad ? 'broken' : all && parts.every(Boolean) ? 'done' : open });
  switch (n.kind) {
    case 'nap':
      return mood([], onCushion(l, n, spots).length > 0, 'fine');
    case 'bare': {
      const heavy = t.map((k) => spots.some((s, i) => !!s && i !== k && standsOn(l, spots, i, k)));
      const parts = t.map((k, q) => !!spots[k] && !heavy[q]);
      return mood(parts, heavy.some(Boolean), parts.every(Boolean) ? 'fine' : 'todo');
    }
    case 'friends': {
      const ok = isBeside(l, spots, t[0], t[1]);
      return mood([ok, ok], !ok && !!spots[t[0]] && !!spots[t[1]], ok ? 'fine' : 'todo');
    }
    case 'tower': {
      const ok = standsOn(l, spots, t[0], t[1]);
      return mood([ok, ok || (!!spots[t[1]] && !spots[t[0]])], !ok && !!spots[t[0]], ok ? 'fine' : 'todo');
    }
    case 'shelf': {
      const parts = t.map((i) => spots[i]?.bay === n.bay);
      return mood(parts, t.some((i, k) => !!spots[i] && !parts[k]), parts.every(Boolean) ? 'fine' : 'todo');
    }
    case 'fight': {
      const shares = (i: number) => t.some((k) => k !== i && spots[k]?.bay === spots[i]!.bay);
      const parts = t.map((i) => !!spots[i] && !shares(i));
      return mood(parts, t.some((i) => !!spots[i] && shares(i)), parts.every(Boolean) ? 'fine' : 'todo');
    }
  }
}
/** would this earn the star, if it was the last thing? */
export const noteHolds = (l: FridgeLevel, spots: Spots, n: Note | null = l.note) => !!n && noteState(l, spots, n).mood === 'done';

/* ---------------- what it says ---------------- */

export const nameOf = (g: GoodId) => GOODS[g].name;

export interface NoteText {
  /** the story, a few words */
  title: string;
  /** what to do, in one sentence. **Bold** parts are the things and the places. */
  text: string;
  /** the same in a few words: always in sight while you play */
  short: string;
  /** what is wrong, the moment it goes wrong */
  oops: string;
  /** and what he says when it came true */
  hooray: string;
}
export function noteText(l: FridgeLevel, n: Note): NoteText {
  const [a, b, c] = n.things.map((i) => nameOf(l.things[i].good));
  switch (n.kind) {
    case 'friends':
      return { title: 'Best friends', text: `Put the **${a}** and the **${b}** side by side.`, short: `${a} next to ${b}`, oops: 'They want to stand side by side!', hooray: 'Best friends, side by side!' };
    case 'shelf':
      return { title: 'My golden shelf', text: `Put the **${a}**${c ? `, the **${b}** and the **${c}**` : ` and the **${b}**`} on the **golden shelf**.`, short: 'On the golden shelf', oops: 'Not on that shelf!', hooray: 'My golden shelf is so pretty!' };
    case 'nap':
      return { title: 'Nap time', text: 'Keep **my cushion** free. I want to sleep there!', short: 'Keep my cushion free', oops: 'Hey, that is my cushion!', hooray: 'Shhh… Dudley is asleep.' };
    case 'tower':
      return { title: 'Up, up, up!', text: `Put the **${a}** on top of the **${b}**.`, short: `${a} on top of ${b}`, oops: `It has to stand on the ${b}!`, hooray: 'What a tower!' };
    case 'bare':
      return { title: 'Do not squash them!', text: `Nothing may stand on top of the **${a}** or the **${b}**.`, short: 'Nothing on top of them', oops: 'Oh no, it gets squashed!', hooray: 'Not a single dent!' };
    case 'fight':
      return { title: 'They had a fight', text: `Put the **${a}**, the **${b}** and the **${c}** on three different shelves.`, short: 'Three different shelves', oops: 'Not on the same shelf!', hooray: 'Peace and quiet at last!' };
  }
}

/** The note of a level, read off the packing it was made from. */
export function noteOf(l: Omit<FridgeLevel, 'note'>, nap: { bay: number; x: number } | null): Note | null {
  if (nap) return { kind: 'nap', things: [], ...nap };
  const row = NOTE_ROWS.get(l.index);
  if (!row) return null;
  const [, kind, ...goods] = row;
  const things = goods.map((g) => l.things.findIndex((t) => t.good === g));
  if (things.some((i) => i < 0)) return null;
  return { kind, things, bay: kind === 'shelf' ? l.solution[things[0]].bay : -1, x: 0 };
}
