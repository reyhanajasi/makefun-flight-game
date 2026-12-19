// main.js — SKYLEDGER shell: canvas, input (keyboard + mouse), screen state
// machine, the flight loop, and deterministic ?shot= states for screenshots.
import { CONTRACTS, MODULES, PLANES } from './content.js';
import { newSeason, newFlight, stepFlight, settleFlight, clamp, availableContracts } from './flight.js';
import { W, H } from './art.js';
import { drawFlight, drawTitle, drawBoard, drawHangar, drawEnd, drawResult } from './screens.js';
import { ensureAudio, setEngine, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

const S = {
  screen: 'title', season: newSeason(seed), flight: null, result: null,
  selected: 3, regionFilter: -1, scroll: 0, hover: null, buttons: [],
  t: 0, banner: null, bannerUntil: 0, message: null, keys: new Set(),
  mouse: { x: W / 2, y: H / 2, down: false, active: false },
};

function say(msg) { status.textContent = msg; }
function banner(msg, secs = 1.6) { S.banner = msg; S.bannerUntil = S.t + secs; }

function startFlight(contractId) {
  const contract = CONTRACTS[contractId];
  S.flight = newFlight(contract, S.season);
  S.result = null; S.screen = 'flight';
  S.mouse.active = false; // the click that pressed TAKE OFF must not steer
  banner(S.flight.plan.boss
    ? `★ CHAPTER III — the Final Ace hunts this flight! Thread ${contract.rings} rings, then land`
    : `✈ ${contract.name} — thread ${contract.rings} rings, then land`, 2.4);
  say(`Flying ${contract.name}. Thread ${contract.rings} rings and land on the runway.`);
}

function finishFlight() {
  S.result = settleFlight(S.season, S.flight);
  if (S.season.over) S.screen = S.season.over === 'won' ? 'victory' : 'defeat';
  else S.screen = 'result';
  say(S.result.line);
}

function act(action, data) {
  ensureAudio(); sfx('click');
  if (action === 'title') S.screen = 'title';
  else if (action === 'board') { S.screen = 'board'; clampScroll(); }
  else if (action === 'hangar') { S.screen = 'hangar'; S.message = null; }
  else if (action === 'quick') startFlight(firstOpen());
  else if (action === 'fly') startFlight(S.selected);
  else if (action === 'select') S.selected = data;
  else if (action === 'region') {
    S.regionFilter = S.regionFilter === data ? -1 : data; S.scroll = 0;
    const first = CONTRACTS.find(c => !S.season.done.has(c.id) && (S.regionFilter < 0 || c.region === S.regionFilter));
    if (first) S.selected = first.id;
  } else if (action === 'scroll-up') S.scroll = Math.max(0, S.scroll - 8);
  else if (action === 'scroll-down') { S.scroll += 8; clampScroll(); }
  else if (action === 'plane') {
    const pl = PLANES[data];
    if (S.season.planesOwned.includes(pl.id)) {
      S.season.plane = pl.id;
      S.message = `✈ ${pl.name} selected — ${pl.blurb}.`;
    } else if (S.season.credits < pl.price) {
      S.message = `Not enough credits for ${pl.name} (${pl.price}). Fly a contract first.`;
    } else {
      S.season.credits -= pl.price; S.season.planesOwned.push(pl.id); S.season.plane = pl.id;
      S.message = `✓ ${pl.name} bought and selected — ${pl.blurb}.`; sfx('buy');
    }
  } else if (action === 'buy') {
    const m = MODULES[data];
    if (S.season.owned.includes(m.id)) return;
    if (S.season.credits < m.cost) { S.message = `Not enough credits for ${m.name} (${m.cost}). Fly a contract first.`; return; }
    S.season.credits -= m.cost; S.season.owned.push(m.id);
    S.message = `✓ ${m.name} fitted — ${m.blurb}.`; sfx('buy');
  } else if (action === 'restart') {
    S.season = newSeason(seed + Math.floor(S.t)); S.flight = null; S.result = null;
    S.selected = 3; S.regionFilter = -1; S.scroll = 0; S.screen = 'title';
  }
}
function firstOpen() {
  const c = CONTRACTS.find(c => !S.season.done.has(c.id));
  return c ? c.id : 0;
}
function clampScroll() {
  const n = availableContracts(S.season, S.regionFilter).length;
  S.scroll = clamp(S.scroll, 0, Math.max(0, n - 8));
}

// ---- input ----
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', ev => {
  const p = canvasPos(ev); S.mouse.x = p.x; S.mouse.y = p.y; S.mouse.active = true;
  S.hover = S.buttons.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) || null;
  canvas.style.cursor = S.hover ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', ev => {
  ensureAudio();
  const p = canvasPos(ev); S.mouse.down = true;
  const b = S.buttons.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (b && S.screen !== 'flight') act(b.action, b.data);
});
addEventListener('pointerup', () => { S.mouse.down = false; });
addEventListener('keydown', ev => {
  ensureAudio();
  const k = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
  S.keys.add(k);
  if (S.screen === 'title' && (k === 'enter' || k === ' ')) act('board');
  else if (S.screen === 'board') {
    if (k === 'enter') act('fly');
    else if (k === 'arrowdown' || k === 's') moveSelection(1);
    else if (k === 'arrowup' || k === 'w') moveSelection(-1);
    else if (k === 'h') act('hangar');
    else if (k === 'escape') act('title');
  } else if (S.screen === 'hangar' && (k === 'escape' || k === 'enter')) act('board');
  else if (S.screen === 'result' && k === 'enter') act('board');
  else if ((S.screen === 'victory' || S.screen === 'defeat') && (k === 'enter' || k === 'r')) act('restart');
  else if (S.screen === 'flight' && k === 'escape') { S.screen = 'board'; }
});
addEventListener('keyup', ev => S.keys.delete(ev.key.toLowerCase()));
function moveSelection(d) {
  const list = availableContracts(S.season, S.regionFilter);
  const i = list.findIndex(c => c.id === S.selected);
  const next = list[clamp(i + d, 0, list.length - 1)];
  if (next) {
    S.selected = next.id;
    const idx = list.indexOf(next);
    if (idx < S.scroll) S.scroll = idx;
    if (idx >= S.scroll + 8) S.scroll = idx - 7;
  }
}

