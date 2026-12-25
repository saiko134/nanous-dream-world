/**
 * Dudley himself, underneath his clothes: an eye colour for each eye, the shape
 * of his pupils, his ears and his tail. Purely cosmetic, bought with coins or
 * earned.
 *
 * All of it together is one short text (`encodeStyle`), which travels along
 * with his accessories: to the leaderboard, to other houses and into the saved
 * looks. How it is drawn: src/cat/CatRig.ts.
 */
import type { Rarity } from './cosmetics';

export type StyleKind = 'eyes' | 'pupil' | 'ears' | 'tail';

export interface StyleItem {
  /** kind:key */
  id: string;
  kind: StyleKind;
  key: string;
  name: string;
  tagline: string;
  rarity: Rarity;
  /** 0: everybody has it, null: never for sale */
  price: number | null;
  /** where something that is not for sale comes from */
  from?: 'london' | 'wish';
  /** eyes: the main colour */
  hex?: string;
}

const item = (kind: StyleKind, key: string, name: string, rarity: Rarity, price: number | null, tagline: string, more: Partial<StyleItem> = {}): StyleItem => ({
  id: `${kind}:${key}`,
  kind,
  key,
  name,
  rarity,
  price,
  tagline,
  ...more,
});
const eyes = (key: string, name: string, hex: string, rarity: Rarity, price: number | null, tagline: string, from?: StyleItem['from']) =>
  item('eyes', key, name, rarity, price, tagline, { hex, from });

export const STYLE_ITEMS: StyleItem[] = [
  eyes('amber', 'Amber', '#eeb948', 'common', 0, 'The eyes he was born with.'),
  eyes('moss', 'Moss', '#8fb84a', 'common', 1500, 'A walk in the woods.'),
  eyes('sapphire', 'Sapphire', '#2f6ff0', 'common', 1500, 'Deep, blue and a bit dramatic.'),
  eyes('rose', 'Rose', '#f58ab4', 'rare', 2500, 'Sees everything in pink.'),
  eyes('frost', 'Frost', '#8fd4ff', 'rare', 2500, 'Cool, very cool.'),
  eyes('emerald', 'Emerald', '#26cf66', 'rare', 2500, 'Worth more than the sofa.'),
  eyes('violet', 'Violet', '#a06bff', 'rare', 2500, 'Straight out of a dream.'),
  eyes('silver', 'Quicksilver', '#98a2b6', 'epic', 4500, 'You can see yourself in them.'),
  eyes('ruby', 'Ruby', '#ff2f4e', 'epic', 4500, 'He is not angry. Really.'),
  eyes('lagoon', 'Lagoon', '#17c9c0', 'epic', 4500, 'Warm water, no sharks.'),
  eyes('sunset', 'Sunset', '#ff7a5a', 'epic', 4500, 'Golden hour, all day long.'),
  eyes('rainbow', 'Rainbow', '#ff8ad0', 'legendary', 9000, 'Could not choose. Did not have to.'),
  eyes('nebula', 'Nebula', '#8f7cf2', 'legendary', 9000, 'There are stars in there.'),
  eyes('lava', 'Lava', '#ff6a1f', 'legendary', 9000, 'Do not touch. Do admire.'),
  eyes('starlight', 'Starlight', '#ffd84a', 'legendary', null, 'Thirty wishes, and he remembers them all.', 'wish'),
  eyes('union', 'Red, White and Blue', '#d8182f', 'epic', null, 'Cheers with his eyes.', 'london'),
  eyes('crown', 'Crown Jewels', '#ffd76a', 'legendary', null, 'Usually kept in a tower.', 'london'),
  item('pupil', 'round', 'Round', 'common', 0, 'Big and curious.'),
  item('pupil', 'slit', 'Hunter', 'rare', 3000, 'Has spotted a toy mouse.'),
  item('pupil', 'heart', 'In Love', 'epic', 6000, 'With you. Or with dinner.'),
  item('pupil', 'star', 'Starstruck', 'epic', 6000, 'Famous last looks.'),
  item('pupil', 'spiral', 'Hypnotist', 'legendary', 12000, 'You are getting sleepy…'),
  item('ears', 'classic', 'Classic', 'common', 0, 'Two perfect triangles.'),
  item('ears', 'fold', 'Folded', 'epic', 5000, 'Soft little flaps.'),
  item('ears', 'lynx', 'Lynx', 'epic', 6500, 'With tufts, for extra hearing.'),
  item('ears', 'bat', 'Big Listener', 'epic', 6500, 'Hears a tin open three streets away.'),
  item('tail', 'classic', 'Classic', 'common', 0, 'Slim, with a mind of its own.'),
  item('tail', 'fluffy', 'Fluffy', 'rare', 4000, 'A feather duster with feelings.'),
  item('tail', 'bob', 'Bobtail', 'epic', 5000, 'Short and sweet.'),
  item('tail', 'lion', 'Little Lion', 'epic', 6500, 'The roar is still coming.'),
  item('tail', 'fox', 'Big Brush', 'legendary', 10000, 'Bigger than his ego. Almost.'),
];
export const STYLE_MAP: Record<string, StyleItem> = Object.fromEntries(STYLE_ITEMS.map((i) => [i.id, i]));
export const styleOf = (kind: StyleKind) => STYLE_ITEMS.filter((i) => i.kind === kind);
/** everybody has these */
export const isFree = (id: string) => STYLE_MAP[id]?.price === 0;
/** what counts for the collection: everything but the free ones */
export const STYLE_EXTRAS = STYLE_ITEMS.filter((i) => i.price !== 0);
export const KIND_NAME: Record<StyleKind, string> = { eyes: 'Eyes', pupil: 'Pupils', ears: 'Ears', tail: 'Tail' };

