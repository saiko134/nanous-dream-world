/** World 4 · Magical Worlds — 20 extra pictures. */
import type { Picture } from '../types';
import { sprite } from './sprite';
import { Pix, and, or, not, above, below, circle, ellipse, rect, poly, line, star } from '../pixel';

const unicorn = () =>
  sprite('Unicorn', [
    '............y.....',
    '...........yl.....',
    '..........yly.....',
    '...v.....yly......',
    '..vvv...wwww......',
    '.vpvvv.wwwwww.....',
    '.vvbvvwwwwwwww....',
    '..vbvvwwkwwwwww...',
    '..vvbvwwwwwwwwww..',
    '...vvbwwwwwwwwwqw.',
    '...vvbvwwwwwwwwwww',
    '....vvbwwwwwwwwkw.',
    '....vvvwwwwwwwqq..',
    '.....vvwwwwwww....',
    '.....vbwwwww......',
    '....vvbwwww.......',
    '...vvbbwwww.......',
    '..vvvb.wwww.......',
  ]);

const potion = () =>
  sprite(
    'Magic Potion',
    ['......nn', '......nn', '.....uuu', 'y.....uu', '......uu', '....uuuu', '..uuuuuu', '.uweeeee', 'uweeheee', 'ueeeeeee', 'ueheeeee', 'ueeeeeee', 'uEeeeeee', '.uEeeeee', '..uEEEEE', '....uuuu'],
    'm',
  );

const crystalBall = () =>
  sprite('Crystal Ball', [
    '......VVVVV......',
    '....VVvvvvvVV....',
    '...VvwwvvvuvvV...',
    '..VvwwvvvyuuvvV..',
    '.VvwvvvuuvvvyvvV.',
    '.VvwvvuuvvvvvvvV.',
    '.VvvvuvvvyvvuvvV.',
    '.VvvvuvvvvvuuvvV.',
    '.VvvvvuuuuuvvvvV.',
    '.VVvvvvvvvvvvvVV.',
    '..VvvvvvvvvvvvV..',
    '...VVvvvvvvvVV...',
    '.....VVVVVVV.....',
    '....zzzzzzzzz....',
    '...zzZzzZzzZzz...',
    '..ZZZZZZZZZZZZZ..',
  ]);

const wizardHat = () =>
  sprite('Wizard Hat', [
    '...........VV....',
    '..........VvV....',
    '.........Vvv.....',
    '........Vvvv.....',
    '.......Vvvyv.....',
    '.......Vvyyy.....',
    '......Vvvvyvv....',
    '......Vvvvvvv....',
    '.....Vvlvvvvvv...',
    '.....Vllvvvvvv...',
    '....Vvlvvvvyvvv..',
    '....zzzzzzzzzzz..',
    '...zZzzzzzzzzzZz.',
    'VVvvvvvvvvvvvvvVV',
    '.VVVVVVVVVVVVVVV.',
  ]);

const dragon = () =>
  sprite(
    'Little Dragon',
    ['..G......', '..GG.....', '...Gggggg', '..ggggggg', '.gggwkggg', '.gggkkggg', '.gpgggggg', '..gghkhhh', '...gghhhh', 'oy...gggg', 'ooy.ggghh', '.oyyggghh', '..oggghhh', '...gggghh', '...GG..gg', '..GGG....'],
    'm',
  );

const mermaidTail = () =>
  sprite(
    'Mermaid Tail',
    ['ee......', 'eEe.....', '.eEe....', '..eEee..', '...eEeee', '.....eee', '......ee', '.....eEe', '.....EeE', '....eEeE', '....EeEe', '...eEeEe', '...EeEeE', '...eEeEe', 'bcbbcbbb', 'bbbcbbbc', 'BbbbBbbb'],
    'm',
  );

const fairyHouse = () =>
  sprite(
    'Fairy House',
    ['......rrr', '....rrwwr', '...rrwwrr', '..rrrrrrr', '.rrwwrrrw', '.rrwwrrrr', 'rrrrrrrrr', 'RRRRRRRRR', '..xxxxxxx', '..xbbxxxx', '..xbbxxnn', '..xxxxnnn', '..xxxxnnn', '..xxxxnnn', '..xxxxnnn', 'gGggGgggG', 'GgyGgGgGg'],
    'm',
  );

function shootingStar() {
  const p = new Pix(20, 16);
  // a rainbow trail: three parallel bands from the star down to the left
  const tail: [string, number][] = [
    ['#b79cff', 1.5],
    ['#ff8fb8', 0],
    ['#5aa9ff', -1.5],
  ];
  for (const [c, off] of tail) p.fill(c, line(13 + off * 0.6, 6 + off * 0.8, 1.5 + off * 0.6, 14.6 + off * 0.8, 1.6));
  p.fill('#ffd84a', star(14.5, 5.4, 5.2, 2.3, 5));
  p.recolor('#ffd84a', '#e0a21c', and(star(14.5, 5.4, 5.2, 2.3, 5), below(6.8)));
  p.fill('#fff3a8', circle(13.6, 4.6, 1.1));
  p.dots('#ffffff', [
    [3, 3],
    [8, 1],
    [18, 12],
    [11, 13],
    [6, 8],
  ]);
  return p.done('Shooting Star');
}

