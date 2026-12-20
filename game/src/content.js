// content.js — the whole SKYLEDGER atlas, generated deterministically from
// name banks: 16 regions, 256 named contracts, 36 hangar modules, 8 courier
// planes, 24 rival aces, 4 skies (dawn/day/dusk/night) and 4 weathers
// (clear/crosswind/fog/storm). No giant tables: every entry is derived from
// its index and a seeded hash, so the numbers on the title screen are
// exactly what the game holds.

export function hashSeed(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13;
  return x >>> 0;
}
export function rngFrom(seed) {
  let s = hashSeed(seed + 1) || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

const REGION_A = ['Amber', 'Brine', 'Cinder', 'Dusk', 'Ember', 'Frost', 'Gale', 'Harbour',
  'Iron', 'Juniper', 'Kestrel', 'Lantern', 'Marrow', 'Onyx', 'Saffron', 'Tern'];
const REGION_B = ['Reach', 'Shoals', 'Highlands', 'Delta', 'Steps', 'Fells', 'Straits', 'Basin',
  'Crown', 'Vale', 'Watch', 'Gate', 'Fjord', 'Hollow', 'Terraces', 'Spires'];
const REGION_KIND = ['volcanic isles', 'reef channels', 'pine highlands', 'river delta', 'terraced cliffs', 'snow fells',
  'wind straits', 'salt basin', 'iron crown peaks', 'green vale', 'lighthouse coast', 'storm gate',
  'black fjord', 'hollow caldera', 'saffron terraces', 'tern spires'];
const REGION_HUE = [24, 190, 130, 205, 8, 215, 165, 45, 265, 95, 200, 285, 240, 275, 38, 175];

// 16 regions on a 4x4 archipelago chart.
export const REGIONS = REGION_A.map((a, i) => ({
  id: i, name: `${a} ${REGION_B[i]}`, kind: REGION_KIND[i], hue: REGION_HUE[i],
  code: (a[0] + REGION_B[i][0]).toUpperCase(),
  x: 0.08 + (i % 4) * 0.28 + (hashSeed(i * 7) % 40) / 400,
  y: 0.10 + Math.floor(i / 4) * 0.25 + (hashSeed(i * 13) % 40) / 400,
}));

const CARGO = ['mail sacks', 'serum crates', 'lantern oil', 'survey film', 'brass gears', 'seed vaults', 'radio valves',
  'glacier ice', 'spice tins', 'chart rolls', 'rescue kits', 'clockwork hearts', 'storm glass', 'silk bolts',
  'anchor chain', 'tide tables', 'beacon lenses', 'orchid cuttings', 'copper wire', 'winter coats',
  'whalebone spars', 'ink barrels', 'festival fireworks', 'goat cheese wheels'];
const CLIENT = ['the Lighthouse Guild', 'Widow Marr', 'the Cartographers', 'Port Sable clinic', 'the Night Post',
  'Captain Odo', 'the Observatory', 'Sister Vale', 'the Ferry Union', 'Old Fenwick', 'the Signal Corps', 'Madame Rook',
  'the Tern Keepers', 'Brother Anselm', 'the Saffron Combine', 'Auntie Pell'];
const TWIST = ['fragile cargo', 'headwind all the way', 'storm cells reported', 'a rival is watching this route',
  'dusk landing only', 'thin air over the ridge', 'fog on final approach', 'heavy load, thirsty engine',
  'crosswind gusts', 'no beacon at the far end', 'cargo must stay level', 'the ace flies it too',
  'night mail, no lamps', 'the pass is icing over', 'gulls own the strait', 'one engine coughs'];
const ROUTE_A = ['Salt', 'Amber', 'Low', 'High', 'Narrow', 'Long', 'Broken', 'Quiet', 'Red', 'Pale', 'Iron', 'Velvet',
  'Black', 'Golden', 'Frozen', 'Singing'];
const ROUTE_B = ['Corridor', 'Stair', 'Thread', 'Causeway', 'Passage', 'Ladder', 'Channel', 'Bridge', 'Gallery', 'Spiral',
  'Causeway', 'Run', 'Funnel', 'Terrace', 'Needle', 'Crown'];

// Four skies and four weathers. Dusk and night pay a premium because the
// rings are harder to read; storm and fog pay too, and bite back in flight.
export const TIMES = [
  { id: 'dawn', label: 'DAWN', icon: '🌅', payMult: 1.08 },
  { id: 'day', label: 'DAY', icon: '☀', payMult: 1.0 },
  { id: 'dusk', label: 'DUSK', icon: '🌆', payMult: 1.18 },
  { id: 'night', label: 'NIGHT', icon: '🌙', payMult: 1.38 },
];
export const WEATHERS = [
  { id: 'clear', label: 'CLEAR', icon: '✦', payMult: 1.0 },
  { id: 'wind', label: 'CROSSWIND', icon: '💨', payMult: 1.10 },
  { id: 'fog', label: 'FOG', icon: '🌫', payMult: 1.22 },
  { id: 'storm', label: 'STORM', icon: '⛈', payMult: 1.30 },
];

// 256 contracts: 16 per region, tiers rising with index inside the region.
export const CONTRACTS = [];
for (let r = 0; r < 16; r++) {
  for (let k = 0; k < 16; k++) {
    const id = r * 16 + k;
    const rnd = rngFrom(id * 31 + 7);
    const tier = 1 + Math.floor(k / 4);               // 1..4
    const rings = 5 + tier + Math.floor(rnd() * 4);   // gates to thread
    const dist = 18 + tier * 9 + Math.floor(rnd() * 14); // km
    const time = TIMES[Math.floor(rnd() * 4)];
    // rough weather gets likelier on high-tier routes
    const wRoll = rnd() + (tier - 1) * 0.09;
    const weather = WEATHERS[wRoll < 0.34 ? 0 : wRoll < 0.58 ? 1 : wRoll < 0.80 ? 2 : 3];
    const basePay = 50 + tier * 47 + rings * 12 + Math.floor(rnd() * 34);
    CONTRACTS.push({
      id, region: r, tier, rings, dist,
      name: `${ROUTE_A[(id * 5 + k) % 16]} ${ROUTE_B[(id * 7 + r) % 16]} ${String(id + 1).padStart(3, '0')}`,
      cargo: CARGO[Math.floor(rnd() * CARGO.length)],
      client: CLIENT[Math.floor(rnd() * CLIENT.length)],
      twist: TWIST[Math.floor(rnd() * TWIST.length)],
      time: time.id, weather: weather.id,
      pay: Math.round(basePay * time.payMult * weather.payMult),
      wind: Math.round((rnd() * 2 - 1) * (4 + tier * 3)) + (weather.id === 'wind' ? 9 : 0),
      storms: Math.max(0, tier - 1 + Math.floor(rnd() * 3) - 1) + (weather.id === 'storm' ? 2 : 0),
      ace: (id % 8 === 3) ? (id >> 3) % 24 : -1,      // every 8th route is contested
      fragile: rnd() < 0.3,
      par: 55 + rings * 9,                             // seconds for full bonus
    });
  }
}

const ACE_A = ['Vera', 'Silas', 'Mara', 'Tobias', 'Ines', 'Caspar', 'Odette', 'Rurik', 'Alma', 'Felix',
  'Noor', 'Bram', 'Selma', 'Hugo', 'Iris', 'Anton', 'Lena', 'Marcus',
  'Petra', 'Yusuf', 'Cleo', 'Dante', 'Freya', 'Rhea'];
const ACE_B = ['Vane', 'Kestrel', 'Marlowe', 'Fenn', 'Solace', 'Rook', 'Hallow', 'Brandt', 'Voss', 'Marin',
  'Calloway', 'Strand', 'Winter', 'Okafor', 'Lindqvist', 'Marsh', 'Quill', 'Draven',
  'Sable', 'Harrow', 'Mire', 'Ashdown', 'Larkspur', 'Thorne'];
const ACE_STYLE = ['dives on your tail', 'cuts inside every ring', 'rides the storm edge', 'never brakes',
  'climbs, then falls on you', 'shadows your favourite routes', 'feints left, strikes right', 'flies the fog line',
  'hogs the centre gate', 'waits at the runway', 'loops above the ridge', 'races the dusk',
  'owns the night mail', 'threads fog blind', 'feints at the beacon', 'never blinks'];

// 24 rival aces who remember the regions you fly most. The last one, Rhea
// Thorne, is the Final Ace: she personally intercepts your late-season
// flights in Chapter III until you beat her once.
export const ACES = ACE_A.map((a, i) => ({
  id: i, name: `${a} ${ACE_B[i]}`, style: ACE_STYLE[i % ACE_STYLE.length],
  skill: i === 23 ? 0.98 : 0.35 + (i % 6) * 0.11, region: i % 16, wins: 3 + (hashSeed(i * 17) % 22),
  plane: ['crimson dart', 'bone-white racer', 'brass gull', 'midnight twin', 'striped kestrel', 'copper moth',
    'onyx needle', 'saffron comet'][i % 8],
  boss: i === 23,
}));
export const BOSS_ACE = ACES[23];

// The fleet: 8 courier planes you can buy and swap in the hangar. Stats are
// real multipliers in the flight model — speed is thrust, handling is bank
// response, fuel is tank size, cargo is how gently the load rides (and how
// much of it survives a hit).
export const PLANES = [
  { id: 0, name: 'Moth Mk.I', price: 0, speed: 1.00, handling: 1.00, fuel: 1.00, cargo: 1.00, paint: '#e4572e', accent: '#ffd166', blurb: 'the faithful first courier' },
  { id: 1, name: 'Tern Scout', price: 240, speed: 1.10, handling: 1.18, fuel: 0.88, cargo: 0.90, paint: '#19b8a6', accent: '#fff6e3', blurb: 'twitchy, quick, small tank' },
  { id: 2, name: 'Brass Gull', price: 520, speed: 1.06, handling: 0.94, fuel: 1.22, cargo: 1.10, paint: '#c98a2d', accent: '#ffe9b0', blurb: 'long legs, gentle ride' },
  { id: 3, name: 'Kestrel Racer', price: 820, speed: 1.24, handling: 1.22, fuel: 0.92, cargo: 0.82, paint: '#7a1f2b', accent: '#e8e3d5', blurb: 'built to beat aces, not carry' },
  { id: 4, name: 'Harbour Ox', price: 1150, speed: 0.94, handling: 0.88, fuel: 1.30, cargo: 1.45, paint: '#2e6f8e', accent: '#ffd166', blurb: 'a flying warehouse' },
  { id: 5, name: 'Dusk Runner', price: 1550, speed: 1.18, handling: 1.10, fuel: 1.12, cargo: 1.05, paint: '#5b3a8e', accent: '#ff9e5c', blurb: 'night mail specialist' },
  { id: 6, name: 'Storm Herald', price: 2050, speed: 1.14, handling: 1.26, fuel: 1.18, cargo: 1.18, paint: '#274156', accent: '#3ddc84', blurb: 'laughs at storm cells' },
  { id: 7, name: 'Ledger Crown', price: 2700, speed: 1.32, handling: 1.30, fuel: 1.28, cargo: 1.25, paint: '#ffb43a', accent: '#0e7c86', blurb: 'the season-winner, gilded' },
];

const MODULE_ROWS = [
  ['Engine', ['Kestrel-9 radial', 'Twin-spark cylinders', 'High-blower intake', 'Racing prop, fine pitch', 'Turbo-compound exhaust', 'Ace-tuned supercharger']],
  ['Airframe', ['Canvas re-skin', 'Spruce spar kit', 'Streamline spats', 'Featherweight ribs', 'Laminar wing cuffs', 'Carbon longerons']],
  ['Fuel', ['Belly tank', 'Wing bladders', 'Lean-mixture carb', 'Reserve header tank', 'Ferry tip tanks', 'Vapour-recovery loop']],
  ['Instruments', ['Gyroscopic compass', 'Storm-glass array', 'Radio beacon tuner', 'Auto-trim servos', 'Fog-piercing lamps', 'Ace-warning receiver']],
  ['Cargo', ['Padded cradle', 'Level-keeping gimbal', 'Cold box', 'Quick-release rack', 'Shock-absorbing sling', 'Gyroscopic vault']],
  ['Armour', ['Patch plates', 'Storm shutters', 'Reinforced tail', 'Ace-proof canopy', 'Lightning braid', 'Titanium keel']],
];
// 36 hangar modules in 6 rows of 6; each row is a visible upgrade ladder.
export const MODULES = [];
MODULE_ROWS.forEach(([row, names], ri) => names.forEach((name, ci) => {
  MODULES.push({
    id: ri * 6 + ci, row, col: ci, name,
    cost: 140 + ci * 190 + ri * 35,
    blurb: [
      'more thrust, faster climb', 'less drag in every turn', 'longer legs between fields',
      'steadier needle in rough air', 'cargo arrives unshaken', 'shrugs off storm and ace alike',
    ][ri] + (ci ? `, mark ${['I', 'II', 'III', 'IV', 'V', 'VI'][ci]}` : ''),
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

// The season runs in three chapters; Chapter III brings the Final Ace.
export const CHAPTERS = [
  { n: 1, name: 'CHAPTER I · DAWN LEDGER', days: 'days 1–10' },
  { n: 2, name: 'CHAPTER II · STORM SEASON', days: 'days 11–20' },
  { n: 3, name: 'CHAPTER III · THE FINAL ACE', days: 'days 21–30' },
];
export function chapterOf(day) { return CHAPTERS[day <= 10 ? 0 : day <= 20 ? 1 : 2]; }

export const COUNTS = {
  contracts: CONTRACTS.length, modules: MODULES.length, aces: ACES.length,
  regions: REGIONS.length, planes: PLANES.length,
};
export const SEASON_DAYS = 30;
export const SEASON_GOAL = 10000; // credits banked to win the season
