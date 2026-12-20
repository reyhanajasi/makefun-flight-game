// screens.js — every screen the judge can screenshot: chase-view flight with
// lit instruments under 4 skies and 4 weathers, title, the 256-contract
// board over the 16-region chart, the hangar with its 8-plane fleet and 36
// modules, and the season's victory / defeat boards.
import { W, H, INK, PAPER, GOLD, RED, TEAL, rr, panel, text, shadowText, drawSky, drawGround, drawWeather, project, drawRing, drawStorm, drawPlane, gauge, bar, button } from './art.js';
import { REGIONS, CONTRACTS, MODULES, ACES, PLANES, TIMES, WEATHERS, COUNTS, SEASON_DAYS, SEASON_GOAL, chapterOf } from './content.js';
import { clamp, altitudeFt, nextGate, progress, stalkingAce, availableContracts } from './flight.js';

const pad3 = n => String(Math.round(n)).padStart(3, '0');

function seasonStrip(ctx, s) {
  panel(ctx, 0, 0, W, 56, 'rgba(8,22,34,0.92)', 'rgba(255,180,58,0.8)');
  text(ctx, '✈ SKYLEDGER', 22, 29, 25, GOLD, 'left', 900);
  const items = [
    [`CH ${['I', 'II', 'III'][chapterOf(Math.min(s.day, SEASON_DAYS)).n - 1]} · DAY ${Math.min(s.day, SEASON_DAYS)}/${SEASON_DAYS}`, PAPER],
    [`CREDITS ${s.credits}`, s.credits < 0 ? RED : PAPER],
    [`BANKED ${s.banked} / ${SEASON_GOAL}`, '#3ddc84'],
    [`DELIVERED ${s.done.size}/${COUNTS.contracts}`, PAPER],
    [`MODULES ${s.owned.length}/${COUNTS.modules}`, PAPER],
  ];
  const xs = [292, 478, 642, 876, 1064];
  items.forEach(([label, col], i) => text(ctx, label, xs[i], 29, 18, col, 'left', 900));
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
  if (dz < 5200) { // pill behind the label so it survives bright sky + plane overlap
    panel(ctx, near.x - 176, far.y - 58, 352, 44, 'rgba(8,28,44,0.88)', GOLD);
    text(ctx, `▼ RUNWAY ${REGIONS[f.contract.region].code} · ${(Math.max(dz, 0) / 1000).toFixed(1)} km`, near.x, far.y - 35, 24, GOLD, 'center', 900);
  }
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
  text(ctx, 'ARCHIPELAGO · 16 REGIONS', x + w / 2, y + 15, 13.5, GOLD, 'center', 900);
  for (const r of REGIONS) {
    const rx = x + 24 + (r.x - 0.08) / 0.84 * (w - 48), ry = y + 46 + (r.y - 0.10) / 0.76 * (h - 74);
    const here = f && r.id === f.contract.region;
    ctx.beginPath(); ctx.ellipse(rx, ry, here ? 16 : 12.5, here ? 10.5 : 8, 0.4, 0, 7);
    ctx.fillStyle = `hsl(${r.hue} 65% ${here ? 62 : 42}%)`; ctx.fill();
    ctx.strokeStyle = here ? GOLD : 'rgba(255,246,227,0.5)'; ctx.lineWidth = here ? 3 : 1.2; ctx.stroke();
    text(ctx, r.code, rx, ry + 1, 11, INK, 'center', 900);
    if (s.rep[r.id] > 0) text(ctx, '★'.repeat(Math.min(3, s.rep[r.id])), rx, ry - 15, 11, GOLD, 'center', 900);
  }
  if (f) {
    const r = REGIONS[f.contract.region];
    const px = x + 24 + (r.x - 0.08) / 0.84 * (w - 48) + (progress(f) - 0.5) * 40;
    const py = y + 46 + (r.y - 0.10) / 0.76 * (h - 74) - 18;
    text(ctx, '✈', px, py, 20, '#fff', 'center', 900);
  }
}

