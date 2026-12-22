/** World 2 · Adorable Animals — 20 extra pictures. */
import type { Picture } from '../types';
import { sprite } from './sprite';

const blackCat = () =>
  sprite(
    'Black Cat',
    ['..k.....', '..kk....', '..kpk...', '.kppkkkk', '.kkkkkkk', 'kKkkkkkk', 'kkkzzkkk', 'kkkzlkkk', 'kkkkkkkk', 'wkkkkkkp', '.wkkkkKk', '..kkkkkk', '....kkkk'],
    'm',
  );

const chick = () =>
  sprite('Little Chick', ['......y', '....yyy', '...yyyy', '..yyyyy', '..ykyyy', '.pyyyyo', '.yyyyyO', 'yyyyyyy', 'Yyyyyyy', 'YYyyyyy', '.YYyyyy', '..YYYYY', '....oo.'], 'M');

const piglet = () =>
  sprite(
    'Piglet',
    ['.PP.....', '.Ppp....', '.ppppppp', 'pppppppp', 'pppkpppp', 'pppppppp', 'pqpppPPP', 'pqpppPfP', 'pppppPPP', '.ppppppp', '..pppppp', '....PPPP'],
    'm',
  );

const frog = () =>
  sprite(
    'Happy Frog',
    ['..ggg...', '.gwwwg..', '.gwkwggg', '.gwwwggg', 'gggggggg', 'gpgggggg', 'gGgggggg', 'ggGGGGGG', '.ghhhhhh', '..ghhhhh', '.GG.gggg', 'GGG.....'],
    'm',
  );

const fox = () =>
  sprite(
    'Little Fox',
    ['O.......', 'OO......', 'OoO.....', 'OqoO....', 'Oqoooooo', '.ooooooo', 'oookoooo', 'wwoooooo', 'wwwooooo', '.wwwwooo', '..wwwwwk', '...wwwww', '.....www'],
    'm',
  );

const panda = () =>
  sprite(
    'Panda',
    ['.kk.....', 'kkkwwwww', 'kkwwwwww', '.wwwwwww', 'wwkkkwww', 'wwkwkwww', 'wkkkwwww', 'wwwwwwkk', 'wpwwwwwk', '.wwwwwKw', '..wwwwww', 'kkkkWWWW', '.kkkWWWW', '..kk....'],
    'm',
  );

const koala = () =>
  sprite('Koala', ['.aaa....', 'aaqqa...', 'aqqqaaaa', 'aqqaaaaa', '.aaaaaaa', '..akaaaa', '..aaaaAA', '..aaaAAA', '..saaaAA', '...saaaa', '....aaaa'], 'M');

const owl = () =>
  sprite(
    'Wise Owl',
    ['.N.....', '.NN....', '.Nnnnnn', 'Nxxxxxn', 'Nxzzzxn', 'Nxzkzxo', 'Nxzzzxo', 'Nnxxxnn', 'Nnttttt', 'NntNtNt', 'Nnttttt', '.NntNtN', '..Nnttt', '...NNNN', '...o.o.'],
    'm',
  );

const hamster = () =>
  sprite(
    'Hamster',
    ['..oo....', '.oqoo...', '.ooooooo', 'oooooooo', 'ooookooo', 'xxxoooop', 'pxxxxxxx', 'xxxxxxxx', '.xxxxxxx', '..xxxxxx', '...ttxxx', '.....xxx'],
    'm',
  );

const duckling = () =>
  sprite('Duckling', [
    '....yyyy.......',
    '...yyyyyy......',
    '..yyyykyy......',
    '..yyyyyyyoo....',
    '..yyyyyyoooo...',
    '...yyyyy.......',
    '....yyyy.......',
    '.yyyyyyyyyy...y',
    'yyyyyyyyyyyyyy.',
    'yyYyyyyyyyyyyy.',
    'yyYYyyyyyyyyy..',
    '.yyYYYYYyyyy...',
    '..YYYYYYYYY....',
    'bbcbbbbcbbbbcbb',
    'cbbbbcbbbbbcbbb',
  ]);

