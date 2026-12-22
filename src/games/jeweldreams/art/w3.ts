/** World 3 · Beautiful Moments — 20 extra pictures. */
import type { Picture } from '../types';
import { sprite } from './sprite';
import { Pix, circle, line, rect, or, all } from '../pixel';

const hotAirBalloon = () =>
  sprite(
    'Hot Air Balloon',
    [
      '.....pyr',
      '...yppyr',
      '..yyppyr',
      '.ryyppyr',
      'rryyppyr',
      'rryyppyr',
      'rryyppyr',
      'rryyppyr',
      '.ryyppyr',
      '.ryyppyr',
      '..yyppyr',
      '...yppyr',
      '....ppyr',
      '.....N..',
      '.....N..',
      '.....nnn',
      '.....nNn',
      '.....nnn',
    ],
    'm',
  );

const teacup = () =>
  sprite('Cup of Tea', [
    '......c...c......',
    '.......c...c.....',
    '......c...c......',
    'wwwwwwwwwwwwwww..',
    'WnNnnnnnnnnnnnW..',
    'wwwwwwwwwwwwwwwqq',
    'wpwwwpwwwpwwwpw.q',
    '.wwwwwwwwwwwwwwqq',
    '.wwwwwwwwwwwwww..',
    '..WwwwwwwwwwwW...',
    '...WWWWWWWWWW....',
    'qqqqqqqqqqqqqqqq.',
    '.qqqqqqqqqqqqqq..',
  ]);

const loveLetter = () =>
  sprite(
    'Love Letter',
    ['..p.p....', '...p.....', 'WWWWWWWWW', 'Wtxxxxxxx', 'Wxtxxxxxx', 'Wxxtxxxxx', 'Wxxxtxxxx', 'Wxxxxtrrx', 'Wxxxxxrrr', 'Wxxxxxxrr', 'Wxxxxxxxr', 'Wxxxxxxxx', 'Wxxxxxxxx', 'WWWWWWWWW'],
    'm',
  );

const picnic = () =>
  sprite(
    'Picnic Basket',
    ['....NNNNN', '...N.....', '..N......', '.Nrwrwrwr', 'nnnnnnnnn', 'nNnNnNnNn', 'NnNnNnNnN', 'nNnNnNnNn', 'NnNnNnNnN', 'nNnNnNnNn', '.NNNNNNNN'],
    'm',
  );

const birthdayCake = () =>
  sprite(
    'Birthday Cake',
    ['....y...y', '....o...o', '....b...p', '....b...p', '..qqqqqqq', '.qqqqqqqq', '.pqpqqpqq', '.pppppppp', '.xxxxxxxx', '.pppppppp', '.pypppbpp', '.pppppppp', '.PPPPPPPP', 'sssssssss', '.aaaaaaaa'],
    'm',
  );

const umbrella = () =>
  sprite('Rainy Day', [
    '.c....c...c....c.',
    '...c.......c.....',
    '......pprpp......',
    '...rrppprppprr...',
    '.prrrppprppprrrp.',
    'pprrrppprppprrrpp',
    'pprrrppprppprrrpp',
    'PP.RR.P.Z.P.RR.PP',
    '........Z........',
    '..c.....Z.....c..',
    '........Z........',
    '........Z..Z.....',
    '.........ZZ......',
    '.c............c..',
  ]);

const latte = () =>
  sprite(
    'Morning Latte',
    ['.....c..', '......c.', '.....c..', '.wwwwwww', 'wnnnnnnn', 'wnnnnxxn', 'wnnnnxxx', 'wnnnnnxx', 'wnnnnnnx', '.wnnnnnn', '.Wwwwwww', '..Wwwwww', '...WWWWW', 'qqqqqqqq', '.qqqqqqq'],
    'm',
  );

const vinyl = () =>
  sprite(
    'Vinyl Record',
    ['.....kkk', '...kkKkk', '..kakkkk', '.kkkKKKk', '.kKkkkkk', 'kkKkkkrr', 'kkKkkrrr', 'kKkkkrr.', 'kkKkkrrr', 'kkKkkkrr', '.kKkkkkk', '.kkkKKKk', '..kkkkkk', '...kkKkk', '.....kkk'],
    'm',
  );

const perfume = () =>
  sprite(
    'Perfume Bottle',
    ['.....zz', '....zzz', '.....Zz', '....uuu', '..uuuuu', '.uuwuuu', 'uwppppp', 'uwppqpp', 'upppppp', 'uppxxxx', 'uppxPPx', 'uppxxxx', 'uPppppp', '.uPPPPP', '..uuuuu'],
    'm',
  );

const sailboat = () =>
  sprite('Sailboat', [
    '.yy.....k........',
    'yyyy....krr......',
    '.yy.....kr.......',
    '.......wk........',
    '......wwkp.......',
    '.....wwwkpp......',
    '....wwwwkppp.....',
    '...wwwwwkpppp....',
    '..wwwwwwkppppp...',
    '.wwwwwwwkpppppp..',
    '........k........',
    '.nnnnnnnnnnnnnnn.',
    '..nNnNnNnNnNnNn..',
    '...nnnnnnnnnnn...',
    'bbcbbbbbcbbbbbcbb',
    'cbbbbcbbbbbcbbbbb',
  ]);

const lighthouse = () =>
  sprite(
    'Lighthouse',
    ['......rr', '.....rrr', 'll..kyyy', '.l..kyyl', '...kkkkk', '.....www', '.....rrr', '.....rrr', '....wwww', '....wwww', '....rrrr', '....rrrr', '...wwwww', '...wwwwk', '...rrrrk', '...rrrrr', 'aAaaAaaa', 'bbcbbbcb'],
    'm',
  );