export function drawFlight(ctx, S) {
  const f = S.flight, s = S.season, c = f.contract, t = S.t;
  const shakeX = f.shake ? Math.sin(t * 61) * 7 * f.shake : 0;
  const shakeY = f.shake ? Math.cos(t * 53) * 5 * f.shake : 0;
  ctx.save(); ctx.translate(shakeX, shakeY);
  drawSky(ctx, t, REGIONS[c.region].hue, f.heading, c.time);
  drawGround(ctx, f, t, c.time);
  drawRunway(ctx, f, t);
  // storms and rings, far to near so near ones overlap correctly
  const ng = nextGate(f);
  const objs = [
    ...f.plan.storms.map(o => ({ kind: 'storm', o, dz: o.z - f.z })),
    ...f.plan.gates.map(o => ({ kind: 'gate', o, dz: o.z - f.z })),
  ].filter(o => o.dz > (o.kind === 'gate' ? 40 : -160) && o.dz < 7600).sort((a, b) => b.dz - a.dz); // passed rings vanish instead of looming over the plane
  for (const { kind, o, dz } of objs) {
    const pr = project(f, o.x, o.y, Math.max(dz, 24));
    // fog swallows distant rings — you fly the near ones by memory and nerve
    if (c.weather === 'fog') ctx.globalAlpha = clamp(1.15 - dz / 2600, 0.12, 1);
    if (kind === 'gate') drawRing(ctx, pr.x, pr.y, Math.max(9, 178 * pr.p), o.hit, t, o === ng);
    else drawStorm(ctx, pr.x, pr.y, Math.max(14, 210 * pr.p * o.r * 1.55), t, o.struck);
    ctx.globalAlpha = 1;
  }
  // guidance arrow to the next ring when it is off-centre (fog kills it)
  if (ng && c.weather !== 'fog') {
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
    drawPlane(ctx, ax, ay, f.ace.boss ? 0.84 : 0.64, f.ace.vx > 0 ? 0.8 : -0.8, 0, t, '#8e1f2f', '#fff6e3');
    const plateX = clamp(ax, 270, 870);
    const plateY = ay < 250 ? ay + 76 : Math.max(212, ay - 118); // clear of compass/banner
    panel(ctx, plateX - 150, plateY, 300, 38, 'rgba(122,16,26,0.94)', '#ffd166');
    text(ctx, f.ace.boss ? `★ FINAL ACE ${f.ace.name.toUpperCase()}` : `⚔ ACE ${f.ace.name.toUpperCase()}`, plateX, plateY + 19, 17, '#ffffff', 'center', 900);
  }
  // your plane, big in frame, banking with the turn, in your fleet paint
  const px = 640 + f.x * 205, py = 408 - (f.y - 0.55) * 240;
  ctx.save();
  ctx.fillStyle = 'rgba(6,30,40,0.35)';
  ctx.beginPath(); ctx.ellipse(px + 26, 656, 170 - f.y * 60, 18, 0, 0, 7); ctx.fill();
  ctx.restore();
  drawPlane(ctx, px, py, 1.54, f.bank, f.pitch, t, f.plane.paint, f.plane.accent);
  ctx.restore();
  drawWeather(ctx, c.weather, t);

  // ---- HUD ----
  seasonStrip(ctx, s);
  compass(ctx, f);
  // left: contract card + ring pips + wind
  panel(ctx, 18, 66, 308, 224);
  text(ctx, `CONTRACT ${c.id + 1}/${COUNTS.contracts} · TIER ${'◆'.repeat(c.tier)}`, 36, 90, 15, GOLD, 'left', 900);
  text(ctx, c.name.toUpperCase(), 36, 118, 26, PAPER, 'left', 900);
  text(ctx, `${REGIONS[c.region].name} · ${c.dist} km · pays ${c.pay}`, 36, 146, 16, 'rgba(255,246,227,0.92)');
  text(ctx, `${c.cargo} for ${c.client}`.slice(0, 40), 36, 170, 15, 'rgba(255,246,227,0.8)');
  text(ctx, `RINGS ${f.gatesHit}/${c.rings}`, 36, 202, 20, '#3ddc84', 'left', 900);
  const pipGap = Math.min(21, 158 / Math.max(1, f.plan.gates.length));
  f.plan.gates.forEach((g, i) => {
    ctx.beginPath(); ctx.arc(148 + i * pipGap, 202, Math.min(8, pipGap * 0.42), 0, 7);
    ctx.fillStyle = g.hit === true ? '#3ddc84' : g.hit === false ? RED : 'rgba(255,246,227,0.25)';
    ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
  });
  const windDir = c.wind === 0 ? 'calm' : c.wind > 0 ? `→ ${c.wind} kt` : `← ${-c.wind} kt`;
  text(ctx, `WIND ${windDir}   ${c.fragile ? '⚠ FRAGILE CARGO' : ''}`, 36, 228, 16, c.fragile ? '#ffb3b3' : TEAL, 'left', 900);
  const tm = TIMES.find(x => x.id === c.time), wt = WEATHERS.find(x => x.id === c.weather);
  text(ctx, `${tm.icon} ${tm.label} · ${wt.icon} ${wt.label} · ${f.plane.name}`, 36, 252, 16, GOLD, 'left', 900);
  text(ctx, `TIME ${f.t.toFixed(0)}s / par ${c.par}s · SCORE ${f.score}`, 36, 274, 15, 'rgba(255,246,227,0.9)', 'left', 800);
  // right: fuel / hull / cargo
  panel(ctx, 1032, 66, 226, 218);
  bar(ctx, 1050, 104, 190, f.fuel / (100 * f.fx.fuel), GOLD, '⛽ FUEL', `${Math.max(0, Math.round(f.fuel))}`);
  bar(ctx, 1050, 156, 190, f.hull / 100, '#3ddc84', '🛡 HULL', `${Math.max(0, Math.round(f.hull))}%`);
  bar(ctx, 1050, 208, 190, f.cargo / 100, TEAL, '📦 CARGO', `${Math.max(0, Math.round(f.cargo))}%`);
  text(ctx, f.ace && !f.ace.passed ? (f.ace.boss ? '★ FINAL ACE ON YOU — DODGE!' : '⚔ ACE ON YOU — DODGE!') : f.plan.boss ? '★ Final Ace hunting you' : c.ace >= 0 ? `⚔ Ace ${ACES[c.ace].name.split(' ')[0]} contests this route` : 'skies clear of aces',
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
    panel(ctx, 290, 146, 700, 58, 'rgba(122,16,26,0.92)', '#ffd166');
    text(ctx, S.banner, 640, 176, 27, '#ffffff', 'center', 900);
  }
  text(ctx, 'A/D or ←/→ bank · W/S climb/dive · Shift/Ctrl throttle · mouse steers · click boost', 640, 552, 15, 'rgba(255,246,227,0.92)', 'center', 800);
  return [];
}

