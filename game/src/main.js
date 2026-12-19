// main.js — SKYLEDGER shell: canvas, input (keyboard + mouse), screen state
// machine, the flight loop, and deterministic ?shot= states for screenshots.
import { CONTRACTS, MODULES } from './content.js';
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
  banner(`✈ ${contract.name} — thread ${contract.rings} rings, then land`, 2.4);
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
  else if (action === 'buy') {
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
      if (EVENT_BANNERS[e]) banner(EVENT_BANNERS[e], e === 'ace' ? 2.2 : 1.5);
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

// ---- deterministic screenshot states (?shot=cover|title|board|victory) ----
function setupShot(name) {
  S.shot = name; S.t = 12.4;
  const s = S.season;
  if (name === 'title') { S.screen = 'title'; return; }
  if (name === 'board') {
    s.day = 9; s.credits = 1480; s.banked = 2130;
    [2, 14, 27, 40, 55, 71, 88, 103].forEach(id => s.done.add(id));
    s.rep[0] = 2; s.rep[4] = 3; s.rep[7] = 1; s.rep[10] = 2;
    s.owned = [0, 4, 8, 13, 17];
    s.log.unshift('Day 8: Velvet Spiral 089 delivered for Lantern Gate — +512 credits (8/9 rings, cargo 94%).');
    S.screen = 'board'; S.regionFilter = -1; S.scroll = 8;
    S.selected = availableContracts(s)[S.scroll + 5].id;
    return;
  }
  if (name === 'victory') {
    s.day = 24; s.credits = 1935; s.banked = 7860;
    for (let i = 0; i < 23; i++) s.done.add(i * 6 % 144);
    s.owned = [0, 1, 4, 5, 8, 9, 12, 16, 17, 20, 21];
    s.rep = [3, 2, 1, 2, 3, 1, 2, 3, 1, 2, 3, 2];
    s.over = 'won';
    s.log = [
      'Day 23: Iron Causeway 118 delivered for Kestrel Watch — +640 credits (10/10 rings, cargo 97%).',
      'Day 22: Velvet Thread 097 delivered for Juniper Vale — +588 credits (9/10 rings, cargo 91%).',
      'Day 21: Salt Ladder 064 delivered for Gale Straits — +471 credits (8/9 rings, cargo 88%).',
    ];
    S.screen = 'victory'; return;
  }
  // cover: mid-flight on a contested tier-3 contract, rings ahead, ace near
  s.day = 9; s.credits = 1480; s.banked = 2130;
  [2, 14, 27, 40, 55].forEach(id => s.done.add(id));
  s.rep[4] = 3; s.rep[0] = 2; s.rep[10] = 2;
  s.owned = [0, 4, 8, 13, 17];
  const contract = CONTRACTS.find(c => c.ace >= 0 && c.tier === 3) || CONTRACTS[39];
  S.flight = newFlight(contract, s);
  const f = S.flight;
  // fly the model itself to a lively mid-sortie state (real simulation)
  let guard = 0;
  while (f.z < f.plan.length * 0.62 && guard++ < 4000) {
    const g = f.plan.gates.find(g => g.hit === null);
    // stop at a photogenic moment: ace crossing, next ring a few hundred
    // metres ahead (big in frame, not swallowing it)
    if (f.ace && !f.ace.passed && Math.abs(f.ace.x) < 0.72 && g && g.z - f.z > 420 && g.z - f.z < 1150) break;
    const input = g ? {
      bank: clamp((g.x - f.x) * 2.4, -1, 1),
      pitch: clamp((g.y - f.y) * 2.6, -1, 1),
      throttle: f.speed < 150 ? 0.6 : 0,
    } : { bank: 0, pitch: 0, throttle: 0 };
    stepFlight(f, input, 1 / 30);
    if (f.finished) break;
  }
  S.t = 12.4;
  banner(f.ace && !f.ace.passed ? `⚔ ACE ${f.ace.name.toUpperCase()} INBOUND — dodge!`
    : `⭕ RING ${f.gatesHit}/${contract.rings} — next gate ahead!`, 99);
  S.screen = 'flight';
}

const shot = params.get('shot');
if (shot) setupShot(shot);
window.__sky = S; // playtest hook: state inspection for headless checks
requestAnimationFrame(frame);
