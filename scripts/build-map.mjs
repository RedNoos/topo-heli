// Builds compact map geometry for the game from Natural Earth data.
//
//   npm run build:map            -> builds every map in MAPS
//   npm run build:map -- serbia  -> builds one map
//
// Raw downloads are cached in .cache/ (git-ignored). Output goes to
// src/maps/<id>/geo.json as lon/lat arrays; projection happens at runtime.

import fs from 'node:fs/promises';
import path from 'node:path';
import { PROVINCES, NL_REGIONS, SERBIA_REGIONS, GERMANY_REGIONS } from './provinces.mjs';
import { INSETS, USA_LAEA, shiftGeoJSON, insetFrames } from './insets.mjs';
import { ROOT, NZ_BBOX, CBS_COUNTRY_INTERVAL, cbsLandFile, cachedJson, mapshaperRun, insideRing } from './lib.mjs';

const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';

const SOURCES = {
  countries: 'ne_10m_admin_0_countries',
  admin1: 'ne_10m_admin_1_states_provinces',
  rivers: 'ne_10m_rivers_lake_centerlines',
  riversEurope: 'ne_10m_rivers_europe',
  lakes: 'ne_10m_lakes',
  lakesEurope: 'ne_10m_lakes_europe',
};

// Kosovo municipalities (Natural Earth admin-1) grouped into the five
// Serbian districts (okruzi) they belong to.
const KOSOVO_DISTRICTS = {
  'Kosovski': ['Priština', 'Podujevo', 'Glogovac', 'Obilić', 'Kosovo Polje', 'Lipljan', 'Štimlje', 'Uroševac', 'Kačanik', 'Štrpce'],
  'Pećki': ['Peć', 'Dečani', 'Đakovica', 'Istok', 'Klina'],
  'Prizrenski': ['Prizren', 'Dragaš', 'Orahovac', 'Suva Reka', 'Mališevo'],
  'Kosovsko-Mitrovački': ['Kosovska Mitrovica', 'Zvečan', 'Zubin Potok', 'Leposavić', 'Vučitrn', 'Srbica'],
  'Kosovsko-Pomoravski': ['Gnjilane', 'Vitina', 'Kosovska Kamenica', 'Novo Brdo'],
};

/** The United States: the states map 'usa' and the regular map 'usa-topo' share it. */
const USA = {
  home: ['USA'],
  // Lower 48 with Alaska and Hawaii moved in as insets (scripts/insets.mjs), south of the
  // Canadian border and north of central Mexico.
  bbox: [-140, 15, -60, 53],
  // Equal-area around the middle of the lower 48 (like the US National Atlas); the rectangle
  // holds the insets in the Pacific in the west (Alaska top left, Hawaii off California).
  projection: { type: 'laea', ...USA_LAEA, rect: [-3850, -1460, 2340, 1660] },
  // Districts are the states (and the District of Columbia).
  districtOf: (p) => p.name,
  simplify: 'interval=2000',
  minIslandKm2: 20,
  riverMaxRank: 6,
  lakeMaxRank: 6,
  europeanRivers: false,
  insets: INSETS.usa,
};

