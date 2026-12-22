/**
 * What belongs where. Every kind of thing carries a few theme words, every
 * room a list of the themes that make it what it is (the first one weighs
 * most). `furnish.ts` fills the rooms from this.
 *
 * home  – fits in nearly every room   bed   – bedrooms        bath – bathrooms
 * kit   – kitchens                    cafe  – drinks, tables  sweet – treats
 * kids  – toys                        desk  – books, study    art  – craft, art
 * music, cine (film and games), fash (fashion, beauty), plant, beach, sea,
 * travel (antiques, adventure), magic, star, royal, gold (treasure), japan,
 * winter, paris, cat, shop
 */
const words = (table: string): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  for (const line of table.trim().split('\n')) {
    const [kinds, tags] = line.split(':');
    for (const k of kinds.trim().split(/\s+/)) out[k] = [...(out[k] ?? []), ...tags.trim().split(/\s+/)];
  }
  return out;
};

/** small things that stand on furniture and shelves */
export const GOODS = words(`
tableLamp: home bed desk royal paris
deskLamp: desk art
candles: home bath japan royal winter magic
lantern: winter travel japan magic sea
starLamp moonLamp: kids star bed
crystalBall: magic star
crystals: magic gold star
plantSmall: home plant desk
cactus: home plant art
flowerVase: home royal paris fash plant
bonsai: japan plant
teddy: kids bed
towels: bath
books bookStack bookRow bookEnds: desk home travel magic
openBook: desk magic travel star
fileBox: desk art
scrolls: travel magic desk japan
diary: bed desk magic
globe: desk travel star
laptop: desk
penCup: desk art
paintSet: art kids
recordPlayer: music cine
speaker: music cine
mug: home cafe kit desk winter
teapot: cafe kit japan
teaSet: cafe japan royal
plates: kit
fruitBowl: kit cafe beach
breadBasket: kit cafe
croissants: cafe sweet paris
cakeStand: sweet cafe
cupcakes: sweet cafe
macarons: sweet paris cafe
coffeeMachine: cafe
kettle: kit cafe
toaster: kit
jars: kit art
iceCreams: sweet beach
popcorn: cine
bottles: bath
duck: bath kids
toothCup: bath
perfume: fash royal paris
jewelryBox: fash royal gold
crownCushion: royal gold
shoes: fash
handbag: fash paris
giftBox: kids sweet fash winter
shells: beach sea
potions: magic
projector: cine
eiffel: paris travel
filmReels: cine
typewriter: desk travel paris
alarmClock: bed home kids
camera: travel art cine paris
radio: music home kit
deskFan: desk beach
photoFrame: home bed cat
trophy: desk gold cine
hourglass: desk magic travel
letters: desk home paris
calendar: desk kit
chess: home royal cine
snowGlobe: winter kids home
musicBox: kids royal music
piggyBank: kids shop
robot: kids star
toyTrain toyBlocks stackRings: kids
toyCar spinningTop dino dollhouse: kids
puzzleCube: kids desk cine
bunny: kids bed cat
whale: kids sea
gameConsole: cine kids
drum: music kids
metronome: music
headphones: music desk cine
aquarium: sea home cat
terrarium: plant magic home
succulents: plant home
tulips: plant home kit
sunflower: plant kit
orchid: plant bath royal
wateringCan: plant
herbBox: kit plant
birdhouse: plant
mixer: kit sweet
blender: kit beach
scale: kit sweet
spiceRack cookingPot utensils eggs: kit
rollingPin: kit sweet
milkJug: kit cafe
honeyPot: kit cafe
cookieJar: kit sweet cafe
veggieCrate: kit
lemonade: beach cafe
pie: sweet cafe kit
pancakes: cafe sweet
donuts: sweet cafe cine
sundae: sweet beach
lollipops: sweet kids
gumball: sweet cine
sushi: japan
cheeseBoard: kit paris
pumpkin: kit winter
nachos: cine
cocoa: winter cafe
coconut: beach
pineapple: beach kit
soapDish: bath
makeupBrushes lipsticks: fash
standMirror: fash bath
bathBombs: bath
tiara: royal fash gold
necklace: fash gold royal
sunHat: beach fash
topHat: magic fash cine
yarn: home art winter cat
sewingMachine fabricRolls spools: fash art
cauldron runes: magic
dragonEgg: magic gold
goldCoins: gold
goblet: royal gold
ancientVase: travel royal gold japan
luckyCat: japan cat cafe
kokeshi: japan
incense: japan bath
foldingFan: japan royal
compass: travel sea
mapScroll: travel gold sea
sailboat: sea beach
shipBottle: sea travel
lighthouse: sea beach
sandBucket: beach
anchor: sea
diffuser: bath home
lavaLamp: cine star music
mushroomLamp: home kids magic
neonHeart: cine fash sweet
teaLights: home bath
snowman pinecones iceSkates: winter
bust: art royal
sculpture: art home
miniEasel: art
clapper: cine
`);

