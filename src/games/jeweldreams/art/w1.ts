/** World 1 · Sweet Dreams — 20 extra pictures (small, cheerful, simple). */
import type { Picture } from '../types';
import { sprite } from './sprite';

const cupcake = () =>
  sprite(
    'Cupcake',
    [
      '......r',
      '.....rr',
      '....qpp',
      '...qppp',
      '..qppPP',
      '.qpypbp',
      '.PPppPP',
      'qppwpPp',
      'PPPPPPP',
      '.uvuvuv',
      '.uvuvuv',
      '..uvuvu',
      '..uvuvu',
      '...VVVV',
    ],
    'm',
  );

const iceCream = () =>
  sprite(
    'Ice Cream Cone',
    [
      '......r',
      '....ppp',
      '...pqpp',
      '..pqqpp',
      '.ppqppp',
      '.pppppp',
      'Ppppppp',
      'P.PpPPP',
      '..ttttt',
      '..tntnt',
      '...tntn',
      '...ntnt',
      '....tnt',
      '....ntn',
      '.....tn',
      '......n',
    ],
    'm',
  );

const donut = () =>
  sprite(
    'Sprinkle Donut',
    [
      '....nnn',
      '..nnppp',
      '.nppppw',
      '.npypbp',
      'nppp...',
      'npb....',
      'npp....',
      'nwpp...',
      '.npppby',
      '.Nnnnnn',
      '..NNnnn',
      '....NNN',
    ],
    'm',
  );

const lollipop = () =>
  sprite(
    'Lollipop',
    [
      '....PPP',
      '..PPppp',
      '.Ppppww',
      '.Ppwwww',
      'Ppwwyyy',
      'Ppwyypp',
      'Ppwyppp',
      'Ppwyypp',
      'Ppwwyyy',
      '.Ppwwww',
      '.Ppppww',
      '..PPppp',
      '....PPP',
      '......s',
      '......s',
      '......s',
      '......a',
    ],
    'm',
  );

const macaron = () =>
  sprite(
    'Macaron',
    ['...vvvv', '.vvuvvv', 'vvuvvvv', 'Vvvvvvv', 'VVVVVVV', '.xxxxxx', 'vvvvvvv', 'Vvvvvvv', '.VVvvvv', '...VVVV'],
    'M',
  );

const watermelon = () =>
  sprite('Watermelon', ['Ghrrrrrr', 'Ghrrkrrr', '.Ghrrrrk', '..Ghrkrr', '...Ghrrr', '....GGhh', '......GG'], 'm');

const bow = () =>
  sprite(
    'Pink Bow',
    ['.PPP....', 'PpppPP..', 'PpqpppPP', 'PpqppPPf', 'PpppPPff', '.PPP..Pf', '.....Pp.', '....Pp..', '...PP...', '..P.....'],
    'm',
  );

const littleStar = () =>
  sprite(
    'Little Star',
    ['......y', '.....yy', '.....yl', '....yyl', 'yyyyyyy', '.yylyyy', '..ykyyy', '..pyyyk', '...yyyy', '..yyYyy', '..yY...', '.yY....', '.Y.....'],
    'm',
  );

const balloon = () =>
  sprite('Red Balloon', [
    '...rrrrr...',
    '.rrrrrrrrr.',
    '.rwwrrrrrr.',
    'rrwrrrrrrrR',
    'rrrrrrrrrrR',
    'rrrrrrrrrrR',
    '.rrrrrrrrR.',
    '.rrrrrrrRR.',
    '..rrrrrRR..',
    '...RRRRR...',
    '.....R.....',
    '....RRR....',
    '.....a.....',
    '......a....',
    '.....a.....',
    '....a......',
  ]);

const candy = () => sprite('Wrapped Candy', ['PP......', 'PpP.vvvv', 'PppPvuvv', 'PppVvvvv', 'PppPvvvv', 'PpP.VVVV', 'PP......'], 'm');

const peach = () =>
  sprite('Peach', [
    '.......Ngg...',
    '......Ngggg..',
    '...mmmmqmm...',
    '..mmmmmqqpp..',
    '.mmxmmmqqppp.',
    '.mxmmmmqqppp.',
    'mmmmmmqqppppP',
    'mmmmmmqqppppP',
    'mmmmmqqpppppP',
    '.mmmmqqppppP.',
    '.ommmqqpppPP.',
    '..ooqqppPPP..',
    '....oooPP....',
  ]);

