// Builds the Dutch place lists: the curated list for the whole country plus municipality seats
// (OpenStreetMap) and larger villages (GeoNames, >= MIN_POP inhabitants), and one list per
// province. Run after `npm run build:map` (it uses the province shapes from geo.json).
//
//   npm run build:places
//
// Writes src/maps/netherlands/cities.json, src/maps/nl-<province>/cities.json and the province
// manifest src/maps/nl-provinces.json. Downloads are cached in .cache/.
// Also splits the Serbian places (src/maps/serbia/cities.json) into the Serbian regions:
// src/maps/rs-<region>/cities.json and the manifest src/maps/rs-regions.json.
// Germany: towns and cities from OpenStreetMap (population from GeoNames where OSM has none)
// into src/maps/germany/ and src/maps/de-<region>/, the name translations into
// src/maps/germany/names.{en,nl,pl,sr}.json and the manifest src/maps/de-regions.json.
// Finland: towns and cities from OpenStreetMap into src/maps/finland/, with the translations
// in src/maps/finland/names.{en,nl,de,pl,sr}.json.
// New Zealand: towns from OpenStreetMap into src/maps/new-zealand/ (the Chatham Islands moved
// into their inset, see scripts/insets.mjs), translations in src/maps/new-zealand/names.*.json.
// Poland: towns and cities from OpenStreetMap into src/maps/poland/, with the translations in
// src/maps/poland/names.{en,nl,de,sr}.json.
// United States: the state capitals and Washington, D.C. from Natural Earth into src/maps/usa/
// (Juneau and Honolulu moved into their insets), translations in src/maps/usa/names.*.json;
// the same country as a regular map: cities from Natural Earth into src/maps/usa-topo/.

import fs from 'node:fs/promises';
import path from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { PROVINCES, NL_REGIONS, SERBIA_REGIONS, GERMANY_REGIONS } from './provinces.mjs';
import { STATE_CODES, stateName } from '../data/physical/usa.mjs';
import { toCyrillic, latinLeft, osmSerbian, addFeatureNames, SERBIAN_FEATURE_NAMES, finnishToSerbian, isMaori, maoriToSerbian, polishToSerbian, germanToSerbian } from './serbian.mjs';
import { INSETS, shiftOsm, shiftPoint } from './insets.mjs';
import { overpass } from './overpass.mjs';
import { ROOT, NZ_BBOX, cachedDownload, cachedJson, insideRing } from './lib.mjs';

const MIN_POP = 2000;
/** In the whole-country map the added places only come up from this level on. */
const EXTRA_MIN_LEVEL = 6;
/** Places closer than this to an already listed place are taken to be the same place. */
const SAME_PLACE_KM = 2;
/** Listed as a populated place in GeoNames, but not a town or village. */
const NOT_A_PLACE = new Set(['Oostvaardersdiep']);
/** OSM population tag as a number: "48.984" (Dutch thousands separator), "ca. 5000"; 0 if none. */
const osmPop = (tag) => parseInt((tag ?? '').replace(/\D/g, ''), 10) || 0;

/** Municipality seats tagged with the population of the whole municipality. */
const POP_FIX = { 'Velsen-Zuid': 1500, Borssele: 1500 };

/** GeoNames country dump (populated places with population), default the Netherlands. */
async function geonames(minPop = MIN_POP, country = 'NL') {
  const zip = await cachedDownload(`geonames-${country}.zip`, `https://download.geonames.org/export/dump/${country}.zip`);
  const text = strFromU8(unzipSync(new Uint8Array(zip))[`${country}.txt`]);
  return text
    .split('\n')
    .map((l) => l.split('\t'))
    .filter((c) => c[6] === 'P' && c[7] !== 'PPLX' && +c[14] >= minPop)
    // Villages without a known population rank last.
    .map((c) => ({ name: c[1], lat: +c[4], lon: +c[5], pop: +c[14] || 100, source: 'geonames' }));
}

/** Municipality seats ("admin_centre" of every gemeente) from OpenStreetMap. */
async function seats() {
  const query = `[out:json][timeout:300];
area["ISO3166-1"="NL"]["admin_level"="2"]->.a;
rel(area.a)["boundary"="administrative"]["admin_level"="8"]->.g;
node(r.g:"admin_centre");
out;`;
  return (await overpass('netherlands-seats', query))
    .elements.filter((e) => e.type === 'node' && e.tags?.name && e.lon > 3) // not the Caribbean
    .map((e) => ({ name: e.tags.name, lat: e.lat, lon: e.lon, pop: osmPop(e.tags.population) || 1500, source: 'seat' }));
}

// ---------- geometry ----------

const R = 6371;
const D = Math.PI / 180;
const km = (a, b) => R * Math.hypot((b.lon - a.lon) * D * Math.cos(((a.lat + b.lat) / 2) * D), (b.lat - a.lat) * D);

const insidePolys = (pt, polys) => polys.some((poly) => insideRing(pt, poly[0]) && !poly.slice(1).some((h) => insideRing(pt, h)));
/** Distance (km) from a point to the nearest vertex of the polygons: fallback for coastal places. */
const nearDistance = (p, polys) => Math.min(...polys.flat(2).map(([lon, lat]) => km(p, { lon, lat })));
/** Zoom of a sub-map: `share` of the larger side (km) of its bbox, within [min, max]. */
function viewKmOf([w, s, e, n], share, min, max) {
  const widthKm = (e - w) * 111 * Math.cos(((s + n) / 2) * D);
  const heightKm = (n - s) * 111;
  return Math.round(Math.min(max, Math.max(min, share * Math.max(widthKm, heightKm))));
}

