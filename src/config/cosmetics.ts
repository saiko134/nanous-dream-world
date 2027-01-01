/**
 * Central cosmetics configuration: rarities, skins, accessories and shop
 * collections. Everything here is purely cosmetic — no gameplay advantage.
 *
 * Adding a skin: add an entry to SKINS and a builder in src/cat/skins.ts
 * (keyed by the same id). Every screen picks it up automatically.
 */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export const RARITIES: Record<Rarity, { label: string; order: number; color: string; deep: string; glow: string }> = {
  common: { label: 'Common', order: 0, color: '#d7cfe0', deep: '#8e839c', glow: 'rgba(230,220,245,.55)' },
  rare: { label: 'Rare', order: 1, color: '#79c1fb', deep: '#2f6fb4', glow: 'rgba(121,193,251,.6)' },
  epic: { label: 'Epic', order: 2, color: '#b48cf6', deep: '#5f3cb0', glow: 'rgba(180,140,246,.65)' },
  legendary: { label: 'Legendary', order: 3, color: '#f6cd6a', deep: '#a06b16', glow: 'rgba(246,205,106,.75)' },
  mythic: { label: 'Mythic', order: 4, color: '#ff9bd0', deep: '#7b2fa6', glow: 'rgba(255,155,208,.8)' },
};

/** An outfit is a prize, with one exception: the Black Widow suit comes with its set from the shop. Nothing ever turns up in the Locker by itself. */
export type UnlockRule =
  | { type: 'default' }
  /** a present for collecting (src/config/collector.ts) */
  | { type: 'collector' }
  /** a reward of the pass (which tier: src/config/battlepass.ts); never for sale */
  | { type: 'pass' }
  /** the reward for a full set in the album (which set: src/config/album.ts); never for sale */
  | { type: 'album' }
  /** the reward for all six boss plushies in the house (src/config/furniture.ts); never for sale */
  | { type: 'plush' }
  /** a reward on the way to 100% (which step: src/config/moon.ts); never for sale */
  | { type: 'moon' }
  /** part of a set in the shop (WIDOW_SET, SPIDER_SET), never on its own */
  | { type: 'shop' };

export type SkinId =
  | 'original'
  | 'cozy'
  | 'dreamer'
  | 'strawberry'
  | 'angel'
  | 'royal'
  | 'celestial'
  | 'crimsonHex'
  | 'pantherPrincess'
  | 'drDuddley'
  | 'sundaeBest'
  | 'tidalKing'
  | 'frostPrince'
  | 'captainCosmo'
  | 'sakuraShogun'
  | 'sunPharaoh'
  | 'captainBlackpaw'
  | 'moonwing'
  | 'finalBoss'
  | 'dreamCatcher'
  | 'dreamKeeper'
  | 'dreamLegend'
  | 'gardenGnome'
  | 'bumblebee'
  | 'rockStar'
  | 'windUp'
  | 'moonJelly'
  | 'phoenix'
  | 'herMeowjesty'
  | 'palaceGuard'
  | 'barnabyWick'
  | 'juniperQuill'
  | 'bigDudley'
  | 'blackWidow'
  | 'spiderMan';

export interface SkinDef {
  id: SkinId;
  name: string;
  rarity: Rarity;
  tagline: string;
  unlock: UnlockRule;
  /** Two colours used for cards, frames and backgrounds of this skin. */
  theme: [string, string];
}