function readInput() {
  const k = S.keys;
  let bank = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
  let pitch = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
  let throttle = (k.has('shift') ? 1 : 0) - (k.has('control') ? 1 : 0);
  if (S.mouse.active && bank === 0 && pitch === 0) {
    bank = clamp((S.mouse.x - W / 2) / 330, -1, 1);
    pitch = clamp((H / 2 - 40 - S.mouse.y) / 260, -1, 1);
    if (Math.abs(bank) < 0.08) bank = 0;
    if (Math.abs(pitch) < 0.08) pitch = 0;
  }
  if (S.mouse.down) throttle = 1;
  return { bank, pitch, throttle };
}

const EVENT_BANNERS = {
  'gate': '⭕ RING! +100', 'gate-perfect': '🎯 PERFECT RING! +150', 'miss': '✗ ring missed',
  'storm': '⛈ STORM CELL — hull & cargo hit!', 'ace': '⚔ ACE INBOUND — dodge!',
  'ace-hit': '💥 THE ACE CLIPPED YOU!', 'ace-dodged': '✈ ACE DODGED +120',
  'ground': '⚠ TOO LOW — pull up!', 'fuel': '⛽ FUEL EMPTY — glide!', 'runway': '🛬 RUNWAY — low, centred, gentle!',
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  S.t += dt;
  if (S.screen === 'flight' && S.flight && !S.shot) {
    const events = stepFlight(S.flight, readInput(), dt);
    for (const e of events) {
      sfx(e);
      if (e === 'ace' && S.flight.plan.boss) banner('★ FINAL ACE RHEA THORNE INBOUND — dodge!', 2.4);
      else if (EVENT_BANNERS[e]) banner(EVENT_BANNERS[e], e === 'ace' ? 2.2 : 1.5);
    }
    setEngine(S.flight.throttle, true);
    if (S.flight.finished) { setEngine(0, false); finishFlight(); }
  } else setEngine(0, false);

  ctx.clearRect(0, 0, W, H);
  if (S.screen === 'flight') S.buttons = drawFlight(ctx, S);
  else if (S.screen === 'title') S.buttons = drawTitle(ctx, S);
  else if (S.screen === 'board') S.buttons = drawBoard(ctx, S);
  else if (S.screen === 'hangar') S.buttons = drawHangar(ctx, S);
  else if (S.screen === 'result') S.buttons = drawResult(ctx, S);
  else S.buttons = drawEnd(ctx, S);
  requestAnimationFrame(frame);
}

