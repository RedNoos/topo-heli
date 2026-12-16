// Builds physical-geography targets (rivers, lakes, mountains) from OpenStreetMap (Europe: Natural Earth).
//
//   npm run build:physical            -> every map in PHYSICAL
//   npm run build:physical -- serbia  -> one map
//
// Raw Overpass responses are cached in .cache/ (git-ignored, see overpass.mjs). Output goes to
// src/maps/<id>/physical.json (lon/lat; simplified).

import fs from 'node:fs/promises';
import path from 'node:path';
import { PROVINCES, NL_REGIONS, SERBIA_REGIONS, GERMANY_REGIONS } from './provinces.mjs';
import { toCyrillic, latinLeft, addFeatureNames, SERBIAN_FEATURE_NAMES } from './serbian.mjs';
import { INSETS, shiftGeoJSON, shiftOsm, shiftPoint } from './insets.mjs';
import { overpass as overpassRaw } from './overpass.mjs';
import { ROOT, CACHE, CBS_COUNTRY_INTERVAL, cbsLandFile, cachedJson, mapshaperRun, polygonsOf, linesOf, insideRing } from './lib.mjs';
import serbia from '../data/physical/serbia.mjs';
import germany from '../data/physical/germany.mjs';
import finland from '../data/physical/finland.mjs';
import newZealand from '../data/physical/new-zealand.mjs';
import poland from '../data/physical/poland.mjs';
import netherlands from '../data/physical/netherlands.mjs';
import europe from '../data/physical/europe.mjs';
import usa from '../data/physical/usa.mjs';
import usaTopo from '../data/physical/usa-topo.mjs';

/** Province maps: rivers with less than this inside the province are not asked. */
const MIN_PROVINCE_RIVER_KM = 8;
/** Region maps: a peak just outside the region is moved this far inside it. */
const MOUNTAIN_INSIDE_KM = 4;

// `level` is the game level from which the feature can be asked (1 = best known).
// Rivers: 'Name', ['Name', [minLon, minLat, maxLon, maxLat]] to keep only the parts in that
// box (for names shared by several rivers), or { name, osm: [OSM names], box? } when the shown
// river is made of differently named OSM rivers (e.g. Rijn = Bovenrijn + Nederrijn). Add
// `canals: true` when stretches of the river are tagged as canal in OSM, and `type: 'canal'`
// for canals (shown as "canal" in the game). `margin`: km beyond the border kept (default 2), for
// a border river that wanders across the simplified border (Tenojoki).
// Water areas (`waterAreas`): large waters played like lakes (fly over them), from an OSM
// relation and/or a rough outline; the land is cut out, so the shape follows the real coast and
// islands become holes (`inland: true`: only the lake's own islands, for a lake on Natural Earth
// land). `type: 'water'` for seas/estuaries ("water" in the game). Lakes: 'Name' or ['Shown name', 'OSM name']. Mountains: ['Range', 'OSM peak name'] or
// ['Range', { lat, lon, ele }] where OSM has no usable peak tag (coordinates taken from OSM
// nodes for that summit/range).
// The per-map configs are in data/physical/<map>.mjs.
const PHYSICAL = { serbia, germany, finland, 'new-zealand': newZealand, poland, netherlands, europe, usa, 'usa-topo': usaTopo };

// ---------- helpers ----------

const norm = (s) => s.normalize('NFC').toLowerCase();

/** Overpass answer (cached raw), with the map's insets shifted in (keys start with the map id). */
async function overpass(key, query) {
  const insets = Object.entries(INSETS).find(([id]) => key.startsWith(`${id}-`))?.[1];
  return shiftOsm(await overpassRaw(key, query), insets);
}

/** Targets of the map being built that were not found: the build fails before writing. */
let notFound = [];
/** Background water (`context` keys) only warns: it lists alternative spellings. */
function missing(what, key = '') {
  console.warn(`  ! ${what}`);
  if (!key.startsWith('context')) notFound.push(what);
}

/** Builds a regex alternation matching Latin and Cyrillic spellings. */
const nameRegex = (names) => `^(${names.flatMap((n) => [n, toCyrillic(n)]).join('|')})$`;

const NAME_KEYS = ['name', 'name:sr', 'name:sr-Latn'];
/** Finds which configured name an OSM element carries (any of the name keys). */
function matchName(tags, names) {
  for (const key of NAME_KEYS) {
    const v = tags?.[key];
    if (!v) continue;
    const hit = names.find((n) => norm(n) === norm(v) || norm(toCyrillic(n)) === norm(v));
    if (hit) return hit;
  }
  return null;
}

function areaQuery(cfg) {
  return cfg.areas.map((cc, i) => `area["ISO3166-1"="${cc}"]["admin_level"="2"]->.a${i};`).join('\n');
}
const inAreas = (cfg, filter, keys = cfg.nameKeys ?? NAME_KEYS) =>
  cfg.areas.map((_, i) => keys.map((k) => `${filter}["${k}"~"__RE__",i](area.a${i});`).join('\n')).join('\n');

/**
 * The playable country (from the map's geo.json) grown by `km`, as a clip layer: keeps
 * rivers inside the country, while border rivers (Danube, Drina…) are not chopped up.
 */
async function countryClip(id, km) {
  const geo = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', id, 'geo.json'), 'utf8'));
  const home = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: geo.home } }] };
  return simplifyGeo(home, `-buffer radius=${km}km`);
}

/** The playable country itself (no margin): drawing layers are clipped to exactly this. */
async function homeShape(id) {
  const geo = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', id, 'geo.json'), 'utf8'));
  return { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: geo.home } }] };
}

