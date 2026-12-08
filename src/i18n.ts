/**
 * UI language: English, Dutch, German, Polish, Serbian Latin and Serbian Cyrillic.
 *
 * Serbian is written once, in Latin script; Cyrillic is derived by
 * transliteration (Serbian Latin <-> Cyrillic is one-to-one). Text inside
 * HTML tags and {placeholders} is never transliterated.
 */

import { STORAGE_PREFIX } from './env';

export type Lang = 'en' | 'nl' | 'de' | 'pl' | 'sr-Latn' | 'sr-Cyrl';

/** `request` is the grey question-mark flag of the "Request a map" button. */
export type Flag = 'gb' | 'nl' | 'de' | 'fi' | 'nz' | 'pl' | 'rs' | 'eu' | 'request';

export const LANGS: { id: Lang; short: string; label: string; flag: Flag }[] = [
  { id: 'en', short: 'EN', label: 'English', flag: 'gb' },
  { id: 'nl', short: 'NL', label: 'Nederlands', flag: 'nl' },
  { id: 'de', short: 'DE', label: 'Deutsch', flag: 'de' },
  { id: 'pl', short: 'PL', label: 'Polski', flag: 'pl' },
  { id: 'sr-Latn', short: 'SR', label: 'Srpski (latinica)', flag: 'rs' },
  { id: 'sr-Cyrl', short: 'СР', label: 'Српски (ћирилица)', flag: 'rs' },
];

const en = {
  subtitle: 'Fly your helicopter to the right place.',
  mapLabel: 'Map',
  modeLabel: 'Mode',
  howtoTitle: 'How to play',
  physicalOption: 'Mountains, rivers &amp; lakes',
  physicalOptionWaters: 'Waters',
  physicalOptionWatersAreas: 'Waters &amp; areas',
  physicalOptionAll: 'Mountains, waters &amp; areas',
  start: 'Start',
  howtoFly: '<b>Fly</b> with the arrow keys / {keys} or click where you want to go. On a touch screen: drag anywhere, or tap a spot.',
  howtoFlash: 'Get close and the city starts <b>flashing</b>. Fly right over it.',
  howtoLevels: 'Every <b>10 cities</b>: +{bonus}, but smaller towns and less help.',
  howtoPhysical: '<b>Rivers:</b> fly <i>along</i> the river until the bar is full. Lakes and mountains: fly over them.',
  howtoPhysicalWaters: '<b>Rivers and canals:</b> fly <i>along</i> them until the bar is full. Lakes and seas: fly over them.',
  howtoPhysicalAreas: '<b>Areas</b> (provinces, islands, ...): fly well <i>into</i> them; touching the edge is not enough.',
  best: 'Best on {map}: {n} found',
  bestPhysical: 'Best on {map} (with mountains, rivers &amp; lakes): {n} found',
  bestPhysicalWaters: 'Best on {map} (with waters): {n} found',
  bestPhysicalWatersAreas: 'Best on {map} (with waters &amp; areas): {n} found',
  bestPhysicalAll: 'Best on {map} (with mountains, waters &amp; areas): {n} found',
  flyTo: 'Fly to',
  flyToRiver: 'Fly to the river',
  flyToLake: 'Fly to the lake',
  flyToMountain: 'Fly to the mountain',
  flyToCanal: 'Fly to the canal',
  flyToWater: 'Fly to the water',
  flyToArea: 'Fly into the area',
  flyToProvince: 'Fly into the province',
  flyToVoivodeship: 'Fly into the voivodeship',
  flyToState: 'Fly into the state',
  flyToCountry: 'Fly into the country',
  flyToRange: 'Fly into the mountains',
  flyToRegion: 'Fly into the region',
  flyToIsland: 'Fly to the island',
  flyToAirport: 'Fly to the airport',
  flyToHistoric: 'Fly to the historic site',
  flyToDike: 'Fly to the dike',
  kindRiver: 'river',
  alsoOver: 'also: {names}',
  kindLake: 'lake',
  kindMountain: 'mountain',
  kindCanal: 'canal',
  kindWater: 'water',
  kindArea: 'area',
  kindProvince: 'province',
  kindVoivodeship: 'voivodeship',
  kindState: 'state',
  kindCountry: 'country',
  kindRange: 'mountain range',
  kindRegion: 'region',
  kindIsland: 'island',
  kindAirport: 'airport',
  kindHistoric: 'historic site',
  kindDike: 'dike',
  foundOne: 'found',
  foundFew: 'found',
  foundMany: 'found',
  level: 'Level',
  pause: 'Pause',
  skip: 'Skip −10s',
  skipPractice: 'Skip +20s',
  modeFree: 'Against the clock',
  modeFreeDesc: 'Find as many as you can, level by level',
  modeDiscover: 'Discover',
  modeDiscoverDesc: 'Fly around freely: no time, names show up as you fly past',
  howtoDiscover: '<b>Discover:</b> no time and nothing to find. Every place is a dot; fly over one to see its name.',
  modeList: 'Find them all',
  modeListDesc: '{n} {names} from the Dutch {list}{extra}, as fast as you can',
  modeListExtra: ' + well-known places',
  modeListDescSelection: 'The {n} best-known places, mountains and waters of this map, as fast as you can',
  howtoPracticeSelection: '<b>Find them all:</b> the {n} best-known places, mountains and waters of this map. Find them all as fast as you can; skipping costs 20 seconds and the name comes back later.',
  modeListDescAll: 'All {n} places, mountains, rivers and lakes of the region, as fast as you can',
  howtoPracticeAll: '<b>Find them all:</b> all {n} places, mountains, rivers and lakes of the region. Find them all as fast as you can; skipping costs 20 seconds and the name comes back later.',
  howtoPractice: '<b>Find them all:</b> the {n} {names} you need to know (the Dutch {list}{extra}). Find them all as fast as you can; skipping costs 20 seconds and the name comes back later.',
  bestPractice: 'Fastest on {map} (find them all): {t}',
  done: 'All found!',
  timeLabel: 'time',
  newBestTime: 'New fastest time!',
  bestTime: 'Fastest: {t}',
  groupPractise: 'Practise again',
  groupFound: 'Found',
  groupMissed: 'Not found',
  perfect: 'No skips, and no name took long. Well done!',
  practiceExtra: ', plus well-known places of the province',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
  hintCity: 'Close! Find the flashing dot',
  hintRiver: 'Close! Follow the glowing river',
  hintLake: 'Close! Fly over the flashing lake',
  hintMountain: 'Close! Find the flashing peak',
  hintCanal: 'Close! Follow the glowing canal',
  hintWater: 'Close! Fly over the flashing water',
  hintArea: 'Close! Fly into the flashing area',
  hintAreaDeeper: 'Further in!',
  hintAirport: 'Close! Find the flashing plane',
  hintHistoric: 'Close! Find the flashing flag',
  hintDike: 'Close! Follow the glowing dike',
  followRiver: 'Follow the river: {p}%',
  followCanal: 'Follow the canal: {p}%',
  followDike: 'Follow the dike: {p}%',
  levelUp: 'Level {n}! +{bonus}',
  levelUpDetail: 'Smaller towns, and the dot shows up later',
  levelUpDetailPhysical: 'Lesser-known places, and they show up later',
  paused: 'Paused',
  resume: 'Resume',
  quit: 'Quit to menu',
  timeUp: "Time's up!",
  placesFoundOne: 'place found',
  placesFoundFew: 'places found',
  placesFoundMany: 'places found',
  namesOne: 'name',
  namesFew: 'names',
  namesMany: 'names',
  newBest: 'New best score!',
  bestShort: 'Best: {n}',
  playAgain: 'Play again',
  menu: 'Choose another game',
  language: 'Language',
  mapSerbia: 'Serbia',
  mapNetherlands: 'Netherlands',
  mapGermany: 'Germany',
  mapFinland: 'Finland',
  mapNewZealand: 'New Zealand',
  mapPoland: 'Poland',
  mapEurope: 'Europe',
  region: 'Area',
  modeListUnavailable: 'Not available for this map',
  regionAllNetherlands: 'All of the Netherlands',
  regionAllSerbia: 'All of Serbia',
  regionVojvodina: 'Vojvodina',
  regionSumadija: 'Belgrade and Šumadija',
  regionWestSerbia: 'Western Serbia',
  regionEastSerbia: 'Eastern Serbia',
  regionSouthSerbia: 'Southern Serbia',
  regionKosovo: 'Kosovo and Metohija',
  regionAllGermany: 'All of Germany',
  regionNlNorth: 'Northern Netherlands',
  regionNlEast: 'Eastern Netherlands',
  regionNlWest: 'Western Netherlands',
  regionNlSouth: 'Southern Netherlands',
  groupLandsdelen: 'Regions',
  groupProvinces: 'Provinces',
  regionSchleswigHolstein: 'Schleswig-Holstein and Hamburg',
  regionNiedersachsen: 'Lower Saxony and Bremen',
  regionMecklenburg: 'Mecklenburg-Western Pomerania',
  regionBrandenburg: 'Brandenburg and Berlin',
  regionSachsenAnhalt: 'Saxony-Anhalt',
  regionSachsen: 'Saxony',
  regionThueringen: 'Thuringia',
  regionNordrheinWestfalen: 'North Rhine-Westphalia',
  regionHessen: 'Hesse',
  regionRheinlandPfalz: 'Rhineland-Palatinate',
  regionSaarland: 'Saarland',
  regionBadenWuerttemberg: 'Baden-Württemberg',
  regionBayern: 'Bavaria',
  credits: 'Map data: © {osm} contributors, {ne}, {gn}, {cbs}',
  inspiredBy: 'Inspired by {game} ({maker}, {platform}, 1984)',
  privacy: 'Anonymous visitor statistics via {goatcounter}, without cookies; feedback via {tally} (EU).',
  feedback: '💬 Feedback',
  share: '🔗 Share',
  requestMap: 'Request a map',
  linkCopied: '✓ Link copied',
  shareText: 'Fly a helicopter to places on the map and learn your topography!',
  shareScore: 'My score in {map}: {n}. Can you beat that?',
  shareTime: 'My time for {map}: {t}. Can you do it faster?',
  feedbackPrivacy: 'Feedback is sent via {tally} (EU).',
};