export const SKINS: SkinDef[] = [
  {
    id: 'original',
    name: 'Original',
    rarity: 'common',
    tagline: 'Just you. Big eyes, soft paws, pure charm.',
    unlock: { type: 'default' },
    theme: ['#cbb8f2', '#6f5bbf'],
  },
  {
    id: 'cozy',
    name: 'Cozy',
    rarity: 'rare',
    tagline: 'An oversized knit hoodie for lazy Sundays.',
    unlock: { type: 'collector' },
    theme: ['#f7c6dc', '#b77fb5'],
  },
  {
    id: 'dreamer',
    name: 'Dreamer',
    rarity: 'rare',
    tagline: 'Starry pyjamas and a sleepy nightcap.',
    unlock: { type: 'collector' },
    theme: ['#b9cdfa', '#5a6bc4'],
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    rarity: 'epic',
    tagline: 'Sweet, juicy and a little bit cheeky.',
    unlock: { type: 'collector' },
    theme: ['#ffb3c1', '#d23e5c'],
  },
  {
    id: 'angel',
    name: 'Angel',
    rarity: 'epic',
    tagline: 'Tiny wings and a golden halo. Mostly innocent.',
    unlock: { type: 'collector' },
    theme: ['#fff1d1', '#d7a85b'],
  },
  {
    id: 'royal',
    name: 'The Little King',
    rarity: 'legendary',
    tagline: 'He takes the throne along, just in case. Bow, humans.',
    unlock: { type: 'album' },
    theme: ['#e88aa2', '#7a1834'],
  },
  {
    id: 'celestial',
    name: 'Celestial',
    rarity: 'mythic',
    tagline: 'Woven from moonlight. He hung up every star himself.',
    unlock: { type: 'album' },
    theme: ['#9f8cff', '#22154f'],
  },
  {
    id: 'gardenGnome',
    name: 'Garden Gnome',
    rarity: 'epic',
    tagline: 'Guards the flower bed. Mostly asleep.',
    unlock: { type: 'album' },
    theme: ['#a8dc8f', '#2f6b46'],
  },
  {
    id: 'bumblebee',
    name: 'Bumblebee',
    rarity: 'epic',
    tagline: 'Busy, busy, busy. Nap. Busy.',
    unlock: { type: 'album' },
    theme: ['#ffe08a', '#c47a12'],
  },
  {
    id: 'rockStar',
    name: 'Rock Star',
    rarity: 'legendary',
    tagline: 'Loud, louder, meow.',
    unlock: { type: 'album' },
    theme: ['#ff7fae', '#3a1250'],
  },
  {
    id: 'windUp',
    name: 'Wind-Up Robot',
    rarity: 'legendary',
    tagline: 'Turn the key. Stand back.',
    unlock: { type: 'album' },
    theme: ['#9ff0e6', '#1d6f86'],
  },
  {
    id: 'moonJelly',
    name: 'Moon Jelly',
    rarity: 'mythic',
    tagline: 'Drifts through the night and glows all by himself.',
    unlock: { type: 'album' },
    theme: ['#c9b4ff', '#1b2a80'],
  },
  {
    id: 'phoenix',
    name: 'Phoenix',
    rarity: 'mythic',
    tagline: 'Burns down every evening. Fresh as a daisy by breakfast.',
    unlock: { type: 'album' },
    theme: ['#ffc45a', '#a8161e'],
  },
  {
    id: 'palaceGuard',
    name: 'Palace Guard',
    rarity: 'epic',
    tagline: 'Does not blink. Does not move. Does love tuna.',
    unlock: { type: 'pass' },
    theme: ['#ff8a8a', '#7a0f22'],
  },
  {
    id: 'barnabyWick',
    name: 'Harry Dudley',
    rarity: 'legendary',
    tagline: 'The cat who napped. Through every single lesson.',
    unlock: { type: 'pass' },
    theme: ['#ffd27a', '#6a0f18'],
  },
  {
    id: 'juniperQuill',
    name: 'Dudley Granger',
    rarity: 'legendary',
    tagline: 'Top of the class. Has read every book in the library. Twice.',
    unlock: { type: 'pass' },
    theme: ['#f6d7a8', '#5a1a14'],
  },
  {
    id: 'bigDudley',
    name: 'Big Dudley',
    rarity: 'mythic',
    tagline: 'Always on time. Loudly.',
    unlock: { type: 'pass' },
    theme: ['#ffe3a8', '#2b3f7a'],
  },
  {
    id: 'blackWidow',
    name: 'Black Widow',
    rarity: 'mythic',
    tagline: 'Quiet as a shadow. Hungry as a cat.',
    unlock: { type: 'shop' },
    theme: ['#ff4a5e', '#1a0c14'],
  },
  {
    id: 'spiderMan',
    name: 'Spider-Man',
    rarity: 'mythic',
    tagline: 'With great fluff comes great responsibility.',
    unlock: { type: 'shop' },
    theme: ['#ff4a5a', '#1b3a8f'],
  },
  {
    id: 'herMeowjesty',
    name: 'Her Meowjesty',
    rarity: 'mythic',
    tagline: 'Long may she nap.',
    unlock: { type: 'pass' },
    theme: ['#d9c4f7', '#4a2288'],
  },
  {
    id: 'crimsonHex',
    name: 'Crimson Hex',
    rarity: 'epic',
    tagline: 'A little witch with a lot of chaos in the paws.',
    unlock: { type: 'pass' },
    theme: ['#ff7d8f', '#6d0d24'],
  },
  {
    id: 'pantherPrincess',
    name: 'Panther Princess',
    rarity: 'legendary',
    tagline: 'Royal blood, silver claws and brilliant ideas.',
    unlock: { type: 'pass' },
    theme: ['#b79bff', '#1d1540'],
  },
  {
    id: 'drDuddley',
    name: 'Dr. Dudley',
    rarity: 'mythic',
    tagline: 'Kneel before the Doctor. Or bring him a snack.',
    unlock: { type: 'pass' },
    theme: ['#7fe3a0', '#0f3a25'],
  },
  {
    id: 'sundaeBest',
    name: 'Sundae Best',
    rarity: 'epic',
    tagline: 'Dressed up, with a cherry on top.',
    unlock: { type: 'album' },
    theme: ['#ffb9d6', '#a63a6c'],
  },
  {
    id: 'tidalKing',
    name: 'Tidal King',
    rarity: 'legendary',
    tagline: 'Rules the seven seas. Still hates bath time.',
    unlock: { type: 'album' },
    theme: ['#6fe6dc', '#0b3f7a'],
  },
  {
    id: 'frostPrince',
    name: 'Frost Prince',
    rarity: 'legendary',
    tagline: 'Ice in his crown, warmth in his paws.',
    unlock: { type: 'album' },
    theme: ['#bfeaff', '#1c3f96'],
  },
  {
    id: 'captainCosmo',
    name: 'Captain Cosmo',
    rarity: 'legendary',
    tagline: 'One small step for a cat. One giant nap for catkind.',
    unlock: { type: 'album' },
    theme: ['#ffb067', '#1f2a5c'],
  },
  {
    id: 'sakuraShogun',
    name: 'Sakura Shogun',
    rarity: 'mythic',
    tagline: 'Two swords, a thousand blossoms, nine lives.',
    unlock: { type: 'album' },
    theme: ['#ff9fc2', '#7a0d24'],
  },
  {
    id: 'sunPharaoh',
    name: 'Sun Pharaoh',
    rarity: 'mythic',
    tagline: 'Worshipped for five thousand years. Rightly so.',
    unlock: { type: 'album' },
    theme: ['#ffd76a', '#16357f'],
  },
  {
    id: 'captainBlackpaw',
    name: 'Captain Blackpaw',
    rarity: 'legendary',
    tagline: 'Feared on every sea. Except at bedtime.',
    unlock: { type: 'album' },
    theme: ['#ff9a6a', '#4a0f20'],
  },
  {
    id: 'moonwing',
    name: 'Moonwing Monarch',
    rarity: 'mythic',
    tagline: 'Where he lands, flowers grow.',
    unlock: { type: 'album' },
    theme: ['#a9f5b0', '#3a2286'],
  },
  {
    id: 'finalBoss',
    name: 'The Final Boss',
    rarity: 'mythic',
    tagline: 'He beat them all. Now they work for him.',
    unlock: { type: 'plush' },
    theme: ['#ff7fbe', '#2a1454'],
  },
  {
    id: 'dreamCatcher',
    name: 'Dream Catcher',
    rarity: 'legendary',
    tagline: 'Good dreams get through. The bad ones get tangled up.',
    unlock: { type: 'moon' },
    theme: ['#a8f5dc', '#0f5a66'],
  },
  {
    id: 'dreamKeeper',
    name: 'Dream Keeper',
    rarity: 'mythic',
    tagline: 'Locks the night, opens the morning. Has only lost the key twice.',
    unlock: { type: 'moon' },
    theme: ['#cfa8ff', '#2c1068'],
  },
  {
    id: 'dreamLegend',
    name: 'Dream Legend',
    rarity: 'mythic',
    tagline: 'Dreamt every dream there is. The moon asked for his autograph.',
    unlock: { type: 'moon' },
    theme: ['#ffe48a', '#5a1f66'],
  },
];

