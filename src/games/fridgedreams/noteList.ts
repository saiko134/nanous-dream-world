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
  [77, 'tower', 'candy', 'pasta'], [82, 'shelf', 'hairspray', 'bubbleBath', 'soap'], [86, 'tower', 'ravioli', 'bento'],
  [95, 'friends', 'teapot', 'wine'], [99, 'shelf', 'biscuits', 'cookieJar', 'popcorn'],
  [101, 'nap'], [110, 'shelf', 'pudding', 'lemonSet', 'juice'], [111, 'friends', 'breadBasket', 'dessert'], [116, 'shelf', 'hatTower', 'hairspray', 'giftS'],
  [124, 'friends', 'scratchPost', 'feather'],
  [127, 'shelf', 'boards', 'utensils'], [135, 'nap'], [136, 'tower', 'spice', 'ovenDish'], [145, 'friends', 'jamTrio', 'cookieJar'],
  [148, 'tower', 'cola', 'cheese'],
  [151, 'friends', 'blockTower', 'crayons'], [156, 'shelf', 'truck', 'toyChest', 'robot'], [162, 'nap'], [168, 'tower', 'iceCake', 'fishFingers'],
  [174, 'fight', 'pizza', 'sushi', 'lettuce'],
  [178, 'shelf', 'wine', 'cheeseTower', 'milk'], [185, 'friends', 'lamp', 'catBookend'], [186, 'shelf', 'icedTea', 'cereal', 'baguette'], [195, 'nap'],
  [197, 'tower', 'toastie', 'biscuits'],
  [204, 'bare', 'kibble', 'blanket'], [209, 'fight', 'fish', 'sushi', 'cheese'], [211, 'friends', 'coffeeMachine', 'jarStairs'],
  [220, 'shelf', 'tieBox', 'mirror'], [222, 'nap'],
  [229, 'tower', 'treatJar', 'tinTower'], [233, 'bare', 'laundry', 'towel'], [238, 'shelf', 'jamTrio', 'dessert', 'macarons'],
  [241, 'friends', 'potSteps', 'sunflower'], [248, 'shelf', 'petSteps', 'fishSnacks', 'petBowl'],
];

export const NOTE_ROWS = new Map(NOTE_LIST.map((n) => [n[0] - 1, n]));
/** the levels (counted from 0) with a note on the door */
export const NOTE_LEVELS: readonly number[] = [...NOTE_ROWS.keys()];
export const noteKind = (index: number): NoteKind | null => NOTE_ROWS.get(index)?.[1] ?? null;
