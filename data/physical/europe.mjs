// Physical features of the map 'europe' for scripts/build-physical.mjs (format: see PHYSICAL there).
//
// Europe: from Natural Earth (see buildNaturalEarth), English names like the places; the
// translations are in the hand-made src/maps/europe/names.*.json.

export default {
  naturalEarth: true,
  // Countries as drawn (geo.json, by ADM0_A3). Not Monaco, San Marino and Vatican City: tiny,
  // and their capitals carry the same name.
  countries: {
    1: [['NLD', 'Netherlands'], ['BEL', 'Belgium'], ['DEU', 'Germany'], ['FRA', 'France'], ['GBR', 'United Kingdom'], ['ESP', 'Spain'], ['PRT', 'Portugal'],
      ['ITA', 'Italy'], ['CHE', 'Switzerland'], ['AUT', 'Austria'], ['DNK', 'Denmark'], ['NOR', 'Norway'], ['SWE', 'Sweden'], ['FIN', 'Finland'],
      ['POL', 'Poland'], ['GRC', 'Greece'], ['IRL', 'Ireland'], ['ISL', 'Iceland'], ['RUS', 'Russia']],
    2: [['LUX', 'Luxembourg'], ['CZE', 'Czechia'], ['SVK', 'Slovakia'], ['HUN', 'Hungary'], ['SVN', 'Slovenia'], ['HRV', 'Croatia'],
      ['BIH', 'Bosnia and Herzegovina'], ['SRB', 'Serbia'], ['ALB', 'Albania'], ['BGR', 'Bulgaria'], ['ROU', 'Romania'], ['UKR', 'Ukraine'],
      ['EST', 'Estonia'], ['LVA', 'Latvia'], ['LTU', 'Lithuania'], ['CYP', 'Cyprus'], ['MLT', 'Malta']],
    3: [['TUR', 'Turkey'], ['BLR', 'Belarus'], ['MDA', 'Moldova'], ['MNE', 'Montenegro'], ['MKD', 'North Macedonia'], ['AND', 'Andorra'], ['LIE', 'Liechtenstein']],
  },
  // Natural Earth river names: { name, ne: [names] } where the river has several.
  rivers: {
    1: [{ name: 'Rhine', ne: ['Rhine', 'Rhein', 'Rhin'] }, { name: 'Danube', ne: ['Danube', 'Donau'] }],
    2: ['Volga', 'Seine', 'Thames', { name: 'Rhône', ne: ['Rhône', 'Rhne'] }, 'Po'],
    3: [{ name: 'Scheldt', ne: ['Schelde'] }],
  },
  // Seas: Natural Earth marine polygons, merged (the Mediterranean with its smaller seas), or an outline.
  waterAreas: {
    1: [
      { name: 'North Sea', type: 'water', marine: ['North Sea'] },
      { name: 'Baltic Sea', type: 'water', marine: ['Baltic Sea', 'Gulf of Bothnia', 'Gulf of Finland', 'Gulf of Riga', 'Mecklenburger Bucht'] },
      {
        name: 'Mediterranean Sea',
        type: 'water',
        marine: ['Mediterranean Sea', 'Alboran Sea', 'Balearic Sea', 'Golfe du Lion', 'Ligurian Sea', 'Tyrrhenian Sea', 'Ionian Sea', 'Adriatic Sea', 'Aegean Sea', 'Sea of Crete'],
      },
      { name: 'Black Sea', type: 'water', marine: ['Black Sea'] },
    ],
    2: [
      { name: 'English Channel', type: 'water', marine: ['English Channel'] },
      // Natural Earth has only slivers: a rough outline, Trafalgar/Spartel to Gibraltar/Ceuta.
      { name: 'Strait of Gibraltar', type: 'water', outline: [[-6.05, 36.2], [-5.6, 36.05], [-5.35, 36.12], [-5.28, 35.88], [-5.6, 35.9], [-5.95, 35.77]] },
      { name: 'Caspian Sea', type: 'water', marine: ['Caspian Sea'] },
    ],
  },
  // Mountain ranges, regions and islands: a Natural Earth geography polygon (`region`), map
  // units (`units`: England, Flanders, ...), countries or a rough outline; cut to the land.
  zones: {
    1: [
      { name: 'Alps', type: 'range', region: 'ALPS' },
      { name: 'Pyrenees', type: 'range', region: 'PYRENEES' },
      // As in Dutch schoolbooks: Norway, Sweden and Denmark.
      { name: 'Scandinavia', type: 'region', countries: ['NOR', 'SWE', 'DNK'] },
    ],
    2: [
      { name: 'Ardennes', type: 'range', region: 'Ardennes' },
      { name: 'Caucasus', type: 'range', region: 'CAUCASUS MTS.' },
      { name: 'Ural Mountains', type: 'range', region: 'URAL MOUNTAINS' },
      { name: 'England', type: 'region', units: ['ENG'] },
      { name: 'Scotland', type: 'region', units: ['SCT'] },
      { name: 'Sicily', type: 'island', region: 'Sicilia' },
    ],
    3: [
      { name: 'Flanders', type: 'region', units: ['BFR'] },
      { name: 'Wallonia', type: 'region', units: ['BWR'] },
      // Same outline as on the Germany map.
      { name: 'Ruhr', type: 'region', outline: [[6.6, 51.35], [6.6, 51.65], [7.1, 51.72], [7.7, 51.72], [7.9, 51.6], [7.6, 51.38], [7.2, 51.32], [6.9, 51.33]] },
    ],
  },
  // The basislijst topografie of Europe (SLO; with its 37 cities in cities.json: 100 names).
  core: [
    'Albania', 'Belgium', 'Bosnia and Herzegovina', 'Bulgaria', 'Cyprus', 'Denmark', 'Germany', 'Estonia', 'Finland', 'France', 'Greece', 'Hungary',
    'Ireland', 'Iceland', 'Italy', 'Croatia', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta', 'Netherlands', 'Norway', 'Ukraine', 'Austria', 'Poland',
    'Portugal', 'Romania', 'Russia', 'Serbia', 'Slovenia', 'Slovakia', 'Spain', 'Czechia', 'United Kingdom', 'Sweden', 'Switzerland',
    'Danube', 'Po', 'Rhône', 'Rhine', 'Scheldt', 'Seine', 'Thames', 'Volga',
    'Caspian Sea', 'Mediterranean Sea', 'English Channel', 'North Sea', 'Baltic Sea', 'Strait of Gibraltar', 'Black Sea',
    'Alps', 'Ardennes', 'Caucasus', 'Pyrenees', 'Ural Mountains', 'England', 'Scotland', 'Flanders', 'Wallonia', 'Scandinavia', 'Ruhr', 'Sicily',
  ],
};
