# Nanou's Dream world

Een gezellige, magische mobiele gamehub als PWA, met de zwarte kat Dudley als
mascotte en zes volledige spellen:

- **Dream Rooms**: pak dozen uit en richt 125 isometrische 3D-plekken in, verdeeld over 5 werelden van 25: kamers, maar ook een vliegend eiland, een valentijnstuin, winkels en een strand. De spullen zweven in bellen rond de kamer en je zoekt zelf, zonder tijdslimiet, waar alles hoort.
- **Dudley Jump**: Dudley stuitert vanzelf van trede naar trede, steeds hoger, door zeven luchtwerelden. Jij stuurt, met je vinger of door je telefoon te kantelen. Eindeloos, met veren, raketten, regenboogvluchten en nachtmerries om op te springen.
- **Dream Wars**: Dudley is de piloot van een vliegtuigje dat vanzelf schiet. Ruim chagrijnige meteoren op, vang powerups, versla de bazen en kijk hoe ver je komt. Eindeloos, en steeds moeilijker.
- **Color Sort**: giet gekleurd glitterzand van buis naar buis tot elke buis één kleur heeft. 250 levels, met 28 schilderijen voor Dudley's galerij.
- **Dream Blocks**: een eindeloos blokkenspel op een zachte quilt. Vul rijen en kolommen, bouw reeksen op en laat Dudley met één pootzwaai ruimte maken. Punten worden trofeeën.
- **Fridge Dreams**: pak de boodschappenmand uit en zet alles passend weg: in een kast in de woonkamer, keukenkastjes, een speelgoedwinkel, een dierenwinkel, marktkramen, ijskarren en af en toe een koelkast. 250 levels.

Alle tekst in het spel is Engels. Alle beelden, 3D-modellen, plaatjes en
geluiden zijn origineel en worden in code gemaakt. Er zijn geen
afbeeldingen of geluiden van anderen gebruikt.

> **Spelen:** https://saiko134.github.io/nanous-dream-world/
>
> Het online leaderboard draait op Supabase. Er staan alleen echte spelers op:
> iedereen die in het spel een naam heeft gekozen. Op dezelfde server staat van
> elke speler een back-up, die je met je droomcode terughaalt.

---

## Snel starten

Nodig: Node.js 22.12 of nieuwer (even versies; getest met 26).

```bash
npm install
npm run dev          # http://localhost:5173
```

De productieversie lokaal bekijken:

```bash
npm run build
npm run preview      # http://localhost:4173
```

| Script | Wat het doet |
| --- | --- |
| `npm run dev` | Dev-server met hot reload |
| `npm run build` | Typecheck + productie-build in `dist/` (incl. service worker) |
| `npm run preview` | Serveert `dist/` lokaal |
| `npm test` | Alle tests (584): levelvalidatie Dream Rooms, regels en levels van alle spellen, save-omzetting, pass, geluid, ranglijstserver |
| `npm run validate` | Alleen de Dream Rooms-levelvalidatie (alle 125 kamers) |
| `npm run icons` | Maakt de PWA-iconen opnieuw uit de 3D-kat (dev-server moet draaien) |
| `npm run screenshots` | QA-run op de productie-build op 4 telefoonformaten (zie onder) |
| `node scripts/bake-pics.mjs all` | Maakt de kant-en-klare plaatjes in `public/pics` opnieuw (dev-server moet draaien). Ook los: `art` (het schilderij van het album), `cats`, `rooms`, `fridges`, `wars`, `jump`, `home`, `album`. `npm test` meldt het als een plaatje verouderd is. |
| `npx vitest run --config tests/tune/vitest.config.ts <naam>` | Afstelhulp: laat automatische spelers levels spelen en schrijft een verslag naar het bestand in `OUT` (`rooms`, `places`, `sizes`, `fridge`, `wars`, `sort`) |

### Ontwikkelhulpmiddelen (alleen in dev)

| Adres | Inhoud |
| --- | --- |
| `#/dev/rooms` | De kamers afgemaakt gerenderd, met aantallen, dozen, reeksdoel en validatiemeldingen. `?w=1` t/m `?w=5` toont één wereld, `?from=10&to=20` een reeks, `big` grotere plaatjes. |
| `#/dev/fridge` | Alle boodschappen op een rij. `?from=0&to=8` toont opgeloste koelkasten met hun aantallen. |
| `#/dev/bake` | Bron van de kant-en-klare plaatjes (gebruikt door `bake-pics.mjs`) |
| `#/dev/icon` | De app-icooncompositie (`?size=512&mask=1`) |
| `#/dev/cat` | Animatietest van de kat |
| `?sandbox` | Speelt met een tijdelijke save in sessionStorage. Je echte voortgang blijft onaangeroerd. |

---

## Wat er in zit

**Hub**
- Bovenbalk met profiel, trophies, munten, leaderboard en instellingen.
- Vanaf Londen 2027 een levend startscherm (`src/scenes/dreamSky.ts`, `dreamToys.ts`, `src/screens/DreamSplash.tsx`): tijdens het laden slaapt Dudley op zijn wolk en loopt de maan vol licht. Daarna wordt hij wakker boven een wolkenzee, met noorderlicht, een sterrenwalvis en de zes spellen in droombellen. Vegen draait de bellen, tikken laat hem door de maan het spel in vliegen. Zonder 3D blijven het logo en de knop gewoon werken.
- Een geanimeerde droomtuin bovenaan (`src/scenes/garden.ts`): Dudley zit in zijn eigen outfit op een fluwelen kussen boven de wolken, tussen bloesembomen, met een kasteel in de verte. Alles reageert op tikken: bomen verliezen blaadjes, de lantaarn gaat uit en aan, het kussen veert, de wolken deinen, het kasteel steekt vuurwerk af, en de blokjes en het vliegtuigje starten een spel. Bij een hoge hoed doet de camera vanzelf een stapje terug.
- De banner van de gratis **Doomsday-pass**: de drie outfits, je tier, hoeveel beloningen er klaarliggen en hoe lang hij nog open is.
- Zes spelkaarten met een geanimeerd voorbeeld, het huidige level (of je beste score), voortgang, een speelknop en een levelkaart. Met de ster op een kaart maak je een spel favoriet; favorieten staan bovenaan.
- Onderbalk met vier tabs: **PLAY**, **HOME**, **LOCKER** en **SHOP**.
- Een updatelog voor spelers ("What's new"). Hij opent één keer na een update en staat ook in de instellingen. Nieuwe versies komen bovenaan in `src/config/updates.ts`.
- Voor telefoons die het niet bijhouden wordt het 3D-beeld vanzelf iets minder scherp in plaats van schokkerig. Wat achter een venster of op een andere tab staat, staat stil.