/* ---------------- all of it together ---------------- */

const FIELDS = { eyes: 'eyes', eyes2: 'eyes', pupil: 'pupil', ears: 'ears', tail: 'tail' } as const;
export type StyleField = keyof typeof FIELDS;
/** the order in which it is written down: only ever add at the end */
const ORDER: StyleField[] = ['eyes', 'eyes2', 'pupil', 'ears', 'tail'];
/** what it is when nothing was chosen (eyes: those of the outfit) */
const PLAIN: Partial<Record<StyleField, string>> = { pupil: 'round', ears: 'classic', tail: 'classic' };

/** Every field is the key of an item. Not there: as it always was. `eyes2` is the eye on the left of the picture, when it is another colour. */
export type CatStyle = Partial<Record<StyleField, string>>;

/** only what exists, and nothing that says what it would be anyway */
export function cleanStyle(raw: unknown): CatStyle {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: CatStyle = {};
  for (const f of ORDER) {
    const v = r[f];
    if (typeof v === 'string' && v !== PLAIN[f] && Object.hasOwn(STYLE_MAP, `${FIELDS[f]}:${v}`)) out[f] = v;
  }
  if (out.eyes2 && out.eyes2 === out.eyes) delete out.eyes2;
  return out;
}

/** '' when nothing is changed */
export function encodeStyle(style: CatStyle): string {
  const t = cleanStyle(style);
  return ORDER.map((f) => t[f] ?? '')
    .join('.')
    .replace(/\.+$/, '');
}
export function decodeStyle(code: unknown): CatStyle {
  if (typeof code !== 'string' || !code || code.length > 80) return {};
  const parts = code.split('.');
  return cleanStyle(Object.fromEntries(ORDER.map((f, i) => [f, parts[i]])));
}

export const ownsStyle = (owned: readonly string[], id: string) => isFree(id) || owned.includes(id);
/** without anything this player does not have */
export function ownStyle(style: CatStyle, owned: readonly string[]): CatStyle {
  const out = cleanStyle(style);
  for (const f of ORDER) if (out[f] && !ownsStyle(owned, `${FIELDS[f]}:${out[f]}`)) delete out[f];
  return out;
}
export const cleanOwnedStyle = (raw: unknown): string[] =>
  Array.from(new Set(Array.isArray(raw) ? raw : [])).filter((id): id is string => typeof id === 'string' && Object.hasOwn(STYLE_MAP, id) && !isFree(id));
