/**
 * Dudley's furniture shop: everything his house can be filled with. The
 * models live in the big library of Dream Rooms and in src/home/models.ts;
 * here is what it is called, what it costs and when the shop sells it.
 */
import { BOSS_NAMES, type BossKind } from './bosses';
import { VOLUMES, type Volume } from './album';
import type { SkinId } from './cosmetics';
import { DECOR, FRIEND_TOP, friendReward, type Decor, type FriendReward, type RoomId } from './home';

export type Cat = 'seat' | 'table' | 'plant' | 'tech' | 'light' | 'wall' | 'rug' | 'small' | 'kitchen' | 'bath' | 'toy' | 'friend' | 'garden' | 'dream' | 'prize';
/** the departments of the shop, in the order of the shelves; `pic` is what hangs on the sign */
export const CATS: { id: Cat; name: string; pic: string }[] = [
  { id: 'seat', name: 'Seats & beds', pic: 'lSeat-sofa' },
  { id: 'tech', name: 'TV & music', pic: 'hTvRetro' },
  { id: 'plant', name: 'Plants', pic: 'monstera' },
  { id: 'table', name: 'Tables & shelves', pic: 'bookcase' },
  { id: 'light', name: 'Lights', pic: 'floorLamp' },
  { id: 'wall', name: 'On the wall', pic: 'mirror' },
  { id: 'rug', name: 'Rugs', pic: 'lRug-round' },
  { id: 'small', name: 'Little things', pic: 'snowGlobe' },
  { id: 'kitchen', name: 'Kitchen', pic: 'kSide-fridge' },
  { id: 'bath', name: 'Bathroom', pic: 'bTub-rose' },
  { id: 'toy', name: 'Toys', pic: 'nFriend-horse' },
  { id: 'friend', name: 'Friends', pic: 'puppy' },
  { id: 'garden', name: 'Garden', pic: 'gnome' },
  { id: 'dream', name: 'Dreamy', pic: 'xmasTree' },
  { id: 'prize', name: 'Prizes', pic: 'kBowl-gold' },
];