/** Clips lon/lat lines or polygons to the country, for drawing without a per-frame clip. */
async function clipToHome(id, geometries, kind) {
  if (!geometries.length) return [];
  const features = geometries.map((coordinates) => ({
    type: 'Feature',
    properties: {},
    geometry: { type: kind === 'line' ? 'LineString' : 'Polygon', coordinates },
  }));
  const fc = await mapshaperRun('-i in.json -clip home.json', { 'in.json': { type: 'FeatureCollection', features }, 'home.json': await homeShape(id) });
  return round(kind === 'line' ? linesOf(fc) : polygonsOf(fc));
}

const simplifyGeo = (fc, cmd) => mapshaperRun(`-i in.json ${cmd}`, { 'in.json': fc });

const round = (c) => (typeof c[0] === 'number' ? [+c[0].toFixed(4), +c[1].toFixed(4)] : c.map(round));
const byLevel = (obj = {}) => Object.entries(obj).flatMap(([level, list]) => list.map((item) => ({ level: +level, item })));

// ---------- builders ----------

async function buildRivers(id, cfg, key = 'rivers', waterways = 'river|canal') {
  const entries = byLevel(cfg.rivers).map(({ level, item }) => {
    if (typeof item === 'string') return { level, name: item, osm: [item] };
    if (Array.isArray(item)) return { level, name: item[0], osm: [item[0]], box: item[1] };
    return { level, name: item.name, osm: item.osm ?? [item.name], box: item.box, canals: item.canals, type: item.type, margin: item.margin };
  });
  if (!entries.length) return [];
  const osmNames = [...new Set(entries.flatMap((e) => e.osm))];
  const re = nameRegex(osmNames);
  const inBox = (box, [x, y]) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];
  const [w, so, e, n] = cfg.bbox;
  const query = `[out:json][timeout:300];\n${areaQuery(cfg)}\n(\n${inAreas(cfg, `way["waterway"~"^(${waterways})$"]`).replaceAll('__RE__', re)}\n${inAreas(cfg, `relation["waterway"~"^(${waterways})$"]`).replaceAll('__RE__', re)}\n);\nout geom(${so},${w},${n},${e});`;
  const data = await overpass(`${id}-${key}-v4`, query);

  const features = [];
  // Way id -> { river, coords }. A way can come in directly and as a relation member: keep it once,
  // otherwise its length would count twice when following the river.
  const ways = new Map();
  const add = (wayId, osmName, geometry, waterway) => {
    const coords = (geometry ?? []).filter(Boolean).map((p) => [p.lon, p.lat]);
    if (coords.length < 2 || ways.has(wayId)) return;
    const entry = entries.find(
      (en) =>
        en.osm.includes(osmName) &&
        (!en.box || coords.some((c) => inBox(en.box, c))) &&
        (waterway !== 'canal' || en.canals || key !== 'rivers'),
    );
    if (entry) ways.set(wayId, { river: entry.name, coords });
  };
  // Named ways first, then relation members.
  for (const el of data.elements) {
    const osmName = matchName(el.tags, osmNames);
    if (osmName && el.type === 'way') add(el.id, osmName, el.geometry, el.tags.waterway);
  }
  for (const el of data.elements) {
    const osmName = matchName(el.tags, osmNames);
    if (!osmName || el.type !== 'relation') continue;
    // Side streams (e.g. unnamed side channels of the Rhein relation) are not the river itself.
    for (const m of el.members ?? []) if (m.type === 'way' && m.role !== 'side_stream') add(m.ref, osmName, m.geometry, el.tags.waterway);
  }
  if (!ways.size) {
    missing(`no waterways found for ${key}`, key);
    return [];
  }
  for (const { river, coords } of ways.values()) {
    features.push({ type: 'Feature', properties: { feat: river }, geometry: { type: 'LineString', coordinates: coords } });
  }
  // Clipped per margin: 2 km, or more for a border river that wanders across the simplified border.
  const marginOf = (river) => entries.find((en) => en.name === river)?.margin ?? 2;
  const fc = { features: [] };
  for (const margin of new Set(features.map((x) => marginOf(x.properties.feat)))) {
    const out = await mapshaperRun(
      '-i in.json -clip clip.json -dissolve feat -simplify interval=400',
      { 'in.json': { type: 'FeatureCollection', features: features.filter((x) => marginOf(x.properties.feat) === margin) }, 'clip.json': await countryClip(id, margin) },
    );
    fc.features.push(...out.features);
  }
  const result = [];
  for (const { level, name, box, type } of entries) {
    const f = fc.features.find((x) => x.properties.feat === name);
    if (!f) {
      missing(`river not found: ${name}`, key);
      continue;
    }
    const g = f.geometry;
    let lines = g.type === 'LineString' ? [g.coordinates] : g.coordinates;
    if (box) lines = lines.filter((l) => l.some((c) => inBox(box, c)));
    result.push({ name, level, ...(type ? { type } : {}), lines: round(lines) });
  }
  return result;
}

