// ───────────────────────── 소리: 전부 합성 ─────────────────────────
const A = { ctx: null, on: true, pend: [] };
function audioStart() {
  if (A.ctx) { A.ctx.resume && A.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try {
    const c = A.ctx = new AC(); A.master = c.createGain(); A.master.gain.value = A.on ? .8 : 0; const cmp = c.createDynamicsCompressor(); cmp.threshold.value = -16; cmp.ratio.value = 5; A.master.connect(cmp); cmp.connect(c.destination);
    const n = c.sampleRate * 2, nb = A.noise = c.createBuffer(1, n, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); let lp = 0; for (let i = 0; i < e.length; i++) { const x = i / e.length; lp += ((Math.random() * 2 - 1) - lp) * (.6 - x * .5); e[i] = lp * Math.pow(1 - x, 2.6); } }
    A.rev = c.createConvolver(); A.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .55; A.rev.connect(rg); rg.connect(A.master);
    const w = c.createBufferSource(); w.buffer = nb; w.loop = true; const f = A.windF = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 400; f.Q.value = .6; A.wind = c.createGain(); A.wind.gain.value = 0; w.connect(f); f.connect(A.wind); A.wind.connect(A.master); w.start();
    const h = c.createOscillator(); h.type = 'sawtooth'; h.frequency.value = 55; const hf = A.humF = c.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 260; A.hum = c.createGain(); A.hum.gain.value = 0; const h2 = c.createOscillator(); h2.type = 'square'; h2.frequency.value = 110.6; h.connect(hf); h2.connect(hf); hf.connect(A.hum); A.hum.connect(A.master); h.start(); h2.start();
    const m = A.mot = c.createOscillator(); m.type = 'sawtooth'; m.frequency.value = 60; const mf = c.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 420; A.motG = c.createGain(); A.motG.gain.value = 0; m.connect(mf); mf.connect(A.motG); A.motG.connect(A.master); m.start();
  } catch (e) { A.ctx = null; }
}
const muteAudio = on => { A.on = on; if (A.ctx) A.master.gain.setTargetAtTime(on ? .8 : 0, A.ctx.currentTime, .05); };
const setG = (p, v, k = .15) => { if (A.ctx) p.setTargetAtTime(v, A.ctx.currentTime, k); };
function tone(f, t0, dur, vol, { type = 'sine', f2 = 0, att = .01, rev = .4, lp = 0 } = {}) {
  if (!A.ctx) return; const c = A.ctx, t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur); let n = o; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); n = f; } n.connect(g); g.connect(A.master); if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(A.rev); } o.start(t); o.stop(t + dur + .05); A.pend.push(o); if (A.pend.length > 200) A.pend.splice(0, 80);
}
function noiseHit(t0, dur, vol, f, q = 1, type = 'bandpass', f2 = 0, att = .003, rev = .3) {
  if (!A.ctx) return; const c = A.ctx, t = c.currentTime + t0, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = A.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b); b.connect(g); g.connect(A.master); if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(A.rev); } s.start(t, Math.random()); s.stop(t + dur + .05); A.pend.push(s);
}
const stopPending = () => { for (const s of A.pend) try { s.stop(); } catch (e) { } A.pend.length = 0; };
let clankT = 0;
const sfx = {
  clank(v, size = 1) { if (!A.ctx) return; const n = A.ctx.currentTime; if (n - clankT < .035) return; clankT = n; const f = (320 + Math.random() * 900) / Math.max(.5, size); v = Math.min(.16, v); for (const [r, a, d] of [[1, 1, .5], [2.76, .6, .32], [5.4, .4, .18], [8.93, .2, .1]]) tone(f * r, 0, d * (1 + size * .4), v * a * .5, { rev: .5, att: .001 }); noiseHit(0, .07, v * 1.3, 2600, .8); },
  hatch() { tone(46, 0, 3.4, .3, { type: 'sawtooth', f2: 30, lp: 240, att: .1 }); tone(92, .1, 1.1, .12, { type: 'square', f2: 58, lp: 700 }); noiseHit(0, .5, .4, 220, .8); noiseHit(.35, 3.6, .2, 900, 3, 'bandpass', 260, .6); tone(34, .95, 3, .35, { f2: 26, att: .4 }); },
  alarm() { for (let i = 0; i < 4; i++) { tone(587, i * .62, .3, .05, { type: 'triangle', rev: .9 }); tone(440, i * .62 + .22, .34, .05, { type: 'triangle', rev: .9 }); } },
  pour() { noiseHit(0, 5, .26, 420, .7, 'lowpass', 1300, 1.4); noiseHit(.6, 5, .1, 3200, .8, 'bandpass', 1800, 1.4); },
  impact() { tone(70, 0, 2.2, .95, { f2: 24, att: .002 }); tone(140, 0, .4, .4, { type: 'triangle', f2: 40, att: .001 }); noiseHit(0, 1.7, .8, 1400, .5, 'lowpass', 120); for (let i = 0; i < 12; i++) tone(180 + Math.random() * 900, i * .05 + Math.random() * .05, .6, .06, { rev: .8, att: .001 }); },
  thunder(v) { noiseHit(0, .16, .5 * v, 4200, .6, 'highpass'); noiseHit(.02, .5, .5 * v, 1500, .5, 'lowpass', 300); noiseHit(.1, 2.6, .55 * v, 260, .7, 'lowpass', 60, .05); tone(58, .02, 1.8, .4 * v, { f2: 27, att: .004 }); },
  flicker(v) { noiseHit(0, .09, .16 * v, 5200, 2, 'highpass'); tone(120, 0, .16, .12 * v, { type: 'square', lp: 900 }); },
  wake() { tone(110, 0, 1.5, .1, { type: 'triangle', f2: 440, att: .4 }); tone(659, .75, 1.8, .06, { rev: .9, att: .02 }); tone(988, .95, 2, .045, { rev: .9, att: .02 }); },
  servo(d) { tone(130, 0, d, .07, { type: 'sawtooth', f2: 320, lp: 1100, att: .05, rev: .1 }); }, clunk(v) { tone(150, 0, .16, v * .5, { f2: 60, att: .001, rev: .3 }); noiseHit(0, .06, v * .5, 1500, 1); },
  magnet() { }, scrape() { noiseHit(0, .55, .22, 1800, 4, 'bandpass', 700, .02); sfx.clank(.12, 1); },
  snap() { tone(95, 0, .7, .6, { f2: 38, att: .001 }); sfx.clank(.16, .7); noiseHit(0, .22, .4, 3200, .7); tone(1320, .02, .7, .06, { rev: .9 }); },
  title() { for (const [f, d] of [[55, 0], [82.4, 0], [110, .05], [164.8, .15], [220, .3], [277.2, .5], [329.6, .7], [415.3, .95]]) { tone(f, d + 1, 6.4, f < 100 ? .22 : .06, { type: f < 200 ? 'sawtooth' : 'triangle', lp: f < 200 ? 420 : 2400, att: 1.1, rev: .8 }); } tone(48, 1.35, 3, .7, { f2: 30, att: .004 }); }
};
// 배경 화음 (시각 → 화음)
const PADS = [[0, [110, 164.8, 220, 277.2, 415.3], 8, .035], [3.1, [329.6, 493.9, 659.3], 6, .03], [7.6, [92.5, 138.6, 220, 329.6], 6, .04], [12, [73.4, 110, 146.8, 174.6], 8, .045], [20, [65.4, 98, 155.6, 196], 7, .045], [26, [61.7, 92.5, 146.8, 185], 6, .05], [31, [55, 82.4, 130.8, 155.6], 6.4, .06], [41.8, [73.4, 110, 164.8], 7, .03], [45.8, [82.4, 123.5, 196, 246.9], 5, .03], [50.8, [98, 146.8, 220, 293.7], 5, .032], [54.3, [110, 164.8, 246.9, 329.6], 4, .035]];
let padI = 0;
function music(t) { while (padI < PADS.length && t >= PADS[padI][0]) { const p = PADS[padI++]; if (t - p[0] < 1.5) p[1].forEach((f, i) => { tone(f, i * .08, p[2], p[3], { type: i ? 'triangle' : 'sawtooth', lp: i ? 1800 : 380, att: 1.5, rev: .9 }); tone(f * 1.004, i * .08, p[2], p[3] * .7, { type: 'sine', att: 1.8, rev: .9 }); }); } }
function ambience(t) { if (!A.ctx) return; const v = kf(t, [[0, .16], [3, .09], [12, .05], [20, .07], [24, .2], [31, .26], [36.8, .42], [37, .05, 'l'], [40, .02], [55, .035], [60, .04]]); setG(A.wind.gain, v, .1); setG(A.windF.frequency, kf(t, [[0, 500], [12, 300], [24, 700], [36.8, 1500], [37.2, 260], [60, 340]]), .1); setG(A.hum.gain, rob.P ? rob.P.mag * .05 : 0, .04); setG(A.humF.frequency, 200 + (rob.P ? rob.P.mag * 260 : 0), .05); }