/** kind | name | price | house level before the shop sells it */
const SHOP: Record<Exclude<Cat, 'prize'>, string> = {
  seat: 'hBeanbag|Beanbag|90, hEgg|Egg Chair|280|3, hCanopy|Canopy Bed|560|5, zabuton|Floor Cushion|40, stool|Stool|45, pouf|Pouf|50, chair|Chair|60, bench|Little Bench|80, toadstoolSeat|Toadstool Seat|110, marshmallowSeat|Marshmallow Seat|140|2, lounger|Sun Lounger|160, cinemaSeat|Cinema Seat|180, trainSeat|Train Seat|200|2, bed|Bed|240, cloudSeat|Cloud Seat|260|4, heartBench|Lovers’ Bench|280|3, bigBed|Grand Bed|380|3, throne|Dream Throne|600|5',
  table:
    'crate|Fruit Crate|40, barrel|Barrel|60, sideTable|Side Table|60, nightstand|Nightstand|70, lowTable|Low Table|80, coffeeTable|Coffee Table|90, roundTable|Round Table|90, magazineRack|Magazine Rack|60, basket|Blanket Basket|50, bin|Paper Bin|40, coatRack|Coat Rack|90, consoleTable|Console Table|110, trunk|Travel Trunk|110, desk|Desk|140, lowShelf|Low Bookcase|140, toadstoolTable|Toadstool Table|150|2, diningTable|Dining Table|160, ladderShelf|Ladder Shelf|160, cookieTable|Cookie Table|160|3, dresser|Dresser|170, sideboard|Sideboard|180, giftTable|Gift Table|180|3, bookcase|Bookcase|220, wardrobe|Wardrobe|240, shopShelf|Shop Shelf|240|3, treasureChest|Treasure Chest|260|3, displayCase|Display Case|280|4, shopCounter|Shop Counter|300|4',
  plant:
    'hIvy|Hanging Ivy|90, hLivingWall|Living Wall|240|3, cactus|Cactus|30, plantSmall|Little Plant|35, succulents|Succulents|35, flowerVase|Flower Vase|40, tulips|Tulips|40, sunflower|Sunflower|40, herbBox|Herb Box|45, wateringCan|Watering Can|45, fern|Fern|50, orchid|Orchid|60, roseBouquet|Bouquet of Roses|60, lavender|Lavender Tub|60, flowerBucket|Flower Bucket|60, mushroom|Mushroom Stool|70, snakePlant|Snake Plant|70, pampas|Pampas Grass|70, bonsai|Bonsai|70, tallGrass|Tall Grass|60, reeds|Reeds|60, terrarium|Terrarium|90, coral|Coral|90|2, seaweed|Seaweed|90, monstera|Monstera|110, trellis|Rose Trellis|120, bamboo|Bamboo|120, palm|Palm|130, bigCactus|Big Cactus|140, giantFern|Giant Fern|140|2, vasePedestal|Vase on a Pillar|160|2, flowerColumn|Flower Column|180|3, lollipopTree|Lollipop Tree|320|4, cottonTree|Candy Floss Tree|320|4, heartTree|Heart Tree|420|5, cherryTree|Cherry Tree|640|6',
  tech: 'hTvRetro|Retro TV|120, hTvFlat|Flat TV|240, hTvCabinet|TV Cabinet|320|2, hGamer|Gaming Corner|380|3, hJukebox|Jukebox|460|4, hTvCinema|Home Cinema|620|5, headphones|Headphones|50, camera|Camera|60, radio|Radio|70, typewriter|Typewriter|70, deskFan|Little Fan|70, speaker|Speaker|80, micStand|Microphone|90, gameConsole|Game Console|110, amplifier|Amplifier|110, tvScreen|TV|160, recordPlayer|Record Player|120, laptop|Laptop|130, guitar|Guitar|130, projector|Projector|140, robotVacuum|Robot Vacuum|160, telescope|Telescope|260|3, drumKit|Drum Kit|360|4, cinemaScreen|Movie Screen|380|4, harp|Harp|420|5, piano|Piano|480|5',
  light:
    'hLightTree|Tree of Lights|260|3, teaLights|Tea Lights|30, candles|Candles|35, lantern|Lantern|55, deskLamp|Desk Lamp|55, tableLamp|Table Lamp|60, starLamp|Star Lamp|70, moonLamp|Moon Lamp|80, paperLantern|Paper Lantern|70, sconce|Wall Lamp|70, lavaLamp|Lava Lamp|80, wallCandles|Candle Ledge|80, mushroomLamp|Mushroom Lamp|90, floorLamp|Floor Lamp|100, crystalBall|Crystal Ball|110|2, jackLantern|Pumpkin Lantern|110, neonHeart|Neon Heart|120|2, tripodLamp|Tripod Lamp|130, fireflyJar|Jar of Fireflies|140|3, candelabra|Candelabra|160|2, stoneLantern|Stone Lantern|160|3, flowerLamp|Bluebell Lamp|170|3, lampPost|Street Lamp|180|2, starLamp2|Star Lamp Post|220|4, fireplace|Fireplace|420|3',
  wall: 'wallShelf|Wall Shelf|45, bunting|Bunting|50, pennants|Pennants|50, towelRail|Towel Rail|50, frameTall|Portrait|60, posterMountain|Mountain Poster|60, corkBoard|Memory Board|60, wreath|Flower Wreath|60, boxShelf|Box Shelf|60, coatHooks|Coat Hooks|60, wallPlant|Hanging Planter|70, macrame|Macramé|80, birdsWall|Porcelain Birds|80, mirror|Mirror|90, records|Wall Records|90, wallFan|Big Paper Fan|90, tapestry|Tapestry|110, wallCabinet|Wall Cabinet|110, sunMirror|Sun Mirror|120, shipWheel|Ship Wheel|120, guitarWall|Ukulele|120, shield|Royal Shield|130|3, cuckoo|Cuckoo Clock|140|2',
  rug: 'hRugPaw|Paw Rug|120, hRugMoon|Moon Rug|140|2, beachTowel|Beach Towel|50, rugRunner|Runner Rug|70, picnicBlanket|Picnic Blanket|80, rugRect|Rug|90, rosePetals|Rose Petals|90|2',
  small:
    'bookStack|Book Stack|25, letters|Letter Rack|30, books|Books|30, shells|Seashells|30, calendar|Desk Calendar|30, openBook|Open Book|35, pillow|Pillow|35, cushion|Cushion|35, blanket|Blanket|35, scrolls|Scrolls|35, diary|Secret Diary|35, penCup|Pencil Cup|25, bookRow|Row of Books|40, bookEnds|Cat Book Ends|40, photoFrame|Photo Frame|40, alarmClock|Alarm Clock|40, giftBox|Gift Box|40, paintSet|Paint Set|40, heartCushion|Heart Cushion|45, hourglass|Hourglass|50, kokeshi|Wooden Doll|50, handbag|Handbag|50, diffuser|Scent Diffuser|50, globe|Globe|60, piggyBank|Piggy Bank|60, compass|Compass|60, topHat|Magic Hat|60, runes|Rune Stones|60, daruma|Daruma|60, sunHat|Sun Hat|50, snowGlobe|Snow Globe|70, jewelryBox|Jewellery Box|70, sailboat|Model Sailboat|70, crystals|Crystal Cluster|80, chess|Chess Board|80, potions|Potions|80, eiffel|Little Eiffel Tower|80, musicBox|Music Box|90, ancientVase|Painted Vase|90, luckyCat|Lucky Cat|90, shipBottle|Ship in a Bottle|90, lighthouse|Little Lighthouse|90, sewingMachine|Sewing Machine|90, bookTower|Tower of Books|90, bust|Marble Bust|110|2, sculpture|Modern Sculpture|110|2, trophy|Trophy|120|3, tiara|Tiara|120|3, easel|Easel|130, goldCoins|Gold Coins|140|3, dressForm|Dress Form|150|2, wishStar|Wishing Star|160|3, magicLamp|Magic Lamp|160|4, dragonEgg|Dragon Egg|180|4, bigGlobe|Floor Globe|200|3, crownCushion|Crown|260|5',
  kitchen:
    'milkJug|Milk Jug|30, popcorn|Popcorn|30, mug|Mug|20, plates|Plates|30, jars|Jars|35, fruitBowl|Fruit Bowl|35, breadBasket|Bread Basket|35, cupcakes|Cupcakes|35, teapot|Teapot|35, kettle|Kettle|40, cookingPot|Soup Pot|40, spiceRack|Spice Rack|40, honeyPot|Honey Pot|40, pancakes|Pancakes|40, donuts|Donuts|40, pie|Cherry Pie|40, utensils|Cooking Spoons|30, veggieCrate|Veggie Crate|40, cookieJar|Cookie Jar|45, macarons|Macaron Tower|45, sundae|Ice Cream Sundae|45, lollipops|Lollipops|45, sushi|Sushi Board|45, cheeseBoard|Cheese Board|45, lemonade|Lemonade|45, toaster|Toaster|50, teaSet|Tea Set|50, cakeStand|Cake|60, blender|Smoothie Maker|60, mixer|Stand Mixer|70, coffeeMachine|Coffee Machine|90, counter|Counter|130, iceCreamFreezer|Gelato Freezer|320|4, weddingCake|Wedding Cake|380|5, chocolateFountain|Chocolate Fountain|480|6',
  bath: 'toothCup|Toothbrush Cup|25, soapDish|Soaps|25, towels|Towels|30, makeupBrushes|Makeup Brushes|35, lipsticks|Lipsticks|35, bathBombs|Bath Bombs|40, beachBall|Beach Ball|40, perfume|Perfume|45, standMirror|Table Mirror|60, lifebuoy|Lifebuoy|70, swimRing|Swim Ring|80, toilet|Toilet|120, paddlingPool|Paddling Pool|220|2',
  toy: 'hTunnel|Cat Tunnel|180|2, hWheel|Running Wheel|360|3, yarn|Yarn Basket|35, mouseToy|Clockwork Mouse|40, toyBlocks|Toy Blocks|40, stackRings|Stacking Rings|40, puzzleCube|Puzzle Cube|40, spinningTop|Spinning Top|40, football|Ball|40, toyCar|Toy Car|45, bunny|Bunny Plush|50, whale|Whale Plush|50, drum|Little Drum|50, dino|Dino Plush|60, robot|Toy Robot|60, catTeaser|Feather Wand|60, catnip|Catnip Planter|60, toyTrain|Toy Train|70, balloons|Balloons|90, giftPile|Pile of Presents|110, circusBall|Circus Ball|110, dollhouse|Doll House|160|2, scooter|Scooter|160, bicycle|Bicycle|240|2, catHouse|Cat House|320|3, carouselHorse|Carousel Horse|520|6, bumperCar|Bumper Car|520|6',
  friend:
    'hTank|Grand Aquarium|480|4, snail|Snail|60, ladybug|Ladybird|60, fishBowl|Goldfish Bowl|80, duckling|Duck|100, hedgehog|Hedgehog|110|2, chicken|Chicken|120, robin|Little Bird|120, aquarium|Aquarium|160, penguin|Penguin|160, puppy|Puppy|160|3, poodle|Poodle|180|3, sheep|Sheep|200|3, pig|Pig|200|3, parrotStand|Parrot on a Perch|220|3, ghost|Friendly Ghost|240|3, gummyBear|Gummy Bear|240|3, cow|Cow|260|4, fox|Fox|260|4, swan|Swan|260|3, alien|Little Alien|260|4, seahorse|Seahorse|280|4, reindeer|Reindeer|320|3, seaTurtle|Sea Turtle|320|4, octopus|Octopus|420|5, polarBear|Polar Bear|480|5, lion|Lion|520|6, giraffe|Giraffe|700|8, elephant|Elephant|700|8, tricera|Triceratops|700|7, sphinxCat|The Great Sphinx|900|9, trex|T-Rex|900|9',
  garden:
    'hFence|Picket Fence|40, hStones|Stepping Stones|50, hPond|Koi Pond|380|3, hGreenhouse|Little Greenhouse|520|5, gardenChair|Garden Chair|70, campChair|Camp Chair|80, logSeat|Log Seat|60, stump|Tree Stump|50, firewood|Firewood|50, bush|Bush|60, hedge|Box Hedge|70, gnome|Garden Gnome|90, mailbox|Letterbox|90, flowerBed|Flower Bed|90, roseBush|Rose Bush|90, clayPots|Clay Pots|70, wheelbarrow|Wheelbarrow|90, hayBale|Hay Bale|60, gardenTools|Garden Tools|60, gardenTable|Garden Table|110, tikiTorch|Garden Torch|80, parkBench|Park Bench|120, sunflowerRow|Sunflowers|120, beehive|Beehive|120, milkCan|Milk Churn|60, veggieBed|Vegetable Bed|130, scarecrow|Scarecrow|130, bbq|Barbecue|160, waterPump|Water Pump|140, birdBath|Bird Bath|180, campfire|Camp Fire|180|2, pineTree|Pine Tree|200, sandbox|Sandpit|200|2, tree|Tree|220, zenGarden|Zen Garden|220|3, seesaw|Seesaw|240|3, gardenArch|Rose Arch|260|3, appleTree|Fruit Tree|260|2, coconutPalm|Coconut Palm|260|3, acacia|Acacia Tree|300|4, trampoline|Trampoline|280|3, slide|Slide|340|3, tent|Tent|360|3, coop|Chicken Coop|360|3, swingSet|Swing Set|380|4, well|Wishing Well|380|4, tikiBar|Beach Bar|460|5, loveSwing|Swing for Two|480|6, fishFountain|Fish Fountain|520|5, windmill|Little Windmill|480|6, fountain|Fountain|620|7, tractor|Tractor|640|6',
  dream:
    'surfboard|Surfboard|110, candyCanes|Candy Canes|120, anchorBig|Big Anchor|180|2, nutcracker|Nutcracker|220, wagasa|Paper Parasol|240|3, dinoNest|Dino Nest|240|3, bigSnowman|Big Snowman|240, cauldronBig|Bubbling Cauldron|240|3, helm|Ship’s Wheel|260|3, taikoDrum|Taiko Drum|280|4, donutRing|Giant Doughnut|280|4, cannon|Cannon|320|4, astronaut|Space Cat|320|4, balloonCart|Balloon Cart|320|4, cupcakeTower|Giant Cupcake|340|4, xmasTree|Christmas Tree|360, hauntedTree|Crooked Tree|360|4, giantClam|Giant Clam|360|5, planetModel|Planet Model|360|5, prizeWheel|Wheel of Fortune|380|4, iceCreamTower|Giant Ice Cream|380|5, knight|Suit of Armour|420|5, candyFlossCart|Candy Floss Cart|420|5, torii|Torii Gate|460|6, sleigh|Sleigh|480|4, phoneBooth|Phone Box|520|6, rainbowArch|Rainbow|520|6, flyingCarpet|Flying Carpet|620|7, moonRover|Moon Buggy|620|6, igloo|Igloo|640|6, gingerHouse|Gingerbread House|640|6, ufo|Flying Saucer|800|8, submarine|Little Submarine|900|8, rocket|Rocket|900|8, eiffelBig|Eiffel Tower|900|9, foodTruck|Food Truck|1200|10, hotAirBalloon|Hot Air Balloon|1200|10, camper|Camper Van|1400|11',
};

