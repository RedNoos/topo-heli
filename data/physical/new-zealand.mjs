// Physical features of the map 'new-zealand' for scripts/build-physical.mjs (format: see PHYSICAL there).

import { NZ_BBOX } from '../../scripts/lib.mjs';

export default {
  areas: ['NZ'],
  nameKeys: ['name'],
  // Mainland and Stewart Island; the Chatham Islands are shifted into their inset (scripts/insets.mjs).
  bbox: NZ_BBOX,
  // Names as in OSM: official dual names where they exist (Clutha River / Mata-Au).
  rivers: {
    1: ['Waikato River', 'Clutha River / Mata-Au', 'Whanganui River', 'Waitaki River', 'Waimakariri River'],
    2: ['Rakaia River', 'Buller River', 'Manawatū River', 'Rangitīkei River', 'Rangitata River', 'Clarence River'],
    // Not the Wairau and Waihou in Northland.
    3: [['Wairau River', [172.5, -42.2, 174.2, -41.3]], 'Mōkau River', 'Taieri River', ['Waihou River', [175.4, -38.2, 176.0, -37.1]], 'Rangitaiki River'],
  },
  lakes: {
    1: ['Lake Taupō', 'Lake Wakatipu', 'Lake Te Anau', ['Lake Rotorua', 'Lake Rotorua / Te Rotorua nui ā Kahumatamomoe']],
    2: ['Lake Wānaka', 'Lake Ellesmere / Te Waihora', 'Lake Tekapo / Takapō'],
    3: ['Lake Hāwea', 'Lake Waikaremoana'],
  },
  // The volcanoes are tagged natural=volcano, not peak: their summits from OSM.
  mountains: {
    1: [['Aoraki / Mount Cook', 'Aoraki / Mount Cook'], ['Mount Ruapehu', 'Tahurangi'], ['Taranaki Maunga', { lat: -39.2968, lon: 174.0634, ele: 2518 }]],
    2: [['Mount Tongariro', { lat: -39.1335, lon: 175.642, ele: 1967 }], ['Mount Ngāuruhoe', 'Mount Ngāuruhoe'], ['Mount Aspiring / Tititea', 'Mount Aspiring / Tititea']],
    3: [['Mount Earnslaw / Pikirakatahi', 'Mount Earnslaw / Pikirakatahi'], ['Tapuae-o-Uenuku', 'Tapuae-o-Uenuku']],
  },
  // The Treaty House, where the Treaty of Waitangi was signed (1840).
  landmarks: { 1: [{ name: 'Waitangi Treaty Grounds', type: 'historic', lat: -35.2658, lon: 174.0817 }] },
  // Find them all: with the landmark and the 59 listed places in data/new-zealand.json, 100 names.
  core: ['North Island / Te Ika-a-Māui', 'South Island / Te Waipounamu', 'Stewart Island / Rakiura', 'Chatham Islands / Rēkohu', 'Aotea / Great Barrier Island',
    'Coromandel Peninsula', 'Banks Peninsula', 'Fiordland', 'Southern Alps / Kā Tiritiri o te Moana', 'Northland', 'Canterbury', 'Otago',
    'Tasman Sea', 'Te Moana-o-Raukawa / Cook Strait', 'Te Ara-a-Kiwa / Foveaux Strait', 'Hauraki Gulf / Tīkapa Moana', 'Bay of Plenty', 'Golden Bay / Mohua', 'Milford Sound / Piopiotahi', 'Tasman Bay / Te Tai-o-Aorere',
    'Waikato River', 'Clutha River / Mata-Au', 'Whanganui River', 'Waitaki River', 'Waimakariri River', 'Rakaia River', 'Buller River', 'Manawatū River',
    'Lake Taupō', 'Lake Wakatipu', 'Lake Te Anau', 'Lake Wānaka', 'Lake Rotorua', 'Lake Ellesmere / Te Waihora',
    'Aoraki / Mount Cook', 'Mount Ruapehu', 'Taranaki Maunga', 'Mount Tongariro', 'Mount Aspiring / Tititea', 'Mount Ngāuruhoe'],
  zones: {
    1: [
      { name: 'North Island / Te Ika-a-Māui', type: 'island', landAt: [175.6, -38.5] },
      { name: 'South Island / Te Waipounamu', type: 'island', landAt: [170.4, -43.6] },
      { name: 'Stewart Island / Rakiura', type: 'island', landAt: [167.9, -47.0] },
      { name: 'Chatham Islands / Rēkohu', type: 'island', admin1: ['NZL', 'Chatham Islands Territory'] },
    ],
    // Regions (Natural Earth names), not the ones named like their city (Auckland, Wellington,
    // Nelson, Gisborne) nor Bay of Plenty (asked as the bay).
    2: [
      ...[
        ['Northland', 'Northland'], ['Waikato', 'Waikato'], ["Hawke's Bay", "Hawke's Bay"], ['Taranaki', 'Taranaki'],
        ['Manawatū-Whanganui', 'Manawatu-Wanganui'], ['Marlborough', 'Marlborough District'], ['Tasman', 'Tasman District'],
        ['West Coast', 'West Coast'], ['Canterbury', 'Canterbury'], ['Otago', 'Otago'], ['Southland', 'Southland'],
      ].map(([name, ne]) => ({ name, type: 'region', admin1: ['NZL', ne] })),
      { name: 'Aotea / Great Barrier Island', type: 'island', landAt: [175.43, -36.2] },
      { name: 'Coromandel Peninsula', outline: [[175.35, -36.42], [176.2, -36.42], [176.2, -37.25], [175.6, -37.2], [175.45, -37.1], [175.42, -36.9]] },
      { name: 'Banks Peninsula', outline: [[172.72, -43.58], [173.2, -43.58], [173.2, -43.98], [172.62, -43.98], [172.66, -43.75]] },
      // West of Lakes Te Anau and Manapōuri.
      { name: 'Fiordland', outline: [[166.3, -44.6], [167.9, -44.6], [167.75, -45.0], [167.65, -45.5], [167.6, -46.0], [167.2, -46.3], [166.3, -46.3]] },
      // The main divide from Arthur's Pass to Haast Pass.
      { name: 'Southern Alps / Kā Tiritiri o te Moana', outline: [[171.9, -42.7], [171.95, -43.0], [171.0, -43.6], [170.3, -44.1], [169.4, -44.4], [169.0, -44.25], [169.9, -43.6], [170.9, -43.1], [171.4, -42.75]] },
    ],
    3: [{ name: 'Waiheke Island', type: 'island', landAt: [175.09, -36.79] }],
  },
  waterAreas: {
    1: [
      // West of the islands, from Cape Reinga to Fiordland (the land is cut out).
      { name: 'Tasman Sea', type: 'water', outline: [[166.0, -34.5], [172.5, -34.3], [174.5, -38.5], [174.0, -39.8], [172.8, -40.5], [171.5, -42.0], [170.5, -43.1], [168.5, -44.2], [166.6, -45.5], [166.0, -46.5]] },
      { name: 'Te Moana-o-Raukawa / Cook Strait', type: 'water', relation: 13512115 },
      { name: 'Te Ara-a-Kiwa / Foveaux Strait', type: 'water', relation: 13579264 },
      { name: 'Hauraki Gulf / Tīkapa Moana', type: 'water', relation: 8536014 },
      { name: 'Bay of Plenty', type: 'water', relation: 9581427 },
    ],
    2: [
      { name: 'Golden Bay / Mohua', type: 'water', relation: 8518610 },
      { name: 'Tasman Bay / Te Tai-o-Aorere', type: 'water', relation: 8499159 },
      { name: 'Milford Sound / Piopiotahi', type: 'water', relation: 10706231 },
      { name: 'Hawke Bay', type: 'water', relation: 6723730 },
    ],
    3: [
      { name: 'Pegasus Bay', type: 'water', relation: 9570594 },
      { name: 'Kaipara Harbour', type: 'water', relation: 8659194 },
      { name: 'Manukau Harbour', type: 'water', relation: 8534169 },
    ],
  },
};
