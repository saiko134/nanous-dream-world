/**
 * World 1 — Cozy Beginnings (8–15 objects).
 * Coordinates: floor x∈[0,W] (right wall runs along x), z∈[0,D] (left wall
 * runs along z). r: 0 = back against the right wall, 1 = back against the left wall.
 */
import type { RoomDef } from '../roomDef';
import { atL, atR, free, onTop, row, shelf, wallL, wallR, bookcase } from './prefabs';

export const WORLD1: RoomDef[] = [
  {
    name: 'Cozy Bedroom',
    size: [4.4, 4.0],
    wallH: 3.2,
    theme: { floor: 'wood', floorColor: '#ecc9a6', wall: 'stripes', wallColor: '#ffe1ea', wallColor2: '#ffd2e0', wallR: 'dots', wallRColor: '#fde7ee', wallRColor2: '#f7c5d6', trim: '#fff6ef', base: '#f0c2d2', sky: 'day' },
    openings: [
      { wall: 'R', at: 3.65, kind: 'window', w: 1.0, h: 1.25, y: 1.15 },
      { wall: 'L', at: 3.35, kind: 'door', w: 0.92 },
    ],
    items: [
      { id: 'bed', k: 'bed', x: 1.75, z: 1.12 },
      { k: 'pillow', on: 'bed', x: -0.34, z: -0.72 },
      { k: 'pillow', on: 'bed', x: 0.34, z: -0.72 },
      { k: 'teddy', on: 'bed', x: 0.38, z: 0.32, r: 0.5 },
      { id: 'ns', k: 'nightstand', x: 2.9, z: 0.3 },
      { k: 'tableLamp', on: 'ns' },
      { k: 'rugRound', x: 2.05, z: 2.75 },
      { id: 'dresser', k: 'dresser', x: 0.32, z: 1.85, r: 1, c: 1 },
      { k: 'flowerVase', on: 'dresser', x: -0.35, z: 0.02 },
      { k: 'mirror', wall: 'L', at: 1.85, y: 1.35 },
      { k: 'frame', wall: 'R', at: 1.75, y: 1.55 },
      { id: 'shelf', k: 'wallShelf', wall: 'L', at: 0.7, y: 1.85 },
      { k: 'plantSmall', on: 'shelf', x: 0.22 },
      { id: 'catbed', k: 'catBed', x: 3.65, z: 3.2, r: 0.5 },
    ],
    cat: [
      { on: 'catbed', x: 0, z: 0, y: -0.17, pose: 'sleep', r: 0.5 },
      { on: 'bed', x: -0.2, z: 0.45, pose: 'loaf', r: 0.4 },
      { x: 2.2, z: 2.7, pose: 'sit' },
    ],
  },
  {
    name: 'Pink Bathroom',
    size: [4.4, 4.0],
    wallH: 3.2,
    theme: { floor: 'tile', floorColor: '#fff0f5', floorColor2: '#f4cad9', wall: 'tiles', wallColor: '#ffd9e6', wallColor2: '#ffeef4', wallR: 'plain', wallRColor: '#fde3ec', trim: '#ffffff', base: '#efc0d0', sky: 'day' },
    openings: [
      { wall: 'R', at: 2.95, kind: 'round', w: 0.9, y: 1.55 },
      { wall: 'L', at: 3.3, kind: 'door', w: 0.92 },
    ],
    items: [
      atR('bathtub', 1.15, { id: 'tub' }),
      wallR('clock', 1.15, 1.75, { c: 0 }),
      free('bathMat', 1.15, 1.32),
      atL('washbasin', 1.35, { id: 'basin' }),
      wallL('mirror', 1.35, 1.25),
      onTop('basin', 'toothCup', -0.25, 0.02),
      onTop('basin', 'bottles', 0.22, 0.02),
      atR('toilet', 3.75),
      ...shelf('towelShelf', 'R', 2.95, 0.95, ['towels', 'duck']),
      free('plantBig', 3.85, 3.5),
      free('laundry', 0.42, 2.45),
    ],
    cat: [
      { x: 1.15, z: 1.35, pose: 'loaf' },
      { x: 2.4, z: 2.6, pose: 'sit' },
    ],
  },
  {
    name: 'Morning Kitchen',
    size: [4.4, 4.0],
    wallH: 3.2,
    theme: { floor: 'checker', floorColor: '#fff6ea', floorColor2: '#f5d7c8', wall: 'tiles', wallColor: '#fff0d8', wallColor2: '#ffe3bc', wallR: 'tiles', wallRColor: '#fff0d8', wallRColor2: '#ffe3bc', trim: '#fffaf2', base: '#f1cdb1', sky: 'dawn' },
    openings: [
      { wall: 'R', at: 2.6, kind: 'window', w: 0.9, h: 1.1, y: 1.35 },
      { wall: 'L', at: 3.3, kind: 'door', w: 0.92 },
    ],
    items: [
      atR('counter', 0.55, { id: 'counter' }),
      onTop('counter', 'toaster', -0.22),
      onTop('counter', 'coffeeMachine', 0.25),
      atR('stove', 1.5, { id: 'stove' }),
      onTop('stove', 'kettle', -0.2),
      atR('sinkCounter', 2.5),
      atR('fridge', 3.6, { c: 0 }),
      wallR('wallCabinet', 0.55, 1.6),
      wallR('wallCabinet', 1.55, 1.6),
      free('roundTable', 2.0, 2.65, { id: 'table' }),
      onTop('table', 'fruitBowl', 0.0, -0.08),
      onTop('table', 'mug', 0.22, 0.2),
      free('chair', 1.25, 2.65, { r: 1 }),
      free('chair', 2.75, 2.65, { r: 3 }),
    ],
    cat: [
      { x: 2.0, z: 3.4, pose: 'sit' },
      { x: 3.5, z: 1.5, pose: 'loaf' },
    ],
  },
  {
    name: 'Creative Study',
    size: [4.4, 4.0],
    wallH: 3.2,
    theme: { floor: 'carpet', floorColor: '#e8defc', wall: 'panel', wallColor: '#efe6ff', wallColor2: '#f8f3ff', wallR: 'stars', wallRColor: '#e9e0ff', wallRColor2: '#c9b6ff', trim: '#ffffff', base: '#cdbdf2', sky: 'day' },
    openings: [
      { wall: 'R', at: 1.45, kind: 'window', w: 1.2, h: 1.25, y: 1.2 },
      { wall: 'L', at: 3.3, kind: 'door', w: 0.92 },
    ],
    items: [
      atR('desk', 1.45, { id: 'desk', c: 0 }),
      onTop('desk', 'laptop', 0.02, 0.02),
      onTop('desk', 'deskLamp', -0.52, -0.08),
      onTop('desk', 'penCup', 0.5, -0.05),
      free('chair', 1.45, 1.2, { r: 2 }),
      ...bookcase('bc', atL('bookcase', 0.95), [[], ['books'], ['bookStack', 'plantSmall'], [], ['globe']]),
      wallL('frameTall', 2.1, 1.35),
      free('rugRect', 2.25, 2.75),
      free('easel', 3.4, 2.65, { r: 0.5 }),
      free('plantBig', 3.85, 0.45),
    ],
    cat: [
      { x: 2.2, z: 2.8, pose: 'loaf' },
      { on: 'desk', x: 0.45, z: 0.12, pose: 'loaf', r: 0.2 },
    ],
  },
  {
    name: 'Cozy Living Room',
    size: [4.4, 4.0],
    wallH: 3.2,
    theme: { floor: 'wood', floorColor: '#d9b28c', wall: 'damask', wallColor: '#ffe6d6', wallColor2: '#ffd4bd', wallR: 'damask', wallRColor: '#ffe6d6', wallRColor2: '#ffd4bd', trim: '#fff7ee', base: '#e9b9a0', sky: 'sunset' },
    openings: [
      { wall: 'R', at: 3.45, kind: 'window', w: 1.05, h: 1.3, y: 1.15 },
      { wall: 'L', at: 3.35, kind: 'door', w: 0.92 },
    ],
    items: [
      atR('sofa', 1.45, { id: 'sofa', c: 0 }),
      onTop('sofa', 'cushion', -0.55, -0.12),
      onTop('sofa', 'heartCushion', 0.55, -0.12),
      ...shelf('ls', 'R', 1.45, 1.6, ['books', 'plantSmall']),
      free('rugRect', 1.55, 1.85),
      free('coffeeTable', 1.55, 1.85, { id: 'ct' }),
      onTop('ct', 'candles', -0.28, 0),
      atL('fireplace', 2.0, { id: 'fp' }),
      onTop('fp', 'lantern', -0.55, 0.0),
      wallL('frame', 2.0, 1.75),
      onTop('fp', 'plantSmall', 0.58, 0.0),
      free('armchair', 3.4, 2.0, { r: 3 }),
      free('floorLamp', 3.95, 0.45),
    ],
    cat: [
      { on: 'sofa', x: 0, z: 0.1, pose: 'sleep', r: 0.6 },
      { x: 1.9, z: 2.9, pose: 'loaf' },
    ],
  },
];
