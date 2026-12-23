/**
 * The 44 places that are not a room: gardens, islands, markets, ships, the moon…
 *
 *   site:  shape  width x depth  ground colour colour  what is under it  sky
 *   land:  the landscape itself (scenery.ts), positions as fractions
 *   put:   what makes the place what it is. `kind x z r (things on it) &seat4`
 *          x and z are fractions: 0 0 is the far corner, 1 1 the corner nearest
 *          to the viewer, 1 0 the right one. `~` floats on the water, `&` puts
 *          seats around it. It ends up on the nearest free spot.
 *   loose: may stand around in the free space (`*n`: at most n of them)
 *   goods: may lie on tables, blankets and shelves
 */
export const PLACES = `
@Picnic Meadow
site: blob 5x4.8 grass #bfe594 #a8d878 earth day
land: pond .8 .2 1.25x1; path .06 .86 .34 .8 .62 .86 .95 .7
put: picnicBlanket .42 .5 1 (picnicBasket teaSet fruitBowl gSandwich mug); ~duckling .78 .2; tree .13 .16; bicycle .12 .55 1; appleTree .5 .1; parkBench .86 .5 1; football .66 .72; stump .3 .8 (robin)
loose: flowerBed*2 bush*2 rocks fern*2 snail ladybug hedgehog sunflowerRow roseBush sheep basket coolBox
goods: gBaguette gCheese pie lemonade cupcakes thermos gGrapes gJam openBook mug sunHat gJuice gMelon

@Backyard Garden
site: soft 5x4.8 grass #b8df8e #a3d272 earth day
land: fence; path .5 .98 .5 .72 .3 .5; patch .72 .12 2x.8 soil
put: gardenTable .42 .5 (lemonade flowerVase cakeStand) &gardenChair4; bbq .9 .3 1; veggieBed .62 .1; veggieBed .88 .1; tree .13 .13; paddlingPool .78 .72; gardenTools .34 .06; wheelbarrow .1 .5; swingSet .12 .78 1
loose: flowerBed*2 bush*2 roseBush sunflowerRow gnome*2 birdBath milkCan stump lavender hedgehog snail
goods: gSausages plates mug gSaladBowl gBread gIcedTea wateringCan gFruitBowl sunHat robin herbBox gKetchup

@Treehouse Hideout
site: soft 4.8x4.6 wood #d9b184 #c79a6b trunk day
land: trunk .13 .13 1.1x1.1; rail; leaves
put: lowTable .5 .56 (mapScroll compass mug binoculars) &zabuton3; hammockChair .8 .16; sleepingBag .16 .62; telescope .86 .52 1; crate .5 .12; trunk .34 .14 (lantern books); signBoard .3 .9; bookTower .64 .12; catBed .8 .82
loose: basket bigGlobe plantBig paperLantern birdCage backpack stool drum beachBall
goods: fireflyJar radio camera openBook cookieJar lemonade teddy birdhouse robin yarn puzzleCube thermos mug cookieJar

@Camping Night
site: blob 5.4x5.2 grass #8fbf8a #79ad78 earth night
land: pines; path .5 .98 .56 .74; pond .86 .2 1.1x1 night
put: campfire .5 .56 &logSeat3; tent .2 .26; canoe .86 .56; backpack .4 .16; coolBox .56 .14 (lantern); stump .74 .78 (thermos); sleepingBag .16 .7; fishingRod .68 .24; firewood .3 .9
loose: rocks fern*3 bush*2 hedgehog fox campChair*2 signPost mushroom*2 snail
goods: binoculars campStove mug gSausages radio gBread mapScroll fireflyJar gChocolate camera

@Little Playground
site: soft 5.2x4.8 grass #b9e39a #a5d684 earth day
land: patch .74 .2 2.2x1.8 sand; path .02 .72 .4 .74 .7 .92
put: swingSet .24 .12; slide .74 .18; seesaw .2 .5 1; sandbox .72 .62 (sandBucket toyBlocks); trampoline .4 .42; parkBench .1 .82 1; lampPost .5 .06; football .5 .72; scooter .4 .92
loose: tree bush*2 flowerBed*2 beachBall trashCan bicycle hydrant puppy stump snail duckling
goods: duck teddy toyCar sandBucket gJuice dino toyTrain stackRings gLunchbox

@Veggie Farm
site: soft 5.6x5.2 grass #c9d98a #b3c96d earth day
land: fence; field .3 .2 2.6x1.5; path .55 .98 .55 .5
put: tractor .84 .2; veggieBed .16 .12; veggieBed .44 .12; veggieBed .16 .32; scarecrow .32 .24; coop .13 .62 1; chicken .3 .62; chicken .36 .72; hayBale .84 .5 (trayApples); hayBale .84 .62 (eggs); pig .72 .82; cow .4 .9 1; waterPump .62 .1; milkCan .7 .42
loose: wheelbarrow milkCan chicken sunflowerRow crate gardenTools sheep bush*2 beehive stump
goods: trayTomatoes trayPeppers gLettuce gVeggieBox pumpkin milkJug wateringCan trayOranges honeyPot robin sunHat

@Flying Island
site: blob 5.7x5.5 grass #a9e09a #8fd184 rock day
land: pond .74 .3 1.4x1.2; falls .98 .42; islets; path .3 .96 .36 .62 .16 .4
put: hotAirBalloon .2 .2; ~swan .74 .3; ~duckling .8 .36; windmill .48 .12; appleTree .88 .72; parkBench .5 .62; well .16 .62 1; gardenArch .3 .84; picnicBlanket .54 .84 (picnicBasket teaSet cupcakes lantern); stump .8 .6 (robin)
loose: flowerBed*3 rocks*2 bush*2 fern flowerLamp*2 dragonfly birdBath sheep roseBush signPost weatherVane mushroom*2 snail
goods: picnicBasket teaSet binoculars mapScroll flowerVase birdhouse cupcakes lantern sunHat compass

@Street Market
site: rect 5.8x5.4 stone #e9dccb #d9c7b1 slab day
land: houses village; fairlights
put: fruitStall .22 .12; flowerStall .56 .12; cheeseStall .1 .42 1; fishStall .1 .76 1; crate .4 .2; crate .24 .28; roundTable .56 .62 (trayLemons gBaguette) &stool3; bicycle .88 .3 1; signBoard .36 .84; lampPost .84 .08; hayBale .8 .54 (trayApples); hayBale .86 .66 (trayPeppers); flowerBucket .7 .16; flowerBucket .76 .24; barrel .28 .92
loose: flowerBucket*3 lavender*2 crate*3 fishCrate milkCan trashCan basket plantBig poodle hydrant barrel*2 stump
goods: trayTomatoes trayOranges trayAvocados gGrapes gMelon gBananas gLettuce gCheese gHoney gEggs shoppingBasket cashRegister scale honeyPot jars gJam sunflower tulips pumpkin gFish

@City Park
site: soft 6.4x5.8 grass #b7df92 #a2d177 earth day
land: pond .76 .24 1.9x1.4; path .02 .6 .36 .62 .62 .72 .98 .66; path .5 .98 .5 .7 .42 .3 .4 .02; skyline
put: ~swan .72 .22; ~duckling .8 .3; ~duckling .86 .2; parkBench .22 .5; parkBench .7 .56; fountain .22 .78; lampPost .34 .52; lampPost .84 .56; tree .12 .12; tree .1 .36; newsStand .3 .1; balloonCart .62 .9; picnicBlanket .84 .84 (picnicBasket fruitBowl mug lemonade); bicycle .4 .84
loose: tree bush*3 flowerBed*4 trashCan birdBath poodle puppy hydrant roseBush*2 hedge football scooter rocks fern snail stump*2
goods: openBook gSandwich gBaguette cupcakes sunHat radio camera gGrapes robin letters thermos teaSet mug gJuice gBiscuits pie

@Rooftop Terrace
site: rect 5.8x5.2 wood #c99f7a #b98c66 slab sunset
land: parapet; skyline; fairlights
put: sofa .3 .16 (cushion heartCushion); coffeeTable .3 .4 (candles nachos lemonade) &pouf2; bbq .86 .1; gardenTable .74 .52 (plates gSaladBowl flowerVase) &gardenChair4; hammockChair .1 .56; barCart .62 .1 (gIcedTea goblet); telescope .1 .84; plantBig .1 .1; lounger .34 .78; sideTable .5 .82 (sundae); palm .9 .3
loose: plantBig*2 lavender*3 snakePlant*2 monstera flowerBucket*2 speaker tripodLamp coolBox beachUmbrella plantStand*2 catBed amplifier bench guitar
goods: radio cocoa mug gSausages gPizza gCola gSmoothie succulents cactus teaLights herbBox openBook donuts macarons lantern gCrisps teaSet speaker sunHat

@Food Truck Square
site: rect 6.2x5.6 stone #e6dcd6 #d4c6be slab dawn
land: houses city; fairlights; plaza .56 .66 3.6x3
put: foodTruck .22 .15; foodTruck .72 .15; roundTable .3 .52 (gPizza gCola) &stool3; roundTable .62 .52 (donuts lemonade) &stool3; roundTable .46 .82 (sushi gSoda) &stool3; candyFlossCart .1 .5 1; popcornCart .1 .74 1; signBoard .48 .2; lampPost .93 .36; trashCan .92 .56; coolBox .84 .72 (gSmoothie); balloonCart .78 .9
loose: flowerBucket*3 plantBig lampPost trashCan signBoard scooter hydrant barrel*2 crate*2 puppy coolBox bicycle bench*2 speaker
goods: nachos gIceCups iceCreams gSandwich gChicken gKetchup pancakes popcorn gFruitBowl sundae gCupcake gJuice mug cocoa gSausages gCroissants shoppingBasket gCrisps gIcedTea

@Night Train
site: rect 7.2x3.6 carpet #8d5a6e #7a4a5e slab night
land: carriage
put: trainSeat .1 .18 1; trainTable .22 .16 (tableLamp teaSet); trainSeat .34 .18 3; trainSeat .46 .18 1; trainTable .58 .16 (tableLamp chess); trainSeat .7 .18 3; trainSeat .1 .82 1; trainTable .22 .82 (tableLamp mug); trainSeat .34 .82 3; luggageCart .88 .16; barCart .5 .84 (goblet cakeStand); suitcase .84 .5; suitcase .9 .56; stationClock .95 .8; trunk .72 .82 (books)
loose: suitcase*2 rugRunner*2 bookTower magazineRack basket catBed trunk*2 pouf*2 bench
goods: openBook croissants cocoa letters sunHat camera typewriter macarons flowerVase alarmClock photoFrame binoculars diary gSandwich puzzleCube radio mapScroll candles globe topHat handbag books teapot lantern hourglass teddy

@Fun Fair
site: rect 6x5.6 stone #f6dfe6 #efcbd8 slab dawn
land: tent .16 .16 1.7x1.7; fairlights; plaza .58 .58 3.6x3.4
put: ticketBooth .82 .12; carouselHorse .46 .5 1; carouselHorse .6 .4; carouselHorse .6 .62 1; prizeShelf .46 .08 (teddy bunny whale dino duck giftBox); ringToss .12 .5 1; prizeWheel .1 .72 1; strengthGame .92 .4; candyFlossCart .2 .92; popcornCart .4 .92; bumperCar .84 .64; bumperCar .84 .86 1; balloonCart .62 .88
loose: circusBall*2 lampPost*2 trashCan signBoard*2 balloons*2 bench*2 giftPile ropePosts*2 unicycle flowerBucket*2 iceCreamFreezer roundTable coolBox beachBall
goods: popcorn lollipops gumball donuts gCandy sundae iceCreams gCola robot toyTrain toyCar fishBowl piggyBank spinningTop gChocolate teddy cashRegister giftBox bunny snowGlobe topHat

@Palm Island
site: blob 6x5.6 sand #ffe9bf #f7d79b sea day
land: patch .22 .22 2.4x2.2 grass
put: tikiBar .22 .18 (coconut gSmoothie pineapple); coconutPalm .1 .46; coconutPalm .46 .1; coconutPalm .64 .16; lounger .56 .5; lounger .72 .5; beachUmbrella .64 .3; hammockChair .12 .66; beachTowel .36 .62 (sunHat openBook); sandcastle .5 .84; surfboard .84 .3; surfboard .9 .38; canoe .2 .84 1; tikiTorch .36 .3; tikiTorch .42 .16; lifebuoy .86 .6
loose: crab*2 starfish*3 seagull*2 coolBox*2 coconutPalm*2 tikiTorch*2 rocks*2 poolFloat swimRing*2 beachBall messageBottle*2 beachTowel*2 fern*3 lifeguardChair crate fishingRod stump*2 bush*2 coral*2
goods: coconut pineapple sandBucket radio shells camera gJuice gSmoothie iceCreams gMelon sunHat lemonade gFruitBowl bottles binoculars gBananas sailboat mug gIceCups

@Ski Village
site: soft 6.2x5.6 carpet #ffffff #e9f2fb snow snow
land: hills; path .5 .98 .5 .6 .3 .4
put: pineTree .12 .12; pineTree .3 .06; pineTree .06 .36; sleigh .3 .4; bigSnowman .74 .6; campfire .5 .66 &logSeat3; gardenTable .82 .26 (cocoa cocoa pie) &gardenChair3; snowFort .14 .72 1; snowFort .24 .86; skis .54 .1; skis .62 .1; sled .7 .1; lampPost .44 .3; firewood .9 .5; reindeer .12 .54 1; signPost .6 .92
loose: pineTree*3 lampPost puppy rocks firewood*2 sled*2 skis logBasket milkCan stump*2 bench*2 fox toySack bush trunk coolBox
goods: thermos marshmallows lantern iceSkates pinecones snowman gCoffee gBiscuits blanket mug snowGlobe binoculars gChocolate gSoup teapot robin gBread cookingPot

@Pool Party
site: rect 6.2x5.8 tile #fdf3ea #f3dccb slab day
land: pool .6 .56 3.1x2.3; hedge
put: ~poolFloat .5 .5 1; ~swimRing .68 .46; ~swimRing .74 .66; ~duckling .56 .7; tikiBar .18 .17 (gSmoothie coconut gIcedTea); lounger .5 .12; beachUmbrella .7 .12; lounger .1 .6 1; amplifier .36 .08; coolBox .34 .18 (gCola); lifeguardChair .93 .16; gardenTable .36 .9 (cakeStand donuts gPizza) &gardenChair3; barCart .13 .42 1 (lemonade goblet); balloons .92 .92
loose: palm*3 plantBig*2 beachBall poolFloat swimRing flowerBucket*3 pouf*4 beachTowel*2 sideTable*3 snakePlant*2 lavender*2 coolBox*2 giftPile balloons*2 bench surfboard
goods: sunHat radio iceCreams sundae gJuice gMelon cupcakes openBook speaker gFruitBowl gSoda gCrisps nachos pineapple popcorn giftBox gIceCups bottles towels duck gSausages

@Fishing Harbour
site: rect 6.8x6 wood #d2b290 #bf9c78 pier day
land: dock .76 .6 2.7x3.4; tower .1 .1 1x1; bollards
put: ~sailBoat .74 .44; ~rowBoat .66 .78 1; ~buoy .88 .74; fishStall .4 .08; fishCrate .56 .1; fishCrate .64 .12; crabTrap .82 .1; crabTrap .92 .12; fishingNet .3 .34; ropeCoil .36 .5; anchorBig .1 .36; bollard .5 .3; bollard .5 .5; bollard .5 .86; barrel .08 .52; barrel .08 .62; lifebuoy .3 .1; fishingRod .46 .66; lampPost .2 .72; bench .2 .56 1; canoe .12 .82
loose: seagull*3 fishCrate*2 ropeCoil*2 crabTrap*2 barrel*3 crate*3 crab bollard*2 trunk*2 lifebuoy*2 signBoard fishingRod buoy stump milkCan trashCan messageBottle fishingNet
goods: gFish shells lantern sailboat shipBottle anchor compass binoculars radio thermos mug sandBucket mapScroll lighthouse gSandwich gLunchbox trayLemons camera shoppingBasket gTin

@Paris Square
site: rect 6.4x6 stone #ece4da #dccfc0 slab dawn
land: houses paris; plaza .56 .6 3.6x3.4
put: eiffelBig .18 .18; roundTable .42 .5 (croissants mug) &chair2; roundTable .64 .42 (macarons teaSet) &chair2; roundTable .6 .74 (gBaguette goblet) &chair2; newsStand .5 .09; flowerStall .84 .1; easel .3 .82; bicycle .92 .44 1; baguettes .86 .34; lampPost .36 .3; lampPost .92 .72; poodle .46 .9; parkBench .1 .56 1; fountain .12 .78
loose: flowerBucket*4 lavender*2 lampPost trashCan signBoard baguettes roseBush*2 bench chair*2 plantBig*2 hydrant scooter heartBalloons basket suitcase easel poodle bush*2 sideTable*2
goods: accordion eiffel openBook letters camera perfume cakeStand gCroissants gCheese champagne roseBouquet flowerVase cupcakes sunHat paintSet miniEasel photoFrame gMacarons cocoa tulips handbag gJam teapot

@Safari Camp
site: blob 6.8x6.4 grass #e6d79a #d7c47d earth sunset
land: pond .8 .22 1.7x1.3; patch .4 .7 2.6x2 sand; path .02 .62 .3 .6
put: jeep .16 .5; tent .2 .16; tent:1 .46 .12; elephant .84 .46 1; giraffe .66 .1; lion .56 .4; zebra .5 .84 1; meerkat .88 .72; meerkat .8 .76; acacia .92 .08; campfire .4 .66 &campChair3; jerryCan .26 .42; trunk .34 .34 (binoculars camera); signPost .64 .92
loose: acacia tallGrass*4 rocks*3 meerkat zebra lion firewood logSeat*3 backpack*2 coolBox*2 sleepingBag*2 jerryCan crate*2 stump*2 telescope
goods: mapScroll compass lantern sunHat thermos campStove gWater mug openBook radio gBananas gMelon gCrackers binoculars camera gCoffee gTin letters

@Blossom Garden
site: soft 6.6x6.2 grass #c3e2a4 #b0d48d earth dawn
land: pond .7 .4 2.2x1.7; bridge .7 .4; path .1 .98 .3 .7 .46 .4 .3 .1; blossoms
put: torii .22 .3; stoneLantern .42 .24; stoneLantern .9 .62; bamboo .08 .08; bamboo .24 .06; bamboo .06 .28 1; zenGarden .24 .84; lowTable .62 .82 (teaSet bonsai) &zabuton4; taikoDrum .88 .84; koiFlag .5 .08; wagasa .86 .1; waterBasin .1 .5; tree .92 .24; paperLantern .5 .68
loose: tree paperLantern*3 rocks*3 bush*2 fern*2 reeds*2 roseBush lavender*2 stump*2 bench*2 hedge flowerBed*2 koiFlag wagasa*2 zabuton*3 stoneLantern birdBath
goods: teapot foldingFan kokeshi luckyCat incense sushi bonsai mug lantern orchid ancientVase teaLights books scrolls robin gSushiBoat birdhouse candles

@Desert Oasis
site: blob 6.7x6.2 sand #fbdca0 #f0c67f earth sunset
land: pond .66 .3 2x1.5; patch .66 .3 2.8x2.2 grass
put: desertTent .2 .2; camel .2 .56; camel .32 .68 1; coconutPalm .46 .12; coconutPalm .86 .16; coconutPalm .92 .4; lowTable .56 .72 (teaSet lantern) &pouf4; flyingCarpet .82 .74; clayPots .08 .44; clayPots .4 .28; bigCactus .92 .6; treasureChest .4 .12; reeds .52 .44; ~duckling .66 .3
loose: bigCactus clayPots*2 rocks*3 coconutPalm*2 reeds*2 tallGrass*2 basket*2 trunk*2 pouf*2 paperLantern*3 hayBale stump fern bush treasureChest rugRect*2 zabuton*2 birdCage tikiTorch*2 suitcase
goods: magicLamp cactus ancientVase incense teapot gGrapes goblet gMelon jewelryBox foldingFan mug lantern books scrolls hourglass gBread candles gWater goldCoins compass gOil

@Road Trip Camper
site: rect 6.4x5.6 sand #f6d9ae #eac58f earth sunset
land: road .5 .9 6.4x1.1; mesas
put: camper .3 .2; campChair .56 .4; campfire .7 .42 &campChair3; bbq .1 .44 1; signPost .9 .62; bigCactus .92 .1; bigCactus .74 .06; surfboard .08 .12; bicycle .12 .64; coolBox .5 .5 (gCola); gardenTable .42 .56 (mapScroll gSandwich); mailbox .94 .4; jerryCan .06 .3
loose: rocks*4 bigCactus tallGrass*3 suitcase*3 backpack*2 guitar beachBall trashCan sleepingBag*2 coolBox trunk telescope hydrant firewood catBed lampPost puppy lounger bush*2 stump*2
goods: radio camera binoculars campStove thermos gSausages gCrisps gBiscuits lantern compass sunHat gSoda gWater mug openBook gKetchup marshmallows letters popcorn gCandy photoFrame

@Sailing Yacht
site: ship 7.4x4.4 wood #ecd9bd #dcc4a0 hull day
land: mast .5 .5 .5x.5 yacht; rail white
put: helm .14 .5 1; lounger .74 .4 1; lounger .74 .6 1; ropeCoil .88 .5; anchorBig .92 .5 1; coffeeTable .32 .5 (gFruitBowl lemonade goblet) &pouf4; lifebuoy .22 .16; lifebuoy .4 .12; coolBox .6 .2 (gCola); fishingRod .5 .9; barCart .08 .3 1 (gIcedTea sushi); telescope .6 .8; sideTable .66 .5 (sundae); surfboard .3 .1
loose: trunk*3 swimRing*2 poolFloat pouf*2 seagull*2 fishCrate ropeCoil*2 bollard*2 beachTowel*2 basket*2 bench*3 bigGlobe catBed rugRunner flowerBucket*2 sideTable*3 beachBall snakePlant fishingNet lowTable
goods: compass mapScroll binoculars shipBottle sailboat lantern sunHat camera radio cocoa mug shells anchor gGrapes iceCreams openBook champagne towels pineapple gSushiBoat lighthouse bottles cupcakes gMelon teaSet thermos macarons gSandwich

@Balloon Festival
site: blob 7x6.5 grass #bfe28f #abd573 earth dawn
land: hills green; path .02 .7 .4 .66 .7 .8; bunting
put: hotAirBalloon .16 .16; hotAirBalloon:1 .5 .13; hotAirBalloon:2 .86 .3; ticketBooth .12 .48; picnicBlanket .46 .5 (picnicBasket teaSet cakeStand pie); picnicBlanket .74 .62 1 (fruitBowl lemonade gBaguette); balloonCart .24 .82; foodTruck .5 .84; weatherVane .32 .3; signPost .3 .6; balloons .68 .36; parkBench .88 .86
loose: basket*3 suitcase*2 heartBalloons tree*2 bush*3 flowerBed*3 balloons*2 campChair*4 hayBale*2 trashCan bicycle puppy poodle roundTable signBoard*2 coolBox*2 roseBush stump*2 football rocks ropeCoil*2 sheep*2 bench
goods: binoculars camera cupcakes gSandwich gJuice mug sunHat cocoa radio donuts gGrapes openBook gCheese compass mapScroll gCroissants iceCreams popcorn thermos teddy gMelon gJam robin lollipops

@Valentine Island
site: heart 8.6x8.6 grass #ffc6da #ffb1cb rock love
land: pond .5 .5 2x1.5 pink; path .8 .8 .64 .64; hearts; islets pink
put: heartArch .72 .72; ~swan .47 .47; ~swan .55 .52 1; heartTree .3 .5; heartTree .5 .3; heartTree .34 .34; loveSwing .42 .72 1; heartBench .72 .42; cupid .38 .56; cupid .56 .38; picnicBlanket .6 .7 (heartCake champagne roseBouquet chocolateHeart); heartBalloons .64 .58; heartBalloons .3 .62; rosePetals .66 .62; flowerColumn .78 .62; flowerColumn .62 .78; giftTable .72 .56 (giftBox loveLetters doves); sofa .46 .84 1 (heartCushion heartCushion); roundTable .68 .3 (macarons teaSet) &chair2
loose: heartTree*2 roseBush*3 flowerBed*4 heartBalloons rosePetals*2 heartBench*2 flowerColumn*2 flowerBucket*3 lavender*2 giftPile*2 swan*2 candelabra*2 pouf*3 rugHeart*2 bush*2 treasureChest paperLantern*3 sideTable*4 roundTable*2 basket*2 birdCage bench poodle
goods: loveLetters chocolateHeart heartCake roseBouquet champagne cupcakes macarons giftBox teddy jewelryBox perfume candles musicBox tulips letters doves photoFrame teaSet gCandy gChocolate bunny flowerVase necklace teaLights diary neonHeart cocoa sundae lollipops

@Candy Land
site: blob 7.2x6.8 cloud #ffd9ea #fff0f7 cake candy
land: pond .72 .32 2x1.5 choc; path .1 .96 .3 .7 .5 .6 cookie; gumdrops
put: gingerHouse .18 .2; lollipopTree .4 .1; lollipopTree .54 .08; lollipopTree .08 .42; cottonTree .9 .14; cottonTree .08 .62; chocolateFountain .5 .44; cupcakeTower .88 .58; iceCreamTower .7 .1; donutRing .34 .42; candyCanes .36 .26; candyCanes .06 .3 1; gummyBear .44 .7; gummyBear .52 .78; cookieTable .66 .74 (gTierCake lollipops teaSet) &marshmallowSeat4; jellyBeans .24 .56
loose: gummyBear*5 jellyBeans*4 marshmallowSeat*6 candyCanes*3 iceCreamTower cupcakeTower candyFlossCart sideTable*4 roundTable*3 rainbowArch lollipopTree*2 cottonTree cookieTable*2 giftPile*2 balloons*2 donutRing
goods: gumball cupcakes donuts macarons lollipops sundae iceCreams pancakes gCandy gChocolate gMacarons gDonuts gCupcake gMuffin gJelly gCastleCake gTierCake gCake pie cakeStand cookieJar gIceCups gBiscuits popcorn heartCake chocolateHeart giftBox honeyPot

@Pirate Ship
site: ship 8.6x5.6 wood #b98a5e #a5774d hull sunset
land: mast .46 .5 .55x.55 pirate; rail dark
put: helm .12 .5 1; captainParrot .16 .32; cannon .34 .84; cannon .54 .86; cannon .66 .84; cannon .34 .14 2; cannonballs .44 .88; cannonballs .44 .12; treasureChest .24 .84 1; treasureChest .3 .5 1; pirateFlag .06 .34 1; anchorBig .9 .5 1; rumBarrels .06 .68 1; swordRack .22 .12; lowTable .68 .5 (mapScroll compass goldCoins) &stool3; ropeCoil .82 .42; bigGlobe .3 .3; crate .56 .12
loose: rumBarrels*2 barrel*3 crate*3 ropeCoil*2 treasureChest*2 trunk*3 fishingNet cannonballs*2 bench*3 crow*2 lifebuoy telescope basket*2 swordRack birdCage hammockChair stool*3 crabTrap*2 paperLantern*2 sideTable*3 rugRunner coffeeTable
goods: pirateHat goldCoins goblet compass mapScroll lantern shipBottle binoculars jewelryBox crystals coconut scrolls globe candles teaLights gBananas anchor necklace gFish hourglass letters shells openBook gBread gCheese gKeg potions trayOranges crownCushion

@Moon Base
site: blob 7.2x6.9 sand #d9d5e8 #c6c1da moon space
land: craters; landing .24 .24 2.2x2.2
put: rocket .22 .22; moonRover .34 .6 1; astronaut .5 .56; astronaut .44 .36; spaceDome .84 .2; satelliteDish .56 .1; controlPanel .7 .4; ufo .76 .78; alien .64 .72; alien .9 .68; spaceTent .1 .56; spaceFlag .52 .8; planetModel .92 .42; starShard .3 .84; starShard .88 .9; telescope .4 .1; trunk .62 .56 (robot)
loose: astronaut*2 alien*2 spaceFlag*2 starShard*3 rocks*3 satelliteDish planetModel*2 jerryCan*2 coolBox*3 starLamp2*2 jellyLamp*3 lowTable*2 pouf*3 cloudLamp robotVacuum*2 controlPanel sideTable*4 trunk*2 spaceDome moonRover stool*2 ufo
goods: robot globe wishStar moonLamp starLamp crystals radio laptop camera gThermos puzzleCube lavaLamp gTin gWater binoculars snowGlobe plantSmall mug openBook amber terrarium gCrackers photoFrame hourglass letters teaLights gIceCups

@Mushroom Village
site: blob 7.2x6.8 grass #b5dc97 #9fcd7e rock dawn
land: path .5 .98 .48 .66 .24 .4; path .48 .66 .8 .4; pond .84 .7 1.3x1; islets
put: mushroomHouse .16 .22; mushroomHouse:1 .5 .12; mushroomHouse:2 .84 .22; toadstoolTable .42 .5 (teaSet cupcakes honeyPot) &toadstoolSeat4; toadstoolTable .68 .8 (pie mug); fairyDoor .33 .1; well .12 .56; flowerLamp .36 .3; flowerLamp .66 .3; dragonfly .76 .6; snail .56 .86; gnome .3 .62; gnome .62 .44; ladybug .4 .84; hedgehog .24 .82; ~duckling .84 .7
loose: mushroom*3 toadstoolSeat*4 toadstoolTable*2 fern*3 bush*3 flowerBed*4 gnome*3 snail*2 ladybug*2 stump*3 flowerLamp*2 rocks*2 dragonfly fairyDoor*2 wheelbarrow logSeat*3 mailbox beehive fox basket*2 firewood signPost birdBath sunflowerRow giantFern roseBush
goods: mushroomLamp fireflyJar lantern honeyPot gJam teapot jars openBook birdhouse robin wateringCan mug cookieJar pancakes breadBasket candles yarn teaLights flowerVase pinecones books herbBox gCheese gGrapes terrarium pumpkin tulips

@Coral Reef
site: blob 7.2x6.8 sand #ffe3bd #f5cf9d earth reef
land: seabed; bubbles
put: submarine .2 .24; giantClam .5 .5; columnRuin .6 .1; columnRuin .72 .12; columnRuin .84 .24; coralFan .4 .1; coralFan .08 .5 1; octopus .74 .44; seaTurtle .36 .66; jellyfish .5 .3; jellyfish .86 .6; seahorse .3 .44; seahorse .64 .62; anemone .2 .6; pufferFish .56 .72; treasureChest .74 .74; amphora .86 .8; anchorBig .12 .74 1; crab .46 .84
loose: trunk*2 seaweed*4 coral*3 anemone*3 coralFan*2 jellyfish*2 pufferFish*2 seahorse*2 amphora*2 starfish*3 seaTurtle giantClam*3 rocks*3 treasureChest crab*2 octopus messageBottle*2 columnRuin clayPots*2 anchorBig
goods: shells goldCoins crystals necklace shipBottle anchor compass sandBucket ancientVase jewelryBox crystalBall sailboat lighthouse goblet tiara amber hourglass bust mapScroll magicLamp binoculars lantern runes potions standMirror

@Haunted Garden
site: blob 6.8x6.4 grass #8c9a80 #78886e rock haunted
land: irons; path .5 .98 .5 .5 .3 .24; fog
put: hauntedTree .16 .1; hauntedTree .82 .1; tombstone .3 .3; tombstone .44 .22; tombstone .58 .2; tombstone .16 .42 1; ghost .4 .46; ghost .74 .4; coffin .24 .62 (candles); cauldronBig .66 .64; witchBroom .78 .6; jackLantern .56 .82; jackLantern .42 .8; crow .3 .8; candyBucket .5 .68; candelabra .52 .34; ironFence .9 .4 1; lampPost .1 .66; roundTable .84 .78 (potions crystalBall) &chair2
loose: jackLantern*4 tombstone*3 ghost*2 crow*2 candyBucket*3 ironFence*3 mushroom*3 rocks*3 candelabra*2 stump*4 witchBroom*2 fern*2 cauldronBig birdCage magicBook bookTower paperLantern*2 trunk*2 treasureChest scarecrow fox flowerLamp
goods: potions pumpkin crystalBall witchHat candles lantern gCandy lollipops books openBook scrolls runes bust hourglass goblet cauldron mushroomLamp teaLights jars letters ancientVase dragonEgg gChocolate cupcakes moonLamp teapot amber fireflyJar

@Christmas Village
site: soft 6.8x6.4 carpet #ffffff #e6f0fb snow snow
land: houses snow; path .5 .98 .5 .6; path .02 .56 .4 .56; fairlights
put: xmasTree .5 .34; giftPile .4 .42; giftPile .6 .42; gingerHouse .16 .16; sleigh .22 .62; reindeer .24 .84 1; reindeer .34 .84 1; bigSnowman .84 .54; nutcracker .32 .14; nutcracker .42 .12; candyCanes .7 .62; toySack .34 .56; giftTable .8 .14 (giftBox cakeStand snowGlobe); lampPost .64 .12; lampPost .08 .4; campfire .68 .84 &logSeat3; marketStall .9 .32 1 (cocoa gBiscuits); puppy .5 .86
loose: pineTree*3 candyCanes*2 nutcracker toySack giftPile*2 lampPost*2 sled*2 snowFort*2 penguin*2 firewood*2 rockingHorse*2 bench*3 logBasket*2 stump*2 reindeer signPost gingerHouse roundTable*2 sideTable*3 milkCan rocks trunk mailbox bush basket
goods: cocoa gBiscuits snowGlobe snowman giftBox candles lantern pinecones teddy toyTrain cupcakes pie iceSkates musicBox robot gTierCake cookieJar letters bunny marshmallows toyBlocks drum macarons teapot gChocolate gCandy stackRings starLamp mug lollipops blanket yarn

@Dino Valley
site: blob 7.4x7 grass #b9d886 #a4c66c rock sunset
land: volcano .18 .18 2x2; pond .8 .3 1.6x1.3 lava; path .02 .74 .4 .72 .6 .96 dirt
put: trex .46 .42 1; longneck .6 .14; tricera .3 .56 1; dinoNest .74 .62; dinoNest .5 .8; fossil .2 .84; fossil .9 .56; giantFern .44 .12; giantFern .08 .46; coconutPalm .9 .1; coconutPalm .76 .08; rocks .62 .4; stump .66 .8 (amber); signPost .36 .9; tent .86 .82; trunk .7 .9 (binoculars camera); lowTable .3 .74 (mapScroll dino thermos)
loose: giantFern*2 coconutPalm*2 fern*3 rocks*3 dinoNest*2 fossil tallGrass*3 stump*3 backpack*3 campChair*3 reeds*3 bamboo*2 logSeat*3 snail*2 dragonfly*2 coolBox*2 jerryCan flowerBed*2 campfire bush*3 sleepingBag*2 lowTable telescope firewood
goods: dragonEgg dino amber camera binoculars compass mapScroll openBook lantern thermos terrarium crystals sunHat gBananas radio scrolls gWater campStove coconut pineapple hourglass fileBox photoFrame mug robin gTin gMelon

@Rainbow Cloud
site: cloud 7.2x6.9 cloud #dbe3ff #ece8ff cloud day
land: rainbow; puffs
put: unicorn .3 .4; unicorn .62 .3 1; unicorn .5 .76 1; rainbowArch .5 .54; cloudSeat .22 .66; cloudSeat .78 .54; starLamp2 .14 .4; starLamp2 .84 .3; starShard .4 .2; starShard .7 .82; hotAirBalloon .2 .2; coffeeTable .4 .66 (teaSet cupcakes lollipops) &pouf3; fountain .7 .66; weatherVane .54 .12; balloons .84 .7; cloudLamp .66 .12; jellyBeans .34 .84
loose: cloudSeat*2 starShard*3 rainbowArch*2 balloons*2 heartBalloons*2 pouf*4 starLamp2 cloudLamp*2 catBed*3 rugCloud*2 rugStar*2 unicorn lollipopTree*2 cottonTree*2 sideTable*4 giftPile beachBall marshmallowSeat*3 weatherVane rockingHorse*2 jellyLamp*3 swan*2 birdCage flowerBucket*3
goods: wishStar starLamp moonLamp snowGlobe crystals cupcakes macarons lollipops gJelly iceCreams sundae musicBox teddy bunny openBook fireflyJar crystalBall giftBox cocoa candles teaLights lavaLamp gTierCake tiara perfume donuts photoFrame letters stackRings

@Fairy Tea Party
site: blob 7.1x6.8 grass #c4e8a8 #b0dc8e rock love
land: pond .82 .28 1.5x1.2; path .5 .98 .5 .78; islets; toadring .46 .5 3.4x2.8
put: toadstoolTable .36 .5 (teaSet cakeStand cupcakes) &toadstoolSeat3; toadstoolTable .56 .5 (macarons teapot flowerVase) &toadstoolSeat3; giftTable .46 .72 (gTierCake pie teaSet jars); mushroomHouse .16 .2; tree .42 .1; heartTree .62 .1; flowerLamp .24 .38; flowerLamp .7 .4; flowerLamp .7 .64; fairyDoor .28 .12; dragonfly .64 .3; dragonfly .3 .76; snail .56 .88; ladybug .36 .86; ~swan .82 .28; hammockChair .12 .6; birdBath .84 .56; gardenArch .5 .9
loose: mushroom*3 toadstoolSeat*4 flowerBed*4 roseBush*3 lavender*3 flowerBucket*3 fern*2 bush*2 toadstoolTable*2 flowerLamp*2 gnome*2 snail*2 hedgehog birdCage*2 stump*3 fairyDoor*2 paperLantern*3 harp pouf*3 rosePetals*2 candelabra*2 heartBench picnicBlanket sideTable*3 fox trellis*2
goods: teapot teaSet cupcakes macarons mug honeyPot gMacarons pie cakeStand sundae roseBouquet tulips flowerVase candles fireflyJar musicBox gJam gHoney birdhouse robin doves mushroomLamp teaLights openBook gGrapes gCastleCake pancakes donuts giftBox cookieJar lantern orchid

@Lantern Festival
site: rect 7x6.4 stone #cfc3c9 #bcaeb8 pier night
land: dock .76 .64 3x3.6 night; lanterns
put: torii .26 .2; ~gondola .72 .5; ~rowBoat .84 .76 1; stoneLantern .44 .1; stoneLantern .06 .4 1; taikoDrum .5 .28; koiFlag .62 .08; koiFlag .74 .08; wagasa .9 .1; marketStall .12 .62 1 (gSushiBoat daruma); marketStall .12 .86 1 (kokeshi foldingFan); lowTable .34 .5 (teaSet sushi) &zabuton4; bamboo .08 .08; bamboo .08 .24; paperLantern .44 .7; paperLantern .3 .8; paperLantern .42 .9; stoneLantern .46 .4
loose: paperLantern*4 zabuton*4 bamboo*2 stoneLantern*2 bench*3 wagasa*2 lampPost*2 koiFlag plantBig waterBasin lowTable*2 flowerBucket*3 lavender*2 taikoDrum signBoard*2 stool*3 sideTable*4 roseBush*2 trunk*2 pouf*2 bollard*2 ropeCoil trellis bush*2
goods: daruma lantern luckyCat kokeshi foldingFan teapot sushi incense bonsai candles teaLights gSushiBoat mug goblet scrolls letters ancientVase orchid gFish teaSet openBook lollipops tulips musicBox shells gRice books hourglass moonLamp photoFrame

@Garden Wedding
site: soft 7.6x7 grass #c3e6a4 #b1da8c earth love
land: hedge; aisle .5 .56 1x4.6 petals; blossoms
put: weddingArch .5 .14; flowerColumn .38 .16; flowerColumn .62 .16; chair .34 .36 2; chair .26 .36 2; chair .34 .48 2; chair .26 .48 2; chair .66 .36 2; chair .74 .36 2; chair .66 .48 2; chair .74 .48 2; flowerColumn .4 .62; flowerColumn .6 .62; weddingCake .12 .16; giftTable .12 .36 1 (giftBox giftBox loveLetters); piano .85 .08 (candles metronome); harp .74 .1; roundTable .2 .74 (champagneTower gTierCake) &chair4; roundTable .8 .74 (cakeStand roseBouquet) &chair4; swan .92 .3; candelabra .28 .12; gardenArch .5 .92
loose: flowerColumn*2 roseBush*3 flowerBed*4 flowerBucket*3 rosePetals*3 heartBalloons*3 candelabra*3 roundTable*3 giftPile*2 parkBench*2 heartBench*2 tree*2 lavender*3 hedge*3 sideTable*4 paperLantern*3 vasePedestal*3 cupid*2 birdCage*2 swan*2 ropePosts*2 balloons*2
goods: champagne doves roseBouquet macarons cupcakes giftBox loveLetters goblet candles flowerVase orchid tulips gTierCake heartCake teaSet musicBox perfume jewelryBox photoFrame camera teaLights plates chocolateHeart accordion crownCushion letters pie fruitBowl gCastleCake gMacarons lantern cakeStand necklace

@Sky Kingdom
site: cloud 7.8x7.3 marble #e6dbff #d6c8f8 cloud day
land: castle .14 .14 2x2; islets; rainbow; path .5 .98 .5 .6 .34 .36
put: throne .5 .32; candelabra .42 .3; candelabra .58 .3; unicorn .34 .56; unicorn .68 .56 1; fountain .5 .56; columnRuin .34 .16; columnRuin .66 .12; columnRuin .86 .28; vasePedestal .8 .16; knight .3 .34; knight .16 .4 1; hotAirBalloon .88 .5; cloudSeat .22 .7; cloudSeat .78 .74; starLamp2 .5 .1; diningTable .5 .8 (cakeStand goblet fruitBowl candles) &chair4; harp .76 .36; treasureChest .12 .6 1
loose: cloudSeat*2 starShard*3 vasePedestal*3 columnRuin*2 flowerColumn*3 candelabra*2 balloons*2 weatherVane*2 rainbowArch*2 swan*3 cupid*2 pouf*4 bench*4 sideTable*4 starLamp2*2 cloudLamp*3 roseBush*3 flowerBucket*3 birdCage*2 bigGlobe*2 rugRound*2 rugStar*2 unicorn heartBalloons*2 catStatue*2 coffeeTable*3 magicBook lavender*2
goods: crownCushion tiara goblet wishStar candles jewelryBox crystals crystalBall musicBox necklace goldCoins bust sculpture openBook scrolls teaSet macarons cupcakes starLamp moonLamp champagne hourglass globe orchid roseBouquet doves gCastleCake perfume letters snowGlobe trophy lantern ancientVase teaLights gGrapes compass

@Space Station
site: soft 7.6x6.8 tile #e4e8f4 #cdd4ea slab space
land: station; landing .5 .52 2.4x2.4
put: controlPanel .3 .09; controlPanel .54 .09; controlPanel .08 .3 1; chair .3 .24 2; chair .54 .24 2; astronaut .46 .46; astronaut .64 .62; planetModel .5 .56; spaceDome .84 .14; telescope .7 .1; spaceTent .16 .76; satelliteDish .9 .36; ufo .78 .8; alien .66 .82; alien .36 .7; robotVacuum .36 .84; lowShelf .08 .5 1 (robot globe laptop); lowTable .28 .5 (gThermos gCrackers puzzleCube) &pouf3; moonRover .86 .58
loose: coolBox*3 jellyLamp*3 starLamp2*3 starShard*3 stool*4 alien*2 astronaut*2 plantBig*3 snakePlant*3 cloudLamp*3 spaceFlag*3 sideTable*4 lowTable*2 lowShelf*3 pouf*3 planetModel*2 amplifier arcade*2 controlPanel*2 trunk*3 bookTower catBed*2 bigGlobe*2 bench*3 monstera*2 barCart*2 spaceDome tripodLamp*2
goods: robot laptop globe wishStar moonLamp starLamp lavaLamp radio camera gThermos gWater gTin gCrackers gCrisps terrarium plantSmall cactus crystals puzzleCube gameConsole headphones hourglass speaker projector fishBowl openBook photoFrame mug gIceCups gLunchbox binoculars amber alarmClock snowGlobe letters toyBlocks succulents gJuice

@Cat Paradise
site: blob 7.8x7.3 grass #c8e6a6 #b4da8d rock day
land: pond .78 .3 2x1.6; islets; path .5 .98 .5 .7 .26 .46; pawplaza .48 .54 2.2x2
put: catHouse .16 .2; catHouse:1 .4 .1; catHouse:2 .12 .46 1; catTree .6 .1; catTree .3 .26; fishFountain .48 .54; giantYarn .36 .42; giantYarn .62 .4; giantYarn .3 .72; sardineBed .7 .66 (fishBowl); sardineBed .2 .64 1; catnip .84 .52; catnip .54 .3; ~duckling .74 .28; ~duckling .84 .34; mouseToy .44 .72; mouseToy .56 .8; catTeaser .4 .84; scratchPost .7 .12; catStatue .9 .66; hammockChair .86 .1; catBed .64 .84
loose: catBed*3 scratchPost*2 giantYarn mouseToy*2 catBowls*3 catTeaser*2 catnip catTree catStatue*2 petFood*3 basket*3 flowerBed*3 bush*3 tree*2 stump*3 fishCrate*2 beachBall sardineBed parkBench*2 pouf*4 rugRound*2 lowTable*3 sideTable*4 roseBush*2 birdBath signBoard armchair*2 rocks*2 lavender*2 toyChest catHouse balloons
goods: yarn fishBowl gFish gTin luckyCat milkJug gMilk teapot robin aquarium birdhouse cocoa cupcakes duck whale teddy sushi gSushiBoat openBook photoFrame trophy blanket lantern gBiscuits jars mug flowerVase plates bunny musicBox plantSmall gCheese shells giftBox

@Winter Wonderland
site: blob 7.8x7.3 carpet #ffffff #e4f0fc snow snow
land: ice .56 .5 3.2x2.4; hills; path .5 .98 .5 .8
put: igloo .18 .24; igloo .84 .14; penguin .48 .46; penguin .58 .54; penguin .66 .44; polarBear .32 .16; polarBear .88 .5 1; bigSnowman .16 .56; bigSnowman .3 .8; snowFort .7 .8; snowFort .58 .86; sleigh .12 .76; reindeer .26 .62; pineTree .5 .06; pineTree .64 .06; pineTree .06 .42; campfire .82 .76 &logSeat3; lampPost .3 .36; lampPost .82 .34; xmasTree .54 .2; candyCanes .7 .16; lowTable .4 .9 (cocoa gBiscuits thermos pie); roundTable .24 .42 (teapot snowGlobe)
loose: pineTree*2 penguin*3 polarBear snowFort*3 sled*3 skis*3 rocks*3 stump*4 firewood*2 candyCanes*2 bench*4 lampPost fox*2 reindeer giftPile*2 logBasket*2 toySack trunk*3 coolBox*2 roundTable*3 bigSnowman telescope backpack*2 sleepingBag*2 starShard*3 basket*2 logSeat*3
goods: iceSkates cocoa snowman snowGlobe pinecones thermos marshmallows lantern candles teapot blanket gBiscuits gFish gSoup cookingPot mug pie giftBox teddy starLamp crystals robin books gChocolate binoculars letters musicBox gThermos photoFrame teaLights gTierCake cookieJar bunny whale teaSet gCoffee

@Midnight Carnival
site: rect 7.6x6.8 stone #8d7fae #7a6c9c slab night
land: tent .15 .16 2.1x2.1 night; fairlights; plaza .56 .56 4x3.6
put: carouselHorse .46 .46 1; carouselHorse .6 .36; carouselHorse .66 .54 1; carouselHorse .52 .62; ticketBooth .88 .11; prizeShelf .42 .07 (teddy whale robot bunny duck dino); prizeShelf .62 .07 (toyTrain drum giftBox piggyBank); prizeWheel .08 .44 1; ringToss .08 .6 1; strengthGame .08 .76 1; bumperCar .86 .52; bumperCar .86 .72 1; bumperCar .74 .88; candyFlossCart .9 .32 1; popcornCart .2 .92; unicycle .36 .3; circusBall .34 .4; circusBall .3 .52; roundTable .34 .74 (crystalBall candles) &chair2; balloonCart .5 .88; lion .3 .62
loose: circusBall balloons*3 lampPost*3 ropePosts*2 paperLantern*3 bench*4 trashCan signBoard*3 giftPile*2 roundTable*3 stool*4 candelabra*2 unicycle*2 drumKit iceCreamFreezer throne beachBall sideTable*4 pouf*3 toyChest*2 trunk*3 arcade*3 rockingHorse*2 micStand amplifier heartBalloons*2 donutRing vasePedestal
goods: popcorn lollipops gumball donuts gCandy gCola iceCreams sundae cupcakes topHat crystalBall candles lantern musicBox accordion teddy bunny robot toyCar spinningTop stackRings trophy cashRegister goldCoins magicLamp fishBowl giftBox snowGlobe piggyBank gCupcake gSoda nachos camera moonLamp starLamp letters puzzleCube doves clapper

@Treasure Lagoon
site: blob 7.9x7.4 sand #fde6b8 #f3d294 sea day
land: pond .62 .5 3x2.4 lagoon; cliff .16 .16 2x1.9; falls .3 .3; patch .84 .14 1.8x1.6 grass
put: ~rowBoat .56 .42 1; ~duckling .7 .6; treasureChest .34 .56; treasureChest .84 .62 1; treasureChest .24 .74; pirateFlag .42 .08; coconutPalm .56 .08; coconutPalm .9 .24; captainParrot .3 .44; cannon .1 .66 1; columnRuin .7 .12; columnRuin .8 .2; amphora .44 .8; giantClam .54 .86; submarine .82 .84; tikiBar .16 .86 (coconut goldCoins gSmoothie); anchorBig .36 .88; telescope .72 .84
loose: treasureChest*2 coconutPalm rocks*4 crab*3 starfish*3 amphora*2 coral*3 seaweed*2 messageBottle*2 rumBarrels*2 fern*3 tikiTorch*3 ropeCoil*2 cannonballs*2 stump*3 trunk*3 giantClam*2 seagull*3 clayPots*3 sandcastle beachTowel*2 fishingNet hammockChair columnRuin swordRack bush*2 lowTable*2 crow*2 sideTable*3 canoe
goods: goldCoins jewelryBox necklace crystals goblet mapScroll compass shipBottle binoculars pirateHat lantern shells anchor tiara magicLamp hourglass scrolls ancientVase coconut pineapple gBananas sandBucket sailboat crownCushion amber bust gFish openBook gMelon dragonEgg candles lighthouse camera letters

@Royal Rose Garden
site: soft 7.7x7.2 grass #b6dc92 #a2cf78 earth dawn
land: hedge; path .5 .98 .5 .66; path .02 .5 .34 .5; path .66 .5 .98 .5; path .5 .34 .5 .02; roundel .5 .5 2.3x2.1; blossoms
put: fountain .5 .5; gardenArch .5 .82; gardenArch .2 .5 1; roseBush .32 .36; roseBush .4 .3; roseBush .62 .3; roseBush .7 .36; roseBush .32 .66; roseBush .7 .66; hedge .2 .2; hedge .36 .18; hedge .66 .18; hedge .82 .2; hedge .2 .8; hedge .8 .8; throne .5 .12; cupid .36 .1; cupid .64 .1; gardenTable .22 .34 (teaSet cakeStand) &gardenChair4; gardenTable .8 .36 (macarons roseBouquet) &gardenChair4; parkBench .34 .84; parkBench .68 .84; birdBath .86 .62; swan .14 .66
loose: roseBush*4 flowerBed*4 hedge*3 flowerColumn*4 vasePedestal*3 candelabra*2 trellis*3 bush*2 flowerBucket*3 lavender*3 rosePetals*2 heartBench*2 tree*3 birdCage*3 bench*2 swan*2 lampPost*3 paperLantern*3 catStatue*2 harp knight*2 sideTable*4 poodle*2 easel basket*2 wheelbarrow stump*2 gardenArch
goods: roseBouquet teaSet macarons cakeStand tulips flowerVase orchid crownCushion tiara candles openBook letters goblet teapot cupcakes pie doves robin birdhouse musicBox gTierCake perfume lantern foldingFan photoFrame sunHat wateringCan gJam scrolls books gCastleCake sculpture bust jewelryBox teaLights
`;
