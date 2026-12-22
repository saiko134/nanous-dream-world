# Nanou's Dream world

Een gezellige, magische mobiele gamehub als PWA, met een zwarte kat als
mascotte en vier volledige spellen:

- **Dream Rooms**: pak dozen uit en richt 125 isometrische 3D-kamers in, verdeeld over 5 werelden van 25. De spullen zweven in bellen rond de kamer en je zoekt zelf, zonder hints en binnen de tijd, waar alles hoort.
- **Jewel Dreams**: 125 juwelenplaatjes die al helemaal gevuld zijn, maar waarvan de juwelen in groepjes op de verkeerde plek liggen. Pak een groepje op, leg het waar jij wilt en gebruik de opslagbalk als tijdelijke plek. Het spel eindigt met vijf reusachtige meesterwerken.
- **Dream Blocks**: een eindeloos blokkenspel op een zachte quilt. Vul rijen en kolommen, bouw reeksen op en laat de kat met één pootzwaai ruimte maken. Punten worden trofeeën.
- **Fridge Dreams**: pak de boodschappenmand uit en zet alles passend in de koelkast, in 125 levels die steeds voller en lastiger worden.

Alle tekst in het spel is Engels. Alle beelden, 3D-modellen, plaatjes en
geluiden zijn origineel en worden in code gemaakt. Er zijn geen
afbeeldingen of geluiden van anderen gebruikt.

> **Status:** de broncode staat op GitHub. Het spel zelf is nog niet als
> website gepubliceerd. Het online leaderboard is voorbereid, maar staat uit.

---

## Snel starten

Nodig: Node.js 20 of nieuwer.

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
| `npm test` | Alle tests (170): levelvalidatie Dream Rooms, regels en levels van Jewel Dreams, Dream Blocks en Fridge Dreams, save-omzetting, serverfeiten |
| `npm run validate` | Alleen de Dream Rooms-levelvalidatie (alle 125 kamers) |
| `npm run icons` | Maakt de PWA-iconen opnieuw uit de 3D-kat (dev-server moet draaien) |
| `npm run screenshots` | QA-run op de productie-build op 4 telefoonformaten (zie onder) |

### Ontwikkelhulpmiddelen (alleen in dev)

| Adres | Inhoud |
| --- | --- |
| `#/dev/rooms` | De kamers afgemaakt gerenderd, met aantallen, dozen, partijd en validatiemeldingen. `?w=1` t/m `?w=5` toont één wereld, `?from=10&to=20` een reeks, `big` grotere plaatjes. |
| `#/dev/jewels` | De juwelenplaatjes af, met formaat, kleuren en losse juwelen. `?w=1` t/m `?w=5` per wereld, `big` groter. |
| `#/dev/fridge` | Alle boodschappen op een rij. `?from=0&to=8` toont opgeloste koelkasten met hun aantallen. |
| `#/dev/icon` | De app-icooncompositie (`?size=512&mask=1`) |
| `#/dev/cat` | Animatietest van de kat |
| `?sandbox` | Speelt met een tijdelijke save in sessionStorage. Je echte voortgang blijft onaangeroerd. |

---

## Wat er in zit

**Hub**
- Bovenbalk met profiel, trophies, munten, leaderboard en instellingen.
- Een geanimeerd zwevend eiland met de kat, met twee vlinders die eromheen fladderen. Op het eiland staat voor elk spel iets om aan te tikken: twee poorten, een stapel quiltblokjes en een mini-koelkast.
- Een Starlight Pass-teaser ("Coming soon"): een geheimzinnig silhouet voor een volle maan.
- Vier spelkaarten met een geanimeerd voorbeeld, het huidige level (of je beste score), voortgang, een speelknop en een levelkaart.
- Onderbalk met precies drie tabs: **PLAY**, **LOCKER** en **SHOP**.

**De kat**
- Een 3D-model op basis van de foto's: zwarte vacht, grote ronde ogen met amberkleurige iris, roze binnenoren, witte snorharen en een gladde, zwiepende staart.
- Veel animaties: knipperen, gapen, spinnen, miauwen, strekken, reacties op tikken en overwinningsdansjes.
- In Dream Rooms wandelt, springt en slaapt de kat in de kamer, zonder de speler in de weg te zitten. In Jewel Dreams zit hij op een kussentje naast het bord. In Dream Blocks laadt hij op en veegt hij met zijn poot twee rijen weg. In Fridge Dreams zit hij boven op de koelkast en vult hij aan het eind de laatste gaatjes met visjes. Je gekozen skin is in elk spel te zien.

