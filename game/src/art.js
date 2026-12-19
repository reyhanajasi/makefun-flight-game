// art.js — every painted thing in SKYLEDGER: sunset sky, island terrain in
// chase view, the courier plane, rings, storms, gauges and panels.
// Pure canvas paths and gradients; no images, no fonts, no network.
import { clamp, lerp } from './flight.js';
import { hashSeed } from './content.js';

export const W = 1280, H = 720;
export const INK = '#12222e', PAPER = '#fff6e3', GOLD = '#ffb43a', RED = '#e5484d', TEAL = '#19b8a6';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function panel(ctx, x, y, w, h, fill = 'rgba(10,26,38,0.82)', edge = 'rgba(255,180,58,0.55)') {
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = edge; ctx.stroke();
}
export function text(ctx, s, x, y, size = 20, colour = PAPER, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = colour;
  ctx.fillText(s, x, y);
}
export function shadowText(ctx, s, x, y, size, colour = PAPER, align = 'center') {
  ctx.save(); ctx.shadowColor = 'rgba(6,18,28,0.85)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 4;
  text(ctx, s, x, y, size, colour, align, 900); ctx.restore();
}

// Sunset sky, sun disc, drifting cloud banks, distant island silhouettes.
export function drawSky(ctx, t, hue = 24, heading = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, `hsl(${hue + 190} 62% 26%)`);
  g.addColorStop(0.45, `hsl(${hue + 140} 58% 44%)`);
  g.addColorStop(0.78, `hsl(${hue + 28} 88% 62%)`);
  g.addColorStop(1, `hsl(${hue} 95% 70%)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 480);
  // sun with halo rings
  const sx = 980 - (heading % 90), sy = 238;
  for (let i = 4; i >= 1; i--) {
    ctx.beginPath(); ctx.arc(sx, sy, 46 + i * 26, 0, 7);
    ctx.fillStyle = `hsla(${hue + 18} 100% 72% / ${0.10 + (4 - i) * 0.05})`; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(sx, sy, 48, 0, 7); ctx.fillStyle = '#ffe9b0'; ctx.fill();
  // cloud banks (deterministic blobs, slow parallax)
  for (let layer = 0; layer < 3; layer++) {
    const speed = 4 + layer * 7, baseY = 66 + layer * 88, alpha = 0.10 + layer * 0.09;
    for (let i = 0; i < 9; i++) {
      const seed = hashSeed(layer * 91 + i * 17);
      const cx = ((seed % 1500) - t * speed - heading * (2 + layer * 3) % 1500 + 1500) % 1500 - 110;
      const cy = baseY + (seed % 40), s = 34 + (seed % 52) + layer * 20;
      ctx.fillStyle = layer === 2 ? `rgba(255,214,170,${alpha})` : `rgba(240,244,255,${alpha})`;
      for (const [dx, dy, r] of [[0, 0, 1], [-0.8, 0.18, 0.62], [0.85, 0.15, 0.7], [0.25, -0.3, 0.66]]) {
        ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s * 0.4, s * r, s * r * 0.34, 0, 0, 7); ctx.fill();
      }
    }
  }
  // far island ridges, two silhouette layers scrolling with heading
  for (const [base, amp, col, par] of [[392, 88, 'rgba(38,64,92,0.75)', 1.6], [438, 64, 'rgba(24,52,66,0.92)', 3.2]]) {
    ctx.beginPath(); ctx.moveTo(0, 486);
    for (let x = 0; x <= W; x += 32) {
      const n = hashSeed(Math.floor((x + heading * par * 8) / 32) * 13 + base) % 100 / 100;
      const n2 = Math.sin((x + heading * par * 8) / 190 + base) * 0.5 + 0.5;
      ctx.lineTo(x, base - amp * (0.25 + n * 0.45 + n2 * 0.45));
    }
    ctx.lineTo(W, 486); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  }
}

// Perspective sea-and-island ground rushing under the plane. Stripes and
// islets are keyed to distance travelled, so speed reads at a glance.
export function drawGround(ctx, f, t) {
  const horizon = 452 - f.pitch * 46;
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, '#2e7f86'); g.addColorStop(0.35, '#1d6a72'); g.addColorStop(1, '#0e4550');
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
  // sun glitter path
  const gl = ctx.createLinearGradient(880, horizon, 1080, H);
  gl.addColorStop(0, 'rgba(255,196,96,0.5)'); gl.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.moveTo(920, horizon); ctx.lineTo(1030, horizon); ctx.lineTo(1210, H); ctx.lineTo(760, H); ctx.closePath(); ctx.fill();
  // moving distance bands
  for (let i = 0; i < 15; i++) {
    const p = ((i / 15) + (f.z % 420) / 420 / 15) % 1;
    const y = horizon + Math.pow(p, 2.1) * (H - horizon);
    ctx.strokeStyle = `rgba(190,240,235,${0.05 + p * 0.20})`; ctx.lineWidth = 1 + p * 3;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // islets sliding past on both sides
  for (let i = 0; i < 26; i++) {
    const seg = Math.floor(f.z / 520) + i;
    const dz = (seg * 520 - f.z) + (hashSeed(seg * 3) % 300);
    if (dz < 40 || dz > 9000) continue;
    const p = 300 / (dz + 300);
    const side = hashSeed(seg * 7) % 2 ? 1 : -1;
    const ix = W / 2 + (side * (0.55 + (hashSeed(seg * 11) % 80) / 90) - f.x * 0.7) * 640 * p;
    const iy = horizon + Math.pow(1 - p, 1.6) * (H - horizon) * 0.92 + 8;
    const iw = 330 * p, ih = 62 * p;
    if (iw < 6) continue;
    ctx.fillStyle = '#175c4a';
    ctx.beginPath(); ctx.ellipse(ix, iy, iw, ih, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#e8cf8f';
    ctx.beginPath(); ctx.ellipse(ix, iy + ih * 0.12, iw * 1.04, ih * 0.42, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#2c8a5f';
    ctx.beginPath(); ctx.ellipse(ix - iw * 0.2, iy - ih * 0.42, iw * 0.55, ih * 0.62, 0, Math.PI, 0); ctx.fill();
    // palm ticks + a hut or lighthouse on bigger islets
    ctx.strokeStyle = '#14532d'; ctx.lineWidth = Math.max(1, 3 * p);
    for (let k = 0; k < 4; k++) {
      const px = ix + (hashSeed(seg * 19 + k) % 100 / 100 - 0.5) * iw * 1.2;
      ctx.beginPath(); ctx.moveTo(px, iy - ih * 0.3); ctx.lineTo(px + 8 * p, iy - ih * 1.15); ctx.stroke();
    }
    if (iw > 90) {
      ctx.fillStyle = '#f4ead2'; ctx.fillRect(ix + iw * 0.34, iy - ih * 1.7, 13 * p + 3, ih * 1.5);
      ctx.fillStyle = RED; ctx.fillRect(ix + iw * 0.34, iy - ih * 1.7, 13 * p + 3, ih * 0.4);
      ctx.beginPath(); ctx.arc(ix + iw * 0.34 + 7 * p, iy - ih * 1.85, 7 * p + 2, 0, 7); ctx.fillStyle = '#ffe9a3'; ctx.fill();
    }
  }
  return horizon;
}

// Project a world point (x:-1..1, y:0..1, dz ahead) to screen space.
export function project(f, x, y, dz) {
  const p = 300 / (Math.max(dz, 1) + 300);
  return {
    x: W / 2 + (x - f.x * 0.72) * 560 * p,
    y: 452 - f.pitch * 46 - (y - 0.30) * 430 * p - (1 - p) * 6,
    p,
  };
}

export function drawRing(ctx, sx, sy, r, state, t, isNext) {
  ctx.save(); ctx.translate(sx, sy);
  const col = state === true ? '#3ddc84' : state === false ? 'rgba(229,72,77,0.75)' : isNext ? GOLD : 'rgba(255,246,227,0.85)';
  ctx.lineWidth = Math.max(3, r * 0.10); ctx.strokeStyle = col;
  ctx.shadowColor = col; ctx.shadowBlur = isNext ? 18 : 6;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  // chevrons around the hoop + beacon posts so it reads as a target ring
  ctx.fillStyle = col;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + (isNext ? t * 0.7 : 0);
    ctx.save(); ctx.rotate(a); ctx.translate(r, 0); ctx.rotate(Math.PI / 4);
    const s = Math.max(4, r * 0.11); ctx.fillRect(-s / 2, -s / 2, s, s); ctx.restore();
  }
  if (isNext) {
    ctx.strokeStyle = 'rgba(255,180,58,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([8, 9]);
    ctx.beginPath(); ctx.arc(0, 0, r * (1.22 + Math.sin(t * 4) * 0.05), 0, 7); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}

export function drawStorm(ctx, sx, sy, r, t, struck) {
  ctx.save(); ctx.translate(sx, sy);
  ctx.fillStyle = struck ? 'rgba(70,80,96,0.55)' : 'rgba(34,42,60,0.88)';
  for (const [dx, dy, s] of [[0, 0, 1], [-0.7, 0.16, 0.68], [0.72, 0.14, 0.74], [0.1, -0.34, 0.7], [-0.3, -0.2, 0.6]]) {
    ctx.beginPath(); ctx.ellipse(dx * r, dy * r, r * s, r * s * 0.52, 0, 0, 7); ctx.fill();
  }
  if (!struck) {
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = Math.max(2, r * 0.05); ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(r * 0.08, r * 0.34); ctx.lineTo(-r * 0.16, r * 0.78); ctx.lineTo(r * 0.05, r * 0.78); ctx.lineTo(-r * 0.2, r * 1.22);
    ctx.stroke();
    // rain streaks
    ctx.strokeStyle = 'rgba(170,210,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const rx = -r * 0.8 + i * r * 0.27, ry = r * 0.55 + ((t * 260 + i * 37) % 40);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 22); ctx.stroke();
    }
  }
  ctx.restore();
}

// The courier plane from behind-above: wings, tail, fuselage, spinning prop
// blur, cargo pods, lit navigation lamps. Banking rolls the whole airframe.
export function drawPlane(ctx, x, y, s, bank, pitch, t, paint = '#e4572e', accent = '#ffd166') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(bank * 0.44); ctx.scale(s * 1.08, s * 0.76 * (1 - Math.abs(pitch) * 0.10)); // chase view: fuselage foreshortened, wings wide
  // shadowless speed streaks
  ctx.strokeStyle = 'rgba(255,246,227,0.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const [dx, dy, len] of [[-150, 6, 70], [150, 6, 70], [-96, 30, 46], [96, 30, 46]]) {
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + Math.sign(dx) * len, dy + 4); ctx.stroke();
  }
  // main wing with painted tips and aileron lines
  const wing = ctx.createLinearGradient(-170, 0, 170, 0);
  wing.addColorStop(0, paint); wing.addColorStop(0.5, accent); wing.addColorStop(1, paint);
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-172, 26); ctx.quadraticCurveTo(-90, -16, -26, -8); ctx.lineTo(26, -8);
  ctx.quadraticCurveTo(90, -16, 172, 26); ctx.quadraticCurveTo(96, 34, 30, 30); ctx.lineTo(-30, 30);
  ctx.quadraticCurveTo(-96, 34, -172, 26); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(18,34,46,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(-172, 18, 30, 12); ctx.fillRect(142, 18, 30, 12);
  // cargo pods under the wings
  for (const px of [-92, 92]) {
    rr(ctx, px - 24, 26, 48, 22, 9); ctx.fillStyle = '#8a5a33'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,227,0.7)'; ctx.beginPath(); ctx.moveTo(px - 24, 37); ctx.lineTo(px + 24, 37); ctx.stroke();
  }
  // fuselage, tapering to the tail
  const body = ctx.createLinearGradient(0, -66, 0, 96);
  body.addColorStop(0, '#fff3d6'); body.addColorStop(0.45, accent); body.addColorStop(1, paint);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -70); ctx.quadraticCurveTo(27, -44, 25, 6); ctx.quadraticCurveTo(22, 58, 10, 92);
  ctx.lineTo(-10, 92); ctx.quadraticCurveTo(-22, 58, -25, 6); ctx.quadraticCurveTo(-27, -44, 0, -70);
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(18,34,46,0.6)'; ctx.lineWidth = 3; ctx.stroke();
  // cheatline + roundel
  ctx.fillStyle = paint; ctx.fillRect(-24, 34, 48, 9);
  ctx.beginPath(); ctx.arc(0, 62, 11, 0, 7); ctx.fillStyle = TEAL; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 62, 5.5, 0, 7); ctx.fillStyle = PAPER; ctx.fill();
  // cockpit canopy with lit instruments glinting inside
  const can = ctx.createLinearGradient(0, -58, 0, -6);
  can.addColorStop(0, '#bfe9ff'); can.addColorStop(0.6, '#3d7ea6'); can.addColorStop(1, '#173d57');
  ctx.fillStyle = can;
  ctx.beginPath(); ctx.ellipse(0, -30, 17, 30, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-6, -44, 5, 13, -0.35, 0, 7); ctx.fill();
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-8 + i * 8, -12, 2.6, 0, 7); ctx.fillStyle = ['#3ddc84', GOLD, RED][i]; ctx.fill(); }
  // tailplane + fin
  ctx.fillStyle = paint;
  ctx.beginPath(); ctx.moveTo(-58, 96); ctx.quadraticCurveTo(0, 78, 58, 96); ctx.quadraticCurveTo(0, 106, -58, 96); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(0, 104); ctx.lineTo(16, 104); ctx.quadraticCurveTo(8, 80, 0, 62); ctx.closePath();
  ctx.fillStyle = accent; ctx.fill(); ctx.stroke();
  // propeller blur disc at the nose + spinner
  ctx.save(); ctx.translate(0, -72);
  ctx.fillStyle = 'rgba(240,248,255,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 0, 62, 15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 62, 15, 0, 0, 7); ctx.stroke();
  ctx.rotate(Math.sin(t * 40) * 0.5);
  ctx.fillStyle = 'rgba(18,34,46,0.75)';
  ctx.beginPath(); ctx.ellipse(0, 0, 58, 6.5, 0, 0, 7); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, -72, 8, 0, 7); ctx.fillStyle = RED; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  // navigation lamps: red left, green right, strobing white tail
  const blink = (t % 1.1) < 0.12;
  for (const [lx, col] of [[-170, RED], [170, '#3ddc84']]) {
    ctx.beginPath(); ctx.arc(lx, 24, 6, 0, 7); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0;
  }
  if (blink) { ctx.beginPath(); ctx.arc(0, 100, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 18; ctx.fill(); ctx.shadowBlur = 0; }
  ctx.restore();
}

// Round cockpit gauge with ticks, needle and a digital readout under it.
export function gauge(ctx, x, y, r, frac, label, value, colour = GOLD) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = '#0d2233'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,246,227,0.75)'; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i > 8 ? RED : 'rgba(255,246,227,0.8)'; ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fillStyle = PAPER; ctx.fill();
  text(ctx, label, 0, r * 0.52, 13, 'rgba(255,246,227,0.85)', 'center', 800);
  ctx.restore();
  text(ctx, value, x, y + r + 15, 19, PAPER, 'center', 900);
}

export function bar(ctx, x, y, w, frac, colour, label, value) {
  text(ctx, label, x, y - 11, 14, 'rgba(255,246,227,0.9)', 'left', 800);
  text(ctx, value, x + w, y - 11, 15, PAPER, 'right', 900);
  rr(ctx, x, y, w, 13, 6); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  const fw = Math.max(0, clamp(frac, 0, 1)) * w;
  if (fw > 4) { rr(ctx, x, y, fw, 13, 6); ctx.fillStyle = frac < 0.25 ? RED : colour; ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,246,227,0.5)'; ctx.lineWidth = 1.5; rr(ctx, x, y, w, 13, 6); ctx.stroke();
}

export function button(ctx, b, hover) {
  const hot = hover === b;
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = b.primary ? (hot ? '#ffc65c' : GOLD) : hot ? 'rgba(38,84,110,0.95)' : 'rgba(13,38,56,0.9)';
  ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = b.primary ? '#fff0c8' : 'rgba(255,180,58,0.7)'; ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.size || 21, b.primary ? INK : PAPER, 'center', 900);
}
export { lerp };
