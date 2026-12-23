/** Two example houses for the sandbox: nobody lives there, and nothing leaves this device. */
import { FURN_MAP } from '../config/furniture';
import { freshHome } from '../core/care';
import { cosyOf, type Thing } from '../core/layout';
import { cleanCard, type GuestLine } from '../core/visits';
import { firstPlace } from '../home/body';
import type { Door, HouseService, OpenHouse } from './houses';

interface Example {
  door: Omit<Door, 'cosy' | 'petted' | 'gifted'>;
  cosy: number;
  /** by room */
  things: string[][];
  placed: Record<string, string>;
}
const LIST: Example[] = [
  {
    door: { id: 'example-1', name: 'Example Mila', skin: 'strawberry', accessories: { head: 'flowerCrown' }, hearts: 2400, pets: 38, example: true },
    cosy: 2100,
    things: [
      ['weddingCake', 'coffeeMachine', 'monstera', 'wallShelf'],
      ['cherryTree', 'hJukebox', 'marshmallowSeat', 'heartTree', 'neonHeart', 'bunting'],
      ['flamingo', 'vanity~rose', 'flowerColumn', 'heartBench'],
      ['hCanopy', 'nFriend-unicorn', 'carouselHorse', 'moonLamp', 'nArt-catcher'],
      ['hPond', 'loveSwing', 'roseBush', 'gardenArch', 'flowerBed'],
      ['lTree-teepee', 'heartTree', 'balloons', 'cupcakeTower'],
    ],
    placed: { lWall: 'lWall-hearts', lFloor: 'lFloor-white', kWall: 'kWall-tiles', bWall: 'bWall-rose', nWall: 'nWall-love', nFloor: 'nFloor-cloud', gWall: 'gWall-rose', gFloor: 'gFloor-meadow' },
  },
  {
    door: { id: 'example-2', name: 'Example Sam', skin: 'captainCosmo', accessories: {}, hearts: 900, pets: 12, example: true },
    cosy: 1500,
    things: [
      ['popcornCart', 'kDeco-gum', 'iceCreamTower'],
      ['hTvCinema', 'lTree-arcade', 'drumKit', 'ufo', 'hTank'],
      ['duckling', 'surfboard', 'swimRing'],
      ['rocket', 'telescope', 'astronaut', 'planetModel', 'nArt-moons'],
      ['campfire', 'tent', 'trampoline', 'pineTree', 'dinoNest'],
      ['hTunnel', 'moonRover', 'lampPost'],
    ],
    placed: { lWall: 'lWall-loft', lFloor: 'lFloor-stone', kWall: 'kWall-brick', nWall: 'nWall-space', nFloor: 'nFloor-night', gWall: 'gWall-planks' },
  },
];

const built = new Map<string, OpenHouse>();
function build(e: Example): OpenHouse {
  const known = built.get(e.door.id);
  if (known) return known;
  const base = freshHome();
  let stuff: Thing[] = base.stuff;
  e.things.forEach((ids, r) =>
    ids.forEach((id) => {
      if (!FURN_MAP[id]) return;
      const t = firstPlace(id, r, 1 + Math.max(0, ...stuff.map((o) => o.n)), stuff);
      if (t) stuff = [...stuff, t];
    }),
  );
  const placed = { ...base.placed, ...e.placed };
  const cosy = Math.max(e.cosy, cosyOf({ stuff, placed }));
  const home = cleanCard({ stuff, placed, cosy, house: 12, hearts: e.door.hearts });
  const made = { ...e.door, cosy, petted: false, gifted: false, home };
  built.set(e.door.id, made);
  return made;
}
const find = (id: string) => LIST.find((e) => e.door.id === id);
const lines: GuestLine[] = LIST.flatMap((e, i): GuestLine[] => {
  const { id, name, skin, accessories } = e.door;
  const guest = { id, name, skin, accessories };
  return [
    { n: i * 2 + 1, kind: 'pet', at: Date.now() - (50 - i * 20) * 60_000, guest },
    { n: i * 2 + 2, kind: 'gift', gift: i ? 'coins' : 'cake', note: i ? 3 : 0, at: Date.now() - (48 - i * 20) * 60_000, guest },
  ];
}).reverse();

export const examples: HouseService = {
  doors: async () => LIST.map((e) => (({ home: _, ...door }) => door)(build(e))),
  visit: async (id) => (find(id) ? { ...build(find(id)!) } : null),
  async nice(id, what) {
    const e = find(id);
    if (!e) return { ok: false, reason: 'closed' };
    const h = build(e);
    const key = what === 'pet' ? 'petted' : 'gifted';
    if (h[key]) return { ok: false, reason: 'today' };
    h[key] = true;
    if (what === 'pet') h.pets++;
    return { ok: true };
  },
  book: async () => lines,
  save: async () => true,
};
