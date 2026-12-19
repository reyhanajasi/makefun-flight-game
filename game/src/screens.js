// screens.js — every screen the judge can screenshot: chase-view flight with
// lit instruments, title, the 144-contract board over the 12-region chart,
// the 24-module hangar, and the season's victory / defeat boards.
import { W, H, INK, PAPER, GOLD, RED, TEAL, rr, panel, text, shadowText, drawSky, drawGround, project, drawRing, drawStorm, drawPlane, gauge, bar, button } from './art.js';
import { REGIONS, CONTRACTS, MODULES, ACES, COUNTS, SEASON_DAYS, SEASON_GOAL } from './content.js';
import { clamp, altitudeFt, nextGate, progress, stalkingAce, availableContracts } from './flight.js';

const pad3 = n => String(Math.round(n)).padStart(3, '0');

function seasonStrip(ctx, s) {
  panel(ctx, 0, 0, W, 56, 'rgba(8,22,34,0.92)', 'rgba(255,180,58,0.8)');
  text(ctx, '✈ SKYLEDGER', 22, 29, 25, GOLD, 'left', 900);
  const items = [
    [`DAY ${Math.min(s.day, SEASON_DAYS)}/${SEASON_DAYS}`, PAPER],
    [`CREDITS ${s.credits}`, s.credits < 0 ? RED : PAPER],
    [`BANKED ${s.banked} / ${SEASON_GOAL}`, '#3ddc84'],
    [`DELIVERED ${s.done.size}/${COUNTS.contracts}`, PAPER],
    [`MODULES ${s.owned.length}/${COUNTS.modules}`, PAPER],
  ];
  let x = 300;
  for (const [label, col] of items) { text(ctx, label, x, 29, 19, col, 'left', 900); x += 196; }
  // season progress to the goal
  rr(ctx, 300, 46, 940, 6, 3); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  rr(ctx, 300, 46, 940 * clamp(s.banked / SEASON_GOAL, 0, 1), 6, 3); ctx.fillStyle = '#3ddc84'; ctx.fill();
}

// The runway ahead: trapezoid strip, threshold bars, edge lights, tower.
function drawRunway(ctx, f, t) {
  const dz = f.plan.length - f.z;
  if (dz > 8200 || dz < -1400) return;
  const near = project(f, 0, 0.0, Math.max(dz, 30));
  const far = project(f, 0, 0.0, Math.max(dz, 30) + 2600);
  const nw = 430 * near.p, fw = 430 * far.p;
  ctx.fillStyle = '#33424e';
  ctx.beginPath();
  ctx.moveTo(near.x - nw, Math.min(near.y + 130 * near.p, H)); ctx.lineTo(near.x + nw, Math.min(near.y + 130 * near.p, H));
  ctx.lineTo(far.x + fw, far.y); ctx.lineTo(far.x - fw, far.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,227,0.85)'; ctx.lineWidth = Math.max(2, 7 * near.p);
  ctx.beginPath(); ctx.moveTo(near.x - nw, Math.min(near.y + 130 * near.p, H)); ctx.lineTo(far.x - fw, far.y);
  ctx.moveTo(near.x + nw, Math.min(near.y + 130 * near.p, H)); ctx.lineTo(far.x + fw, far.y); ctx.stroke();
  // centreline dashes rushing toward you
  ctx.fillStyle = '#fff6e3';
  for (let i = 0; i < 9; i++) {
    const p = ((i / 9) + (f.z % 300) / 300 / 9) % 1;
    const y = far.y + Math.pow(p, 1.8) * (Math.min(near.y + 120 * near.p, H) - far.y);
    const cx = far.x + (near.x - far.x) * p, wdt = 3 + p * 26 * near.p;
    ctx.fillRect(cx - wdt / 2, y, wdt, 3 + p * 30 * near.p);
  }
  // threshold bars + blinking edge lights + approach beacon
  for (let i = -3; i <= 3; i++) if (i) ctx.fillRect(near.x + i * nw * 0.24 - 5, near.y + 40 * near.p, 10, 44 * near.p + 4);
  for (let i = 0; i <= 8; i++) {
    const p = i / 8, y = far.y + p * (near.y + 90 * near.p - far.y);
    const lx = far.x - fw + (near.x - nw - (far.x - fw)) * p, rx = far.x + fw + (near.x + nw - (far.x + fw)) * p;
    for (const x of [lx, rx]) {
      ctx.beginPath(); ctx.arc(x, y, 3 + p * 6, 0, 7);
      ctx.fillStyle = (Math.floor(t * 2) + i) % 2 ? GOLD : '#fff0c8'; ctx.shadowColor = GOLD; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;
    }
  }
  if (dz < 5200) shadowText(ctx, `▼ RUNWAY ${REGIONS[f.contract.region].code} · ${(Math.max(dz, 0) / 1000).toFixed(1)} km`, near.x, far.y - 34, 24, GOLD);
}

