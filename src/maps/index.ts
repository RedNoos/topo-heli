import provinces from './nl-provinces.json';
import regions from './rs-regions.json';
import germanRegions from './de-regions.json';
import { t, type NameLang, type PlaceNames, type StringKey } from '../i18n';
import type { MapDefinition, MapData, PhysicalData } from './types';

// Generated map files (scripts/build-map.mjs, build-places.mjs and build-physical.mjs), one folder
// per map; each is loaded only when its map (or the physical option) is picked.
type Loader = () => Promise<unknown>;
const geoFiles = import.meta.glob('./*/geo.json');
const cityFiles = import.meta.glob('./*/cities.json');
const physicalFiles = import.meta.glob('./*/physical.json');
const nameFiles = import.meta.glob('./*/names.*.json');
const json = async <T>(load: Loader) => ((await load()) as { default: T }).default;

/**
 * Loaders of map `id`'s files in src/maps/<id>/; its place-name tables (`names.<lang>.json`) come
 * from the folder of `namesFrom` (the German regions share Germany's).
 */
function files(id: string, namesFrom = id): Pick<MapDefinition, 'load' | 'loadPhysical' | 'loadNames'> {
  const geo = geoFiles[`./${id}/geo.json`];
  const cities = cityFiles[`./${id}/cities.json`];
  if (!geo || !cities) throw new Error(`Map ${id}: geo.json or cities.json missing`);
  const physical = physicalFiles[`./${id}/physical.json`];
  const names = Object.entries(nameFiles).flatMap(([file, load]) => {
    const m = /^\.\/(.+)\/names\.(\w+)\.json$/.exec(file);
    return m?.[1] === namesFrom ? [[m[2] as NameLang, load] as const] : [];
  });
  return {
    load: async () => ({ geo: await json<MapData['geo']>(geo), cities: await json<MapData['cities']>(cities) }),
    loadPhysical: physical ? () => json<PhysicalData>(physical) : undefined,
    loadNames: names.length
      ? async () => Object.fromEntries(await Promise.all(names.map(async ([lang, load]) => [lang, await json<Record<string, string>>(load)]))) as PlaceNames
      : undefined,
  };
}