**Dudley's huis (tab HOME)**
- Zes 3D-kamers naast elkaar: keuken (eten), woonkamer (spelen), badkamer (wassen), slaapkamer (slapen), en later een tuin en een boomhut. Vegen of tikken op een meter brengt je naar de kamer.
- Voeren door een snack naar zijn mond te slepen; wassen met spons, douche en handdoek; spelen met een bol wol, veer, rode stip, dozen, bellen, een muis en je boss-knuffels; instoppen met de gordijnen dicht. Aaien kan altijd, en alles in huis reageert op een tik.
- De meters zakken langzaam en nooit helemaal: Dudley kan niet ziek worden of weglopen. Zijn ze alle vier goed gevuld, dan geven alle spellen 20% extra munten.
- Elk spel levert zijn eigen snack op. Heeft hij ergens trek in, dan zie je op welke spelkaart je die wint.
- Zorgen geeft hartjes. Alle 60 vriendschapslevels geven een cadeau. Vijf dagtaken vullen een dagcadeau, en vijf dagcadeaus een kaart met een bijzondere prijs.
- De feiten staan in `src/config/home.ts`, de regels in `src/core/care.ts`.

**Zelf inrichten (DECORATE)**
- Alles in huis is te verslepen, draaien, vergroten, verkleuren, stapelen en opbergen. Een rondleiding legt het de eerste keer uit.
- Kiezen gaat per soort: knoppen met aantallen boven je spullen, en achter SEE ALL alles wat je hebt, met zoeken en een lijst van wat er in elke kamer staat (`src/home/Cupboard.tsx`). Een tik zet iets neer, of brengt je naar de plek waar het al staat.
- Een meubelwinkel met honderden spullen, elke dag drie aanbiedingen, en televisies en lampen die echt aan en uit gaan. Dudley gebruikt wat er staat: hij zit op stoelen, rent in het wiel en kijkt televisie. De winkel heeft een overzicht van alle afdelingen, een zoekveld en een knop voor wat je nog niet hebt.
- Hoe gezelliger het huis, hoe hoger het huislevel (tot 40), met meubels die nergens te koop zijn. Dudley heeft ook wensen: laat je er een uitkomen, dan krijg je munten.
- De spullen staan in `src/config/furniture.ts`, de regels in `src/core/layout.ts`, het slepen in `src/home/arrange.ts`.

**Bij elkaar op bezoek**
- In Dream Street staan de huizen van andere spelers. Je loopt er door alle kamers, aait hun Dudley en laat een cadeautje achter, elk één keer per dag. In je gastenboek zie je wie er bij jou is geweest.
- Je kunt niets typen: cadeautjes en kaartjes komen uit een vast lijstje. In de straat kun je je eigen deur dichtdoen.
- Zonder server (`?sandbox`) staan er twee voorbeeldhuizen, duidelijk zo genoemd. De regels staan in `src/core/visits.ts` en `supabase/setup.sql`.

**Oud en nieuw**
- Van 15 december tot 10 januari sneeuwt het buiten het raam, van 26 december tot 3 januari is het huis versierd, en op 31 december steek je zelf vuurwerk af. Wie die avond van 2026 speelt, krijgt een feesthoedje dat nooit meer terugkomt.
- Uitproberen: `?sandbox&eve` doet alsof het oudejaarsavond is, `?sandbox&eve=23:59:30` vlak voor middernacht. Alles staat in `src/config/newyear.ts`.

**Gelukswiel en boss-knuffels**
- Eén keer per dag gratis draaien voor munten, snacks of een puzzelstukje. Elk vak is precies zo breed als de kans erop, en elke zevende draai is dubbel (`src/core/wheel.ts`).
- Een verslagen boss in Dream Wars laat soms zijn knuffel achter; hoe vaker je hem verslaat, hoe groter de kans, en de zesde keer zeker. Alle zes samen geven de outfit The Final Boss (`src/core/plush.ts`).

**Doomsday-pass (gratis)**
- 30 tiers met drie outfits (Crimson Hex op 10, Panther Princess op 20, Dr. Dudley op 30), acht accessoires, tien podiumstickers en munten.
- De pass sluit in de nacht van 26 op 27 december 2026 om 00:00 (`PASS.starts` en `PASS.ends`). Een klokje telt af op de banner en in de pass. Daarna is hij dicht: geen energie, geen missies, en wat was verdiend maar niet opgehaald, komt bij het begin van het volgende seizoen vanzelf in de verzameling (`leftBehind`).
- Alle spellen geven energie, en elke dag zijn er drie missies. Er is niets te koop. Alles staat in `src/config/battlepass.ts`.
- **Volgend seizoen: London 2027.** Begint op de seconde dat Doomsday sluit en duurt ruim een maand (27 december 2026 00:00 tot 28 januari 2027 21:00, `src/config/seasons.ts`): 100 tiers met vijf outfits (op 20, 40, 60, 80 en 100), 21 accessoires, 19 stickers, 12 meubels, ogen, kisten en munten. Het spel schakelt vanzelf over. Harry Dudley en Dudley Granger zijn leerlingen van Whiskerwick, een eigen toverschool (`src/cat/outfits/whiskerwick.ts`), met losse spullen van de school in de pass (bril, sjaal, bezem, toverstok, uil) en twee in de winkel (een sterrenhoed en een toverdrankje). Hun ids blijven `barnabyWick` en `juniperQuill` (zo kennen saves en de server ze). De namen zijn een woordgrap; de school, het wapen en de rest zijn eigen ontwerpen, zonder namen of logo's uit bestaande boeken of films.
- Het nieuwe seizoen vast bekijken: `?sandbox&london`. De klok loopt dan vooruit en alle 100 beloningen liggen klaar. Met `&gift` erbij zit het cadeau (alle ontbrekende stukjes) in de eerste kist, met `&moon=60` is de maan al voor 60% vol, en met `&clock=1200` loopt de Big Ben al, met 1200 tandwielen en een paar voorbeeldhelpers. Dit werkt alleen met de tijdelijke save.
- Met de stickers versier je je eigen podiumblok op het leaderboard: slepen, draaien en groter of kleiner maken. Iedereen ziet het resultaat.