export type StringKey = keyof typeof en;

const nl: Record<StringKey, string> = {
  subtitle: 'Vlieg met je helikopter naar de juiste plek.',
  mapLabel: 'Kaart',
  modeLabel: 'Spelvorm',
  howtoTitle: 'Hoe speel je?',
  physicalOption: 'Bergen, rivieren &amp; meren',
  physicalOptionWaters: 'Wateren',
  physicalOptionWatersAreas: 'Wateren &amp; gebieden',
  physicalOptionAll: 'Bergen, wateren &amp; gebieden',
  start: 'Start',
  howtoFly: '<b>Vliegen</b> met de pijltjestoetsen / {keys} of klik waar je heen wilt. Op een touchscreen: sleep met je vinger, of tik op een plek.',
  howtoFlash: 'Kom je dichtbij, dan gaat de stad <b>knipperen</b>. Vlieg er precies overheen.',
  howtoLevels: 'Elke <b>10 steden</b>: +{bonus}, maar kleinere plaatsen en minder hulp.',
  howtoPhysical: '<b>Rivieren:</b> vlieg <i>langs</i> de rivier tot de balk vol is. Meren en bergen: vlieg eroverheen.',
  howtoPhysicalWaters: '<b>Rivieren en kanalen:</b> vlieg er <i>langs</i> tot de balk vol is. Meren en zeeën: vlieg eroverheen.',
  howtoPhysicalAreas: '<b>Gebieden</b> (provincies, eilanden, ...): vlieg er een stuk <i>in</i>; de rand aantikken is niet genoeg.',
  best: 'Record op {map}: {n} gevonden',
  bestPhysical: 'Record op {map} (met bergen, rivieren &amp; meren): {n} gevonden',
  bestPhysicalWaters: 'Record op {map} (met wateren): {n} gevonden',
  bestPhysicalWatersAreas: 'Record op {map} (met wateren &amp; gebieden): {n} gevonden',
  bestPhysicalAll: 'Record op {map} (met bergen, wateren &amp; gebieden): {n} gevonden',
  flyTo: 'Vlieg naar',
  flyToRiver: 'Vlieg naar de rivier',
  flyToLake: 'Vlieg naar het meer',
  flyToMountain: 'Vlieg naar de berg',
  flyToCanal: 'Vlieg naar het kanaal',
  flyToWater: 'Vlieg naar het water',
  flyToArea: 'Vlieg het gebied in',
  flyToProvince: 'Vlieg de provincie in',
  flyToVoivodeship: 'Vlieg het woiwodschap in',
  flyToState: 'Vlieg de deelstaat in',
  flyToCountry: 'Vlieg het land in',
  flyToRange: 'Vlieg het gebergte in',
  flyToRegion: 'Vlieg de regio in',
  flyToIsland: 'Vlieg naar het eiland',
  flyToAirport: 'Vlieg naar de luchthaven',
  flyToHistoric: 'Vlieg naar de historische plek',
  flyToDike: 'Vlieg naar de dijk',
  kindRiver: 'rivier',
  alsoOver: 'ook: {names}',
  kindLake: 'meer',
  kindMountain: 'berg',
  kindCanal: 'kanaal',
  kindWater: 'water',
  kindArea: 'gebied',
  kindProvince: 'provincie',
  kindVoivodeship: 'woiwodschap',
  kindState: 'deelstaat',
  kindCountry: 'land',
  kindRange: 'gebergte',
  kindRegion: 'regio',
  kindIsland: 'eiland',
  kindAirport: 'luchthaven',
  kindHistoric: 'historische plek',
  kindDike: 'dijk',
  foundOne: 'gevonden',
  foundFew: 'gevonden',
  foundMany: 'gevonden',
  level: 'Niveau',
  pause: 'Pauze',
  skip: 'Overslaan −10s',
  skipPractice: 'Overslaan +20s',
  modeFree: 'Tegen de klok',
  modeFreeDesc: 'Zoveel mogelijk vinden, niveau na niveau',
  modeDiscover: 'Ontdekken',
  modeDiscoverDesc: 'Vrij rondvliegen: geen tijd, namen verschijnen als je langs vliegt',
  howtoDiscover: '<b>Ontdekken:</b> geen tijd en niets te zoeken. Elke plaats is een stip; vlieg erover om de naam te zien.',
  modeList: 'Alles vinden',
  modeListDesc: '{n} {names} uit de {list}{extra}, zo snel mogelijk',
  modeListExtra: ' + bekende plaatsen',
  modeListDescSelection: 'De {n} bekendste plaatsen, bergen en wateren van deze kaart, zo snel mogelijk',
  howtoPracticeSelection: '<b>Alles vinden:</b> de {n} bekendste plaatsen, bergen en wateren van deze kaart. Vind ze allemaal zo snel mogelijk; overslaan kost 20 seconden en de naam komt later terug.',
  modeListDescAll: 'Alle {n} plaatsen, bergen, rivieren en meren van de regio, zo snel mogelijk',
  howtoPracticeAll: '<b>Alles vinden:</b> alle {n} plaatsen, bergen, rivieren en meren van de regio. Vind ze allemaal zo snel mogelijk; overslaan kost 20 seconden en de naam komt later terug.',
  howtoPractice: '<b>Alles vinden:</b> de {n} {names} die je moet kennen (de {list}{extra}). Vind ze allemaal zo snel mogelijk; overslaan kost 20 seconden en de naam komt later terug.',
  bestPractice: 'Snelste tijd op {map} (alles vinden): {t}',
  done: 'Alles gevonden!',
  timeLabel: 'tijd',
  newBestTime: 'Nieuwe snelste tijd!',
  bestTime: 'Snelste: {t}',
  groupPractise: 'Nog even oefenen',
  groupFound: 'Gevonden',
  groupMissed: 'Niet gevonden',
  perfect: 'Niets overgeslagen en nergens lang over gedaan. Goed zo!',
  practiceExtra: ', aangevuld met bekende plaatsen uit de provincie',
  soundOn: 'Geluid aan',
  soundOff: 'Geluid uit',
  hintCity: 'Dichtbij! Zoek de knipperende stip',
  hintRiver: 'Dichtbij! Volg de oplichtende rivier',
  hintLake: 'Dichtbij! Vlieg over het knipperende meer',
  hintMountain: 'Dichtbij! Zoek de knipperende top',
  hintCanal: 'Dichtbij! Volg het oplichtende kanaal',
  hintWater: 'Dichtbij! Vlieg over het knipperende water',
  hintArea: 'Dichtbij! Vlieg het knipperende gebied in',
  hintAreaDeeper: 'Verder naar binnen!',
  hintAirport: 'Dichtbij! Zoek het knipperende vliegtuig',
  hintHistoric: 'Dichtbij! Zoek de knipperende vlag',
  hintDike: 'Dichtbij! Volg de oplichtende dijk',
  followRiver: 'Volg de rivier: {p}%',
  followCanal: 'Volg het kanaal: {p}%',
  followDike: 'Volg de dijk: {p}%',
  levelUp: 'Niveau {n}! +{bonus}',
  levelUpDetail: 'Kleinere plaatsen, en de stip verschijnt later',
  levelUpDetailPhysical: 'Minder bekende plaatsen, en ze verschijnen later',
  paused: 'Gepauzeerd',
  resume: 'Verder',
  quit: 'Naar het menu',
  timeUp: 'De tijd is om!',
  placesFoundOne: 'plaats gevonden',
  placesFoundFew: 'plaatsen gevonden',
  placesFoundMany: 'plaatsen gevonden',
  namesOne: 'naam',
  namesFew: 'namen',
  namesMany: 'namen',
  newBest: 'Nieuw record!',
  bestShort: 'Record: {n}',
  playAgain: 'Opnieuw spelen',
  menu: 'Ander spel kiezen',
  language: 'Taal',
  mapSerbia: 'Servië',
  mapNetherlands: 'Nederland',
  mapGermany: 'Duitsland',
  mapFinland: 'Finland',
  mapNewZealand: 'Nieuw-Zeeland',
  mapPoland: 'Polen',
  mapEurope: 'Europa',
  region: 'Gebied',
  modeListUnavailable: 'Niet voor deze kaart',
  regionAllNetherlands: 'Heel Nederland',
  regionAllSerbia: 'Heel Servië',
  regionVojvodina: 'Vojvodina',
  regionSumadija: 'Belgrado en Šumadija',
  regionWestSerbia: 'West-Servië',
  regionEastSerbia: 'Oost-Servië',
  regionSouthSerbia: 'Zuid-Servië',
  regionKosovo: 'Kosovo en Metohija',
  regionAllGermany: 'Heel Duitsland',
  regionNlNorth: 'Noord-Nederland',
  regionNlEast: 'Oost-Nederland',
  regionNlWest: 'West-Nederland',
  regionNlSouth: 'Zuid-Nederland',
  groupLandsdelen: 'Landsdelen',
  groupProvinces: 'Provincies',
  regionSchleswigHolstein: 'Sleeswijk-Holstein en Hamburg',
  regionNiedersachsen: 'Nedersaksen en Bremen',
  regionMecklenburg: 'Mecklenburg-Voor-Pommeren',
  regionBrandenburg: 'Brandenburg en Berlijn',
  regionSachsenAnhalt: 'Saksen-Anhalt',
  regionSachsen: 'Saksen',
  regionThueringen: 'Thüringen',
  regionNordrheinWestfalen: 'Noordrijn-Westfalen',
  regionHessen: 'Hessen',
  regionRheinlandPfalz: 'Rijnland-Palts',
  regionSaarland: 'Saarland',
  regionBadenWuerttemberg: 'Baden-Württemberg',
  regionBayern: 'Beieren',
  credits: 'Kaartgegevens: © {osm}-bijdragers, {ne}, {gn}, {cbs}',
  inspiredBy: 'Geïnspireerd op {game} ({maker}, {platform}, 1984)',
  privacy: 'Anonieme bezoekersstatistieken via {goatcounter}, zonder cookies; feedback via {tally} (EU).',
  feedback: '💬 Feedback geven',
  share: '🔗 Delen',
  requestMap: 'Kaart aanvragen',
  linkCopied: '✓ Link gekopieerd',
  shareText: 'Vlieg met een helikopter naar plaatsen op de kaart en leer je topografie!',
  shareScore: 'Mijn score in {map}: {n}. Kun jij dat verbeteren?',
  shareTime: 'Mijn tijd voor {map}: {t}. Kun jij het sneller?',
  feedbackPrivacy: 'Feedback gaat via {tally} (EU).',
};

