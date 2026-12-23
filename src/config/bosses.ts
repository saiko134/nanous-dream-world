/** The six bosses of Dream Wars; the house knows them too, as cuddly toys. */
export type BossKind = 'vacuum' | 'cucumber' | 'moon' | 'woof' | 'kraken' | 'duck';
export const BOSSES: BossKind[] = ['vacuum', 'cucumber', 'moon', 'woof', 'kraken', 'duck'];
export const BOSS_NAMES: Record<BossKind, string> = {
  vacuum: 'The Vacuumizer',
  cucumber: 'Cucumber Commander',
  moon: 'Grumpy Moon',
  woof: 'Captain Woof',
  kraken: 'The Knit Kraken',
  duck: 'Admiral Quack',
};