**De weg naar 100%: Dudley's maan (vanaf London 2027)**
- Een maan met kattenoren op de voorpagina laat zien hoeveel van het spel je hebt. Alle sterren van Dream Rooms, Color Sort en Fridge Dreams tellen elk voor 20%; Dream Blocks, Dream Wars en Dudley Jump (10.000 trofeeën per spel), vriendschap level 20, huislevel 20 en de wensen met de boss-knuffels elk voor 5%; en 75 verschillende spullen in je verzameling voor 10% (`src/config/moon.ts`, `src/core/moon.ts`).
- Alleen dingen die iedereen altijd kan halen zijn nodig. Spullen uit een pass of schilderij hoeven niet, maar tellen wel mee voor de 75.
- Op 20, 40, 60, 80 en 100% krijg je een rang met een eigen teken, een outfit of accessoire dat nergens anders te krijgen is, een pronkstuk voor zijn huis en munten. Een rang die je hebt gehaald raak je nooit meer kwijt.
- Alles hiervan gaat aan op de seconde dat het seizoen begint (`MOON_ON` in `src/config/seasons.ts`), net als de regel in de update log (`from` in `src/config/updates.ts`).

**Samen de Big Ben wakker maken (27 december 2026 11:00 t/m 6 januari 2027 20:00)**
- Een tijdelijk evenement voor alle spelers samen. De Big Ben slaapt, en alle tandwielen van alle spelers tellen op bij één klok. Een gehaald level is één tandwiel (elk level telt één keer mee, ook een level dat je nog eens speelt), net als 600 punten in Dream Blocks en 15.000 punten in Dream Wars of Dudley Jump.
- Bij elk vol uur slaat de bel en is er een cadeau voor iedereen: munten, kisten, een sticker, tikkende vleugels en twee pronkstukken voor zijn huis. Bij twaalf uur is hij klaarwakker. Wat nog dicht is, blijft liggen tot het einde van London 2027 en wordt daarna vanzelf uitgepakt.
- Op het klokscherm staat iedereen die hielp, met de eigen Dudley, de naam en het aantal tandwielen.
- Er zijn 2500 tandwielen nodig. Afgaand op wat er in december samen werd gespeeld is dat ongeveer een week. Het getal en de dagen staan op de server (`great_clocks`) en zijn daar te veranderen zonder nieuwe versie; zie `supabase/README.md`.
- De regels staan in `src/config/bigben.ts` en `src/core/bigben.ts`, het scherm in `src/screens/Clock.tsx`, de toren in `src/scenes/benTower.ts`. Voor de begindatum is er in het spel niets van te zien.

**Dream Road (eindeloos)**
- Elke energie die je verdient is ook een stap op de weg, ook als de pass vol of voorbij is. Om de paar levels staat er een kist (na het begin elke 300 stappen), en elke vijfde kist is een grote. De weg houdt nooit op en heeft geen klok.
- In de kisten zitten munten (soms een jackpot), meubels voor zijn huis, puzzelstukjes en negen gelukstreffers die nergens anders te krijgen zijn (`LUCKY_ITEMS`). Een grote kist heeft daarnaast een accessoire of podiumsticker die je nog niet had. Eten komt alleen uit het spelen van de spellen.
- De eerste kist is gratis: die staat al klaar bij het begin (`chestCost` in `road.ts`).
- **Album**: één groot schilderij, "Dudley's Big Dream", in 64 puzzelstukjes. Het bestaat uit 8 pagina's (werelden) van elk 8 stukjes, met Dudley slapend in het midden. Een volle pagina geeft altijd een outfit die nergens te koop is. Kies welke pagina je volgt, dan komen er vaker stukjes van die pagina uit de kisten. Zes dubbele ruil je voor een stukje naar keuze. Eén stukje van elke pagina is goud en zeldzaam: dat zit alleen soms in een grote kist of een weekkist, of je ruilt er vijfenveertig dubbele voor (`ODDS`, `SWAP`, `GOLD_SWAP` en `gold` in `road.ts`).
- Het schilderij wordt getekend door `src/art` (modellen uit de meubelbibliotheek, geschilderde landschappen, en daaroverheen olieverfstreken) en als acht plaatjes klaargezet met `node scripts/bake-pics.mjs art`. `src/ui/puzzle.ts` snijdt er in het spel de puzzelstukjes uit, `src/ui/painting.tsx` toont ze.
- Vanaf het Londense seizoen hangt er een tweede schilderij: "Dudley's Wildest Dream", met acht nieuwe pagina's en outfits (`src/art/painting2.ts`, `VOLUMES` in `album.ts`). Het neemt de plaats in van het eerste; er is steeds één schilderij waarvan je stukjes vindt, tot `until` (de klok, even lang als de pass). Volle pagina's waarvan de outfit nog niet is opgehaald blijven klaarstaan, losse stukjes van het oude schilderij verdwijnen. Wie een schilderij afmaakt, krijgt het vanzelf in een gouden lijst voor Dudley's huis (`src/home/paintings.ts`).
- **Cadeau voor één speler**: `select public.give_pieces('naam');` in de SQL Editor. De eerstvolgende kist van die speler bevat dan alle stukjes van het eerste schilderij die nog ontbreken. Elke speler kan het één keer krijgen.
- **Weekkisten**: elke maandag een nieuw doel, met kisten op 600, 1.500 en 3.000 stappen.
- Een kist openen is een show in bedrijven: `src/screens/ChestOpening.tsx` heeft de regie, `src/scenes/chestShow.ts` doet het 3D-werk, `src/ui/fxLayer.ts` de vonken en `src/ui/LootReveal.tsx` de onthulling per prijs. De inhoud staat al na de eerste tik in de save.
- De kist-show speelt vanzelf helemaal af; na de drie tikken staat er een knop om hem over te slaan. Hij loopt op de getekende beelden (`src/core/script.ts`), dus op een traag toestel duurt hij iets langer in plaats van vooruit te lopen, en hij wacht als het scherm uit is. Staat "minder beweging" aan, dan zijn alleen de flitsen en het schudden zachter.
- Iedereen opnieuw laten beginnen: verhoog `ROUND` in `road.ts`. De weg, het album en alles wat eruit kwam gaan dan terug; munten, snacks, de winkel, de pass en alle levels blijven. Ronde 2 begon met versie 1.7.1.
- Alles staat in `src/config/road.ts` en `src/config/album.ts`; de regels staan in `src/core/road.ts`. Welk stukje waar ligt en wat de prijs is, staat in `album.ts`.