const de: Record<StringKey, string> = {
  subtitle: 'Flieg mit deinem Hubschrauber an die richtige Stelle.',
  mapLabel: 'Karte',
  modeLabel: 'Spielart',
  howtoTitle: 'So wird gespielt',
  physicalOption: 'Berge, Flüsse &amp; Seen',
  physicalOptionWaters: 'Gewässer',
  physicalOptionWatersAreas: 'Gewässer &amp; Gebiete',
  physicalOptionAll: 'Berge, Gewässer &amp; Gebiete',
  start: 'Start',
  howtoFly: '<b>Fliegen</b> mit den Pfeiltasten / {keys} oder klick, wo du hinwillst. Auf dem Touchscreen: wisch mit dem Finger oder tipp auf eine Stelle.',
  howtoFlash: 'Kommst du nah heran, fängt die Stadt an zu <b>blinken</b>. Flieg genau darüber.',
  howtoLevels: 'Alle <b>10 Städte</b>: +{bonus}, aber kleinere Orte und weniger Hilfe.',
  howtoPhysical: '<b>Flüsse:</b> flieg den Fluss <i>entlang</i>, bis der Balken voll ist. Seen und Berge: flieg darüber.',
  howtoPhysicalWaters: '<b>Flüsse und Kanäle:</b> flieg sie <i>entlang</i>, bis der Balken voll ist. Seen und Meere: flieg darüber.',
  howtoPhysicalAreas: '<b>Gebiete</b> (Provinzen, Inseln, ...): flieg ein Stück <i>hinein</i>; den Rand berühren reicht nicht.',
  best: 'Rekord auf {map}: {n} gefunden',
  bestPhysical: 'Rekord auf {map} (mit Bergen, Flüssen &amp; Seen): {n} gefunden',
  bestPhysicalWaters: 'Rekord auf {map} (mit Gewässern): {n} gefunden',
  bestPhysicalWatersAreas: 'Rekord auf {map} (mit Gewässern &amp; Gebieten): {n} gefunden',
  bestPhysicalAll: 'Rekord auf {map} (mit Bergen, Gewässern &amp; Gebieten): {n} gefunden',
  flyTo: 'Flieg nach',
  flyToRiver: 'Flieg zum Fluss',
  flyToLake: 'Flieg zum See',
  flyToMountain: 'Flieg zum Berg',
  flyToCanal: 'Flieg zum Kanal',
  flyToWater: 'Flieg zum Gewässer',
  flyToArea: 'Flieg in das Gebiet',
  flyToProvince: 'Flieg in die Provinz',
  flyToVoivodeship: 'Flieg in die Woiwodschaft',
  flyToState: 'Flieg in das Bundesland',
  flyToCountry: 'Flieg in das Land',
  flyToRange: 'Flieg in das Gebirge',
  flyToRegion: 'Flieg in die Landschaft',
  flyToIsland: 'Flieg zur Insel',
  flyToAirport: 'Flieg zum Flughafen',
  flyToHistoric: 'Flieg zur historischen Stätte',
  flyToDike: 'Flieg zum Deich',
  kindRiver: 'Fluss',
  alsoOver: 'auch: {names}',
  kindLake: 'See',
  kindMountain: 'Berg',
  kindCanal: 'Kanal',
  kindWater: 'Gewässer',
  kindArea: 'Gebiet',
  kindProvince: 'Provinz',
  kindVoivodeship: 'Woiwodschaft',
  kindState: 'Bundesland',
  kindCountry: 'Land',
  kindRange: 'Gebirge',
  kindRegion: 'Landschaft',
  kindIsland: 'Insel',
  kindAirport: 'Flughafen',
  kindHistoric: 'historische Stätte',
  kindDike: 'Deich',
  foundOne: 'gefunden',
  foundFew: 'gefunden',
  foundMany: 'gefunden',
  level: 'Level',
  pause: 'Pause',
  skip: 'Überspringen −10s',
  skipPractice: 'Überspringen +20s',
  modeFree: 'Gegen die Uhr',
  modeFreeDesc: 'Finde so viele wie möglich, Level für Level',
  modeDiscover: 'Entdecken',
  modeDiscoverDesc: 'Flieg frei herum: keine Zeit, Namen erscheinen im Vorbeifliegen',
  howtoDiscover: '<b>Entdecken:</b> keine Zeit und nichts zu suchen. Jeder Ort ist ein Punkt; flieg darüber, um den Namen zu sehen.',
  modeList: 'Alle finden',
  modeListDesc: '{n} {names} aus der niederländischen {list}{extra}, so schnell wie möglich',
  modeListExtra: ' + bekannte Orte',
  modeListDescSelection: 'Die {n} bekanntesten Orte, Berge und Gewässer dieser Karte, so schnell wie möglich',
  howtoPracticeSelection: '<b>Alle finden:</b> die {n} bekanntesten Orte, Berge und Gewässer dieser Karte. Finde sie alle so schnell wie möglich; Überspringen kostet 20 Sekunden und der Name kommt später wieder.',
  modeListDescAll: 'Alle {n} Orte, Berge, Flüsse und Seen der Region, so schnell wie möglich',
  howtoPracticeAll: '<b>Alle finden:</b> alle {n} Orte, Berge, Flüsse und Seen der Region. Finde sie alle so schnell wie möglich; Überspringen kostet 20 Sekunden und der Name kommt später wieder.',
  howtoPractice: '<b>Alle finden:</b> die {n} {names}, die man kennen muss (die niederländische {list}{extra}). Finde sie alle so schnell wie möglich; Überspringen kostet 20 Sekunden und der Name kommt später wieder.',
  bestPractice: 'Schnellste Zeit auf {map} (alle finden): {t}',
  done: 'Alle gefunden!',
  timeLabel: 'Zeit',
  newBestTime: 'Neue Bestzeit!',
  bestTime: 'Bestzeit: {t}',
  groupPractise: 'Noch mal üben',
  groupFound: 'Gefunden',
  groupMissed: 'Nicht gefunden',
  perfect: 'Nichts übersprungen und nirgends lange gebraucht. Super!',
  practiceExtra: ', ergänzt um bekannte Orte der Provinz',
  soundOn: 'Ton an',
  soundOff: 'Ton aus',
  hintCity: 'Ganz nah! Such den blinkenden Punkt',
  hintRiver: 'Ganz nah! Folge dem leuchtenden Fluss',
  hintLake: 'Ganz nah! Flieg über den blinkenden See',
  hintMountain: 'Ganz nah! Such den blinkenden Gipfel',
  hintCanal: 'Ganz nah! Folge dem leuchtenden Kanal',
  hintWater: 'Ganz nah! Flieg über das blinkende Gewässer',
  hintArea: 'Ganz nah! Flieg in das blinkende Gebiet',
  hintAreaDeeper: 'Weiter hinein!',
  hintAirport: 'Ganz nah! Such das blinkende Flugzeug',
  hintHistoric: 'Ganz nah! Such die blinkende Fahne',
  hintDike: 'Ganz nah! Folge dem leuchtenden Deich',
  followRiver: 'Folge dem Fluss: {p}%',
  followCanal: 'Folge dem Kanal: {p}%',
  followDike: 'Folge dem Deich: {p}%',
  levelUp: 'Level {n}! +{bonus}',
  levelUpDetail: 'Kleinere Orte, und der Punkt erscheint später',
  levelUpDetailPhysical: 'Weniger bekannte Orte, und sie erscheinen später',
  paused: 'Pause',
  resume: 'Weiter',
  quit: 'Zum Menü',
  timeUp: 'Die Zeit ist um!',
  placesFoundOne: 'Ort gefunden',
  placesFoundFew: 'Orte gefunden',
  placesFoundMany: 'Orte gefunden',
  namesOne: 'Name',
  namesFew: 'Namen',
  namesMany: 'Namen',
  newBest: 'Neuer Rekord!',
  bestShort: 'Rekord: {n}',
  playAgain: 'Noch mal spielen',
  menu: 'Anderes Spiel wählen',
  language: 'Sprache',
  mapSerbia: 'Serbien',
  mapNetherlands: 'Niederlande',
  mapGermany: 'Deutschland',
  mapFinland: 'Finnland',
  mapNewZealand: 'Neuseeland',
  mapPoland: 'Polen',
  mapEurope: 'Europa',
  region: 'Gebiet',
  modeListUnavailable: 'Für diese Karte nicht verfügbar',
  regionAllNetherlands: 'Ganze Niederlande',
  regionAllSerbia: 'Ganz Serbien',
  regionVojvodina: 'Vojvodina',
  regionSumadija: 'Belgrad und Šumadija',
  regionWestSerbia: 'Westserbien',
  regionEastSerbia: 'Ostserbien',
  regionSouthSerbia: 'Südserbien',
  regionKosovo: 'Kosovo und Metohija',
  regionAllGermany: 'Ganz Deutschland',
  regionNlNorth: 'Nordniederlande',
  regionNlEast: 'Ostniederlande',
  regionNlWest: 'Westniederlande',
  regionNlSouth: 'Südniederlande',
  groupLandsdelen: 'Landesteile',
  groupProvinces: 'Provinzen',
  regionSchleswigHolstein: 'Schleswig-Holstein und Hamburg',
  regionNiedersachsen: 'Niedersachsen und Bremen',
  regionMecklenburg: 'Mecklenburg-Vorpommern',
  regionBrandenburg: 'Brandenburg und Berlin',
  regionSachsenAnhalt: 'Sachsen-Anhalt',
  regionSachsen: 'Sachsen',
  regionThueringen: 'Thüringen',
  regionNordrheinWestfalen: 'Nordrhein-Westfalen',
  regionHessen: 'Hessen',
  regionRheinlandPfalz: 'Rheinland-Pfalz',
  regionSaarland: 'Saarland',
  regionBadenWuerttemberg: 'Baden-Württemberg',
  regionBayern: 'Bayern',
  credits: 'Kartendaten: © {osm}-Mitwirkende, {ne}, {gn}, {cbs}',
  inspiredBy: 'Inspiriert von {game} ({maker}, {platform}, 1984)',
  privacy: 'Anonyme Besucherstatistik über {goatcounter}, ohne Cookies; Feedback über {tally} (EU).',
  feedback: '💬 Feedback geben',
  share: '🔗 Teilen',
  requestMap: 'Karte wünschen',
  linkCopied: '✓ Link kopiert',
  shareText: 'Flieg mit dem Hubschrauber zu Orten auf der Karte und lerne Topografie!',
  shareScore: 'Mein Ergebnis in {map}: {n}. Schaffst du mehr?',
  shareTime: 'Meine Zeit für {map}: {t}. Schaffst du es schneller?',
  feedbackPrivacy: 'Feedback wird über {tally} (EU) gesendet.',
};

