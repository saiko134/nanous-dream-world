/**
 * Fridge Dreams: which filling every level uses. All of them can be packed; these
 * were picked by letting simulated players try them (tests/fridgePlayer.ts), so
 * that careless stacking hardly ever works and the levels get harder one by one.
 */
export const VARIANTS: readonly number[] = [
  5, 8, 0, 5, 10, 12, 7, 4, 13, 6, 8, 13, 11, 1, 4, 9, 4, 5, 3, 11, 10, 12, 9, 1, 10,
  9, 2, 5, 5, 10, 2, 8, 8, 10, 13, 13, 12, 2, 2, 7, 1, 6, 9, 0, 8, 0, 7, 1, 13, 5,
  11, 10, 6, 7, 7, 3, 5, 9, 3, 10, 7, 2, 3, 1, 7, 0, 2, 6, 4, 7, 4, 13, 4, 11, 0,
  13, 13, 11, 1, 5, 8, 12, 9, 3, 7, 1, 7, 5, 11, 13, 9, 13, 6, 2, 13, 3, 7, 9, 9, 1,
  0, 4, 5, 9, 6, 0, 13, 9, 11, 1, 4, 5, 7, 9, 0, 13, 13, 1, 8, 10, 8, 13, 7, 4, 11,
];
