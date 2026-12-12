// Physical features of the map 'usa-topo' (the United States as a regular map) for
// scripts/build-physical.mjs (format: see PHYSICAL there). Built from Natural Earth like Europe
// (`naturalEarth`): OpenStreetMap is far too detailed for a whole continent's worth of rivers.
// Rivers, lakes and seas by their Natural Earth names, ranges and regions from its geography
// polygons (`region`), peaks at their Natural Earth elevation points. Alaska and Hawaii are moved
// into their insets (scripts/insets.mjs).

import { STATE_ZONES } from './usa.mjs';

export default {
  naturalEarth: true,
  // Ranges and regions are cut to the United States, not to Canada and Mexico around it.
  zonesOnHome: true,
  // English names with "River" (as on the New Zealand map), so the Columbia River is not the city.
  // `within`: only Natural Earth lines wholly inside [w, s, e, n] (it calls part of the Snake
  // "Columbia", and has a Colorado in Argentina).
  rivers: {
    1: [
      { name: 'Mississippi River', ne: ['Mississippi'] },
      { name: 'Missouri River', ne: ['Missouri'] },
      { name: 'Colorado River', ne: ['Colorado'], within: [-116, 31, -105, 41] },
      { name: 'Rio Grande', ne: ['Rio Grande'] },
      { name: 'Ohio River', ne: ['Ohio'] },
      { name: 'Columbia River', ne: ['Columbia'], within: [-125, 45, -115, 53] },
    ],
    2: [
      { name: 'Snake River', ne: ['Snake', 'Columbia'], within: [-119.2, 42.4, -110.5, 46.8] },
      { name: 'Arkansas River', ne: ['Arkansas'] },
      { name: 'Tennessee River', ne: ['Tennessee'] },
      { name: 'Hudson River', ne: ['Hudson'] },
      { name: 'Potomac River', ne: ['Potomac'] },
      { name: 'Yellowstone River', ne: ['Yellowstone'] },
      { name: 'Sacramento River', ne: ['Sacramento'] },
    ],
    3: [
      { name: 'Red River', ne: ['Red'], within: [-101, 30.9, -91.5, 34.7] },
      { name: 'Platte River', ne: ['Platte', 'North Platte', 'South Platte'] },
      { name: 'Delaware River', ne: ['Delaware'] },
      { name: 'Susquehanna River', ne: ['Susquehanna'] },
      { name: 'Connecticut River', ne: ['Connecticut'] },
      { name: 'Brazos River', ne: ['Brazos'] },
      { name: 'Pecos River', ne: ['Pecos'] },
      { name: 'Gila River', ne: ['Gila'] },
    ],
  },
  // Natural Earth lakes (ne_10m_lakes); the Great Lakes are whole, Canadian side included.
  lakes: {
    1: ['Lake Superior', 'Lake Michigan', 'Lake Huron', 'Lake Erie', 'Lake Ontario', 'Great Salt Lake'],
    2: ['Lake Okeechobee', 'Lake Tahoe', 'Lake Mead', 'Lake Powell', 'Lake Champlain'],
    3: ['Salton Sea', 'Yellowstone Lake', 'Flathead Lake', 'Lake of the Woods'],
  },
  // Natural Earth marine polygons, land cut out.
  waterAreas: {
    1: [
      { name: 'Atlantic Ocean', type: 'water', marine: ['North Atlantic Ocean', 'Gulf of Maine', 'Massachusetts Bay'] },
      { name: 'Pacific Ocean', type: 'water', marine: ['North Pacific Ocean'] },
      { name: 'Gulf of Mexico', type: 'water', marine: ['Gulf of Mexico'] },
    ],
    2: [
      { name: 'Chesapeake Bay', type: 'water', marine: ['Chesapeake Bay'] },
      { name: 'San Francisco Bay', type: 'water', marine: ['San Francisco Bay'] },
    ],
    3: [
      { name: 'Puget Sound', type: 'water', marine: ['Salish Sea'] },
      { name: 'Long Island Sound', type: 'water', marine: ['Long Island Sound'] },
      { name: 'Lake Pontchartrain', type: 'water', marine: ['Lake Pontchartrain'] },
    ],
  },
  // Peaks at the Natural Earth elevation points (Mount St. Helens and Pikes Peak are not among
  // them: from OSM); Denali and Mauna Kea are moved into their insets.
  mountains: {
    1: [['Denali', { lat: 63.07, lon: -151.01, ele: 6194 }], ['Mount Whitney', { lat: 36.58, lon: -118.29, ele: 4421 }], ['Mount Rainier', { lat: 46.85, lon: -121.76, ele: 4392 }]],
    2: [['Mount St. Helens', { lat: 46.1912, lon: -122.1944, ele: 2549 }], ['Pikes Peak', { lat: 38.8405, lon: -105.0442, ele: 4302 }], ['Mauna Kea', { lat: 19.82, lon: -155.47, ele: 4205 }], ['Mount Elbert', { lat: 39.13, lon: -106.45, ele: 4402 }]],
    3: [['Mount Hood', { lat: 45.38, lon: -121.7, ele: 3426 }], ['Mount Shasta', { lat: 41.41, lon: -122.2, ele: 4322 }], ['Grand Teton', { lat: 43.76, lon: -110.8, ele: 4199 }], ['Mount Washington', { lat: 44.27, lon: -71.31, ele: 1917 }], ['Mount Mitchell', { lat: 35.76, lon: -82.27, ele: 2037 }]],
  },
  // Natural Earth geography regions (`region`: its NAME) and the states (`admin1`, Natural Earth
  // admin-1 regions; not in Find them all).
  zones: {
    1: [
      { name: 'Rocky Mountains', type: 'range', region: 'ROCKY MOUNTAINS' },
      { name: 'Appalachian Mountains', type: 'range', region: 'APPALACHIAN MTS.' },
      { name: 'Sierra Nevada', type: 'range', region: 'SIERRA NEVADA' },
      { name: 'Great Plains', type: 'region', region: 'GREAT PLAINS' },
      { name: 'Grand Canyon', type: 'region', region: 'Grand Canyon' },
    ],
    2: [
      { name: 'Cascade Range', type: 'range', region: 'CASCADE RANGE' },
      { name: 'Great Basin', type: 'region', region: 'GREAT BASIN' },
      { name: 'Colorado Plateau', type: 'region', region: 'COLORADO PLATEAU' },
      { name: 'Sonoran Desert', type: 'region', region: 'SONORAN DESERT' },
      { name: 'Long Island', type: 'island', region: 'Long I.' },
      { name: 'Central Valley', type: 'region', region: 'Central Valley' },
      // The states one level later than on the states map: this map starts with the landscapes.
      ...STATE_ZONES[1],
    ],
    3: [
      { name: 'Coast Ranges', type: 'range', region: 'COAST RANGES' },
      { name: 'Black Hills', type: 'range', region: 'Black Hills' },
      { name: 'Ozark Plateau', type: 'region', region: 'Ozark Plateau' },
      { name: 'Adirondack Mountains', type: 'range', region: 'Adirondack Mts.' },
      { name: 'Chihuahuan Desert', type: 'region', region: 'CHIHUAHUAN DESERT' },
      { name: 'Mississippi Delta', type: 'region', region: 'Mississippi Delta' },
      ...STATE_ZONES[2],
      ...STATE_ZONES[3],
    ],
  },
  // Find them all: with the 60 listed places in data/usa-topo.json, 100 names.
  core: [
    'Atlantic Ocean', 'Pacific Ocean', 'Gulf of Mexico', 'Chesapeake Bay',
    'Mississippi River', 'Missouri River', 'Colorado River', 'Rio Grande', 'Ohio River', 'Columbia River', 'Snake River',
    'Hudson River', 'Potomac River', 'Arkansas River', 'Tennessee River',
    'Lake Superior', 'Lake Michigan', 'Lake Huron', 'Lake Erie', 'Lake Ontario', 'Great Salt Lake', 'Lake Okeechobee', 'Lake Tahoe', 'Lake Mead',
    'Rocky Mountains', 'Appalachian Mountains', 'Sierra Nevada', 'Cascade Range', 'Great Plains', 'Grand Canyon', 'Great Basin',
    'Colorado Plateau', 'Sonoran Desert', 'Long Island',
    'Denali', 'Mount Whitney', 'Mount Rainier', 'Mount St. Helens', 'Pikes Peak', 'Mauna Kea',
  ],
};
