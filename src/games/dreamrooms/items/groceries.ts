/**
 * The groceries of Fridge Dreams, small enough for the shelves and tables of
 * Dream Rooms. One package is one cell there; here a cell is about 15 cm.
 */
import type { ItemDef } from '../itemTypes';
import { GOODS, type GoodId } from '../../fridgedreams/goods';
import { COLORS, depthOf, MODELS } from '../../fridgedreams/models';
import { item, tint, WOOD } from './outkit';

/** some of the same, side by side, just as in a shop */
function facing(id: GoodId, n = 1, cell = 0.15, name?: string): ItemDef {
  const d = GOODS[id];
  const depth = Math.min(depthOf(d.n), 1.5);
  const w = d.w * cell;
  return item(name ?? d.name, d.mat, [w * n + 0.01, d.h * cell, depth * cell + 0.01], COLORS[id].slice(0, 4), (b, c) => {
    const v = Math.max(0, COLORS[id].indexOf(c));
    for (let i = 0; i < n; i++) b.within(cell, [(i - (n - 1) / 2) * w, 0, 0], () => MODELS[id](b, c, depth, v));
  }, { mount: 'surface' });
}

/** a wooden tray full of fruit */
function tray(id: GoodId, name: string): ItemDef {
  return item(name, 'wood', [0.52, 0.26, 0.36], COLORS[id].slice(0, 3), (b, c) => {
    const v = Math.max(0, COLORS[id].indexOf(c));
    b.box(0.5, 0.03, 0.34, { y: 0.02, color: tint(WOOD.birch, -0.08), r: 0 });
    for (const s of [-1, 1]) {
      b.box(0.5, 0.1, 0.02, { y: 0.06, z: s * 0.16, color: WOOD.birch, r: 0.005 });
      b.box(0.02, 0.12, 0.34, { x: s * 0.24, y: 0.065, color: tint(WOOD.birch, -0.05), r: 0.005 });
    }
    for (let i = 0; i < 6; i++) b.within(0.135, [-0.155 + (i % 3) * 0.155, 0.045, i < 3 ? -0.075 : 0.075], () => MODELS[id](b, c, 0.88, v), i);
    for (let i = 0; i < 2; i++) b.within(0.13, [-0.08 + i * 0.16, 0.15, 0], () => MODELS[id](b, c, 0.88, v), i * 2);
  }, { mount: 'surface' });
}

export const GROCERIES: Record<string, ItemDef> = {
  gMilk: facing('milk', 2),
  gJuice: facing('juice', 2),
  gSoda: facing('soda', 3),
  gBottle: facing('bottle', 2),
  gCola: facing('cola', 2, 0.13),
  gWater: facing('sixpack', 1),
  gYoghurt: facing('yoghurt', 3),
  gJam: facing('jam', 3),
  gHoney: facing('honey', 3),
  gTin: facing('tin', 3),
  gSoup: facing('soup', 3),
  gSpice: facing('spice', 3, 0.12),
  gCoffee: facing('coffee', 2),
  gPeanut: facing('peanut', 2),
  gPickles: facing('pickles', 2),
  gKetchup: facing('ketchup', 2),
  gPasta: facing('pasta', 2),
  gSpaghetti: facing('spaghetti', 3, 0.13),
  gFlour: facing('flour', 2),
  gOil: facing('oil', 2),
  gRice: facing('rice', 1),
  gCereal: facing('cereal', 1, 0.13),
  gCrackers: facing('crackers', 1),
  gCrisps: facing('crisps', 2),
  gBiscuits: facing('biscuits', 1),
  gCandy: facing('candy', 1),
  gChocolate: facing('chocolate', 3),
  gButter: facing('butter', 2),
  gCheese: facing('cheese', 1),
  gEggs: facing('eggs', 1),
  gBread: facing('bread', 1),
  gBaguette: facing('baguette', 1),
  gCanPyramid: facing('canPyramid', 1),
  gSandwich: facing('sandwich', 1),
  gLunchbox: facing('lunchbox', 1),
  gMacarons: facing('macarons', 1, 0.13, 'Box of Macarons'),
  gDonuts: facing('donuts', 1, 0.13, 'Box of Donuts'),
  gCake: facing('cake', 1),
  gTierCake: facing('tierCake', 1),
  gCastleCake: facing('castleCake', 1),
  gJelly: facing('jelly', 1),
  gCroissants: facing('croissants', 1),
  gMuffin: facing('muffin', 2, 0.14),
  gCupcake: facing('cupcake', 2, 0.14),
  gPizza: facing('pizza', 1, 0.13),
  gMelon: facing('melon', 1),
  gLettuce: facing('lettuce', 1, 0.13),
  gGrapes: facing('grapes', 1),
  gBananas: facing('bananas', 1),
  gSaladBowl: facing('saladBowl', 1),
  gFruitBowl: facing('fruitBowl', 1, 0.13),
  gFeast: facing('feast', 1),
  gChicken: facing('chicken', 1),
  gSausages: facing('sausages', 1, 0.12),
  gFish: facing('fish', 1),
  gSushiBoat: facing('sushiBoat', 1),
  gSmoothie: facing('smoothie', 2, 0.14),
  gIcedTea: facing('lemonSet', 1),
  gKeg: facing('keg', 1),
  gJug: facing('jug', 1, 0.14),
  gThermos: facing('thermosSet', 1, 0.14),
  gIceCups: facing('icecup', 3, 0.13),
  gVeggieBox: facing('veggieBox', 1, 0.16),
  trayApples: tray('apple', 'Tray of Apples'),
  trayOranges: tray('orange', 'Tray of Oranges'),
  trayLemons: tray('lemon', 'Tray of Lemons'),
  trayTomatoes: tray('tomato', 'Tray of Tomatoes'),
  trayPeppers: tray('pepper', 'Tray of Peppers'),
  trayOnions: tray('onion', 'Tray of Onions'),
  trayAvocados: tray('avocado', 'Tray of Avocados'),
};