export const SKIN_MAP = Object.fromEntries(SKINS.map((s) => [s.id, s])) as Record<SkinId, SkinDef>;

export type AccessorySlot = 'head' | 'face' | 'neck' | 'back' | 'paws' | 'tail';
export const ACCESSORY_SLOTS: AccessorySlot[] = ['head', 'face', 'neck', 'back', 'paws', 'tail'];
export type AccessoryId =
  | 'pinkBow'
  | 'flowerCrown'
  | 'heartGlasses'
  | 'bellCollar'
  | 'bowTie'
  | 'pearlNecklace'
  | 'villainMonocle'
  | 'emeraldCowl'
  | 'hexHalo'
  | 'portalGoggles'
  | 'stormHelm'
  | 'moonclaw'
  | 'starVisor'
  | 'ironCrown'
  | 'propellerCap'
  | 'rubberDuck'
  | 'butterflies'
  | 'captainHat'
  | 'toadstool'
  | 'rainCloud'
  | 'pixelShades'
  | 'snorkel'
  | 'roseForYou'
  | 'rainbowScarf'
  | 'goldenCatch'
  | 'fairyLights'
  | 'friendLocket'
  | 'sleepMask'
  | 'chefHat'
  | 'builderHat'
  | 'goldenKey'
  | 'partyHat'
  | 'explorerPack'
  | 'midnightCape'
  | 'balloonBunch'
  | 'dragonWings'
  | 'rainBoots'
  | 'legWarmers'
  | 'goldBangles'
  | 'rollerSkates'
  | 'tailBow'
  | 'tailRings'
  | 'tailLight'
  | 'sunHat'
  | 'cactusHat'
  | 'headphones'
  | 'unicornHorn'
  | 'littleUfo'
  | 'starGlasses'
  | 'grandMoustache'
  | 'bubbleGum'
  | 'flowerLei'
  | 'holidayCamera'
  | 'firstPlace'
  | 'snailShell'
  | 'ukulele'
  | 'bunnySlippers'
  | 'tailRocket'
  | 'tailPinwheel'
  | 'cucumberMask'
  | 'boxingGloves'
  | 'jesterCap'
  | 'paperWings'
  | 'lavaLamp'
  | 'hourglass'
  | 'cloudShoes'
  | 'littleOctopus'
  | 'flagTail'
  | 'unionBoots'
  | 'bowlerRose'
  | 'unionScarf'
  | 'unionShades'
  | 'shinySpats'
  | 'pocketWatch'
  | 'timeForTea'
  | 'magnifier'
  | 'lampTail'
  | 'percyPigeon'
  | 'bagpipes'
  | 'grandRuff'
  | 'stormBrolly'
  | 'crownJewels'
  | 'topDeck'
  | 'roundSpecs'
  | 'schoolScarf'
  | 'firstWand'
  | 'practiceBroom'
  | 'postOwl'
  | 'wizardHat'
  | 'potionTail'
  | 'moonLantern'
  | 'auroraWings'
  | 'clockWings'
  | 'widowHair'
  | 'arrowNecklace'
  | 'twinBatons'
  | 'widowsBite'
  | 'littleWidow'
  | 'spideyMask'
  | 'webShooters'
  | 'spiderSense'
  | 'ironLegs'
  | 'spiderDrone'
  | 'mamasNeedle'
  | 'marigoldShells';

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  slot: AccessorySlot;
  rarity: Rarity;
  /** null: a reward, never for sale */
  price: number | null;
  /** where a reward comes from: the Doomsday pass (when it says nothing), the London pass, a chest on the Dream Road, Dudley's house, New Year's Eve, the way to 100%, the great clock, or the story */
  from?: 'london' | 'road' | 'home' | 'newyear' | 'moon' | 'clock' | 'story';
  tagline: string;
}