const pl: Record<StringKey, string> = {
  subtitle: 'Leć helikopterem we właściwe miejsce.',
  mapLabel: 'Mapa',
  modeLabel: 'Tryb gry',
  howtoTitle: 'Jak grać',
  physicalOption: 'Góry, rzeki i jeziora',
  physicalOptionWaters: 'Wody',
  physicalOptionWatersAreas: 'Wody i obszary',
  physicalOptionAll: 'Góry, wody i obszary',
  start: 'Start',
  howtoFly: '<b>Lataj</b> strzałkami / {keys} albo kliknij, dokąd chcesz lecieć. Na ekranie dotykowym: przesuwaj palcem albo dotknij miejsca.',
  howtoFlash: 'Gdy podlecisz blisko, miasto zacznie <b>migać</b>. Przeleć dokładnie nad nim.',
  howtoLevels: 'Co <b>10 miast</b>: +{bonus}, ale mniejsze miejscowości i mniej pomocy.',
  howtoPhysical: '<b>Rzeki:</b> leć <i>wzdłuż</i> rzeki, aż pasek się zapełni. Jeziora i góry: przeleć nad nimi.',
  howtoPhysicalWaters: '<b>Rzeki i kanały:</b> leć <i>wzdłuż</i> nich, aż pasek się zapełni. Jeziora i morza: przeleć nad nimi.',
  howtoPhysicalAreas: '<b>Obszary</b> (prowincje, wyspy, ...): wleć kawałek <i>w głąb</i>; dotknięcie granicy nie wystarczy.',
  best: 'Rekord ({map}): znaleziono {n}',
  bestPhysical: 'Rekord ({map}, z górami, rzekami i jeziorami): znaleziono {n}',
  bestPhysicalWaters: 'Rekord ({map}, z wodami): znaleziono {n}',
  bestPhysicalWatersAreas: 'Rekord ({map}, z wodami i obszarami): znaleziono {n}',
  bestPhysicalAll: 'Rekord ({map}, z górami, wodami i obszarami): znaleziono {n}',
  flyTo: 'Leć do',
  flyToRiver: 'Leć nad rzekę',
  flyToLake: 'Leć nad jezioro',
  flyToMountain: 'Leć na górę',
  flyToCanal: 'Leć nad kanał',
  flyToWater: 'Leć nad akwen',
  flyToArea: 'Wleć na obszar',
  flyToProvince: 'Wleć do prowincji',
  flyToVoivodeship: 'Wleć do województwa',
  flyToState: 'Wleć do kraju związkowego',
  flyToCountry: 'Wleć do kraju',
  flyToRange: 'Wleć w góry',
  flyToRegion: 'Wleć do krainy',
  flyToIsland: 'Leć na wyspę',
  flyToAirport: 'Leć na lotnisko',
  flyToHistoric: 'Leć do miejsca historycznego',
  flyToDike: 'Leć do tamy',
  kindRiver: 'rzeka',
  alsoOver: 'także: {names}',
  kindLake: 'jezioro',
  kindMountain: 'góra',
  kindCanal: 'kanał',
  kindWater: 'akwen',
  kindArea: 'obszar',
  kindProvince: 'prowincja',
  kindVoivodeship: 'województwo',
  kindState: 'kraj związkowy',
  kindCountry: 'kraj',
  kindRange: 'pasmo górskie',
  kindRegion: 'kraina',
  kindIsland: 'wyspa',
  kindAirport: 'lotnisko',
  kindHistoric: 'miejsce historyczne',
  kindDike: 'tama',
  foundOne: 'znalezione',
  foundFew: 'znalezione',
  foundMany: 'znalezionych',
  level: 'Poziom',
  pause: 'Pauza',
  skip: 'Pomiń −10s',
  skipPractice: 'Pomiń +20s',
  modeFree: 'Na czas',
  modeFreeDesc: 'Znajdź jak najwięcej, poziom po poziomie',
  modeDiscover: 'Odkrywaj',
  modeDiscoverDesc: 'Lataj swobodnie: bez czasu, nazwy pojawiają się, gdy przelatujesz obok',
  howtoDiscover: '<b>Odkrywaj:</b> bez czasu i bez szukania. Każde miejsce to kropka; przeleć nad nią, żeby zobaczyć nazwę.',
  modeList: 'Znajdź wszystko',
  modeListDesc: '{n} {names} z holenderskiej listy {list}{extra}, jak najszybciej',
  modeListExtra: ' + znane miejsca',
  modeListDescSelection: '{n} najbardziej znanych miejsc, gór i wód tej mapy, jak najszybciej',
  howtoPracticeSelection: '<b>Znajdź wszystko:</b> {n} najbardziej znanych miejsc, gór i wód tej mapy. Znajdź je wszystkie jak najszybciej; pominięcie kosztuje 20 sekund, a nazwa wróci później.',
  modeListDescAll: 'Wszystkie miejsca, góry, rzeki i jeziora regionu ({n}), jak najszybciej',
  howtoPracticeAll: '<b>Znajdź wszystko:</b> wszystkie miejsca, góry, rzeki i jeziora regionu ({n}). Znajdź je wszystkie jak najszybciej; pominięcie kosztuje 20 sekund, a nazwa wróci później.',
  howtoPractice: '<b>Znajdź wszystko:</b> {n} {names}, które trzeba znać (holenderska lista {list}{extra}). Znajdź je wszystkie jak najszybciej; pominięcie kosztuje 20 sekund, a nazwa wróci później.',
  bestPractice: 'Najlepszy czas ({map}, znajdź wszystko): {t}',
  done: 'Wszystko znalezione!',
  timeLabel: 'czas',
  newBestTime: 'Nowy najlepszy czas!',
  bestTime: 'Najlepszy czas: {t}',
  groupPractise: 'Poćwicz jeszcze',
  groupFound: 'Znalezione',
  groupMissed: 'Nieznalezione',
  perfect: 'Nic nie pominięto i nigdzie nie trwało to długo. Brawo!',
  practiceExtra: ', uzupełniona o znane miejsca z prowincji',
  soundOn: 'Dźwięk wł.',
  soundOff: 'Dźwięk wył.',
  hintCity: 'Blisko! Szukaj migającej kropki',
  hintRiver: 'Blisko! Leć wzdłuż świecącej rzeki',
  hintLake: 'Blisko! Przeleć nad migającym jeziorem',
  hintMountain: 'Blisko! Szukaj migającego szczytu',
  hintCanal: 'Blisko! Leć wzdłuż świecącego kanału',
  hintWater: 'Blisko! Przeleć nad migającym akwenem',
  hintArea: 'Blisko! Wleć na migający obszar',
  hintAreaDeeper: 'Głębiej!',
  hintAirport: 'Blisko! Szukaj migającego samolotu',
  hintHistoric: 'Blisko! Szukaj migającej flagi',
  hintDike: 'Blisko! Leć wzdłuż świecącej tamy',
  followRiver: 'Leć wzdłuż rzeki: {p}%',
  followCanal: 'Leć wzdłuż kanału: {p}%',
  followDike: 'Leć wzdłuż tamy: {p}%',
  levelUp: 'Poziom {n}! +{bonus}',
  levelUpDetail: 'Mniejsze miejscowości, a kropka pojawia się później',
  levelUpDetailPhysical: 'Mniej znane miejsca, a pojawiają się później',
  paused: 'Pauza',
  resume: 'Graj dalej',
  quit: 'Do menu',
  timeUp: 'Koniec czasu!',
  placesFoundOne: 'znalezione miejsce',
  placesFoundFew: 'znalezione miejsca',
  placesFoundMany: 'znalezionych miejsc',
  namesOne: 'nazwa',
  namesFew: 'nazwy',
  namesMany: 'nazw',
  newBest: 'Nowy rekord!',
  bestShort: 'Rekord: {n}',
  playAgain: 'Zagraj jeszcze raz',
  menu: 'Wybierz inną grę',
  language: 'Język',
  mapSerbia: 'Serbia',
  mapNetherlands: 'Holandia',
  mapGermany: 'Niemcy',
  mapFinland: 'Finlandia',
  mapNewZealand: 'Nowa Zelandia',
  mapPoland: 'Polska',
  mapEurope: 'Europa',
  region: 'Obszar',
  modeListUnavailable: 'Niedostępne dla tej mapy',
  regionAllNetherlands: 'Cała Holandia',
  regionAllSerbia: 'Cała Serbia',
  regionVojvodina: 'Wojwodina',
  regionSumadija: 'Belgrad i Szumadia',
  regionWestSerbia: 'Zachodnia Serbia',
  regionEastSerbia: 'Wschodnia Serbia',
  regionSouthSerbia: 'Południowa Serbia',
  regionKosovo: 'Kosowo i Metochia',
  regionAllGermany: 'Całe Niemcy',
  regionNlNorth: 'Północ Holandii',
  regionNlEast: 'Wschód Holandii',
  regionNlWest: 'Zachód Holandii',
  regionNlSouth: 'Południe Holandii',
  groupLandsdelen: 'Regiony',
  groupProvinces: 'Prowincje',
  regionSchleswigHolstein: 'Szlezwik-Holsztyn i Hamburg',
  regionNiedersachsen: 'Dolna Saksonia i Brema',
  regionMecklenburg: 'Meklemburgia-Pomorze Przednie',
  regionBrandenburg: 'Brandenburgia i Berlin',
  regionSachsenAnhalt: 'Saksonia-Anhalt',
  regionSachsen: 'Saksonia',
  regionThueringen: 'Turyngia',
  regionNordrheinWestfalen: 'Nadrenia Północna-Westfalia',
  regionHessen: 'Hesja',
  regionRheinlandPfalz: 'Nadrenia-Palatynat',
  regionSaarland: 'Saara',
  regionBadenWuerttemberg: 'Badenia-Wirtembergia',
  regionBayern: 'Bawaria',
  credits: 'Dane mapy: © współtwórcy {osm}, {ne}, {gn}, {cbs}',
  inspiredBy: 'Zainspirowane grą {game} ({maker}, {platform}, 1984)',
  privacy: 'Anonimowe statystyki odwiedzin przez {goatcounter}, bez plików cookie; opinie przez {tally} (UE).',
  feedback: '💬 Twoja opinia',
  share: '🔗 Udostępnij',
  requestMap: 'Zaproponuj mapę',
  linkCopied: '✓ Link skopiowany',
  shareText: 'Leć helikopterem do miejsc na mapie i ucz się geografii!',
  shareScore: 'Mój wynik ({map}): {n}. Dasz radę więcej?',
  shareTime: 'Mój czas ({map}): {t}. Dasz radę szybciej?',
  feedbackPrivacy: 'Opinia jest wysyłana przez {tally} (UE).',
};