// To add a map: add its id + settings to MAPS in scripts/build-map.mjs, run
// `npm run build:map -- <id>`, add a cities.json next to the generated geo.json
// and register it here with `...files('<id>')`.
export const MAPS: MapDefinition[] = [
  {
    id: 'serbia',
    flag: 'rs',
    nameKey: 'mapSerbia',
    allKey: 'regionAllSerbia',
    placeNames: 'sr-Latn',
    viewKm: 260,
    ...files('serbia'),
    // No official list: our own selection of 100 names (64 places, 36 waters and mountains).
    practice: true,
    practiceSizes: true,
    practiceList: 'selection',
  },
  {
    id: 'netherlands',
    flag: 'nl',
    nameKey: 'mapNetherlands',
    allKey: 'regionAllNetherlands',
    // Dutch names are kept in every language.
    placeNames: 'native',
    viewKm: 160,
    ...files('netherlands'),
    physicalKind: 'watersAreas',
    practice: true,
    practiceSizes: true,
  },
  {
    id: 'germany',
    flag: 'de',
    nameKey: 'mapGermany',
    allKey: 'regionAllGermany',
    // German names, translated where English, Dutch or Serbian has its own (Köln: Cologne, Keulen, Keln).
    placeNames: 'native',
    viewKm: 440,
    ...files('germany'),
    physicalKind: 'all',
    // No official list: our own selection of 100 names (60 places, 40 waters, mountains and areas).
    practice: true,
    practiceSizes: true,
    practiceList: 'selection',
  },
  {
    id: 'finland',
    flag: 'fi',
    nameKey: 'mapFinland',
    // Finnish names (Åland: Swedish), translated where a language has its own (Lappi: Lapland).
    placeNames: 'native',
    viewKm: 460,
    // 1270 km north to south: a faster helicopter instead of zooming out, so the towns stay readable.
    speed: 1.2,
    ...files('finland'),
    physicalKind: 'all',
    // No official list: our own selection of 100 names (60 places, 40 waters, mountains and areas).
    practice: true,
    practiceSizes: true,
    practiceList: 'selection',
  },
  {
    id: 'new-zealand',
    flag: 'nz',
    nameKey: 'mapNewZealand',
    // English names, official dual names where they exist (Aoraki / Mount Cook); translated
    // where a language has its own (North Island: Noordereiland).
    placeNames: 'native',
    viewKm: 500,
    // 1600 km from Cape Reinga to Stewart Island: a faster helicopter, as for Finland.
    speed: 1.35,
    ...files('new-zealand'),
    physicalKind: 'all',
    // No official list: our own selection of 100 names (60 places, 40 waters, mountains and areas).
    practice: true,
    practiceSizes: true,
    practiceList: 'selection',
  },
  {
    id: 'poland',
    flag: 'pl',
    nameKey: 'mapPoland',
    // Polish names, translated where a language has its own (Warszawa: Warsaw, Warschau, Varšava).
    placeNames: 'native',
    viewKm: 440,
    ...files('poland'),
    physicalKind: 'all',
    // No official list: our own selection of 100 names (60 places, 40 waters, mountains and areas).
    practice: true,
    practiceSizes: true,
    practiceList: 'selection',
  },
  {
    id: 'usa',
    flag: 'us',
    nameKey: 'mapUsa',
    allKey: 'regionUsaStates',
    // Both whole-country maps under one heading (state and region maps get their own later).
    group: 'groupAllUsa',
    // English names, translated where a language has its own (California: Kalifornien).
    placeNames: 'native',
    viewKm: 1200,
    // 6200 km wide with the insets: zoomed out a bit and a faster helicopter, so a flight to the
    // next target takes about as long as on Europe (~4.5 s at full speed).
    speed: 1.3,
    ...files('usa'),
    // Only the 50 states and their capitals (plus Washington, D.C.): the states are in every game.
    physicalAlways: true,
    // 12 capitals at level 1, all 51 from level 4 on (the states enter by their own level).
    pool: { first: 12, step: 13 },
    practice: true,
    practiceSizes: true,
    practiceList: 'states',
  },
  // The same country as a regular map: cities, and rivers, lakes, mountains and areas as the option.
  {
    id: 'usa-topo',
    nameKey: 'mapUsaTopo',
    parent: 'usa',
    group: 'groupAllUsa',
    placeNames: 'native',
    viewKm: 1200,
    speed: 1.3,
    ...files('usa-topo'),
    physicalKind: 'all',
    // No official list: our own selection of 100 names (60 cities, 40 waters, mountains and areas).
    practice: true,
    practiceSizes: true,
    practiceList: 'selection',
  },
  {
    id: 'europe',
    flag: 'eu',
    nameKey: 'mapEurope',
    placeNames: 'native',
    viewKm: 1300,
    ...files('europe'),
    // Countries, seas, rivers, mountain ranges and regions (Natural Earth).
    physicalKind: 'all',
    // The basislijst topografie of Europe: 37 cities in cities.json, the rest in physical.json.
    practice: true,
    practiceSizes: true,
  },
  // Netherlands per landsdeel and per province: only its places, the (provincial) capitals
  // always in level 1.
  ...provinces.map((p): MapDefinition => ({
    id: p.id,
    ...('nameKey' in p ? { nameKey: p.nameKey as StringKey } : { name: p.name }),
    parent: 'netherlands',
    group: 'nameKey' in p ? 'groupLandsdelen' : 'groupProvinces',
    placeNames: 'native',
    viewKm: p.viewKm,
    // Landsdelen: the pool of each of their provinces together.
    pool: 'pool' in p ? (p.pool as MapDefinition['pool']) : { first: 10, step: 10 },
    // Places lie close together on the screen: show them a bit later.
    reveal: 0.75,
    practice: true,
    time: 'time' in p ? (p.time as MapDefinition['time']) : undefined,
    ...files(p.id),
    physicalKind: 'areas' in p && p.areas ? 'watersAreas' : 'waters',
  })),
  // Serbia per region: only that region's places, its main city always in level 1.
  ...regions.map((r): MapDefinition => ({
    id: r.id,
    nameKey: r.nameKey as StringKey,
    parent: 'serbia',
    placeNames: 'sr-Latn',
    viewKm: r.viewKm,
    pool: { first: 8, step: 6 },
    reveal: 0.75,
    // No official list for Serbia: "Find them all" asks all of the region's places and features.
    practice: true,
    practiceList: 'all',
    ...files(r.id),
  })),
  // Germany per region (a Land, with the city state inside it): its places, capital in level 1.
  ...germanRegions.map((r): MapDefinition => ({
    id: r.id,
    nameKey: r.nameKey as StringKey,
    parent: 'germany',
    placeNames: 'native',
    viewKm: r.viewKm,
    pool: { first: 8, step: 8 },
    reveal: 0.75,
    // Find them all: the region's names of the 100, topped up with its biggest places.
    practice: true,
    practiceList: 'selection',
    ...files(r.id, 'germany'),
    physicalKind: 'all',
  })),
];

/** The map's name in the current language. */
export const mapName = (m: MapDefinition) => (m.nameKey ? t(m.nameKey) : (m.name ?? m.id));
/** The top-level map a (sub-)map belongs to, e.g. the Netherlands for a province. */
export const topMap = (m: MapDefinition) => MAPS.find((x) => x.id === m.parent) ?? m;