async function buildLakes(id, cfg, key = 'lakes') {
  const entries = byLevel(cfg.lakes).map(({ level, item }) =>
    Array.isArray(item) ? { level, item: item[1], shown: item[0] } : { level, item, shown: item },
  );
  if (!entries.length) return [];
  const names = entries.map((e) => e.item);
  const re = nameRegex(names);
  const query = `[out:json][timeout:300];\n${areaQuery(cfg)}\n(\n${inAreas(cfg, 'nwr["natural"="water"]', cfg.nameKeys ?? ['name', 'name:sr']).replaceAll('__RE__', re)}\n);\nout geom;`;
  const data = await overpass(`${id}-${key}`, query);

  const features = [];
  for (const el of data.elements) {
    const name = matchName(el.tags, names);
    if (!name) continue;
    if (el.type === 'way' && el.geometry) {
      features.push({ type: 'Feature', properties: { feat: name }, geometry: { type: 'Polygon', coordinates: [el.geometry.map((p) => [p.lon, p.lat])] } });
    } else if (el.type === 'relation') {
      // Outer members only; holes (islands) don't matter for the game.
      for (const m of el.members ?? []) {
        if (m.role === 'outer' && m.geometry) {
          features.push({ type: 'Feature', properties: { feat: name }, geometry: { type: 'LineString', coordinates: m.geometry.map((p) => [p.lon, p.lat]) } });
        }
      }
    }
  }
  // Relation outers come as pieces: -polygons stitches lines into rings.
  const lines = features.filter((f) => f.geometry.type === 'LineString');
  const polys = features.filter((f) => f.geometry.type === 'Polygon');
  let stitched = [];
  for (const name of new Set(lines.map((f) => f.properties.feat))) {
    const fc = await simplifyGeo({ type: 'FeatureCollection', features: lines.filter((f) => f.properties.feat === name) }, '-polygons gap-tolerance=0.001');
    stitched.push(...fc.features.map((f) => ({ ...f, properties: { feat: name } })));
  }
  const fc = await simplifyGeo({ type: 'FeatureCollection', features: [...polys, ...stitched] }, '-dissolve feat -simplify interval=150 keep-shapes');

  const result = [];
  for (const { level, item: osmName, shown } of entries) {
    const f = fc.features.find((x) => x.properties.feat === osmName && x.geometry);
    if (!f) {
      missing(`lake not found: ${osmName}`, key);
      continue;
    }
    const g = f.geometry;
    const rings = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((p) => p[0]);
    result.push({ name: shown, level, rings: round(rings) });
  }
  return result;
}

async function buildMountains(id, cfg) {
  const entries = byLevel(cfg.mountains);
  if (!entries.length) return [];
  const peaks = entries.map((e) => e.item[1]).filter((p) => typeof p === 'string');
  const re = nameRegex(peaks);
  const query = `[out:json][timeout:300];\n${areaQuery(cfg)}\n(\n${inAreas(cfg, 'node["natural"="peak"]').replaceAll('__RE__', re)}\n);\nout;`;
  // Only fixed coordinates (no peak names to look up): nothing to query.
  const data = peaks.length ? await overpass(`${id}-peaks`, query) : { elements: [] };

  const result = [];
  for (const { level, item: [name, peak] } of entries) {
    if (typeof peak === 'object') {
      result.push({ name, level, ...peak });
      continue;
    }
    // Several peaks can share a name: take the highest.
    const hits = data.elements
      .filter((el) => matchName(el.tags, [peak]))
      .sort((a, b) => (parseFloat(b.tags.ele) || 0) - (parseFloat(a.tags.ele) || 0));
    if (!hits.length) {
      missing(`peak not found: ${peak} (${name})`);
      continue;
    }
    const h = hits[0];
    result.push({ name, level, lat: +h.lat.toFixed(4), lon: +h.lon.toFixed(4), ele: parseFloat(h.tags.ele) || null });
  }
  return result;
}

/**
 * Water surfaces of the given OSM water types: closed ways and multipolygons (outer rings minus
 * inner rings, so islands stay land), merged, small pieces dropped, clipped to the country.
 */
async function buildSurfaces(id, cfg) {
  const { types, minKm2, interval = 150 } = cfg.context.surfaces;
  const re = `^(${types.join('|')})$`;
  const query = `[out:json][timeout:600];\n${areaQuery(cfg)}\n(\n${cfg.areas
    .map((_, i) => `way["natural"="water"]["water"~"${re}"](area.a${i});\nrelation["natural"="water"]["water"~"${re}"](area.a${i});`)
    .join('\n')}\n);\nout geom;`;
  const data = await overpass(`${id}-surfaces`, query);

  const toCoords = (geometry) => (geometry ?? []).filter(Boolean).map((p) => [p.lon, p.lat]);
  const outer = [];
  const inner = [];
  const line = (coords) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } });
  for (const el of data.elements) {
    if (el.type === 'way') {
      const c = toCoords(el.geometry);
      if (c.length >= 4) outer.push({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [c] } });
      continue;
    }
    // Multipolygon members come as pieces: stitch each relation's outer and inner rings separately.
    const pieces = { outer: [], inner: [] };
    for (const m of el.members ?? []) {
      if (m.type === 'way' && (m.role === 'outer' || m.role === 'inner')) pieces[m.role].push(line(toCoords(m.geometry)));
    }
    for (const role of ['outer', 'inner']) {
      if (!pieces[role].length) continue;
      const fc = await simplifyGeo({ type: 'FeatureCollection', features: pieces[role] }, '-polygons gap-tolerance=0.0005');
      (role === 'outer' ? outer : inner).push(...fc.features.map((f) => ({ ...f, properties: {} })));
    }
  }
  const clip = await countryClip(id, 0.5);
  const polys = polygonsOf(await mapshaperRun(
    `-i outer.json -dissolve2 -erase inner.json -explode -filter "this.area > ${minKm2 * 1e6}" -simplify interval=${interval} keep-shapes -clip clip.json`,
    {
      'outer.json': { type: 'FeatureCollection', features: outer },
      'inner.json': { type: 'FeatureCollection', features: inner },
      'clip.json': clip,
    },
  ));
  console.log(`  water surfaces: ${outer.length} shapes, ${inner.length} islands -> ${polys.length} polygons`);
  return round(polys);
}

