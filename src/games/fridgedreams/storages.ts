/**
 * Fridge Dreams — where everything goes. A fridge is only one of eight places:
 * each has its own compartments and only takes what really belongs there, so
 * nobody has to put frozen peas in a picnic hamper. Facts only; what a place
 * looks like is in cabinets.ts.
 */
import type { GoodId } from './goods';

export type StorageId = 'fridge' | 'pantry' | 'market' | 'bakery' | 'icecart' | 'drinks' | 'hamper' | 'lunch';

export interface Storage {
  /** "Drag the groceries into the …" */
  name: string;
  /** shown the first time you meet it */
  title: string;
  hint: string;
  /** where the green compartments are for */
  fresh: string;
  /** scenery behind it */
  scene: 'kitchen' | 'shop' | 'outside';
  goods: readonly GoodId[];
}

const list = (s: string) => s.split(/\s+/) as GoodId[];

export const STORAGES: Record<StorageId, Storage> = {
  fridge: {
    name: 'fridge',
    title: 'The fridge',
    hint: 'Blue is the freezer, green the veggie drawer.',
    fresh: 'The drawer is for fruit & veggies',
    scene: 'kitchen',
    goods: list(`yoghurt jam butter pudding dip waxCheese apple orange tomato avocado pepper lemon cupcake milk juice bottle ketchup pickles corn
      cola wine celery eggplant broccoli asparagus smoothie whipped icedCoffee icedTea eggs sushi cheeseSlices bacon fish berries mushrooms sandwich
      lunchbox carrots grapes radish kiwis ravioli shrimp pizza cucumber macarons sausages lasagna quiche melon lettuce pot bento cake chicken jelly
      saladBowl sixpack jug feast fruitBowl cheese teapot tierCake dessert cheeseTower sushiBoat castleCake lemonSet pie
      icecup icePack icepops frozenFruit snowman peas gelato iceCubes fishFingers iceSandwich frozenPizza dumplings iceCake penguinIce snowCastle`),
  },
  pantry: {
    name: 'cupboard',
    title: 'The kitchen cupboard',
    hint: 'Jars and boxes on the shelves, veggies in the green crate.',
    fresh: 'The crate is for fruit & veggies',
    scene: 'kitchen',
    goods: list(`jam honey soup spice coffee peanut tin onion lemon apple orange tomato pasta flour oil popcorn crisps chocolate pickles ketchup juice
      icedTea spaghetti wine cola bread crackers rice biscuits candy baguette bananas potatoes pumpkin cereal cookieJar crate sixpack canPyramid jamTrio
      soda muffin breadBasket thermosSet`),
  },
  market: {
    name: 'market stall',
    title: 'The market stall',
    hint: 'Fruit and veggies fit anywhere, the rest stays out of the green crates.',
    fresh: 'The crates are for fruit & veggies',
    scene: 'outside',
    goods: list(`apple orange tomato avocado pepper lemon onion honey jam waxCheese pineapple corn eggplant broccoli asparagus celery flowers eggs
      berries mushrooms carrots grapes radish kiwis bread cucumber baguette melon lettuce pumpkin potatoes fruitBowl breadBasket bananas cheese
      cheeseTower veggieBox jamTrio fish shrimp`),
  },
  bakery: {
    name: 'bakery',
    title: 'The bakery',
    hint: 'Boxes and tins can be stacked. Cream cakes can not!',
    fresh: '',
    scene: 'shop',
    goods: list(`muffin cupcake honey pudding chocolate icedCoffee croissants bread pie biscuits candy sandwich macarons donuts baguette quiche cake jelly
      cookieJar breadBasket tierCake castleCake dessert toaster teapot jamTrio jam milk`),
  },
  icecart: {
    name: 'ice cream cart',
    title: 'The ice cream cart',
    hint: 'Frozen treats in the blue part, toppings on the shelf.',
    fresh: '',
    scene: 'outside',
    goods: list(`icecup icePack icepops frozenFruit snowman peas gelato iceCubes fishFingers iceSandwich frozenPizza dumplings iceCake penguinIce snowCastle
      whipped candy chocolate berries honey jam biscuits muffin cookieJar`),
  },
  drinks: {
    name: 'drinks cooler',
    title: 'The drinks cooler',
    hint: 'Crates carry a lot. Bottles carry nothing.',
    fresh: 'The crate is for fruit',
    scene: 'shop',
    goods: list(`soda juice bottle cola wine milk smoothie icedCoffee icedTea sixpack jug crate keg lemonSet thermosSet teapot lemon orange apple berries
      kiwis grapes iceCubes icePack icepops frozenFruit coffee honey`),
  },
  hamper: {
    name: 'picnic hamper',
    title: 'The picnic hamper',
    hint: 'Everything for a day out, with a cool blue corner for the ice.',
    fresh: 'This corner is for fruit & veggies',
    scene: 'outside',
    goods: list(`sandwich apple orange tomato lemon grapes berries bananas soda juice bottle icedTea cheese waxCheese baguette bread croissants cupcake muffin
      donuts chocolate crisps pie jam honey dip saladBowl eggs sausages crackers biscuits lunchbox thermosSet lemonSet melon kiwis cucumber ketchup
      icepops icecup icePack gelato iceCubes picnic cookieJar corn pepper`),
  },
  lunch: {
    name: 'lunch box',
    title: 'The big lunch box',
    hint: 'Sandwiches and snacks up top, fruit in the green corner.',
    fresh: 'This corner is for fruit & veggies',
    scene: 'kitchen',
    goods: list(`sandwich sushi bento sushiBoat lunchbox apple orange lemon tomato avocado pepper carrots grapes berries kiwis radish cucumber broccoli corn
      yoghurt pudding dip waxCheese cheeseSlices eggs crackers muffin cupcake juice milk icedTea chocolate crisps shrimp ravioli mushrooms biscuits soda
      candy bread bananas jam`),
  },
};
export const STORAGE_IDS = Object.keys(STORAGES) as StorageId[];