const ladybug = () =>
  sprite(
    'Ladybug',
    ['...k....', '....k...', '.....kkk', '....kkkk', '..rrrrrk', '.rpkkrrk', 'rrrkkrrk', 'rrrrrrrk', 'rkkrrrrk', 'rkkrrrrk', '.rrrrrrk', '..rrrrrk', '....rrrk'],
    'm',
  );

const goldfish = () =>
  sprite('Goldfish', [
    '..c...OOO.......',
    '.c...ooooO......',
    '...oooooooooo.OO',
    '..oowkoooooooOoo',
    '.ooowooooooooooO',
    'oooooooooooooOO.',
    'Ooooooooooooooo.',
    '.ooooooooooooOoo',
    '..ooyoooooo.OoO.',
    '....OoooO.....OO',
    '.....OO.........',
  ]);

const turtle = () =>
  sprite('Turtle', [
    '....GGGGGG.......',
    '..GGgGgggGgGG....',
    '.GgggGgggGgggG.hh',
    'GggGgggGgggGggGhk',
    'GGGGGGGGGGGGGGGhh',
    '.nttttttttttttn..',
    '..hh.......hh....',
    '..hh.......hh....',
  ]);

const hedgehog = () =>
  sprite('Hedgehog', [
    '.....N.N.N.......',
    '...NNnNnNnNN.....',
    '..NnNnNnNnNnN....',
    '.NnNnNnNnNnNttt..',
    'NnNnNnNnNnNttkt..',
    'NNnNnNnNnNtpttttk',
    '.NnNnNnNnNtttttt.',
    '..NNNNNNNNttttt..',
    '...nn....nn......',
  ]);

const puppy = () =>
  sprite(
    'Puppy',
    ['...ttttt', '..tttttt', 'NNtttttt', 'NNNttttt', 'NNNtkttt', 'NNNttttt', 'NNttxxxx', '.NNtxxkk', '.NNtxxxK', '..Ntxxxp', '...ttxxx', '....tttt'],
    'm',
  );

const lamb = () =>
  sprite(
    'Little Lamb',
    ['....wwww', '..wwWwwW', '.wWwwwww', 'aawwssss', 'aaawskss', '...wssss', '...wspsk', '...wwsss', '.wWwwwWw', 'wwwwWwww', '.wWwwwww', '..aa.aa.', '..AA.AA.'],
    'm',
  );

const bee = () =>
  sprite(
    'Busy Bee',
    ['....k...', '.....k..', 'uu...yyy', 'uuu.yyyy', 'uuuuykyy', '.uuuypyy', '..uukkkk', '...yyyyy', '...kkkkk', '....yyyy', '.....kkk', '.......k'],
    'm',
  );

const whale = () =>
  sprite('Blue Whale', [
    '..c.c.c..........',
    '...ccc...........',
    '....c............',
    '....bbbbbbbb.....',
    '..bbbbbbbbbbbb...',
    '.bbbbbbbbbbbbbb.B',
    'bbbkbbbbbbbbbbbBB',
    'bbbbbbbbbbbbbbBB.',
    'bpbbbbbbbbbbbbB..',
    '.cccccccbbbbbB...',
    '..ccccccccbb.....',
  ]);

const crab = () =>
  sprite(
    'Little Crab',
    ['.rr......', 'rr.r.....', 'rrrr.....', '..r...k..', '...r.rrrr', '....rrrrr', '...rrprrr', '..rrrrrrk', '.r.rrrrrr', 'r..r.r.r.'],
    'm',
  );

const mouse = () =>
  sprite(
    'Little Mouse',
    ['.aaa....', 'aqqqa...', 'aqqqa...', 'aqqaaaaa', '.aaaaaaa', '.aakaaaa', '.aaaaaaa', 'wwaaaaap', '...aaaaK', '....aaaa', '.....sss'],
    'm',
  );

export const W2: (() => Picture)[] = [
  blackCat,
  chick,
  piglet,
  frog,
  fox,
  panda,
  koala,
  owl,
  hamster,
  duckling,
  ladybug,
  goldfish,
  turtle,
  hedgehog,
  puppy,
  lamb,
  bee,
  whale,
  crab,
  mouse,
];