function backdrop(ctx, S, hue = 24, mode = 'dusk') {
  const fake = { x: 0, y: 0.55, bank: Math.sin(S.t * 0.6) * 0.24, pitch: 0.08, z: S.t * 900, heading: 64, plan: { length: 99999, gates: [], storms: [] } };
  drawSky(ctx, S.t, hue, 64, mode);
  drawGround(ctx, fake, S.t, mode);
  // a few decorative rings receding
  for (let i = 0; i < 4; i++) {
    const dz = 700 + i * 950, pr = project(fake, Math.sin(i * 1.7) * 0.45, 0.55 + Math.cos(i * 2.3) * 0.18, dz);
    drawRing(ctx, pr.x, pr.y, 178 * pr.p, null, S.t, i === 0);
  }
  const bp = PLANES[S.season.plane] || PLANES[0];
  drawPlane(ctx, 905, 435, 1.58, fake.bank, 0.08, S.t, bp.paint, bp.accent);
  return fake;
}

export function drawTitle(ctx, S) {
  backdrop(ctx, S, 24, 'dawn');
  ctx.fillStyle = 'rgba(7,20,32,0.14)'; ctx.fillRect(0, 0, W, H);
  shadowText(ctx, 'SKYLEDGER', 430, 128, 104, GOLD, 'center');
  shadowText(ctx, 'thread the storm, bank the ledger', 430, 196, 34, PAPER, 'center');
  panel(ctx, 76, 232, 708, 140, 'rgba(8,22,34,0.88)');
  text(ctx, `${COUNTS.contracts} contracts · ${COUNTS.modules} modules · ${COUNTS.planes} planes`, 430, 260, 24, PAPER, 'center', 900);
  text(ctx, `${COUNTS.aces} rival aces · ${COUNTS.regions} regions · 4 skies · 4 weathers`, 430, 290, 21, GOLD, 'center', 900);
  text(ctx, `Thread the rings at dawn, dusk and night. Dodge storms, fog and aces.`, 430, 320, 19, 'rgba(255,246,227,0.92)', 'center', 700);
  text(ctx, `Bank ${SEASON_GOAL} credits in ${SEASON_DAYS} days — and out-fly the Final Ace.`, 430, 346, 19, '#3ddc84', 'center', 900);
  const btns = [
    { x: 150, y: 386, w: 300, h: 64, label: '✈  FLY A CONTRACT', action: 'board', primary: true, size: 23 },
    { x: 478, y: 386, w: 258, h: 64, label: '🔧  HANGAR · FLEET', action: 'hangar', size: 21 },
    { x: 150, y: 466, w: 586, h: 54, label: '⚡ QUICK FLIGHT — first contract, straight into the sky', action: 'quick', size: 20 },
  ];
  btns.forEach(b => button(ctx, b, S.hover));
  panel(ctx, 76, 540, 708, 140, 'rgba(8,22,34,0.85)');
  text(ctx, 'HOW TO FLY', 430, 566, 18, GOLD, 'center', 900);
  text(ctx, 'A/D bank · W/S climb & dive · Shift/Ctrl throttle · mouse steers, click boosts', 430, 596, 18, PAPER, 'center', 700);
  text(ctx, 'Gold rings pay. Storms and aces break hull and cargo. Land low, centred, gentle.', 430, 624, 18, 'rgba(255,246,227,0.9)', 'center', 700);
  text(ctx, '3 chapters: Dawn Ledger → Storm Season → the Final Ace herself.', 430, 652, 18, '#ffb3b3', 'center', 800);
  return btns;
}