/** decor for the walls */
export const WALL_GOODS = words(`
frame frameTall: home
mirror: bath fash royal
clock: home
menuBoard: shop
bunting: kids sweet cafe shop
stringLights: home star
cuckoo: winter travel kit
wallPlant: plant home bath
dreamcatcher: bed kids magic
moonPhases: star magic
sconce: home royal
macrame: beach home bed
coatHooks: home winter
corkBoard: desk art
butterflies: kids plant magic
wreath: plant winter kit
tapestry: magic royal star
guitarWall: music beach
panRack: kit
towelRail: bath kit
shipWheel: sea travel
shield: royal gold
wallFan: japan
records: music cine
neonStar: cine kids star
plateWall: kit cafe travel
posterMountain: winter travel home
posterPlanet: star kids desk
posterCat: home cat
triptych: home art beach
sunMirror: home royal beach fash
pennants: kids cine
wallCandles: magic royal bath home
birdsWall: plant home
`);

/** floor pieces that bring no storage */
export const FLOOR_GOODS = words(`
plantBig: home plant
snakePlant monstera: home plant
plantStand: plant home
flowerBucket: plant shop
lavender: plant bath
pampas: home fash beach
trellis: plant
palm: beach plant
floorLamp tripodLamp: home
cloudLamp: kids star bed
paperLantern: japan
candelabra: royal magic gold
jellyLamp coral: sea
mushroom: magic
catBed: home cat
catTree scratchPost: cat home
catBowls: cat home
catStatue: royal cat art
pouf: home
bench: home fash
basket: home bed
bookTower: desk home
magazineRack: home desk
bin: desk kit
coatRack: home winter
umbrellaStand: home
robotVacuum: home
suitcase: travel
laundry: bath
towelLadder: bath
treasureChest: gold sea
beachBall: beach kids
surfboard: beach
sandcastle: beach
dressForm: fash
telescope: star travel
bigGlobe: travel desk
easel: art
harp: music royal
guitar amplifier micStand: music
drumKit: music
magicBook: magic
rockingHorse toyChest teepee: kids
arcade: cine
popcornCart: cine sweet
balloons: kids sweet
giftPile: kids winter sweet
logBasket: winter
skis sled: winter
birdCage: plant royal
knight: royal gold
barrel: kit travel gold
crate: kit beach
signBoard: shop
ropePosts: cine royal
vasePedestal: royal art
teddy bunny dino: kids bed
whale: kids sea
toyTrain toyBlocks toyCar dollhouse: kids
drum: music kids
bookStack: desk
pumpkin: kit winter
sandBucket: beach
veggieCrate: kit
yarn: cat art
goldCoins: gold
dragonEgg cauldron crystals: magic
speaker: music cine
lantern: winter japan travel
shoes: fash
iceSkates snowman: winter
wateringCan: plant
giftBox: kids sweet fash
shells: beach sea
anchor: sea
`);

/** furniture that brings room for more things */
export const STORAGE = words(`
lowShelf ladderShelf consoleTable: home
sideboard: home kit cafe
barCart: cafe cine royal sweet
marketStall: shop
trunk: travel sea winter gold beach
sideTable: home
roundTable: home cafe shop royal
lowTable: japan beach kids
bookcase: desk home
dresser: bed fash home
displayCase: gold shop
`);