export const ACCESSORIES: AccessoryDef[] = [
  { id: 'pinkBow', name: 'Pink Bow', slot: 'head', rarity: 'common', price: 250, tagline: 'A satin bow, tied just so.' },
  { id: 'bellCollar', name: 'Bell Collar', slot: 'neck', rarity: 'common', price: 200, tagline: 'Jingles with every step.' },
  { id: 'bowTie', name: 'Velvet Bow Tie', slot: 'neck', rarity: 'rare', price: 350, tagline: 'Dressed for the gala.' },
  { id: 'heartGlasses', name: 'Heart Glasses', slot: 'face', rarity: 'rare', price: 450, tagline: 'Sees the world in pink.' },
  { id: 'flowerCrown', name: 'Flower Crown', slot: 'head', rarity: 'epic', price: 600, tagline: 'Picked in the dream meadow.' },
  { id: 'pearlNecklace', name: 'Pearl Necklace', slot: 'neck', rarity: 'epic', price: 700, tagline: 'Seven perfect moon pearls.' },
  { id: 'legWarmers', name: 'Leg Warmers', slot: 'paws', rarity: 'rare', price: 1500, tagline: 'Step, turn, stretch, nap.' },
  { id: 'tailBow', name: 'Tail Bow', slot: 'tail', rarity: 'rare', price: 1500, tagline: 'He will chase this one forever.' },
  { id: 'rainBoots', name: 'Puddle Boots', slot: 'paws', rarity: 'epic', price: 3000, tagline: 'Every puddle is his.' },
  { id: 'explorerPack', name: "Explorer's Pack", slot: 'back', rarity: 'epic', price: 3500, tagline: 'Packed for a trip to the kitchen.' },
  { id: 'balloonBunch', name: 'Four Balloons', slot: 'back', rarity: 'epic', price: 4500, tagline: 'One more and he floats away.' },
  { id: 'tailRings', name: 'Tail Rings', slot: 'tail', rarity: 'epic', price: 5000, tagline: 'Three rings, no fingers. Solved.' },
  { id: 'goldBangles', name: 'Golden Bangles', slot: 'paws', rarity: 'epic', price: 6000, tagline: 'You hear him coming. On purpose.' },
  { id: 'rollerSkates', name: 'Roller Skates', slot: 'paws', rarity: 'legendary', price: 9000, tagline: 'No brakes. No regrets.' },
  { id: 'midnightCape', name: 'Midnight Cape', slot: 'back', rarity: 'legendary', price: 10000, tagline: 'The night sky, tailored to fit.' },
  { id: 'tailLight', name: 'Bright Idea', slot: 'tail', rarity: 'legendary', price: 12000, tagline: 'It lights up when he thinks of food.' },
  { id: 'dragonWings', name: 'Little Dragon Wings', slot: 'back', rarity: 'mythic', price: 20000, tagline: 'Take-off is a matter of time.' },
  { id: 'sunHat', name: 'Sunflower Hat', slot: 'head', rarity: 'common', price: 800, tagline: 'Shade for two ears.' },
  { id: 'grandMoustache', name: 'Grand Moustache', slot: 'face', rarity: 'rare', price: 900, tagline: 'Combed twice a day.' },
  { id: 'flowerLei', name: 'Island Garland', slot: 'neck', rarity: 'rare', price: 900, tagline: 'Smells like holidays.' },
  { id: 'cactusHat', name: 'Please Do Not Hug', slot: 'head', rarity: 'rare', price: 1300, tagline: 'He waters it. Sometimes.' },
  { id: 'starGlasses', name: 'Superstar Shades', slot: 'face', rarity: 'rare', price: 1600, tagline: 'No photos. All right, one photo.' },
  { id: 'firstPlace', name: 'First Place', slot: 'neck', rarity: 'epic', price: 2000, tagline: 'World champion in lying down.' },
  { id: 'holidayCamera', name: 'Holiday Camera', slot: 'neck', rarity: 'epic', price: 2800, tagline: 'Four hundred photos of the same bird.' },
  { id: 'bunnySlippers', name: 'Bunny Slippers', slot: 'paws', rarity: 'epic', price: 2800, tagline: 'They hop. He does not.' },
  { id: 'bubbleGum', name: 'Bubble Gum', slot: 'face', rarity: 'epic', price: 3500, tagline: 'Bigger… bigger… pop!' },
  { id: 'ukulele', name: 'Beach Ukulele', slot: 'back', rarity: 'epic', price: 4000, tagline: 'He knows one song. It is about fish.' },
  { id: 'headphones', name: 'Beat Ears', slot: 'head', rarity: 'epic', price: 4800, tagline: 'Four ears, one great song.' },
  { id: 'snailShell', name: 'Home Sweet Shell', slot: 'back', rarity: 'legendary', price: 7000, tagline: 'Never far from his bed.' },
  { id: 'unicornHorn', name: 'Unicorn Horn', slot: 'head', rarity: 'legendary', price: 8000, tagline: 'He always knew it.' },
  { id: 'tailRocket', name: 'Tail Rocket', slot: 'tail', rarity: 'legendary', price: 9500, tagline: 'Explains the zoomies.' },
  { id: 'littleUfo', name: 'Close Encounter', slot: 'head', rarity: 'mythic', price: 16000, tagline: 'They came for him. He told them to wait.' },
  { id: 'potionTail', name: 'Bubbling Brew', slot: 'tail', rarity: 'rare', price: 1800, tagline: 'Do not drink. Do not sniff. Fine, one sniff.' },
  { id: 'wizardHat', name: 'Starry Wizard Hat', slot: 'head', rarity: 'epic', price: 4200, tagline: 'Pointy, starry, and a little bit wise.' },
  { id: 'villainMonocle', name: 'Villain Monocle', slot: 'face', rarity: 'rare', price: null, tagline: 'For reading evil plans. And menus.' },
  { id: 'emeraldCowl', name: 'Emerald Cowl', slot: 'neck', rarity: 'rare', price: null, tagline: 'Held together by two golden paws.' },
  { id: 'hexHalo', name: 'Hex Halo', slot: 'head', rarity: 'epic', price: null, tagline: 'Floating crystals, humming softly.' },
  { id: 'portalGoggles', name: 'Portal Goggles', slot: 'head', rarity: 'rare', price: null, tagline: 'See where you are about to end up.' },
  { id: 'stormHelm', name: 'Storm Helm', slot: 'head', rarity: 'epic', price: null, tagline: 'Winged, weatherproof and worthy.' },
  { id: 'moonclaw', name: 'Moonclaw', slot: 'neck', rarity: 'epic', price: null, tagline: 'Silver claws that glow at night.' },
  { id: 'starVisor', name: 'Star Visor', slot: 'face', rarity: 'epic', price: null, tagline: 'The future is bright. Wear this.' },
  { id: 'ironCrown', name: 'Iron Crown', slot: 'head', rarity: 'legendary', price: null, tagline: 'Heavy is the head. Worth it.' },
  { id: 'propellerCap', name: 'Propeller Cap', slot: 'head', rarity: 'rare', price: null, from: 'road', tagline: 'Cleared for take-off. Any minute now.' },
  { id: 'pixelShades', name: 'Pixel Shades', slot: 'face', rarity: 'rare', price: null, from: 'road', tagline: 'Deal with it.' },
  { id: 'rainbowScarf', name: 'Rainbow Scarf', slot: 'neck', rarity: 'rare', price: null, from: 'road', tagline: 'Grandma knitted. And knitted. And knitted.' },
  { id: 'toadstool', name: 'Toadstool Cap', slot: 'head', rarity: 'epic', price: null, from: 'road', tagline: 'Comes with its own ladybird.' },
  { id: 'roseForYou', name: 'A Rose for You', slot: 'face', rarity: 'epic', price: null, from: 'road', tagline: 'Smooth. Very smooth.' },
  { id: 'rubberDuck', name: 'Captain Quack', slot: 'head', rarity: 'epic', price: null, from: 'road', tagline: 'The only good thing about bath time.' },
  { id: 'fairyLights', name: 'Fairy Lights', slot: 'neck', rarity: 'epic', price: null, from: 'road', tagline: 'Every evening is a party.' },
  { id: 'snorkel', name: 'Deep Diver', slot: 'face', rarity: 'epic', price: null, from: 'road', tagline: 'Fish spotted. Repeat: fish spotted.' },
  { id: 'butterflies', name: 'Butterfly Friends', slot: 'head', rarity: 'legendary', price: null, from: 'road', tagline: 'They like it best between his ears.' },
  { id: 'rainCloud', name: 'Personal Weather', slot: 'head', rarity: 'legendary', price: null, from: 'road', tagline: 'Light showers, with a chance of naps.' },
  { id: 'goldenCatch', name: 'The Golden Catch', slot: 'neck', rarity: 'legendary', price: null, from: 'road', tagline: 'Eighteen carats. Zero calories.' },
  { id: 'captainHat', name: "Captain's Tricorn", slot: 'head', rarity: 'legendary', price: null, from: 'road', tagline: 'The terror of the seven sofas.' },
  { id: 'tailPinwheel', name: 'Pinwheel Tail', slot: 'tail', rarity: 'rare', price: null, from: 'road', tagline: 'Powered by zoomies.' },
  { id: 'cucumberMask', name: 'Spa Day', slot: 'face', rarity: 'rare', price: null, from: 'road', tagline: 'Do not disturb. Do not eat the slices.' },
  { id: 'boxingGloves', name: 'Knockout Gloves', slot: 'paws', rarity: 'epic', price: null, from: 'road', tagline: 'Undefeated against cushions.' },
  { id: 'jesterCap', name: 'Jingle Jester', slot: 'head', rarity: 'epic', price: null, from: 'road', tagline: 'Three bells. Zero sneaking up on mice.' },
  { id: 'paperWings', name: 'Paper Wings', slot: 'back', rarity: 'epic', price: null, from: 'road', tagline: 'Folded a thousand times.' },
  { id: 'lavaLamp', name: 'Groovy Lamp', slot: 'head', rarity: 'legendary', price: null, from: 'road', tagline: 'He could watch it for hours. He did.' },
  { id: 'hourglass', name: 'Nap Timer', slot: 'neck', rarity: 'legendary', price: null, from: 'road', tagline: 'Always turned over just in time.' },
  { id: 'cloudShoes', name: 'Cloud Walkers', slot: 'paws', rarity: 'mythic', price: null, from: 'road', tagline: 'Softer than soft. Forecast: sunny.' },
  { id: 'littleOctopus', name: 'Olly the Octopus', slot: 'head', rarity: 'mythic', price: null, from: 'road', tagline: 'Eight arms, and all of them for hugging.' },
  { id: 'flagTail', name: 'Little Patriot', slot: 'tail', rarity: 'rare', price: null, from: 'london', tagline: 'Waves at everybody.' },
  { id: 'unionBoots', name: 'Rainy Day Boots', slot: 'paws', rarity: 'rare', price: null, from: 'london', tagline: 'Tested in eleven kinds of rain.' },
  { id: 'bowlerRose', name: 'Bowler and Rose', slot: 'head', rarity: 'rare', price: null, from: 'london', tagline: 'Good morning. Good morning. Good morning.' },
  { id: 'unionScarf', name: 'Match Day Scarf', slot: 'neck', rarity: 'rare', price: null, from: 'london', tagline: 'He does not know the rules. He shouts anyway.' },
  { id: 'unionShades', name: 'Cool Britannia', slot: 'face', rarity: 'epic', price: null, from: 'london', tagline: 'The sun came out for four minutes.' },
  { id: 'shinySpats', name: 'Shiny Shoes', slot: 'paws', rarity: 'epic', price: null, from: 'london', tagline: 'You can see your own whiskers in them.' },
  { id: 'pocketWatch', name: 'Nap O’Clock', slot: 'neck', rarity: 'epic', price: null, from: 'london', tagline: 'Shows the real time. It is always nap time.' },
  { id: 'timeForTea', name: 'Time for Tea', slot: 'head', rarity: 'epic', price: null, from: 'london', tagline: 'Two sugars, one biscuit, no spilling.' },
  { id: 'magnifier', name: 'The Curious Case', slot: 'face', rarity: 'epic', price: null, from: 'london', tagline: 'The missing sausage. He has a suspect: himself.' },
  { id: 'lampTail', name: 'Lamplighter', slot: 'tail', rarity: 'epic', price: null, from: 'london', tagline: 'Lights the whole street on his evening round.' },
  { id: 'percyPigeon', name: 'Percy the Pigeon', slot: 'head', rarity: 'legendary', price: null, from: 'london', tagline: 'Best friends, as long as there are crumbs.' },
  { id: 'bagpipes', name: 'Bagpipes', slot: 'back', rarity: 'legendary', price: null, from: 'london', tagline: 'The neighbours have moved.' },
  { id: 'grandRuff', name: 'The Grand Ruff', slot: 'neck', rarity: 'legendary', price: null, from: 'london', tagline: 'Fashion from four hundred years ago. Still itches.' },
  { id: 'stormBrolly', name: 'Storm Brolly', slot: 'back', rarity: 'legendary', price: null, from: 'london', tagline: 'The cloud follows him. The umbrella too.' },
  { id: 'crownJewels', name: 'Crown Jewels', slot: 'head', rarity: 'mythic', price: null, from: 'london', tagline: 'Please return before closing time.' },
  { id: 'topDeck', name: 'Top Deck', slot: 'head', rarity: 'mythic', price: null, from: 'london', tagline: 'Every seven minutes. Unless he shakes his head.' },
  { id: 'roundSpecs', name: 'Round Specs', slot: 'face', rarity: 'rare', price: null, from: 'london', tagline: 'For reading spell books. And the back of the cereal box.' },
  { id: 'schoolScarf', name: 'Whiskerwick Scarf', slot: 'neck', rarity: 'rare', price: null, from: 'london', tagline: 'Scarlet and gold, for cheering at the broom match.' },
  { id: 'practiceBroom', name: 'Practice Broom', slot: 'back', rarity: 'epic', price: null, from: 'london', tagline: 'Flying lessons start Tuesday. It cannot wait.' },
  { id: 'firstWand', name: 'First Wand', slot: 'paws', rarity: 'epic', price: null, from: 'london', tagline: 'It chose him. Mostly because he sat on it.' },
  { id: 'postOwl', name: 'Post Owl', slot: 'head', rarity: 'legendary', price: null, from: 'london', tagline: 'Brings the letters. Keeps the biscuits.' },
  { id: 'friendLocket', name: 'Best Friends Locket', slot: 'neck', rarity: 'epic', price: null, from: 'home', tagline: 'Wait for it… there you both are.' },
  { id: 'sleepMask', name: 'Five More Minutes', slot: 'face', rarity: 'epic', price: null, from: 'home', tagline: 'Awake? Barely.' },
  { id: 'chefHat', name: 'Chef Dudley', slot: 'head', rarity: 'legendary', price: null, from: 'home', tagline: 'Today on the menu: fish, with fish.' },
  { id: 'builderHat', name: 'Master Builder', slot: 'head', rarity: 'epic', price: null, from: 'home', tagline: 'He pointed. You did the work.' },
  { id: 'goldenKey', name: 'The Golden Key', slot: 'neck', rarity: 'legendary', price: null, from: 'home', tagline: 'Opens every door. And every tin.' },
  { id: 'partyHat', name: 'Midnight Party Hat', slot: 'head', rarity: 'legendary', price: null, from: 'newyear', tagline: 'Three… two… one… MEOW!' },
  // on the way to 100% (config/moon.ts)
  { id: 'moonLantern', name: 'Moon Lantern', slot: 'paws', rarity: 'legendary', price: null, from: 'moon', tagline: 'A little piece of the night, on a stick.' },
  { id: 'auroraWings', name: 'Aurora Wings', slot: 'back', rarity: 'mythic', price: null, from: 'moon', tagline: 'Woven from northern light. Dry clean only.' },
  // for everybody, when Big Ben strikes six (config/bigben.ts)
  { id: 'clockWings', name: 'Clockwork Wings', slot: 'back', rarity: 'legendary', price: null, from: 'clock', tagline: 'Wound up by all of us together.' },
  // the Black Widow set (WIDOW_SET): first only together, after its week also one by one (config/shop.ts)
  { id: 'widowHair', name: 'Red Waves', slot: 'head', rarity: 'legendary', price: 8000, tagline: 'Red as a warning light. Soft as a cushion.' },
  { id: 'arrowNecklace', name: 'Arrow Necklace', slot: 'neck', rarity: 'epic', price: 3000, tagline: 'A present from his best friend. He never takes it off.' },
  { id: 'twinBatons', name: 'Twin Batons', slot: 'back', rarity: 'legendary', price: 7500, tagline: 'For very secret missions. Like the fridge.' },
  { id: 'widowsBite', name: "Widow's Bite", slot: 'paws', rarity: 'epic', price: 5500, tagline: 'A little sting. A lot of style.' },
  { id: 'littleWidow', name: 'Little Widow', slot: 'tail', rarity: 'epic', price: 4000, tagline: 'Eight legs, one hourglass, zero manners.' },
  // the Spider-Man set (SPIDER_SET): first only together, after its week also one by one (config/shop.ts)
  { id: 'spideyMask', name: 'Spidey Mask', slot: 'face', rarity: 'legendary', price: 8000, tagline: 'Big white eyes. He had those already.' },
  { id: 'webShooters', name: 'Web-Shooters', slot: 'paws', rarity: 'epic', price: 5500, tagline: 'Homemade. Thwip! Mostly at the curtains.' },
  { id: 'spiderSense', name: 'Spider-Sense', slot: 'head', rarity: 'epic', price: 3500, tagline: 'It tingles when somebody opens the fridge.' },
  { id: 'ironLegs', name: 'Iron Legs', slot: 'back', rarity: 'legendary', price: 7500, tagline: 'Four more legs. Still lands on his feet.' },
  { id: 'spiderDrone', name: 'Spider-Drone', slot: 'tail', rarity: 'epic', price: 4500, tagline: 'A tiny friend who films his best side.' },
  // for a finished patch of the quilt (src/core/campaign.ts)
  { id: 'mamasNeedle', name: "Mama's Needle", slot: 'neck', rarity: 'legendary', price: null, from: 'story', tagline: 'Carved from a fishbone. The thread is still blue.' },
  { id: 'marigoldShells', name: "Marigold's Shells", slot: 'neck', rarity: 'legendary', price: null, from: 'story', tagline: 'Five of them, from large to small. She counted twice.' },
];