const srLatn: Record<StringKey, string> = {
  subtitle: 'Leti helikopterom do pravog mesta.',
  mapLabel: 'Karta',
  modeLabel: 'Način igre',
  howtoTitle: 'Kako se igra?',
  physicalOption: 'Planine, reke i jezera',
  physicalOptionWaters: 'Vode',
  physicalOptionWatersAreas: 'Vode i oblasti',
  physicalOptionAll: 'Planine, vode i oblasti',
  start: 'Počni',
  howtoFly: '<b>Letiš</b> strelicama / {keys} ili klikom tamo gde želiš da odeš. Na ekranu na dodir: prevlači prstom ili dodirni mesto.',
  howtoFlash: 'Kad se približiš, grad počinje da <b>treperi</b>. Preleti tačno preko njega.',
  howtoLevels: 'Na svakih <b>10 gradova</b>: +{bonus}, ali manja mesta i manje pomoći.',
  howtoPhysical: '<b>Reke:</b> leti <i>duž</i> reke dok se traka ne napuni. Jezera i planine: preleti preko njih.',
  howtoPhysicalWaters: '<b>Reke i kanali:</b> leti <i>duž</i> njih dok se traka ne napuni. Jezera i mora: preleti preko njih.',
  howtoPhysicalAreas: '<b>Oblasti</b> (provincije, ostrva, ...): uleti dobro <i>u</i> njih; dodir ivice nije dovoljan.',
  best: 'Rekord ({map}): {n} pronađeno',
  bestPhysical: 'Rekord ({map}, sa planinama, rekama i jezerima): {n} pronađeno',
  bestPhysicalWaters: 'Rekord ({map}, sa vodama): {n} pronađeno',
  bestPhysicalWatersAreas: 'Rekord ({map}, sa vodama i oblastima): {n} pronađeno',
  bestPhysicalAll: 'Rekord ({map}, sa planinama, vodama i oblastima): {n} pronađeno',
  flyTo: 'Leti do',
  flyToRiver: 'Leti do reke',
  flyToLake: 'Leti do jezera',
  flyToMountain: 'Leti do planine',
  flyToCanal: 'Leti do kanala',
  flyToWater: 'Leti do vode',
  flyToArea: 'Uleti u oblast',
  flyToProvince: 'Uleti u provinciju',
  flyToVoivodeship: 'Uleti u vojvodstvo',
  flyToState: 'Uleti u saveznu državu',
  flyToCountry: 'Uleti u zemlju',
  flyToRange: 'Uleti u planine',
  flyToRegion: 'Uleti u oblast',
  flyToIsland: 'Leti do ostrva',
  flyToAirport: 'Leti do aerodroma',
  flyToHistoric: 'Leti do istorijskog mesta',
  flyToDike: 'Leti do nasipa',
  kindRiver: 'reka',
  alsoOver: 'takođe: {names}',
  kindLake: 'jezero',
  kindMountain: 'planina',
  kindCanal: 'kanal',
  kindWater: 'voda',
  kindArea: 'oblast',
  kindProvince: 'provincija',
  kindVoivodeship: 'vojvodstvo',
  kindState: 'savezna država',
  kindCountry: 'zemlja',
  kindRange: 'planinski venac',
  kindRegion: 'oblast',
  kindIsland: 'ostrvo',
  kindAirport: 'aerodrom',
  kindHistoric: 'istorijsko mesto',
  kindDike: 'nasip',
  foundOne: 'pronađeno',
  foundFew: 'pronađeno',
  foundMany: 'pronađeno',
  level: 'Nivo',
  pause: 'Pauza',
  skip: 'Preskoči −10s',
  skipPractice: 'Preskoči +20s',
  modeFree: 'Protiv sata',
  modeFreeDesc: 'Pronađi što više, nivo po nivo',
  modeDiscover: 'Istraži',
  modeDiscoverDesc: 'Leti slobodno: nema vremena, nazivi se pojavljuju dok letiš pored njih',
  howtoDiscover: '<b>Istraži:</b> nema vremena i ništa ne tražiš. Svako mesto je tačka; preleti preko nje da vidiš naziv.',
  modeList: 'Pronađi sve',
  modeListDesc: '{n} {names} iz holandske {list}{extra}, što brže',
  modeListExtra: ' + poznata mesta',
  modeListDescSelection: '{n} najpoznatijih mesta, planina i voda ove karte, što brže',
  howtoPracticeSelection: '<b>Pronađi sve:</b> {n} najpoznatijih mesta, planina i voda ove karte. Pronađi ih sve što brže; preskakanje košta 20 sekundi i naziv se kasnije vraća.',
  modeListDescAll: 'Svih {n} mesta, planina, reka i jezera regiona, što brže',
  howtoPracticeAll: '<b>Pronađi sve:</b> svih {n} mesta, planina, reka i jezera regiona. Pronađi ih sve što brže; preskakanje košta 20 sekundi i naziv se kasnije vraća.',
  howtoPractice: '<b>Pronađi sve:</b> {n} {names} koje treba znati (holandska {list}{extra}). Pronađi ih sve što brže; preskakanje košta 20 sekundi i naziv se kasnije vraća.',
  bestPractice: 'Najbrže ({map}, pronađi sve): {t}',
  done: 'Sve pronađeno!',
  timeLabel: 'vreme',
  newBestTime: 'Novo najbolje vreme!',
  bestTime: 'Najbrže: {t}',
  groupPractise: 'Vežbaj još',
  groupFound: 'Pronađeno',
  groupMissed: 'Nije pronađeno',
  perfect: 'Ništa preskočeno i ništa nije dugo trajalo. Bravo!',
  practiceExtra: ', uz poznata mesta pokrajine',
  soundOn: 'Zvuk uključen',
  soundOff: 'Zvuk isključen',
  hintCity: 'Blizu si! Nađi tačku koja treperi',
  hintRiver: 'Blizu si! Prati reku koja svetli',
  hintLake: 'Blizu si! Preleti preko jezera koje treperi',
  hintMountain: 'Blizu si! Nađi vrh koji treperi',
  hintCanal: 'Blizu si! Prati kanal koji svetli',
  hintWater: 'Blizu si! Preleti preko vode koja treperi',
  hintArea: 'Blizu si! Uleti u oblast koja treperi',
  hintAreaDeeper: 'Dalje unutra!',
  hintAirport: 'Blizu si! Nađi avion koji treperi',
  hintHistoric: 'Blizu si! Nađi zastavu koja treperi',
  hintDike: 'Blizu si! Prati nasip koji svetli',
  followRiver: 'Prati reku: {p}%',
  followCanal: 'Prati kanal: {p}%',
  followDike: 'Prati nasip: {p}%',
  levelUp: 'Nivo {n}! +{bonus}',
  levelUpDetail: 'Manja mesta, a tačka se pojavljuje kasnije',
  levelUpDetailPhysical: 'Manje poznata mesta, koja se pojavljuju kasnije',
  paused: 'Pauza',
  resume: 'Nastavi',
  quit: 'Izlaz u meni',
  timeUp: 'Vreme je isteklo!',
  placesFoundOne: 'pronađeno mesto',
  placesFoundFew: 'pronađena mesta',
  placesFoundMany: 'pronađenih mesta',
  namesOne: 'naziv',
  namesFew: 'naziva',
  namesMany: 'naziva',
  newBest: 'Novi rekord!',
  bestShort: 'Rekord: {n}',
  playAgain: 'Igraj ponovo',
  menu: 'Izaberi drugu igru',
  language: 'Jezik',
  mapSerbia: 'Srbija',
  mapNetherlands: 'Holandija',
  mapGermany: 'Nemačka',
  mapFinland: 'Finska',
  mapNewZealand: 'Novi Zeland',
  mapPoland: 'Poljska',
  mapEurope: 'Evropa',
  region: 'Oblast',
  modeListUnavailable: 'Nije dostupno za ovu kartu',
  regionAllNetherlands: 'Cela Holandija',
  regionAllSerbia: 'Cela Srbija',
  regionVojvodina: 'Vojvodina',
  regionSumadija: 'Beograd i Šumadija',
  regionWestSerbia: 'Zapadna Srbija',
  regionEastSerbia: 'Istočna Srbija',
  regionSouthSerbia: 'Južna Srbija',
  regionKosovo: 'Kosovo i Metohija',
  regionAllGermany: 'Cela Nemačka',
  regionNlNorth: 'Sever Holandije',
  regionNlEast: 'Istok Holandije',
  regionNlWest: 'Zapad Holandije',
  regionNlSouth: 'Jug Holandije',
  groupLandsdelen: 'Oblasti',
  groupProvinces: 'Provincije',
  regionSchleswigHolstein: 'Šlezvig-Holštajn i Hamburg',
  regionNiedersachsen: 'Donja Saksonija i Bremen',
  regionMecklenburg: 'Meklenburg-Zapadno Pomorje',
  regionBrandenburg: 'Brandenburg i Berlin',
  regionSachsenAnhalt: 'Saksonija-Anhalt',
  regionSachsen: 'Saksonija',
  regionThueringen: 'Tiringija',
  regionNordrheinWestfalen: 'Severna Rajna-Vestfalija',
  regionHessen: 'Hesen',
  regionRheinlandPfalz: 'Rajna-Palatinat',
  regionSaarland: 'Sarland',
  regionBadenWuerttemberg: 'Baden-Virtemberg',
  regionBayern: 'Bavarska',
  credits: 'Podaci za mape: © saradnici {osm}, {ne}, {gn}, {cbs}',
  inspiredBy: 'Inspirisano igrom {game} ({maker}, {platform}, 1984)',
  privacy: 'Anonimna statistika poseta preko {goatcounter}, bez kolačića; utisci preko {tally} (EU).',
  feedback: '💬 Utisci i predlozi',
  share: '🔗 Podeli',
  requestMap: 'Zatraži mapu',
  linkCopied: '✓ Link kopiran',
  shareText: 'Leti helikopterom do mesta na mapi i nauči geografiju!',
  shareScore: 'Moj rezultat – {map}: {n}. Možeš li bolje?',
  shareTime: 'Moje vreme – {map}: {t}. Možeš li brže?',
  feedbackPrivacy: 'Utisci se šalju preko {tally} (EU).',
};

