// flight.js — pure flight + season model for SKYLEDGER. No DOM, no canvas:
// the browser shell feeds it inputs and draws what it returns, and the node
// tests fly whole contracts through it headlessly.
import { CONTRACTS, REGIONS, ACES, PLANES, BOSS_ACE, moduleEffects, rngFrom, SEASON_DAYS, SEASON_GOAL } from './content.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// A fresh season: 30 days, a little cash, an unmodified courier plane.
export function newSeason(seed = 7) {
  return {
    seed, day: 1, credits: 500, banked: 0, rep: new Array(16).fill(0),
    owned: [], done: new Set(), flownRegions: new Array(16).fill(0),
    aceMemory: new Array(24).fill(0), log: [], over: null,
    planesOwned: [0], plane: 0, bossBeaten: false,
  };
}
export function seasonGoalMet(s) { return s.banked >= SEASON_GOAL; }

// Lay out one contract's sky: rings to thread, storm cells to avoid, and
// (on contested routes) the ace who will dive at you near the far rings.
export function planSortie(contract, season) {
  const rnd = rngFrom(contract.id * 101 + season.seed * 17 + season.day);
  const gates = [];
  let gx = 0, gy = 0.55;
  for (let i = 0; i < contract.rings; i++) {
    gx = clamp(gx + (rnd() * 2 - 1) * 0.62, -0.78, 0.78);
    gy = clamp(gy + (rnd() * 2 - 1) * 0.42, 0.22, 0.85);
    gates.push({ z: 900 + i * 850 + rnd() * 220, x: gx, y: gy, hit: null });
  }
  const storms = [];
  for (let i = 0; i < contract.storms + 2; i++) {
    storms.push({
      z: 1300 + rnd() * (contract.rings * 850 - 600),
      x: (rnd() * 2 - 1) * 0.85, y: 0.3 + rnd() * 0.55, r: 0.20 + rnd() * 0.13,
    });
  }
  const length = 900 + contract.rings * 850 + 1400; // runway sits past the last ring
  // Chapter III: the Final Ace personally intercepts late-season flights
  // until beaten once — later in the sortie, faster, and worth a bonus.
  const boss = season.day >= 26 && !season.bossBeaten;
  return {
    gates, storms, length, boss,
    aceAt: boss ? length * 0.68 : contract.ace >= 0 ? length * 0.55 : -1,
  };
}

export function newFlight(contract, season) {
  const fx = moduleEffects(season.owned);
  const plane = PLANES[season.plane] || PLANES[0];
  fx.thrust *= plane.speed; fx.fuel *= plane.fuel; fx.cargo *= plane.cargo;
  fx.handling = plane.handling;
  const plan = planSortie(contract, season);
  return {
    contract, plan, fx, plane, t: 0, z: 0,
    x: 0, y: 0.55, vx: 0, vy: 0, bank: 0, pitch: 0,
    speed: 118, throttle: 0.62, heading: 42 + contract.region * 7,
    fuel: 100 * fx.fuel, hull: 100, cargo: 100,
    gatesHit: 0, gatesMissed: 0, ace: null, aceTimer: 0,
    warnings: [], finished: null, shake: 0, score: 0,
  };
}

const CRUISE = 118;

