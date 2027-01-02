/**
 * The update log players see under "What's new". Newest first.
 * Every published version gets an entry here; the version number also decides
 * when stored pictures are made again, so raise it with every release.
 */
import type { Overlay } from '../app/nav';
import type { SkinId, Worn } from './cosmetics';
import type { GameId } from './games';
import { BEN, benNow } from './bigben';
import { LONDON_STARTS, seasonNow } from './seasons';

export type UpdateTag = 'new' | 'better' | 'fixed';

export interface UpdateEntry {
  version: string;
  date: string;
  title: string;
  /** big news: outfits in the window (none: Dudley with his dream code), or the bosses, and a button to the new place */
  show?: {
    skins: SkinId[];
    /** a smaller size for outfits that carry a lot */ size?: number;
    /** what they wear with it (then there is no chest beside them: it came from the shop) */ wear?: Worn;
    bosses?: boolean;
    /** Dudley's living room, with furniture out of the shop */ house?: boolean;
    /** Dudley hopping past the seven places of Dudley Jump */ jump?: boolean;
    /** Dudley Golf: a ball of wool rolls from world to world */ golf?: boolean;
    /** a street full of the new places in Fridge Dreams */ street?: boolean;
    /** Dudley's easel, where one painting after the other gets its colours */ easel?: boolean;
    /** the great clock, fast asleep in the evening */ clock?: boolean;
    /** Dudley next to one of his notes */ note?: boolean;
    /** the mirror of the Locker, with Dudley in your own outfit */ mirror?: boolean;
    button: string;
    to: Overlay | GameId | 'home' | 'locker' | 'shop';
  };
  /** not in the log before this moment */
  from?: number;
  items: { tag: UpdateTag; text: string }[];
}