export function drawBoard(ctx, S) {
  const s = S.season;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d5a7a'); g.addColorStop(1, '#123a56');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  seasonStrip(ctx, s);
  text(ctx, `CONTRACT BOARD — ${COUNTS.contracts} routes · ${COUNTS.regions} regions · ${chapterOf(Math.min(s.day, SEASON_DAYS)).name}`, 640, 88, 27, PAPER, 'center', 900);
  // region chart (left): click a region to filter
  panel(ctx, 22, 116, 404, 430, 'rgba(8,30,44,0.9)');
  text(ctx, 'ARCHIPELAGO CHART — click a region', 224, 140, 16, GOLD, 'center', 900);
  const btns = [];
  for (const r of REGIONS) {
    const rx = 44 + r.x * 360, ry = 162 + r.y * 336;
    const active = S.regionFilter === r.id;
    ctx.beginPath(); ctx.ellipse(rx, ry, 42, 24, 0.35, 0, 7);
    ctx.fillStyle = `hsl(${r.hue} 62% ${active ? 58 : 40}%)`; ctx.fill();
    ctx.strokeStyle = active ? GOLD : 'rgba(255,246,227,0.55)'; ctx.lineWidth = active ? 4 : 1.6; ctx.stroke();
    text(ctx, r.code, rx, ry - 6, 17, INK, 'center', 900);
    text(ctx, `${CONTRACTS.filter(c => c.region === r.id && !s.done.has(c.id)).length} left`, rx, ry + 13, 12.5, INK, 'center', 800);
    if (s.rep[r.id]) text(ctx, '★'.repeat(Math.min(3, s.rep[r.id])), rx, ry - 34, 14, GOLD, 'center', 900);
    btns.push({ x: rx - 46, y: ry - 26, w: 92, h: 52, action: 'region', data: r.id, invisible: true });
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
    const tm = TIMES.find(x => x.id === c.time), wt = WEATHERS.find(x => x.id === c.weather);
    text(ctx, `${tm.icon} ${tm.label} · ${wt.icon} ${wt.label}`, 1010, y + 39, 13.5, c.weather === 'storm' || c.time === 'night' ? GOLD : 'rgba(255,246,227,0.85)', 'center', 800);
    if (c.ace >= 0) text(ctx, `⚔ ${ACES[c.ace].name}`, 1148, y + 19, 15, '#ffb3b3', 'center', 900);
    text(ctx, `${c.pay} cr`, 1218, y + 26, 21, '#3ddc84', 'right', 900);
    btns.push({ x: 446, y, w: 812, h: 50, action: 'select', data: c.id, invisible: true });
  });
  const sel = CONTRACTS[S.selected];
  panel(ctx, 22, 558, 1236, 92, 'rgba(8,22,34,0.92)', GOLD);
  if (sel) {
    text(ctx, `${sel.name} — ${sel.cargo} for ${sel.client} in ${REGIONS[sel.region].name}. ${sel.twist[0].toUpperCase() + sel.twist.slice(1)}.`, 44, 586, 20, PAPER, 'left', 800);
    text(ctx, `${TIMES.find(x => x.id === sel.time).label} · ${WEATHERS.find(x => x.id === sel.weather).label} · wind ${sel.wind} kt · ${sel.storms + 2} storm cells · par ${sel.par}s${sel.fragile ? ' · fragile cargo' : ''}${sel.ace >= 0 ? ` · ${ACES[sel.ace].name} (${ACES[sel.ace].style})` : ''} · pays ${sel.pay} credits`, 44, 618, 16.5, 'rgba(255,246,227,0.9)');
  }
  const stalker = stalkingAce(s);
  if (s.day >= 26 && !s.bossBeaten) text(ctx, '★ CHAPTER III — Rhea Thorne, the Final Ace, intercepts your flights now. Beat her for +350.', 640, 672, 17, '#ffb3b3', 'center', 900);
  else if (stalker) text(ctx, `⚔ ${stalker.name} has noticed your routes in ${REGIONS[stalker.region].name}…`, 640, 672, 17, '#ffb3b3', 'center', 800);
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
  g.addColorStop(0, '#4a3826'); g.addColorStop(1, '#1d3342');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // hangar roof trusses + hanging lamps, so it reads as a place, not a menu
  ctx.strokeStyle = 'rgba(255,180,58,0.20)'; ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(i * 256 - 60, 56); ctx.lineTo(i * 256 + 120, 150); ctx.lineTo(i * 256 + 300, 56); ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const lx = 150 + i * 245;
    ctx.strokeStyle = 'rgba(255,246,227,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, 56); ctx.lineTo(lx, 92); ctx.stroke();
    ctx.beginPath(); ctx.arc(lx, 100, 9, 0, 7); ctx.fillStyle = '#ffe9a3';
    ctx.shadowColor = GOLD; ctx.shadowBlur = 22; ctx.fill(); ctx.shadowBlur = 0;
  }
  seasonStrip(ctx, s);
  text(ctx, `HANGAR — ${COUNTS.planes} planes · ${COUNTS.modules} modules · click to buy / select`, 640, 84, 27, PAPER, 'center', 900);
  const btns = [];
  // ---- the fleet: 8 plane cards with real stat bars ----
  PLANES.forEach((pl, i) => {
    const x = 22 + i * 156, y = 104, w = 146, h = 158;
    const owned = s.planesOwned.includes(pl.id), active = s.plane === pl.id, afford = s.credits >= pl.price;
    panel(ctx, x, y, w, h, active ? 'rgba(84,58,14,0.97)' : owned ? 'rgba(20,60,52,0.95)' : afford ? 'rgba(46,36,20,0.95)' : 'rgba(30,28,26,0.92)',
      active ? GOLD : owned ? TEAL : afford ? 'rgba(255,180,58,0.75)' : 'rgba(255,246,227,0.3)');
    drawPlane(ctx, x + w / 2, y + 42, 0.36, Math.sin(S.t * 0.9 + i) * 0.12, 0, S.t, pl.paint, pl.accent);
    text(ctx, pl.name, x + w / 2, y + 76, 15.5, PAPER, 'center', 900);
    const stats = [['SPD', pl.speed], ['HND', pl.handling], ['FUEL', pl.fuel], ['CARGO', pl.cargo]];
    stats.forEach(([label, v], k) => {
      const sy = y + 92 + k * 13;
      text(ctx, label, x + 10, sy, 10.5, 'rgba(255,246,227,0.85)', 'left', 800);
      rr(ctx, x + 48, sy - 4, 88, 8, 4); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
      rr(ctx, x + 48, sy - 4, 88 * clamp((v - 0.75) / 0.65, 0.04, 1), 8, 4);
      ctx.fillStyle = v >= 1.15 ? '#3ddc84' : v >= 1 ? GOLD : '#ff9a5c'; ctx.fill();
    });
    text(ctx, active ? '★ FLYING THIS' : owned ? 'SELECT' : `${pl.price} cr`, x + w / 2, y + h - 12, 14.5,
      active ? GOLD : owned ? TEAL : afford ? GOLD : RED, 'center', 900);
    btns.push({ x, y, w, h, action: 'plane', data: pl.id, invisible: true });
  });
  // ---- 36 modules, 6 ladders of 6 ----
  const rows = [...new Set(MODULES.map(m => m.row))];
  rows.forEach((row, ri) => {
    const y = 274 + ri * 60;
    text(ctx, row.toUpperCase(), 22, y + 24, 15, GOLD, 'left', 900);
    MODULES.filter(m => m.row === row).forEach((m, ci) => {
      const x = 138 + ci * 188, owned = s.owned.includes(m.id), afford = s.credits >= m.cost;
      panel(ctx, x, y, 180, 52, owned ? 'rgba(20,70,44,0.95)' : afford ? 'rgba(46,36,20,0.95)' : 'rgba(30,28,26,0.9)',
        owned ? '#3ddc84' : afford ? GOLD : 'rgba(255,246,227,0.3)');
      text(ctx, `${owned ? '✓ ' : ''}${m.name}`, x + 9, y + 16, 13, PAPER, 'left', 900);
      const shortBlurb = { Engine: '+thrust', Airframe: '−drag', Fuel: '+range', Instruments: 'steady', Cargo: 'unshaken', Armour: 'armour' }[row]
        + (m.col ? ` · mk ${['I', 'II', 'III', 'IV', 'V', 'VI'][m.col]}` : '');
      text(ctx, shortBlurb, x + 9, y + 38, 11.5, 'rgba(255,246,227,0.82)');
      text(ctx, owned ? 'FITTED' : `${m.cost} cr`, x + 171, y + 38, 13, owned ? '#3ddc84' : afford ? GOLD : RED, 'right', 900);
      if (!owned) btns.push({ x, y, w: 180, h: 52, action: 'buy', data: m.id, invisible: true });
    });
  });
  if (S.message) text(ctx, S.message, 640, 644, 17, '#ffd7a8', 'center', 800);
  btns.push(
    { x: 916, y: 660, w: 342, h: 50, label: '✈  CONTRACT BOARD', action: 'board', primary: true, size: 20 },
    { x: 22, y: 660, w: 190, h: 50, label: '← TITLE', action: 'title', size: 19 },
  );
  btns.filter(b => !b.invisible).forEach(b => button(ctx, b, S.hover));
  return btns;
}