// One physics tick. input: {bank:-1..1, pitch:-1..1, throttle:-1..1}
// Returns event strings ('gate', 'miss', 'storm', 'ace', 'landed', 'crashed'…)
// so the shell can play sounds and flash banners.
export function stepFlight(f, input, dt) {
  if (f.finished) return [];
  const events = [];
  const c = f.contract;
  f.t += dt;
  f.throttle = clamp(f.throttle + (input.throttle || 0) * dt * 0.55, 0.12, 1);
  const targetSpeed = (62 + f.throttle * 128) * f.fx.thrust;
  f.speed = lerp(f.speed, targetSpeed, 1 - Math.exp(-dt * 0.9));
  // Bank turns you and slides you across the sky; pitch climbs and dives.
  // Wind shoves you sideways, harder on high-tier routes; instruments steady it.
  const windPush = (c.wind / 19) * (1.6 - f.fx.steady) * 0.16 * (c.weather === 'wind' ? 1.9 : 1);
  // storm weather: live turbulence shoves the plane around all sortie
  const turbulence = c.weather === 'storm' ? Math.sin(f.t * 6.7) * 0.14 + Math.sin(f.t * 11.3) * 0.07 : 0;
  if (c.weather === 'storm') f.shake = Math.max(f.shake, 0.3);
  const handling = f.fx.handling || 1;
  f.bank = lerp(f.bank, (input.bank || 0) * 0.85, 1 - Math.exp(-dt * 5 * handling));
  f.pitch = lerp(f.pitch, (input.pitch || 0) * 0.6, 1 - Math.exp(-dt * 5 * handling));
  f.vx = lerp(f.vx, f.bank * 0.85 * handling + windPush + turbulence, 1 - Math.exp(-dt * 2.6));
  const stall = f.speed < 78 ? (78 - f.speed) / 60 : 0;
  f.vy = lerp(f.vy, f.pitch * 0.52 - stall * 0.5, 1 - Math.exp(-dt * 2.6));
  f.x = clamp(f.x + f.vx * dt, -1.25, 1.25);
  f.y = clamp(f.y + f.vy * dt, 0.02, 1.05);
  f.heading = (f.heading + f.bank * dt * 14 + 360) % 360;
  const dz = f.speed * dt * 3.1;
  const z0 = f.z; f.z += dz;
  f.fuel -= dt * (0.85 + f.throttle * 1.5) * (c.tier * 0.16 + 0.82);
  f.shake = Math.max(0, f.shake - dt * 2.2);

  // Rings: crossing a gate plane inside its hoop scores; outside is a miss.
  for (const g of f.plan.gates) {
    if (g.hit === null && z0 < g.z && f.z >= g.z) {
      const d = Math.hypot(f.x - g.x, (f.y - g.y) * 1.25);
      g.hit = d < 0.27;
      if (g.hit) {
        f.gatesHit++;
        const blind = c.weather === 'fog' || c.time === 'night' ? 50 : 0; // rings you can barely see pay extra
        f.score += (d < 0.12 ? 150 : 100) + blind;
        events.push(d < 0.12 ? 'gate-perfect' : 'gate');
      }
      else { f.gatesMissed++; events.push('miss'); }
    }
  }
  // Storm cells: brushing one rattles hull and cargo.
  for (const s of f.plan.storms) {
    if (!s.struck && Math.abs(f.z - s.z) < 60 && Math.hypot(f.x - s.x, (f.y - s.y) * 1.25) < s.r) {
      s.struck = true;
      const dmg = 13 / f.fx.armour;
      f.hull -= dmg; f.cargo -= (c.fragile ? 22 : 11) / f.fx.cargo;
      f.shake = 1; events.push('storm');
    }
  }
  // The rival ace: appears on contested routes, dives across your nose.
  if (f.plan.aceAt > 0 && !f.ace && f.z > f.plan.aceAt) {
    const ace = f.plan.boss ? BOSS_ACE : ACES[c.ace];
    f.ace = { name: ace.name, boss: !!f.plan.boss, x: f.x > 0 ? -1.15 : 1.15, y: clamp(f.y + 0.18, 0.2, 0.95), vx: 0, skill: ace.skill, passed: false };
    f.ace.vx = (f.ace.x < 0 ? 1 : -1) * (0.55 + ace.skill * 0.5);
    events.push('ace');
  }
  if (f.ace && !f.ace.passed) {
    f.ace.x += f.ace.vx * dt;
    f.ace.y += Math.sin(f.t * 2.1) * dt * 0.08;
    if (Math.abs(f.ace.x - f.x) < 0.16 && Math.abs(f.ace.y - f.y) < 0.14) {
      const bite = f.ace.boss ? 2 : 1; // the Final Ace hits twice as hard
      f.hull -= 16 * bite / f.fx.armour; f.cargo -= 14 * bite / f.fx.cargo; f.shake = 1;
      f.ace.passed = true; f.aceHit = true; events.push('ace-hit');
    } else if (Math.abs(f.ace.x) > 1.35) {
      f.ace.passed = true; f.score += f.ace.boss ? 300 : 120; events.push('ace-dodged');
    }
  }
  // Ground and fuel are unforgiving.
  if (f.y <= 0.045 && f.z < f.plan.length - 500) {
    f.hull -= dt * 46 / f.fx.armour; f.shake = Math.max(f.shake, 0.7);
    if (!f.warnedGround) { f.warnedGround = true; events.push('ground'); }
  } else f.warnedGround = false;
  if (f.fuel <= 0) { f.fuel = 0; f.throttle = 0.12; if (!f.warnedFuel) { f.warnedFuel = true; events.push('fuel'); } }
  if (f.hull <= 0) { f.finished = 'crashed'; events.push('crashed'); return events; }

  // The runway: cross its threshold low, centred and not too hot to land.
  if (f.z >= f.plan.length) {
    const centred = Math.abs(f.x) < 0.42, low = f.y < 0.34, gentle = f.speed < 168;
    if (centred && low && gentle) { f.finished = 'landed'; events.push('landed'); }
    else if (f.z > f.plan.length + 900) { f.finished = 'overshot'; events.push('overshot'); }
    else if (!f.warnedRunway) { f.warnedRunway = true; events.push('runway'); }
  }
  f.score = f.gatesHit * 100 + Math.max(0, Math.round((f.plan.length - f.z) / 90)) * 0; // gates only, honest
  return events;
}