**Locker en Shop**
- 7 skins (Common tot en met Mythic) en 6 accessoires, onder meer een bloemenkrans die om de kop van de kat ligt, een fluwelen strik en engelenvleugels die naast het lijf uitsteken.
- Alleen te kopen met munten die je in het spel verdient. Er zijn geen echte betalingen, geen advertenties en geen microtransacties.
- Na elk level springen er draaiende muntjes uit de munt-teller op het resultaatscherm.

**Dream Rooms**
- 5 werelden met 25 kamers elk, samen 125. Het aantal objecten per wereld loopt op:

  | Wereld | Objecten |
  | --- | --- |
  | 1 | 12–15 |
  | 2 | 19–25 |
  | 3 | 29–39 |
  | 4 | 45–60 |
  | 5 | 61–79 |

- Tik op de doos: de spullen vliegen eruit en zweven in bellen rond de kamer. Sleep elk ding naar de plek waar het hoort. Er zijn **geen hints**: uitzoeken waar alles hoort is de puzzel, en een drop op de verkeerde plek telt als misser.
- Neerzetten voelt goed: een ring loopt over de vloer en het ding licht kort op. Elk geplaatst ding speelt de volgende noot van een melodie. Snelle reeksen geven combowoorden en een tweede stem. Is een groep af, bijvoorbeeld een boekenkast met alles erop, dan springt die groep op ("Bookcase styled!"). Halverwege en vlak voor het einde volgt een mijlpaal, de kamer wordt warmer verlicht naarmate hij voller raakt, en aan het eind valt er confetti.
- Tijdens het slepen slingert het ding mee met je vinger en laat het een spoortje glitters achter. Op de juiste plek klikt het vast met een tikje.
- De 25 oorspronkelijke kamers zijn met de hand ingedeeld. De 100 nieuwe komen uit een kamergenerator die met logische meubelgroepen werkt: een bed met nachtkastjes, een keukenblok, een eettafel met stoelen, een bank tegenover de tv. De generator houdt deuren, ramen en looproutes vrij. Alle 125 kamers halen de validator.
- **De klok**: elke kamer moet binnen de tijd ingericht zijn. De klok begint pas te lopen als je de eerste doos openmaakt, staat stil in de pauze en kleurt rood in de laatste seconden. Een snelle reeks goede plekken levert 2 of 3 seconden extra op. Is de tijd om, dan kun je één keer 45 seconden extra nemen of opnieuw beginnen. Ben je ruim op tijd klaar, dan krijg je de tweede uitdaging erbij.
- Verder: pinch-zoom, pauze en automatisch opslaan. Na afloop volgt een afrondingsmoment en kun je de kamer rustig bekijken.

**Jewel Dreams**
- 125 originele pixelplaatjes. De laatste vijf zijn reusachtige meesterwerken van 1.200 tot 1.450 juwelen, waarin elk juweel op de verkeerde plek begint.
- Het plaatje is al gevuld, maar de juwelen liggen in groepjes van één kleur op de verkeerde plek. De rand van elk vakje laat zien welke kleur erin hoort.
  - Tik op een groepje: alle juwelen van die kleur die aan elkaar liggen, komen samen omhoog.
  - Kies daarna zelf waar ze heen gaan: naar een open plek van hun eigen kleur, of naar de **opslagbalk** onderaan als hun plek nog bezet is.
  - De opslag is beperkt en wordt in verhouding tot het plaatje steeds kleiner. Elke kleur die je afmaakt, levert extra opslagvakjes op.
  - Houd het voorbeeldje onderaan ingedrukt om te zien hoe het plaatje moet worden. Zetten terugnemen kan altijd.
- Elke kleur heeft een eigen tint én een eigen slijpvorm (ster, cirkel, ruit, vierkant…), zodat ook kleuren die op elkaar lijken goed uit elkaar te houden zijn.
- Is het laatste juweel van een kleur thuis, dan loopt er een glinstergolf door die hele kleur.
- Pinch-zoom, geluiden in een oplopende toonladder en een glanseffect bij voltooiing.