/** CBS land per province (made by build-map.mjs) and CBS municipalities (PDOK). */
async function cbsData() {
  const landFile = cbsLandFile(CBS_COUNTRY_INTERVAL);
  const land = JSON.parse(await fs.readFile(landFile, 'utf8').catch(() => {
    throw new Error(`Run "npm run build:map" first (it builds ${path.relative(ROOT, landFile)}).`);
  }));
  const municipalities = await cachedJson(
    'cbs-gemeente-2024.json',
    'https://service.pdok.nl/cbs/gebiedsindelingen/2024/wfs/v1_0?service=WFS&version=2.0.0&request=GetFeature&typeNames=gebiedsindelingen:gemeente_gegeneraliseerd&outputFormat=application/json&srsName=EPSG:4326&count=5000',
  );
  return { land, municipalities };
}

const featureOf = (coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates } });

/**
 * Land of a map that is not built from CBS data: its own playable area (geo.json), and its
 * Natural Earth admin-1 regions (e.g. the German Länder), cached by build-map.mjs.
 */
async function homeLand(id) {
  const geo = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', id, 'geo.json'), 'utf8'));
  const admin1 = JSON.parse(await fs.readFile(path.join(CACHE, 'ne_10m_admin_1_states_provinces.geojson'), 'utf8').catch(() => {
    throw new Error('Run "npm run build:map" first (it downloads the Natural Earth admin-1 regions).');
  }));
  return { land: { type: 'FeatureCollection', features: geo.home.map(featureOf) }, municipalities: { features: [] }, admin1: shiftGeoJSON(admin1, INSETS[id]) };
}

/** Areas (gebieden): see `zones` in the config. Output like lakes: outer rings + holes. */
async function buildAreas(id, cfg) {
  const entries = byLevel(cfg.zones ?? {});
  if (!entries.length) return [];
  const { land, municipalities, admin1 } = cfg.areas.includes('NL') ? await cbsData() : await homeLand(id);
  const ids = entries.map((e) => e.item.relation).filter(Boolean);
  const data = ids.length
    ? await overpass(`${id}-arearelations-${ids.join('-')}`, `[out:json][timeout:300];\n(${ids.map((r) => `relation(${r});`).join('')});\nout geom;`)
    : { elements: [] };
  const landFc = { type: 'FeatureCollection', features: land.features.map((f) => ({ ...f, properties: {} })) };
  const line = (geometry) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: geometry.filter(Boolean).map((p) => [p.lon, p.lat]) } });
  const result = [];
  for (const { level, item } of entries) {
    let shapes = [];
    if (item.cbsProvince) shapes = land.features.filter((f) => f.properties.prov === item.cbsProvince);
    // [country, region]; [country] alone: all its regions (Åland).
    if (item.admin1) shapes = admin1.features.filter((f) => f.properties.adm0_a3 === item.admin1[0] && (!item.admin1[1] || f.properties.name === item.admin1[1]));
    if (item.landAt) {
      const part = polygonsOf(land).find((p) => insideRing(item.landAt, p[0]));
      if (part) shapes = [featureOf(part)];
    }
    if (item.municipalities) shapes = municipalities.features.filter((f) => item.municipalities.includes(f.properties.statnaam));
    if (item.relation) {
      const rel = data.elements.find((e) => e.type === 'relation' && e.id === item.relation);
      const outer = (rel?.members ?? []).filter((m) => m.type === 'way' && m.role !== 'inner' && m.geometry).map((m) => line(m.geometry));
      if (outer.length) shapes = (await simplifyGeo({ type: 'FeatureCollection', features: outer }, '-polygons gap-tolerance=0.0005')).features;
    }
    if (item.outline) shapes = [featureOf([[...item.outline, item.outline[0]]])];
    if (!shapes.length) {
      missing(`area not found: ${item.name}`);
      continue;
    }
    const polys = polygonsOf(await mapshaperRun(
      `-i area.json -dissolve -clip land.json -simplify interval=${cfg.areaInterval ?? 250} keep-shapes -filter-slivers`,
      { 'area.json': { type: 'FeatureCollection', features: shapes.map((f) => ({ ...f, properties: {} })) }, 'land.json': landFc },
    ));
    if (!polys.length) {
      missing(`area empty on land: ${item.name}`);
      continue;
    }
    result.push({ name: item.name, level, ...(item.type ? { type: item.type } : {}), rings: round(polys.map((p) => p[0])), holes: round(polys.flatMap((p) => p.slice(1))) });
  }
  return result;
}

/** Lines that are not waterways (e.g. the Afsluitdijk): played like rivers. */
async function buildLines(id, cfg) {
  const entries = byLevel(cfg.lines ?? {});
  const result = [];
  for (const { level, item } of entries) {
    const data = await overpass(`${id}-line-${item.name}`, `[out:json][timeout:120];\n${item.query}(${cfg.bbox[1]},${cfg.bbox[0]},${cfg.bbox[3]},${cfg.bbox[2]});\nout geom;`);
    const features = data.elements
      .filter((e) => e.type === 'way' && e.geometry)
      .map((e) => ({ type: 'Feature', properties: { feat: 1 }, geometry: { type: 'LineString', coordinates: e.geometry.map((p) => [p.lon, p.lat]) } }));
    if (!features.length) {
      missing(`line not found: ${item.name}`);
      continue;
    }
    // Two carriageways: keep one line per stretch by simplifying the merged lines generously.
    const fc = await simplifyGeo({ type: 'FeatureCollection', features }, '-dissolve feat -simplify interval=300');
    const lines = [];
    for (const g of fc.features.map((f) => f.geometry)) {
      if (g?.type === 'LineString') lines.push(g.coordinates);
      else if (g?.type === 'MultiLineString') lines.push(...g.coordinates);
    }
    // Keep only the longest line (one carriageway): the other would double the length to follow.
    const len = (l) => l.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - l[i][0], q[1] - l[i][1]), 0);
    lines.sort((a, b) => len(b) - len(a));
    result.push({ name: item.name, level, type: item.type, lines: round([lines[0]]) });
  }
  return result;
}