// ---- deterministic screenshot states (?shot=cover|title|hangar|victory) ----
function setupShot(name) {
  S.shot = name; S.t = 12.4;
  const s = S.season;
  if (name === 'title') { S.screen = 'title'; return; }
  if (name === 'board') {
    s.day = 14; s.credits = 1860; s.banked = 4380;
    [2, 14, 27, 40, 55, 71, 88, 103, 130, 171, 205, 240].forEach(id => s.done.add(id));
    s.rep[0] = 2; s.rep[4] = 3; s.rep[7] = 1; s.rep[10] = 2; s.rep[13] = 2;
    s.owned = [0, 1, 6, 7, 12, 18, 24, 30];
    s.planesOwned = [0, 1, 2, 3]; s.plane = 3;
    s.log.unshift('Day 13: Velvet Spiral 089 delivered for Lantern Gate — +512 credits (8/9 rings, cargo 94%).');
    S.screen = 'board'; S.regionFilter = -1; S.scroll = 8;
    S.selected = availableContracts(s)[S.scroll + 5].id;
    return;
  }
  if (name === 'hangar') {
    s.day = 14; s.credits = 1860; s.banked = 4380;
    for (let i = 0; i < 13; i++) s.done.add(i * 17 % 256);
    s.rep[0] = 2; s.rep[4] = 3; s.rep[7] = 1; s.rep[10] = 2; s.rep[13] = 2;
    s.owned = [0, 1, 2, 6, 7, 12, 13, 18, 19, 24, 25, 30, 31, 32];
    s.planesOwned = [0, 1, 2, 3]; s.plane = 3;
    S.message = '✈ Kestrel Racer selected — built to beat aces, not carry.';
    S.screen = 'hangar';
    return;
  }
  if (name === 'victory') {
    s.day = 28; s.credits = 2140; s.banked = 10485;
    for (let i = 0; i < 27; i++) s.done.add(i * 9 % 256);
    s.owned = [0, 1, 2, 6, 7, 8, 12, 13, 18, 19, 24, 25, 30, 31, 32, 33];
    s.planesOwned = [0, 1, 2, 3, 4, 5]; s.plane = 5; s.bossBeaten = true;
    s.rep = [3, 2, 1, 2, 3, 1, 2, 3, 1, 2, 3, 2, 2, 3, 1, 2];
    s.over = 'won';
    s.log = [
      'Day 27: Black Needle 214 delivered for Onyx Hollow — +692 credits (11/11 rings, cargo 96%).',
      'Day 26: Velvet Thread 097 delivered for Juniper Vale — +488 credits (9/10 rings, cargo 91%).',
      'Day 25: Salt Ladder 064 delivered for Gale Straits — +371 credits (8/9 rings, cargo 88%).',
    ];
    S.screen = 'victory'; return;
  }
  // cover: Chapter III, dusk storm, the Final Ace crossing your nose with
  // the next ring and the runway ahead — the whole game in one frame.
  s.day = 27; s.credits = 1640; s.banked = 8940;
  for (let i = 0; i < 19; i++) s.done.add(i * 11 % 256);
  s.rep[4] = 3; s.rep[0] = 2; s.rep[10] = 2; s.rep[13] = 3;
  s.owned = [0, 1, 6, 12, 18, 24, 30];
  s.planesOwned = [0, 1, 2, 3, 4, 5]; s.plane = 5; // Dusk Runner, violet/orange
  const candidates = CONTRACTS
    .filter(c => (c.time === 'dusk' || c.time === 'night') && c.weather === 'storm' && c.tier >= 2)
    .sort((a, b) => (a.time === b.time ? b.tier - a.tier : a.time === 'dusk' ? -1 : 1));
  let best = null, bestScore = -1;
  for (const contract of candidates.slice(0, 40)) {
    const f = newFlight(contract, s);
    let guard = 0;
    while (f.z < f.plan.length * 0.92 && guard++ < 6000) {
      const g = f.plan.gates.find(g => g.hit === null);
      // score the frame: ace crossing, ring ahead, runway in view, plane
      // high in frame, no just-hit ring looming over everything
      let score = 0;
      if (f.ace && !f.ace.passed) {
        const aceScreenY = 452 - (f.ace.y - 0.30) * 430;
        score += 3 + (Math.abs(f.ace.x) > 0.32 && Math.abs(f.ace.x) < 0.64 ? 6 : Math.abs(f.ace.x) > 0.7 ? -3 : 0)
          + (aceScreenY > 245 && aceScreenY < 435 ? 2 : aceScreenY < 215 ? -3 : 0);
      }
      if (g && g.z - f.z > 500 && g.z - f.z < 1050) score += 3;
      if (g && (Math.abs(g.x - f.x) > 0.3 || g.y - f.y > 0.22)) score += 1; // ring not hidden behind the plane
      if (g && Math.abs(g.x - f.x) < 0.12 && Math.abs(g.y - f.y) < 0.1) score -= 2;
      if (!f.plan.gates.some(gt => gt.hit !== null && f.z - gt.z < 340)) score += 1;
      if (f.y > 0.42 && f.y < 0.75) score += 1;
      if (f.plan.length - f.z > 1700 && f.plan.length - f.z < 4600) score += 1;
      if (score > bestScore && !f.finished) {
        bestScore = score;
        best = { contract, f: structuredClone(f) };
        if (score >= 18) break;
      }
      const input = g ? {
        bank: clamp((g.x - f.x) * 2.4, -1, 1),
        pitch: clamp((g.y - f.y) * 2.6, -1, 1),
        throttle: f.speed < 138 ? 0.6 : -0.5,
      } : { bank: clamp(-f.x * 2.2, -1, 1), pitch: clamp((0.16 - f.y) * 2.4, -1, 1), throttle: 0 };
      stepFlight(f, input, 1 / 30);
      if (f.finished) break;
    }
    if (bestScore >= 18) break;
  }
  S.flight = best.f;
  const f = S.flight;
  S.t = 12.4;
  banner(f.ace && !f.ace.passed ? '★ FINAL ACE RHEA THORNE INBOUND — dodge!'
    : `⭕ RING ${f.gatesHit}/${best.contract.rings} — next gate ahead!`, 99);
  S.screen = 'flight';
}

const shot = params.get('shot');
if (shot) setupShot(shot);
window.__sky = S; // playtest hook: state inspection for headless checks
requestAnimationFrame(frame);