export type HousePrize = FriendReward;
export const GARDEN_LEVEL = 3;
export const TREE_LEVEL = 6;
const decor = (id: string): HousePrize => ({ kind: 'decor', id });
/** next to the coins, which come with every level of the house */
const HOUSE_PRIZES: Record<number, HousePrize> = {
  [GARDEN_LEVEL]: { kind: 'room', id: 'garden' },
  4: decor('hRugRainbow'),
  [TREE_LEVEL]: { kind: 'room', id: 'tree' },
  8: decor('hDisco'),
  10: decor('hCrystalTree'),
  11: decor('bookcase~choco'),
  12: decor('hGoldFountain'),
  13: decor('armchair~gold'),
  14: decor('bonsai~jade'),
  15: { kind: 'wear', id: 'builderHat' },
  16: decor('hTvRetro~sakura'),
  17: decor('cuckoo~gold'),
  18: decor('vanity~rose'),
  19: decor('lampPost~crystal'),
  20: decor('hTrainSet'),
  21: decor('hJukebox~night'),
  22: decor('sofa~rainbow'),
  23: decor('fridge~rainbow'),
  24: decor('diningTable~jade'),
  25: decor('piano~gold'),
  26: decor('bookTower~rainbow'),
  27: decor('cherryTree~crystal'),
  28: decor('harp~rainbow'),
  29: decor('fireplace~crystal'),
  30: { kind: 'wear', id: 'goldenKey' },
  32: decor('carouselHorse~gold'),
  34: decor('fountain~sakura'),
  36: decor('hCanopy~night'),
  37: decor('rocket~gold'),
  38: decor('eiffelBig~rose'),
  40: decor('hCastle'),
};
export const housePrize = (level: number): HousePrize[] => {
  const coins: HousePrize = { kind: 'coins', amount: level === 40 ? 2500 : Math.min(600, 60 + level * 30) };
  return HOUSE_PRIZES[level] ? [HOUSE_PRIZES[level], coins] : [coins];
};
/** where a prize of one of the ladders comes from */
export function fromOf(id: string): string | null {
  const has = (list: HousePrize[]) => list.some((r) => r.kind === 'decor' && r.id === id);
  for (let l = 2; l <= FRIEND_TOP; l++) if (has(friendReward(l))) return `Present of friendship level ${l}`;
  for (const l of Object.keys(HOUSE_PRIZES)) if (has(housePrize(Number(l)))) return `Present of house level ${l}`;
  return null;
}