/**
 * Writes a map's name tables (`names.<lang>.json`). The Serbian one also gets the physical
 * features' names (scripts/build-physical.mjs adds them too, so either build can run alone).
 */
async function writeNames(id, tables) {
  const { locale } = SERBIAN_FEATURE_NAMES[id];
  try {
    addFeatureNames(id, tables.sr, JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', id, 'physical.json'), 'utf8')));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  const latin = Object.entries(tables.sr).filter(([, v]) => latinLeft(v));
  if (latin.length) console.warn(`  ! Latin letters in Serbian names: ${latin.map(([k, v]) => `${k}: ${v}`).join(', ')}`);
  for (const [lang, table] of Object.entries(tables)) {
    const sorted = Object.fromEntries(Object.entries(table).sort(([a], [b]) => a.localeCompare(b, locale)));
    await fs.writeFile(path.join(ROOT, 'src', 'maps', id, `names.${lang}.json`), JSON.stringify(sorted, null, 2) + '\n');
  }
}

// ---------- build ----------

const curated = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'netherlands-cities.json'), 'utf8'));
/** Basislijst mode, province maps: well-known places added to the basislijst ones (see _about). */
const provinceLists = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'province-lists.json'), 'utf8'));
const provinces = [];
for (const p of PROVINCES) {
  const geo = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', p.id, 'geo.json'), 'utf8'));
  provinces.push({ ...p, home: geo.home, bbox: geo.bbox });
}
/** Province of a place: the one containing it, else (coast, islands) the nearest one. */
function provinceOf(place) {
  const pt = [place.lon, place.lat];
  const hit = provinces.find((p) => insidePolys(pt, p.home));
  if (hit) return hit;
  return provinces.reduce((best, p) => (nearDistance(place, p.home) < nearDistance(place, best.home) ? p : best));
}

console.log('Building Dutch place lists');
const all = curated.map((c) => ({ ...c, source: 'curated' }));
let added = 0;
/** Adds a candidate unless it is already listed or is a district of a listed place. */
function addPlace(cand, extra) {
  if (NOT_A_PLACE.has(cand.name)) return false;
  if (POP_FIX[cand.name]) cand = { ...cand, pop: POP_FIX[cand.name] };
  // Same place already listed (curated names win: "Den Haag" over "The Hague")?
  if (all.some((c) => km(c, cand) < SAME_PLACE_KM || (c.name === cand.name && km(c, cand) < 6))) return false;
  // A district of a nearby place ("Almere Duin", "Leusden-Zuid"), not a place of its own.
  if (all.some((c) => (cand.name.startsWith(c.name + ' ') || cand.name.startsWith(c.name + '-')) && km(c, cand) < 10)) return false;
  all.push({ ...cand, ...extra });
  return true;
}
for (const cand of [...(await seats()), ...(await geonames())]) {
  if (addPlace(cand, { extra: true })) added++;
}
for (const c of all) c.province = provinceOf(c);

// Small provinces: also smaller villages, in the province's own list only (not the whole country).
let small = 0;
const lowPop = provinces.filter((p) => p.minPop !== undefined && p.minPop < MIN_POP);
if (lowPop.length) {
  for (const cand of await geonames(Math.min(...lowPop.map((p) => p.minPop)))) {
    if (cand.pop >= MIN_POP) continue;
    const p = provinceOf(cand);
    if (!lowPop.includes(p) || cand.pop < p.minPop) continue;
    if (addPlace(cand, { extra: true, provinceOnly: true, province: p })) small++;
  }
}
console.log(`  ${curated.length} curated + ${added} added${small ? ` + ${small} small villages (province maps only)` : ''} = ${all.length} places`);

const round4 = (v) => +v.toFixed(4);
const out = (c, name = c.name) => ({
  name,
  lat: round4(c.lat),
  lon: round4(c.lon),
  pop: c.pop,
  ...(c.level ? { level: c.level } : {}),
  // The curated places in levels 1-2 are the basislijst topografie: asked first.
  ...(c.level && c.level <= 2 ? { core: true, listed: true } : {}),
});