/** what he has on: one thing per place, and his own eyes, ears and tail (src/config/style.ts) written down as one short text */
export type Worn = Partial<Record<AccessorySlot, AccessoryId>> & { style?: string };

export const ACCESSORY_MAP = Object.fromEntries(ACCESSORIES.map((a) => [a.id, a])) as Record<AccessoryId, AccessoryDef>;

/** what the shop sells */
export const SHOP_ACCESSORIES = ACCESSORIES.filter((a): a is AccessoryDef & { price: number } => a.price !== null);

/** a whole outfit the player wants to keep: everything he wore together */
export interface SavedLook {
  skin: SkinId;
  accessories: Worn;
}
export const MAX_LOOKS = 12;

/** Skins that occupy an accessory slot hide the accessory in that slot. */
export const SKIN_OCCUPIES: Partial<Record<SkinId, AccessorySlot[]>> = {
  royal: ['head', 'neck', 'back', 'paws'],
  strawberry: ['head'],
  dreamer: ['head'],
  angel: ['back'],
  celestial: ['head', 'neck', 'back', 'paws'],
  cozy: [],
  gardenGnome: ['head', 'face', 'neck', 'paws'],
  bumblebee: ['head', 'neck', 'back', 'paws'],
  rockStar: ['head', 'neck', 'back', 'paws'],
  windUp: ['head', 'neck', 'back', 'paws'],
  moonJelly: ['head', 'neck', 'back', 'paws'],
  phoenix: ['head', 'neck', 'back', 'paws', 'tail'],
  palaceGuard: ['head', 'neck', 'back', 'paws'],
  barnabyWick: ['head', 'face', 'neck', 'back', 'paws'],
  juniperQuill: ['head', 'neck', 'back', 'paws'],
  bigDudley: ['head', 'neck', 'back', 'paws'],
  herMeowjesty: ['head', 'neck', 'back', 'paws'],
  crimsonHex: ['head', 'neck', 'back'],
  pantherPrincess: ['head', 'face', 'neck', 'paws', 'tail'],
  drDuddley: ['head', 'face', 'neck', 'back', 'paws', 'tail'],
  sundaeBest: ['head', 'neck', 'back', 'paws', 'tail'],
  tidalKing: ['head', 'neck', 'back', 'paws', 'tail'],
  frostPrince: ['head', 'neck', 'back', 'paws'],
  captainCosmo: ['head', 'face', 'neck', 'back', 'paws'],
  sakuraShogun: ['head', 'neck', 'back', 'paws'],
  sunPharaoh: ['head', 'face', 'neck', 'back', 'paws'],
  captainBlackpaw: ['head', 'neck', 'back', 'paws'],
  moonwing: ['head', 'neck', 'back', 'paws', 'tail'],
  finalBoss: ['head', 'neck', 'back', 'paws', 'tail'],
  dreamCatcher: ['head', 'neck', 'back', 'paws', 'tail'],
  dreamKeeper: ['head', 'neck', 'back', 'paws'],
  dreamLegend: ['head', 'neck', 'back', 'paws', 'tail'],
  // everything of the set goes on top of it
  blackWidow: [],
  spiderMan: [],
};