/** themes per room, the most telling one first */
const ROOMS = words(`
Cozy_Bedroom: bed fash cat
Pink_Bathroom: bath plant
Morning_Kitchen: kit cafe plant
Creative_Study: desk art music
Cozy_Living_Room: home winter music cat
Sunny_Nursery: kids bed
Reading_Nook: desk travel
Little_Laundry_Room: bath plant
Breakfast_Corner: cafe kit sweet
Tea_Room: japan cafe plant
Cat_Lounge: cat kids
Guest_Bedroom: bed travel
Music_Corner: music
Craft_Room: art desk
Home_Office: desk travel
Sunroom: plant beach
Attic_Hideaway: travel star bed kids
Mint_Bathroom: bath plant
Game_Room: cine kids music
Dining_Room: cafe kit royal
Pastel_Kids_Room: kids bed
Plant_Room: plant
Cottage_Kitchen: kit cafe plant
Movie_Night_Den: cine music
Starry_Bedroom: star bed kids
Flower_Shop: plant shop
French_Bakery: sweet cafe paris kit shop
Cat_Café: cafe cat sweet shop
Vintage_Bookstore: desk travel shop
Ice_Cream_Shop: sweet beach cafe shop
Tea_Shop: cafe japan sweet shop
Candy_Shop: sweet kids shop
Pottery_Studio: art kit plant
Toy_Store: kids shop
Record_Store: music cine shop
Handbag_Boutique: fash shop
Antique_Shop: travel royal music shop
Plant_Nursery: plant shop
Pâtisserie: sweet cafe paris shop
Coffee_Roastery: cafe kit shop
Art_Gallery: art royal
Perfume_Shop: fash bath shop
Cupcake_Café: sweet cafe shop
Music_Shop: music shop
Stationery_Shop: desk art shop
Bridal_Boutique: fash plant royal
Chocolate_Shop: sweet cafe winter shop
Jewellery_Store: gold fash royal shop
Gift_Shop: kids winter sweet shop
Little_Library: desk travel
Beach_House: beach sea
Tropical_Villa: beach plant
Mountain_Cabin: winter travel
Japanese_Garden_House: japan plant
Luxury_Hotel_Suite: bed fash royal
Lake_Cottage: winter plant bed
Ski_Lodge: winter travel cafe
Lighthouse_Room: sea travel beach
Greek_Island_Villa: beach plant kit
Venetian_Palazzo: royal art travel
Seaside_Café: beach cafe sweet sea shop
Houseboat_Cabin: sea kit bed
Cruise_Ship_Cabin: sea beach fash travel
Paris_Hotel_Room: paris fash bed travel
Alpine_Chalet: winter kit cafe
Country_Farmhouse: kit plant cafe
Desert_Riad: travel royal plant
Bali_Spa_Retreat: bath plant beach
Overwater_Bungalow: beach sea plant
Castle_Guest_Room: royal travel bed
Tuscan_Villa_Kitchen: kit plant cafe
Nordic_Cabin: winter cafe bed
Hot_Spring_Inn: japan bath plant
Safari_Lodge: travel plant desk
Surf_Shack: beach music sea
Fairy_Treehouse: magic plant kids
Enchanted_Library: magic desk travel
Underwater_Bedroom: sea gold bed
Cloud_Palace: star royal bed
Moonlight_Observatory: star desk travel
Wizard's_Study: magic desk star
Potion_Shop: magic gold shop
Crystal_Cave: magic gold star
Mushroom_Cottage: magic plant kit kids
Mermaid_Grotto: sea gold magic
Star_Nursery: star kids bed
Candy_Castle: sweet royal kids
Ice_Palace: winter royal gold star
Dragon's_Treasure_Room: gold magic royal
Rainbow_Bakery: sweet cafe kit shop
Snow_Globe_Cottage: winter kids cafe
Fortune_Teller's_Parlour: magic star royal travel
Midnight_Garden: plant japan star
Lantern_Hall: japan royal plant
Coral_Ballroom: sea royal music
Starlight_Music_Room: music star royal
Secret_Garden_Library: plant desk travel
Fairy_Tea_Party: cafe sweet magic plant
Moon_Bunny_Burrow: star kids bed plant
Sky_Pirate_Cabin: travel gold sea
Princess_Dressing_Room: fash royal bed
Luxury_Penthouse: home fash music cine
Dream_Cinema: cine sweet music
Romantic_Paris_Apartment: paris fash art plant
Nanou's_Dream_Mansion: cat royal kids kit fash music
Grand_Ballroom: royal music gold
Royal_Bedroom_Suite: royal bed fash
Fashion_Atelier: fash art desk
Spa_Palace: bath plant fash japan beach
Celebrity_Closet: fash gold cine royal
Concert_Hall: music royal cine cafe
Grand_Library: desk travel magic royal
Glamour_Salon: fash bath royal
Winter_Palace: winter royal gold cafe
Royal_Tea_Salon: cafe royal sweet
Art_Collector's_Loft: art travel music desk
Starlit_Banquet_Hall: kit royal star sweet
Golden_Bathhouse: bath gold royal plant fash
Dream_Nursery_Suite: kids bed star
Moonlit_Conservatory: plant star music japan cafe
Pastry_Palace: sweet cafe kit royal
Jewel_Vault: gold royal fash travel magic
Cat_Kingdom_Throne_Room: cat royal kids
Sweet_Dreams_Penthouse: bed fash music cine
Dream_Gallery: art royal travel music paris
`);

export const roomThemes = (name: string): string[] => ROOMS[name.replace(/ /g, '_')] ?? ['home'];
/** every room has its themes written down (checked by the tests) */
export const hasThemes = (name: string) => !!ROOMS[name.replace(/ /g, '_')];

/** what suits a piece of furniture; `only` = nothing else may stand there unless it is the room's main theme */
export const ON_TOP: Record<string, { tags: string[]; only?: boolean }> = {
  counter: { tags: ['kit', 'cafe', 'sweet'], only: true },
  sideboard: { tags: ['kit', 'cafe', 'home'] },
  diningTable: { tags: ['cafe', 'sweet', 'kit'], only: true },
  roundTable: { tags: ['cafe', 'sweet'] },
  coffeeTable: { tags: ['cafe', 'sweet', 'home'] },
  lowTable: { tags: ['cafe', 'japan', 'home'] },
  barCart: { tags: ['cafe', 'sweet', 'cine'], only: true },
  washbasin: { tags: ['bath'], only: true },
  vanity: { tags: ['fash', 'bath', 'royal'], only: true },
  desk: { tags: ['desk', 'art'] },
  nightstand: { tags: ['bed', 'home'], only: true },
  piano: { tags: ['music', 'home', 'royal'], only: true },
  fireplace: { tags: ['home', 'winter', 'royal'] },
  bookcase: { tags: ['desk'] },
  lowShelf: { tags: ['desk'] },
  shopCounter: { tags: ['shop'] },
};