**Dream Blocks**
- Een quilt van 8 × 8 vakjes en steeds drie stukken. Leg ze waar je wilt; een volle rij of kolom lost op in dromenstof. Er is geen klok en geen laatste level.
- Kort na elkaar lijnen maken geeft een reeks die de punten vermenigvuldigt. Met een lege quilt verdien je een bonus.
- De kat vult zijn droommeter met elk opgelost blokje, en sneller met visjes. Is de meter vol, dan veegt hij met één pootzwaai de twee volste rijen weg.
- Bij elke mijlpaal verandert de lucht: van schemering, via sterren, noorderlicht en maanlicht, naar zonsopgang.
- De punten van al je rondes samen worden trofeeën: 60 punten is één trofee, tot hetzelfde maximum van 5.000 als de andere spellen.

**Fridge Dreams**
- 125 koelkasten met ruim 60 zelfgemaakte 3D-boodschappen: pakken, flessen, potten, taarten, fruit en meer. Lange, platte, hoge en hoekige vormen.
- Sleep de boodschappen uit de mand naar een plank. Er moet iets onder staan en je mag stapelen. Dozen en pakken met een draaisymbool zet je met een tik rechtop of plat.
- Vanaf wereld 2 komen er een groentela (alleen groente en fruit), deurvakken en tussenschotten bij, vanaf wereld 3 een vriesvak (alleen diepvries) en in wereld 5 dubbele koelkasten. Aan het eind past alles bijna of helemaal tot op het laatste vakje.
- Alles klikt vast: pakken schuiven één voor één naar achteren, volle planken lichten op, en aan het eind vult de kat de laatste gaatjes met visjes en vallen de deuren dicht.
- Er is geen tijdslimiet. Terugpakken, verplaatsen en ongedaan maken kan altijd, dus vastlopen kan niet.

**Voortgang en oude saves**
- Een save uit de versie met 5 levels per wereld wordt automatisch omgezet. Afgemaakte levels, trophies, het opgehangen kunstwerk en de profielachtergrond blijven bewaard en staan op de juiste plek in de grotere werelden. Afgemaakte levels blijven altijd speelbaar.
- De levelkaart toont per wereld een voortgangsbalk en een stippelpad dat goud kleurt waar je al geweest bent. Je eigen kat zit op het level waar je verder speelt. Elke levelnaam staat op een zacht pilletje, zodat hij op elke wereldkleur leesbaar is. Het laatste level van elke wereld draagt een kroontje. De wereld waarin je speelt staat open; de andere klap je open met een tik.
- In het pauzemenu laat een klein schuifje per tegel zien of muziek, geluid en trillen aan of uit staan.
- Speel je het laatste level van een wereld voor het eerst uit, dan meldt het resultaatscherm met een glanzende banner in de kleuren van de volgende wereld dat die nu open is.
- Tik je op een level, dan zie je de doelen. Bij Jewel Dreams zie je ook meteen het plaatje dat je gaat sorteren; een kamer blijft een verrassing tot je hem hebt afgemaakt.
- De Gallery (profiel en Locker) toont alles wat je hebt afgemaakt, plus een kijkje naar de volgende levels. Het profiel toont alle skins en accessoires op een rij, met een slotje op wat je nog niet hebt.

**Gedeelde collectie**
- Een afgemaakt juwelenplaatje kan als schilderij in je kamers hangen ("Hang it in my rooms").
- Een afgemaakte kamer kan je profielachtergrond worden.

**Beloningen**
- Per level: 30 trophies voor afmaken, plus 5 per uitdaging. Dat is maximaal 40 per level en 5.000 per spel.
- De uitdagingen zijn "geen missers" en "ruim op tijd" (Dream Rooms), "opslag nooit vol" en "binnen het aantal zetten" (Jewel Dreams), en "weinig verplaatsen" en "binnen de partijd" (Fridge Dreams).
- Per level telt alleen je beste resultaat. In Dream Blocks tellen alle punten mee, met hetzelfde maximum van 5.000.

**Leaderboard**
- Podium, filters (All, Rooms, Jewels, Blocks, Fridge) en je eigen positie.
- Lokaal draait het in een duidelijk aangegeven **LOCAL TEST MODE**. Voorbeeldspelers zijn gemarkeerd als **TEST**.

**Audio**
- Muziek en geluidseffecten worden live gemaakt met Web Audio. Er is eigen muziek voor de hub, voor elke wereld van de drie levelspellen en voor elke fase van Dream Blocks.