const LOG: UpdateEntry[] = [
  {
    version: '3.4.0',
    date: 'January 2, 2027',
    title: 'Fifteen new courses',
    show: { skins: [], golf: true, button: 'To the courses', to: 'pawgolf' },
    items: [
      { tag: 'new', text: 'Dudley Golf has 15 new courses, 25 in all. Bowl a strike, shoot out of a pirate cannon, bounce on mushrooms, ride on a record and mind the toy trains.' },
      { tag: 'new', text: 'New things to play with: gates with a paw that opens them, wind, currents, trampolines, blocks to smash and floors that turn.' },
      { tag: 'better', text: 'Goals are easier to reach. Neon Pinball, Clockwork Tower, Volcano Peak and Candy Kingdom give you one stroke more.' },
      { tag: 'better', text: 'Over the Rainbow is a lot friendlier: the rainbow carries the ball calmly to the other side.' },
      { tag: 'better', text: 'Jumping feels better: a ball in the air flies over the edges, and a trampoline always throws it to the other side.' },
    ],
  },
  {
    version: '3.3.1',
    date: 'January 2, 2027',
    title: 'Golden pieces',
    items: [
      { tag: 'new', text: 'Dudley is on his way with a golden parcel for everybody: two golden pieces for your painting, for free!' },
      { tag: 'better', text: 'Golden pieces are a lot less rare. Big and weekly chests hold one more than twice as often, even the first chest of the week can have one now, and 35 doubles are a golden piece of your choice, no longer 45.' },
    ],
  },
  {
    version: '3.3.0',
    date: 'January 2, 2027',
    title: 'Dudley Golf',
    show: { skins: [], golf: true, button: 'Play Dudley Golf', to: 'pawgolf' },
    items: [
      { tag: 'new', text: 'A brand-new game: Dudley Golf! Pull back, aim and let Dudley smack a ball of wool into the basket. Ten courses, and every one is a world of its own, from a sunny beach to a pinball machine, the moon and a volcano.' },
      { tag: 'new', text: 'Three stars on every course: get the ball in, catch the golden fish on the way, and finish in only a few strokes. There is no clock, and you can always try again.' },
      { tag: 'better', text: 'Dudley Golf takes the place of Dream Rooms. Nothing you earned there is lost: your trophies and stars now count for Dudley Golf, and your finished rooms still hang in your gallery.' },
      { tag: 'new', text: 'These ten courses are only the beginning. Many more are on their way.' },
    ],
  },
  {
    version: '3.2.0',
    date: 'January 2, 2027',
    title: 'Stickers in the shop',
    items: [
      { tag: 'new', text: 'The Dream Shop now sells podium stickers: sixteen brand-new ones, three different ones every day, and one of them always cheaper. Tap one to see it on your own podium first.' },
      { tag: 'new', text: 'Meet Daukey, a jar of black olives, Dudley in pixels and a Dudley from another universe. Your collection just got bigger, but 100% did not get any harder.' },
    ],
  },
  {
    version: '3.1.1',
    date: 'January 2, 2027',
    title: 'Fridges stay friendly',
    items: [{ tag: 'better', text: 'From level 76 on, Fridge Dreams no longer gets harder: level 250 asks as much of you as level 75. Your finished levels, your stars and the notes you already have stay yours.' }],
  },
  {
    version: '3.1.0',
    date: 'January 2, 2027',
    title: 'Longer on one battery',
    items: [
      { tag: 'better', text: 'Your battery lasts longer. Dudley and the games use far less power while you are thinking, and when you put your phone down the pictures come to rest. One touch and everything moves again.' },
      { tag: 'better', text: 'Sound and music switched off? Then they no longer cost any power either.' },
      { tag: 'better', text: 'The story "Als eerste thuis" has been taken out of the game again. The coins and presents you got from it are yours to keep, and your moon is as full as it was before.' },
    ],
  },
  {
    version: '3.0.0',
    date: 'January 1, 2027',
    title: 'Dudley by the sea',
    items: [{ tag: 'new', text: 'A new main menu: Dudley sits by the sea, and everything else has found its own quiet place right under him. Tap the lighthouse!' }],
  },
  {
    version: '2.10.1',
    date: 'January 1, 2027',
    title: 'All seen',
    items: [{ tag: 'better', text: 'Lots of new things in your Locker? One tap on "Mark all seen" clears every NEW at once: outfits, things to wear, eyes and stickers. You do not have to try them on any more.' }],
  },
  {
    version: '2.10.0',
    date: 'December 30, 2026',
    title: 'The Peter Purrker Bundle',
    show: { skins: ['spiderMan'], wear: { head: 'spiderSense', face: 'spideyMask', back: 'ironLegs', paws: 'webShooters', tail: 'spiderDrone' }, button: 'To the shop', to: 'shop' },
    items: [
      { tag: 'new', text: 'Spider-Man swings into the shop! Five new things: a mask with big white eyes, homemade Web-Shooters that go thwip, a Spider-Sense that tingles, four Iron Legs for his back, and a little Spider-Drone that follows his tail.' },
      { tag: 'new', text: 'From January 1 they come by in the daily shop, one by one. Wear them with any outfit you like.' },
      { tag: 'new', text: 'Now and then the whole Peter Purrker Bundle is the set of the day: all five things and his new red and blue suit, which you can only get with the bundle.' },
    ],
  },
  {
    version: '2.9.0',
    date: 'December 30, 2026',
    title: 'The Dudley Romanoff Bundle',
    show: { skins: ['blackWidow'], wear: { head: 'widowHair', neck: 'arrowNecklace', back: 'twinBatons', paws: 'widowsBite', tail: 'littleWidow' }, button: 'To the shop', to: 'shop' },
    items: [
      { tag: 'new', text: 'Black Widow is in the shop! The Dudley Romanoff Bundle has the suit, red waves of hair, the arrow necklace, two batons for his back, Widow\'s Bites that crackle blue, and a very small spider for the tip of his tail.' },
      { tag: 'new', text: 'This week only, the whole bundle costs 10,000 coins instead of 15,000. The offer ends on January 6.' },
      { tag: 'new', text: 'Every piece is yours on its own as well: wear the hair, the bites or the little spider with any other outfit.' },
      { tag: 'new', text: 'After this week the five things come back in the shop one by one, and now and then the whole bundle is the set of the day.' },
    ],
  },
  {
    version: '2.8.0',
    date: 'December 29, 2026',
    title: 'A note from Dudley',
    show: { skins: [], note: true, button: 'Show me the levels', to: { kind: 'levels', game: 'fridgedreams' } },
    items: [
      { tag: 'new', text: 'Dudley leaves notes in Fridge Dreams! In 50 levels he asks for something special: put two friends side by side, fill his golden shelf, build a tower, keep things apart, or leave his cushion free, so he can take a nap in there.' },
      { tag: 'new', text: 'He reads his note out before you begin and holds on to it while you pack. Everything he means has a star on it, and you see right away when it is good, or not yet.' },
      { tag: 'new', text: 'Every note that comes true is a star and 60 coins, and it goes on the door of his fridge. The door has presents too, all the way up to a Rainbow Food Truck.' },
      { tag: 'new', text: 'The 50 stars count for 100%, so your moon may be a tiny bit less full today. Your rank stays yours. Did you finish a level with a note before? Play it again: the star is waiting under MISSED on the map.' },
      { tag: 'better', text: 'Fridge Dreams stops getting harder after level 100. Levels 101 to 250 have been packed all over again, a good deal friendlier. Your trophies and stars stay yours.' },
      { tag: 'better', text: 'A hint in Fridge Dreams knows what is on the note, and helps you there as well.' },
    ],
  },
  {
    version: '2.7.0',
    date: 'December 27, 2026',
    title: 'Wake Big Ben together',
    // not a word about it before the clock begins
    from: BEN.starts,
    show: { skins: [], clock: true, button: 'To Big Ben', to: { kind: 'clock' } },
    items: [
      { tag: 'new', text: 'Big Ben has fallen fast asleep next to Dudley, and nobody can wake him alone. Until January 6 all players turn one great clock, together!' },
      { tag: 'new', text: 'Every level you finish is a cog for the clock, also one you play again. Points in Dream Blocks, Dream Wars and Dudley Jump turn cogs as well.' },
      { tag: 'new', text: 'Twelve times the bell strikes, and every time there is a present for everybody: coins, chests, a sticker, wings that really tick, and two showpieces for Dudley\'s house.' },
      { tag: 'new', text: 'The list next to the clock shows everybody who helped, with their own Dudley and all the cogs they turned.' },
      { tag: 'better', text: 'Is the clock done and is there still a present of yours in it? It waits for you until London 2027 ends.' },
    ],
  },
  {
    version: '2.6.1',
    date: 'December 27, 2026',
    title: 'Wake up in a dream',
    // together with the season; the moon stays the big picture, for who has not seen it yet
    from: LONDON_STARTS,
    show: { skins: ['dreamCatcher', 'dreamLegend', 'dreamKeeper'], size: 140, button: 'See my moon', to: { kind: 'moon' } },
    items: [
      { tag: 'new', text: 'A whole new start screen! Dudley sleeps on his cloud, in your own outfit, while the moon fills up with light. Then he wakes up, high above a sea of clouds, under the northern lights.' },
      { tag: 'new', text: 'All six games float around him in dream bubbles. Swipe to give them a spin, and watch your finger leave stardust.' },
      { tag: 'new', text: 'Tap to start, and Dudley flies straight through the moon into the game. Oh, and keep an eye out for the star whale.' },
    ],
  },
  {
    version: '2.6.0',
    date: 'December 27, 2026',
    title: 'The road to 100%',
    // everything in here begins together with the season
    from: LONDON_STARTS,
    show: { skins: ['dreamCatcher', 'dreamLegend', 'dreamKeeper'], size: 140, button: 'See my moon', to: { kind: 'moon' } },
    items: [
      { tag: 'new', text: 'How much of the dream world is yours? A moon with cat ears on the main menu shows it. Every star, trophy, heart and wish makes it a little fuller, and at 100% it is a full moon. Everything you did before today counts.' },
      { tag: 'new', text: 'Dream Rooms has been dreamed all over again. Every room is fast asleep in the dark, and everything you put in its place wakes a piece of it up in full colour.' },
      { tag: 'new', text: 'Dudley helps in Dream Rooms now: fill his paw and he whirls a whole bunch of things home at once. And if he dreams of something, find it for him!' },
      { tag: 'better', text: 'One tap and the box in Dream Rooms keeps the things coming. There are presents to unwrap, lamps go on and the piano plays: tap anything in a room to see what it does.' },
      { tag: 'better', text: 'It is evening on the main menu: a deep sky full of stars, with Dudley in the spotlight. The pass and the Dream Road are two pictures next to each other, and on the road you see him walk to the next chest.' },
      { tag: 'better', text: 'The small bosses of Dream Wars take it a little easier on your eyes: you still see where they aim, without the whole sky lighting up.' },
      { tag: 'better', text: 'Dudley\'s wishes in Color Sort are a little bit easier to make true.' },
      { tag: 'fixed', text: 'The rows in the locker and in the pass can be dragged now, with your finger or a mouse.' },
      { tag: 'fixed', text: 'Walls and floors in Dudley\'s house no longer turn black on some phones.' },
      { tag: 'new', text: 'Five ranks on the way: Dream Walker at 20%, Dream Catcher at 40%, Dream Weaver at 60%, Dream Keeper at 80% and Dream Legend at 100%. Each one brings something to wear that exists nowhere else, a showpiece for his house, coins and a sign next to your name.' },
      { tag: 'new', text: 'Tap the moon to see what it is made of, what every part is worth and what fills it the fastest tonight.' },
      { tag: 'new', text: 'The leaderboard was made all over again, and it is about completion now: who has the fullest moon? Trophies and the best runs have a stage of their own, one tab away.' },
      { tag: 'new', text: 'Profiles show the moon and the rank of a player, and how you compare.' },
      { tag: 'better', text: 'Dream Blocks, Dream Wars and Dudley Jump give up to 10,000 trophies each now. It was 5,000. Points you scored above the old maximum count right away.' },
      { tag: 'better', text: 'You never need the pass, a painting or anything else that goes away again for 100%. A rank you have reached is yours for good.' },
    ],
  },
  {
    version: '2.5.1',
    date: 'December 26, 2026',
    title: 'Doomsday ends tonight',
    items: [
      { tag: 'better', text: 'The Doomsday pass closes sooner: tonight at midnight, in the night of December 26 to 27. London 2027 begins at that very same moment!' },
      { tag: 'better', text: 'Did you reach a reward of Doomsday without picking it up? It is put in your collection by itself when London begins. Nothing you earned gets lost.' },
      { tag: 'better', text: 'The first painting, Dudley\'s Big Dream, goes away tonight as well. Outfits of full pages keep waiting for you.' },
    ],
  },
  {
    version: '2.5.0',
    date: 'December 25, 2026',
    title: 'London is calling',
    show: { skins: ['herMeowjesty', 'palaceGuard', 'bigDudley'], button: 'To the new shop', to: 'shop' },
    items: [
      { tag: 'new', text: 'The next pass is London 2027! It begins on December 27, the moment Doomsday ends, and it lasts a whole month: 100 tiers with 5 outfits, 21 accessories, 19 stickers, furniture, chests and more. All of it is free.' },
      { tag: 'new', text: 'Two students of Whiskerwick, the school of magic, are in the pass: Harry Dudley, with round specs, a lightning bolt on his brow and a snowy owl, and Dudley Granger, with a cloud of curls and a pile of books. Their specs, scarf, wand, broom and owl are in there too, to wear with anything.' },
      { tag: 'new', text: 'The top of the main menu is a dream garden now: Dudley sits on a velvet cushion above the clouds, big enough to show off his whole outfit, between blossom trees and with a castle in the distance.' },
      { tag: 'new', text: 'Everything in the garden is a toy. Shake the trees, switch the lantern off and on, bounce on the cushion, poke the clouds, and tap the castle for fireworks. The blocks and the little plane take you straight to a game.' },
      { tag: 'new', text: 'The shop is brand new and changes every day at midnight. Is something too expensive today? Let the shop keep it for you until you have saved enough. New on the shelves: a starry wizard hat and a bubbling brew for his tail.' },
      { tag: 'new', text: 'Dress Dudley on three more places: his back, his paws and his tail. Wings, roller skates, balloons, a little rocket…' },
      { tag: 'new', text: 'Choose his eyes, a colour for each one if you like, the shape of his pupils, his ears and his tail.' },
      { tag: 'better', text: 'The chests of the Dream Road are a lot more exciting: furniture for his house, bigger piles of coins, jackpots, and nine lucky items that come from nowhere else.' },
      { tag: 'new', text: "A new painting takes the place of the first one on December 27: Dudley's Wildest Dream, with eight more outfits and one month to finish it. Outfits of full pages keep waiting for you, but loose pieces of the old painting go with it. So finish it in time!" },
      { tag: 'new', text: "A finished painting is yours for good: hang it in Dudley's house, in a golden frame." },
      { tag: 'new', text: 'Going for 100%? The level maps show all your stars now. Golden levels are perfect, silver ones still hold a star, and under MISSED you see every one of them and what is left to do.' },
      { tag: 'better', text: "Choosing things for Dudley's house is a lot easier: sorted by kind, with a search, and a list of what stands in every room. The furniture shop has clear departments and a search too." },
      { tag: 'new', text: 'End of season rewards.' },
      { tag: 'better', text: 'Outfits are real prizes now: you win them, the shop sells loose things only. The ones from the album are rarer than before. Everything you have stays yours.' },
      { tag: 'better', text: "Dudley's wishes in Color Sort are all new: he tells you what he wants, and you say yes. Every wish that comes true drops a star in his Wish Jar, full of presents." },
      { tag: 'better', text: 'Dream Wars: you can see the attacks of the captains, the ones with a crown, from far away now. Bright lanes show where they are going to shoot, and their shots are big, dark and easy to spot.' },
      { tag: 'better', text: 'On the leaderboards of Dream Blocks, Dream Wars and Dudley Jump it is all about the high score now. Your trophies still count in the big list.' },
      { tag: 'better', text: 'The Little King and Celestial were made all over again. The king brings his throne, and Celestial has a moon of his own.' },
      { tag: 'better', text: 'Food for Dudley comes from playing the games.' },
      { tag: 'fixed', text: 'White sand in Color Sort was hard to see. It is caramel now.' },
    ],
  },
  {
    version: '2.4.1',
    date: 'December 25, 2026',
    title: 'Balance changes',
    items: [{ tag: 'better', text: 'Balance changes.' }],
  },
  {
    version: '2.4.0',
    date: 'December 24, 2026',
    title: "Dudley's dressing room",
    show: { skins: [], mirror: true, button: 'To my Locker', to: 'locker' },
    items: [
      { tag: 'new', text: 'The Locker is all new! Dudley sits in his own dressing room, in front of a big mirror with cat ears. The room takes on the colours of his outfit.' },
      { tag: 'better', text: 'One row shows everything he has on: outfit, head, face and neck. Tap one to see all you have for it, and tap again to put it on. It is that quick.' },
      { tag: 'better', text: 'Hats, glasses and collars now have pictures of their own, so you can see at once what is what.' },
      { tag: 'new', text: 'Save your favourite looks and put the whole outfit on again with one tap. Or let the dice choose!' },
      { tag: 'new', text: 'Tap the star to see how far your collection is, and where to find what is still missing.' },
      { tag: 'better', text: 'Your podium and your gallery have a big page of their own. Everything you finished hangs on the wall in a golden frame.' },
    ],
  },
  {
    version: '2.3.0',
    date: 'December 24, 2026',
    title: 'Dudley starts painting',
    show: { skins: [], easel: true, button: 'See the gallery', to: { kind: 'paintings' } },
    items: [
      {
        tag: 'better',
        text: 'Color Sort stops getting harder after level 60. Levels 61 to 250 have new, friendlier mixes, and there is always something different going on. All your trophies stay yours.',
      },
      { tag: 'new', text: 'Paint with Dudley! In 28 levels, every tube you finish throws its colour on a canvas. The first one is level 80.' },
      { tag: 'new', text: "Your paintings hang in Dudley's own gallery. Fill a room with all four and there are 300 coins for you. Tap the brush above the levels to go there." },
      { tag: 'new', text: 'Dudley makes wishes. Finish the colour he asks for next and he gives you extra coins.' },
      { tag: 'new', text: "Meet Dudley's mixing cup: every colour may go in, on top of any other." },
      { tag: 'new', text: 'Seven new things to sort: glitter, candy, fizzy lemonade, doughnuts, balls of wool, lantern light and jewels.' },
    ],
  },
  {
    version: '2.2.0',
    date: 'December 24, 2026',
    title: '250 new levels',
    show: { skins: [], street: true, button: 'Start packing!', to: { kind: 'levels', game: 'fridgedreams' } },
    items: [
      { tag: 'new', text: 'Fridge Dreams has 125 new levels, and most of them are no fridge at all! Fill the living room cabinet, the kitchen cupboards and the bathroom cabinet.' },
      { tag: 'new', text: 'Go shopping too: stock a toy shop, a boutique, a pet shop and a garden shop. Every one closes in its own way when you are done.' },
      { tag: 'new', text: '169 new things to pack, from teddy bears and record players to birdcages, ball gowns and bonsai trees.' },
      { tag: 'better', text: 'The first 125 levels got a makeover as well: more than fifty of them moved to one of the new places. Your trophies there stay yours.' },
      { tag: 'new', text: 'Color Sort has 125 new levels in five new worlds: a greenhouse, a cocoa café, a snowy village, a lantern festival and a palace in the clouds.' },
      { tag: 'new', text: 'Look out for the giant tubes in Color Sort. They only close with six of one colour!' },
    ],
  },
  {
    version: '2.1.2',
    date: 'December 24, 2026',
    title: 'Fair trophies',
    // most players come straight from 2.0.0: they have not met the new game yet
    show: { skins: [], jump: true, button: 'Jump!', to: 'dudleyjump' },
    items: [
      {
        tag: 'better',
        text: 'Dream Blocks gave trophies a little too easily, so it gives fewer now: 1.2 times as many as in 2.1.0. Everything you scored there is counted again, so your total may go down a bit.',
      },
    ],
  },
  {
    version: '2.1.1',
    date: 'December 24, 2026',
    title: 'More trophies',
    // most players come straight from 2.0.0: they have not met the new game yet
    show: { skins: [], jump: true, button: 'Jump!', to: 'dudleyjump' },
    items: [
      { tag: 'better', text: 'Dudley Jump, Dream Wars and Dream Blocks give 1.7 times as many trophies. Everything you ever scored there counts for more too, so have a look at your new total!' },
    ],
  },
  {
    version: '2.1.0',
    date: 'December 24, 2026',
    title: 'Dudley Jump',
    show: { skins: [], jump: true, button: 'Jump!', to: 'dudleyjump' },
    items: [
      { tag: 'new', text: 'A brand new game: Dudley Jump! Bounce from step to step, higher and higher, without end. Steer with your finger or by tilting your phone.' },
      { tag: 'new', text: 'Seven worlds on the way up, from the Clock Tower to the Golden Cat Temple. Every world has its own steps, its own dangers and its own music.' },
      { tag: 'new', text: 'Land right in the middle for Purrfect points, fill the dream meter for a Rainbow Rush, and fly past the flags of the other players.' },
      { tag: 'new', text: 'Dudley comes to life on your profile and on the leaderboard. He looks around, plays, and has something to say. Go on, tap him!' },
      { tag: 'better', text: 'The skies of Dream Wars stay exciting between two bosses: captains with a crown, and waves that grow along with your powers.' },
      { tag: 'better', text: 'Your upgrades in Dream Wars are yours: a hit no longer takes them away. And the cup at the top counts the trophies of this flight.' },
      {
        tag: 'better',
        text: 'Trophies are fair now: ten minutes of Dream Blocks, Dream Wars or Dudley Jump are worth about the same. Everything you ever scored is counted again, so your total may move.',
      },
      { tag: 'fixed', text: 'Dudley is spelled the right way now, everywhere. Sorry, Dudley!' },
      { tag: 'better', text: 'Color Sort tells you when you are only going around in circles, and helps you back to where you could still win.' },
      { tag: 'fixed', text: 'The Rainbow Scarf shows all its colours again, in every game.' },
      { tag: 'fixed', text: 'No more dark bar at the bottom of the screen on an iPhone.' },
      { tag: 'better', text: 'Jewel Dreams made room for the new game, and its trophies went along with it. The coins, outfits and everything else you earned there are still yours.' },
    ],
  },
  {
    version: '2.0.0',
    date: 'December 23, 2026',
    title: 'Your own little world',
    show: { skins: [], house: true, button: 'To my house', to: 'home' },
    items: [
      { tag: 'new', text: "Dudley's house is all yours now! Drag, turn, resize, recolour and stack everything, in six rooms: there is a garden and a tree house too." },
      { tag: 'new', text: 'A furniture shop with hundreds of things: televisions that really work, trees, pianos, rockets, animals. Dudley uses them all in his own way.' },
      { tag: 'new', text: '60 friendship levels and 40 house levels, every one with a present. The best things cannot be bought anywhere.' },
      { tag: 'new', text: 'Visit each other! Walk down Dream Street, look inside, stroke their Dudley and leave a present. Your guest book tells you who came by.' },
      { tag: 'new', text: "It snows! Dudley's house is ready for the New Year. Light the fireworks yourself on December 31. Who plays that day gets a party hat that never comes back." },
      { tag: 'new', text: 'Beat a boss in Dream Wars and you may win his plushie. Six different ones for the house, and all six together are worth a legendary outfit.' },
      { tag: 'new', text: 'The Dream Wheel: one free spin every day. Every seventh spin is a golden one, and pays double.' },
      { tag: 'better', text: 'Bosses in Dream Wars last longer and show you everything they can do. New and stronger powerups help you through the full skies.' },
      { tag: 'better', text: 'A chest on the Dream Road no longer sits there quietly: Dudley brings it to you, and you open it with one tap.' },
    ],
  },
  {
    version: '1.9.0',
    date: 'December 23, 2026',
    title: 'Six mighty bosses',
    show: { skins: [], bosses: true, button: 'Fight them!', to: 'dreamwars' },
    items: [
      { tag: 'new', text: 'The bosses of Dream Wars are completely new: bigger, meaner and moving from head to toe. Each has three attacks of his own, and loses his temper when it goes badly.' },
      { tag: 'new', text: 'Two bosses nobody has ever seen. And you never know who comes next: every flight has its own order.' },
      { tag: 'new', text: 'Presents! Everything you earned in the pass waits for you as a parcel. Open them one by one, or all at once.' },
      { tag: 'new', text: 'Every outfit, accessory and sticker counts for your collection, and brings extra coins on the way to all 65.' },
      { tag: 'better', text: 'What is in the big chests on the Dream Road stays a secret until you open them.' },
      { tag: 'better', text: 'Seen a chest open often enough? After three taps you can skip the show.' },
      { tag: 'better', text: 'Color Sort asks first before you take the extra tube, because it costs you a star.' },
      { tag: 'fixed', text: 'The restart button really starts a level over again.' },
      { tag: 'fixed', text: "Changing the wallpaper or the floor in Dudley's house no longer makes the room disappear." },
    ],
  },
  {
    version: '1.8.0',
    date: 'December 23, 2026',
    title: 'Never lose your dream',
    show: { skins: [], button: 'Show my code', to: { kind: 'backup' } },
    items: [
      { tag: 'new', text: 'Your progress has a backup now. It goes all by itself, so a lost or broken phone no longer means starting over.' },
      { tag: 'new', text: "Every dream has its own code. Type it in on a new phone, and your levels, coins, outfits, the painting and Dudley's house are back." },
      { tag: 'new', text: 'Playing on two devices? Open the game on the other one, wake Dudley up with your code, and go on where you stopped.' },
      { tag: 'better', text: 'On the leaderboard you stay the same player, wherever you play.' },
      { tag: 'better', text: 'You find your code in Settings. Save it as a picture, and keep it to yourself!' },
      { tag: 'fixed', text: 'On small phones the back button in the album sometimes did nothing. Now it always listens.' },
    ],
  },
  {
    version: '1.7.1',
    date: 'December 23, 2026',
    title: 'One big painting',
    show: { skins: ['captainBlackpaw', 'moonwing'], button: 'To the painting', to: { kind: 'road', view: 'album' } },
    items: [
      {
        tag: 'new',
        text: "The album is one big painting now: Dudley's Big Dream. 64 puzzle pieces, eight worlds, and somebody fast asleep in the middle. Every new piece drops right into its place.",
      },
      { tag: 'new', text: "Two new outfits: Captain Blackpaw, with his ship's wheel, a chest of gold and a parrot, and the Moonwing Monarch, with wings of moonlight and a moon of his own." },
      { tag: 'better', text: "Every full page is worth an outfit. The furniture of the pirates and the fairies is now for sale in Dudley's house." },
      {
        tag: 'new',
        text: 'The Dream Road starts again, for everybody! You are back at the first step, and everything from its chests and its album went back in. Your coins, snacks, levels, and all that came from the shop or the pass are still yours.',
      },
      { tag: 'new', text: 'The very first chest is a present. It is waiting for you at the start of the road.' },
      {
        tag: 'better',
        text: 'The golden piece of every page is rare now: only big chests and chests of the week can hold one. Four doubles are one piece of your choice, and twenty are a golden one.',
      },
      { tag: 'fixed', text: 'On some phones the chest show stopped halfway or was skipped. It now plays all the way to the end on every device.' },
      { tag: 'better', text: 'Dream Wars builds up more slowly. There is a breather after every boss, and the really wild waves come later. How far can you fly now?' },
      { tag: 'new', text: 'When there is a new version, you get it first and then play on. One tap and it is done.' },
      { tag: 'better', text: 'The Doomsday pass closes sooner: on Monday, December 28. Collect your rewards before the clock runs out!' },
    ],
  },
  {
    version: '1.7.0',
    date: 'December 23, 2026',
    title: 'The Dream Road',
    show: { skins: ['sakuraShogun', 'captainCosmo', 'frostPrince', 'tidalKing', 'sundaeBest', 'sunPharaoh'], button: 'To the Dream Road', to: { kind: 'road' } },
    items: [
      { tag: 'new', text: 'The Dream Road never ends! Every game takes you a few steps further, and there is a chest every few levels.' },
      { tag: 'new', text: 'Every fifth chest is a big one, with an accessory or a podium sticker you did not have yet: 24 in all.' },
      { tag: 'new', text: 'Opening one is a show: break the chains, hold your breath, and see what bursts out. Dudley comes to try on what he gets.' },
      { tag: 'new', text: 'A picture album with eight pages. Fill a page and you win something nobody can buy.' },
      { tag: 'new', text: 'Six new outfits in the album, from the Sakura Shogun to the Tidal King. And two rooms full of furniture for Dudley.' },
      { tag: 'new', text: 'Got a picture twice? Trade your doubles for a picture you like.' },
      { tag: 'new', text: 'Chests of the week: a new goal every Monday, with three chests to win.' },
      { tag: 'new', text: 'Stuck? Buy a hint for 250 coins in Dream Rooms, Jewel Dreams, Fridge Dreams and Color Sort. You keep your stars.' },
    ],
  },
  {
    version: '1.6.0',
    date: 'December 23, 2026',
    title: 'Dudley has a home',
    items: [
      { tag: 'new', text: 'A new tab: HOME. Dudley has his own house with a kitchen, a living room, a bathroom and a bedroom.' },
      { tag: 'new', text: 'Take care of him: feed him, wash him from ears to tail, play with him and tuck him in. You can stroke him too.' },
      { tag: 'new', text: 'Every game brings home its own snack. Dudley tells you what he is craving.' },
      { tag: 'new', text: 'Become best friends: every level gives a present, like new toys, coins and furniture.' },
      { tag: 'new', text: 'Five little tasks a day fill a present, and five presents fill a card with a special prize.' },
      { tag: 'new', text: 'Decorate all four rooms with about a hundred things. Try them on before you buy.' },
      { tag: 'new', text: 'A happy Dudley helps you: all games give 20% extra coins.' },
    ],
  },
  {
    version: '1.5.0',
    date: 'December 23, 2026',
    title: 'Two new games',
    items: [
      { tag: 'new', text: 'Dream Wars: Dudley takes off! Shoot grumpy meteors, catch power-ups, beat the bosses and see how far you get.' },
      { tag: 'new', text: 'Color Sort: pour the glittery sand until every tube has one colour. 125 levels.' },
      { tag: 'new', text: 'Tap the star on a game to make it a favourite. Favourites always come first.' },
      { tag: 'new', text: 'Tap a player on the leaderboard to see their whole profile, with all their stats.' },
      { tag: 'new', text: 'Dream Rooms: 44 levels are no longer a room. Decorate a floating island, a Valentine garden, shops, a beach and lots more.' },
      { tag: 'new', text: 'The Doomsday pass now has a clock: it is open for two weeks. Collect your rewards before it closes!' },
      { tag: 'better', text: 'Dream Rooms: every level has been checked, so things are where you would expect them.' },
      { tag: 'better', text: 'Fridge Dreams is friendlier, and you also fill market stalls, bakeries, lunch boxes, picnic hampers and ice cream carts.' },
      { tag: 'better', text: 'The menu fits on every phone, and everything starts and runs smoother.' },
      { tag: 'fixed', text: 'Jewel Dreams: after every move your hand is empty again.' },
      { tag: 'fixed', text: 'Outfits nobody bought no longer turn up in the Locker.' },
    ],
  },
  {
    version: '1.4.0',
    date: 'December 22, 2026',
    title: 'Doomsday is here',
    items: [
      { tag: 'new', text: 'The Doomsday pass: 30 rewards, completely free. Every game you play fills it with energy.' },
      { tag: 'new', text: 'Three big outfits to earn: Crimson Hex, the Panther Princess and, on tier 30, Dr. Dudley himself.' },
      { tag: 'new', text: 'Eight new accessories, from the Emerald Cowl to the Iron Crown.' },
      { tag: 'new', text: 'Podium stickers! Decorate your place on the leaderboard: drag, turn and resize them. Everybody sees it.' },
      { tag: 'new', text: 'Three daily missions for extra energy.' },
      { tag: 'better', text: 'The Locker now shows only what is really yours.' },
    ],
  },
  {
    version: '1.3.0',
    date: 'December 22, 2026',
    title: 'The leaderboard is open',
    items: [
      { tag: 'new', text: 'The online leaderboard is open! See how you rank against other real players.' },
      { tag: 'new', text: 'You join by yourself, with the name you picked. No e-mail or password needed.' },
      { tag: 'better', text: 'All the trophies you have already won count from the start.' },
    ],
  },
  {
    version: '1.2.0',
    date: 'December 22, 2026',
    title: 'Meet Dudley',
    items: [
      { tag: 'new', text: 'The little black cat finally has a name: Dudley!' },
      { tag: 'new', text: 'Dream Rooms: no more clock. Take all the time you like and win the new Dream streak star instead.' },
      { tag: 'new', text: 'Dream Rooms: every room is at least twice as full, with hundreds of new things and hardly any doubles.' },
      { tag: 'new', text: 'Fridge Dreams: 100 kinds of groceries, and a different mix in every fridge from level 1 on.' },
      { tag: 'better', text: 'Fridge Dreams is a lot trickier, also in the first levels.' },
      { tag: 'better', text: 'All four games run much smoother, even in the fullest rooms.' },
      { tag: 'fixed', text: 'Rooms and fridges you had started begin fresh, because they have changed. Everything you finished stays yours.' },
    ],
  },
  {
    version: '1.1.0',
    date: 'December 22, 2026',
    title: 'Smoother dreams',
    items: [
      { tag: 'new', text: "This page! Every update now tells you what's new." },
      { tag: 'new', text: 'Sound check in Settings: hear at once whether your phone plays the game.' },
      { tag: 'better', text: 'The menu runs much smoother on phones and opens its screens faster.' },
      { tag: 'better', text: 'Music and sounds are a lot louder, also on small phone speakers.' },
      { tag: 'better', text: 'The leaderboard no longer shows made-up test players.' },
      { tag: 'fixed', text: 'Swiping between Play, Locker and Shop no longer gets stuck halfway.' },
      { tag: 'fixed', text: 'The first tap after a swipe always counts now.' },
      { tag: 'fixed', text: 'After a phone call or switching apps, every tap wakes the sound up again.' },
    ],
  },
  {
    version: '1.0.0',
    date: 'December 22, 2026',
    title: 'The dream world opens',
    items: [
      { tag: 'new', text: 'Dream Rooms: 125 rooms to unpack and decorate before the clock runs out.' },
      { tag: 'new', text: 'Jewel Dreams: 125 jumbled jewel pictures to put back in order.' },
      { tag: 'new', text: 'Dream Blocks: an endless block puzzle on a cozy quilt.' },
      { tag: 'new', text: 'Fridge Dreams: 125 fridges to fill, down to the last gap.' },
      { tag: 'new', text: 'A little black cat with skins, accessories and plenty of opinions.' },
    ],
  },
];

/** what this build is; the news of a season stays out of the log until it begins */
export const BUILD_VERSION = LOG[0].version;
export const updatesAt = (t: number) => LOG.filter((u) => !u.from || t >= u.from);
export const UPDATES = updatesAt(Math.max(seasonNow(), benNow()));
export const APP_VERSION = UPDATES[0].version;
/** save flag that remembers which update the player has already read */
export const SEEN_FLAG = `seen-update-${APP_VERSION}`;
