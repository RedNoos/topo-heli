// The states of the map 'usa' for scripts/build-physical.mjs (format: see PHYSICAL there). No
// rivers, lakes or mountains: the US map asks only the states and their capitals, and the states
// are part of every game (MapDefinition.physicalAlways).

const STATE = (name) => ({ name, type: 'us-state', admin1: ['USA', name] });

export default {
  areas: ['US'],
  bbox: [-140, 15, -60, 53],
  rivers: {},
  lakes: {},
  mountains: {},
  // Simplification of the state outlines (m): as coarse as the map itself (build-map).
  areaInterval: 2000,
  // Level: from which game level a state can be asked. Alaska and Hawaii come from their insets.
  zones: {
    1: ['California', 'Texas', 'Florida', 'New York', 'Alaska', 'Hawaii', 'Washington', 'Arizona', 'Nevada', 'Colorado', 'Illinois', 'Michigan', 'Georgia', 'Louisiana', 'Massachusetts'].map(STATE),
    2: ['Oregon', 'Utah', 'New Mexico', 'Montana', 'Pennsylvania', 'Ohio', 'Virginia', 'North Carolina', 'Tennessee', 'Minnesota', 'Wisconsin', 'Oklahoma', 'Kansas', 'Missouri', 'Alabama', 'Mississippi', 'New Jersey', 'South Carolina'].map(STATE),
    3: ['Idaho', 'Wyoming', 'North Dakota', 'South Dakota', 'Nebraska', 'Iowa', 'Arkansas', 'Kentucky', 'Indiana', 'West Virginia', 'Maryland', 'Delaware', 'Connecticut', 'Rhode Island', 'Vermont', 'New Hampshire', 'Maine'].map(STATE),
  },
  // Find them all: every state (with the 51 capitals in cities.json).
  core: [],
  zonesCore: 'all',
};
