/** What Dudley has to say about a player: his own numbers, made into small talk. */
import { scoreOf, type RankedEntry, type BoardEntry } from '../services/leaderboard';
import { GAMES, GAME_IDS, LEVEL_GAMES } from '../config/games';
import { SKINS, SKIN_MAP } from '../config/cosmetics';
import { RANKS } from '../config/moon';
import { MOON_ON } from '../config/seasons';
import { pct } from '../core/moon';
import { formatNumber } from '../core/util';

export function linesOf(e: BoardEntry | RankedEntry, own: boolean): string[] {
  const s = e.card?.stats;
  const all: (string | false | undefined)[] = [];
  const total = scoreOf(e, 'all');
  const levels = LEVEL_GAMES.reduce((n, g) => n + e.completed[g], e.rooms);
  const fav = GAME_IDS.reduce((a, g) => (e.trophies[g] > e.trophies[a] ? g : a), GAME_IDS[0]);
  all.push(own ? 'Hi! It’s me!' : `Hi! I’m the Dudley of ${e.name}.`);
  all.push(MOON_ON && e.step > 0 && `I’m the cat of a ${RANKS[e.step]}. Fancy!`);
  all.push(MOON_ON && e.full > 0 && (e.full >= 10000 ? 'Our moon is full. All of it!' : `Our moon is ${pct(e.full)} full.`));
  all.push(total > 0 && `${formatNumber(total)} trophies. All shiny!`);
  all.push(e.trophies[fav] > 0 && `${GAMES[fav].name} is our best game.`);
  all.push(!!s?.meteors && `We popped ${formatNumber(s.meteors)} nightmares!`);
  all.push(!!s?.bosses && `${formatNumber(s.bosses)} bosses ran away from me.`);
  all.push(!!s?.height && `I once jumped ${formatNumber(s.height)} m high. Meow!`);
  all.push(!!s?.stomps && s.stomps > 9 && `${formatNumber(s.stomps)} nightmares squashed. With my own paws!`);
  all.push(levels > 0 && `${formatNumber(levels)} levels done. Purrr…`);
  all.push(`Do you like my look? It’s ${SKIN_MAP[e.skin]?.name ?? 'new'}!`);
  all.push(!!s?.groceries && `I packed ${formatNumber(s.groceries)} groceries. And ate some.`);
  all.push(!!s?.tubes && `${formatNumber(s.tubes)} tubes sorted. So tidy!`);
  all.push(!!e.card && e.card.skins.length > 1 && `${e.card.skins.length} of ${SKINS.length} outfits in the closet.`);
  all.push('That tickles!');
  return all.filter((x): x is string => !!x);
}