// ---------- Transliteration ----------

const LAT_TO_CYR: [string, string][] = [
  ['dž', 'џ'], ['lj', 'љ'], ['nj', 'њ'], ['a', 'а'], ['b', 'б'], ['c', 'ц'], ['č', 'ч'], ['ć', 'ћ'], ['d', 'д'],
  ['đ', 'ђ'], ['e', 'е'], ['f', 'ф'], ['g', 'г'], ['h', 'х'], ['i', 'и'], ['j', 'ј'], ['k', 'к'], ['l', 'л'],
  ['m', 'м'], ['n', 'н'], ['o', 'о'], ['p', 'п'], ['r', 'р'], ['s', 'с'], ['š', 'ш'], ['t', 'т'], ['u', 'у'],
  ['v', 'в'], ['z', 'з'], ['ž', 'ж'],
];
const CYR_TO_LAT = new Map(LAT_TO_CYR.map(([l, c]) => [c, l]));

/** Serbian Latin -> Cyrillic. Skips HTML tags, {placeholders} and &entities;. */
export function toCyrillic(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; ) {
    const ch = s[i];
    const close = ch === '<' ? '>' : ch === '{' ? '}' : ch === '&' ? ';' : null;
    if (close) {
      const end = s.indexOf(close, i);
      if (end > i) {
        out += s.slice(i, end + 1);
        i = end + 1;
        continue;
      }
    }
    const rest = s.slice(i, i + 2).toLowerCase();
    const hit = LAT_TO_CYR.find(([l]) => rest.startsWith(l));
    if (!hit) {
      out += ch;
      i++;
      continue;
    }
    const upper = ch !== ch.toLowerCase();
    out += upper ? hit[1].toUpperCase() : hit[1];
    i += hit[0].length;
  }
  return out;
}

