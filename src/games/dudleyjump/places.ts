/** The seven worlds of Dudley Jump: their colours, their name and the place that waits at the end. */
import type { RGB } from '../dreamwars/batch';

export const hex = (s: string): RGB => {
  const n = parseInt(s.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
/** what drifts through the air */
export type Air = 'petals' | 'sprinkles' | 'fireflies' | 'bubbles' | 'snow' | 'meteors' | 'gold';
export interface Place {
  name: string;
  /** where the way up leads to */
  goal: string;
  /** top, middle and bottom of the sky */
  sky: [RGB, RGB, RGB];
  /** colour over the clouds, and over what is far away */
  cloud: RGB;
  far: RGB;
  /** 0 = daylight, 1 = a sky full of stars */
  stars: number;
  air: Air;
  bits: RGB[];
  tint: string;
}
export const PLACES: Place[] = [
  {
    name: 'Cozy Rooftops',
    goal: 'the Clock Tower',
    sky: [hex('#5aa8f2'), hex('#ffb9d2'), hex('#ffe3ae')],
    cloud: hex('#fff2f4'),
    far: hex('#ffd3dc'),
    stars: 0,
    air: 'petals',
    bits: [hex('#ff9fc4'), hex('#ffd0e2'), hex('#ffffff')],
    tint: '#ff8fae',
  },
  {
    name: 'Candy Clouds',
    goal: 'Cupcake Castle',
    sky: [hex('#9a7bf0'), hex('#ff8fcb'), hex('#ffe0b8')],
    cloud: hex('#ffd9ee'),
    far: hex('#ffbfe0'),
    stars: 0,
    air: 'sprinkles',
    bits: [hex('#ffd45c'), hex('#ffffff'), hex('#7fe0b0'), hex('#c79bff'), hex('#ff5f8f')],
    tint: '#ff7fc4',
  },
  {
    name: 'Fairy Forest',
    goal: 'the Great Dream Tree',
    sky: [hex('#14607c'), hex('#3fb894'), hex('#d4f59a')],
    cloud: hex('#d9ffe4'),
    far: hex('#9fe4c4'),
    stars: 0.25,
    air: 'fireflies',
    bits: [hex('#fff28a'), hex('#d8ff9a')],
    tint: '#4fcf8f',
  },
  {
    name: 'Sky Lagoon',
    goal: 'the Shell Palace',
    sky: [hex('#2468d8'), hex('#3fc4ea'), hex('#c8fff0')],
    cloud: hex('#e8ffff'),
    far: hex('#a8ecf8'),
    stars: 0,
    air: 'bubbles',
    bits: [hex('#ffffff'), hex('#c8f8ff')],
    tint: '#3fc8e8',
  },
  {
    name: 'Aurora Peaks',
    goal: 'the Crystal Palace',
    sky: [hex('#101a56'), hex('#3557b8'), hex('#9fe0ff')],
    cloud: hex('#c4dcff'),
    far: hex('#8fb8f0'),
    stars: 0.7,
    air: 'snow',
    bits: [hex('#ffffff')],
    tint: '#7fb4ff',
  },
  {
    name: 'Starry Space',
    goal: 'the Moon Palace',
    sky: [hex('#0b0930'), hex('#35208a'), hex('#a04cc4')],
    cloud: hex('#a48ae8'),
    far: hex('#8f6fd8'),
    stars: 1,
    air: 'meteors',
    bits: [hex('#ffffff'), hex('#8df0ff')],
    tint: '#a884ff',
  },
  {
    name: 'Rainbow Kingdom',
    goal: 'the Golden Cat Temple',
    sky: [hex('#6f7cf4'), hex('#ff9fd4'), hex('#fff2a4')],
    cloud: hex('#fff4fc'),
    far: hex('#ffd0ec'),
    stars: 0.15,
    air: 'gold',
    bits: [hex('#ffe45c'), hex('#ffffff'), hex('#ffc0e4')],
    tint: '#ffb83a',
  },
];