const lemon = () =>
  sprite('Lemon', [
    '..........Ggg..',
    '....yyyyyNGg...',
    '..yyllyyyyyy...',
    '.yylyyyyyyyyy..',
    'yylyyyyyyyyyyY.',
    'yyyyyyyyyyyyyYY',
    'yyyyyyyyyyyyYY.',
    '.yyyyyyyyyyYY..',
    '..YyyyyyyyYY...',
    '....YYYYYY.....',
  ]);

const toadstool = () =>
  sprite(
    'Toadstool',
    ['.....rrr', '...rrwwr', '..rrwwrr', '.rrrrrrr', '.rwwrrrw', 'rrwwrrrr', 'RRRRRRRR', '...xxxxx', '....xxkx', '....xpxx', '....xxxx', '....txxx', '...ttttt', 'ggGgggGg'],
    'm',
  );

const tulip = () =>
  sprite('Red Tulip', [
    '.r...r...r.',
    '.rr.rrr.rr.',
    '.rrrrrrrrr.',
    '.rprrrrrpr.',
    '.rprrRrrpr.',
    '.rrrrRrrrr.',
    '..rrrRrrr..',
    '...rrRrr...',
    '.....G.....',
    '.....G.....',
    'gg...G.....',
    '.ggg.G..gg.',
    '..gggG.ggg.',
    '...ggGggg..',
    '....gGgg...',
    '.....G.....',
  ]);

const rainbow = () =>
  sprite('Rainbow', ['.....rrr', '...rrooo', '..rooyyy', '.royyggg', '.roygbbb', 'roygbv..', 'roygbv..', 'wwwww...', 'WwwwW...'], 'm');

const cookie = () =>
  sprite('Choc Chip Cookie', [
    '....NNNNN....',
    '..NNnnnnnNN..',
    '.NntnnnnnnnN.',
    '.ntnnnnknnnN.',
    'Nnnknnnnnnnnn',
    'Nnnnnnnnknnnn',
    'Nnknnnnnnnnkn',
    'Nnnnnnknnnnnn',
    'Nnnnnnnnnnnnn',
    '.Nnknnnnnknn.',
    '.NnnnnknnnnN.',
    '..NNnnnnnNN..',
    '....NNNNN....',
  ]);

const milk = () =>
  sprite('Strawberry Milk', [
    '....PPP....',
    '...PqqqP...',
    '..PqqqqqP..',
    '.PPPPPPPPP.',
    '.ppppppppP.',
    '.pwwwwwwpP.',
    '.pwrwrwwpP.',
    '.pwrrrwwpP.',
    '.pwwrwwwpP.',
    '.pwwwwwwpP.',
    '.ppppppppP.',
    '.pppppppPP.',
    '.PPPPPPPPP.',
  ]);

const gift = () =>
  sprite(
    'Gift Box',
    ['..PPP..', '.PpqPP.', '.PppPPf', '..PPPff', 'vvvvvPp', 'VVVVVPp', '.vvvvPp', '.vuvvPp', '.vvvvPp', '.vvvvPp', '.vvvvPp', '.VVVVPp'],
    'm',
  );

const sunflower = () =>
  sprite(
    'Sunflower',
    ['....y.y', '..y.yyy', '...yyyy', '.yyyNNN', '..yNNnN', 'yyyNnNn', '.yyNNnN', '..yyNNN', '.yy.yyy', '....y.G', '......G', '..gg..G', '...ggGG', '......G', '......G'],
    'm',
  );

const sleepyMoon = () =>
  sprite('Sleepy Moon', [
    '....YYYYY....',
    '..YYyyyy.....',
    '.Yyyyy....l..',
    '.Yyyy........',
    'Yyyyy....l...',
    'Yyykk........',
    'Yyyyy......l.',
    'Yyyypp.......',
    'Yyyyyy.......',
    '.Yyyyyy......',
    '.Yyyyyyyy....',
    '..YYyyyyyyyY.',
    '....YYYYYYY..',
  ]);

export const W1: (() => Picture)[] = [
  cupcake,
  iceCream,
  donut,
  lollipop,
  macaron,
  watermelon,
  bow,
  littleStar,
  balloon,
  candy,
  peach,
  lemon,
  toadstool,
  tulip,
  rainbow,
  cookie,
  milk,
  gift,
  sunflower,
  sleepyMoon,
];