**Hints**
- In Dream Rooms, Fridge Dreams en Color Sort koop je voor 250 munten een hint (`HINT_PRICE` in `src/config/rewards.ts`). Je betaalt pas als er echt iets te wijzen valt, en je houdt je sterren.
- Dream Rooms laat de plek van één ding zien, Fridge Dreams ook (en wat er in de weg staat). Color Sort wijst vijf keer schenken aan.
- De eindeloze spellen hebben geen hints: daar valt niets op te lossen.

**Dudley, de kat**
- Een 3D-model op basis van de foto's: zwarte vacht, grote ronde ogen met amberkleurige iris, roze binnenoren, witte snorharen en een gladde, zwiepende staart.
- Veel animaties: knipperen, gapen, spinnen, miauwen, strekken, reacties op tikken en overwinningsdansjes.
- In Dream Rooms wandelt, springt en slaapt de kat in de kamer, zonder de speler in de weg te zitten. In Dream Blocks laadt hij op en veegt hij met zijn poot twee rijen weg. In Fridge Dreams zit hij boven op de koelkast en vult hij aan het eind de laatste gaatjes met visjes. In Dream Wars vliegt hij, in Dudley Jump springt hij, in Color Sort zit hij onder het rek toe te kijken. Je gekozen skin is in elk spel te zien.

