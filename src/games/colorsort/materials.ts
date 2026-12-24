/** What can be in the tubes. Every filling behaves like sand, like pearls or like syrup, and only looks different. */
export type Kind = 'sand' | 'pearl' | 'syrup';
export type Material = Kind | 'glitter' | 'candy' | 'fizz' | 'donut' | 'wool' | 'glow' | 'jewel';

export const KIND: Record<Material, Kind> = {
  sand: 'sand',
  pearl: 'pearl',
  syrup: 'syrup',
  glitter: 'sand',
  candy: 'pearl',
  fizz: 'syrup',
  donut: 'pearl',
  wool: 'pearl',
  glow: 'syrup',
  jewel: 'pearl',
};
/** for the level sheet */
export const STUFF: Record<Material, string> = {
  sand: 'fine sand',
  pearl: 'shiny pearls',
  syrup: 'sweet syrup',
  glitter: 'magic glitter',
  candy: 'swirly candy',
  fizz: 'fizzy lemonade',
  donut: 'little doughnuts',
  wool: 'balls of wool',
  glow: 'lantern light',
  jewel: 'sparkling jewels',
};