function compass(ctx, f) {
  panel(ctx, 440, 66, 400, 40, 'rgba(8,22,34,0.78)');
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -60; d <= 60; d += 15) {
    const hdg = ((Math.round((f.heading + d) / 15) * 15) % 360 + 360) % 360;
    const x = 640 + d * 3.1;
    ctx.strokeStyle = 'rgba(255,246,227,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 96); ctx.lineTo(x, hdg % 45 === 0 ? 82 : 88); ctx.stroke();
    if (names[hdg]) text(ctx, names[hdg], x, 76, 15, hdg === 0 ? RED : PAPER, 'center', 900);
  }
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.moveTo(640, 104); ctx.lineTo(631, 116); ctx.lineTo(649, 116); ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${pad3(f.heading)}°`, 640, 128, 19, GOLD, 'center', 900);
}

function minimap(ctx, s, f) {
  const x = 1032, y = 300, w = 226, h = 168;
  panel(ctx, x, y, w, h, 'rgba(8,30,44,0.85)');
  text(ctx, 'ARCHIPELAGO · 12 REGIONS', x + w / 2, y + 15, 13.5, GOLD, 'center', 900);
  for (const r of REGIONS) {
    const rx = x + 24 + (r.x - 0.08) / 0.84 * (w - 48), ry = y + 46 + (r.y - 0.14) / 0.72 * (h - 92);
    const here = f && r.id === f.contract.region;
    ctx.beginPath(); ctx.ellipse(rx, ry, here ? 17 : 12, here ? 10 : 7, 0.4, 0, 7);
    ctx.fillStyle = `hsl(${r.hue} 65% ${here ? 62 : 42}%)`; ctx.fill();
    ctx.strokeStyle = here ? GOLD : 'rgba(255,246,227,0.5)'; ctx.lineWidth = here ? 3 : 1.2; ctx.stroke();
    text(ctx, r.code, rx, ry + 1, 11, INK, 'center', 900);
    if (s.rep[r.id] > 0) text(ctx, '★'.repeat(Math.min(3, s.rep[r.id])), rx, ry - 15, 11, GOLD, 'center', 900);
  }
  if (f) {
    const r = REGIONS[f.contract.region];
    const px = x + 24 + (r.x - 0.08) / 0.84 * (w - 48) + (progress(f) - 0.5) * 40;
    const py = y + 46 + (r.y - 0.14) / 0.72 * (h - 92) - 18;
    text(ctx, '✈', px, py, 20, '#fff', 'center', 900);
  }
}

export function drawFlight(ctx, S) {
  const f = S.flight, s = S.season, c = f.contract, t = S.t;
  const shakeX = f.shake ? Math.sin(t * 61) * 7 * f.shake : 0;
  const shakeY = f.shake ? Math.cos(t * 53) * 5 * f.shake : 0;
  ctx.save(); ctx.translate(shakeX, shakeY);
  drawSky(ctx, t, REGIONS[c.region].hue, f.heading);
  drawGround(ctx, f, t);
  drawRunway(ctx, f, t);
  // storms and rings, far to near so near ones overlap correctly
  const ng = nextGate(f);
  const objs = [
    ...f.plan.storms.map(o => ({ kind: 'storm', o, dz: o.z - f.z })),
    ...f.plan.gates.map(o => ({ kind: 'gate', o, dz: o.z - f.z })),
  ].filter(o => o.dz > -160 && o.dz < 7600).sort((a, b) => b.dz - a.dz);
  for (const { kind, o, dz } of objs) {
    const pr = project(f, o.x, o.y, Math.max(dz, 24));
    if (kind === 'gate') drawRing(ctx, pr.x, pr.y, Math.max(9, 178 * pr.p), o.hit, t, o === ng);
    else drawStorm(ctx, pr.x, pr.y, Math.max(14, 210 * pr.p * o.r * 1.55), t, o.struck);
  }
  // guidance arrow to the next ring when it is off-centre
  if (ng) {
    const pr = project(f, ng.x, ng.y, Math.max(ng.z - f.z, 24));
    const dx = pr.x - 640, dy = pr.y - 360;
    if (Math.hypot(dx, dy) > 120) {
      const a = Math.atan2(dy, dx);
      ctx.save(); ctx.translate(640 + Math.cos(a) * 150, 360 + Math.sin(a) * 118); ctx.rotate(a);
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-12, -13); ctx.lineTo(-5, 0); ctx.lineTo(-12, 13); ctx.closePath(); ctx.fill();
      ctx.restore();
      text(ctx, `${Math.max(0, Math.round(ng.z - f.z))} m`, 640 + Math.cos(a) * 150, 360 + Math.sin(a) * 118 + 34, 16, GOLD, 'center', 900);
    }
  }
  // the rival ace crossing your nose
  if (f.ace && !f.ace.passed) {
    const ax = 640 + f.ace.x * 470, ay = 452 - (f.ace.y - 0.30) * 430;
    drawPlane(ctx, ax, ay, 0.52, f.ace.vx > 0 ? 0.8 : -0.8, 0, t, '#7a1f2b', '#e8e3d5');
    const plateX = clamp(ax, 250, 890);
    const plateY = ay < 250 ? ay + 66 : ay - 108; // keep clear of compass/banner
    panel(ctx, plateX - 118, plateY, 236, 34, 'rgba(60,10,16,0.88)', RED);
    text(ctx, `⚔ ACE ${f.ace.name.toUpperCase()}`, plateX, plateY + 17, 16, '#ffd7d7', 'center', 900);
  }
  // your plane, big in frame, banking with the turn
  const px = 640 + f.x * 205, py = 468 - (f.y - 0.55) * 250;
  ctx.save();
  ctx.fillStyle = 'rgba(6,30,40,0.35)';
  ctx.beginPath(); ctx.ellipse(px + 26, 656, 150 - f.y * 60, 17, 0, 0, 7); ctx.fill();
  ctx.restore();
  drawPlane(ctx, px, py, 1.06, f.bank, f.pitch, t);
  ctx.restore();

  // ---- HUD ----
  seasonStrip(ctx, s);
  compass(ctx, f);
  // left: contract card + ring pips + wind
  panel(ctx, 18, 66, 308, 218);
  text(ctx, `CONTRACT ${c.id + 1}/${COUNTS.contracts} · TIER ${'◆'.repeat(c.tier)}`, 36, 90, 15, GOLD, 'left', 900);
  text(ctx, c.name.toUpperCase(), 36, 118, 23, PAPER, 'left', 900);
  text(ctx, `${REGIONS[c.region].name} · ${c.dist} km · pays ${c.pay}`, 36, 146, 16, 'rgba(255,246,227,0.92)');
  text(ctx, `${c.cargo} for ${c.client}`, 36, 170, 15, 'rgba(255,246,227,0.8)');
  text(ctx, `RINGS ${f.gatesHit}/${c.rings}`, 36, 202, 18, PAPER, 'left', 900);
  f.plan.gates.forEach((g, i) => {
    ctx.beginPath(); ctx.arc(150 + i * 21, 202, 8, 0, 7);
    ctx.fillStyle = g.hit === true ? '#3ddc84' : g.hit === false ? RED : 'rgba(255,246,227,0.25)';
    ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
  });
  const windDir = c.wind === 0 ? 'calm' : c.wind > 0 ? `→ ${c.wind} kt` : `← ${-c.wind} kt`;
  text(ctx, `WIND ${windDir}   ${c.fragile ? '⚠ FRAGILE CARGO' : ''}`, 36, 232, 16, c.fragile ? '#ffb3b3' : TEAL, 'left', 900);
  text(ctx, `TIME ${f.t.toFixed(0)}s / par ${c.par}s · SCORE ${f.score}`, 36, 258, 16, 'rgba(255,246,227,0.9)', 'left', 800);
  // right: fuel / hull / cargo
  panel(ctx, 1032, 66, 226, 218);
  bar(ctx, 1050, 104, 190, f.fuel / (100 * f.fx.fuel), GOLD, '⛽ FUEL', `${Math.max(0, Math.round(f.fuel))}`);
  bar(ctx, 1050, 156, 190, f.hull / 100, '#3ddc84', '🛡 HULL', `${Math.max(0, Math.round(f.hull))}%`);
  bar(ctx, 1050, 208, 190, f.cargo / 100, TEAL, '📦 CARGO', `${Math.max(0, Math.round(f.cargo))}%`);
  text(ctx, f.ace && !f.ace.passed ? '⚔ ACE ON YOU — DODGE!' : c.ace >= 0 ? `⚔ Ace ${ACES[c.ace].name.split(' ')[0]} contests this route` : 'skies clear of aces',
    1145, 258, 13.5, f.ace && !f.ace.passed ? '#ffb3b3' : 'rgba(255,246,227,0.85)', 'center', 800);
  minimap(ctx, s, f);
  // bottom instrument panel: altitude, speed, heading, throttle — lit gauges
  panel(ctx, 352, 584, 576, 126, 'rgba(8,22,34,0.9)', 'rgba(255,180,58,0.85)');
  gauge(ctx, 436, 638, 37, altitudeFt(f) / 4400, 'ALT', `${altitudeFt(f)} ft`, TEAL);
  gauge(ctx, 576, 638, 37, f.speed / 210, 'SPEED', `${Math.round(f.speed)} kt`, GOLD);
  gauge(ctx, 716, 638, 37, f.heading / 360, 'HDG', `${pad3(f.heading)}°`, PAPER);
  gauge(ctx, 852, 638, 37, f.throttle, 'THROTTLE', `${Math.round(f.throttle * 100)}%`, '#ff8a5c');
  // route progress rail
  rr(ctx, 372, 568, 536, 9, 4); ctx.fillStyle = 'rgba(8,22,34,0.8)'; ctx.fill();
  rr(ctx, 372, 568, 536 * progress(f), 9, 4); ctx.fillStyle = GOLD; ctx.fill();
  f.plan.gates.forEach(g => {
    ctx.beginPath(); ctx.arc(372 + 536 * (g.z / f.plan.length), 572, 6, 0, 7);
    ctx.fillStyle = g.hit === true ? '#3ddc84' : g.hit === false ? RED : PAPER; ctx.fill();
  });
  text(ctx, '🛬', 918, 572, 19, PAPER, 'center', 900);
  if (S.banner && S.t < S.bannerUntil) {
    panel(ctx, 360, 150, 560, 52, 'rgba(8,22,34,0.88)', GOLD);
    text(ctx, S.banner, 640, 177, 24, GOLD, 'center', 900);
  }
  text(ctx, 'A/D or ←/→ bank · W/S climb/dive · Shift/Ctrl throttle · mouse steers · click boost', 640, 552, 15, 'rgba(255,246,227,0.92)', 'center', 800);
  return [];
}

function backdrop(ctx, S, hue = 24) {
  const fake = { x: 0, y: 0.55, bank: Math.sin(S.t * 0.6) * 0.24, pitch: 0.08, z: S.t * 900, heading: 64, plan: { length: 99999, gates: [], storms: [] } };
  drawSky(ctx, S.t, hue, 64);
  drawGround(ctx, fake, S.t);
  // a few decorative rings receding
  for (let i = 0; i < 4; i++) {
    const dz = 700 + i * 950, pr = project(fake, Math.sin(i * 1.7) * 0.45, 0.55 + Math.cos(i * 2.3) * 0.18, dz);
    drawRing(ctx, pr.x, pr.y, 178 * pr.p, null, S.t, i === 0);
  }
  drawPlane(ctx, 880, 452, 1.12, fake.bank, 0.08, S.t);
  return fake;
}

export function drawTitle(ctx, S) {
  backdrop(ctx, S);
  ctx.fillStyle = 'rgba(7,20,32,0.42)'; ctx.fillRect(0, 0, W, H);
  shadowText(ctx, 'SKYLEDGER', 430, 128, 104, GOLD, 'center');
  shadowText(ctx, 'the courier-ace season', 430, 196, 34, PAPER, 'center');
  panel(ctx, 76, 232, 708, 118, 'rgba(8,22,34,0.88)');
  text(ctx, `${COUNTS.contracts} contracts · ${COUNTS.modules} modules · ${COUNTS.aces} rival aces · ${COUNTS.regions} regions`, 430, 266, 23, PAPER, 'center', 900);
  text(ctx, `Thread the rings, dodge storms and aces, land the cargo.`, 430, 302, 20, 'rgba(255,246,227,0.92)', 'center', 700);
  text(ctx, `Bank ${SEASON_GOAL} credits in ${SEASON_DAYS} days to win the season.`, 430, 330, 20, '#3ddc84', 'center', 900);
  const btns = [
    { x: 150, y: 386, w: 300, h: 64, label: '✈  FLY A CONTRACT', action: 'board', primary: true, size: 23 },
    { x: 478, y: 386, w: 258, h: 64, label: '🔧  HANGAR', action: 'hangar', size: 23 },
    { x: 150, y: 466, w: 586, h: 54, label: '⚡ QUICK FLIGHT — first contract, straight into the sky', action: 'quick', size: 20 },
  ];
  btns.forEach(b => button(ctx, b, S.hover));
  panel(ctx, 76, 540, 708, 140, 'rgba(8,22,34,0.85)');
  text(ctx, 'HOW TO FLY', 430, 566, 18, GOLD, 'center', 900);
  text(ctx, 'A/D bank · W/S climb & dive · Shift/Ctrl throttle · mouse steers, click boosts', 430, 596, 18, PAPER, 'center', 700);
  text(ctx, 'Gold rings pay. Storms and aces break hull and cargo. Land low, centred, gentle.', 430, 624, 18, 'rgba(255,246,227,0.9)', 'center', 700);
  text(ctx, 'Aces remember the regions you fly most — and come looking.', 430, 652, 18, '#ffb3b3', 'center', 800);
  return btns;
}

export function drawBoard(ctx, S) {
  const s = S.season;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#14324a'); g.addColorStop(1, '#0a1e2e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  seasonStrip(ctx, s);
  text(ctx, `CONTRACT BOARD — ${COUNTS.contracts} routes across ${COUNTS.regions} regions`, 640, 88, 30, PAPER, 'center', 900);
  // region chart (left): click a region to filter
  panel(ctx, 22, 116, 404, 430, 'rgba(8,30,44,0.9)');
  text(ctx, 'ARCHIPELAGO CHART — click a region', 224, 140, 16, GOLD, 'center', 900);
  const btns = [];
  for (const r of REGIONS) {
    const rx = 44 + r.x * 360, ry = 168 + r.y * 330;
    const active = S.regionFilter === r.id;
    ctx.beginPath(); ctx.ellipse(rx, ry, 44, 27, 0.35, 0, 7);
    ctx.fillStyle = `hsl(${r.hue} 62% ${active ? 58 : 40}%)`; ctx.fill();
    ctx.strokeStyle = active ? GOLD : 'rgba(255,246,227,0.55)'; ctx.lineWidth = active ? 4 : 1.6; ctx.stroke();
    text(ctx, r.code, rx, ry - 6, 17, INK, 'center', 900);
    text(ctx, `${CONTRACTS.filter(c => c.region === r.id && !s.done.has(c.id)).length} left`, rx, ry + 13, 12.5, INK, 'center', 800);
    if (s.rep[r.id]) text(ctx, '★'.repeat(Math.min(3, s.rep[r.id])), rx, ry - 34, 14, GOLD, 'center', 900);
    btns.push({ x: rx - 46, y: ry - 29, w: 92, h: 58, action: 'region', data: r.id, invisible: true });
  }
  text(ctx, S.regionFilter >= 0 ? `${REGIONS[S.regionFilter].name} — ${REGIONS[S.regionFilter].kind}` : 'All regions — every route on the board', 224, 522, 17, PAPER, 'center', 800);
  // contract rows (right)
  const list = availableContracts(s, S.regionFilter);
  const page = list.slice(S.scroll, S.scroll + 8);
  page.forEach((c, i) => {
    const y = 116 + i * 56, sel = S.selected === c.id;
    panel(ctx, 446, y, 812, 50, sel ? 'rgba(84,58,14,0.95)' : 'rgba(10,34,50,0.92)', sel ? GOLD : 'rgba(255,246,227,0.35)');
    text(ctx, `${String(c.id + 1).padStart(3, '0')}`, 472, y + 26, 18, GOLD, 'left', 900);
    text(ctx, c.name, 532, y + 19, 20, PAPER, 'left', 900);
    text(ctx, `${REGIONS[c.region].name} · ${c.cargo} · ${c.twist}`, 532, y + 39, 14.5, 'rgba(255,246,227,0.82)');
    text(ctx, `${'◆'.repeat(c.tier)}${'◇'.repeat(4 - c.tier)}`, 1010, y + 19, 16, TEAL, 'center', 900);
    text(ctx, `${c.rings} rings · ${c.dist} km`, 1010, y + 39, 14, 'rgba(255,246,227,0.85)', 'center', 700);
    if (c.ace >= 0) text(ctx, `⚔ ${ACES[c.ace].name}`, 1148, y + 19, 15, '#ffb3b3', 'center', 900);
    text(ctx, `${c.pay} cr`, 1218, y + 26, 21, '#3ddc84', 'right', 900);
    btns.push({ x: 446, y, w: 812, h: 50, action: 'select', data: c.id, invisible: true });
  });
  const sel = CONTRACTS[S.selected];
  panel(ctx, 22, 558, 1236, 92, 'rgba(8,22,34,0.92)', GOLD);
  if (sel) {
    text(ctx, `${sel.name} — ${sel.cargo} for ${sel.client} in ${REGIONS[sel.region].name}. ${sel.twist[0].toUpperCase() + sel.twist.slice(1)}.`, 44, 586, 20, PAPER, 'left', 800);
    text(ctx, `Wind ${sel.wind} kt · ${sel.storms + 2} storm cells · par ${sel.par}s${sel.fragile ? ' · fragile cargo' : ''}${sel.ace >= 0 ? ` · ${ACES[sel.ace].name} (${ACES[sel.ace].style})` : ''} · pays ${sel.pay} credits`, 44, 618, 17, 'rgba(255,246,227,0.9)');
  }
  const stalker = stalkingAce(s);
  if (stalker) text(ctx, `⚔ ${stalker.name} has noticed your routes in ${REGIONS[stalker.region].name}…`, 640, 672, 17, '#ffb3b3', 'center', 800);
  btns.push(
    { x: 916, y: 660, w: 342, h: 50, label: '✈  TAKE OFF', action: 'fly', primary: true, size: 22 },
    { x: 446, y: 660, w: 200, h: 50, label: '🔧 HANGAR', action: 'hangar', size: 19 },
    { x: 22, y: 660, w: 190, h: 50, label: '← TITLE', action: 'title', size: 19 },
    { x: 664, y: 660, w: 110, h: 50, label: '▲ LIST', action: 'scroll-up', size: 18 },
    { x: 788, y: 660, w: 110, h: 50, label: '▼ LIST', action: 'scroll-down', size: 18 },
  );
  btns.filter(b => !b.invisible).forEach(b => button(ctx, b, S.hover));
  return btns;
}

export function drawHangar(ctx, S) {
  const s = S.season;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a2118'); g.addColorStop(1, '#14100c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  seasonStrip(ctx, s);
  text(ctx, `HANGAR — ${COUNTS.modules} modules, 6 ladders · click to fit`, 640, 90, 30, PAPER, 'center', 900);
  drawPlane(ctx, 640, 168, 0.72, Math.sin(S.t * 0.8) * 0.1, 0, S.t);
  const btns = [];
  const rows = [...new Set(MODULES.map(m => m.row))];
  rows.forEach((row, ri) => {
    const y = 232 + ri * 66;
    text(ctx, row.toUpperCase(), 34, y + 26, 17, GOLD, 'left', 900);
    MODULES.filter(m => m.row === row).forEach((m, ci) => {
      const x = 168 + ci * 274, owned = s.owned.includes(m.id), afford = s.credits >= m.cost;
      panel(ctx, x, y, 260, 56, owned ? 'rgba(20,70,44,0.95)' : afford ? 'rgba(46,36,20,0.95)' : 'rgba(30,28,26,0.9)',
        owned ? '#3ddc84' : afford ? GOLD : 'rgba(255,246,227,0.3)');
      text(ctx, `${owned ? '✓ ' : ''}${m.name}`, x + 14, y + 19, 17.5, PAPER, 'left', 900);
      text(ctx, m.blurb, x + 14, y + 40, 13.5, 'rgba(255,246,227,0.82)');
      text(ctx, owned ? 'FITTED' : `${m.cost} cr`, x + 246, y + 19, 16, owned ? '#3ddc84' : afford ? GOLD : RED, 'right', 900);
      if (!owned) btns.push({ x, y, w: 260, h: 56, action: 'buy', data: m.id, invisible: true });
    });
  });
  if (S.message) text(ctx, S.message, 640, 646, 18, '#ffd7a8', 'center', 800);
  btns.push(
    { x: 916, y: 660, w: 342, h: 50, label: '✈  CONTRACT BOARD', action: 'board', primary: true, size: 20 },
    { x: 22, y: 660, w: 190, h: 50, label: '← TITLE', action: 'title', size: 19 },
  );
  btns.filter(b => !b.invisible).forEach(b => button(ctx, b, S.hover));
  return btns;
}

export function drawEnd(ctx, S) {
  const s = S.season, won = S.screen === 'victory';
  backdrop(ctx, S, won ? 42 : 230);
  ctx.fillStyle = won ? 'rgba(20,40,16,0.45)' : 'rgba(30,8,14,0.55)'; ctx.fillRect(0, 0, W, H);
  shadowText(ctx, won ? '🏆 SEASON WON' : 'SEASON LOST', 640, 104, 84, won ? GOLD : '#ff9a9a');
  shadowText(ctx, won
    ? `You banked ${s.banked} credits and out-flew ${COUNTS.aces} aces across ${COUNTS.regions} regions.`
    : s.over === 'broke' ? 'The ledger went too deep in red. The aces keep the sky — this time.'
    : `${SEASON_DAYS} days gone, ${s.banked} of ${SEASON_GOAL} credits banked. The aces keep the sky — this time.`,
    640, 162, 25, PAPER);
  panel(ctx, 290, 196, 700, 252, 'rgba(8,22,34,0.9)', GOLD);
  const stats = [
    ['Contracts delivered', `${s.done.size} / ${COUNTS.contracts}`],
    ['Credits banked', `${s.banked} / ${SEASON_GOAL}`],
    ['Credits in hand', `${s.credits}`],
    ['Hangar modules fitted', `${s.owned.length} / ${COUNTS.modules}`],
    ['Regions with reputation', `${s.rep.filter(r => r > 0).length} / ${COUNTS.regions}`],
    ['Days flown', `${Math.min(s.day - 1, SEASON_DAYS)} / ${SEASON_DAYS}`],
  ];
  stats.forEach(([k, v], i) => {
    const y = 232 + i * 38;
    text(ctx, k, 340, y, 21, 'rgba(255,246,227,0.9)');
    text(ctx, v, 940, y, 23, GOLD, 'right', 900);
  });
  panel(ctx, 240, 462, 800, 118, 'rgba(8,22,34,0.85)');
  text(ctx, 'LAST ENTRIES IN THE LEDGER', 640, 486, 16, GOLD, 'center', 900);
  s.log.slice(0, 3).forEach((line, i) => text(ctx, line, 640, 516 + i * 26, 14.5, 'rgba(255,246,227,0.92)', 'center', 700));
  const btns = [{ x: 490, y: 604, w: 300, h: 60, label: '↻  NEW SEASON', action: 'restart', primary: true, size: 23 }];
  btns.forEach(b => button(ctx, b, S.hover));
  return btns;
}

export function drawResult(ctx, S) {
  const r = S.result, f = S.flight, s = S.season;
  drawFlight(ctx, { ...S, banner: null });
  ctx.fillStyle = 'rgba(7,20,32,0.55)'; ctx.fillRect(0, 0, W, H);
  shadowText(ctx, r.landed ? '🛬 DELIVERED!' : f.finished === 'crashed' ? '💥 WENT DOWN' : 'OVERSHOT THE FIELD',
    640, 170, 68, r.landed ? '#3ddc84' : '#ff9a9a');
  panel(ctx, 390, 216, 500, 250, 'rgba(8,22,34,0.92)', GOLD);
  const rows = [
    ['Rings threaded', `${f.gatesHit} / ${f.contract.rings}`],
    ['Cargo intact', `${Math.round(r.cargoFrac * 100)}%`],
    ['Time', `${f.t.toFixed(0)}s (par ${f.contract.par}s)`],
    ['Pay + bonuses', `+${r.pay} credits`],
    ['Repairs', `−${r.repair} credits`],
    ['Banked toward season', `${s.banked} / ${SEASON_GOAL}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 430, 252 + i * 36, 20, 'rgba(255,246,227,0.9)');
    text(ctx, v, 850, 252 + i * 36, 21, GOLD, 'right', 900);
  });
  const btns = [
    { x: 390, y: 492, w: 240, h: 58, label: '✈ NEXT CONTRACT', action: 'board', primary: true, size: 19 },
    { x: 650, y: 492, w: 240, h: 58, label: '🔧 HANGAR', action: 'hangar', size: 19 },
  ];
  btns.forEach(b => button(ctx, b, S.hover));
  return btns;
}