**PWA**
- Manifest, iconen (ook maskable en Apple touch icon) en een service worker die alles vooraf cachet. Na het eerste bezoek is het spel volledig offline speelbaar.
- Werkt vanuit een submap, dus geschikt voor GitHub Pages.

**Toegankelijkheid**
- Kleurensymbolen, aparte schakelaars voor muziek, geluid en trillen, en ondersteuning voor `prefers-reduced-motion`.

---

## Getest

- **Typecheck**: `tsc --noEmit` zonder fouten.
- **Unit- en leveltests**: 170 geslaagd.
  - Dream Rooms (130): alle 125 kamers zonder validatiefouten, unieke namen, oplopende drukte per wereld, dozen en ouder/kind-volgorde, en een generator die steeds dezelfde kamers maakt.
  - De klok (3): elke kamer heeft een haalbare tijd per voorwerp, elke wereld is krapper dan de vorige.
  - Jewel Dreams (10): de regels, het kleurverschil binnen elk plaatje, en alle 125 levels uitgespeeld door een automatische speler binnen de opslag.
  - Dream Blocks (9): de regels, een automatische speler die laat zien hoe punten en trofeeën zich verhouden, en opslaan en hervatten.
  - Fridge Dreams (11): de regels, en alle 125 levels met een bewezen oplossing die stap voor stap is nagespeeld.
  - Save-omzetting (4) en de gegevens voor de (niet actieve) scoreserver (3).
- **Productie-QA** (`scripts/screenshots.mjs`):
  - Serveert `dist/` onder `/nanous-dream-world/`, zoals GitHub Pages dat doet.
  - Doorloopt per formaat de onboarding, hub, Locker, Shop, leaderboard, levelkaarten en alle vier de spellen.
  - Getest op **375×667, 390×844, 393×852 en 430×932**.
  - Verzamelt console-fouten en controleert of de app offline opnieuw opent.
  - Screenshots staan in `screenshots/`, het verslag in `screenshots/report.json`.

---

## Bekende beperkingen

1. **Alleen in Chromium getest.** Tests en screenshots draaiden in Edge (headless) en in de ingebouwde browser op een pc. Ze zijn nog niet gedaan op een echte iPhone of Android-telefoon, en niet in Safari/WebKit.
2. **Trillen werkt niet op iOS.** iOS Safari ondersteunt de Vibration API niet. Daar valt trillen stil weg, op Android werkt het wel. Op een echt toestel is dit niet getest.
3. **Online leaderboard staat uit.** Het is voorbereid (`supabase/`), maar niet geactiveerd. Het lokale leaderboard toont gemarkeerde TEST-spelers en is geen echte online ranglijst.
4. **Starlight Pass** is een "Coming soon"-teaser, nog geen werkend systeem.
5. **De kat heeft geen naam.** Ik heb niet aangenomen dat "Nanou" de naam van de kat is. Nanou staat alleen in de titel van de wereld.
6. **Opslag per apparaat.** Voortgang staat in de browser (localStorage). Wis je de browserdata, dan ben je de voortgang kwijt, en er is geen synchronisatie tussen apparaten.
7. **Scorecontrole heeft grenzen.** De online variant weigert onmogelijke scores, maar een vastberaden speler kan nog steeds aannemelijke resultaten vervalsen. Dat geldt voor elk spel dat in de browser draait.
8. **Lettertypen bevatten alleen Latijnse tekens.** Namen in andere schriften vallen terug op het systeemlettertype.
9. **Prestaties op oudere toestellen zijn onbekend.** Three.js en de leveldata maken de eerste download ongeveer 380 kB (gzip) aan JavaScript. De render-resolutie is begrensd op 2×.
10. **Kleine juwelen op grote plaatjes.** Bij de meesterwerken (tot 1.450 juwelen) zijn de juwelen op kleine telefoons klein. Met knijpen zoom je in.
11. **Synthetische geluiden.** Alle geluiden, ook het miauwen, zijn gesynthetiseerd. Er zijn geen opnames gebruikt.

---

## GitHub Pages: stappenplan (NIET uitgevoerd)

Deze stappen publiceren het spel. **Doe ze pas na expliciete goedkeuring.**
Dat geldt ook voor toekomstige updates.