const CODE: Record<string, StorageId> = { F: 'fridge', P: 'pantry', M: 'market', B: 'bakery', I: 'icecart', D: 'drinks', H: 'hamper', L: 'lunch' };

/** every level: where it goes, and the groceries it is about (these turn up first) */
const PLAN: string[] = [
  /* First Groceries */
  'F milk butter yoghurt', 'P cereal bread jam coffee', 'M apple orange bananas grapes', 'D juice orange bottle', 'L sandwich apple juice',
  'B croissants muffin bread', 'F eggs butter bacon', 'M cheese waxCheese baguette', 'D bottle lemonSet lemon', 'F saladBowl tomato cucumber lettuce',
  'H berries muffin lemonSet', 'P jam jamTrio honey peanut', 'M bananas pineapple apple', 'P soup canPyramid crackers', 'I icecup icepops gelato',
  'D soda cola sixpack', 'B pie muffin honey', 'M carrots celery radish veggieBox', 'H sandwich grapes baguette', 'F smoothie berries kiwis',
  'P bread honey peanut jam', 'F milk whipped icedCoffee', 'I frozenFruit icePack snowman', 'P crisps popcorn candy chocolate', 'F milk eggs cheese juice',
  /* Market Day */
  'M apple tomato eggs corn', 'P flour rice bread', 'M fish shrimp lemon', 'D orange lemon juice lemonSet', 'F tomato ketchup ravioli lasagna',
  'M lettuce celery cucumber broccoli', 'P honey jam jamTrio', 'M cheese cheeseTower waxCheese', 'F mushrooms eggs butter', 'M pumpkin potatoes onion',
  'H melon berries bottle', 'B donuts bread croissants baguette', 'P oil pickles baguette crackers', 'M pepper corn avocado', 'P popcorn crisps soda',
  'P potatoes onion soup', 'M berries grapes flowers', 'F asparagus dip broccoli', 'F bacon sandwich sausages cheeseSlices', 'D wine juice bottle',
  'P pickles jam soup', 'F milk cheese butter yoghurt', 'M apple orange pineapple', 'P soup onion canPyramid potatoes', 'M melon eggs lettuce cheese',
  /* Party Time */
  'B cake cupcake castleCake', 'P popcorn crisps candy', 'F pizza cola dip', 'I icecup gelato whipped snowman', 'D smoothie bottle lemonSet iceCubes',
  'F avocado dip tomato corn', 'B cupcake muffin tierCake', 'D soda sixpack cola', 'F cheese grapes cheeseTower', 'H sausages ketchup corn',
  'P cookieJar candy crisps chocolate', 'I icepops icecup penguinIce', 'B donuts macarons pie', 'F ketchup cheeseSlices pickles', 'D bottle jug lemon wine',
  'P crisps biscuits cola', 'F berries cheese dip', 'H picnic sandwich melon lemonSet', 'B chocolate biscuits dessert', 'D wine keg crate',
  'P popcorn soda candy', 'B candy macarons cupcake', 'B quiche croissants toaster jam', 'F pudding pizza cake', 'F tierCake jug dessert jelly',
  /* World Kitchen */
  'L sushi sushiBoat shrimp', 'P pasta spaghetti oil', 'P spice rice onion', 'F dumplings sushi shrimp', 'F bacon cheese wine pickles',
  'P soup spaghetti canPyramid', 'F tomato cucumber cheese saladBowl', 'B croissants bread icedCoffee', 'P spaghetti pasta spice soup', 'D smoothie milk icedTea',
  'L bento sushi cucumber', 'F dip tomato ravioli', 'P pickles spice jamTrio', 'B donuts chocolate toaster', 'L avocado shrimp cucumber',
  'F cheese cheeseTower waxCheese milk', 'B toaster biscuits honey', 'I gelato icecup iceSandwich', 'P rice spice tin oil', 'D icedTea icedCoffee teapot',
  'F fish fishFingers peas lemon', 'L sandwich cucumber dip', 'B toaster honey croissants', 'P spice rice oil tin', 'F sushi lasagna cheese pot',
  /* Nanou's Feast */
  'F eggs cheese smoothie berries', 'B tierCake castleCake pie', 'P honey biscuits crate', 'B macarons tierCake teapot', 'F dessert pudding jelly',
  'F chicken wine lasagna', 'D jug wine lemonSet', 'F chicken wine quiche', 'M flowers berries melon eggs', 'F shrimp fish feast',
  'B macarons donuts dessert', 'F feast wine cake', 'P pasta oil spice canPyramid', 'I snowCastle iceCake penguinIce', 'H picnic lemonSet melon pie',
  'B chocolate cookieJar candy', 'P tin coffee biscuits', 'B breadBasket bread pie', 'P jamTrio cookieJar honey cereal', 'L bento sandwich grapes',
  'F feast chicken saladBowl', 'I iceCake gelato frozenPizza', 'B tierCake castleCake cake', 'P crate breadBasket canPyramid cereal cookieJar', 'F feast tierCake chicken jug jelly',
];

export const storageOf = (index: number): StorageId => CODE[(PLAN[index] ?? 'F').charAt(0)];
export const fridgeTheme = (index: number): GoodId[] => (PLAN[index] ?? 'F milk').split(' ').slice(1) as GoodId[];
