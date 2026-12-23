/**
 * What belongs in which room. Every room has its own shopping list, split by
 * the place a thing may take; the furnisher (furnish.ts) puts nothing in a
 * room that is not on its list, and a test checks every single object.
 *
 *   store   furniture against the walls that brings shelves
 *   floor   other pieces on the floor (furnish.ts knows where each may stand)
 *   play    toys that may lie around on the rug
 *   isle    small groups for the open floor of the bigger rooms
 *   wall    decor for the walls
 *   shelf   on shelves, in bookcases, on dressers and in display cases
 *   counter on worktops, sideboards, bar carts and shop counters
 *   table   on the tables people sit at
 *   desk, mantel, night, vanity, basin, piano: on that one piece of furniture
 *   not     never here, whatever the room it is based on says
 *
 * `=type < parent` describes a kind of room, `@Name < type` a room itself.
 * A room's own words weigh most, then its type's, then that type's parent's.
 */
const LISTS = `
=home
wall: frame frameTall clock triptych sunMirror birdsWall wallPlant sconce macrame stringLights mirror
floor: plantBig snakePlant monstera plantStand floorLamp tripodLamp pouf
shelf: books bookStack bookRow bookEnds photoFrame plantSmall succulents candles sculpture terrarium flowerVase tulips teaLights hourglass snowGlobe
table: candles flowerVase tulips openBook mug teaSet teaLights succulents
desk: deskLamp laptop penCup books bookStack bookRow letters openBook calendar photoFrame mug plantSmall globe fileBox typewriter
mantel: candles photoFrame flowerVase snowGlobe sculpture teaLights hourglass plantSmall lantern
night: tableLamp books alarmClock openBook diary photoFrame mug plantSmall candles teaLights musicBox diffuser
vanity: perfume jewelryBox makeupBrushes lipsticks standMirror flowerVase necklace orchid candles handbag
basin: toothCup soapDish bottles towels diffuser plantSmall orchid teaLights
piano: candles flowerVase metronome photoFrame musicBox tableLamp books

=bedroom < home
store: dresser lowShelf ladderShelf consoleTable
floor: bench catBed cloudLamp magazineRack bookTower basket
isle: chairs
wall: dreamcatcher butterflies posterMountain
shelf: diffuser musicBox jewelryBox perfume teddy bunny alarmClock diary camera radio handbag sunHat orchid piggyBank standMirror starLamp moonLamp tableLamp
table: cocoa books diffuser

=kids
store: lowShelf bookcase dresser
floor: toyChest rockingHorse teepee cloudLamp balloons catBed pouf plantBig snakePlant
play: toyTrain toyBlocks toyCar dollhouse teddy bunny whale dino beachBall drum football
isle: play
wall: bunting pennants butterflies neonStar frame clock posterPlanet posterMountain posterCat stringLights dreamcatcher birdsWall
shelf: teddy bunny whale dino robot toyTrain toyBlocks stackRings toyCar puzzleCube spinningTop dollhouse drum musicBox piggyBank snowGlobe books bookStack bookRow duck starLamp moonLamp mushroomLamp alarmClock photoFrame globe
table: paintSet penCup toyBlocks books cocoa openBook stackRings puzzleCube toyCar
desk: deskLamp penCup books paintSet globe robot openBook piggyBank
mantel: photoFrame snowGlobe teddy starLamp
night: starLamp moonLamp mushroomLamp bunny books musicBox alarmClock duck
vanity: standMirror jewelryBox musicBox tiara
basin: toothCup duck soapDish towels

=bath
store: lowShelf ladderShelf consoleTable
floor: laundry towelLadder plantBig snakePlant lavender plantStand pouf bench
wall: mirror towelRail sunMirror sconce wallCandles wallPlant frame clock butterflies macrame
shelf: towels bottles duck bathBombs soapDish toothCup diffuser teaLights candles plantSmall orchid succulents perfume makeupBrushes standMirror shells flowerVase incense bookStack
table: candles teaLights towels orchid bathBombs teaSet diffuser
basin: toothCup soapDish bottles towels diffuser orchid teaLights duck
vanity: perfume makeupBrushes lipsticks standMirror orchid candles jewelryBox flowerVase

=kitchen
store: sideboard lowShelf barCart ladderShelf
floor: bin crate stool plantBig plantStand snakePlant
wall: panRack plateWall towelRail clock corkBoard wreath frame wallPlant cuckoo triptych
shelf: jars plates spiceRack cookieJar honeyPot teapot cookingPot utensils scale milkJug herbBox plantSmall eggs gPasta gSpaghetti gFlour gOil gHoney gJam gRice gCereal gSpice gPickles gCoffee mug radio breadBasket fruitBowl tulips
counter: toaster kettle coffeeMachine breadBasket fruitBowl mixer blender scale cookingPot utensils rollingPin eggs milkJug honeyPot cookieJar herbBox pie gBread gLettuce gVeggieBox cheeseBoard spiceRack plates jars teapot gMelon gBaguette lemonade tulips
table: plates teaSet fruitBowl breadBasket croissants pancakes pie lemonade honeyPot milkJug mug cheeseBoard tulips flowerVase gSaladBowl gFruitBowl gJam gButter candles cakeStand

=dining < home
store: sideboard consoleTable barCart
floor: candelabra
wall: plateWall wallCandles
shelf: plates teaSet teapot goblet ancientVase cookieJar orchid jars radio cakeStand fruitBowl
counter: teaSet teapot plates goblet cakeStand pie fruitBowl breadBasket lemonade flowerVase candles cookieJar tulips cheeseBoard coffeeMachine
table: plates teaSet cakeStand fruitBowl breadBasket candles flowerVase gFeast gChicken gSaladBowl gJug goblet cheeseBoard pie lemonade croissants

=study < home
store: bookcase lowShelf ladderShelf
floor: bigGlobe bookTower magazineRack bin coatRack
isle: chairs
wall: corkBoard posterMountain posterPlanet
shelf: openBook fileBox globe typewriter camera trophy letters calendar penCup compass scrolls puzzleCube headphones radio chess deskLamp cactus bust eiffel
table: books chess letters cocoa bookStack

=living < home
store: lowShelf ladderShelf consoleTable sideboard bookcase
floor: basket magazineRack bookTower catBed scratchPost
isle: chairs poufs
wall: posterMountain posterCat records
shelf: radio camera recordPlayer speaker globe luckyCat chess yarn musicBox trophy shipBottle ancientVase aquarium lavaLamp letters tableLamp
counter: tableLamp radio recordPlayer photoFrame flowerVase candles fruitBowl plantSmall ancientVase sculpture teaSet cookieJar
table: books fruitBowl chess cocoa cookieJar macarons photoFrame

=music < home
store: lowShelf consoleTable bookcase
floor: guitar amplifier micStand drumKit harp
isle: chairs
wall: records guitarWall neonStar
shelf: recordPlayer speaker headphones metronome radio drum trophy musicBox lavaLamp filmReels
table: headphones metronome books recordPlayer radio cocoa

=sun < home
store: lowShelf ladderShelf consoleTable
floor: plantBig monstera flowerBucket lavender trellis palm birdCage pampas
isle: tea
wall: wallPlant butterflies birdsWall wreath
shelf: cactus orchid sunflower wateringCan birdhouse herbBox bonsai lantern
table: lemonade teaSet fruitBowl orchid books

=cinema < home
store: lowShelf consoleTable barCart
floor: arcade popcornCart speaker amplifier
isle: poufs
wall: neonStar pennants records posterPlanet posterMountain
shelf: filmReels clapper projector camera gameConsole headphones puzzleCube lavaLamp neonHeart robot trophy speaker recordPlayer chess toyCar
counter: popcorn nachos donuts lemonade gCola gSoda gumball gIceCups gCandy lollipops
table: popcorn nachos donuts gSoda gCola gCrisps lemonade gPizza gameConsole gumball mug
not: macrame dreamcatcher

=japan
store: lowShelf consoleTable
floor: paperLantern bamboo plantBig snakePlant stoneLantern
isle: low
wall: wallFan frameTall wallPlant clock frame triptych sconce birdsWall
shelf: bonsai teapot teaSet kokeshi luckyCat incense foldingFan lantern ancientVase scrolls orchid candles teaLights daruma books jars mug plantSmall terrarium
counter: bonsai teapot teaSet luckyCat orchid incense lantern jars
table: teaSet teapot sushi bonsai incense mug teaLights candles gSushiBoat macarons orchid
desk: scrolls penCup lantern openBook bonsai
mantel: lantern bonsai candles ancientVase
night: lantern books incense candles teaLights bonsai
vanity: foldingFan perfume standMirror kokeshi jewelryBox
basin: soapDish towels bottles teaLights bonsai

=cats < home
store: lowShelf consoleTable
floor: catBed catTree scratchPost catBowls basket mouseToy catTeaser catnip giantYarn catStatue
isle: poufs
wall: posterCat butterflies bunting
shelf: yarn luckyCat fishBowl teddy bunny photoFrame aquarium petFood
table: yarn mug cocoa books
not: hourglass sunMirror petFood

=shop
wall: menuBoard clock frame bunting stringLights frameTall sconce wallPlant
floor: signBoard plantBig snakePlant umbrellaStand
isle: show
counter: cashRegister

=flowers < shop
store: lowShelf consoleTable ladderShelf bookcase
floor: flowerBucket lavender monstera plantStand pampas trellis palm sunflowerRow roseBush
wall: wreath butterflies wallPlant birdsWall macrame
shelf: plantSmall cactus succulents orchid tulips sunflower terrarium flowerVase bonsai wateringCan birdhouse herbBox roseBouquet lantern candles giftBox
counter: roseBouquet tulips flowerVase wateringCan giftBox succulents sunflower orchid
table: tulips flowerVase roseBouquet succulents orchid cactus
not: umbrellaStand

=bakery < shop
store: displayCase lowShelf bookcase sideboard
floor: baguettes flowerBucket stool
isle: tea show
wall: plateWall wreath
shelf: breadBasket croissants cupcakes macarons donuts pie cakeStand pancakes cookieJar jars gBread gBaguette gDonuts gMuffin gCupcake gCroissants gCake gBiscuits gFlour rollingPin honeyPot milkJug plates teapot
counter: croissants breadBasket cakeStand coffeeMachine cookieJar mixer scale rollingPin eggs milkJug pie donuts gBread gFlour kettle cupcakes macarons
table: teaSet croissants mug cupcakes macarons pie pancakes cakeStand tulips flowerVase cocoa candles

=cafe < shop
store: sideboard lowShelf displayCase
floor: coatRack flowerBucket stool monstera
isle: tea
wall: plateWall triptych posterMountain neonStar
shelf: mug teapot jars cookieJar gCoffee plates kettle teaSet plantSmall books succulents radio cocoa honeyPot photoFrame tulips gBiscuits milkJug
counter: coffeeMachine cakeStand cookieJar croissants cupcakes blender toaster donuts pie milkJug mug gMuffin gSmoothie gIcedTea breadBasket fruitBowl kettle lemonade
table: mug teaSet cocoa cupcakes croissants pie lemonade pancakes sundae flowerVase candles tulips gIcedTea

=wares < shop
store: displayCase lowShelf bookcase consoleTable

=fashion < home
store: displayCase lowShelf consoleTable bookcase
floor: dressForm bench vasePedestal pampas suitcase
isle: poufs show
wall: mirror
shelf: handbag shoes perfume jewelryBox sunHat necklace topHat giftBox standMirror tiara makeupBrushes lipsticks flowerVase orchid candles photoFrame
counter: cashRegister handbag perfume giftBox flowerVase jewelryBox necklace sunHat
table: macarons flowerVase perfume teaSet orchid candles handbag openBook
vanity: tiara
not: books bookStack bookRow bookEnds snowGlobe hourglass terrarium tripodLamp plantStand monstera birdsWall stringLights macrame mug

=beach < home
store: lowShelf consoleTable ladderShelf
floor: palm surfboard pampas beachBall hammockChair basket
isle: poufs
wall: shipWheel macrame sunMirror guitarWall posterMountain
shelf: shells sandBucket coconut pineapple sailboat lighthouse shipBottle sunHat camera radio lantern messageBottle anchor
counter: pineapple coconut blender fruitBowl lemonade
table: lemonade fruitBowl coconut pineapple iceCreams shells
desk: shells compass shipBottle
mantel: shells sailboat lighthouse shipBottle
night: shells lantern
basin: shells
not: snowGlobe hourglass sconce

=cabin < home
store: lowShelf ladderShelf consoleTable bookcase
floor: logBasket skis sled coatRack basket catBed bookTower
isle: chairs
wall: cuckoo posterMountain wreath coatHooks tapestry plateWall
shelf: lantern pinecones snowman iceSkates camera radio mug compass binoculars yarn thermos chess globe
counter: teapot mug cookieJar pie jars breadBasket lantern candles kettle
table: cocoa teapot pie cookieJar chess lantern pancakes books
mantel: pinecones lantern trophy iceSkates
night: lantern cocoa
not: sunMirror succulents monstera macrame palm

=royal
store: consoleTable displayCase
floor: candelabra vasePedestal birdCage harp pampas plantBig floorLamp bench snakePlant
isle: chairs tea
wall: mirror frameTall frame sconce tapestry sunMirror wallCandles triptych clock plateWall butterflies birdsWall
shelf: crownCushion tiara jewelryBox perfume goblet candles ancientVase bust orchid flowerVase musicBox foldingFan necklace books bookEnds sculpture giftBox photoFrame trophy crystals teaSet plates chess hourglass letters globe bookStack teaLights snowGlobe tulips tableLamp
counter: teaSet goblet cakeStand macarons flowerVase candles fruitBowl champagne
table: teaSet macarons goblet cakeStand flowerVase candles fruitBowl orchid chess
desk: candles books letters scrolls openBook globe penCup musicBox
mantel: candles ancientVase bust orchid musicBox goblet flowerVase
night: tableLamp candles musicBox books perfume orchid
vanity: perfume tiara necklace jewelryBox makeupBrushes lipsticks standMirror flowerVase orchid candles
basin: soapDish perfume candles towels orchid bottles
piano: candles flowerVase metronome bust musicBox

=magic
store: bookcase lowShelf consoleTable ladderShelf
floor: magicBook candelabra mushroom bigGlobe cauldronBig witchBroom bookTower crow birdCage flowerLamp treasureChest
isle: low
wall: moonPhases tapestry dreamcatcher wallCandles clock frameTall sconce mirror shield stringLights posterPlanet butterflies triptych sunMirror frame
shelf: potions crystalBall crystals runes scrolls books bookStack bookRow openBook hourglass candles dragonEgg mushroomLamp terrarium compass globe magicLamp witchHat fireflyJar amber lantern cauldron bookEnds teapot goblet ancientVase musicBox bust diary letters plantSmall teaLights moonLamp starLamp mapScroll wishStar jars
counter: potions cauldron crystalBall candles scrolls jars crystals
table: potions openBook candles crystalBall scrolls runes teaSet
desk: openBook scrolls potions candles crystalBall hourglass globe penCup books runes
mantel: potions candles crystals hourglass crystalBall lantern
night: mushroomLamp moonLamp books potions candles fireflyJar
vanity: potions crystals standMirror perfume candles
basin: potions bottles towels
piano: candles crystalBall musicBox

=star < home
store: bookcase lowShelf consoleTable
floor: telescope bigGlobe cloudLamp starLamp2 bookTower
isle: poufs
wall: moonPhases posterPlanet neonStar tapestry
shelf: globe starLamp moonLamp compass scrolls crystalBall camera wishStar openBook lavaLamp
table: openBook scrolls cocoa globe
desk: compass scrolls starLamp hourglass camera
mantel: starLamp globe
night: moonLamp starLamp

=sea
store: consoleTable lowShelf
floor: coral jellyLamp treasureChest giantClam anemone seahorse amphora coralFan seaweed pufferFish jellyfish octopus anchorBig columnRuin seaTurtle
isle: poufs
wall: shipWheel mirror sunMirror frame triptych frameTall moonPhases plateWall sconce clock macrame
shelf: shells messageBottle shipBottle lighthouse anchor compass goldCoins jewelryBox crystals mapScroll perfume tiara crystalBall ancientVase necklace whale sandBucket goblet crownCushion magicLamp runes musicBox standMirror sailboat hourglass amber potions bust lavaLamp moonLamp
counter: shells goblet fruitBowl teaSet crystals
table: shells teaSet goblet crystals sushi goldCoins messageBottle
desk: shells mapScroll compass shipBottle
mantel: shells crystals goblet
night: shells crystals crystalBall jewelryBox
vanity: perfume shells tiara necklace jewelryBox standMirror crystals
basin: shells bottles soapDish
piano: shells musicBox crystals

@Cozy Bedroom < bedroom
@Pink Bathroom < bath
@Morning Kitchen < kitchen
@Cozy Living Room < living
@Sunny Nursery < kids
@Creative Study < study
floor: easel
shelf: paintSet miniEasel jars
desk: paintSet
@Breakfast Corner < kitchen
table: croissants pancakes cocoa gCereal
@Cat Lounge < cats
@Tea Room < japan
@Music Corner < music
@Home Office < study
@Sunroom < sun
@Attic Hideaway < bedroom
floor: suitcase trunk telescope bookTower
wall: posterPlanet moonPhases posterMountain
shelf: globe compass shipBottle typewriter binoculars
@Game Room < cinema
@Dining Room < dining
@Pastel Kids Room < kids
@Cottage Kitchen < kitchen
wall: cuckoo wreath birdsWall
floor: flowerBucket milkCan
@Movie Night Den < cinema
floor: catBed basket

@Flower Shop < flowers
@French Bakery < bakery
@Cat Café < cafe
store: lowShelf
floor: catBed catTree scratchPost catBowls pouf
isle: poufs
wall: posterCat butterflies birdsWall
shelf: luckyCat yarn
@Vintage Bookstore < shop
store: bookcase lowShelf ladderShelf
floor: bookTower bigGlobe magazineRack floorLamp catBed
isle: chairs show
wall: posterMountain corkBoard triptych
shelf: books bookStack bookRow bookEnds openBook diary scrolls letters globe hourglass fileBox penCup photoFrame candles bust typewriter mapScroll plantSmall
counter: bookStack letters penCup giftBox typewriter books
table: openBook bookStack books mug teaSet candles
@Little Supermarket < shop
store: shopShelf
floor: shoppingCart crate bin petFood
shelf: gMilk gJuice gCereal gPasta gSpaghetti gFlour gOil gRice gCrackers gCrisps gBiscuits gCandy gChocolate gJam gHoney gTin gSoup gSpice gCoffee gPeanut gPickles gKetchup gSoda gBottle gCola gWater gYoghurt gButter gCheese gEggs gBread gBaguette gCanPyramid trayApples trayOranges trayLemons trayTomatoes trayPeppers trayAvocados gBananas gMelon gLettuce gGrapes
counter: cashRegister gChocolate gCandy shoppingBasket gBananas
table: shoppingBasket gCanPyramid trayApples gMelon
not: umbrellaStand wallPlant sconce frameTall
@Ice Cream Shop < shop
store: displayCase lowShelf
floor: iceCreamTower stool balloons flowerBucket
isle: tea
wall: neonStar pennants
shelf: iceCreams sundae gumball lollipops jars cookieJar gIceCups cupcakes macarons gSmoothie fruitBowl donuts gJelly pancakes
counter: iceCreams sundae jars gumball cookieJar blender gSmoothie lollipops
table: sundae iceCreams mug lemonade pancakes gSmoothie donuts tulips
@Candy Shop < shop
store: displayCase lowShelf bookcase
floor: lollipopTree jellyBeans cupcakeTower balloons gummyBear
wall: pennants neonStar
shelf: lollipops gumball cookieJar jars donuts cupcakes macarons gCandy gChocolate gBiscuits gCupcake gDonuts gMacarons gJelly chocolateHeart giftBox iceCreams piggyBank
counter: lollipops gumball jars giftBox donuts cookieJar gCandy
table: lollipops cupcakes gumball donuts macarons giftBox
@Toy Store < shop
store: lowShelf bookcase displayCase
floor: rockingHorse toyChest teepee balloons scooter bicycle carouselHorse
play: toyTrain toyBlocks toyCar dollhouse teddy bunny whale dino beachBall drum football
isle: play show
wall: pennants neonStar posterPlanet
shelf: teddy bunny whale dino robot toyTrain toyBlocks stackRings toyCar puzzleCube spinningTop dollhouse drum musicBox piggyBank duck snowGlobe gameConsole giftBox books
counter: giftBox robot toyCar puzzleCube teddy
table: toyTrain toyBlocks robot dino paintSet giftBox puzzleCube
@Record Store < shop
store: lowShelf bookcase consoleTable
floor: guitar amplifier micStand floorLamp pouf drumKit
wall: records guitarWall neonStar posterPlanet triptych
shelf: recordPlayer speaker headphones radio metronome filmReels bookRow books bookEnds lavaLamp trophy neonHeart plantSmall drum musicBox cactus
counter: recordPlayer headphones radio plantSmall giftBox
table: headphones recordPlayer mug bookStack radio
@Handbag Boutique < fashion
@Antique Shop < shop
store: displayCase bookcase consoleTable trunk
floor: bigGlobe vasePedestal knight candelabra suitcase telescope bookTower birdCage rockingHorse umbrellaStand harp floorLamp
wall: cuckoo mirror shield shipWheel plateWall tapestry triptych
shelf: globe lantern teapot typewriter hourglass camera radio musicBox ancientVase bust compass shipBottle trophy goblet candles books chess photoFrame sculpture eiffel jewelryBox scrolls mapScroll letters alarmClock snowGlobe piggyBank
counter: globe hourglass candles jewelryBox compass typewriter
table: teaSet chess ancientVase musicBox bust hourglass camera
not: menuBoard bunting stringLights
@Pâtisserie < bakery
floor: cupcakeTower
shelf: gTierCake gMacarons
wall: posterMountain triptych
@Pet Shop < shop
store: shopShelf lowShelf
floor: petFood catTree scratchPost catBed parrotStand birdCage catHouse puppy catBowls giantYarn
play: mouseToy catBowls
wall: posterCat birdsWall butterflies
shelf: fishBowl petCage gTin yarn aquarium birdhouse jars plantSmall gCrackers terrarium basket
counter: yarn fishBowl jars luckyCat
table: fishBowl petCage yarn aquarium
not: basket umbrellaStand
@Coffee Roastery < cafe
floor: magazineRack
shelf: gCoffee gThermos scale
@Art Gallery < home
store: consoleTable
floor: easel vasePedestal ropePosts bench catStatue
isle: poufs show
wall: triptych tapestry plateWall wallFan
shelf: sculpture bust ancientVase miniEasel crystals bonsai photoFrame books bookEnds eiffel orchid
counter: sculpture bust openBook
table: openBook sculpture flowerVase orchid miniEasel
not: hourglass snowGlobe tulips stringLights mug clock plantStand tripodLamp mirror
@Bridal Boutique < fashion
floor: flowerColumn giftTable weddingCake
shelf: roseBouquet doves
table: roseBouquet champagne
not: suitcase topHat sunHat handbag
@Chocolate Shop < shop
store: displayCase lowShelf sideboard
floor: chocolateFountain stool flowerBucket
isle: tea show
wall: plateWall triptych wreath
shelf: chocolateHeart gChocolate cookieJar jars macarons giftBox cakeStand gBiscuits cocoa cupcakes gCake donuts gCandy gCupcake teapot honeyPot
counter: chocolateHeart giftBox cookieJar cakeStand scale jars cocoa
table: cocoa chocolateHeart mug macarons cakeStand candles flowerVase
@Jewellery Store < shop
store: displayCase consoleTable
floor: vasePedestal ropePosts knight candelabra floorLamp
isle: show poufs
wall: mirror sunMirror sconce triptych tapestry
shelf: jewelryBox necklace tiara crownCushion perfume crystals goblet trophy giftBox standMirror musicBox orchid alarmClock ancientVase candles
counter: necklace jewelryBox giftBox standMirror flowerVase
table: jewelryBox necklace tiara flowerVase orchid crystals
not: menuBoard bunting stringLights signBoard umbrellaStand alarmClock
@Cupcake Café < cafe
floor: cupcakeTower balloons
shelf: cupcakes macarons gCupcake gMuffin donuts cakeStand
counter: cupcakes macarons gCupcake
table: cupcakes macarons

@Beach House < beach
@Mountain Cabin < cabin
@Luxury Hotel Suite < bedroom
floor: suitcase luggageCart vasePedestal pampas bench
wall: sunMirror triptych sconce
shelf: goblet ancientVase
table: champagne macarons fruitBowl
counter: champagne goblet fruitBowl flowerVase
store: barCart consoleTable
not: teddy bunny piggyBank catBed basket posterMountain dreamcatcher
@Tropical Villa < beach
floor: monstera birdCage bamboo lavender
shelf: orchid
@Greek Island Villa < beach
store: sideboard
floor: amphora flowerBucket
wall: plateWall
shelf: ancientVase
counter: fruitBowl lemonade breadBasket cheeseBoard gOil flowerVase
table: cheeseBoard teaSet breadBasket
not: hammockChair surfboard guitarWall
@Seaside Café < cafe
floor: palm surfboard lifebuoy signBoard
wall: shipWheel sunMirror
shelf: shells lighthouse sailboat anchor shipBottle coconut pineapple
counter: lemonade iceCreams
table: iceCreams lemonade
not: coatRack umbrellaStand posterMountain neonStar
@Japanese Garden House < japan
floor: lavender
@Alpine Chalet < cabin
@Desert Riad < home
store: consoleTable lowShelf trunk ladderShelf sideboard
floor: clayPots palm paperLantern bigCactus birdCage basket amphora
isle: low
wall: tapestry sunMirror wallCandles plateWall mirror macrame
shelf: magicLamp lantern teapot jars candles ancientVase cactus incense goblet scrolls foldingFan teaSet compass jewelryBox sunHat goldCoins hourglass
table: teaSet teapot lantern fruitBowl magicLamp incense goblet candles
counter: teapot goblet fruitBowl jars lantern ancientVase
night: lantern incense
not: snowGlobe tulips tripodLamp birdsWall stringLights clock triptych bookEnds
@Overwater Bungalow < beach
floor: monstera lifebuoy
@Castle Guest Room < royal
store: dresser bookcase lowShelf consoleTable
floor: knight suitcase trunk bookTower telescope
wall: shield tapestry
shelf: lantern books scrolls bookStack hourglass globe letters mapScroll compass diary bookEnds
table: lantern openBook goblet
night: lantern
@Tuscan Villa Kitchen < kitchen
floor: rumBarrels lavender clayPots flowerBucket
wall: sunMirror
shelf: gOil ancientVase
counter: gOil gBaguette
not: rumBarrels cuckoo
@Hot Spring Inn < japan
floor: towelLadder waterBasin
wall: towelRail
shelf: towels bottles soapDish diffuser
@Lighthouse Room < beach
store: bookcase
floor: telescope trunk suitcase buoy ropeCoil lifebuoy bookTower
wall: moonPhases posterMountain
shelf: compass binoculars globe scrolls books
desk: compass mapScroll binoculars shipBottle globe
not: surfboard hammockChair pampas beachBall palm coconut pineapple iceCreams guitarWall

@Fairy Treehouse < magic
floor: mushroom toadstoolSeat flowerLamp fairyDoor plantBig snail lavender
wall: butterflies birdsWall wallPlant stringLights
shelf: fireflyJar mushroomLamp birdhouse herbBox honeyPot plantSmall terrarium musicBox tulips succulents
table: honeyPot teaSet cupcakes fireflyJar
not: cauldronBig witchBroom witchHat shield cauldron dragonEgg candelabra bigGlobe
@Enchanted Library < magic
floor: telescope
not: cauldronBig witchBroom cauldron witchHat shield mushroom
@Underwater Bedroom < sea
@Cloud Palace < star
floor: unicorn cloudSeat balloons catBed pampas vasePedestal
wall: mirror sunMirror sconce
shelf: tiara crownCushion teddy bunny perfume musicBox jewelryBox
table: teaSet macarons
vanity: tiara crystals
not: bigGlobe telescope bookRow posterPlanet wallPlant plantStand monstera
@Wizard's Study < magic
floor: telescope knight
@Moonlight Observatory < star
floor: magazineRack planetModel
shelf: scrolls hourglass typewriter letters
wall: corkBoard
@Potion Shop < magic
store: displayCase
floor: signBoard crow
isle: show
wall: menuBoard
shelf: herbBox jars honeyPot
counter: cashRegister cauldron
not: mirror
@Crystal Cave < magic
store: consoleTable lowShelf
floor: jellyLamp treasureChest fossil starShard rocks fern
wall: moonPhases
shelf: crystals crystalBall amber goldCoins goblet jewelryBox potions shells lavaLamp necklace tiara
table: crystals goblet
night: crystals crystalBall
not: cauldronBig witchBroom witchHat cauldron books bookStack bookRow openBook bookTower globe compass clock frameTall dreamcatcher bigGlobe magicBook shield
@Candy Castle < shop
store: displayCase lowShelf consoleTable
floor: lollipopTree cottonTree gummyBear cupcakeTower jellyBeans iceCreamTower donutRing candyCanes marshmallowSeat balloons chocolateFountain
isle: tea show
wall: neonStar pennants butterflies mirror sunMirror
shelf: lollipops gumball cookieJar jars donuts cupcakes macarons gCandy gChocolate gBiscuits gCupcake gMacarons gCastleCake chocolateHeart giftBox iceCreams sundae cakeStand heartCake gJelly crownCushion tiara pie pancakes honeyPot gTierCake gDonuts gMuffin gCake gSmoothie musicBox teaSet piggyBank gIceCups
counter: cupcakes macarons lollipops sundae cakeStand donuts gumball
table: cakeStand cupcakes macarons sundae donuts teaSet lollipops heartCake
not: menuBoard signBoard plantBig snakePlant umbrellaStand cashRegister wallPlant
@Ice Palace < royal
store: lowShelf bookcase
floor: penguin polarBear nutcracker starShard sleigh jellyLamp
wall: moonPhases
shelf: crystals crystalBall snowGlobe snowman iceSkates pinecones wishStar starLamp
table: crystals cocoa snowGlobe
mantel: snowGlobe crystals
night: snowGlobe starLamp
vanity: crystals
not: birdCage pampas foldingFan sleigh plantBig
@Dragon's Treasure Room < royal
store: trunk lowShelf bookcase
floor: treasureChest knight cannonballs dinoNest swordRack
isle: poufs
wall: shield
shelf: goldCoins dragonEgg goblet necklace scrolls mapScroll compass magicLamp amber lantern openBook potions runes crystalBall shipBottle binoculars
table: goldCoins goblet jewelryBox dragonEgg scrolls
not: birdCage harp pampas plantBig cannonballs dinoNest perfume orchid flowerVase giftBox photoFrame foldingFan cakeStand
@Rainbow Bakery < bakery
floor: cupcakeTower lollipopTree balloons iceCreamTower
wall: neonStar butterflies pennants
shelf: gCastleCake gJelly gMacarons gTierCake lollipops gCandy
counter: gMacarons
table: sundae
not: baguettes
@Mermaid Grotto < sea

@Princess Dressing Room < fashion
store: dresser
floor: balloons vasePedestal catBed armchair birdCage flowerColumn
wall: butterflies sconce
shelf: tiara crownCushion musicBox teddy bunny diary foldingFan tulips roseBouquet diffuser teaLights snowGlobe bathBombs bottles goblet starLamp
table: tiara jewelryBox
not: suitcase topHat cashRegister
@Luxury Penthouse < living
store: barCart
floor: guitar vasePedestal pampas monstera robotVacuum bench
isle: tea
wall: triptych sunMirror sconce neonStar
shelf: goblet orchid trophy eiffel sculpture
counter: coffeeMachine goblet champagne lemonade
table: champagne orchid
not: scratchPost posterCat birdsWall wallPlant
@Dream Cinema < cinema
floor: ropePosts candelabra balloonCart iceCreamFreezer
wall: frameTall sconce mirror
isle: tea
shelf: popcorn
not: balloonCart iceCreamFreezer plantStand monstera basket birdsWall wallPlant terrarium
@Romantic Paris Apartment < living
store: dresser consoleTable
floor: poodle pampas dressForm bench flowerBucket easel
isle: tea
wall: posterMountain mirror wreath
shelf: eiffel accordion paintSet miniEasel perfume handbag typewriter letters macarons sunHat jewelryBox orchid cakeStand camera
table: croissants macarons openBook eiffel roseBouquet champagne letters
vanity: tiara
not: scratchPost posterCat luckyCat aquarium
@Grand Ballroom < royal
floor: flowerColumn champagneTower ropePosts knight armchair
store: sideboard consoleTable
shelf: roseBouquet
counter: champagneTower champagne
table: champagne cupcakes gTierCake
not: displayCase snowGlobe perfume giftBox
@Royal Bedroom Suite < royal
store: dresser
floor: catBed armchair pouf
wall: butterflies dreamcatcher
shelf: diary bookStack diffuser teddy handbag openBook starLamp
night: starLamp
@Fashion Atelier < fashion
store: dresser
floor: basket easel tripodLamp plantBig snakePlant
wall: corkBoard clock triptych
shelf: sewingMachine fabricRolls spools penCup books paintSet fileBox jars openBook
table: fabricRolls spools sewingMachine
desk: sewingMachine fabricRolls spools deskLamp penCup paintSet openBook laptop
not: suitcase cashRegister
@Spa Palace < bath
floor: bamboo zenGarden waterBasin pampas palm orchid vasePedestal lounger trellis
isle: poufs low
wall: triptych wallFan
shelf: bonsai jars foldingFan books sculpture ancientVase lantern herbBox terrarium musicBox cactus tulips goblet photoFrame bust teapot
table: fruitBowl teapot incense bonsai lemonade candles bathBombs goblet teaSet
@Concert Hall < music
floor: candelabra ropePosts vasePedestal pampas speaker drum bench snakePlant
isle: chairs
wall: tapestry sunMirror wallCandles pennants
shelf: bust books bookStack goblet sculpture bookEnds tableLamp ancientVase orchid lantern camera clapper diary letters
wall: triptych posterPlanet clock plateWall frame
counter: teaSet plates photoFrame
table: champagne goblet flowerVase macarons candles
counter: goblet champagne lemonade
not: drumKit posterPlanet tripodLamp macrame cocoa
@Grand Library < study
floor: telescope vasePedestal candelabra catBed knight harp
isle: tea
wall: tapestry cuckoo
shelf: diary ancientVase shipBottle mapScroll magicBook goblet lantern bookRow bookStack bookEnds sculpture musicBox crystals
table: scrolls lantern globe
not: headphones camera radio cactus puzzleCube calendar fileBox
@Royal Tea Salon < royal
store: sideboard displayCase
floor: flowerColumn armchair pouf
wall: plateWall butterflies
shelf: teapot teaSet cakeStand macarons cupcakes jars cookieJar plates gTierCake gMacarons honeyPot
counter: teapot cupcakes pie cookieJar croissants
table: teapot cupcakes croissants pie honeyPot gTierCake
@Golden Bathhouse < bath
floor: vasePedestal candelabra clayPots palm pampas waterBasin amphora treasureChest
isle: poufs low
wall: tapestry shield
shelf: goblet ancientVase magicLamp jars goldCoins incense lantern
table: goblet fruitBowl lantern teapot
not: treasureChest shield goldCoins
@Dream Nursery Suite < kids
store: ladderShelf consoleTable
floor: hammockChair basket unicorn cloudSeat starLamp2 monstera floorLamp
wall: moonPhases wallPlant mirror
shelf: wishStar gameConsole diary plantSmall candles
not: candles
@Pastry Palace < bakery
floor: cupcakeTower chocolateFountain candelabra weddingCake
wall: mirror sunMirror sconce triptych
shelf: gTierCake gCastleCake gMacarons heartCake chocolateHeart gCandy lollipops cookieJar sundae gJelly teaSet
counter: gTierCake cakeStand honeyPot gMacarons
table: gTierCake heartCake
@Jewel Vault < royal
floor: treasureChest knight ropePosts
isle: show poufs
wall: shield
shelf: goldCoins magicLamp dragonEgg amber mapScroll compass crystalBall hourglass alarmClock scrolls
table: goldCoins jewelryBox necklace tiara
not: birdCage harp pampas plantBig alarmClock foldingFan cakeStand
@Sweet Dreams Penthouse < bedroom
store: bookcase sideboard barCart
floor: hammockChair armchair robotVacuum vasePedestal pampas recordPlayer
isle: poufs tea
wall: moonPhases neonStar records
shelf: recordPlayer wishStar lavaLamp trophy eiffel speaker
counter: coffeeMachine fruitBowl flowerVase champagne candles goblet macarons
table: macarons fruitBowl
not: recordPlayer posterMountain
@Nanou's Dream Mansion < living
store: dresser consoleTable displayCase
floor: catTree catStatue catBowls candelabra vasePedestal harp unicorn fishFountain giantYarn armchair bench birdCage pampas
isle: tea
wall: butterflies tapestry sconce moonPhases dreamcatcher
shelf: tiara crownCushion jewelryBox perfume teddy bunny wishStar crystals eiffel starLamp orchid goblet handbag bust
table: cakeStand cupcakes orchid macarons
not: fishFountain harp
`;

