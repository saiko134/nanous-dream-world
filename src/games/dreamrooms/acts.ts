/**
 * What a thing does when it finds its place, and again whenever you tap it: a
 * lamp goes on, a plant shoots up, the piano plays, the kettle steams. The first
 * rule that knows the thing decides; anything else goes by what it is made of.
 */
import type { ItemDef } from './itemTypes';
import { splitKind } from './items/editions';

export type Act = 'lamp' | 'fire' | 'grow' | 'music' | 'water' | 'steam' | 'tasty' | 'play' | 'ride' | 'animal' | 'screen' | 'tick' | 'cosy' | 'pages' | 'treasure' | 'magic' | 'shine' | 'wood' | 'party';

const RULES: [Act, RegExp][] = [
  ['fire', /^(fireplace|campfire|bbq|candles|teaLights|candelabra|tikiTorch|wallCandles|incense|jackLantern|stoneLantern|cannon|campStove)$/],
  ['screen', /^(tvScreen|cinemaScreen|laptop|gameConsole|arcade|controlPanel|projector|robotVacuum|satelliteDish|ufo|rocket|robot|alien|moonRover|astronaut|spaceDome|submarine)$/],
  ['music', /^(piano|guitar|guitarWall|harp|drum|drumKit|taikoDrum|accordion|micStand|amplifier|speaker|radio|recordPlayer|records|musicBox|metronome|headphones|birdCage)$/],
  ['tick', /[cC]lock|^(cuckoo|hourglass)$/],
  ['animal', /^(robin|crow|birdsWall|doves|duckling|swan|seagull|puppy|poodle|fox|hedgehog|snail|ladybug|dragonfly|butterflies|penguin|polarBear|reindeer|whale|crab|seahorse|pufferFish|jellyfish|octopus|seaTurtle|elephant|giraffe|zebra|lion|meerkat|camel|sheep|cow|pig|chicken|captainParrot|parrotStand|petCage|unicorn|trex|longneck|tricera|aquarium|fishBowl|catHouse|catTree|luckyCat|catStatue|ghost)$/],
  ['water', /^(bathtub|washbasin|toilet|sinkCounter|fountain|fishFountain|birdBath|waterBasin|waterPump|well|paddlingPool|bathMat|duck|soapDish|bathBombs|towels|towelRail|towelLadder|laundry|bottles|toothCup|swimRing|poolFloat|lifebuoy|sailboat|sailBoat|rowBoat|canoe|coral|coralFan|anemone|seaweed|giantClam|shells|starfish|shipBottle|messageBottle|wateringCan|koiFlag|buoy)$/],
  ['ride', /^(bicycle|scooter|toyCar|toyTrain|sled|sleigh|bumperCar|carouselHorse|rockingHorse|swingSet|loveSwing|slide|seesaw|trampoline|skis|surfboard|jeep|camper|foodTruck|tractor|unicycle|hotAirBalloon|gondola|iceSkates|flyingCarpet|hammockChair|witchBroom)$/],
  ['play', /^(teddy|bunny|dino|stackRings|toyBlocks|toyChest|spinningTop|puzzleCube|beachBall|football|circusBall|yarn|giantYarn|mouseToy|catTeaser|scratchPost|catnip|chess|dollhouse|sandbox|sandBucket|sandcastle|kokeshi|daruma|nutcracker|gnome|snowman|bigSnowman|gummyBear|clapper|ringToss|strengthGame|prizeWheel|tent|teepee|spaceTent|igloo|snowFort)$/],
  ['party', /^(balloons|heartBalloons|balloonCart|bunting|pennants|giftBox|giftPile|giftTable|toySack|stringLights|champagne|champagneTower|popcorn|popcornCart|xmasTree|wreath|heartArch|weddingArch|weddingCake|rainbowArch)$/],
  ['steam', /^(mug|teapot|teaSet|kettle|coffeeMachine|cocoa|toaster|stove|pancakes|croissants|breadBasket|baguettes|pie|thermos|cookingPot|cauldron|cauldronBig|gCoffee|gSoup|sushi|diffuser|gPizza)$/],
  ['tasty', /^(fruitBowl|cakeStand|cupcakes|macarons|donuts|iceCreams|sundae|lemonade|lollipops|candyCanes|gumball|jellyBeans|cookieJar|jars|honeyPot|cheeseBoard|eggs|nachos|marshmallows|marshmallowSeat|heartCake|cupcakeTower|iceCreamTower|donutRing|cookieTable|gingerHouse|chocolateHeart|chocolateFountain|lollipopTree|candyFlossCart|candyBucket|pineapple|coconut|picnicBasket|iceCreamFreezer|fridge|milkJug|milkCan|tray[A-Z]\w*|g[A-Z]\w*)$/],
  ['magic', /^(crystalBall|crystals|potions|magicBook|magicLamp|wishStar|starShard|runes|cauldron|fairyDoor|dreamcatcher|moonPhases|snowGlobe|dragonEgg|topHat|witchHat|mushroomHouse|torii|amber)$/],
  ['treasure', /^(treasureChest|goldCoins|jewelryBox|tiara|necklace|trophy|throne|goblet|crownCushion|displayCase|piggyBank|cashRegister|helm|shield|knight|sculpture|bust|ancientVase|amphora|lipsticks|perfume)$/],
  ['pages', /[bB]ook|^(diary|letters|loveLetters|scrolls|mapScroll|calendar|corkBoard|menuBoard|magazineRack|newsStand|typewriter|fileBox|photoFrame|frame|frameTall|triptych|poster[A-Z]\w*|easel|miniEasel|paintSet|penCup|foldingFan|signPost|signBoard|tapestry)$/],
  ['cosy', /^(bed|bigBed|bunkLadder|sofa|cloudSofa|cloudSeat|armchair|pouf|cushion|heartCushion|pillow|blanket|catBed|sardineBed|shellBed|zabuton|cinemaSeat|sleepingBag|rug[A-Z]\w*|beachTowel|picnicBlanket|lounger|campChair|cottonTree)$/],
];

const BY_MATERIAL: Record<ItemDef['mat'], Act> = {
  textile: 'cosy',
  soft: 'cosy',
  plant: 'grow',
  paper: 'pages',
  glass: 'shine',
  ceramic: 'shine',
  metal: 'shine',
  wood: 'wood',
  plastic: 'play',
};

export function actOf(kind: string, def: Pick<ItemDef, 'mat' | 'light'>): Act {
  const base = splitKind(kind)[0];
  for (const [act, rule] of RULES) if (rule.test(base)) return act;
  // anything that gives light goes on
  if (def.light) return 'lamp';
  return BY_MATERIAL[def.mat];
}