/** the bosses of Dream Wars as cuddly toys: who beats one has a chance to win him (src/home/plush.ts) */
export const PLUSHES: { id: string; boss: BossKind; name: string }[] = [
  { id: 'plVacuum', boss: 'vacuum', name: 'Vacuumizer Plush' },
  { id: 'plCucumber', boss: 'cucumber', name: 'Commander Plush' },
  { id: 'plMoon', boss: 'moon', name: 'Grumpy Moon Plush' },
  { id: 'plWoof', boss: 'woof', name: 'Captain Woof Plush' },
  { id: 'plKraken', boss: 'kraken', name: 'Knit Kraken Plush' },
  { id: 'plDuck', boss: 'duck', name: 'Admiral Quack Plush' },
];
export const PLUSH_OF = Object.fromEntries(PLUSHES.map((x) => [x.boss, x])) as Record<BossKind, (typeof PLUSHES)[number]>;
/** the chance on the first time, the second …; in the end he always gives in */
export const PLUSH_CHANCE = [0.2, 0.25, 0.3, 0.4, 0.55, 1];
/** the outfit for all six */
export const BOSS_SUIT: SkinId = 'finalBoss';

/** the showpieces of the level ladders (src/home/prizes.ts), and a few from the first ones */
const PRIZES: [kind: string, name: string][] = [
  ['hRugRainbow', 'Rainbow Rug'],
  ['hDisco', 'Disco Ball'],
  ['hCrystalTree', 'Crystal Tree'],
  ['hGoldFountain', 'Golden Fountain'],
  ['hSnackBar', 'Snack Machine'],
  ['hThrone', 'Throne of Cushions'],
  ['hCarousel', 'Merry-go-round'],
  ['hCloudBed', 'Cloud Nine Bed'],
  ['hTrainSet', 'Toy Railway'],
  ['hCastle', 'Dream Castle'],
  // special editions of friendship levels
  ['bunny~sakura', 'Porcelain Bunny'],
  ['luckyCat~gold', 'Golden Lucky Cat'],
  ['teddy~rainbow', 'Rainbow Teddy'],
  ['hRugPaw~night', 'Midnight Paw Rug'],
  ['whale~crystal', 'Crystal Whale'],
  ['catHouse~choco', 'Chocolate Cat House'],
  ['swan~crystal', 'Crystal Swan'],
  ['hEgg~night', 'Starry Egg Chair'],
  ['robin~gold', 'Golden Bird'],
  ['dino~jade', 'Jade Dino'],
  ['hRugMoon~sakura', 'Blossom Moon Rug'],
  ['hedgehog~choco', 'Chocolate Hedgehog'],
  ['rockingHorse~rainbow', 'Rainbow Horse'],
  ['catTree~sakura', 'Blossom Cat Tree'],
  ['penguin~gold', 'Golden Penguin'],
  ['octopus~crystal', 'Crystal Octopus'],
  ['fox~rose', 'Rose Gold Fox'],
  ['giantYarn~rainbow', 'Rainbow Yarn'],
  ['seaTurtle~jade', 'Jade Turtle'],
  ['unicorn~rainbow', 'Rainbow Unicorn'],
  ['catStatue~crystal', 'Crystal Dudley'],
  ['lion~gold', 'Golden Lion'],
  ['musicBox~rose', 'Rose Gold Music Box'],
  ['catStatue~rainbow', 'Rainbow Dudley'],
  // and of house levels
  ['bookcase~choco', 'Chocolate Bookcase'],
  ['armchair~gold', 'Golden Armchair'],
  ['bonsai~jade', 'Jade Bonsai'],
  ['hTvRetro~sakura', 'Blossom TV'],
  ['cuckoo~gold', 'Golden Cuckoo Clock'],
  ['vanity~rose', 'Rose Gold Dresser'],
  ['lampPost~crystal', 'Crystal Lamp Post'],
  ['hJukebox~night', 'Starlight Jukebox'],
  ['sofa~rainbow', 'Rainbow Sofa'],
  ['piano~gold', 'Golden Piano'],
  ['fridge~rainbow', 'Rainbow Fridge'],
  ['cherryTree~crystal', 'Ice Blossom Tree'],
  ['diningTable~jade', 'Jade Table'],
  ['harp~rainbow', 'Rainbow Harp'],
  ['fireplace~crystal', 'Crystal Fireplace'],
  ['bookTower~rainbow', 'Rainbow Books'],
  ['carouselHorse~gold', 'Golden Carousel Horse'],
  ['fountain~sakura', 'Blossom Fountain'],
  ['rocket~gold', 'Golden Rocket'],
  ['hCanopy~night', 'Bed of the Night Sky'],
  ['eiffelBig~rose', 'Rose Gold Tower'],
];
/** only in the pass of London 2027 (config/battlepass.ts; the three showpieces: src/home/london.ts) */
export const LONDON_DECOR: [kind: string, name: string][] = [
  ['teaSet~london', 'Royal Tea Set'],
  ['phoneBooth~london', 'Palace Phone Box'],
  ['lampPost~london', 'Embankment Lamp'],
  ['armchair~london', 'Club Armchair'],
  ['ukBus', 'Big Red Bus'],
  ['cuckoo~london', 'Station Clock'],
  ['sofa~london', 'Union Sofa'],
  ['bookcase~london', 'Library of Mysteries'],
  ['piano~london', 'Proms Piano'],
  ['ukWheel', 'The Big Wheel'],
  ['throne~london', 'The Other Throne'],
  ['ukClock', 'Little Clock Tower'],
];