export interface Stock {
  store: Likes;
  floor: Likes;
  play: Likes;
  isle: Likes;
  wall: Likes;
  shelf: Likes;
  counter: Likes;
  table: Likes;
  desk: Likes;
  mantel: Likes;
  night: Likes;
  vanity: Likes;
  basin: Likes;
  piano: Likes;
}
/** kind → how much it belongs here (3 = what the room is about) */
export type Likes = Record<string, number>;
type Part = keyof Stock;

const PARTS: Part[] = ['store', 'floor', 'play', 'isle', 'wall', 'shelf', 'counter', 'table', 'desk', 'mantel', 'night', 'vanity', 'basin', 'piano'];

interface Raw {
  parent?: string;
  parts: Partial<Record<Part | 'not', string[]>>;
}

const RAW: Record<string, Raw> = {};
{
  let cur: Raw | null = null;
  for (const line of LISTS.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    if (t[0] === '=' || t[0] === '@') {
      const [name, parent] = t.split(' < ');
      cur = RAW[name.trim()] = { parent: parent?.trim(), parts: {} };
    } else {
      const at = t.indexOf(':');
      cur!.parts[t.slice(0, at) as Part] = t.slice(at + 1).trim().split(/\s+/);
    }
  }
}

const WEIGHT = [3, 2.1, 1.4];
const cache = new Map<string, Stock>();

