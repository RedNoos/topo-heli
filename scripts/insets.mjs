// Insets: far-away parts of a country moved closer to the mainland at build time, as in an atlas
// (drawn in a dashed frame). Everything inside `box` (source lon/lat) is moved, so the game sees it
// as an ordinary nearby part of the map:
// - `shift` [dLon, dLat]: moved as it is (small islands: the Chathams);
// - `from`, `to` [lon, lat] and `scale`: re-projected (Lambert azimuthal equal-area around `from`),
//   scaled and placed with `from` at `to` in the map's projection `proj` (Alaska, Hawaii), so a
//   large area keeps its shape far from its own latitude.
// A ring or line is moved only when it lies wholly inside the box, and with `country` (ADM0_A3)
// only that country's features: a neighbour reaching into the box (Canada) stays where it is.
// Used by build-map, build-places and build-physical; apply it to raw source data, before
// clipping to the map.

/** Projection of the US map (build-map.mjs), also used to place its insets. */
export const USA_LAEA = { lon0: -96, lat0: 38 };

export const INSETS = {
  'new-zealand': [
    // The Chatham Islands lie ~800 km east of Christchurch, across the 180° meridian: moved to
    // ~170 km east of Banks Peninsula (lon -176.5 -> 176.0).
    { name: 'Chatham Islands', box: [-177.1, -44.5, -175.9, -43.55], shift: [352.5, 0] },
  ],
  usa: [
    // Alaska at 0.4 times its size (about the size of Colorado), top left: in the Pacific west
    // of Washington, its frame ~90 km off Vancouver Island. The Aleutians west of 180° (Attu,
    // Kiska) are left out.
    { name: 'Alaska', country: 'USA', box: [-180, 51, -129.9, 71.6], from: [-152, 63], to: [-134.24, 42.65], scale: 0.4, proj: USA_LAEA },
    // The main Hawaiian islands at their own size, west of California, its frame ~110 km off the
    // coast (not the Northwestern Hawaiian Islands).
    { name: 'Hawaii', country: 'USA', box: [-160.6, 18.8, -154.7, 22.4], from: [-157.5, 20.6], to: [-124.58, 31.39], scale: 1, proj: USA_LAEA },
  ],
};
// The regular US map has the same insets as the states map.
INSETS['usa-topo'] = INSETS.usa;

const R = 6371;
const D = Math.PI / 180;

/** Lambert azimuthal equal-area around [lon0, lat0]: lon/lat -> km (y north). */
function laea([lon0, lat0], lon, lat) {
  const phi = lat * D;
  const dl = (lon - lon0) * D;
  const cosc = Math.cos(phi) * Math.cos(dl);
  const k = Math.sqrt(2 / (1 + Math.sin(lat0 * D) * Math.sin(phi) + Math.cos(lat0 * D) * cosc));
  return [R * k * Math.cos(phi) * Math.sin(dl), R * k * (Math.cos(lat0 * D) * Math.sin(phi) - Math.sin(lat0 * D) * cosc)];
}

/** Inverse of laea: km -> lon/lat. */
function laeaInverse([lon0, lat0], x, y) {
  const rho = Math.hypot(x, y);
  if (rho === 0) return [lon0, lat0];
  const c = 2 * Math.asin(rho / (2 * R));
  const lat = Math.asin(Math.cos(c) * Math.sin(lat0 * D) + (y * Math.sin(c) * Math.cos(lat0 * D)) / rho);
  const lon = lon0 * D + Math.atan2(x * Math.sin(c), rho * Math.cos(lat0 * D) * Math.cos(c) - y * Math.sin(lat0 * D) * Math.sin(c));
  return [lon / D, lat / D];
}

/** Where the inset puts a point of its box. */
function move(inset, lon, lat) {
  if (inset.shift) return [lon + inset.shift[0], lat + inset.shift[1]];
  const center = [inset.proj.lon0, inset.proj.lat0];
  const [tx, ty] = laea(center, ...inset.to);
  const [x, y] = laea(inset.from, lon, lat);
  return laeaInverse(center, tx + x * inset.scale, ty + y * inset.scale);
}

const inBox = (box, lon, lat) => lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3];