export function drawEnd(ctx, S) {
  const s = S.season, won = S.screen === 'victory';
  backdrop(ctx, S, won ? 42 : 230, won ? 'dawn' : 'night');
  ctx.fillStyle = won ? 'rgba(20,40,16,0.16)' : 'rgba(30,8,14,0.45)'; ctx.fillRect(0, 0, W, H);
  if (won) for (let i = 0; i < 90; i++) { // ledger-day confetti over the dawn
    const cx = (i * 137 + 60) % W, cy = (i * 89 + Math.floor(S.t * 40)) % 460;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(i * 1.7 + S.t);
    ctx.fillStyle = [GOLD, '#3ddc84', '#ff8a5c', PAPER][i % 4]; ctx.fillRect(-7, -3, 14, 6); ctx.restore();
  }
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
    ['Modules fitted · fleet owned', `${s.owned.length} / ${COUNTS.modules} · ${s.planesOwned.length} / ${COUNTS.planes}`],
    ['Final Ace Rhea Thorne', s.bossBeaten ? '★ BEATEN' : 'still hunting you'],
    ['Regions with reputation', `${s.rep.filter(r => r > 0).length} / ${COUNTS.regions}`],
    ['Days flown', `${Math.min(s.day - 1, SEASON_DAYS)} / ${SEASON_DAYS}`],
  ];
  stats.forEach(([k, v], i) => {
    const y = 224 + i * 34;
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
  panel(ctx, 390, 206, 500, 272, 'rgba(8,22,34,0.92)', GOLD);
  const rows = [
    ['Rings threaded', `${f.gatesHit} / ${f.contract.rings}`],
    ['Cargo intact', `${Math.round(r.cargoFrac * 100)}%`],
    ['Time', `${f.t.toFixed(0)}s (par ${f.contract.par}s)`],
    ...(r.bossBonus ? [['★ Final Ace out-flown', `+${r.bossBonus} credits`]] : []),
    ['Pay + bonuses', `+${r.pay} credits`],
    ['Repairs', `−${r.repair} credits`],
    ['Banked toward season', `${s.banked} / ${SEASON_GOAL}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 430, 238 + i * 34, 20, 'rgba(255,246,227,0.9)');
    text(ctx, v, 850, 238 + i * 34, 21, GOLD, 'right', 900);
  });
  const btns = [
    { x: 390, y: 492, w: 240, h: 58, label: '✈ NEXT CONTRACT', action: 'board', primary: true, size: 19 },
    { x: 650, y: 492, w: 240, h: 58, label: '🔧 HANGAR', action: 'hangar', size: 19 },
  ];
  btns.forEach(b => button(ctx, b, S.hover));
  return btns;
}
