/** The five piles of the story. Apart from the game, so that a test can play them all. */
import type { DealJob } from './rules';

export interface Order {
  kind: string;
  who?: string;
}
type Job = DealJob & { orders?: Order[] };
const serve = (o: Order[]) => ({ orders: o, must: o.map((q) => q.kind) });

export const JOBS = {
  /** 3: the chest under the bed */
  kist: { kinds: ['sok', 'bal1', 'wekker', 'boek', 'strohoed', 'bal4', 'plant', 'kussen', 'gieter', 'bal2', 'laars'], sets: 25, specials: ['touw', 'blikje', 'graat', 'karton', 'nummer', 'draadje'], cols: 5, rows: 6, layers: 4, seed: 31 },
  /** 11: what everybody wants in his bowl; Otis wants more */
  ontbijt: {
    kinds: ['kop', 'staart', 'visje', 'garnaal', 'moot', 'kaas', 'worst', 'zeester'],
    ...serve([{ kind: 'visje', who: 'Wren' }, { kind: 'garnaal', who: 'Marigold' }, { kind: 'staart', who: 'Papa' }, { kind: 'kaas', who: 'Teal' }, { kind: 'moot', who: 'Mama' }, { kind: 'kop', who: 'Dudley' }, { kind: 'worst', who: 'Otis' }, { kind: 'moot', who: 'Otis' }, { kind: 'garnaal', who: 'Otis' }, { kind: 'visje', who: 'Otis' }]),
    sets: 21, specials: [], cols: 5, rows: 6, layers: 3, seed: 12,
  },
  /** 25: what comes along */
  koffer: { kinds: ['bal1', 'sok', 'plant', 'wekker', 'bal2', 'strohoed', 'gieter', 'laars', 'taart', 'bal3'], sets: 24, specials: ['deken', 'hoed', 'touw', 'blikje', 'kussen', 'lamp', 'boek', 'bal7'], cols: 5, rows: 6, layers: 4, seed: 25, mix: 3 },
  /** 29: everybody a shelf of his own */
  planken: {
    kinds: ['schelp1', 'zeester', 'spek', 'halfvis', 'glas1', 'flesje', 'maan', 'ladder', 'kussen', 'hart', 'taart', 'glas4'],
    ...serve([{ kind: 'schelp1', who: 'Marigold' }, { kind: 'zeester', who: 'Marigold' }, { kind: 'spek', who: 'Otis' }, { kind: 'halfvis', who: 'Otis' }, { kind: 'taart', who: 'Otis' }, { kind: 'glas1', who: 'Teal' }, { kind: 'flesje', who: 'Teal' }, { kind: 'glas4', who: 'Teal' }, { kind: 'ladder', who: 'Wren' }, { kind: 'maan', who: 'Wren' }, { kind: 'hart', who: 'Wren' }, { kind: 'kussen', who: 'Dudley' }]),
    sets: 24, specials: [], cols: 5, rows: 6, layers: 4, seed: 9, mix: 3,
  },
  /** 31: forty fish, and somebody on the jetty */
  visjes: {
    kinds: ['visje', 'makreel', 'moot', 'garnaal', 'kop', 'zeester', 'graat', 'schelp2', 'schelp4'],
    ...serve([{ kind: 'visje', who: 'Laars' }, { kind: 'moot', who: 'Hoed' }, { kind: 'garnaal', who: 'Emmer' }, { kind: 'makreel', who: 'Dudley' }, { kind: 'kop', who: 'Touw' }, { kind: 'zeester', who: 'Laars' }, { kind: 'visje', who: 'Hoed' }, { kind: 'graat', who: 'Otis' }]),
    sets: 22, specials: [], cols: 5, rows: 6, layers: 4, seed: 40, mix: 3,
  },
} satisfies Record<string, Job>;
