/**
 * Which levels have a note of Dudley, and about what. Chosen by automatic
 * players (tests/tune/notes.tune.ts). Only the list: the map reads it too, and
 * that has no need for all the groceries.
 */
import type { GoodId } from './goods';

export type NoteKind = 'friends' | 'shelf' | 'nap' | 'tower' | 'bare' | 'fight';

export const NOTE_LIST: readonly (readonly [level: number, kind: NoteKind, ...things: GoodId[]])[] = [
  [5, 'friends', 'sandwich', 'broccoli'], [7, 'shelf', 'book', 'mantelClock'], [12, 'nap'], [17, 'tower', 'muffin', 'jamTrio'],
  [24, 'bare', 'blockSteps', 'puzzle'],
  [28, 'fight', 'shrimp', 'fish', 'melon'], [34, 'friends', 'radio', 'bookStairs'], [36, 'shelf', 'eggs', 'bottle', 'berries'], [45, 'nap'],
  [48, 'tower', 'pumpkin', 'kiwis'],
  [54, 'shelf', 'frozenPizza', 'fishFingers', 'dumplings'], [59, 'fight', 'cutlery', 'espresso', 'plates'],
  [64, 'friends', 'potPyramid', 'clayPots'], [66, 'shelf', 'boardgame', 'trophyCup', 'recordPlayer'], [73, 'nap'],
  [79, 'tower', 'icedCoffee', 'pickles'], [81, 'shelf', 'potatoes', 'soup', 'chocolate'], [86, 'tower', 'sushi', 'bento'],
  [95, 'friends', 'teapot', 'smoothie'], [96, 'shelf', 'tieBox', 'boots', 'flowers'],
  [103, 'nap'], [108, 'tower', 'hairdryer', 'bathMat'], [113, 'bare', 'cutlery', 'teaTowels'], [118, 'tower', 'bread', 'sandwich'],
  [122, 'friends', 'snowCastle', 'frozenFruit'],
  [126, 'shelf', 'vase', 'blanket'], [132, 'nap'], [140, 'tower', 'pot', 'pizza'], [145, 'shelf', 'candy', 'cookieJar', 'rice'],
  [149, 'tower', 'toastie', 'bowls'],
  [155, 'friends', 'orchid', 'potSteps'], [157, 'shelf', 'jewelChest', 'ringBox', 'giftS'], [161, 'nap'], [170, 'tower', 'chicken', 'shrimp'],
  [174, 'bare', 'dessert', 'pizza'],
  [177, 'fight', 'sponge', 'towelStack', 'towelStairs'], [184, 'friends', 'kettle', 'mitt'], [186, 'shelf', 'tin', 'canPyramid', 'oil'], [193, 'nap'],
  [199, 'tower', 'gelato', 'icepops'],
  [203, 'friends', 'chocolate', 'cake'], [208, 'shelf', 'suitcase', 'handbag', 'tieBox'], [211, 'friends', 'paperRoll', 'candle'],
  [216, 'shelf', 'snackBag', 'catTunnel', 'yarn'], [224, 'nap'],
  [227, 'tower', 'perfume', 'hairspray'], [235, 'friends', 'toyCastle', 'truck'], [239, 'fight', 'jelly', 'castleCake', 'smoothie'],
  [243, 'friends', 'globe', 'jackBox'], [247, 'shelf', 'jarStairs', 'utensils'],
];

export const NOTE_ROWS = new Map(NOTE_LIST.map((n) => [n[0] - 1, n]));
/** the levels (counted from 0) with a note on the door */
export const NOTE_LEVELS: readonly number[] = [...NOTE_ROWS.keys()];
export const noteKind = (index: number): NoteKind | null => NOTE_ROWS.get(index)?.[1] ?? null;