/** one for every step on the way to 100% (config/moon.ts; the models: src/home/moon.ts) */
export const MOON_DECOR: [kind: string, name: string, at: number][] = [
  ['mnCradle', 'Moon Cradle', 20],
  ['mnCatcher', 'Great Dream Catcher', 40],
  ['mnLoom', 'Northern Lights Loom', 60],
  ['mnGate', 'Moon Gate', 80],
  ['mnFullMoon', 'The Full Moon', 100],
];

/** for everybody, out of the great clock (config/bigben.ts; the models: src/home/bigben.ts) */
export const CLOCK_DECOR: [kind: string, name: string, hour: string][] = [
  ['bbCogs', 'Wall of Cogs', 'nine'],
  ['bbTower', 'Big Ben of Our Own', 'twelve'],
];

/** out of the story, one for every finished patch (src/core/campaign.ts; the models: src/home/story.ts) */
export const STORY_DECOR: [kind: string, name: string, patch: number][] = [
  ['stNest', 'Nest of Rope', 1],
  ['stWeathercock', 'The Old Weathercock', 2],
];

/** a finished painting of the album, in a golden frame for his wall (src/home/paintings.ts) */
export const PAINTED: Record<Volume, string> = { 1: 'bigDream', 2: 'wildDream' };
const lastDay = (vol: Volume) => new Date(VOLUMES[vol].until).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'Europe/Amsterdam' });

