/**
 * `?sandbox&london&moon=60`: the preview of the season with the moon already
 * that full, to see the ranks and their rewards. Only in the throw-away save of
 * the preview (config/seasons.ts); it is loaded for nobody else.
 */
import { ACCESSORIES, SKINS } from '../config/cosmetics';
import { PLUSHES, WISHES } from '../config/furniture';
import { ENDLESS_GAMES, LEVEL_GAMES, levelCount, levelId } from '../config/games';
import { POINTS_PER_TROPHY } from '../config/rewards';
import { WISH_LEVELS, artFlag, artOf, starFlag } from '../games/colorsort/special';
import { NOTE_ROWS } from '../games/fridgedreams/noteList';
import { noteFlag } from '../games/fridgedreams/notePrizes';
import { FRIEND_HEARTS, HOUSE_COSY, OF, moonOf } from './moon';
import { useGame, type SaveState } from './store';

/** a save in which every part is about this full (0 to 1) */
function filled(s: SaveState, k: number): Partial<SaveState> {
  const records: SaveState['records'] = {};
  const flags: SaveState['flags'] = {};
  for (const g of LEVEL_GAMES)
    for (let i = 0; i < Math.round(levelCount(g) * k); i++) {
      records[levelId(g, i)] = { completed: true, trophies: 40, challenges: [true, true], bestTimeMs: 61_000, plays: 1 } as SaveState['records'][string];
      if (g === 'colorsort' && artOf(i) >= 0) flags[artFlag(artOf(i))] = true;
      else if (g === 'colorsort' && WISH_LEVELS.includes(i)) flags[starFlag(i)] = true;
      else if (g === 'fridgedreams' && NOTE_ROWS.has(i)) flags[noteFlag(i)] = true;
    }
  const run = (g: (typeof ENDLESS_GAMES)[number]) => ({ lifetime: Math.ceil(OF[g] * k * POINTS_PER_TROPHY[g]), best: Math.round(4000 * (1 + k * 6)), runs: 12 });
  const things = Math.round(OF.things * k);
  const skins = SKINS.filter((x) => x.id !== 'original' && x.unlock.type !== 'moon').map((x) => x.id);
  const wear = ACCESSORIES.filter((x) => x.from !== 'moon').map((x) => x.id);
  return {
    camp: { ...s.camp, done: Math.round(OF.story * k) },
    records,
    flags: { ...flags, ...Object.fromEntries(Object.keys(s.flags).map((f) => [f, true])) },
    blocks: { ...s.blocks, ...run('dreamblocks') },
    wars: { ...s.wars, ...run('dreamwars') },
    jump: { ...s.jump, ...run('dudleyjump') },
    ownedSkins: ['original', ...skins.slice(0, Math.min(things, 12))],
    ownedAccessories: wear.slice(0, Math.max(0, things - 12)),
    home: { ...s.home, hearts: Math.round(FRIEND_HEARTS * k), cosy: Math.round(HOUSE_COSY * k), wishes: WISHES.slice(0, Math.round(WISHES.length * k)).map((w) => w.id), owned: [...new Set([...s.home.owned, ...PLUSHES.slice(0, Math.round(PLUSHES.length * k)).map((p) => p.id)])] },
  };
}

export function fillMoon(percent: number) {
  const s = useGame.getState();
  const want = Math.max(0, Math.min(100, percent)) * 100;
  // the parts go up in steps, so this looks for the first height that is enough
  let k = want / 10000;
  for (let i = 0; i < 40; i++, k = Math.min(1, k + 0.0025)) {
    const next = { ...s, ...filled(s, k) };
    if (moonOf(next).full >= want) break;
  }
  useGame.setState(filled(s, k));
}
