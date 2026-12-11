// Physical features of the map 'netherlands' for scripts/build-physical.mjs (format: see PHYSICAL there).

export default {
  areas: ['NL'],
  bbox: [2.9, 50.6, 7.6, 53.75],
  rivers: {
    1: [
      // From the border at Lobith: Bovenrijn (part of the German-named Rhein relation),
      // Pannerdensch Kanaal, Nederrijn. The box keeps the Rhein relation to that stretch.
      { name: 'Rijn', osm: ['Rijn', 'Bovenrijn', 'Nederrijn', 'Pannerdensch Kanaal', 'Rhein'], box: [5.3, 51.82, 6.115, 52.0], canals: true },
      // The box leaves out a creek called Waal on IJsselmonde (Rotterdam).
      { name: 'Waal', osm: ['Waal'], box: [4.9, 51.75, 6.2, 51.95] },
      'Maas', 'IJssel', 'Lek',
    ],
    2: [
      'Amstel',
      ['Vecht', [4.85, 52.0, 5.15, 52.35]],
      // Old spelling on most ways; the river relation uses the German name.
      { name: 'Overijsselse Vecht', osm: ['Vecht', 'Overijsselse Vecht', 'Overijsselsche Vecht', 'Vechte'], box: [6.0, 52.45, 7.1, 52.7] },
      'Linge', 'Oude IJssel',
      // OSM uses the old spelling.
      { name: 'Hollandse IJssel', osm: ['Hollandsche IJssel', 'Gekanaliseerde Hollandsche IJssel'] },
      'Nieuwe Maas', 'Oude Maas',
      { name: 'Merwede', osm: ['Boven-Merwede', 'Beneden-Merwede', 'Nieuwe Merwede'] },
      'Zwarte Water',
      // Canals on the basislijst topografie.
      { name: 'Noordzeekanaal', type: 'canal', canals: true },
      { name: 'Amsterdam-Rijnkanaal', type: 'canal', canals: true },
      { name: 'Nieuwe Waterweg', osm: ['Nieuwe Waterweg', 'Scheur'], type: 'canal', canals: true },
      // Utrecht – Woerden – Leiden – Katwijk; not the Oude Rijn near Zevenaar. Partly canal.
      { name: 'Oude Rijn', osm: ['Oude Rijn', 'Leidsche Rijn', 'Leidse Rijn'], box: [4.3, 52.0, 5.15, 52.25], canals: true },
    ],
    3: ['Eem', 'Dommel', 'Roer', 'Berkel', 'Dinkel', 'Regge', 'Geul', 'Niers', 'Mark', 'Schipbeek', 'Reitdiep'],
  },
  lakes: {},
  mountains: { 2: [['Vaalserberg', { lat: 50.7548, lon: 6.0207, ele: 322 }]] },
  // On the basislijst topografie (asked first); all zones, landmarks and lines below are too.
  zonesCore: 'all',
  core: ['Rijn', 'Waal', 'Maas', 'IJssel', 'Lek', 'Noordzeekanaal', 'Amsterdam-Rijnkanaal', 'Nieuwe Waterweg', 'Waddenzee', 'IJsselmeer', 'Markermeer', 'Oosterschelde', 'Westerschelde', 'Vaalserberg'],
  // Areas (gebieden) of the basislijst topografie: found by flying (well) into them.
  // Sources: a CBS province, the CBS land part (island) at a point, CBS municipalities, an OSM
  // relation or a rough outline; always cut to the land. ('areas' = Overpass country areas.)
  zones: {
    1: [
      ...[['Groningen', 'Groningen'], ['Friesland', 'Fryslân'], ['Drenthe', 'Drenthe'], ['Overijssel', 'Overijssel'], ['Flevoland', 'Flevoland'], ['Gelderland', 'Gelderland'], ['Utrecht', 'Utrecht'], ['Noord-Holland', 'Noord-Holland'], ['Zuid-Holland', 'Zuid-Holland'], ['Zeeland', 'Zeeland'], ['Noord-Brabant', 'Noord-Brabant'], ['Limburg', 'Limburg']].map(([name, cbs]) => ({ name, type: 'province', cbsProvince: cbs })),
      { name: 'Texel', type: 'island', landAt: [4.8, 53.08] },
      { name: 'Vlieland', type: 'island', landAt: [4.92, 53.23] },
      { name: 'Terschelling', type: 'island', landAt: [5.3, 53.39] },
      { name: 'Ameland', type: 'island', landAt: [5.77, 53.45] },
      { name: 'Schiermonnikoog', type: 'island', landAt: [6.2, 53.48] },
    ],
    2: [
      { name: 'Zeeuws-Vlaanderen', municipalities: ['Sluis', 'Terneuzen', 'Hulst'] },
      { name: 'Haarlemmermeer', municipalities: ['Haarlemmermeer'] },
      { name: 'Twente', municipalities: ["Almelo","Borne","Dinkelland","Enschede","Haaksbergen","Hellendoorn","Hengelo (O.)","Hof van Twente","Losser","Oldenzaal","Rijssen-Holten","Tubbergen","Twenterand","Wierden"] },
      { name: 'Veluwe', relation: 2762589 }, // Natura 2000 area
      { name: 'Biesbos', relation: 14616038 }, // Nationaal Park De Biesbosch
      { name: 'Rijnmond', relation: 11961545 }, // veiligheidsregio Rotterdam-Rijnmond
      // No official border: a generous ring around the four big cities and the Groene Hart.
      { name: 'Randstad', outline: [[4.55, 52.52], [4.85, 52.5], [5.08, 52.46], [5.3, 52.38], [5.42, 52.2], [5.2, 51.98], [4.85, 51.78], [4.55, 51.8], [4.3, 51.84], [4.08, 51.98], [4.25, 52.12], [4.42, 52.28]] },
    ],
  },
  // Points of the basislijst: Schiphol (airport), Vaalserberg (in mountains below).
  landmarks: { 2: [{ name: 'Schiphol', type: 'airport', lat: 52.3086, lon: 4.7639 }] },
  // Lines to follow that are not waterways: the Afsluitdijk (its A7 carriageways).
  lines: { 2: [{ name: 'Afsluitdijk', type: 'dike', query: 'way["name"="Afsluitdijk"]["highway"="motorway"]' }] },
  waterAreas: {
    1: [
      { name: 'Waddenzee', relation: 5909370, type: 'water' }, // protected-area boundary: land is cut out
      { name: 'IJsselmeer', relation: 945096 },
      { name: 'Markermeer', relation: 49368 },
    ],
    2: [
      { name: 'Oosterschelde', relation: 6846427, type: 'water' },
      // Not a polygon in OSM (sea per the coastline): rough outline from the mouth
      // (Vlissingen - Breskens) to the Belgian border, with its edges on land.
      {
        name: 'Westerschelde',
        type: 'water',
        outline: [[3.5, 51.47], [3.6, 51.475], [3.8, 51.475], [3.95, 51.465], [4.05, 51.465], [4.15, 51.445], [4.24, 51.425], [4.25, 51.37], [4.2, 51.345], [4.0, 51.325], [3.8, 51.325], [3.6, 51.355], [3.5, 51.375]],
      },
    ],
  },
  // Background water, drawn but never asked: the connections that make the rivers reach the
  // sea (the base map draws these as part of its rivers, the detailed layer replaces it).
  context: {
    lines: [
      'Nieuwe Waterweg', 'Scheur', 'Het Scheur', 'Noord', 'Dordtsche Kil', 'Spui', 'Amer', 'Bergsche Maas',
      'Afgedamde Maas', 'Pannerdensch Kanaal', 'Noordzeekanaal', 'Lekkanaal',
    ],
    // Real water surfaces (river banks, harbours, lakes…) so wide water such as the delta
    // and the Rotterdam port is drawn at its true shape; pieces under minKm2 are dropped.
    // interval: simplification in metres (one screen pixel is ~200 m on this map).
    surfaces: { types: ['river', 'canal', 'lake', 'harbour', 'basin', 'lagoon'], minKm2: 0.2, interval: 150 },
    areas: ['Hollandsch Diep', 'Hollands Diep', 'Brielse Meer', 'Haringvliet', 'IJ', 'Ketelmeer', 'Zwarte Meer', 'Volkerak', 'Biesbosch'],
  },
};