/** out of the Wish Jar of Color Sort (src/games/colorsort/special.ts) */
export const WISH_DECOR: [kind: string, name: string][] = [
  ['wishStar~gold', 'Golden Wishing Star'],
  ['starLamp~rainbow', 'Rainbow Star Lamp'],
  ['hLightTree~night', 'Tree of Wishes'],
];

/** for the stars of Dudley's notes in Fridge Dreams (src/games/fridgedreams/notePrizes.ts) */
export const NOTE_DECOR: [kind: string, name: string][] = [
  ['cookieJar~gold', 'Golden Cookie Jar'],
  ['weddingCake~sakura', 'Blossom Wedding Cake'],
  ['chocolateFountain~gold', 'Golden Choco Fountain'],
  ['foodTruck~rainbow', 'Rainbow Food Truck'],
];

export interface Furniture extends Decor {
  cat: Cat;
  /** a prize: where it comes from */
  from?: string | null;
  /** something Dudley cannot do without: it can be moved and swapped, never put away */
  need?: 'tub' | 'bed';
  /** how many you get the first time (one, unless it says so) */
  first?: number;
}

/** the things from the first version of his house, by the spot they stood on */
const OLD_CAT: Record<string, Cat> = {
  kSide: 'kitchen',
  kDeco: 'plant',
  kArt: 'wall',
  kBowl: 'kitchen',
  lSeat: 'seat',
  lTree: 'toy',
  lArt: 'wall',
  lRug: 'rug',
  bTub: 'bath',
  bSide: 'bath',
  bFriend: 'bath',
  bMat: 'rug',
  nBed: 'seat',
  nLight: 'light',
  nFriend: 'toy',
  nArt: 'wall',
};
const OLD_ODD: Record<string, Cat> = {
  'kDeco-cart': 'kitchen',
  'kDeco-gum': 'kitchen',
  'nArt-lights': 'light',
  'lArt-neon': 'light',
  'nFriend-mushroom': 'dream',
  'lTree-ship': 'dream',
  'lTree-arcade': 'tech',
};

const isPaper = (d: Decor) => !!(d.wall ?? d.floor ?? d.fence);
export const PAPERS = DECOR.filter(isPaper);

export const FURNITURE: Furniture[] = [
  ...DECOR.filter((d) => !isPaper(d)).map((d): Furniture => ({
    ...d,
    level: undefined,
    cat: d.price === null ? 'prize' : d.view ? 'wall' : (OLD_ODD[d.id] ?? OLD_CAT[d.slot]),
    first: d.id === 'window' ? 5 : undefined,
    need: d.tub ? 'tub' : d.slot === 'nBed' ? 'bed' : undefined,
  })),
  ...(Object.keys(SHOP) as (keyof typeof SHOP)[]).flatMap((cat) =>
    SHOP[cat].split(', ').map((row): Furniture => {
      const [id, name, price, level] = row.split('|');
      return {
        id,
        slot: '',
        name,
        price: Number(price),
        level: level ? Number(level) : undefined,
        cat,
        pieces: [[id, 0, 0]],
        need: id === 'bed' || id === 'bigBed' || id === 'hCanopy' ? 'bed' : undefined,
      };
    }),
  ),
  ...PRIZES.map(([id, name]): Furniture => ({ id, slot: '', name, price: null, cat: 'prize', from: fromOf(id), pieces: [[id, 0, 0]], need: /^(hCloudBed|hCanopy~)/.test(id) ? 'bed' : undefined })),
  ...LONDON_DECOR.map(([id, name]): Furniture => ({ id, slot: '', name, price: null, cat: 'prize', from: 'London 2027 pass', pieces: [[id, 0, 0]] })),
  ...([1, 2] as const).map((v): Furniture => ({ id: PAINTED[v], slot: '', name: VOLUMES[v].name, price: null, cat: 'prize', from: `Finish this painting in the album before ${lastDay(v)}`, pieces: [[PAINTED[v], 0, 1.4]] })),
  ...WISH_DECOR.map(([id, name]): Furniture => ({ id, slot: '', name, price: null, cat: 'prize', from: 'The Wish Jar in Color Sort', pieces: [[id, 0, 0]] })),
  ...NOTE_DECOR.map(([id, name]): Furniture => ({ id, slot: '', name, price: null, cat: 'prize', from: 'Dudley’s notes in Fridge Dreams', pieces: [[id, 0, 0]] })),
  ...CLOCK_DECOR.map(([id, name, hour]): Furniture => ({ id, slot: '', name, price: null, cat: 'prize', from: `Big Ben, ${hour} o'clock`, pieces: [[id, 0, 0]] })),
  ...MOON_DECOR.map(([id, name, at]): Furniture => ({ id, slot: '', name, price: null, cat: 'prize', from: `Fill Dudley's moon to ${at}%`, pieces: [[id, 0, 0]] })),
  ...STORY_DECOR.map(([id, name, patch]): Furniture => ({ id, slot: '', name, price: null, cat: 'prize', from: `The story, chapter ${patch}`, pieces: [[id, 0, 0]] })),
  ...PLUSHES.map((x): Furniture => ({ id: x.id, slot: '', name: x.name, price: null, cat: 'prize', from: `Beat ${BOSS_NAMES[x.boss]} in Dream Wars`, pieces: [[x.id, 0, 0]] })),
];
export const FURN_MAP = Object.fromEntries(FURNITURE.map((f) => [f.id, f])) as Record<string, Furniture>;
/** furniture, wallpaper and floors together: everything somebody can own */
export const HOUSE_MAP = Object.fromEntries([...PAPERS, ...FURNITURE].map((f) => [f.id, f])) as Record<string, Decor>;

