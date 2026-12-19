// content.js — the whole SKYLEDGER atlas, generated deterministically from
// name banks: 12 regions, 144 named contracts, 24 hangar modules, 18 rival
// aces. No giant tables: every entry is derived from its index and a seeded
// hash, so the numbers on the title screen are exactly what the game holds.

export function hashSeed(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13;
  return x >>> 0;
}
export function rngFrom(seed) {
  let s = hashSeed(seed + 1) || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

const REGION_A = ['Amber', 'Brine', 'Cinder', 'Dusk', 'Ember', 'Frost', 'Gale', 'Harbour', 'Iron', 'Juniper', 'Kestrel', 'Lantern'];
const REGION_B = ['Reach', 'Shoals', 'Highlands', 'Delta', 'Steps', 'Fells', 'Straits', 'Basin', 'Crown', 'Vale', 'Watch', 'Gate'];
const REGION_KIND = ['volcanic isles', 'reef channels', 'pine highlands', 'river delta', 'terraced cliffs', 'snow fells',
  'wind straits', 'salt basin', 'iron crown peaks', 'green vale', 'lighthouse coast', 'storm gate'];
const REGION_HUE = [24, 190, 130, 205, 8, 215, 165, 45, 265, 95, 200, 285];

export const REGIONS = REGION_A.map((a, i) => ({
  id: i, name: `${a} ${REGION_B[i]}`, kind: REGION_KIND[i], hue: REGION_HUE[i],
  code: (a[0] + REGION_B[i][0]).toUpperCase(),
  // map position on the archipelago chart, 0..1
  x: 0.08 + (i % 4) * 0.28 + (hashSeed(i * 7) % 40) / 400,
  y: 0.14 + Math.floor(i / 4) * 0.36 + (hashSeed(i * 13) % 40) / 400,
}));

const CARGO = ['mail sacks', 'serum crates', 'lantern oil', 'survey film', 'brass gears', 'seed vaults', 'radio valves',
  'glacier ice', 'spice tins', 'chart rolls', 'rescue kits', 'clockwork hearts', 'storm glass', 'silk bolts',
  'anchor chain', 'tide tables', 'beacon lenses', 'orchid cuttings', 'copper wire', 'winter coats'];
const CLIENT = ['the Lighthouse Guild', 'Widow Marr', 'the Cartographers', 'Port Sable clinic', 'the Night Post',
  'Captain Odo', 'the Observatory', 'Sister Vale', 'the Ferry Union', 'Old Fenwick', 'the Signal Corps', 'Madame Rook'];
const TWIST = ['fragile cargo', 'headwind all the way', 'storm cells reported', 'a rival is watching this route',
  'dusk landing only', 'thin air over the ridge', 'fog on final approach', 'heavy load, thirsty engine',
  'crosswind gusts', 'no beacon at the far end', 'cargo must stay level', 'the ace flies it too'];
const ROUTE_A = ['Salt', 'Amber', 'Low', 'High', 'Narrow', 'Long', 'Broken', 'Quiet', 'Red', 'Pale', 'Iron', 'Velvet'];
const ROUTE_B = ['Corridor', 'Stair', 'Thread', 'Causeway', 'Passage', 'Ladder', 'Channel', 'Bridge', 'Gallery', 'Spiral', 'Causeway', 'Run'];

// 144 contracts: 12 per region, tiers rising with index inside the region.
export const CONTRACTS = [];
for (let r = 0; r < 12; r++) {
  for (let k = 0; k < 12; k++) {
    const id = r * 12 + k;
    const rnd = rngFrom(id * 31 + 7);
    const tier = 1 + Math.floor(k / 3);               // 1..4
    const rings = 5 + tier + Math.floor(rnd() * 4);   // gates to thread
    const dist = 18 + tier * 9 + Math.floor(rnd() * 14); // km
    CONTRACTS.push({
      id, region: r, tier, rings, dist,
      name: `${ROUTE_A[(id * 5 + k) % 12]} ${ROUTE_B[(id * 7 + r) % 12]} ${String(id + 1).padStart(3, '0')}`,
      cargo: CARGO[Math.floor(rnd() * CARGO.length)],
      client: CLIENT[Math.floor(rnd() * CLIENT.length)],
      twist: TWIST[Math.floor(rnd() * TWIST.length)],
      pay: 90 + tier * 85 + rings * 22 + Math.floor(rnd() * 60),
      wind: Math.round((rnd() * 2 - 1) * (4 + tier * 3)),
      storms: Math.max(0, tier - 1 + Math.floor(rnd() * 3) - 1),
      ace: (id % 8 === 3) ? (id >> 3) % 18 : -1,      // every 8th route is contested
      fragile: rnd() < 0.3,
      par: 55 + rings * 9,                             // seconds for full bonus
    });
  }
}

const ACE_A = ['Vera', 'Silas', 'Mara', 'Tobias', 'Ines', 'Caspar', 'Odette', 'Rurik', 'Alma', 'Felix',
  'Noor', 'Bram', 'Selma', 'Hugo', 'Iris', 'Anton', 'Lena', 'Marcus'];
const ACE_B = ['Vane', 'Kestrel', 'Marlowe', 'Fenn', 'Solace', 'Rook', 'Hallow', 'Brandt', 'Voss', 'Marin',
  'Calloway', 'Strand', 'Winter', 'Okafor', 'Lindqvist', 'Marsh', 'Quill', 'Draven'];
const ACE_STYLE = ['dives on your tail', 'cuts inside every ring', 'rides the storm edge', 'never brakes',
  'climbs, then falls on you', 'shadows your favourite routes', 'feints left, strikes right', 'flies the fog line',
  'hogs the centre gate', 'waits at the runway', 'loops above the ridge', 'races the dusk'];

// 18 rival aces who remember the regions you fly most.
export const ACES = ACE_A.map((a, i) => ({
  id: i, name: `${a} ${ACE_B[i]}`, style: ACE_STYLE[i % ACE_STYLE.length],
  skill: 0.35 + (i % 6) * 0.11, region: i % 12, wins: 3 + (hashSeed(i * 17) % 22),
  plane: ['crimson dart', 'bone-white racer', 'brass gull', 'midnight twin', 'striped kestrel', 'copper moth'][i % 6],
}));

const MODULE_ROWS = [
  ['Engine', ['Kestrel-9 radial', 'Twin-spark cylinders', 'High-blower intake', 'Racing prop, fine pitch']],
  ['Airframe', ['Canvas re-skin', 'Spruce spar kit', 'Streamline spats', 'Featherweight ribs']],
  ['Fuel', ['Belly tank', 'Wing bladders', 'Lean-mixture carb', 'Reserve header tank']],
  ['Instruments', ['Gyroscopic compass', 'Storm-glass array', 'Radio beacon tuner', 'Auto-trim servos']],
  ['Cargo', ['Padded cradle', 'Level-keeping gimbal', 'Cold box', 'Quick-release rack']],
  ['Armour', ['Patch plates', 'Storm shutters', 'Reinforced tail', 'Ace-proof canopy']],
];
// 24 hangar modules in 6 rows of 4; each row is a visible upgrade ladder.
export const MODULES = [];
MODULE_ROWS.forEach(([row, names], ri) => names.forEach((name, ci) => {
  MODULES.push({
    id: ri * 4 + ci, row, col: ci, name,
    cost: 140 + ci * 190 + ri * 35,
    blurb: [
      'more thrust, faster climb', 'less drag in every turn', 'longer legs between fields',
      'steadier needle in rough air', 'cargo arrives unshaken', 'shrugs off storm and ace alike',
    ][ri] + (ci ? `, mark ${['I', 'II', 'III', 'IV'][ci]}` : ''),
  });
}));

// What the fitted modules actually do, summed for the flight model.
export function moduleEffects(owned) {
  const e = { thrust: 1, drag: 1, fuel: 1, steady: 1, cargo: 1, armour: 1 };
  for (const id of owned) {
    const m = MODULES[id]; if (!m) continue;
    const step = 0.07 + m.col * 0.03;
    if (m.row === 'Engine') e.thrust += step;
    else if (m.row === 'Airframe') e.drag -= step * 0.7;
    else if (m.row === 'Fuel') e.fuel += step * 1.4;
    else if (m.row === 'Instruments') e.steady += step;
    else if (m.row === 'Cargo') e.cargo += step * 1.6;
    else if (m.row === 'Armour') e.armour += step * 1.8;
  }
  return e;
}

export const COUNTS = { contracts: CONTRACTS.length, modules: MODULES.length, aces: ACES.length, regions: REGIONS.length };
export const SEASON_DAYS = 30;
export const SEASON_GOAL = 7500; // credits banked to win the season