function magicWand() {
  const p = new Pix(18, 18);
  p.fill('#4b3a7a', line(3, 15, 11.5, 6.5, 1.5));
  p.fill('#ffc44d', or(line(3, 15, 4.6, 13.4, 1.6), line(8.2, 9.8, 9.2, 8.8, 1.6)));
  p.fill('#ffd84a', star(12.5, 5.5, 4.4, 1.9, 5, -Math.PI / 2 + 0.25));
  p.recolor('#ffd84a', '#e0a21c', and(star(12.5, 5.5, 4.4, 1.9, 5, -Math.PI / 2 + 0.25), below(6.8)));
  p.fill('#fff3a8', circle(12, 4.9, 0.9));
  p.fill('#ff8fb8', or(star(4, 4, 1.8, 0.6, 4), star(16, 13, 1.8, 0.6, 4)));
  p.fill('#bfe6ff', or(star(9, 15.5, 1.4, 0.5, 4), star(16.4, 1.6, 1.3, 0.5, 4)));
  p.dots('#ffffff', [
    [7, 3],
    [14, 10],
    [1, 9],
  ]);
  return p.done('Magic Wand');
}

const spellBook = () =>
  sprite(
    'Spell Book',
    ['...y.....', '..yly....', '...y....u', '........v', '..xxxx..y', '.xxxxxxxx', 'xaaaaxxxW', 'xxxxxxxxW', 'xaaaxaaxW', 'xxxxxxxxW', 'xaaaaaxxW', 'VVxxxxxxW', 'VVVVVVVVV', '.VVVVVVVV'],
    'M',
  );

const treasure = () =>
  sprite(
    'Treasure Chest',
    ['..y...r..', '...l....b', '....nnnnn', '..nnNnnnn', '.nnnznnnn', 'nnnnznnnn', 'NNNNzNNNN', 'zzzzzzzzz', 'nnnnznnzz', 'nnnnznnzk', 'nnnnznnzz', 'nnnnznnnn', 'NNNNzNNNN', '.NNNZNNNN'],
    'M',
  );

function floatingIsland() {
  const p = new Pix(21, 19);
  p.fill('#ffffff', or(ellipse(3.5, 4, 3, 1.3), ellipse(5.5, 3.2, 2, 1.2), ellipse(17.5, 2.5, 2.8, 1.1)));
  p.fill('#e6e0ef', or(and(ellipse(3.5, 4, 3, 1.3), below(4.4)), and(ellipse(17.5, 2.5, 2.8, 1.1), below(2.9))));
  const rock = poly([
    [1.5, 10],
    [19.5, 10],
    [15, 14],
    [11.5, 18.6],
    [8.5, 15],
    [4.5, 13],
  ]);
  p.fill('#8a5a3c', rock);
  p.recolor('#8a5a3c', '#c98b5a', and(rock, above(12)));
  p.recolor(['#8a5a3c', '#c98b5a'], '#5d4030', and(rock, (x, y) => (Math.floor(x) * 3 + Math.floor(y) * 5) % 11 === 0));
  p.fill('#5cc97a', ellipse(10.5, 9.6, 9.3, 1.7));
  p.recolor('#5cc97a', '#2f9e5a', below(10.2));
  p.fill('#5aa9ff', rect(16.2, 9.5, 17.2, 17));
  p.fill('#bfe6ff', rect(16.6, 12, 17.2, 13));
  p.fill('#ffffff', ellipse(16.7, 17.4, 1.6, 0.8));
  p.fill('#8a5a3c', rect(5.6, 5, 6.6, 9));
  p.fill('#2f9e5a', or(circle(6, 4.6, 2.4), circle(4.6, 5.8, 1.6), circle(7.5, 5.8, 1.6)));
  p.fill('#ff8fb8', or(circle(5.2, 3.8, 0.6), circle(7, 5.2, 0.6)));
  p.fill('#fff6dc', rect(10.5, 6, 14.4, 9));
  p.fill('#f0466b', poly([
    [9.6, 6.4],
    [12.45, 3.2],
    [15.3, 6.4],
  ]));
  p.fill('#5aa9ff', rect(11.4, 7, 12.4, 8));
  p.fill('#8a5a3c', rect(13, 7.2, 13.9, 9));
  return p.done('Floating Island');
}