/** the first sofa is a present; another one has a price like everything else */
const AGAIN = 90;
export const priceOf = (d: Decor, have: number): number | null => (d.price === null ? null : d.price === 0 ? (have ? AGAIN : 0) : d.price);
/** more of the same than this makes no home */
export const MOST = 12;
/** so many things fit in a room */
export const ROOM_FULL = 45;

/* ---------------- how cosy it is ---------------- */

/** what a thing adds to the house; the second one of a kind counts for half, the third for nothing */
export const worthOf = (d: Decor) => (d.price === null ? 25 : d.price === 0 ? 1 : Math.max(1, Math.round(d.price / 12)));

/** cosy points for house level 2, 3, 4 …: slowly further apart, and from level 13 always the same step */
const STEPS = [30, 70, 125, 200, 300, 430, 590, 770, 960, 1150, 1350, ...Array.from({ length: 28 }, (_, i) => 1460 + i * 110)];
export const TOP_LEVEL = STEPS.length + 1;
/** points where level `l` begins */
export const cosyFor = (l: number) => (l <= 1 ? 0 : STEPS[Math.min(l - 2, STEPS.length - 1)]);
export function houseLevel(points: number): { level: number; into: number; need: number } {
  let level = 1;
  while (level < TOP_LEVEL && points >= cosyFor(level + 1)) level++;
  const from = cosyFor(level);
  return { level, into: points - from, need: level === TOP_LEVEL ? 0 : cosyFor(level + 1) - from };
}
const TITLES: [number, string][] = [
  [1, 'First corner'],
  [2, 'Cosy nest'],
  [3, 'House with a garden'],
  [4, 'Sweet home'],
  [5, 'Happy place'],
  [6, 'Tree house club'],
  [7, 'Dream home'],
  [8, 'Little palace'],
  [9, 'Talk of the town'],
  [10, 'Crystal palace'],
  [11, 'Castle in the clouds'],
  [12, 'House of dreams'],
  [14, 'Home of the brave paws'],
  [16, 'Hotel Dudley'],
  [18, 'Museum of wonders'],
  [20, 'Wonder of the world'],
  [23, 'Palace of a hundred purrs'],
  [26, 'Eighth sea of cushions'],
  [29, 'House of gold'],
  [32, 'Home among the stars'],
  [35, 'Dudley Kingdom'],
  [38, 'The impossible house'],
  [40, 'The house everybody dreams of'],
];
export const houseTitle = (level: number) => TITLES.filter(([l]) => level >= l).pop()![1];

/* ---------------- offers of the day ---------------- */