1. Maak op GitHub een nieuwe repository aan, bijvoorbeeld `nanous-dream-world` (publiek, of privé met Pages).
2. Lokaal:
   ```bash
   git init
   git add .
   git commit -m "Nanou's Dream world"
   git branch -M main
   git remote add origin https://github.com/<gebruiker>/nanous-dream-world.git
   git push -u origin main
   ```
   `.gitignore` houdt `node_modules/`, `dist/`, `.env.local`, `screenshots/` en lokale hulpmappen buiten de repo.
3. Voeg het deploy-workflowbestand toe als `.github/workflows/deploy.yml`. Dit staat bewust nog **niet** in het project, omdat het bij elke push automatisch publiceert.
   ```yaml
   name: Deploy to GitHub Pages
   on:
     push:
       branches: [main]
     workflow_dispatch:
   permissions:
     contents: read
     pages: write
     id-token: write
   concurrency:
     group: pages
     cancel-in-progress: true
   jobs:
     build:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: 22
             cache: npm
         - run: npm ci
         - run: npm test
         - run: npm run build
         - uses: actions/upload-pages-artifact@v3
           with:
             path: dist
     deploy:
       needs: build
       runs-on: ubuntu-latest
       environment:
         name: github-pages
         url: ${{ steps.deployment.outputs.page_url }}
       steps:
         - id: deployment
           uses: actions/deploy-pages@v4
   ```
4. Ga in de repository naar **Settings → Pages → Build and deployment** en kies als Source **GitHub Actions**.
5. Na de eerste geslaagde run staat het spel op `https://<gebruiker>.github.io/nanous-dream-world/`. De build gebruikt relatieve paden (`base: './'`), dus de submap werkt zonder extra instellingen.
6. Controleer de live versie:
   - openen op een telefoon;
   - "Zet op beginscherm" of "App installeren";
   - de app één keer openen, de vliegtuigmodus aanzetten en opnieuw openen (offline test).
7. Online leaderboard: pas later en alleen na aparte goedkeuring, via `supabase/README.md`.

---

## Projectstructuur

```
src/
  app/          navigatie (overlays, game-sessies)
  cat/          3D-kat: rig, animaties, portretten, CatStage
  config/       spellen, werelden, cosmetica, beloningen, battle pass
  core/         save (Zustand), audio (Web Audio), feedback, util
  games/
    dreamrooms/ engine, scène, 3D-objecten, validator
      levels/   25 handgemaakte kamers + kamergenerator (modules, 100 recepten)
    jeweldreams/ regels, levels, 125 pixelplaatjes (art/), engine, scherm
    dreamblocks/ regels, tekenwerk van de blokjes, engine, scherm
    fridgedreams/ regels, 125 levels, 3D-boodschappen, koelkast, engine, scherm
    shared/     HUD, pauze en resultaten
  screens/      hub, tabs, levelkaart, galerie, leaderboard, profiel, instellingen
  services/     leaderboard (lokale testmodus / online via Supabase)
  three/        gedeelde WebGL-stage en de modelbouwer
  pwa/          service worker-template en registratie
  dev/          ontwikkelhulpmiddelen (niet in de game-UI)
public/         manifest + iconen
supabase/       schema, edge function en README (niet geactiveerd)
scripts/        iconen maken, QA-screenshots
tests/          level-, spelregel-, save- en serverfeitentests
```

---

## Bronnen en inspiratie

Ik heb deze bronnen alleen gebruikt om de spelmechaniek van het genre te
begrijpen. Er zijn geen beelden, namen, levels of andere materialen uit
overgenomen.

- Jewel Coloring (App Store, id6759081967)
- Jewel Coloring: Crystal Sorting (CrazyGames) en de spelbeschrijvingen op cityparkgames.com, bubbleshooter.net en girlsgogames.com
- Block Blast en andere blokkenpuzzels: algemene spelregels van het genre
- Fill the Fridge en Fill the Fridge-achtige inpakspellen: spelgids op gamezebo.com, App Store-beschrijvingen en recensies
- Dreamy Room (App Store, id6742221896)
- Dream Unpacking (BlueStacks, com.abi.dream.unpacking)
- Clash Royale-hoofdmenu (aangeleverde screenshot): alleen als referentie voor hiërarchie, knoppen, onderbalk en beloningsmomenten.

Lettertypen: Baloo 2 en Grand Hotel (SIL Open Font License), via `@fontsource`.