const MAPS = {
  serbia: {
    // Countries (ADM0_A3) that together form the playable area.
    home: ['SRB', 'KOS'],
    // Area to keep around the playable country: [minLon, minLat, maxLon, maxLat].
    bbox: [18.1, 41.5, 23.6, 46.55],
    districtOf: (p) => {
      // Natural Earth names Rasinski "Pomoravski" too.
      if (p.adm0_a3 !== 'KOS') return p.adm1_code === 'SRB-833' ? 'Rasinski' : p.name;
      const d = Object.entries(KOSOVO_DISTRICTS).find(([, list]) => list.includes(p.name));
      if (!d) throw new Error(`Unmapped Kosovo municipality: ${p.name}`);
      return d[0];
    },
    simplify: '45%',
    regions: SERBIA_REGIONS,
  },
  germany: {
    home: ['DEU'],
    bbox: [5.6, 47.1, 15.2, 55.1],
    // Districts are the Länder; the regions group the city states with the Land around them.
    districtOf: (p) => p.name,
    simplify: '45%',
    regions: GERMANY_REGIONS.map((r) => ({ id: r.id, districts: r.lands })),
  },
  finland: {
    // Åland is a country of its own in Natural Earth.
    home: ['FIN', 'ALD'],
    bbox: [12, 58, 36, 71.5],
    // 60-70° N: equal-area keeps Lapland and the south in shape (equirectangular would not).
    // The rectangle also holds the Swedish and Estonian coasts around the gulfs.
    projection: { type: 'laea', lon0: 25.5, lat0: 65, rect: [-460, -660, 380, 610] },
    // Districts are the regions (maakunnat); Åland's municipalities form one.
    districtOf: (p) => (p.adm0_a3 === 'ALD' ? 'Åland' : p.name),
    simplify: '45%',
  },
  'new-zealand': {
    home: ['NZL'],
    // Mainland and Stewart Island; the Chatham Islands come in as an inset (scripts/insets.mjs).
    // Leaves out the Kermadecs, the subantarctic islands and Tokelau.
    bbox: NZ_BBOX,
    projection: { type: 'laea', lon0: 173, lat0: -41.2, rect: [-600, -760, 580, 830] },
    districtOf: (p) => p.name,
    simplify: '45%',
    insets: INSETS['new-zealand'],
  },
  poland: {
    home: ['POL'],
    bbox: [12, 48, 26.5, 56.2],
    // Equal-area like Finland; the rectangle holds the Baltic coast up to Bornholm's latitude.
    projection: { type: 'laea', lon0: 19.2, lat0: 52, rect: [-430, -400, 430, 400] },
    // Districts are the voivodeships.
    districtOf: (p) => p.name,
    simplify: '45%',
  },
  usa: USA,
  // The same country as a regular map (cities, rivers, mountains): the same geometry.
  'usa-topo': USA,
  netherlands: {
    // Land and province borders from CBS (see cbsLand); province borders drawn as districts.
    cbs: true,
    bbox: [2.9, 50.6, 7.6, 53.75],
    simplify: '100%',
  },
  europe: {
    // Germany's point of view: internationally recognised borders (Crimea in
    // Ukraine, Northern Cyprus in Cyprus). Kosovo is merged into Serbia below.
    countries: 'ne_10m_admin_0_countries_deu',
    home: (p) => p.CONTINENT === 'Europe' || ['TUR', 'CYP'].includes(p.ADM0_A3),
    // Territories drawn as part of another country.
    merge: { KOS: 'SRB', ALD: 'FIN', JEY: 'GBR', GGY: 'GBR', IMN: 'GBR', GIB: 'GBR', FRO: 'DNK' },
    bbox: [-30, 25, 70, 75],
    // Lambert azimuthal equal-area (like EPSG:3035), clipped to a rectangle in km. East to the
    // Caspian Sea, the Caucasus and the Urals (on the Dutch basislijst topografie).
    projection: { type: 'laea', lon0: 15, lat0: 52, rect: [-2350, -2000, 2850, 2300] },
    simplify: 'interval=2500',
    minIslandKm2: 60,
    colorCountries: true,
    riverMaxRank: 5,
    lakeMaxRank: 4,
    europeanRivers: false,
  },
};

/** A Natural Earth layer (cached in .cache/). */
const source = (name) => cachedJson(`${name}.geojson`, `${NE}/${name}.geojson`);

const shape = (geojson, commands) => mapshaperRun(`-i in.json ${commands}`, { 'in.json': geojson });

const round = (c) => (typeof c[0] === 'number' ? [+c[0].toFixed(4), +c[1].toFixed(4)] : c.map(round));

/** Flattens (Multi)Polygon / (Multi)LineString features into a list of rings or lines. */
function parts(fc) {
  const list = [];
  for (const f of fc.features ?? []) {
    const g = f.geometry;
    if (!g) continue;
    if (g.type === 'Polygon') list.push(g.coordinates);
    else if (g.type === 'MultiPolygon') list.push(...g.coordinates);
    else if (g.type === 'LineString') list.push(g.coordinates);
    else if (g.type === 'MultiLineString') list.push(...g.coordinates);
  }
  return round(list);
}