/** Large water areas (see `waterAreas` in the config), land cut out. */
async function buildWaterAreas(id, cfg) {
  const entries = byLevel(cfg.waterAreas ?? {});
  if (!entries.length) return [];
  const ids = entries.map((e) => e.item.relation).filter(Boolean);
  const data = ids.length
    ? await overpass(`${id}-waterareas-${ids.join('-')}`, `[out:json][timeout:300];\n(${ids.map((r) => `relation(${r});`).join('')});\nout geom;`)
    : { elements: [] };
  const geo = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', id, 'geo.json'), 'utf8'));
  const land = {
    type: 'FeatureCollection',
    features: [...geo.home, ...geo.neighbours].map((coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates } })),
  };
  const line = (geometry) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: geometry.filter(Boolean).map((p) => [p.lon, p.lat]) } });
  const result = [];
  for (const { level, item } of entries) {
    const shapes = [];
    // An inland lake lies on the (Natural Earth) land: only its own islands are cut out.
    // A copy: this area's islands must not stay in the land cut out of the next one.
    const cut = { type: 'FeatureCollection', features: item.inland ? [] : [...land.features] };
    if (item.relation) {
      const rel = data.elements.find((e) => e.type === 'relation' && e.id === item.relation);
      if (!rel) {
        missing(`water area relation not found: ${item.name}`);
        continue;
      }
      const outer = (rel.members ?? []).filter((m) => m.type === 'way' && m.role !== 'inner' && m.geometry).map((m) => line(m.geometry));
      const inner = (rel.members ?? []).filter((m) => m.type === 'way' && m.role === 'inner' && m.geometry).map((m) => line(m.geometry));
      const outerFc = await simplifyGeo({ type: 'FeatureCollection', features: outer }, '-polygons gap-tolerance=0.0005');
      shapes.push(...outerFc.features);
      if (inner.length) {
        const innerFc = await simplifyGeo({ type: 'FeatureCollection', features: inner }, '-polygons gap-tolerance=0.0005');
        cut.features.push(...innerFc.features.map((f) => ({ ...f, properties: {} })));
      }
    }
    if (item.outline) shapes.push({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...item.outline, item.outline[0]]] } });
    const polys = polygonsOf(await mapshaperRun(
      '-i area.json -dissolve -erase land.json -simplify interval=150 keep-shapes -filter-slivers',
      { 'area.json': { type: 'FeatureCollection', features: shapes.map((f) => ({ ...f, properties: {} })) }, 'land.json': cut },
    ));
    if (!polys.length) {
      missing(`water area empty after cutting out land: ${item.name}`);
      continue;
    }
    // rings: outer rings; holes: islands (flying over an island is not over the water).
    result.push({ name: item.name, level, ...(item.type ? { type: item.type } : {}), rings: round(polys.map((p) => p[0])), holes: round(polys.flatMap((p) => p.slice(1))) });
  }
  return result;
}

const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';
const naturalEarth = (layer) => cachedJson(`${layer}.geojson`, `${NE}/${layer}.geojson`);
/** A Natural Earth layer with the map's insets moved in (a fresh copy: shifting changes it in place). */
const naturalEarthOf = async (id, layer) => shiftGeoJSON(await naturalEarth(layer), INSETS[id]);

/**
 * A continent (Europe) or a country as big (the United States) from Natural Earth: OpenStreetMap
 * is far too detailed at that scale. Countries as drawn in geo.json; rivers and lakes by name
 * (a river's `within` box keeps only the lines wholly inside it); seas (`waterAreas`: marine
 * polygons, land cut out) and `zones` (see the config: geography regions, countries, admin-1
 * regions such as the US states), cut to the map's land (`zonesOnHome`:
 * only the playable country) and its projected rectangle; peaks at fixed coordinates.
 */
