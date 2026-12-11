// Physical features of the map 'serbia' for scripts/build-physical.mjs (format: see PHYSICAL there).

export default {
  areas: ['RS', 'XK'],
  bbox: [18.1, 41.5, 23.6, 46.55],
  rivers: {
    1: ['Dunav', 'Sava', 'Tisa', 'Drina', 'Velika Morava', 'Zapadna Morava', 'Južna Morava', 'Ibar'],
    2: ['Timok', 'Nišava', 'Tamiš', 'Begej', 'Kolubara', 'Lim'],
    3: ['Mlava', 'Pek', ['Toplica', [20.8, 42.9, 22.0, 43.5]], 'Pčinja', 'Rasina', 'Uvac', 'Jadar', 'Studenica', 'Sitnica', 'Beli Drim'],
  },
  lakes: {
    1: ['Đerdapsko jezero', 'Vlasinsko jezero', 'Palićko jezero', 'Srebrno jezero'],
    2: [['Perućac', 'Jezero Perućac'], 'Zlatarsko jezero', ['Gazivode', 'Jezero Gazivode'], 'Uvačko jezero', 'Borsko jezero'],
    3: ['Bovansko jezero', 'Garaško jezero', 'Zaovinsko jezero', 'Gružansko jezero', 'Ludaško jezero', 'Savsko jezero'],
  },
  mountains: {
    1: [['Kopaonik', 'Pančićev vrh'], ['Zlatibor', { lat: 43.654, lon: 19.64, ele: 1496 }], ['Fruška gora', { lat: 45.157, lon: 19.709, ele: 540 }], ['Tara', 'Zborište'], ['Stara planina', { lat: 43.395, lon: 22.678, ele: 2169 }]],
    2: [['Rtanj', 'Šiljak'], ['Suva planina', 'Trem'], ['Golija', 'Jankov kamen'], ['Avala', 'Avala'], ['Rudnik', 'Cvijićev vrh'], ['Šar planina', 'Ljuboten'], ['Prokletije', 'Đeravica'], ['Besna Kobila', 'Besna Kobila']],
    3: [['Maljen', 'Kraljev sto'], ['Povlen', 'Mali Povlen'], ['Jastrebac', 'Velika Đulica'], ['Radan', 'Šopot'], ['Zlatar', 'Golo brdo'], ['Goč', 'Krnja jela'], ['Kosmaj', 'Kosmaj'], ['Cer', { lat: 44.606, lon: 19.488, ele: 687 }], ['Ozren', 'Leskovik'], ['Vidlič', { lat: 43.137, lon: 22.819, ele: null }], ['Ovčar', 'Ovčar'], ['Kablar', 'Kablar']],
  },
  // "Find them all": the level 1 and 2 waters and mountains (with 64 places in cities.json: 100 names).
  core: ['Dunav', 'Sava', 'Tisa', 'Drina', 'Velika Morava', 'Zapadna Morava', 'Južna Morava', 'Ibar', 'Timok', 'Nišava', 'Tamiš', 'Begej', 'Kolubara', 'Lim',
    'Đerdapsko jezero', 'Vlasinsko jezero', 'Palićko jezero', 'Srebrno jezero', 'Perućac', 'Zlatarsko jezero', 'Gazivode', 'Uvačko jezero', 'Borsko jezero',
    'Kopaonik', 'Zlatibor', 'Fruška gora', 'Tara', 'Stara planina', 'Rtanj', 'Suva planina', 'Golija', 'Avala', 'Rudnik', 'Šar planina', 'Prokletije', 'Besna Kobila'],
};