const snowman = () =>
  sprite(
    'Snowman',
    ['.....kkk', '.....kkk', '.....rrr', '...kkkkk', '....wwww', '...wwkww', '...wwwwo', '...wpwww', '....wkwk', '..rrrrrr', 'N..wwwww', '.Nwwwwwk', '.wwwwwww', '.wwwwwwk', 'wwwwwwww', 'wwwwwwwk', '.wwwwwww', '..WWwwww', 'cccccccc'],
    'm',
  );

const xmasTree = () =>
  sprite(
    'Christmas Tree',
    ['.......y', '......yy', '.......g', '......gg', '.....gGg', '....gggr', '...ggbgg', '....gggg', '...ggygg', '..gggggr', '.gGgpggg', '...ggggg', '..gbgggg', '.gggggyg', 'gGgggrgg', '......nn', '......nn', '....rrrr', '.....RRR'],
    'm',
  );

const pumpkin = () =>
  sprite(
    'Autumn Pumpkin',
    ['........N', '....gg..N', '.....oOoO', '...ooOooO', '..oooOooO', '.ooooOooO', 'oooooOooO', 'oooooOooO', 'oooooOooO', '.ooooOooO', '..OooOooO', '...OOOOOO'],
    'm',
  );

const jam = () =>
  sprite(
    'Strawberry Jam',
    ['...rwrw', '..rwrwr', '.rwrwrw', '..kkkkk', '..uuuuu', '.uRRRRR', 'uRwRRRR', 'uRwxxxx', 'uRRxxxg', 'uRRxxrr', 'uRRxxxr', 'uRRRRRR', '.uRRRRR', '..uuuuu'],
    'm',
  );

const tulipVase = () =>
  sprite('Tulip Vase', [
    '..r.r.....p.p..',
    '..rrr..y..ppp..',
    '..rrr.yly.ppp..',
    '...r..yyy..p...',
    '...G...y...G...',
    '....G..G..G....',
    '.gg..G.G.G..gg.',
    '..gg.GGGGG.gg..',
    '....bbbbbbb....',
    '...bcbbbbbbb...',
    '..bcbbbbbbbbb..',
    '..bcbbbbbbbbB..',
    '..bbbbbbbbbbB..',
    '...bbbbbbbbB...',
    '....BBBBBBB....',
  ]);

const sunnyWindow = () =>
  sprite('Sunny Window', [
    'nnnnnnnnnnnnnnnnn',
    'ppwwwwwwwwwwwwwpp',
    'pPwcccccwcccyywPp',
    'pPwcccccwccyyywPp',
    'pPwcwwccwccccywPp',
    'pPwwwwwwwwwwwwwPp',
    'pPwcccccwcccccwPp',
    'pPwccccgwgccccwPp',
    'pPwgggggwgggggwPp',
    'pPwwwwwwwwwwwwwPp',
    'nnnnnnnnnnnnnnnnn',
    'pP.............Pp',
    'Pp.............pP',
  ]);

const cocoa = () =>
  sprite(
    'Hot Cocoa',
    ['.....u..', '......u.', '....wwww', '..wwwwww', '.wpwwqww', 'rrrrrrrr', 'rrrrrrrr', 'rrwrwrrr', 'rrwwwrrr', 'rrrwrrrr', 'rrrrrrrr', 'Rrrrrrrr', '.RRRRRRR', 'ssssssss'],
    'm',
  );

function fireworks() {
  const p = new Pix(18, 18);
  p.bands(0, 18, ['#191540', '#221a52', '#2e2166', '#3d2a78'], all);
  const burst = (cx: number, cy: number, R: number, a: string, b: string, c: string) => {
    for (let i = 0; i < 12; i++) {
      const t = (i * Math.PI) / 6 + 0.2;
      p.fill(i % 2 ? b : a, line(cx + Math.cos(t) * R * 0.35, cy + Math.sin(t) * R * 0.35, cx + Math.cos(t) * R, cy + Math.sin(t) * R, 1));
    }
    p.fill(c, circle(cx, cy, R * 0.3));
  };
  burst(5.3, 5.3, 4.8, '#ff5c8a', '#ffb3cf', '#fff6cf');
  burst(13, 7.5, 4.2, '#ffd84a', '#ff9a3c', '#ffffff');
  burst(8, 12.5, 3.2, '#3fd6c6', '#bfe6ff', '#ffffff');
  p.fill('#110d2a', or(rect(0, 16, 18, 18), rect(2, 14.6, 4.6, 18), rect(10.5, 14, 12.4, 18), rect(14.2, 13.2, 16.6, 18)));
  p.dots('#ffe08a', [
    [3, 15],
    [11, 15],
    [15, 14],
    [15, 16],
  ]);
  return p.done('Fireworks');
}

const seashell = () =>
  sprite(
    'Seashell',
    ['.....qpqp', '...qqpqpq', '..qpqqpqq', '.qpqqpqqp', '.qpqqpqqp', 'qpqmqpqqp', '.pqmqpqqm', '..qpmqpqm', '...pqmqpq', '....qpmqp', '......PPP', '.....PPPP'],
    'm',
  );

export const W3: (() => Picture)[] = [
  hotAirBalloon,
  teacup,
  loveLetter,
  picnic,
  birthdayCake,
  umbrella,
  latte,
  vinyl,
  perfume,
  sailboat,
  lighthouse,
  snowman,
  xmasTree,
  pumpkin,
  jam,
  tulipVase,
  sunnyWindow,
  cocoa,
  fireworks,
  seashell,
];