async function buildNaturalEarth(id, cfg) {
  const geo = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', id, 'geo.json'), 'utf8'));
  const fc = (features) => ({ type: 'FeatureCollection', features: features.map((f) => ({ ...f, properties: {} })) });
  const land = fc([...geo.home, ...geo.neighbours].map(featureOf));
  const { lon0, lat0, rect } = geo.projection;
  const inRect = `-clip bbox=${geo.bbox.join(',')} -proj +proj=laea +lat_0=${lat0} +lon_0=${lon0} +R=6371000 from=wgs84 -clip bbox=${rect.map((v) => v * 1000).join(',')} -proj wgs84`;
  const shapeOf = (polys) => ({ rings: round(polys.map((p) => p[0])), holes: round(polys.flatMap((p) => p.slice(1))) });

  const riverSource = await naturalEarthOf(id, 'ne_10m_rivers_lake_centerlines');
  const clip = await countryClip(id, 2);
  const pointsOf = (c) => (typeof c[0] === 'number' ? [c] : c.flatMap(pointsOf));
  const inside = (f, [w, s, e, n]) => pointsOf(f.geometry?.coordinates ?? []).every(([x, y]) => x >= w && x <= e && y >= s && y <= n);
  const rivers = [];
  for (const { level, item } of byLevel(cfg.rivers)) {
    const { name, ne = [name], within } = typeof item === 'string' ? { name: item } : item;
    const features = riverSource.features.filter((f) => ne.includes(f.properties.name) && (!within || inside(f, within)));
    const lines = features.length
      ? linesOf(await mapshaperRun('-i in.json -clip clip.json -simplify interval=1000', { 'in.json': fc(features), 'clip.json': clip }))
      : [];
    if (!lines.length) missing(`river not found: ${name}`);
    else rivers.push({ name, level, lines: round(lines) });
  }

  const lakeSource = await naturalEarthOf(id, 'ne_10m_lakes');
  const lakes = [];
  for (const { level, item: name } of byLevel(cfg.lakes)) {
    const features = lakeSource.features.filter((f) => f.properties.name === name);
    const polys = features.length ? polygonsOf(await mapshaperRun('-i in.json -dissolve -simplify interval=1000 keep-shapes', { 'in.json': fc(features) })) : [];
    if (!polys.length) missing(`lake not found: ${name}`);
    else lakes.push({ name, level, rings: round(polys.map((p) => p[0])) });
  }

  const marine = await naturalEarthOf(id, 'ne_10m_geography_marine_polys');
  for (const { level, item } of byLevel(cfg.waterAreas)) {
    const names = item.marine ?? [];
    const shapes = item.outline ? [featureOf([[...item.outline, item.outline[0]]])] : marine.features.filter((f) => names.includes(f.properties.name));
    const absent = names.filter((n) => !shapes.some((f) => f.properties.name === n));
    if (absent.length) {
      missing(`sea not found: ${absent.join(', ')} (${item.name})`);
      continue;
    }
    const polys = polygonsOf(await mapshaperRun(
      `-i area.json -dissolve -erase land.json ${inRect} -simplify interval=2000 keep-shapes -filter-slivers`,
      { 'area.json': fc(shapes), 'land.json': land },
    ));
    if (!polys.length) missing(`sea empty on this map: ${item.name}`);
    else lakes.push({ name: item.name, level, type: item.type, ...shapeOf(polys) });
  }

  const regions = await naturalEarthOf(id, 'ne_10m_geography_regions_polys');
  const zoneLand = cfg.zonesOnHome ? fc(geo.home.map(featureOf)) : land;
  const admin1 = await naturalEarthOf(id, 'ne_10m_admin_1_states_provinces');
  const units = await naturalEarth('ne_10m_admin_0_map_units');
  const countryShapes = (codes) => geo.countries.filter((c) => codes.includes(c.a3)).flatMap((c) => c.p).map(featureOf);
  const areas = [];
  for (const { level, item: [a3, name] } of byLevel(cfg.countries)) {
    const polys = geo.countries.find((c) => c.a3 === a3)?.p;
    if (!polys) missing(`country not found: ${a3} (${name})`);
    else areas.push({ name, level, type: 'country', ...shapeOf(polys) });
  }
  for (const { level, item } of byLevel(cfg.zones)) {
    const shapes = item.region
      ? regions.features.filter((f) => f.properties.NAME === item.region)
      : item.admin1
        ? admin1.features.filter((f) => f.properties.adm0_a3 === item.admin1[0] && f.properties.name === item.admin1[1])
      : item.units
        ? units.features.filter((f) => item.units.includes(f.properties.GU_A3))
        : item.countries
          ? countryShapes(item.countries)
          : [featureOf([[...item.outline, item.outline[0]]])];
    const polys = shapes.length
      ? polygonsOf(await mapshaperRun(
        '-i area.json -dissolve -clip land.json -simplify interval=2000 keep-shapes -filter-slivers',
        { 'area.json': fc(shapes), 'land.json': zoneLand },
      ))
      : [];
    if (!polys.length) missing(`area not found: ${item.name}`);
    else areas.push({ name: item.name, level, type: item.type, ...shapeOf(polys) });
  }
  const mountains = byLevel(cfg.mountains).map(({ level, item: [name, { lat, lon, ele }] }) => {
    const [x, y] = shiftPoint(INSETS[id], lon, lat);
    return { name, level, lat: +y.toFixed(4), lon: +x.toFixed(4), ele };
  });
  return { rivers, lakes, mountains, areas };
}

async function build(id, cfg) {
  console.log(`Building physical features for ${id}`);
  notFound = [];
  const out = cfg.naturalEarth
    ? await buildNaturalEarth(id, cfg)
    : {
      rivers: await buildRivers(id, cfg),
      lakes: [...(await buildLakes(id, cfg)), ...(await buildWaterAreas(id, cfg))],
      mountains: await buildMountains(id, cfg),
    };
  if (cfg.lines) out.rivers.push(...(await buildLines(id, cfg)));
  if (cfg.zones && !cfg.naturalEarth) out.areas = await buildAreas(id, cfg);
  if (cfg.landmarks) out.landmarks = byLevel(cfg.landmarks).map(({ level, item }) => ({ level, ...item }));
  if (cfg.core) {
    const mark = (list, all = false) => list?.forEach((x) => (all || cfg.core.includes(x.name)) && (x.core = true));
    mark(out.rivers.filter((r) => r.type !== 'dike'));
    mark(out.rivers.filter((r) => r.type === 'dike'), true);
    mark(out.lakes);
    mark(out.mountains);
    mark(out.areas, cfg.zonesCore === 'all');
    mark(out.landmarks, true);
    const names = new Set([out.rivers, out.lakes, out.mountains, out.areas, out.landmarks].flatMap((list) => list?.map((x) => x.name) ?? []));
    for (const name of cfg.core) if (!names.has(name)) missing(`core name not found: ${name}`);
  }

  // Background water (never asked): connections to the sea, river banks, harbours, …
  let contextLines = [];
  let contextAreas = [];
  if (cfg.context) {
    const lines = await buildRivers(id, { ...cfg, rivers: { 1: cfg.context.lines } }, 'context-lines');
    const areas = await buildLakes(id, { ...cfg, lakes: { 1: cfg.context.areas } }, 'context-areas');
    const surfaces = cfg.context.surfaces ? await buildSurfaces(id, cfg) : [];
    contextLines = lines.flatMap((r) => r.lines);
    contextAreas = [...areas.map((a) => a.rings), ...surfaces];
    console.log(`  background water: ${lines.length} waterways, ${areas.length} named areas, ${surfaces.length} surfaces`);
  }

  // Drawing layers, pre-clipped to the country so the game needs no per-frame clipping. The
  // targets above keep their full geometry (incl. a margin along border rivers) for finding them.
  // A border river with its own margin (Tenojoki) is drawn whole, or the simplified border cuts it up.
  const wide = new Set(byLevel(cfg.rivers).filter(({ item }) => item.margin).map(({ item }) => item.name));
  const riversOfLevel = (lv, w) => out.rivers.filter((r) => r.type !== 'dike' && Math.min(r.level, 3) === lv && wide.has(r.name) === w).flatMap((r) => r.lines);
  const drawRivers = async (lv) => [...(await clipToHome(id, riversOfLevel(lv, false), 'line')), ...riversOfLevel(lv, true)];
  out.draw = {
    rivers: [await drawRivers(1), await drawRivers(2), await drawRivers(3)],
    lines: await clipToHome(id, contextLines, 'line'),
    // Water areas (holes = islands) lie outside the land: drawn from their own shape in the game.
    water: await clipToHome(id, [...out.lakes.filter((l) => !l.holes).map((l) => l.rings), ...contextAreas], 'polygon'),
  };

  if (notFound.length) throw new Error(`${id}: ${notFound.length} feature(s) not found (see the ! lines above); nothing written`);
  const file = path.join(ROOT, 'src', 'maps', id, 'physical.json');
  await fs.writeFile(file, JSON.stringify(out));
  const kb = ((await fs.stat(file)).size / 1024).toFixed(0);
  console.log(`  ${out.rivers.length} rivers, ${out.lakes.length} lakes, ${out.mountains.length} mountains -> ${path.relative(ROOT, file)} (${kb} KB)`);
  if (SERBIAN_FEATURE_NAMES[id]) await addSerbianNames(id, out);
}

