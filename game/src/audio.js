// audio.js — procedural WebAudio: engine hum tied to throttle, ring chimes,
// storm thumps, ace warning, landing fanfare. Starts on first interaction.
let ctx = null, engine = null, engineGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 62;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}
export function setEngine(throttle, flying) {
  if (!ctx || !engine) return;
  const t = ctx.currentTime;
  engine.frequency.setTargetAtTime(48 + throttle * 74, t, 0.08);
  engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.03 : 0, t, 0.12);
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
export function sfx(name) {
  if (!ctx) return;
  if (name === 'gate') { tone(880, 0.16, 'sine', 0.13); tone(1318, 0.22, 'sine', 0.1, null, 0.07); }
  else if (name === 'gate-perfect') { [880, 1174, 1568].forEach((f, i) => tone(f, 0.24, 'triangle', 0.13, null, i * 0.07)); }
  else if (name === 'miss') tone(220, 0.25, 'square', 0.05, 160);
  else if (name === 'storm' || name === 'ace-hit' || name === 'ground') tone(90, 0.4, 'sawtooth', 0.16, 42);
  else if (name === 'ace') { tone(1244, 0.14, 'square', 0.07); tone(1244, 0.14, 'square', 0.07, null, 0.19); }
  else if (name === 'ace-dodged') tone(659, 0.2, 'triangle', 0.12, 988);
  else if (name === 'fuel' || name === 'runway') tone(523, 0.18, 'square', 0.06);
  else if (name === 'landed') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, null, i * 0.11));
  else if (name === 'crashed' || name === 'overshot') tone(160, 0.8, 'sawtooth', 0.16, 38);
  else if (name === 'click') tone(740, 0.07, 'triangle', 0.08);
  else if (name === 'buy') { tone(988, 0.14, 'triangle', 0.12); tone(1479, 0.2, 'triangle', 0.1, null, 0.08); }
}