// Whole country: added places only from EXTRA_MIN_LEVEL; same names get the province, e.g. "Hengelo (O)".
const nameCount = {};
for (const c of all) if (!c.provinceOnly) nameCount[c.name] = (nameCount[c.name] || 0) + 1;
const nl = all.filter((c) => !c.provinceOnly).map((c) => {
  const name = c.extra && nameCount[c.name] > 1 ? `${c.name} (${c.province.abbr})` : c.name;
  return { ...out(c, name), ...(c.extra ? { minLevel: EXTRA_MIN_LEVEL } : {}) };
});
await fs.writeFile(path.join(ROOT, 'src', 'maps', 'netherlands', 'cities.json'), '[\n' + nl.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');

// Per province: every place in it; the capital is always in level 1.
const manifest = [];
for (const p of provinces) {
  const list = all.filter((c) => c.province === p);
  const capital = list.find((c) => c.name === p.capital);
  if (!capital) throw new Error(`Capital ${p.capital} not found in ${p.name}`);
  const seen = new Set();
  const cities = [];
  for (const c of list.sort((a, b) => b.pop - a.pop)) {
    if (seen.has(c.name)) continue; // same name twice in one province: keep the bigger one
    seen.add(c.name);
    cities.push({ ...out(c), ...(c === capital ? { level: 1 } : {}), ...(provinceLists[p.id]?.includes(c.name) ? { listed: true } : {}) });
  }
  const missing = (provinceLists[p.id] ?? []).filter((n) => !cities.some((c) => c.name === n));
  if (missing.length) throw new Error(`${p.name}: practice list names not found: ${missing.join(', ')}`);
  await fs.writeFile(path.join(ROOT, 'src', 'maps', p.id, 'cities.json'), '[\n' + cities.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');

  // Zoom: show under half of the province's larger side (within limits), so you have to fly.
  const viewKm = viewKmOf(p.bbox, 0.45, 40, 80);
  manifest.push({ id: p.id, name: p.name, viewKm, ...(p.time ? { time: p.time } : {}) });
  console.log(`  ${p.name.padEnd(14)} ${String(cities.length).padStart(3)} places (capital ${p.capital}), view ${viewKm} km`);
}

// Per landsdeel: the places of its province maps; every provincial capital in level 1; listed = basislijst + the provinces' lists. A name in two
// of its provinces gets the province, e.g. "Hengelo (O)".
const regionEntries = [];
for (const r of NL_REGIONS) {
  const own = r.provinces.map((id) => provinces.find((p) => p.id === id));
  const seen = new Set();
  const list = [];
  for (const c of all.filter((x) => own.includes(x.province)).sort((a, b) => b.pop - a.pop)) {
    const key = `${c.province.id}:${c.name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(c);
  }
  const capitals = new Set([...own.map((p) => p.capital), ...(r.capitals ?? [])]);
  const count = {};
  for (const c of list) count[c.name] = (count[c.name] || 0) + 1;
  const cities = list.map((c) => ({
    ...out(c, count[c.name] > 1 ? `${c.name} (${c.province.abbr})` : c.name),
    ...(capitals.has(c.name) ? { level: 1 } : {}),
    ...(provinceLists[c.province.id]?.includes(c.name) ? { listed: true } : {}),
  }));
  // Rank in its own province map, in the game's order there (listed first, then population).
  for (const p of own) {
    const inP = cities.filter((_, i) => list[i].province === p).sort((a, b) => Number(!!b.listed) - Number(!!a.listed) || b.pop - a.pop);
    inP.forEach((c, i) => (c.rank = i));
  }
  const missing = [...capitals].filter((n) => !cities.some((c) => c.name === n && c.level === 1));
  if (missing.length) throw new Error(`${r.name}: capitals not found: ${missing.join(', ')}`);
  await fs.mkdir(path.join(ROOT, 'src', 'maps', r.id), { recursive: true });
  await fs.writeFile(path.join(ROOT, 'src', 'maps', r.id, 'cities.json'), '[\n' + cities.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
  const geo = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', r.id, 'geo.json'), 'utf8'));
  const viewKm = viewKmOf(geo.bbox, 0.45, 40, 100);
  // The pool of a province map (10 + 10 per level) for each province.
  const pool = { first: 10 * own.length, step: 10 * own.length };
  regionEntries.push({ id: r.id, name: r.name, nameKey: r.nameKey, viewKm, pool, ...(r.time ? { time: r.time } : {}) });
  const listed = cities.filter((c) => c.listed).length;
  console.log(`  ${r.name.padEnd(16)} ${String(cities.length).padStart(3)} places, ${listed} listed, view ${viewKm} km`);
}
// Landsdelen first: they come above the provinces in the menu.
manifest.unshift(...regionEntries);
await fs.writeFile(path.join(ROOT, 'src', 'maps', 'nl-provinces.json'), JSON.stringify(manifest, null, 2) + '\n');

// ---------- Serbian regions ----------

const serbiaCities = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', 'serbia', 'cities.json'), 'utf8'));
const regions = [];
for (const r of SERBIA_REGIONS) {
  const geo = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', r.id, 'geo.json'), 'utf8'));
  regions.push({ ...r, home: geo.home, bbox: geo.bbox });
}
const regionOf = (c) => {
  const pt = [c.lon, c.lat];
  return regions.find((r) => insidePolys(pt, r.home)) ?? regions.reduce((best, r) => (nearDistance(c, r.home) < nearDistance(c, best.home) ? r : best));
};
const regionCities = new Map(regions.map((r) => [r, []]));
for (const c of serbiaCities) regionCities.get(regionOf(c)).push(c);
const regionManifest = [];
for (const r of regions) {
  const list = regionCities.get(r).sort((a, b) => b.pop - a.pop);
  if (!list.some((c) => c.name === r.capital)) throw new Error(`Capital ${r.capital} not found in ${r.name}`);
  const cities = list.map((c) => ({ ...c, ...(c.name === r.capital ? { level: 1 } : {}) }));
  await fs.writeFile(path.join(ROOT, 'src', 'maps', r.id, 'cities.json'), '[\n' + cities.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
  // Zoom: about half of the region's larger side (within limits), so you have to fly.
  const viewKm = viewKmOf(r.bbox, 0.5, 70, 130);
  regionManifest.push({ id: r.id, nameKey: r.nameKey, viewKm });
  console.log(`  ${r.name.padEnd(18)} ${String(cities.length).padStart(3)} places (capital ${r.capital}), view ${viewKm} km`);
}
await fs.writeFile(path.join(ROOT, 'src', 'maps', 'rs-regions.json'), JSON.stringify(regionManifest, null, 2) + '\n');

// ---------- Germany ----------

/** Whole Germany: towns from this size; region maps also smaller towns. */
const DE_MIN_POP = 20000;
const DE_REGION_MIN_POP = 10000;
/** Region maps, Find them all: the listed places of the region, topped up with the biggest. */
const DE_REGION_LIST = 20;

const germany = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'germany.json'), 'utf8'));
const deQuery = `[out:json][timeout:300];
area["ISO3166-1"="DE"]["admin_level"="2"]->.a;
node["place"~"^(city|town)$"](area.a);
out;`;
/** OSM population, or GeoNames' for the same place (OSM misses some, and has a few typos). */
const popLookup = (gnList) => (name, lat, lon, tag) => {
  const osm = osmPop(tag);
  const gn = gnList
    .filter((g) => g.name === name && km(g, { lat, lon }) < 8)
    .sort((a, b) => km(a, { lat, lon }) - km(b, { lat, lon }))[0]?.pop;
  if (!osm) return gn ?? 0;
  return gn && (osm > 3 * gn || gn > 3 * osm) ? gn : osm;
};
const dePop = popLookup(await geonames(1, 'DE'));
const deAll = (await overpass('germany-places', deQuery))
  .elements.filter((e) => e.tags?.name)
  .map((e) => {
    // name:de leaves out the Sorbian part ("Cottbus - Chóśebuz").
    const osmName = e.tags['name:de'] ?? e.tags.name;
    return { name: germany.rename[osmName] ?? osmName, lat: e.lat, lon: e.lon, pop: dePop(osmName, e.lat, e.lon, e.tags.population), sr: osmSerbian(e.tags, osmName) };
  })
  .filter((c) => c.pop >= DE_REGION_MIN_POP)
  .sort((a, b) => b.pop - a.pop);

const deRegions = [];
for (const r of GERMANY_REGIONS) {
  const geo = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', r.id, 'geo.json'), 'utf8'));
  deRegions.push({ ...r, home: geo.home, bbox: geo.bbox });
}
for (const c of deAll) {
  const pt = [c.lon, c.lat];
  c.region = deRegions.find((r) => insidePolys(pt, r.home)) ?? deRegions.reduce((best, r) => (nearDistance(c, r.home) < nearDistance(c, best.home) ? r : best));
}
const missingDe = germany.listed.filter((n) => !deAll.some((c) => c.name === n));
if (missingDe.length) throw new Error(`Germany: listed places not found: ${missingDe.join(', ')}`);
const deOut = (c, name = c.name) => ({ name, lat: round4(c.lat), lon: round4(c.lon), pop: c.pop, ...(germany.listed.includes(c.name) ? { listed: true } : {}) });

console.log('Building German place lists');
// Whole country: same names get the region, e.g. "Friedberg (BY)".
const deCountry = deAll.filter((c) => c.pop >= DE_MIN_POP);
const deCount = {};
for (const c of deCountry) deCount[c.name] = (deCount[c.name] || 0) + 1;
const deCities = deCountry.map((c) => deOut(c, deCount[c.name] > 1 ? `${c.name} (${c.region.abbr})` : c.name));
await fs.writeFile(path.join(ROOT, 'src', 'maps', 'germany', 'cities.json'), '[\n' + deCities.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(`  Germany ${deCities.length} places (${deCities.filter((c) => c.listed).length} listed)`);

const deManifest = [];
for (const r of deRegions) {
  const seen = new Set();
  const cities = [];
  for (const c of deAll.filter((x) => x.region === r)) {
    if (seen.has(c.name)) continue; // same name twice in one region: keep the bigger one
    seen.add(c.name);
    cities.push({ ...deOut(c), ...(c.name === r.capital ? { level: 1 } : {}) });
  }
  if (!cities.some((c) => c.name === r.capital)) throw new Error(`Capital ${r.capital} not found in ${r.name}`);
  for (const c of cities) if (cities.filter((x) => x.listed).length < DE_REGION_LIST) c.listed = true;
  await fs.writeFile(path.join(ROOT, 'src', 'maps', r.id, 'cities.json'), '[\n' + cities.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
  const viewKm = viewKmOf(r.bbox, 0.5, 60, 180);
  deManifest.push({ id: r.id, nameKey: r.nameKey, viewKm });
  console.log(`  ${r.name.padEnd(24)} ${String(cities.length).padStart(3)} places (capital ${r.capital}), view ${viewKm} km`);
}
await fs.writeFile(path.join(ROOT, 'src', 'maps', 'de-regions.json'), JSON.stringify(deManifest, null, 2) + '\n');

// Translations: curated (data/germany.json); Serbian from OSM name:sr, else transcribed.
const names = { en: {}, nl: {}, pl: {}, sr: {} };
for (const [name, tr] of Object.entries(germany.names)) {
  for (const lang of ['en', 'nl', 'pl']) if (tr[lang]) names[lang][name] = tr[lang];
  if (tr.sr) names.sr[name] = toCyrillic(tr.sr);
}
/** Serbian name of one town: curated, else its own OSM name:sr, else transcribed. */
const deSr = (c) => germany.names[c.name]?.sr ? toCyrillic(germany.names[c.name].sr) : (c.sr ?? toCyrillic(germanToSerbian(c.name), { digraphs: false }));
// deAll runs big -> small: a name gets the biggest town's, not a smaller namesake's.
for (const c of deAll) names.sr[c.name] ??= deSr(c);
// Same-named places shown with their region ("Friedberg (BY)") keep that in every language.
for (const c of deCountry) {
  if (deCount[c.name] < 2) continue;
  const shown = `${c.name} (${c.region.abbr})`;
  for (const lang of ['en', 'nl', 'pl']) if (names[lang][c.name]) names[lang][shown] = `${names[lang][c.name]} (${c.region.abbr})`;
  names.sr[shown] = `${deSr(c)} (${c.region.abbr})`;
}
await writeNames('germany', names);
console.log(`  names: ${Object.keys(names.en).length} en, ${Object.keys(names.nl).length} nl, ${Object.keys(names.pl).length} pl, ${Object.keys(names.sr).length} sr`);

// ---------- Finland ----------

/** Whole Finland: towns from this size, and every town north of the Arctic Circle (Lapland). */
const FI_MIN_POP = 4000;
const ARCTIC_CIRCLE = 66.56;

const finland = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'finland.json'), 'utf8'));
const fiQuery = `[out:json][timeout:300];
area["ISO3166-1"="FI"]["admin_level"="2"]->.a;
node["place"~"^(city|town|village)$"](area.a);
out;`;
const fiPop = popLookup(await geonames(1, 'FI'));
const fiAll = (await overpass('finland-places', fiQuery))
  .elements.filter((e) => e.tags?.name && e.tags.place !== 'village')
  .map((e) => {
    // Finnish names, also where the Swedish one is the main name (Jakobstad: Pietarsaari).
    const osmName = e.tags['name:fi'] ?? e.tags.name;
    return { name: finland.rename[osmName] ?? osmName, lat: e.lat, lon: e.lon, pop: fiPop(e.tags.name, e.lat, e.lon, e.tags.population), sr: osmSerbian(e.tags, osmName) };
  })
  .filter((c) => c.pop >= FI_MIN_POP || c.lat >= ARCTIC_CIRCLE || finland.listed.includes(c.name))
  .sort((a, b) => b.pop - a.pop);
const missingFi = finland.listed.filter((n) => !fiAll.some((c) => c.name === n));
if (missingFi.length) throw new Error(`Finland: listed places not found: ${missingFi.join(', ')}`);

console.log('Building Finnish place list');
const fiSeen = new Set();
const fiCities = [];
/** OSM name:sr of the kept towns only (not of a dropped smaller namesake). */
const fiSr = {};
for (const c of fiAll) {
  if (fiSeen.has(c.name)) continue; // same name twice: keep the bigger one
  fiSeen.add(c.name);
  if (c.sr) fiSr[c.name] = c.sr;
  fiCities.push({ name: c.name, lat: round4(c.lat), lon: round4(c.lon), pop: c.pop, ...(finland.listed.includes(c.name) ? { listed: true } : {}) });
}
await fs.writeFile(path.join(ROOT, 'src', 'maps', 'finland', 'cities.json'), '[\n' + fiCities.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(`  Finland ${fiCities.length} places (${fiCities.filter((c) => c.listed).length} listed)`);

// Translations: curated (data/finland.json); Serbian from OSM name:sr, else transcribed (the
// physical features' names: see writeNames).
const fiNames = { en: {}, nl: {}, de: {}, pl: {}, sr: {} };
for (const c of fiCities) fiNames.sr[c.name] = toCyrillic(finnishToSerbian(c.name), { digraphs: false });
Object.assign(fiNames.sr, fiSr);
for (const [name, tr] of Object.entries(finland.names)) {
  for (const lang of ['en', 'nl', 'de', 'pl']) if (tr[lang]) fiNames[lang][name] = tr[lang];
  if (tr.sr) fiNames.sr[name] = toCyrillic(tr.sr);
}
await writeNames('finland', fiNames);
console.log(`  names: ${Object.keys(fiNames.en).length} en, ${Object.keys(fiNames.nl).length} nl, ${Object.keys(fiNames.de).length} de, ${Object.keys(fiNames.pl).length} pl, ${Object.keys(fiNames.sr).length} sr`);

// ---------- New Zealand ----------

/** Whole New Zealand: towns from this size. */
const NZ_MIN_POP = 3000;
/** A town this close to a place at least SUBURB_FACTOR times its size is a suburb of it. */
const SUBURB_KM = 8;
const SUBURB_FACTOR = 4;

const nz = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'new-zealand.json'), 'utf8'));
const nzInsets = INSETS['new-zealand'];
const nzQuery = `[out:json][timeout:300];
area["ISO3166-1"="NZ"]["admin_level"="2"]->.a;
node["place"~"^(city|town|village)$"](area.a);
out;`;
const nzPop = popLookup(await geonames(1, 'NZ'));
const inNz = (e) => [NZ_BBOX, ...nzInsets.map((i) => i.box)].some(([w, s, e2, n]) => e.lon >= w && e.lon <= e2 && e.lat >= s && e.lat <= n);
const nzRaw = await overpass('new-zealand-places', nzQuery);
// Population before the shift (GeoNames has the real position).
for (const e of nzRaw.elements) e.pop = nzPop(e.tags?.name, e.lat, e.lon, e.tags?.population);
// Excluded and renamed places by their real position (before the inset shift).
const at = (e) => ([name, lon, lat]) => e.tags.name === name && km(e, { lon, lat }) < 5;
for (const e of nzRaw.elements) if (e.tags?.name) e.shown = nz.rename.find(at(e))?.[3] ?? e.tags.name;
let nzAll = shiftOsm({ elements: nzRaw.elements.filter((e) => e.tags?.name && inNz(e) && !nz.exclude.some(at(e))) }, nzInsets)
  .elements.filter((e) => e.tags.place !== 'village' || nz.listed.includes(e.shown))
  .map((e) => ({ name: e.shown, lat: e.lat, lon: e.lon, pop: e.pop, sr: osmSerbian(e.tags, e.shown) }))
  .filter((c) => c.pop >= NZ_MIN_POP || nz.listed.includes(c.name))
  .sort((a, b) => b.pop - a.pop);
// Suburbs tagged as towns (Pāpāmoa, Taradale, …), unless listed.
nzAll = nzAll.filter((c) => nz.listed.includes(c.name) || !nzAll.some((o) => o.pop >= SUBURB_FACTOR * c.pop && km(o, c) < SUBURB_KM));
const missingNz = nz.listed.filter((n) => !nzAll.some((c) => c.name === n));
if (missingNz.length) throw new Error(`New Zealand: listed places not found: ${missingNz.join(', ')}`);

console.log('Building New Zealand place list');
const nzSeen = new Set();
const nzCities = [];
/** OSM name:sr of the kept towns only (not of a dropped smaller namesake). */
const nzSr = {};
for (const c of nzAll) {
  if (nzSeen.has(c.name)) continue; // same name twice: keep the bigger one
  nzSeen.add(c.name);
  if (c.sr) nzSr[c.name] = c.sr;
  nzCities.push({ name: c.name, lat: round4(c.lat), lon: round4(c.lon), pop: c.pop, ...(nz.listed.includes(c.name) ? { listed: true } : {}) });
}
await fs.writeFile(path.join(ROOT, 'src', 'maps', 'new-zealand', 'cities.json'), '[\n' + nzCities.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(`  New Zealand ${nzCities.length} places (${nzCities.filter((c) => c.listed).length} listed)`);

// Translations: curated (data/new-zealand.json); Serbian from OSM name:sr, else transcribed from
// Māori (the physical features' names: see writeNames).
const nzNames = { nl: {}, de: {}, pl: {}, sr: {} };
for (const c of nzCities) if (isMaori(c.name)) nzNames.sr[c.name] = toCyrillic(maoriToSerbian(c.name));
Object.assign(nzNames.sr, nzSr);
for (const [name, tr] of Object.entries(nz.names)) {
  for (const lang of ['nl', 'de', 'pl']) if (tr[lang]) nzNames[lang][name] = tr[lang];
  if (tr.sr) nzNames.sr[name] = toCyrillic(tr.sr);
}
await writeNames('new-zealand', nzNames);
const nzUntranslated = nzCities.filter((c) => !nzNames.sr[c.name]).map((c) => c.name);
console.log(`  names: ${Object.keys(nzNames.nl).length} nl, ${Object.keys(nzNames.de).length} de, ${Object.keys(nzNames.pl).length} pl, ${Object.keys(nzNames.sr).length} sr${nzUntranslated.length ? `; no Serbian name: ${nzUntranslated.join(', ')}` : ''}`);

// ---------- Poland ----------

/** Whole Poland: towns from this size. */
const PL_MIN_POP = 15000;
/** Thins out Upper Silesia and the suburbs: a town this close to a place PL_SUBURB_FACTOR times its size. */
const PL_SUBURB_KM = 10;
const PL_SUBURB_FACTOR = 3;

const poland = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'poland.json'), 'utf8'));
const plQuery = `[out:json][timeout:300];
area["ISO3166-1"="PL"]["admin_level"="2"]->.a;
node["place"~"^(city|town)$"](area.a);
out;`;
const plPop = popLookup(await geonames(1, 'PL'));
let plAll = (await overpass('poland-places', plQuery))
  .elements.filter((e) => e.tags?.name)
  .map((e) => ({ name: e.tags.name, lat: e.lat, lon: e.lon, pop: plPop(e.tags.name, e.lat, e.lon, e.tags.population), sr: osmSerbian(e.tags, e.tags.name) }))
  .filter((c) => c.pop >= PL_MIN_POP || poland.listed.includes(c.name))
  .sort((a, b) => b.pop - a.pop);
// Unless listed (Sosnowiec, Bytom, Zabrze, Sopot stay).
plAll = plAll.filter((c) => poland.listed.includes(c.name) || !plAll.some((o) => o.pop >= PL_SUBURB_FACTOR * c.pop && km(o, c) < PL_SUBURB_KM));
const missingPl = poland.listed.filter((n) => !plAll.some((c) => c.name === n));
if (missingPl.length) throw new Error(`Poland: listed places not found: ${missingPl.join(', ')}`);

console.log('Building Polish place list');
const plSeen = new Set();
const plCities = [];
/** OSM name:sr of the kept towns only (not of a dropped smaller namesake). */
const plSr = {};
for (const c of plAll) {
  if (plSeen.has(c.name)) continue; // same name twice: keep the bigger one
  plSeen.add(c.name);
  if (c.sr) plSr[c.name] = c.sr;
  plCities.push({ name: c.name, lat: round4(c.lat), lon: round4(c.lon), pop: c.pop, ...(poland.listed.includes(c.name) ? { listed: true } : {}) });
}
await fs.writeFile(path.join(ROOT, 'src', 'maps', 'poland', 'cities.json'), '[\n' + plCities.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(`  Poland ${plCities.length} places (${plCities.filter((c) => c.listed).length} listed)`);

// Translations: curated (data/poland.json); Serbian from OSM name:sr, else transcribed (the
// physical features' names: see writeNames).
const plNames = { en: {}, nl: {}, de: {}, sr: {} };
for (const c of plCities) plNames.sr[c.name] = toCyrillic(polishToSerbian(c.name));
Object.assign(plNames.sr, plSr);
for (const [name, tr] of Object.entries(poland.names)) {
  for (const lang of ['en', 'nl', 'de']) if (tr[lang]) plNames[lang][name] = tr[lang];
  if (tr.sr) plNames.sr[name] = toCyrillic(tr.sr);
}
await writeNames('poland', plNames);
console.log(`  names: ${Object.keys(plNames.en).length} en, ${Object.keys(plNames.nl).length} nl, ${Object.keys(plNames.de).length} de, ${Object.keys(plNames.sr).length} sr`);

// ---------- United States ----------

/** Capitals in play at level 1 (default pool: by population), whatever their size. */
const US_LEVEL_1 = ['Washington, D.C.'];

const usa = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'usa.json'), 'utf8'));
const usPlaces = await cachedJson('ne_10m_populated_places.geojson', 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places.geojson');
console.log('Building US capitals');
const usCities = usPlaces.features
  .filter((f) => f.properties.ADM0_A3 === 'USA' && ['Admin-1 capital', 'Admin-0 capital'].includes(f.properties.FEATURECLA))
  .map((f) => {
    const p = f.properties;
    const name = usa.rename[p.NAME] ?? p.NAME;
    const [lon, lat] = shiftPoint(INSETS.usa, ...f.geometry.coordinates);
    // POP_MAX: the metro area, which says best how well-known a capital is.
    return { name, lat: round4(lat), lon: round4(lon), pop: p.POP_MAX, listed: true, ...(US_LEVEL_1.includes(name) ? { level: 1 } : {}) };
  })
  .sort((a, b) => b.pop - a.pop);
if (usCities.length !== 51) throw new Error(`United States: ${usCities.length} capitals instead of 51`);
await fs.writeFile(path.join(ROOT, 'src', 'maps', 'usa', 'cities.json'), '[\n' + usCities.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(`  United States ${usCities.length} capitals`);

// Translations: curated (data/usa.json), for the capitals and the states (Serbian for all).
const usNames = { nl: {}, de: {}, pl: {}, sr: {} };
// The states are shown with their code ("California (CA)", data/physical/usa.mjs): so are their translations.
for (const [name, tr] of Object.entries(usa.names)) {
  const code = STATE_CODES[name] ? ` (${STATE_CODES[name]})` : '';
  const key = code ? stateName(name) : name;
  for (const lang of ['nl', 'de', 'pl']) if (tr[lang]) usNames[lang][key] = tr[lang] + code;
  if (tr.sr) usNames.sr[key] = toCyrillic(tr.sr) + code;
}
const usUntranslated = usCities.filter((c) => !usNames.sr[c.name]).map((c) => c.name);
if (usUntranslated.length) throw new Error(`United States: no Serbian name for ${usUntranslated.join(', ')}`);
await writeNames('usa', usNames);
console.log(`  names: ${Object.keys(usNames.nl).length} nl, ${Object.keys(usNames.de).length} de, ${Object.keys(usNames.pl).length} pl, ${Object.keys(usNames.sr).length} sr`);

// ---------- United States, regular map ----------

/** Cities from this size (Natural Earth POP_MAX: the metro area); capitals and listed places always. */
const US_MIN_POP = 200000;
/** A city this close to one at least US_SUBURB_FACTOR times its size lies in that one's metro area. */
const US_SUBURB_KM = 60;
const US_SUBURB_FACTOR = 3;
/** Map area (build-map), after the insets have moved Alaska and Hawaii in. */
const US_BBOX = [-140, 15, -60, 53];

const usTopo = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'usa-topo.json'), 'utf8'));
console.log('Building US cities');
/** "Ft.  Worth" -> "Fort Worth" (Natural Earth names have double spaces). */
const usName = (ne) => {
  const tidy = ne.replace(/\s+/g, ' ');
  return usTopo.rename[tidy] ?? tidy;
};
const usCandidates = usPlaces.features
  .filter((f) => f.properties.ADM0_A3 === 'USA')
  .map((f) => {
    const p = f.properties;
    const [rawLon, rawLat] = f.geometry.coordinates;
    const [lon, lat] = shiftPoint(INSETS.usa, rawLon, rawLat);
    const code = STATE_CODES[p.ADM1NAME] ?? 'DC';
    return { name: usName(p.NAME), code, lat, lon, rawLat, rawLon, pop: p.POP_MAX, capital: ['Admin-1 capital', 'Admin-0 capital'].includes(p.FEATURECLA) };
  })
  .filter((c) => !usTopo.exclude.includes(c.name) && !usTopo.exclude.includes(`${c.name} (${c.code})`))
  .filter((c) => c.lon >= US_BBOX[0] && c.lon <= US_BBOX[2] && c.lat >= US_BBOX[1] && c.lat <= US_BBOX[3])
  .sort((a, b) => b.pop - a.pop);
/** Listed as "Portland" (the biggest of that name) or with its state code ("Columbus (OH)"). */
const usListed = (c) =>
  usTopo.listed.includes(`${c.name} (${c.code})`) ||
  (usTopo.listed.includes(c.name) && !usCandidates.some((o) => o.name === c.name && o.pop > c.pop));
const usKept = usCandidates.filter(
  (c) =>
    c.capital ||
    usListed(c) ||
    (c.pop >= US_MIN_POP && !usCandidates.some((o) => o.pop >= US_SUBURB_FACTOR * c.pop && km(o, c) < US_SUBURB_KM)),
);
// A name shared by several cities: each with its state code (Portland (OR), Portland (ME)).
for (const c of usKept) c.shown = usKept.filter((o) => o.name === c.name).length > 1 ? `${c.name} (${c.code})` : c.name;
const usTopoCities = usKept.map((c) => ({
  name: c.shown,
  lat: round4(c.lat),
  lon: round4(c.lon),
  pop: c.pop,
  ...(usTopo.listed.includes(c.shown) ? { listed: true } : {}),
  ...(US_LEVEL_1.includes(c.shown) ? { level: 1 } : {}),
}));
const missingUs = usTopo.listed.filter((n) => !usTopoCities.some((c) => c.name === n));
if (missingUs.length) throw new Error(`United States (usa-topo): listed places not found: ${missingUs.join(', ')}`);
await fs.writeFile(path.join(ROOT, 'src', 'maps', 'usa-topo', 'cities.json'), '[\n' + usTopoCities.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
console.log(`  United States ${usTopoCities.length} cities (${usTopoCities.filter((c) => c.listed).length} listed)`);

// Translations: curated (data/usa-topo.json, the capitals' from data/usa.json); other Serbian
// names from OSM name:sr of the same city (by name, within 30 km of its real position).
const usSrQuery = `[out:json][timeout:300];
area["ISO3166-1"="US"]["admin_level"="2"]->.a;
node["place"~"^(city|town)$"]["name:sr"](area.a);
out;`;
const usOsm = (await overpass('usa-topo-places-sr', usSrQuery)).elements.filter((e) => e.tags?.name);
const usTopoNames = { nl: {}, de: {}, pl: {}, sr: {} };
for (const c of usKept) {
  const code = c.shown === c.name ? '' : ` (${c.code})`;
  const osm = usOsm
    .filter((e) => e.tags.name === c.name && km(e, { lat: c.rawLat, lon: c.rawLon }) < 30)
    .sort((a, b) => km(a, { lat: c.rawLat, lon: c.rawLon }) - km(b, { lat: c.rawLat, lon: c.rawLon }))[0];
  if (osm) usTopoNames.sr[c.shown] = osmSerbian(osm.tags, c.name) + code;
  // The capitals' names (data/usa.json) also serve their namesakes (Columbia (MO)).
  const tr = usTopo.names[c.name] ?? usa.names[c.name];
  if (!tr) continue;
  for (const lang of ['nl', 'de', 'pl']) if (tr[lang]) usTopoNames[lang][c.shown] = tr[lang] + code;
  if (tr.sr) usTopoNames.sr[c.shown] = toCyrillic(tr.sr) + code;
}
// The physical features (data/physical/usa-topo.mjs) but the states.
for (const [name, tr] of Object.entries(usTopo.names)) {
  if (usKept.some((c) => c.name === name)) continue;
  for (const lang of ['nl', 'de', 'pl']) if (tr[lang]) usTopoNames[lang][name] = tr[lang];
  if (tr.sr) usTopoNames.sr[name] = toCyrillic(tr.sr);
}
// The states, as on the states map ("California (CA)").
for (const [name, tr] of Object.entries(usa.names)) {
  if (!STATE_CODES[name]) continue;
  const code = ` (${STATE_CODES[name]})`;
  for (const lang of ['nl', 'de', 'pl']) if (tr[lang]) usTopoNames[lang][stateName(name)] = tr[lang] + code;
  if (tr.sr) usTopoNames.sr[stateName(name)] = toCyrillic(tr.sr) + code;
}
const usTopoUntranslated = usTopoCities.filter((c) => !usTopoNames.sr[c.name]).map((c) => c.name);
if (usTopoUntranslated.length) throw new Error(`United States (usa-topo): no Serbian name for ${usTopoUntranslated.join(', ')}`);
await writeNames('usa-topo', usTopoNames);
console.log(`  names: ${Object.keys(usTopoNames.nl).length} nl, ${Object.keys(usTopoNames.de).length} de, ${Object.keys(usTopoNames.pl).length} pl, ${Object.keys(usTopoNames.sr).length} sr`);