/** Serbian names of the features, transcribed where names.sr.json (build-places) has none. */
async function addSerbianNames(id, out) {
  const file = path.join(ROOT, 'src', 'maps', id, 'names.sr.json');
  const names = JSON.parse(await fs.readFile(file, 'utf8'));
  const missing = addFeatureNames(id, names, out);
  if (missing.length) console.warn(`  ! no Serbian name: ${missing.join(', ')}`);
  const latin = Object.entries(names).filter(([, v]) => latinLeft(v));
  if (latin.length) console.warn(`  ! Latin letters in Serbian names: ${latin.map(([k, v]) => `${k}: ${v}`).join(', ')}`);
  const sorted = Object.fromEntries(Object.entries(names).sort(([x], [y]) => x.localeCompare(y, SERBIAN_FEATURE_NAMES[id].locale)));
  await fs.writeFile(file, JSON.stringify(sorted, null, 2) + '\n');
}

/**
 * Province maps reuse the country's data: rivers cut to the province (with the same margin as
 * the country), drawing layers clipped to it. No river long enough -> no physical file.
 */
async function buildDerived(id, fromId) {
  const from = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', fromId, 'physical.json'), 'utf8'));
  const clip = await countryClip(id, 2);
  // Length is measured just around the province: a river along the border counts (the Maas
  // between Brabant and Gelderland), one only within the 2 km drawing margin does not (the Waal).
  const clipNear = await countryClip(id, 0.5);
  const lengthKm = (lines) => {
    const d = Math.PI / 180;
    let L = 0;
    for (const l of lines) for (let i = 1; i < l.length; i++) {
      const [a, b] = [l[i - 1], l[i]];
      L += 6371 * Math.hypot((b[0] - a[0]) * d * Math.cos(((a[1] + b[1]) / 2) * d), (b[1] - a[1]) * d);
    }
    return L;
  };
  const rivers = [];
  const clipLines = async (r, area) =>
    linesOf(await mapshaperRun('-i in.json -clip clip.json', {
      'in.json': { type: 'FeatureCollection', features: r.lines.map((coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } })) },
      'clip.json': area,
    }));
  for (const r of from.rivers) {
    if (lengthKm(await clipLines(r, clipNear)) < MIN_PROVINCE_RIVER_KM) continue;
    rivers.push({ ...r, lines: round(await clipLines(r, clip)) });
  }
  const file = path.join(ROOT, 'src', 'maps', id, 'physical.json');

  // Water areas (IJsselmeer, Oosterschelde, …) next to the province: kept whole.
  const home = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'maps', id, 'geo.json'), 'utf8')).home;
  const homePts = home.flat(2);
  const near = (rings) =>
    rings.some((r) => r.some(([x, y]) => homePts.some(([hx, hy]) => Math.abs(hx - x) < 0.02 && Math.abs(hy - y) < 0.014)));
  // Some waters touch a province only at its edge (Noord-Brabant and the Oosterschelde).
  // A landsdeel skips only what all its provinces skip (Zeeland keeps the Oosterschelde).
  const ownIds = NL_REGIONS.find((r) => r.id === id)?.provinces ?? [id];
  const skips = PROVINCES.filter((p) => ownIds.includes(p.id)).map((p) => p.skipPhysical ?? []);
  // Serbian and German regions have no skip lists.
  const skip = skips.length ? skips[0].filter((name) => skips.every((list) => list.includes(name))) : [];
  // Areas mostly inside the province (not the provinces themselves, except the provinces of a
  // landsdeel on its map); points inside it.
  const landsdeel = NL_REGIONS.some((r) => r.id === id);
  const inHome = (pt) => home.some((poly) => insideRing(pt, poly[0]));
  // Lakes inside the land (Serbia) or next to it (Dutch waters lie outside the CBS land).
  const lakes = from.lakes.filter((l) => (near(l.rings) || l.rings.some((r) => r.some(inHome))) && !skip.includes(l.name));
  // Test points inside the area (a grid), not its outline: outline points lie on the very border.
  const interior = (a) => {
    const pts = a.rings.flat();
    const [x0, x1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
    const [y0, y1] = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
    const grid = [];
    for (let i = 0.5; i < 12; i++) for (let j = 0.5; j < 12; j++) grid.push([x0 + ((x1 - x0) * i) / 12, y0 + ((y1 - y0) * j) / 12]);
    return grid.filter((p) => a.rings.some((r) => insideRing(p, r)));
  };
  const areas = (from.areas ?? []).filter((a) => {
    if ((a.type === 'province' && !landsdeel) || a.type === 'state' || a.type === 'us-state' || a.type === 'voivodeship') return false;
    const pts = interior(a);
    return pts.length > 0 && pts.filter(inHome).length >= 0.5 * pts.length;
  });
  // Peaks often lie on a border (Stara planina, Kopaonik): also those just outside, in both maps.
  const nearKm = (m, maxKm) =>
    homePts.some(([x, y]) => 111 * Math.hypot((x - m.lon) * Math.cos((m.lat * Math.PI) / 180), y - m.lat) < maxKm);
  // A peak just outside is moved to the nearest spot well inside the map (still within the
  // range), so you find it by flying in your own region, not over the grey neighbours.
  const kmX = 111 * Math.cos((homePts[0][1] * Math.PI) / 180);
  const edges = home.flat().flatMap((r) => r.slice(1).map((b, i) => [r[i], b]));
  const borderKm = ([x, y]) =>
    Math.min(...edges.map(([[ax, ay], [bx, by]]) => {
      const [px, py, dx, dy] = [(x - ax) * kmX, (y - ay) * 111, (bx - ax) * kmX, (by - ay) * 111];
      const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(px - t * dx, py - t * dy);
    }));
  const moveInside = (m) => {
    let best = null;
    for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) {
      const p = [m.lon + (i * 0.5) / kmX, m.lat + (j * 0.5) / 111];
      const d = Math.hypot(i, j) * 0.5;
      if (d > 10 || !inHome(p) || borderKm(p) < MOUNTAIN_INSIDE_KM) continue;
      if (!best || d < best.d) best = { d, p };
    }
    if (!best) return m;
    console.log(`  ${id}: ${m.name} moved ${best.d.toFixed(1)} km inside`);
    return { ...m, lon: +best.p[0].toFixed(4), lat: +best.p[1].toFixed(4) };
  };
  const mountains = (from.mountains ?? [])
    .filter((m) => inHome([m.lon, m.lat]) || nearKm(m, 3))
    .map((m) => (inHome([m.lon, m.lat]) ? m : moveInside(m)));
  const landmarks = (from.landmarks ?? []).filter((m) => inHome([m.lon, m.lat]));
  if (!rivers.length && !lakes.length && !areas.length && !mountains.length && !landmarks.length) {
    await fs.rm(path.join(ROOT, 'src', 'maps', id, 'physical.json'), { force: true });
    console.log(`  ${id}: no rivers of ${MIN_PROVINCE_RIVER_KM}+ km and no waters`);
    return;
  }
  const out = {
    rivers,
    lakes,
    mountains,
    areas,
    landmarks,
    draw: {
      rivers: await Promise.all(from.draw.rivers.map((lines) => clipToHome(id, lines, 'line'))),
      lines: await clipToHome(id, from.draw.lines, 'line'),
      water: await clipToHome(id, from.draw.water, 'polygon'),
    },
  };
  await fs.writeFile(file, JSON.stringify(out));
  const kb = ((await fs.stat(file)).size / 1024).toFixed(0);
  console.log(`  ${id}: ${rivers.length} rivers/canals/dikes, ${lakes.length} waters, ${areas.length + mountains.length + landmarks.length} areas/points (${[...rivers, ...lakes, ...areas, ...mountains, ...landmarks].map((r) => r.name).join(', ')}) -> ${kb} KB`);
  // The menu calls the mode "Waters & areas" where there are areas or points.
  const manifestFile = path.join(ROOT, 'src', 'maps', 'nl-provinces.json');
  const manifest = JSON.parse(await fs.readFile(manifestFile, 'utf8'));
  const entry = manifest.find((m) => m.id === id);
  if (entry) {
    entry.areas = areas.length + mountains.length + landmarks.length > 0;
    await fs.writeFile(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
  }
}