export function altitudeFt(f) { return Math.round(f.y * 4200); }
export function nextGate(f) { return f.plan.gates.find(g => g.hit === null) || null; }
export function progress(f) { return clamp(f.z / f.plan.length, 0, 1); }

// Settle a finished flight into the season: pay, bonuses, reputation, the
// ace remembering you, and the day ticking over.
export function settleFlight(season, f) {
  const c = f.contract;
  const landed = f.finished === 'landed';
  const gateFrac = c.rings ? f.gatesHit / c.rings : 0;
  const cargoFrac = clamp(f.cargo, 0, 100) / 100;
  const timeBonus = landed && f.t < c.par ? Math.round((c.par - f.t) * 2.2) : 0;
  const bossBonus = landed && f.plan.boss ? 350 : 0; // out-flying the Final Ace pays
  const pay = landed ? Math.round(c.pay * (0.22 + 0.78 * gateFrac) * (0.38 + 0.62 * cargoFrac)) + timeBonus + bossBonus : 0; // skill is most of the money
  if (landed && f.plan.boss) season.bossBeaten = true;
  const repair = landed ? Math.round((100 - clamp(f.hull, 0, 100)) * 1.7) : 260;
  season.credits += pay - repair;
  if (landed) {
    season.banked += pay; season.done.add(c.id);
    season.rep[c.region] += 1 + (gateFrac > 0.8 ? 1 : 0);
  }
  season.flownRegions[c.region]++;
  if (c.ace >= 0) season.aceMemory[c.ace]++;
  if (f.plan.boss) season.aceMemory[BOSS_ACE.id]++;
  season.day++;
  const line = landed
    ? `Day ${season.day - 1}: ${c.name} delivered for ${REGIONS[c.region].name} — +${pay} credits (${f.gatesHit}/${c.rings} rings, cargo ${Math.round(cargoFrac * 100)}%).`
    : `Day ${season.day - 1}: ${c.name} ${f.finished === 'crashed' ? 'went down' : 'overshot the field'} — repairs ${repair} credits.`;
  season.log.unshift(line);
  if (seasonGoalMet(season)) season.over = 'won';
  else if (season.day > SEASON_DAYS) season.over = 'lost';
  else if (season.credits < -150) season.over = 'broke';
  return { landed, pay, repair, gateFrac, cargoFrac, timeBonus, bossBonus, line };
}

// The ace who has seen you most in your favourite region comes looking.
export function stalkingAce(season) {
  let best = -1, bestScore = 0;
  ACES.forEach(a => {
    const s = season.aceMemory[a.id] * 2 + season.flownRegions[a.region];
    if (s > bestScore) { bestScore = s; best = a.id; }
  });
  return best >= 0 && bestScore >= 3 ? ACES[best] : null;
}

export function availableContracts(season, regionFilter = -1) {
  // Interleaved by slot-then-region so the board mixes regions and tiers
  // instead of showing one region's twelve routes in a block.
  return CONTRACTS
    .filter(c => !season.done.has(c.id) && (regionFilter < 0 || c.region === regionFilter))
    .sort((a, b) => (a.id % 16) - (b.id % 16) || a.region - b.region);
}
export { CONTRACTS, REGIONS, ACES, PLANES };
