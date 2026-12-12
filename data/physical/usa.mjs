// The states of the map 'usa' for scripts/build-physical.mjs (format: see PHYSICAL there). No
// rivers, lakes or mountains: the US map asks only the states and their capitals, and the states
// are part of every game (MapDefinition.physicalAlways).

/** USPS codes of the states, shown behind their names: "California (CA)" (build-places adds them to the translations too). */
export const STATE_CODES = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE',
  Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS',
  Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN',
  Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ',
  'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR',
  Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX',
  Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY',
};

/** A state's shown name: "California (CA)". */
export const stateName = (name) => `${name} (${STATE_CODES[name]})`;

const STATE = (name) => ({ name: stateName(name), type: 'us-state', admin1: ['USA', name] });

/** The states as `zones`, by the level from which they can be asked. Alaska and Hawaii come from their insets. */
export const STATE_ZONES = {
  1: ['California', 'Texas', 'Florida', 'New York', 'Alaska', 'Hawaii', 'Washington', 'Arizona', 'Nevada', 'Colorado', 'Illinois', 'Michigan', 'Georgia', 'Louisiana', 'Massachusetts'].map(STATE),
  2: ['Oregon', 'Utah', 'New Mexico', 'Montana', 'Pennsylvania', 'Ohio', 'Virginia', 'North Carolina', 'Tennessee', 'Minnesota', 'Wisconsin', 'Oklahoma', 'Kansas', 'Missouri', 'Alabama', 'Mississippi', 'New Jersey', 'South Carolina'].map(STATE),
  3: ['Idaho', 'Wyoming', 'North Dakota', 'South Dakota', 'Nebraska', 'Iowa', 'Arkansas', 'Kentucky', 'Indiana', 'West Virginia', 'Maryland', 'Delaware', 'Connecticut', 'Rhode Island', 'Vermont', 'New Hampshire', 'Maine'].map(STATE),
};

export default {
  areas: ['US'],
  bbox: [-140, 15, -60, 53],
  rivers: {},
  lakes: {},
  mountains: {},
  // Simplification of the state outlines (m): as coarse as the map itself (build-map).
  areaInterval: 2000,
  zones: STATE_ZONES,
  // Find them all: every state (with the 51 capitals in cities.json).
  core: [],
  zonesCore: 'all',
};
