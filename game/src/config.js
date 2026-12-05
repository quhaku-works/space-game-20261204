export const SYSTEMS = [
  'The Veil', 'Halcyon Reach', 'Cinder Shelf', 'Vesper Deep',
  'Pale Meridian', 'The Far Shore'
];

export const WORLD_NAMES = [
  'Morrow', 'Tarn', 'Kite', 'Nacre', 'Aster', 'Glint', 'Bramble', 'Lumen',
  'Fallow', 'Cairn', 'Lacuna', 'Rime', 'Mica', 'Thistle', 'Hollow', 'Sable',
  'Umber', 'Fluke', 'Plover', 'Pearl', 'Fathom', 'Keel', 'Auk', 'Dovetail',
  'Spindle', 'Wick', 'Dusk', 'Flint', 'Skein', 'Bight', 'Ravel', 'Wren',
  'Islet', 'Silt', 'Pumice', 'Trellis', 'Oriel', 'Loam', 'Brine', 'Dunlin',
  'Frost', 'Selvage', 'Hearth', 'Ashlar', 'Plume', 'Wax', 'Skerry', 'Spur'
];

export const WORLDS = [
  { name: 'Relay Station', kind: 'station', color: '#e2dfbd' },
  { name: 'Ochre Giant', kind: 'gas giant', color: '#ce8f61' },
  { name: 'Silt Ocean', kind: 'ocean world', color: '#6ba3a7' },
  { name: 'Nacre Moon', kind: 'ice moon', color: '#c6cbe5' },
  { name: 'Basalt Crown', kind: 'rocky world', color: '#a79583' }
];

export const ANOMALIES = [
  ['Glass Wake', 'A comet trail frozen into glass', 12, 'fuel'],
  ['Choir Beacon', 'A distress signal in three voices', 16, 'shield'],
  ['Fossil Orbit', 'A shell the size of a moon', 20, 'oxygen'],
  ['Copper Bloom', 'Metallic spores on solar wind', 14, 'fuel'],
  ['Ink Current', 'A gravity eddy with no source', 18, 'window'],
  ['Lantern Grave', 'An ark still tracing its orbit', 22, 'hull'],
  ['Mirror Tide', 'Light returning before it left', 24, 'window'],
  ['Low Ember', 'An engine under a sheet of ice', 19, 'oxygen']
];

export const CONTRACTS = [
  ['Survey 6 in The Veil', 'veil', 6, 26],
  ['Reach Halcyon Reach', 'halcyon', 1, 20],
  ['Deliver 40 DATA to relay', 'delivered', 40, 28],
  ['Chart 8 systems', 'visited', 8, 30],
  ['Survey 12 anomalies', 'surveyed', 12, 38],
  ['Reach Cinder Shelf', 'cinder', 1, 24],
  ['Deliver 100 DATA to relay', 'delivered', 100, 40],
  ['Land on 5 worlds', 'landed', 5, 24],
  ['Reach Vesper Deep', 'vesper', 1, 34],
  ['Chart 24 systems', 'visited', 24, 55],
  ['Reach Pale Meridian', 'meridian', 1, 42],
  ['Reach The Far Shore', 'shore', 1, 60]
];

export const THREATS = [
  { name: 'Helios Wrath', kind: 'SOLAR FLARE', counter: 'F Shield / outrun', interval: 64, damage: 24 },
  { name: 'Red Comet', kind: 'PIRATE', counter: 'Z Jettison / X Silent', interval: 83, damage: 19 },
  { name: 'Needle Rain', kind: 'DEBRIS FRONT', counter: 'F Shield / outrun', interval: 109, damage: 16 },
  { name: 'Black Lantern', kind: 'HUNTER PROBE', counter: 'X Silent / Z Jettison', interval: 137, damage: 26 }
];

export const CHART = { x: 18, y: 154, width: 902, height: 556 };
export const SEED = 1;
