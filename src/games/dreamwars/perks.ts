/** After every boss Duddley finds three presents in the wreck; the one you pick stays for the whole flight. */
import type { SpriteName } from './sheet';

export type Perk = 'claws' | 'paws' | 'heart' | 'clock' | 'lucky' | 'purr' | 'chick' | 'bubble' | 'nine' | 'fishy' | 'comets';
export interface PerkCard {
  id: Perk;
  name: string;
  text: string;
  /** how often you can take it in one flight */
  max: number;
  icon: SpriteName;
  tint: string;
}
export const PERKS: PerkCard[] = [
  { id: 'claws', name: 'Sharp Claws', text: 'Every star hits 22% harder', max: 6, icon: 'dPower', tint: '#ff9a5c' },
  { id: 'paws', name: 'Fast Paws', text: 'Shoot 15% faster', max: 5, icon: 'comet', tint: '#ffc04a' },
  { id: 'heart', name: 'Big Heart', text: 'One more heart, and all of them full', max: 2, icon: 'dHeart', tint: '#ff7f9f' },
  { id: 'clock', name: 'Sleepy Clock', text: 'Power-ups last a third longer', max: 3, icon: 'clock', tint: '#8fd0ff' },
  { id: 'lucky', name: 'Lucky Tail', text: 'Presents fall out of the sky sooner', max: 3, icon: 'crate', tint: '#ff9fd0' },
  { id: 'purr', name: 'Deep Purr', text: 'The MEOW charges much faster', max: 3, icon: 'gold', tint: '#ffd45c' },
  { id: 'chick', name: 'Chick for Life', text: 'A chick flies along and never leaves', max: 2, icon: 'wingman', tint: '#ffe06a' },
  { id: 'bubble', name: 'Morning Bubble', text: 'A new shield at the start of every wave', max: 1, icon: 'dShield', tint: '#7fc4ff' },
  { id: 'nine', name: 'Nine Lives', text: 'Out of hearts? Get up again, one time', max: 1, icon: 'ghost', tint: '#c9b6ff' },
  { id: 'fishy', name: 'Fish Friends', text: 'A fish rocket all by itself, all flight long', max: 3, icon: 'salmon', tint: '#ff9a7a' },
  { id: 'comets', name: 'Star Comets', text: 'Giant stars that fly right through everything', max: 3, icon: 'shard', tint: '#ffe08a' },
];
export const PERK_MAP = Object.fromEntries(PERKS.map((p) => [p.id, p])) as Record<Perk, PerkCard>;