/** Serbian Cyrillic -> Latin. */
export function toLatin(s: string): string {
  let out = '';
  for (const ch of s) {
    const lower = ch.toLowerCase();
    const lat = CYR_TO_LAT.get(lower);
    if (!lat) out += ch;
    else if (ch === lower) out += lat;
    else out += lat[0].toUpperCase() + lat.slice(1); // Љ -> Lj
  }
  return out;
}

// ---------- State ----------

const STORAGE_KEY = `${STORAGE_PREFIX}lang`;
let lang: Lang = detect();
const listeners: (() => void)[] = [];

function detect(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && LANGS.some((l) => l.id === saved)) return saved as Lang;
  } catch {
    /* no storage */
  }
  return fromBrowser(navigator.languages?.length ? navigator.languages : [navigator.language]);
}

/**
 * First supported language in the browser's preference list; English otherwise.
 * Serbian without a script (sr, sr-RS) is Cyrillic, the official script; sr-Latn is Latin.
 */
export function fromBrowser(prefs: readonly string[]): Lang {
  for (const raw of prefs) {
    const p = (raw || '').toLowerCase();
    if (p.startsWith('nl')) return 'nl';
    if (p.startsWith('de')) return 'de';
    if (p.startsWith('pl')) return 'pl';
    if (p.startsWith('sr')) return p.includes('latn') ? 'sr-Latn' : 'sr-Cyrl';
    if (p.startsWith('en')) return 'en';
  }
  return 'en';
}

export const getLang = () => lang;

export function setLang(next: Lang) {
  lang = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* not remembered */
  }
  document.documentElement.lang = next;
  for (const fn of listeners) fn();
}

export function onLangChange(fn: () => void) {
  listeners.push(fn);
}

/** Translated string; {name} placeholders are filled from params (never transliterated). */
export function t(key: StringKey, params: Record<string, string | number> = {}): string {
  let s = lang === 'en' ? en[key] : lang === 'nl' ? nl[key] : lang === 'de' ? de[key] : lang === 'pl' ? pl[key] : srLatn[key];
  if (lang === 'sr-Cyrl') s = toCyrillic(s);
  return s.replace(/\{(\w+)\}/g, (m, p: string) => (p in params ? String(params[p]) : m));
}

/** A string (without params) in every UI language, e.g. to size a button for the longest. */
export function tAll(key: StringKey): string[] {
  return [en[key], nl[key], de[key], pl[key], srLatn[key], toCyrillic(srLatn[key])];
}