/**
 * Splits features into the part inside the playable area and the part outside it, so the
 * game can draw them (bright / muted) without clipping every frame.
 */
async function splitByHome(features, home) {
  const run = (cmd) => mapshaperRun(`-i in.json ${cmd} home.json`, { 'in.json': { type: 'FeatureCollection', features }, 'home.json': home });
  if (!features.length) return { inside: { features: [] }, outside: { features: [] } };
  return { inside: await run('-clip'), outside: await run('-erase') };
}

const filterFeatures = (fc, pred) => ({ type: 'FeatureCollection', features: fc.features.filter(pred) });

/** Gives every country one of `count` colours, different from its neighbours. */
function colorCountries(features, count) {
  const owners = new Map(); // vertex -> country indexes
  features.forEach((f, i) => {
    for (const poly of parts({ features: [f] })) {
      for (const ring of poly) {
        for (const [x, y] of ring) {
          const key = `${x},${y}`;
          if (!owners.has(key)) owners.set(key, new Set());
          owners.get(key).add(i);
        }
      }
    }
  });
  const adj = features.map(() => new Set());
  for (const set of owners.values()) {
    for (const a of set) for (const b of set) if (a !== b) adj[a].add(b);
  }
  const colors = new Array(features.length).fill(-1);
  const order = features.map((_, i) => i).sort((a, b) => adj[b].size - adj[a].size);
  for (const i of order) {
    const used = new Set([...adj[i]].map((j) => colors[j]));
    let c = 0;
    while (used.has(c) && c < count - 1) c++;
    colors[i] = c;
  }
  return colors;
}

const PDOK = 'https://service.pdok.nl/cbs';

/**
 * Dutch provinces as land only: CBS province borders minus the CBS "water" neighbourhoods
 * (Westerschelde, Haringvliet, Grevelingen, North Sea strip, …), so islands are separate.
 * Data: CBS / Kadaster via PDOK (CC BY 4.0).
 */
/** @param interval simplification in metres: finer for province maps (zoomed in) than for the country. */
async function cbsLand(interval) {
  const cachedFile = cbsLandFile(interval);
  try {
    return JSON.parse(await fs.readFile(cachedFile, 'utf8'));
  } catch {
    /* build below */
  }
  const wfs = (service, layer, extra = '') =>
    `${PDOK}/${service}/2024/wfs/v1_0?service=WFS&version=2.0.0&request=GetFeature&typeNames=${layer}&outputFormat=application/json&srsName=EPSG:4326&count=5000${extra}`;
  const provinces = await cachedJson('cbs-provincie-2024.json', wfs('gebiedsindelingen', 'gebiedsindelingen:provincie_gegeneraliseerd'));
  const filter = encodeURIComponent('<Filter xmlns="http://www.opengis.net/fes/2.0"><PropertyIsEqualTo><ValueReference>water</ValueReference><Literal>JA</Literal></PropertyIsEqualTo></Filter>');
  const water = await cachedJson('cbs-waterbuurten-2024.json', wfs('wijkenbuurten', 'wijkenbuurten:buurten', `&filter=${filter}`));
  // (field 'prov': mapshaper reads 'name' as an option keyword)
  for (const f of provinces.features) f.properties = { prov: f.properties.statnaam };
  for (const f of water.features) f.properties = {};
  const land = await mapshaperRun(
    `-i prov.json -erase water.json -simplify interval=${interval} keep-shapes -filter-islands min-area=0.1km2 -filter-slivers`,
    { 'prov.json': provinces, 'water.json': water },
  );
  await fs.writeFile(cachedFile, JSON.stringify(land));
  return land;
}

