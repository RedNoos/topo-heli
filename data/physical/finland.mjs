// Physical features of the map 'finland' for scripts/build-physical.mjs (format: see PHYSICAL there).

export default {
  areas: ['FI'],
  nameKeys: ['name'],
  bbox: [19.0, 59.5, 31.8, 70.2],
  rivers: {
    // Border rivers carry both names in OSM.
    1: ['Kemijoki', 'Oulujoki', 'Kymijoki', 'Kokemäenjoki', { name: 'Tornionjoki', osm: ['Tornionjoki', 'Tornionjoki / Torne älv'] }],
    // Not the Iijoki stub near Savonlinna.
    2: [['Iijoki', [24.9, 64.8, 30.2, 66.2]], 'Ounasjoki', { name: 'Tenojoki', osm: ['Tenojoki', 'Teno / Tana / Deatnu'], margin: 6 }, { name: 'Vuoksi', osm: ['Vuoksi', 'Vuoksi / Вуокса'] }],
    3: ['Kitinen', { name: 'Muonionjoki', osm: ['Muonionjoki', 'Muonionjoki / Muonioälven'] }, 'Aurajoki', 'Porvoonjoki', 'Vantaanjoki'],
  },
  lakes: {
    // Päijänne: from its relation (waterAreas); ponds elsewhere share the name.
    1: ['Saimaa', 'Inarijärvi', 'Oulujärvi', 'Pielinen'],
    2: ['Näsijärvi', 'Keitele', 'Kallavesi', 'Lokan tekojärvi', 'Lappajärvi'],
    3: ['Porttipahdan tekojärvi', 'Höytiäinen', 'Lohjanjärvi', 'Vanajavesi'],
  },
  // Fells (tunturit) at their top; Halti's Finnish summit has no peak name in OSM.
  mountains: {
    1: [['Halti', { lat: 69.3086, lon: 21.2672, ele: 1324 }], ['Saana', 'Saana'], ['Koli', 'Ukko-Koli']],
    2: [['Pallastunturi', 'Taivaskero'], ['Ylläs', 'Yllästunturi'], ['Levi', 'Levi'], ['Pyhätunturi', 'Noitatunturi'], ['Ruka', 'Ruka']],
    3: [['Kaunispää', 'Kaunispää'], ['Kiilopää', 'Kiilopää'], ['Iso-Syöte', 'Iso-Syöte'], ['Aavasaksa', 'Aavasaksa']],
  },
  // Find them all: with the 60 listed places in data/finland.json, 100 names.
  core: ['Suomenlahti', 'Pohjanlahti', 'Saaristomeri', 'Kemijoki', 'Oulujoki', 'Kymijoki', 'Kokemäenjoki', 'Tornionjoki', 'Iijoki', 'Ounasjoki', 'Tenojoki', 'Vuoksi',
    'Saimaa', 'Päijänne', 'Inarijärvi', 'Oulujärvi', 'Pielinen', 'Näsijärvi', 'Keitele', 'Kallavesi', 'Lokan tekojärvi', 'Lappajärvi',
    'Halti', 'Saana', 'Koli', 'Pallastunturi', 'Ylläs', 'Levi', 'Pyhätunturi', 'Ruka',
    'Lappi', 'Ahvenanmaa', 'Järvi-Suomi', 'Uusimaa', 'Pohjois-Pohjanmaa', 'Pohjois-Karjala', 'Kainuu', 'Pirkanmaa', 'Varsinais-Suomi', 'Hailuoto'],
  // Regions (maakunnat; Natural Earth names them in English), the Lakeland and islands.
  zones: {
    2: [
      ...[
        ['Lappi', 'Lapland'], ['Pohjois-Pohjanmaa', 'Northern Ostrobothnia'], ['Kainuu', 'Kainuu'], ['Pohjois-Karjala', 'North Karelia'],
        ['Etelä-Karjala', 'South Karelia'], ['Kymenlaakso', 'Kymenlaakso'], ['Uusimaa', 'Uusimaa'], ['Varsinais-Suomi', 'Finland Proper'],
        ['Satakunta', 'Satakunta'], ['Pohjanmaa', 'Ostrobothnia'], ['Keski-Pohjanmaa', 'Central Ostrobothnia'], ['Pohjois-Savo', 'Northern Savonia'],
        ['Etelä-Savo', 'Southern Savonia'], ['Keski-Suomi', 'Central Finland'], ['Etelä-Pohjanmaa', 'Southern Ostrobothnia'], ['Pirkanmaa', 'Pirkanmaa'],
        ['Kanta-Häme', 'Tavastia Proper'], ['Päijät-Häme', 'Päijät-Häme'],
      ].map(([name, ne]) => ({ name, type: 'region', admin1: ['FIN', ne] })),
      // Åland: all its municipalities.
      { name: 'Ahvenanmaa', type: 'region', admin1: ['ALD'] },
      // The lake district: Tampere - Lahti - Lappeenranta - Joensuu - Kuopio - Jyväskylä.
      { name: 'Järvi-Suomi', outline: [[23.6, 61.2], [25.2, 61.0], [27.0, 61.0], [28.6, 61.1], [29.8, 61.7], [30.4, 62.5], [29.9, 63.4], [28.4, 63.6], [26.8, 63.5], [25.4, 63.2], [24.2, 62.5], [23.6, 61.8]] },
    ],
    3: [
      { name: 'Hailuoto', type: 'island', landAt: [24.7, 65.0] },
      { name: 'Kemiönsaari', type: 'island', landAt: [22.65, 60.15] },
    ],
  },
  // Seas: rough outlines with their edges on land (the land is cut out).
  waterAreas: {
    1: [
      // Hanko - Osmussaar to St Petersburg.
      { name: 'Suomenlahti', type: 'water', outline: [[22.7, 59.25], [22.8, 59.9], [23.6, 60.15], [25.0, 60.35], [26.5, 60.6], [27.8, 60.7], [28.8, 60.85], [30.4, 60.1], [30.4, 59.5], [28.0, 59.25]] },
      // Bothnian Sea and Bothnian Bay, from the Åland Sea to Tornio.
      { name: 'Päijänne', relation: 1239779, inland: true },
      { name: 'Pohjanlahti', type: 'water', outline: [[17.3, 60.3], [19.6, 60.4], [20.6, 60.6], [21.7, 60.8], [21.8, 61.5], [21.7, 62.4], [22.0, 63.0], [23.3, 63.75], [24.6, 64.4], [25.8, 64.9], [25.6, 65.6], [24.5, 66.1], [23.0, 66.2], [21.5, 65.6], [20.5, 64.4], [18.2, 63.2], [17.0, 62.0], [17.0, 61.0]] },
    ],
    2: [
      // Between Åland and Turku.
      { name: 'Saaristomeri', type: 'water', outline: [[20.6, 59.75], [20.6, 60.55], [21.3, 60.72], [21.7, 60.72], [22.3, 60.5], [22.85, 60.3], [22.85, 59.75]] },
    ],
  },
};