const jellyfish = () =>
  sprite(
    'Jellyfish',
    [
      'dddddppp',
      'dddppqqp',
      'ddpqqppp',
      'dppqpppp',
      'dppppkpp',
      'pqpppppp',
      'PPpppppk',
      'PPPPPPPP',
      'dpdvdpdv',
      'pdvdpdvd',
      'dpdvdpdv',
      'ddpdvdpd',
      'dpddvdpd',
      'ddpddvdd',
      'dlddddld',
      'dddddddd',
    ],
    'm',
  );

const ghost = () =>
  sprite(
    'Friendly Ghost',
    ['ddddd.ld', 'dddddwww', 'dddwwwww', 'ddwwwwww', 'dwwwwwww', 'dwwwkkww', 'dwwwkkww', 'dwpwwwww', 'wwwwwwwk', 'wwwwwwww', 'Wwwwwwww', 'Wwwwwwww', 'WWwwwwww', 'WwwwWwww', 'dWwdwWwd', 'ldddddld'],
    'm',
  );

const genieLamp = () =>
  sprite('Genie Lamp', [
    '.........v.........',
    '........vuv........',
    '.........v.........',
    '........zzz........',
    '.......zzlzz.......',
    '.ZZZ.zzzzzzzzz.....',
    'Z...ZzzlzzzzzzzZ...',
    'Z...zzzzzrzzzzzzzZZ',
    '.Z..zzzzzzzzzzzzZ..',
    '..ZZZzzzzzzzzzZ....',
    '.......zzzzz.......',
    '.....ZZZZZZZZZ.....',
  ]);

function ringedPlanet() {
  const p = new Pix(21, 16);
  const tilt = -0.28;
  const ring = and(ellipse(10.5, 8.3, 10.2, 2.7, tilt), not(ellipse(10.5, 8.3, 7.4, 1.5, tilt)));
  const behind = (x: number, y: number) => y - 8.3 < Math.tan(tilt) * (x - 10.5);
  p.fill('#ffc44d', and(ring, behind));
  p.bands(1.6, 15, ['#ff9fd0', '#ffb3cf', '#e6b3ff', '#c9a0ff', '#b79cff', '#9a86f0'], circle(10.5, 8.3, 6.6));
  p.recolor('*', '#ffe3f0', and(circle(10.5, 8.3, 6.6), circle(8.2, 5.6, 1.4)));
  p.fill('#ffd84a', and(ring, not(behind)));
  p.recolor('#ffd84a', '#e0a21c', and(ring, not(behind), not(ellipse(10.5, 8.3, 9.2, 2.2, tilt))));
  p.dots('#ffffff', [
    [1, 1],
    [19, 2],
    [2, 13],
    [18, 14],
    [15, 0],
  ]);
  return p.done('Ringed Planet');
}

const rocket = () =>
  sprite(
    'Rocket',
    ['.......r', '......rr', '.....rrr', '.....www', '....wwww', '....wwbb', '....wbcc', '....wwbb', '....wwww', '....rrrr', '....wwww', '...rwwww', '..rrwwww', '.rrrwwww', '.rr..aaa', '.....oyy', '......oy', '.......o'],
    'm',
  );

const lantern = () =>
  sprite(
    'Magic Lantern',
    ['......k', '.....k.', '....kkk', '...ZZZZ', '..ZZZZZ', '..Zlyyy', 'l.Zlyyo', '..Zlyoo', 'l.Zlyor', '..Zlyyy', '..Zllll', '..ZZZZZ', '...ZZZZ', '....ZZZ'],
    'm',
  );

const crystalGem = () =>
  sprite(
    'Crystal Gem',
    ['w...bcccw', '...bbccwc', '..bbbccwc', 'BBBBBBBBB', '.bbbcccwc', '..bbccwcc', '...bbcwcc', '....bbcwc', '.....bbcw', '......bbc', '.......bc', '........b'],
    'm',
  );

const wizardCat = () =>
  sprite(
    'Wizard Cat',
    ['........v', '.......vv', '......vvy', '......vyy', '.....vvvy', '....vvvvv', '..zzzzzzz', '.VVVVVVVV', '..kkkkkkk', '.kkkkkkkk', '.kkzzzkkk', '.kkzkzkkk', '.kkzzzkkk', '.kkkkkkkp', 'w.kkkkkKk', '...kkkkkk', '.....kkkk'],
    'm',
  );

export const W4: (() => Picture)[] = [
  unicorn,
  potion,
  crystalBall,
  wizardHat,
  dragon,
  mermaidTail,
  fairyHouse,
  shootingStar,
  magicWand,
  spellBook,
  treasure,
  floatingIsland,
  jellyfish,
  ghost,
  genieLamp,
  ringedPlanet,
  rocket,
  lantern,
  crystalGem,
  wizardCat,
];