const only = process.argv[2];
const groups = ['provinces', 'regions', 'de-regions'];
if (only && !PHYSICAL[only] && !groups.includes(only)) {
  console.error(`Unknown map: ${only} (one of: ${[...Object.keys(PHYSICAL), ...groups].join(', ')})`);
  process.exit(1);
}
for (const [id, cfg] of Object.entries(PHYSICAL)) {
  if (!only || only === id) await build(id, cfg);
}
// Provinces and landsdelen are derived from the Netherlands: `npm run build:physical -- provinces` (or no argument).
if (!only || only === 'netherlands' || only === 'provinces') {
  console.log('Deriving province rivers from netherlands');
  for (const p of [...NL_REGIONS, ...PROVINCES]) await buildDerived(p.id, 'netherlands');
}
// Serbian regions are derived from Serbia: `npm run build:physical -- regions` (or no argument).
if (!only || only === 'serbia' || only === 'regions') {
  console.log('Deriving region rivers from serbia');
  for (const r of SERBIA_REGIONS) await buildDerived(r.id, 'serbia');
}
// German regions are derived from Germany: `npm run build:physical -- de-regions` (or no argument).
if (!only || only === 'germany' || only === 'de-regions') {
  console.log('Deriving region rivers from germany');
  for (const r of GERMANY_REGIONS) await buildDerived(r.id, 'germany');
}