**Locker en Shop**
- De Locker heeft drie plekken: **Clothes** (de kleedkamer in 3D, met spiegel en kledingkast, in de kleuren van de outfit), **Podium** (je eigen blok met stickers) en **Gallery** (alles wat je hebt afgemaakt, in gouden lijsten).
- In de kleedkamer laat één rij knoppen zien wat Dudley draagt: outfit, hijzelf (ogen, pupillen, oren en staart), hoofd, gezicht, nek, rug, poten en staart. Een tik op zo'n knop toont alles wat je daarvoor hebt, een tik op een kaart trekt het aan. Onder Looks bewaar je hele outfits (maximaal 12), en de dobbelsteen kiest een verrassing. Zolang er iets nieuws is staat er een knop "Mark all seen" (`src/ui/SeenAll.tsx`): één tik haalt alle NEW-strikjes en het getal op de knop LOCKER weg, zonder iets aan te trekken.
- 35 skins (Common tot en met Mythic) en 103 accessoires. Elk accessoire heeft een eigen plaatje. Ogen, oren en staarten staan in `src/config/style.ts`. De Locker toont alleen wat van jou is; "My collection" laat zien hoe ver je bent en waar je de rest vindt.
- De shop verandert elke dag om middernacht (`src/config/shop.ts`): zeven dingen om te dragen, drie voor hemzelf, een set, en een ster van de dag met 30% korting. Eén ding kun je laten bewaren. Hele outfits zijn nergens te koop, op twee na:
- **Dudley Romanoff Bundle** (2.9.0, `WIDOW_SET` in `src/config/cosmetics.ts`, `OFFERS` in `src/config/shop.ts`): het Black Widow-pak (`src/cat/outfits/widow.ts`) met vijf losse dingen (rood haar, pijlketting, twee knuppels, Widow's Bites, een spinnetje voor zijn staart). Een week lang bovenaan de shop voor 10.000 in plaats van 15.000, tot 6 januari 2027 20:00 (Amsterdam). Vanaf de dag erna (`backDay`) komen de vijf dingen los met de gewone rotatie langs, en is de hele bundel af en toe de set van de dag voor 15.000. Wie al iets ervan heeft, betaalt naar verhouding minder. De server controleert de prijs niet; `buy()` wel.
- **Peter Purrker Bundle** (2.10.0, `SPIDER_SET`, `SPIDER_DAY` in `src/config/shop.ts`): het Spider-Man-pak (`src/cat/outfits/spider.ts`, naar het pak uit Brand New Day: rood met zwart reliëf-web, blauwe zijkanten, lage riem, een slanke spin op de borst en een grote op de rug) met vijf losse dingen: Spidey Mask, Web-Shooters, Spider-Sense, Iron Legs en een Spider-Drone. Geen eigen week en geen korting: vanaf 1 januari 2027 komen de vijf dingen gewoon met de rotatie langs, eerst elke dag één nieuwe en nooit meer dan twee op een dag, en is de hele bundel (met het pak, dat alleen zo te krijgen is) af en toe de set van de dag voor 15.000. De volgorde van de stapels (seed) en de draai van de sets zijn zo gekozen dat er bij de wissel op 1 en 7 januari niets dubbel staat; wie `SPIDER_DAY` verzet, moet die opnieuw kiezen (de tests in `tests/shop.test.ts` vangen dat). Vast bekijken: `?sandbox&london&spiderday` (1 januari) of `&spiderday=3` (de dag dat de hele bundel de set van de dag is); `?sandbox&afterweek` toont de shop na de week van Black Widow.
- Alleen te kopen met munten die je in het spel verdient. Er zijn geen echte betalingen, geen advertenties en geen microtransacties.
- Na elk level springen er draaiende muntjes uit de munt-teller op het resultaatscherm.

**Dream Rooms**
- 5 werelden met 25 kamers elk, samen 125. Het aantal objecten per wereld loopt op:

  | Wereld | Objecten |
  | --- | --- |
  | 1 | 26–37 |
  | 2 | 38–56 |
  | 3 | 44–86 |
  | 4 | 52–116 |
  | 5 | 71–145 |

- **Vernieuwd vanaf London 2027** (`DREAM` in `src/games/dreamrooms/dream.ts`, tegelijk met het seizoen; daarvoor blijft alles zoals het was):
  - De kamer slaapt in het donker, elke kamer in een eigen kleur. Alles wat je neerzet maakt een stuk wakker in volle kleur, lampen het verst (`wake.ts`, en `wake` in `src/three/softMaterial.ts`). De lucht gaat mee van nacht via zonsopgang naar dag, en Dudley draagt zijn eigen lichtkring.
  - Eén tik op de doos is genoeg: zodra er iets op zijn plek staat, vliegt het volgende eruit, en de volgende doos gaat vanzelf open.
  - Dudley's magie: alles op de goede plek vult zijn poot. Is die vol, dan vliegen er 5 tot 12 dingen vanzelf naar huis. De eerste keer gaat snel, daarna duurt het iets langer. Ongeveer de helft van elke kamer blijft handwerk.
  - Soms droomt Dudley van iets dat rondzweeft. Zet je dat neer, dan vult zijn poot extra snel. In elke tweede doos zit een cadeau om uit te pakken.
  - Elk ding doet iets als het landt of als je erop tikt: 19 soorten (`acts.ts`), van lampen die aangaan tot een piano die speelt.
  - Hoe dichter bij de goede plek, hoe meer het fonkelt. Net ernaast loslaten is ook goed.
- 44 van de 125 levels zijn geen kamer maar een plek buiten of een winkel (`src/games/dreamrooms/places`), met hun eigen vorm, water, paden en decor.

- Er zijn ruim 300 soorten spullen. In één kamer kom je bijna alles maar één keer tegen (hooguit drie keer hetzelfde, zoals stoelen aan een tafel).

- Tik op de doos: de spullen vliegen eruit en zweven in bellen rond de kamer. Sleep elk ding naar de plek waar het hoort. Uitzoeken waar alles hoort is de puzzel, en een drop op de verkeerde plek telt als misser. Er wordt niets voorgezegd, tenzij je een hint koopt.
- Neerzetten voelt goed: een ring loopt over de vloer en het ding licht kort op. Elk geplaatst ding speelt de volgende noot van een melodie. Snelle reeksen geven combowoorden en een tweede stem. Is een groep af, bijvoorbeeld een boekenkast met alles erop, dan springt die groep op ("Bookcase styled!"). Halverwege en vlak voor het einde volgt een mijlpaal, de kamer wordt warmer verlicht naarmate hij voller raakt, en aan het eind valt er confetti.
- Tijdens het slepen slingert het ding mee met je vinger en laat het een spoortje glitters achter. Op de juiste plek klikt het vast met een tikje.
- De 25 oorspronkelijke kamers zijn met de hand ingedeeld. De 100 nieuwe komen uit een kamergenerator die met logische meubelgroepen werkt: een bed met nachtkastjes, een keukenblok, een eettafel met stoelen, een bank tegenover de tv. De generator houdt deuren, ramen en looproutes vrij. Daarna vult een tweede stap elke kamer aan met spullen die bij het thema passen: planken, kleedjes, wanddecoratie en van alles op kasten en tafels. Voor elke soort plek staat vast welke spullen er wel en niet horen: geen appelton in een woonkamer. Alle 125 levels halen de validator.
- **Dream streak**: er is geen klok. Een balkje bovenin telt hoeveel dingen je achter elkaar goed neerzet. Haal je het doel van de kamer, dan heb je de tweede uitdaging binnen, ook als je daarna nog een misser maakt.
- Verder: pinch-zoom, pauze en automatisch opslaan. Na afloop volgt een afrondingsmoment en kun je de kamer rustig bekijken.

**Dudley Jump**
- Het klassieke springspel: hij stuitert vanzelf, jij stuurt naar links en rechts, en de zijkanten van het scherm lopen in elkaar over. Tik om een ster naar een nachtmerrie te gooien.
- Zeven werelden, elk met een eigen bestemming waar je naartoe klimt (van de Clock Tower tot de Golden Cat Temple), eigen treden, eilanden, weer en muziek. Na de laatste begint het opnieuw, een tikje lastiger.
- **Purrfect**: midden op een trede landen telt meer, en een reeks vermenigvuldigt de punten tot vijf keer. Sterren vullen de droommeter; vol is een Rainbow Rush, waarin niets hem kan tegenhouden.
- Treden die bewegen, kruimelen, knappen, knipperen, zweven of hem omhoog dragen; veren, trampolines, ballonnen, raketten, een magneet, konijnensloffen en een schild. Een wolkje vangt hem één keer op als hij valt.
- Er is altijd een trede binnen bereik: de generator (`src/games/dudleyjump/world.ts`) wordt daarop getest, en automatische spelers laten zien hoe ver een kind en een geoefende speler komen.
- Vlaggetjes langs de weg laten zien hoe hoog jij en de andere spelers van het leaderboard kwamen.

**Dream Blocks**
- Een quilt van 8 × 8 vakjes en steeds drie stukken. Leg ze waar je wilt; een volle rij of kolom lost op in dromenstof. Er is geen klok en geen laatste level.
- Kort na elkaar lijnen maken geeft een reeks die de punten vermenigvuldigt. Met een lege quilt verdien je een bonus.
- De kat vult zijn droommeter met elk opgelost blokje, en sneller met visjes. Is de meter vol, dan veegt hij met één pootzwaai de twee volste rijen weg.
- Bij elke mijlpaal verandert de lucht: van schemering, via sterren, noorderlicht en maanlicht, naar zonsopgang.
- De punten van al je rondes samen worden trofeeën: 17 punten is één trofee, tot een maximum van 10.000 (5.000 tot London 2027 begon).

**Dream Wars**
- Slepen is vliegen; schieten gaat vanzelf. Meteoren, kometen, bolletjes wol, ufo's en andere dromers hebben elk hun eigen gedrag, en na elke drie golven komt een baas. Het wordt steeds drukker en sneller.
- Er zijn zes bazen, elke vlucht in een andere volgorde: je ziet ze alle zes voordat er een terugkomt. Elke baas is opgebouwd uit losse, bewegende delen en heeft drie eigen aanvallen (met een waarschuwing vooraf), een eigen stem en een woedeaanval als het slecht met hem gaat. De plaatjes van de volgende baas worden opgehaald terwijl je nog vliegt.
- Powerups veranderen het schot, geven een schild, een magneet of kleine helpers. Sterrenstof laadt de MEOW op: één grote schreeuw die het scherm schoonveegt.
- Een reeks zonder geraakt te worden vermenigvuldigt de punten. De punten van alle vluchten samen worden trofeeën, tot hetzelfde maximum van 10.000.
- Alles wat vliegt is vooraf getekend en gaat in één keer naar het scherm, zodat het ook vol en op tragere telefoons vloeiend blijft.

**Color Sort**
- 250 levels in tien werelden, elk met eigen buizen en vulling. Tik op een buis en dan waar het heen moet, of sleep. Het bovenste stuk van één kleur giet in één keer over.
- Onderweg komen er buizen bij met iets bijzonders, zoals lagen die pas zichtbaar worden als ze bovenop liggen en buizen voor één kleur.
- Het wordt moeilijker tot ongeveer level 60. Daarna blijft het even zwaar en zorgt afwisseling voor het plezier: elke wereld heeft een nieuwe vulling (glitter, snoep, limonade, donuts, wol, lantaarnlicht, juwelen), en de levels wisselen tussen gewoon, wensen van Dudley (maak de kleur die hij vraagt en krijg munten), zijn mengbeker (alle kleuren op elkaar), kleine, hoge en reuzenbuizen, en schilderijen. Een automatische speler bewaakt dat het vlak blijft.
- In een schilderij-level kleurt elke volle buis een deel van een tekening in. De 28 schilderijen hangen in Dudley's galerij (het penseel boven de levels), met munten voor elke volle zaal.
- Van elk level is vooraf bewezen dat het kan. Loopt het vast, dan zegt het spel dat; terugnemen kan altijd, en één keer per level mag er een lege buis bij. Omdat die buis een ster kost, vraagt het spel eerst of je het zeker weet.

**Fridge Dreams**
- 250 levels met 295 soorten zelfgemaakte 3D-spullen: boodschappen, speelgoed, boeken, kleding, planten, pannen en meer. Lange, platte, hoge en hoekige vormen. Er zijn vijftien soorten plekken om te vullen: woonkamerkast, keukenkastjes, badkamerkast, speelgoedwinkel, boetiek, dierenwinkel, tuinwinkel, voorraadkast, marktkraam, bakkerij, ijskar, picknickmand, broodtrommel, drankkoeler en koelkast. Hoogstens een op de zes levels is een koelkast.
- De eerste levels beginnen rustig met 7 tot 10 boodschappen en het loopt op tot 27.
- Sleep de boodschappen uit de mand naar een plank. Er moet iets onder staan en je mag stapelen. Dozen en pakken met een draaisymbool zet je met een tik rechtop of plat.
- Het vriesvak (alleen diepvries), de groentela (alleen groente en fruit; elders een mand of krat voor zachte spullen of planten), deurvakken en tussenschotten komen er stap voor stap bij. Een automatische speler bewaakt hoe moeilijk het is: in de eerste wereld lukt slordig stapelen vaak nog, vanaf de vierde bijna nooit.
- Alles klikt vast: pakken schuiven één voor één naar achteren, volle planken lichten op, en aan het eind vult de kat de laatste gaatjes met visjes en vallen de deuren dicht.
- Tot level 100 wordt het steeds een beetje moeilijker. Daarna niet meer: de levels wisselen, maar geen wereld is moeilijker dan de vierde (`progress` in `src/games/fridgedreams/levels.ts`).
- In 50 levels ligt er een **briefje van Dudley** met een opdracht: twee dingen naast elkaar, alles op zijn gouden plank, een toren, niets erbovenop, drie dingen apart, of zijn kussen vrijhouden voor een dutje. Hij leest het voor voordat je begint en het blijft naast hem hangen. Alles waar het over gaat heeft een ster, en je ziet tijdens het slepen al of een plek goed of fout is. Zit alles erin maar klopt het briefje niet, dan vraagt hij eerst of je nog iets wilt verplaatsen. Lukt het, dan krijg je een ster en 60 munten; op de koelkastdeur boven de levels hangen al je briefjes, met cadeaus bij 3 tot 50 sterren. Automatische spelers hebben de opdrachten gekozen: te doen als je eraan denkt, en bijna nooit vanzelf goed (`tests/tune/notes.tune.ts`).
- Er is geen tijdslimiet. Terugpakken, verplaatsen en ongedaan maken kan altijd, dus vastlopen kan niet.

**Voortgang en oude saves**
- Een save uit de versie met 5 levels per wereld wordt automatisch omgezet. Afgemaakte levels, trophies, het opgehangen kunstwerk en de profielachtergrond blijven bewaard en staan op de juiste plek in de grotere werelden. Afgemaakte levels blijven altijd speelbaar.
- **Alles halen (100%)**: elk level heeft drie sterren (halen en twee uitdagingen); in Color Sort tellen ook de wensen en de schilderijen mee, in Fridge Dreams de 50 briefjes van Dudley. Een gouden level is helemaal af, een zilveren mist nog iets, en onder MISSED staat per wereld wat dat is (`src/core/goals.ts`).
- De levelkaart toont per wereld een balk met een vakje per level en een stippelpad dat goud kleurt waar je al geweest bent. Je eigen kat zit op het level waar je verder speelt. Elke levelnaam staat op een zacht pilletje, zodat hij op elke wereldkleur leesbaar is. Het laatste level van elke wereld draagt een kroontje. De wereld waarin je speelt staat open; de andere klap je open met een tik.
- In het pauzemenu laat een klein schuifje per tegel zien of muziek, geluid en trillen aan of uit staan.
- Speel je het laatste level van een wereld voor het eerst uit, dan meldt het resultaatscherm met een glanzende banner in de kleuren van de volgende wereld dat die nu open is.
- Tik je op een level, dan zie je de doelen. Een kamer blijft een verrassing tot je hem hebt afgemaakt.
- De Gallery (Locker en profiel) toont alles wat je hebt afgemaakt; op het profiel zie je ook de volgende levels. Het profiel toont alle skins en accessoires op een rij, met een slotje op wat je nog niet hebt.

**Gedeelde collectie**
- Een afgemaakte kamer kan je profielachtergrond worden.

**Beloningen**
- Per level: 30 trophies voor afmaken, plus 5 per uitdaging. Dat is maximaal 40 per level: 5.000 voor Dream Rooms en 10.000 voor Color Sort en Fridge Dreams.
- De uitdagingen zijn "geen missers" en "Dream streak" (Dream Rooms), "zonder terugnemen of extra buis" en "binnen het aantal zetten" (Color Sort), en "weinig verplaatsen" en "binnen de partijd" (Fridge Dreams).
- Per level telt alleen je beste resultaat. In Dream Blocks (17 punten per trofee), Dream Wars (350) en Dudley Jump (295) tellen alle punten mee: ongeveer 18, 26 en 28 trofeeën per minuut (`POINTS_PER_TROPHY` in `src/config/rewards.ts`), met een maximum van 10.000 per spel.

- Wat je in de pass verdient, ligt als cadeautje klaar op de voorpagina, in de Locker en na een level. Alles telt mee voor je verzameling: op tien momenten, van 3 tot alle 72 spullen, krijg je extra munten.
- Wat er in de grote kisten van de Dream Road zit, blijft geheim tot je ze opent. Na drie tikken op een kist kun je de show overslaan.

**Leaderboard**
- Podium, een filter per spel en je eigen positie.
- Tik op een speler voor het hele profiel: Dudley in hun outfit, trofeeën per spel, verzameling en statistieken.
- De lijst **All** en die van de levelspellen tellen trofeeën. Bij Dream Blocks, Dream Wars en Dudley Jump gaat het om de highscore: de beste losse run.
- Geen verzonnen spelers. Je ziet iedereen die in het spel een naam heeft gekozen. In een versie zonder online ranglijst (zoals `npm run dev` zonder `.env.local`) zie je alleen jezelf.

**Back-up van je voortgang (droomcode)**
- Alles wordt vanzelf bewaard op de server: acht seconden na een verandering, hooguit één keer per minuut, en altijd als je het spel wegveegt.
- Elke droom heeft een eigen code van twaalf tekens (Settings → Dream code). Daarmee haal je alles terug op een nieuwe telefoon: levels, munten, outfits, het schilderij en Dudley's huis. De code kun je kopiëren of als plaatje bewaren.
- Een droom is op één toestel tegelijk wakker. Speelde je ergens anders verder, dan vraagt het spel dat bij het openen. Speelde je op allebei, dan kies je zelf welke je houdt.
- Op het leaderboard blijf je dezelfde speler, ook op een ander toestel.
- De server bewaart alleen een vingerafdruk van de code (SHA-256), niemand kan back-ups opvragen zonder code, en na twintig foute codes moet je een uur wachten.
- Opnieuw beginnen haalt je van het leaderboard. Met de oude code komt alles terug.
- Uitproberen zonder server: open het spel met `?sandbox` in twee tabbladen. Elk tabblad doet dan alsof het een eigen telefoon is.

**Audio**
- Muziek en geluidseffecten worden live gemaakt met Web Audio. Er is eigen muziek voor de hub, voor elke wereld van de drie levelspellen en voor elke fase van Dream Blocks.
- Op de iPhone loopt een stil mediaspoor mee, zodat het spel ook in de stille stand te horen hoort te zijn. In de instellingen zit een geluidstest ("Sound check") die laat zien wat de telefoon meldt.

**PWA**
- Manifest, iconen (ook maskable en Apple touch icon) en een service worker die alles vooraf cachet. Na het eerste bezoek is het spel volledig offline speelbaar.
- **Eerst bijwerken, dan spelen**: staat er een nieuwere versie online, dan start er geen spel meer tot het toestel is bijgewerkt (`src/pwa/update.ts`, `src/screens/UpdateGate.tsx`). Een level dat al bezig is mag af. De build schrijft `version.json`; het spel kijkt daar bij het openen, bij terugkomst, bij elk nieuw spel en elke tien minuten. Zonder internet speel je gewoon door, en lukt bijwerken twee keer niet, dan mag je tien minuten verder spelen.
- Werkt vanuit een submap, dus geschikt voor GitHub Pages.

**Toegankelijkheid**
- Kleurensymbolen, aparte schakelaars voor muziek, geluid en trillen, en ondersteuning voor `prefers-reduced-motion`.

---

## Getest

- **Typecheck**: `tsc --noEmit` zonder fouten.
- **Unit- en leveltests**: 584 geslaagd.
  - Dream Rooms, vernieuwd (11): in elke kamer cadeaus, magie die ongeveer de helft aan jou overlaat, licht dat aan het eind bijna overal is, en een eigen gedrag voor elk ding.
  - Dream Rooms: alle 125 kamers zonder validatiefouten, unieke namen, oplopende drukte per wereld, minstens twee keer zo vol als in 1.1.0, bijna geen dubbele spullen, dozen en ouder/kind-volgorde, en een generator die steeds dezelfde kamers maakt.
  - Animaties: een tijdstap onder nul gooit niets in de war.
  - Dudley Jump (16): de regels, een weg omhoog die altijd te doen is, en automatische spelers van een kind tot een kampioen.
  - Dream Blocks (9): de regels, een automatische speler die laat zien hoe punten en trofeeën zich verhouden, en opslaan en hervatten.
  - Fridge Dreams: de regels, alle 250 levels met een bewezen oplossing die stap voor stap is nagespeeld, een andere inhoud in elk level, en twee automatische spelers die de moeilijkheid bewaken.
  - Dream Wars: de regels, en een automatische piloot die laat zien hoe ver je komt en hoe punten en trofeeën zich verhouden.
  - Color Sort (18): de regels, en alle 250 levels uitgespeeld door de oplosser.
  - Dudley's huis (17): de meters, het slapen, snacks, vriendschap, dagtaken, de stempelkaart en alle meubels.
  - Save-omzetting (4) en het starten van het geluid (1).
  - De back-up (20): de code, de regels op de server, twee toestellen, geen internet, opnieuw beginnen, en een oude of nieuwere versie van het spel.
  - De Big Ben (19): de regels, de cadeaus, de lijst met helpers, en het databasescript: iedereen draait aan dezelfde klok, niemand kan meer tandwielen insturen dan er te spelen zijn, en voor het begin telt er niets.
  - De ranglijstserver: het databasescript draait in een lokale Postgres en houdt onmogelijke scores, foute namen en directe schrijfacties tegen.
- **Productie-QA** (`scripts/screenshots.mjs`):
  - Serveert `dist/` onder `/nanous-dream-world/`, zoals GitHub Pages dat doet.
  - Doorloopt per formaat de onboarding, hub, Dudley's huis (voeren, spelen, wassen, inrichten, slapen), Locker, Shop, leaderboard, levelkaarten en alle zes de spellen.
  - Getest op **375×667, 390×844, 393×852 en 430×932**.
  - Verzamelt console-fouten en controleert of de app offline opnieuw opent.
  - Screenshots staan in `screenshots/`, het verslag in `screenshots/report.json`.

---

## Bekende beperkingen

1. **Alleen in Chromium getest.** Tests en screenshots draaiden in Edge (headless) en in de ingebouwde browser op een pc. Ze zijn nog niet gedaan op een echte iPhone of Android-telefoon, en niet in Safari/WebKit.
2. **Trillen werkt niet op iOS.** iOS Safari ondersteunt de Vibration API niet. Daar valt trillen stil weg, op Android werkt het wel. Op een echt toestel is dit niet getest.
3. **Zonder droomcode geen herstel.** Er is geen e-mail of wachtwoord. Wie zijn browsergegevens wist en de code nergens heeft bewaard, begint opnieuw.
4. **Er zijn twee seizoenen.** Na London 2027 (tot 28 januari 2027) is er nog geen volgende pass.
5. **Begonnen levels van vóór 1.5.0 starten opnieuw** als de kamer of koelkast is veranderd. De inhoud is anders, dus een half afgemaakt level begint opnieuw. Wat al af was, blijft af.
6. **Eén toestel tegelijk.** De voortgang van twee toestellen wordt niet samengevoegd: je gaat verder met de een of de ander. In een versie zonder server is er geen back-up en staat alles alleen in de browser.
7. **Scorecontrole heeft grenzen.** De online variant weigert onmogelijke scores, maar een vastberaden speler kan nog steeds aannemelijke resultaten vervalsen. Dat geldt voor elk spel dat in de browser draait.
8. **Lettertypen bevatten alleen Latijnse tekens.** Namen in andere schriften vallen terug op het systeemlettertype.
9. **Prestaties op oudere toestellen zijn onbekend.** Gemeten op een pc met een 6× vertraagde processor halen alle spellen 56 tot 60 beelden per seconde, ook de volste kamer. Een echte telefoon is niet gemeten. Three.js en de leveldata maken de eerste download ongeveer 430 kB (gzip) aan JavaScript. De render-resolutie is begrensd op 2×.
10. **Kleine juwelen op grote plaatjes.** Bij de meesterwerken (tot 1.450 juwelen) zijn de juwelen op kleine telefoons klein. Met knijpen zoom je in.
11. **Synthetische geluiden.** Alle geluiden, ook het miauwen, zijn gesynthetiseerd. Er zijn geen opnames gebruikt.

---

## Publiceren op GitHub Pages

Het spel staat op https://saiko134.github.io/nanous-dream-world/.

**Een update publiceren gebeurt alleen na expliciete goedkeuring van de eigenaar.**
Daarom start `.github/workflows/deploy.yml` alleen met de hand: code uploaden
publiceert nooit vanzelf een nieuwe versie.

1. Upload de code: `git push`.
2. Ga op GitHub naar **Actions → Publish to GitHub Pages → Run workflow**.
3. GitHub draait eerst alle tests en bouwt daarna het spel. Gaat er iets mis, dan blijft de oude versie online staan.
4. Controleer de live versie:
   - openen op een telefoon;
   - "Zet op beginscherm" of "App installeren";
   - de app één keer openen, de vliegtuigmodus aanzetten en opnieuw openen (offline test).

Eenmalig ingesteld: **Settings → Pages → Source: GitHub Actions**. De build
gebruikt relatieve paden (`base: './'`), dus de submap werkt zonder extra
instellingen. `.gitignore` houdt `node_modules/`, `dist/`, `.env.local`,
`screenshots/` en lokale hulpmappen buiten de repo.

Het adres en de openbare sleutel van het online leaderboard staan in
`.github/workflows/deploy.yml`. Uitleg staat in `supabase/README.md`.

---

## Projectstructuur

```
src/
  app/          navigatie (overlays, game-sessies)
  cat/          3D-kat: rig, animaties, portretten, CatStage
  config/       spellen, werelden, cosmetica, beloningen, battle pass
  core/         save (Zustand), regels van het zorgen, audio (Web Audio), feedback, util
  games/
    dreamrooms/ engine, scène, 3D-objecten, validator
      levels/   25 handgemaakte kamers + kamergenerator (modules, 100 recepten)
    dudleyjump/ regels, zeven werelden, 3D-modellen voor de plaatjes, engine, scherm
    dreamblocks/ regels, tekenwerk van de blokjes, engine, scherm
    fridgedreams/ regels, 250 levels, 3D-spullen, kasten en winkels, engine, scherm
    shared/     HUD, pauze en resultaten
  home/         Dudley's huis: kamers, voeren, wassen, spelen, slapen, inrichten
  screens/      hub, tabs, levelkaart, galerie, leaderboard, profiel, instellingen
  services/     leaderboard (alleen jezelf / online via Supabase) en de back-up
  three/        gedeelde WebGL-stage en de modelbouwer
  pwa/          service worker-template en registratie
  dev/          ontwikkelhulpmiddelen (niet in de game-UI)
public/         manifest + iconen
supabase/       databasescript en README van het online leaderboard en de back-ups
scripts/        iconen maken, QA-screenshots
tests/          level-, spelregel-, save-, geluids- en ranglijsttests
```

---

## Bronnen en inspiratie

Ik heb deze bronnen alleen gebruikt om de spelmechaniek van het genre te
begrijpen. Er zijn geen beelden, namen, levels of andere materialen uit
overgenomen.

- Doodle Jump en andere springspellen: algemene spelregels van het genre
- Block Blast en andere blokkenpuzzels: algemene spelregels van het genre
- Fill the Fridge en Fill the Fridge-achtige inpakspellen: spelgids op gamezebo.com, App Store-beschrijvingen en recensies
- Dreamy Room (App Store, id6742221896)
- Dream Unpacking (BlueStacks, com.abi.dream.unpacking)
- Clash Royale-hoofdmenu (aangeleverde screenshot): alleen als referentie voor hiërarchie, knoppen, onderbalk en beloningsmomenten.

Lettertypen: Baloo 2 en Grand Hotel (SIL Open Font License), via `@fontsource`.