export interface CollectionDef {
  id: string;
  name: string;
  tagline: string;
  accessories: AccessoryId[];
  /** Discount applied to the summed price of the items not yet owned. */
  discount: number;
  /** an outfit that comes with the set, and only with it */
  skin?: SkinId;
  /** a set with an outfit has a price of its own (for all of it; less for what is missing) */
  price?: number;
  /** what the outfit counts for when a part of the set is yours already */
  skinWorth?: number;
  theme: [string, string];
}

export const COLLECTIONS: CollectionDef[] = [
  { id: 'sweet-picnic', name: 'Sweet Picnic', tagline: 'Ribbons, stripes and rose-tinted days.', accessories: ['pinkBow', 'heartGlasses', 'legWarmers'], discount: 0.25, theme: ['#ffc2cf', '#d23e5c'] },
  { id: 'beach-day', name: 'Beach Day', tagline: 'Sand between his toes. All eighteen of them.', accessories: ['sunHat', 'flowerLei', 'ukulele'], discount: 0.25, theme: ['#ffe08a', '#1f9fb4'] },
  { id: 'gala-night', name: 'Gala Night', tagline: 'For very important cats.', accessories: ['bowTie', 'goldBangles', 'tailRings'], discount: 0.25, theme: ['#f6cd6a', '#7a1834'] },
  { id: 'great-outdoors', name: 'Great Outdoors', tagline: 'To the end of the garden, and back for dinner.', accessories: ['explorerPack', 'rainBoots', 'holidayCamera'], discount: 0.25, theme: ['#a8dc8f', '#2f6b46'] },
  { id: 'sleepover', name: 'Sleepover', tagline: 'Slippers on, blanket up, one more story.', accessories: ['flowerCrown', 'bunnySlippers', 'snailShell'], discount: 0.25, theme: ['#c9d7ff', '#6a58c4'] },
  { id: 'roller-disco', name: 'Roller Disco', tagline: 'Round and round until the lights go on.', accessories: ['headphones', 'starGlasses', 'rollerSkates'], discount: 0.25, theme: ['#ff9ad0', '#5a2fb0'] },
  { id: 'birthday-party', name: 'Birthday Party', tagline: 'It is always somebody’s birthday.', accessories: ['bubbleGum', 'balloonBunch', 'tailBow'], discount: 0.25, theme: ['#ffb3d9', '#c23f86'] },
  { id: 'magic-show', name: 'The Magic Show', tagline: 'He made the fish disappear.', accessories: ['grandMoustache', 'midnightCape', 'tailLight'], discount: 0.25, theme: ['#8f7cf2', '#1c1450'] },
  { id: 'fairy-tale', name: 'Fairy Tale', tagline: 'Half unicorn, half dragon, all cat.', accessories: ['unicornHorn', 'pearlNecklace', 'dragonWings'], discount: 0.25, theme: ['#ffc4ea', '#a8324f'] },
  { id: 'space-trip', name: 'Space Trip', tagline: 'Back before breakfast.', accessories: ['littleUfo', 'bellCollar', 'tailRocket'], discount: 0.25, theme: ['#9ff0d8', '#2a2a78'] },
];