/** The full list of a room, everything it inherits included. */
export function roomStock(name: string): Stock {
  let s = cache.get(name);
  if (s) return s;
  s = Object.fromEntries(PARTS.map((p) => [p, {} as Likes])) as unknown as Stock;
  const chain: Raw[] = [];
  for (let r: Raw | undefined = RAW['@' + name]; r; r = r.parent ? RAW['=' + r.parent] : undefined) chain.push(r);
  // what a list rules out goes for itself and everything it inherits
  const not = new Set<string>();
  chain.forEach((r, i) => {
    for (const k of r.parts.not ?? []) not.add(k);
    for (const p of PARTS)
      for (const [n, k] of (r.parts[p] ?? []).entries()) {
        if (not.has(k) || k in s![p]) continue;
        // the first words of a list are the most telling ones
        s![p][k] = WEIGHT[Math.min(i, 2)] - Math.min(0.7, n * 0.03);
      }
  });
  cache.set(name, s);
  return s;
}

export const hasStock = (name: string) => '@' + name in RAW;

const TABLES = new Set(['coffeeTable', 'roundTable', 'sideTable', 'diningTable', 'lowTable']);
const COUNTERS = new Set(['counter', 'sideboard', 'barCart', 'shopCounter']);
const SINGLE_USE: Record<string, Part> = { desk: 'desk', fireplace: 'mantel', nightstand: 'night', vanity: 'vanity', washbasin: 'basin', piano: 'piano' };
/** a display table in a shop shows what the shop sells */
export const isShowTable = (id: string) => id.startsWith('~show');

