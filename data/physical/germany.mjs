// Physical features of the map 'germany' for scripts/build-physical.mjs (format: see PHYSICAL there).

export default {
  areas: ['DE'],
  // OSM names in Germany are German: no need to search other name tags.
  nameKeys: ['name'],
  bbox: [5.6, 47.1, 15.2, 55.1],
  rivers: {
    1: [
      // Border stretches carry both names in OSM.
      { name: 'Rhein', osm: ['Rhein', 'Rhein / Rhin', 'Rhin / Rhein'] },
      'Elbe', 'Donau', 'Weser',
      // The border river is named in Polish (Odra) in OSM; not the Oder in the Harz.
      { name: 'Oder', osm: ['Oder', 'Odra', 'Oder / Odra', 'Odra / Oder'], box: [13.5, 51.0, 15.2, 54.0] },
    ],
    2: [
      { name: 'Mosel', osm: ['Mosel', 'Mosel / Moselle', 'Moselle / Mosel', 'Mosel / Musel', 'Musel / Mosel'] },
      // Not the small Ems in Hessen.
      ['Ems', [6.9, 51.7, 8.7, 53.6]],
      'Main', 'Neckar', 'Ruhr', 'Isar', 'Inn', 'Saale', 'Spree', 'Havel',
      { name: 'Nord-Ostsee-Kanal', type: 'canal', canals: true },
      { name: 'Mittellandkanal', type: 'canal', canals: true },
    ],
    // No Fulda: also a city.
    3: [
      'Lahn', 'Werra', 'Lech', 'Aller', 'Leine', 'Mulde', 'Saar', 'Lippe',
      { name: 'Main-Donau-Kanal', type: 'canal', canals: true },
      { name: 'Dortmund-Ems-Kanal', type: 'canal', canals: true },
    ],
  },
  lakes: {
    1: ['Bodensee'],
    2: ['Müritz', 'Chiemsee'],
    // Not the Schweriner See: OSM splits it, and a lake in Brandenburg has the same name.
    3: ['Starnberger See', 'Ammersee', 'Steinhuder Meer', 'Edersee'],
  },
  // Mountain ranges at their highest peak; fixed coordinates where a higher peak elsewhere has
  // the same name (Lemberg, Schneeberg, ...).
  mountains: {
    1: [['Alpen', 'Zugspitze'], ['Schwarzwald', 'Feldberg'], ['Harz', 'Brocken']],
    2: [['Sauerland', 'Kahler Asten'], ['Eifel', 'Hohe Acht'], ['Hunsrück', 'Erbeskopf'], ['Bayerischer Wald', 'Großer Arber'], ['Erzgebirge', 'Fichtelberg'], ['Thüringer Wald', 'Großer Beerberg'], ['Taunus', 'Großer Feldberg'], ['Rhön', 'Wasserkuppe'], ['Schwäbische Alb', { lat: 48.1503, lon: 8.7471, ele: 1015 }]],
    3: [['Fichtelgebirge', { lat: 50.0478, lon: 11.8539, ele: 1051 }], ['Odenwald', { lat: 49.4728, lon: 9.0392, ele: 626 }], ['Spessart', { lat: 50.0119, lon: 9.3778, ele: 586 }], ['Vogelsberg', 'Taufstein'], ['Westerwald', 'Fuchskaute'], ['Teutoburger Wald', { lat: 51.8414, lon: 8.9358, ele: 468 }], ['Pfälzerwald', 'Kalmit'], ['Elbsandsteingebirge', 'Großer Zschirnstein']],
  },
  // Find them all: with the 60 listed places in data/germany.json, 100 names. Based on the
  // TopoSite list of Germany, plus well-known rivers, lakes, ranges and islands.
  core: ['Nordsee', 'Ostsee', 'Rhein', 'Elbe', 'Donau', 'Weser', 'Oder', 'Mosel', 'Ems', 'Ruhr', 'Main', 'Neckar', 'Isar', 'Inn', 'Saale', 'Spree', 'Havel',
    'Nord-Ostsee-Kanal', 'Mittellandkanal', 'Bodensee', 'Müritz', 'Chiemsee',
    'Alpen', 'Schwarzwald', 'Harz', 'Sauerland', 'Eifel', 'Hunsrück', 'Bayerischer Wald', 'Erzgebirge', 'Thüringer Wald', 'Taunus', 'Rhön', 'Schwäbische Alb',
    'Norddeutsches Tiefland', 'Ostfriesland', 'Lüneburger Heide', 'Ruhrgebiet', 'Rügen', 'Sylt'],
  // Länder (not the city states: same names as their cities), landscapes and islands.
  // Outlines are rough (no official border), cut to the land.
  zones: {
    2: [
      ...['Schleswig-Holstein', 'Niedersachsen', 'Mecklenburg-Vorpommern', 'Brandenburg', 'Sachsen-Anhalt', 'Sachsen', 'Thüringen', 'Nordrhein-Westfalen', 'Hessen', 'Rheinland-Pfalz', 'Saarland', 'Baden-Württemberg', 'Bayern'].map((name) => ({ name, type: 'state', admin1: ['DEU', name] })),
      // The lowland north of the Mittelgebirge: Rheine - Osnabrück - Hannover - Magdeburg - Leipzig - Görlitz.
      { name: 'Norddeutsches Tiefland', outline: [[5.8, 52.0], [7.0, 52.15], [7.6, 52.3], [8.3, 52.4], [9.0, 52.3], [9.7, 52.3], [10.5, 52.2], [11.2, 52.05], [11.8, 51.75], [12.3, 51.45], [13.0, 51.35], [13.8, 51.25], [15.1, 51.15], [15.1, 55.1], [5.8, 55.1]] },
      // Districts Aurich, Wittmund and Leer, and Emden, with the East Frisian islands.
      { name: 'Ostfriesland', outline: [[6.95, 53.05], [7.25, 53.0], [7.6, 53.05], [7.8, 53.25], [7.95, 53.45], [8.05, 53.55], [7.95, 53.85], [6.6, 53.85], [6.9, 53.35]] },
      { name: 'Ruhrgebiet', outline: [[6.6, 51.35], [6.6, 51.65], [7.1, 51.72], [7.7, 51.72], [7.9, 51.6], [7.6, 51.38], [7.2, 51.32], [6.9, 51.33]] },
      { name: 'Rügen', type: 'island', landAt: [13.4, 54.45] },
      { name: 'Sylt', type: 'island', landAt: [8.31, 54.9] },
    ],
    3: [
      { name: 'Lüneburger Heide', outline: [[9.6, 52.65], [10.4, 52.55], [10.85, 52.8], [10.75, 53.2], [10.2, 53.32], [9.75, 53.2], [9.5, 52.95]] },
      { name: 'Fehmarn', type: 'island', landAt: [11.15, 54.47] },
      { name: 'Usedom', type: 'island', landAt: [14.05, 53.95] },
    ],
  },
  // Seas: rough outlines with their edges on land (the land is cut out).
  waterAreas: {
    1: [
      { name: 'Nordsee', type: 'water', outline: [[5.2, 53.25], [7.2, 53.25], [8.3, 53.3], [9.35, 53.75], [9.3, 54.2], [9.0, 54.6], [8.9, 55.5], [5.2, 55.5]] },
      { name: 'Ostsee', type: 'water', outline: [[9.6, 54.35], [10.3, 53.85], [11.2, 53.85], [12.3, 54.05], [13.2, 53.95], [14.0, 53.8], [15.6, 53.8], [15.6, 55.6], [9.6, 55.6]] },
    ],
  },
};