/** The polygons of a (Multi)Polygon feature, one feature each. */
const polygonsOf = (f) =>
  (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((coordinates) => ({
    type: 'Feature',
    properties: { ...f.properties },
    geometry: { type: 'Polygon', coordinates },
  }));

/**
 * Netherlands from CBS: the whole country, or one province (or a landsdeel: a group of
 * provinces, with `islands` of other provinces) with the other provinces shown as
 * surroundings. Neighbouring countries come from Natural Earth, grown by 1.5 km so they reach
 * under the (more precise) Dutch border instead of leaving gaps.
 */
async function cbsShapes(cfg) {
  const own = cfg.provinces ?? (cfg.province ? [cfg.province] : null);
  // One screen pixel is ~200 m on the country map and ~115 m on a province map.
  const land = await cbsLand(own ? 80 : CBS_COUNTRY_INTERVAL);
  const unknown = (own ?? []).filter((p) => !land.features.some((f) => f.properties.prov === p));
  if (unknown.length) throw new Error(`CBS province not found: ${unknown.join(', ')}`);
  // Islands of other provinces in the map (Texel): split off from their province.
  const pieces = land.features.flatMap((f) => (own?.includes(f.properties.prov) || !cfg.islands ? [f] : polygonsOf(f)));
  const islandAt = (pt) => (f) => !own.includes(f.properties.prov) && insideRing(pt, f.geometry.coordinates[0]);
  const isIsland = (f) => cfg.islands?.some((pt) => islandAt(pt)(f)) ?? false;
  for (const pt of cfg.islands ?? []) if (!pieces.some(islandAt(pt))) throw new Error(`No island at ${pt}`);
  const isHome = (f) => !own || own.includes(f.properties.prov) || isIsland(f);
  const home = pieces.filter(isHome).map((f) => ({ ...f, properties: { code: 'HOME', home: true, prov: f.properties.prov } }));
  const rest = pieces.filter((f) => !isHome(f)).map((f) => ({ ...f, properties: { code: 'REST', home: false } }));
  if (!cfg.bbox) {
    // Province bbox plus a margin (~15 km) of surroundings.
    const [w, s, e, n] = boundsOf(home);
    cfg.bbox = [w - 0.22, s - 0.14, e + 0.22, n + 0.14].map((v) => +v.toFixed(3));
  }
  const [w, s, e, n] = cfg.bbox;
  const countries = await source(SOURCES.countries);
  const others = filterFeatures(countries, (f) => f.properties.ADM0_A3 !== 'NLD');
  const grown = await shape(others, `-clip bbox=${[w - 0.6, s - 0.6, e + 0.6, n + 0.6].join(',')} -buffer radius=1.5km`);
  const neighbours = [...rest, ...(grown.features ?? []).map((f) => ({ ...f, properties: { code: 'OTHER', home: false } }))];
  // A landsdeel draws its province borders like a region's districts.
  const districts = own && own.length > 1 ? { type: 'FeatureCollection', features: home.map((f) => ({ ...f, properties: { district: f.properties.prov } })) } : null;
  return { home, neighbours, provinces: own ? null : land, districts };
}

/**
 * A region (Serbian, German): its districts are the playable area, the rest of the country is
 * shown like a neighbouring country (as for the Dutch provinces).
 */
async function regionShapes(cfg) {
  const country = MAPS[cfg.parent];
  const admin1 = structuredClone(await source(SOURCES.admin1));
  const all = filterFeatures(admin1, (f) => country.home.includes(f.properties.adm0_a3));
  for (const f of all.features) f.properties = { district: country.districtOf(f.properties) };
  const unknown = cfg.districts.filter((d) => !all.features.some((f) => f.properties.district === d));
  if (unknown.length) throw new Error(`Unknown districts: ${unknown.join(', ')}`);
  const isHome = (f) => cfg.districts.includes(f.properties.district);
  const districts = filterFeatures(all, isHome);
  const home = districts.features.map((f) => ({ ...f, properties: { code: 'HOME', home: true } }));
  const rest = all.features.filter((f) => !isHome(f)).map((f) => ({ ...f, properties: { code: 'REST', home: false } }));
  if (!cfg.bbox) {
    // Region bbox plus a margin (~20 km) of surroundings.
    const [w, s, e, n] = boundsOf(home);
    cfg.bbox = [w - 0.25, s - 0.18, e + 0.25, n + 0.18].map((v) => +v.toFixed(3));
  }
  const countries = structuredClone(await source(SOURCES.countries));
  const others = countries.features
    .filter((f) => !country.home.includes(f.properties.ADM0_A3))
    .map((f) => ({ ...f, properties: { code: f.properties.ADM0_A3, home: false } }));
  return { home, neighbours: [...rest, ...others], districts };
}

const boundsOf = (features) => {
  const pts = features.flatMap((f) => parts({ features: [f] }).flat(2));
  const lons = pts.map((p) => p[0]);
  const lats = pts.map((p) => p[1]);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
};

async function buildMap(id, cfg) {
  console.log(`Building ${id}`);
  const prov = cfg.cbs ? await cbsShapes(cfg) : cfg.districts ? await regionShapes(cfg) : null;
  const proj = cfg.projection;
  // Map data reaches a bit beyond the playable bbox: the camera may look past the edge (so
  // places near it are not hidden under the HUD), and that strip should still show the map.
  // Provinces are small: on wide screens the view is far wider than the province.
  const DRAW_MARGIN = cfg.province || cfg.provinces || cfg.districts ? 1.2 : 0.35;
  const [bw, bs, be, bn] = cfg.bbox;
  const bbox = (proj ? cfg.bbox : [bw - DRAW_MARGIN, bs - DRAW_MARGIN, be + DRAW_MARGIN, bn + DRAW_MARGIN]).join(',');
  const projStr = proj && `+proj=laea +lat_0=${proj.lat0} +lon_0=${proj.lon0} +R=6371000`;
  const rectM = proj && proj.rect.map((v) => v * 1000).join(',');
  // Clip (and for projected maps: project, clip to the rectangle, unproject), then simplify.
  const area = (keepShapes = true) =>
    [
      `-clip bbox=${bbox}`,
      proj ? `-proj ${projStr} from=wgs84 -clip bbox=${rectM}` : '',
      `-simplify ${cfg.simplify}${keepShapes ? ' keep-shapes' : ''}`,
      cfg.minIslandKm2 ? `-filter-islands min-area=${cfg.minIslandKm2}km2` : '',
      proj ? '-proj wgs84' : '',
    ].join(' ');

  let homeFc;
  let neighbourFc;
  let homeTest = () => false;
  if (prov) {
    homeFc = { type: 'FeatureCollection', features: prov.home };
    neighbourFc = { type: 'FeatureCollection', features: prov.neighbours };
  } else {
    // Fresh copy: the cached source is shared between maps.
    const countries = shiftGeoJSON(structuredClone(await source(cfg.countries ?? SOURCES.countries)), cfg.insets);
    homeTest = Array.isArray(cfg.home) ? (p) => cfg.home.includes(p.ADM0_A3) : cfg.home;
    const isHome = (f) => homeTest(f.properties);
    for (const f of countries.features) {
      f.properties = { code: cfg.merge?.[f.properties.ADM0_A3] ?? f.properties.ADM0_A3, home: isHome(f) };
    }
    homeFc = filterFeatures(countries, (f) => f.properties.home);
    neighbourFc = filterFeatures(countries, (f) => !f.properties.home);
  }

  const homeCountries = await shape(homeFc, `-dissolve code ${area()} -filter-slivers`);
  const home = await shape(homeFc, `-dissolve code ${area()} -filter-slivers -dissolve`);
  // An island country may have no neighbour within its bbox (mapshaper fails on an empty layer).
  const [cw, cs, ce, cn] = bbox.split(',').map(Number);
  const nearby = filterFeatures(neighbourFc, (f) => {
    const [w, s, e, n] = boundsOf([f]);
    return w < ce && e > cw && s < cn && n > cs;
  });
  const neighbours = nearby.features.length ? await shape(nearby, `${area()} -filter-slivers`) : { features: [] };

  let districts = [];
  // Borders of the sub-maps (provinces, regions), drawn a bit clearer than districts.
  let regions = [];
  if (prov?.provinces) {
    // Whole Netherlands: province borders.
    regions = parts(await shape(prov.provinces, `-dissolve prov ${area()} -innerlines`));
  } else if (prov?.districts) {
    // Region: the borders of its districts (German regions: Berlin, Hamburg, Bremen).
    districts = parts(await shape(prov.districts, `-dissolve district ${area()} -innerlines`));
  } else if (cfg.districtOf) {
    const admin1 = shiftGeoJSON(structuredClone(await source(SOURCES.admin1)), cfg.insets);
    const homeAdmin = filterFeatures(admin1, (f) => homeTest({ ADM0_A3: f.properties.adm0_a3 }));
    for (const f of homeAdmin.features) f.properties = { district: cfg.districtOf(f.properties) };
    if (!cfg.regions) {
      districts = parts(await shape(homeAdmin, `-dissolve district ${area()} -innerlines`));
    } else {
      // Regions: their borders, and the district borders inside each region (not on top of a
      // region border). Simplified once, so the lines meet exactly.
      const simple = await shape(homeAdmin, `-dissolve district ${area()}`);
      for (const f of simple.features) {
        const r = cfg.regions.find((x) => x.districts.includes(f.properties.district));
        if (!r) throw new Error(`District in no region: ${f.properties.district}`);
        f.properties.region = r.id;
      }
      regions = parts(await shape(simple, '-dissolve region -innerlines'));
      for (const r of cfg.regions) {
        districts.push(...parts(await shape(filterFeatures(simple, (f) => f.properties.region === r.id), '-innerlines')));
      }
    }
  }

  const riverFeatures = [];
  const riverSources = [SOURCES.rivers, ...(cfg.europeanRivers === false ? [] : [SOURCES.riversEurope])];
  for (const src of riverSources) {
    const fc = shiftGeoJSON(structuredClone(await source(src)), cfg.insets);
    const kept = filterFeatures(fc, (f) => (f.properties.scalerank ?? 10) <= (cfg.riverMaxRank ?? 99));
    for (const f of (await shape(kept, area(false))).features ?? []) {
      // scalerank: lower = more important river -> drawn wider.
      const rank = f.properties.scalerank ?? 10;
      riverFeatures.push({ type: 'Feature', properties: { r: rank }, geometry: f.geometry });
    }
  }

  const lakeFeatures = [];
  const lakeSources = [SOURCES.lakes, ...(cfg.europeanRivers === false ? [] : [SOURCES.lakesEurope])];
  for (const src of lakeSources) {
    const fc = shiftGeoJSON(structuredClone(await source(src)), cfg.insets);
    const kept = filterFeatures(fc, (f) => (f.properties.scalerank ?? 10) <= (cfg.lakeMaxRank ?? 99));
    lakeFeatures.push(...((await shape(kept, area())).features ?? []).filter((f) => f.geometry).map((f) => ({ ...f, properties: { lid: lakeFeatures.length + Math.random() } })));
  }

  const riverSplit = await splitByHome(riverFeatures, home);
  const lakeSplit = await splitByHome(lakeFeatures, home);
  const frames = cfg.insets ? insetFrames(cfg.insets, await source(cfg.countries ?? SOURCES.countries)) : [];
  // Re-projected insets (Alaska) only move their own country's land: the water of the
  // neighbour that came along (Yukon) would lie in the sea there.
  const rings = frames.filter((f) => f.ring).map((f) => f.ring);
  if (rings.length) {
    const points = (c) => (typeof c[0] === 'number' ? [c] : c.flatMap(points));
    const inFrame = (f) => points(f.geometry?.coordinates ?? []).some((p) => rings.some((r) => insideRing(p, r)));
    riverSplit.outside.features = (riverSplit.outside.features ?? []).filter((f) => !inFrame(f));
    lakeSplit.outside.features = (lakeSplit.outside.features ?? []).filter((f) => !inFrame(f));
  }
  if (cfg.cbs) {
    // CBS land already leaves out lakes that lie outside it (IJsselmeer…); keep only lakes that
    // lie (almost) wholly inside the land, not the slivers of outside lakes along the shore.
    const area = (fc) => {
      const byLake = new Map();
      for (const f of fc.features ?? []) {
        let a = 0;
        for (const poly of parts({ features: [f] })) {
          for (const [i, ring] of poly.entries()) {
            let r = 0;
            for (let k = 0, j = ring.length - 1; k < ring.length; j = k++) r += (ring[j][0] - ring[k][0]) * (ring[j][1] + ring[k][1]);
            a += (i === 0 ? 1 : -1) * Math.abs(r / 2);
          }
        }
        byLake.set(f.properties?.lid, (byLake.get(f.properties?.lid) ?? 0) + a);
      }
      return byLake;
    };
    const total = area({ features: lakeFeatures });
    const inside = area(lakeSplit.inside);
    lakeSplit.inside.features = lakeSplit.inside.features.filter((f) => (inside.get(f.properties?.lid) ?? 0) >= 0.8 * (total.get(f.properties?.lid) ?? Infinity));
  }
  const riverList = (fc) =>
    (fc.features ?? []).flatMap((f) => parts({ features: [f] }).map((l) => ({ r: f.properties?.r ?? 10, l })));

  const out = {
    bbox: cfg.bbox,
    ...(proj ? { projection: proj } : {}),
    home: parts(home),
    neighbours: parts(neighbours),
    districts,
    ...(regions.length ? { regions } : {}),
    // Inside the playable area (drawn bright) and outside it (drawn muted).
    rivers: riverList(riverSplit.inside),
    riversOutside: riverList(riverSplit.outside),
    lakes: parts(lakeSplit.inside),
    // CBS maps: the land shape already leaves out the big lakes (IJsselmeer…); Natural Earth's
    // coarser version on top would only blur the shoreline. Lakes inside the land stay.
    lakesOutside: cfg.cbs ? [] : parts(lakeSplit.outside),
    ...(cfg.insets ? { insets: frames } : {}),
  };
  if (cfg.colorCountries) {
    const features = homeCountries.features;
    const colors = colorCountries(features, 6);
    // a3: the country code (ADM0_A3), for the country targets in build-physical.
    out.countries = features.map((f, i) => ({ c: colors[i], a3: f.properties.code, p: parts({ features: [f] }) }));
    out.borders = parts(await shape(homeFc, `-dissolve code ${area()} -filter-slivers -innerlines`));
    console.log(`  ${features.length} countries, colours used: ${new Set(colors).size}`);
  }

  const file = path.join(ROOT, 'src', 'maps', id, 'geo.json');
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(out));
  const kb = ((await fs.stat(file)).size / 1024).toFixed(0);
  console.log(`  -> ${path.relative(ROOT, file)} (${kb} KB)`);
}