const SOFT: Likes = { cushion: 3, heartCushion: 2.6, blanket: 2.2, teddy: 1.6, bunny: 1.4 };
const SEAT: Likes = { popcorn: 3, cushion: 2, blanket: 2, heartCushion: 1.6 };
const NOTHING: Likes = {};

/** what may stand on this piece of furniture in this room */
export function goodsFor(stock: Stock, kind: string, id = ''): Likes {
  if (kind === 'cinemaSeat') return SEAT;
  if (kind === 'bed' || kind === 'bigBed' || kind === 'shellBed' || kind === 'sofa' || kind === 'cloudSofa') return SOFT;
  if (kind === 'stove' || kind === 'pouf') return NOTHING;
  if (isShowTable(id)) return stock.shelf;
  const own = SINGLE_USE[kind];
  if (own && Object.keys(stock[own]).length) return stock[own];
  if (TABLES.has(kind)) return stock.table;
  if (COUNTERS.has(kind) && Object.keys(stock.counter).length) return stock.counter;
  return stock.shelf;
}

/** what is always at home on a piece, whatever the room */
export const ALWAYS_ON: Record<string, string[]> = {
  bed: ['pillow', 'cushion', 'heartCushion', 'blanket', 'teddy', 'bunny', 'crownCushion', 'whale', 'dino'],
  sofa: ['cushion', 'heartCushion', 'blanket', 'pillow'],
  dresser: ['tvScreen'],
  consoleTable: ['tvScreen'],
  lowShelf: ['tvScreen'],
  shopCounter: ['cashRegister'],
  stove: ['kettle', 'teapot', 'cookingPot'],
};
for (const k of ['bigBed', 'shellBed']) ALWAYS_ON[k] = ALWAYS_ON.bed;
ALWAYS_ON.cloudSofa = ALWAYS_ON.sofa;

/** the furniture a room is laid out with; everything else has to be on its list */
export const FURNITURE = new Set(
  'bed bigBed shellBed nightstand dresser wardrobe bookcase sofa cloudSofa armchair chair stool pouf zabuton coffeeTable roundTable sideTable diningTable lowTable desk vanity counter sinkCounter stove fridge bathtub toilet washbasin fireplace piano shopCounter displayCase iceCreamFreezer lounger hammockChair throne cinemaSeat fountain bunkLadder shopShelf rugRound rugRect rugStar rugRunner rugCloud rugHeart bathMat'.split(' '),
);
export const WALL_FITTINGS = new Set(['wallShelf', 'boxShelf', 'wallCabinet', 'cinemaScreen']);

/** every kind named in a list (checked by the tests) */
export const listedKinds = () => new Set(Object.values(RAW).flatMap((r) => PARTS.filter((p) => p !== 'isle').flatMap((p) => r.parts[p] ?? [])));