/** The point, moved if it lies in one of the insets' boxes. */
export function shiftPoint(insets, lon, lat) {
  const inset = insets?.find((i) => inBox(i.box, lon, lat));
  return inset ? move(inset, lon, lat) : [lon, lat];
}

/** Country code of a Natural Earth feature (admin-0 or admin-1), if it has one. */
const countryOf = (p) => p?.ADM0_A3 ?? p?.adm0_a3;

/** Moves a GeoJSON FeatureCollection in place (all geometry types): whole rings and lines only. */
export function shiftGeoJSON(fc, insets) {
  if (!insets?.length) return fc;
  const walk = (c, list) => {
    if (!c.length) return;
    if (typeof c[0] === 'number') {
      // A Point.
      const inset = list.find((i) => inBox(i.box, c[0], c[1]));
      if (inset) [c[0], c[1]] = move(inset, c[0], c[1]);
    } else if (typeof c[0][0] === 'number') {
      // A ring or line: moved when all of it lies in one box.
      const inset = list.find((i) => c.every((p) => inBox(i.box, p[0], p[1])));
      if (inset) for (const p of c) [p[0], p[1]] = move(inset, p[0], p[1]);
    } else c.forEach((x) => walk(x, list));
  };
  for (const f of fc.features ?? []) {
    if (!f.geometry?.coordinates) continue;
    const code = countryOf(f.properties);
    const list = insets.filter((i) => !i.country || !code || i.country === code);
    if (list.length) walk(f.geometry.coordinates, list);
  }
  return fc;
}

/** Shifts an Overpass answer in place: node positions, way/member geometries and centers. */
export function shiftOsm(data, insets) {
  if (!insets?.length) return data;
  const pt = (p) => {
    if (!p || typeof p.lat !== 'number') return;
    [p.lon, p.lat] = shiftPoint(insets, p.lon, p.lat);
  };
  for (const el of data.elements ?? []) {
    pt(el);
    pt(el.center);
    el.geometry?.forEach(pt);
    for (const m of el.members ?? []) {
      pt(m);
      m.geometry?.forEach(pt);
    }
  }
  return data;
}

/** Margin (km on the map) between a re-projected inset's land and its frame. */
const FRAME_MARGIN_KM = 50;

/**
 * The frames to draw on the map. Shifted insets: the box after the shift (lon/lat bounds).
 * Re-projected ones: a rectangle in the map's projection around the inset's land (rings of
 * `countries`, the unmoved Natural Earth admin-0 layer, that lie wholly in the box), as a lon/lat
 * ring sampled along its edges.
 */
export const insetFrames = (insets, countries) =>
  (insets ?? []).map((i) => {
    const [w, s, e, n] = i.box;
    if (i.shift) return { name: i.name, box: [w + i.shift[0], s + i.shift[1], e + i.shift[0], n + i.shift[1]] };
    const center = [i.proj.lon0, i.proj.lat0];
    const rings = (countries?.features ?? [])
      .filter((f) => !i.country || countryOf(f.properties) === i.country)
      .flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : []))
      .map((poly) => poly[0])
      .filter((ring) => ring.every((p) => inBox(i.box, p[0], p[1])));
    if (!rings.length) throw new Error(`Inset ${i.name}: no land in its box`);
    const km = rings.flat().map(([lon, lat]) => laea(center, ...move(i, lon, lat)));
    const [x0, y0] = [Math.min(...km.map((p) => p[0])) - FRAME_MARGIN_KM, Math.min(...km.map((p) => p[1])) - FRAME_MARGIN_KM];
    const [x1, y1] = [Math.max(...km.map((p) => p[0])) + FRAME_MARGIN_KM, Math.max(...km.map((p) => p[1])) + FRAME_MARGIN_KM];
    const steps = Array.from({ length: 9 }, (_, k) => k / 8);
    const corners = [
      ...steps.map((f) => [x0 + f * (x1 - x0), y1]),
      ...steps.map((f) => [x1, y1 - f * (y1 - y0)]),
      ...steps.map((f) => [x1 - f * (x1 - x0), y0]),
      ...steps.map((f) => [x0, y0 + f * (y1 - y0)]),
    ];
    const r = (v) => +v.toFixed(4);
    return { name: i.name, ring: corners.map(([x, y]) => laeaInverse(center, x, y).map(r)) };
  });