export const OFFER = 0.7;
/** three things a day for less, the same for everybody; never something you cannot buy yet */
export function offersOf(day: string, level: number): string[] {
  let h = 2166136261;
  for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const list = FURNITURE.filter((f) => (f.price ?? 0) >= 80 && (f.level ?? 1) <= level);
  const out: string[] = [];
  while (out.length < Math.min(3, list.length)) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9;
    const { id } = list[(h >>> 0) % list.length];
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
export const offerPrice = (price: number) => Math.round((price * OFFER) / 5) * 5;

/* ---------------- what Dudley would like ---------------- */

export interface Wish {
  id: string;
  /** what he says */
  text: string;
  /** things that count: departments, or ids */
  cats?: Cat[];
  ids?: string[];
  /** only in this room (or: anywhere) */
  room?: RoomId;
  /** how many different things */
  n: number;
  /** or: one of each of these groups, together in one room */
  set?: string[][];
  /** or: another wallpaper or floor in this many rooms */
  paper?: number;
  coins: number;
  /** house level */
  level?: number;
}
const TVS = ['hTvRetro', 'hTvFlat', 'hTvCabinet', 'hTvCinema', 'tvScreen', 'cinemaScreen'];
const LAMPS = [
  'floorLamp',
  'tripodLamp',
  'tableLamp',
  'deskLamp',
  'lavaLamp',
  'moonLamp',
  'starLamp',
  'mushroomLamp',
  'lantern',
  'paperLantern',
  'nLight-moon',
  'nLight-star',
  'nLight-jelly',
  'nLight-cloud',
  'candelabra',
  'hLightTree',
];
const CHAIRS = ['lSeat-lilac', 'lSeat-sofa', 'lSeat-cloud', 'lSeat-swing', 'lSeat-yarn', 'hBeanbag', 'hEgg', 'pouf', 'chair', 'stool', 'cloudSeat', 'throne', 'cinemaSeat', 'loveSwing'];
const TREES = ['tree', 'appleTree', 'pineTree', 'cherryTree', 'acacia', 'coconutPalm', 'heartTree', 'lollipopTree', 'cottonTree'];

/** three of them are on his list; when one is done the next one comes */
export const WISHES: Wish[] = [
  { id: 'plant1', text: 'Something green in the bathroom', cats: ['plant'], room: 'bath', n: 1, coins: 60 },
  { id: 'tv1', text: 'A TV! I want to see birds', ids: TVS, n: 1, coins: 80 },
  { id: 'paper1', text: 'New colours: another wallpaper or floor', paper: 1, n: 1, coins: 60 },
  { id: 'wall2', text: 'Two things on the bedroom wall', cats: ['wall', 'light'], room: 'bedroom', n: 2, coins: 70 },
  { id: 'rug1', text: 'A rug under my paws in the bedroom', cats: ['rug'], room: 'bedroom', n: 1, coins: 60 },
  { id: 'small3', text: 'Five little things to look at', cats: ['small'], n: 5, coins: 90 },
  {
    id: 'read',
    text: 'A reading corner: a seat, a lamp and books in one room',
    n: 3,
    set: [CHAIRS, LAMPS, ['bookcase', 'books', 'bookStack', 'bookRow', 'bookEnds', 'openBook', 'bookTower', 'lowShelf', 'ladderShelf']],
    coins: 120,
  },
  {
    id: 'eat',
    text: 'A table with something tasty on it, in the kitchen',
    room: 'kitchen',
    n: 2,
    set: [
      ['roundTable', 'diningTable', 'lowTable', 'coffeeTable', 'sideTable', 'counter', 'consoleTable', 'toadstoolTable', 'cookieTable'],
      ['fruitBowl', 'cupcakes', 'pancakes', 'donuts', 'pie', 'macarons', 'sushi', 'cheeseBoard', 'cakeStand', 'breadBasket', 'teaSet', 'sundae', 'popcorn', 'cookieJar'],
    ],
    coins: 120,
  },
  { id: 'plants5', text: 'A jungle: five plants in one house', cats: ['plant'], n: 5, coins: 120 },
  { id: 'toys3', text: 'Three toys in the living room', cats: ['toy'], room: 'living', n: 3, coins: 100 },
  { id: 'cinema', text: 'Movie night: a TV, a seat and popcorn in one room', n: 3, set: [TVS, CHAIRS, ['popcorn', 'kSide-cart']], coins: 160, level: 2 },
  { id: 'friend1', text: 'A friend to talk to', cats: ['friend'], n: 1, coins: 100, level: 2 },
  { id: 'spa', text: 'A little spa: three bathroom things around my tub', cats: ['bath'], room: 'bath', n: 4, coins: 110, level: 2 },
  { id: 'garden1', text: 'Three flowers or plants for the garden', cats: ['plant', 'garden'], room: 'garden', n: 3, coins: 120, level: 3 },
  { id: 'camp', text: 'Camping: a tent and a campfire in the garden', room: 'garden', n: 2, set: [['tent', 'lTree-teepee'], ['campfire']], coins: 200, level: 3 },
  { id: 'lights4', text: 'Four lights for the dark evenings', cats: ['light'], n: 4, coins: 140, level: 3 },
  { id: 'shade', text: 'Two trees to nap under', ids: TREES, room: 'garden', n: 2, coins: 220, level: 3 },
  {
    id: 'band',
    text: 'Let us start a band: three instruments in one room',
    n: 3,
    set: [
      ['guitar', 'guitarWall'],
      ['drumKit', 'drum', 'taikoDrum'],
      ['piano', 'harp', 'micStand'],
    ],
    coins: 260,
    level: 4,
  },
  { id: 'farm', text: 'A little farm: three animals in the garden', cats: ['friend'], room: 'garden', n: 3, coins: 240, level: 4 },
  { id: 'gallery', text: 'A gallery: five things on one wall', cats: ['wall'], room: 'living', n: 5, coins: 180, level: 4 },
  {
    id: 'play',
    text: 'A playground: three big toys outside',
    ids: ['swingSet', 'slide', 'seesaw', 'trampoline', 'sandbox', 'paddlingPool', 'hTunnel', 'hWheel'],
    room: 'garden',
    n: 3,
    coins: 300,
    level: 5,
  },
  { id: 'papers4', text: 'Four rooms with walls or floors of your own choice', paper: 4, n: 4, coins: 200, level: 4 },
  {
    id: 'tree5',
    text: 'Make the tree house a real den: eight things',
    cats: ['seat', 'table', 'plant', 'tech', 'light', 'wall', 'rug', 'small', 'toy', 'friend', 'dream', 'prize'],
    room: 'tree',
    n: 8,
    coins: 300,
    level: 6,
  },
  { id: 'dream3', text: 'Three things from a dream', cats: ['dream'], n: 3, coins: 300, level: 5 },
  { id: 'prize5', text: 'Show off five prizes', cats: ['prize'], n: 5, coins: 350, level: 5 },
  { id: 'space', text: 'To the moon: three things from space', ids: ['rocket', 'ufo', 'moonRover', 'astronaut', 'alien', 'planetModel', 'telescope'], n: 3, coins: 500, level: 7 },
  { id: 'zoo', text: 'Eight friends. I like company', cats: ['friend'], n: 8, coins: 500, level: 7 },
];
export const WISH_MAP = Object.fromEntries(WISHES.map((w) => [w.id, w])) as Record<string, Wish>;