/**
 * Plural form for a count. Serbian: 1, 21, 31… -> One; 2–4, 22–24… -> Few; others
 * (incl. 11–14) -> Many. Polish: the same, but only 1 itself is One (21 -> Many).
 * English, Dutch and German only distinguish 1.
 */
export function plural(base: 'placesFound' | 'found' | 'names', n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  const form =
    lang === 'en' || lang === 'nl' || lang === 'de'
      ? n === 1 ? 'One' : 'Many'
      : n === 1 || (lang !== 'pl' && mod10 === 1 && mod100 !== 11)
        ? 'One'
        : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
          ? 'Few'
          : 'Many';
  return t(`${base}${form}` as StringKey);
}

// ---------- Place names ----------

/**
 * How the current map's place names behave per language:
 * - 'sr-Latn': names are Serbian Latin (shown as-is, transliterated for Cyrillic);
 * - otherwise names are shown as-is, unless the table of the language (`serbian` in Cyrillic,
 *   `dutch`, `german`, `polish`, `english`) has another name.
 */
let nameScript: 'sr-Latn' | 'native' = 'native';
let serbianNames: Record<string, string> = {};
let dutchNames: Record<string, string> = {};
let germanNames: Record<string, string> = {};
let polishNames: Record<string, string> = {};
let englishNames: Record<string, string> = {};

export function setPlaceNames(
  script: 'sr-Latn' | 'native',
  serbian: Record<string, string> = {},
  dutch: Record<string, string> = {},
  german: Record<string, string> = {},
  polish: Record<string, string> = {},
  english: Record<string, string> = {},
) {
  nameScript = script;
  serbianNames = serbian;
  dutchNames = dutch;
  germanNames = german;
  polishNames = polish;
  englishNames = english;
}

export function placeName(name: string): string {
  if (lang === 'en') return englishNames[name] ?? name;
  if (nameScript === 'sr-Latn') return lang === 'sr-Cyrl' ? toCyrillic(name) : name;
  if (lang === 'nl') return dutchNames[name] ?? name;
  if (lang === 'de') return germanNames[name] ?? name;
  if (lang === 'pl') return polishNames[name] ?? name;
  const sr = serbianNames[name];
  if (!sr) return name;
  return lang === 'sr-Cyrl' ? sr : toLatin(sr);
}

// ---------- Flags (SVG: flag emoji don't render on Windows) ----------

let flagId = 0;

/**
 * Serbian state flag: red-blue-white with the lesser coat of arms (crowned red shield with
 * a white double-headed eagle), shifted towards the hoist. Simplified to read at ~21×14 px.
 */
const SERBIA_FLAG = (() => {
  const x = 43; // emblem centre: 1/7 of the flag length towards the hoist
  const gold = '#e7b53c';
  return [
    '<svg class="flag" viewBox="0 0 120 80" aria-hidden="true">',
    '<rect width="120" height="80" fill="#fff"/>',
    '<rect width="120" height="53.33" fill="#0c4076"/>',
    '<rect width="120" height="26.67" fill="#c6363c"/>',
    // Crown.
    `<path d="M${x - 12} 20 L${x - 13.5} 11 L${x - 6} 15.5 L${x} 8 L${x + 6} 15.5 L${x + 13.5} 11 L${x + 12} 20 Z" fill="${gold}"/>`,
    `<circle cx="${x}" cy="6.5" r="2" fill="${gold}"/>`,
    // Shield.
    `<path d="M${x - 14} 22 H${x + 14} V46 Q${x + 14} 60 ${x} 67 Q${x - 14} 60 ${x - 14} 46 Z" fill="#c6363c" stroke="${gold}" stroke-width="2"/>`,
    // Double-headed eagle: two heads, spread wings, body and tail.
    `<circle cx="${x - 4}" cy="28.5" r="2.6" fill="#fff"/><circle cx="${x + 4}" cy="28.5" r="2.6" fill="#fff"/>`,
    `<path d="M${x - 11.5} 31 Q${x - 12.5} 41 ${x - 6} 46 L${x - 3} 42 L${x - 3} 53 L${x} 58 L${x + 3} 53 L${x + 3} 42 L${x + 6} 46 Q${x + 12.5} 41 ${x + 11.5} 31 L${x + 5} 35 L${x + 2.5} 30.5 L${x} 33 L${x - 2.5} 30.5 L${x - 5} 35 Z" fill="#fff"/>`,
    '</svg>',
  ].join('');
})();
/** EU flag: a ring of twelve gold stars on blue. */
const EU_FLAG = (() => {
  const star = (cx: number, cy: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 0.55 : 1.3;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
    }).join(' ');
  const stars = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return `<polygon points="${star(15 + 6.5 * Math.sin(a), 10 - 6.5 * Math.cos(a))}"/>`;
  }).join('');
  return `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#039"/><g fill="#fc0">${stars}</g></svg>`;
})();
export function flagSvg(flag: Flag): string {
  if (flag === 'rs') return SERBIA_FLAG;
  if (flag === 'eu') return EU_FLAG;
  if (flag === 'request') {
    return '<svg class="flag" viewBox="0 0 9 6" aria-hidden="true"><rect x=".25" y=".25" width="8.5" height="5.5" fill="#eceae2" stroke="#8a8676" stroke-width=".5" stroke-dasharray="1 .6"/><text x="4.5" y="4.6" text-anchor="middle" font-size="4.6" font-weight="700" font-family="sans-serif" fill="#4a4738">?</text></svg>';
  }
  if (flag === 'de') {
    return '<svg class="flag" viewBox="0 0 9 6" aria-hidden="true"><rect width="9" height="6" fill="#ffce00"/><rect width="9" height="4" fill="#dd0000"/><rect width="9" height="2" fill="#000"/></svg>';
  }
  if (flag === 'pl') {
    return '<svg class="flag" viewBox="0 0 8 5" preserveAspectRatio="none" aria-hidden="true"><rect width="8" height="5" fill="#dc143c"/><rect width="8" height="2.5" fill="#fff"/></svg>';
  }
  if (flag === 'fi') {
    // Blue Nordic cross on white, 18:11 stretched to the same 3:2 box as the others.
    return '<svg class="flag" viewBox="0 0 18 11" preserveAspectRatio="none" aria-hidden="true"><rect width="18" height="11" fill="#fff"/><rect x="5" width="3" height="11" fill="#002f6c"/><rect y="4" width="18" height="3" fill="#002f6c"/></svg>';
  }
  if (flag === 'nl') {
    return '<svg class="flag" viewBox="0 0 9 6" aria-hidden="true"><rect width="9" height="6" fill="#21468b"/><rect width="9" height="4" fill="#fff"/><rect width="9" height="2" fill="#ae1c28"/></svg>';
  }
  if (flag === 'nz') {
    // Blue ensign: the Union Jack in the canton and the Southern Cross (four red stars, white edge).
    const stars = [[45, 24, 1.7], [45, 6.3, 1.5], [40.3, 13.3, 1.4], [50.4, 11.8, 1.3]]
      .map(([x, y, r]) => `<polygon points="${star(x, y, r)}" fill="#c8102e" stroke="#fff" stroke-width=".6"/>`)
      .join('');
    return `<svg class="flag" viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true"><rect width="60" height="30" fill="#012169"/><svg width="30" height="15" viewBox="0 0 60 30" preserveAspectRatio="none">${unionJack()}</svg>${stars}</svg>`;
  }
  // Stretched to the same 3:2 box as the Serbian flag so the two line up.
  return `<svg class="flag" viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true">${unionJack()}</svg>`;
}

/** Five-pointed star around (cx, cy) with outer radius r, as polygon points. */
const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.4 : r;
    return `${(cx + d * Math.cos(a)).toFixed(2)},${(cy + d * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

/** The Union Jack in a 60×30 box (the British flag, and the canton of New Zealand's). */
function unionJack() {
  const id = `gb-clip-${flagId++}`;
  return `<clipPath id="${id}"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath><rect width="60" height="30" fill="#012169"/><path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0L60,30M60,0L0,30" clip-path="url(#${id})" stroke="#c8102e" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#c8102e" stroke-width="6"/>`;
}