/** The Dudley Romanoff Bundle, with the Black Widow suit: one week in the shop for less, after that now and then the set of the day (config/shop.ts) */
export const WIDOW_SET: CollectionDef = {
  id: 'black-widow',
  name: 'Dudley Romanoff Bundle',
  tagline: 'Zipped up, belted and ready for a secret mission. To the fridge.',
  accessories: ['widowHair', 'arrowNecklace', 'twinBatons', 'widowsBite', 'littleWidow'],
  discount: 0,
  skin: 'blackWidow',
  price: 15000,
  skinWorth: 12000,
  theme: ['#ff4a5e', '#1a0c14'],
};
/** The Peter Purrker Bundle, with the Spider-Man suit: one week for less after the week of Black Widow, then now and then the set of the day (config/shop.ts) */
export const SPIDER_SET: CollectionDef = {
  id: 'spider-man',
  name: 'Peter Purrker Bundle',
  tagline: 'Friendly neighbourhood cat. Swings by when there are snacks.',
  accessories: ['spideyMask', 'webShooters', 'spiderSense', 'ironLegs', 'spiderDrone'],
  discount: 0,
  skin: 'spiderMan',
  price: 15000,
  skinWorth: 12000,
  theme: ['#ff4a5a', '#1b3a8f'],
};
export const ALL_SETS: CollectionDef[] = [...COLLECTIONS, WIDOW_SET, SPIDER_SET];
export const SHOP_SET_MAP = Object.fromEntries(ALL_SETS.map((c) => [c.id, c])) as Record<string, CollectionDef>;

/** what a set costs you: what is still missing (`full`), and what you pay for it */
export function setPrice(c: CollectionDef, ownedAcc: readonly AccessoryId[], ownedSkins: readonly SkinId[]) {
  const missing = c.accessories.filter((a) => !ownedAcc.includes(a));
  const value = (list: readonly AccessoryId[], skin: boolean) => list.reduce((n, a) => n + (ACCESSORY_MAP[a].price ?? 0), 0) + (skin && c.skin ? (c.skinWorth ?? 0) : 0);
  const skin = !!c.skin && !ownedSkins.includes(c.skin);
  const left = value(missing, skin);
  if (c.price === undefined) return { full: left, price: Math.round((left * (1 - c.discount)) / 10) * 10 };
  const part = Math.round((c.price * left) / value(c.accessories, true) / 10) * 10;
  return { full: part, price: part };
}

/** what the outfits cost that were in the shop before version 2.5.0 (only to read old saves) */
export const ONCE_SOLD: Partial<Record<SkinId, number>> = { cozy: 500, dreamer: 700, strawberry: 900, angel: 1200, royal: 2000, celestial: 3500 };