// Dutch provinces: the province is the playable area, the rest of the Netherlands is shown
// like a neighbouring country. The bbox is derived from the province's shape.
for (const p of PROVINCES) {
  MAPS[p.id] = { cbs: true, province: p.cbs, simplify: '100%' };
}
// Dutch landsdelen: like the provinces, a group of them (with islands of others) is the playable area.
for (const r of NL_REGIONS) {
  const provinces = r.provinces.map((id) => PROVINCES.find((p) => p.id === id).cbs);
  MAPS[r.id] = { cbs: true, provinces, islands: r.islands, simplify: '100%' };
}

// Serbian regions: a group of districts is the playable area, the rest of Serbia is shown
// like a neighbouring country.
for (const r of SERBIA_REGIONS) {
  MAPS[r.id] = { parent: 'serbia', districts: r.districts, simplify: '70%' };
}
// German regions: a Land (with a city state inside it), the rest of Germany around it.
for (const r of GERMANY_REGIONS) {
  MAPS[r.id] = { parent: 'germany', districts: r.lands, simplify: '70%' };
}

const only = process.argv[2];
if (only && !MAPS[only]) {
  console.error(`Unknown map: ${only} (one of: ${Object.keys(MAPS).join(', ')})`);
  process.exit(1);
}
for (const [id, cfg] of Object.entries(MAPS)) {
  if (!only || only === id) await buildMap(id, cfg);
}
