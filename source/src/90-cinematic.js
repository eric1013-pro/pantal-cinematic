// ───────────────────────── 60초 시네마틱 ─────────────────────────
const END = 60, IMPACT = 36.9, HIT = IMPACT + .26;
const cine = { t: 0, cam: { p: v3(), l: v3(), fov: 40, roll: 0, near: .5, far: 9000 }, shake: 0, done: new Set() };
const lights = {};
const SUN1 = v3(-.2, .285, -.94).normalize(), SUN2 = v3(-.72, .46, -.38).normalize();
const SKY = { sun: SUN2, sunC: new Col(1, .93, .82).multiplyScalar(4.6), hemS: new Col(.3, .52, 1).multiplyScalar(.34), hemG: new Col(.5, .68, 1).multiplyScalar(.5), fog: hex(0x86b4e4), fogS: new Col(1.2, 1.06, .88), D: [.00006, .00042, .014, 520], zen: hex(0x0c3f9a), mid: hex(0x4d95e0), hor: hex(0xbfdcf6), lit: new Col(1.02, 1.0, .97), sh: new Col(.22, .36, .62), rim: new Col(1.3, 1.15, .95) };
const SKY1 = { zen: hex(0x1f4a86), mid: hex(0x4a86c2), hor: hex(0xd3e4f4) };
const LOW = { sun: v3(-.42, .8, -.46).normalize(), sunC: new Col(.62, .87, 1).multiplyScalar(3.1), hemS: new Col(.09, .22, .29).multiplyScalar(3), hemG: new Col(.13, .08, .055).multiplyScalar(2.8), fog: new Col(.011, .042, .06), fogS: new Col(.035, .14, .18), D: [.00062, .0021, .021, 0], zen: new Col(.009, .03, .044), mid: new Col(.013, .05, .066), hor: new Col(.03, .12, .15), lit: new Col(.045, .12, .15), sh: new Col(.01, .034, .044), rim: new Col(.22, .62, .74) };
function initLights() {
  const s = lights.sun = new THREE.DirectionalLight(0xffffff, 1); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0006; s.shadow.normalBias = .04; s.shadow.radius = 3; scene.add(s, s.target);
  lights.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(lights.hemi);
  lights.pt = new THREE.PointLight(0xff9a55, 0, 26, 1.7); scene.add(lights.pt);
  lights.envSky = makeEnv(false); lights.envLow = makeEnv(true);
}
const _c = new Col();
// 구름 속 번개: 짧게 두 번씩 번쩍인다
let RAYTH = 1.1; const bolt = t => { let s = 0; for (const [a, k] of [[30.62, .95], [31.08, 1.05], [31.54, .9]]) if (t >= a) s += k * Math.exp(-(t - a) * 16); return Math.min(1.2, s); };
// w: 0 하늘 → 1 판탈
function setWorld(w, camY, focus, shR) {
  const mixC = (o, a, b, k = w) => o.copy(a).lerp(b, k);
  const bell = cine.t < 12 ? 0 : w < 1 && camY < 640 && camY > 380 ? Math.exp(-(((camY - 518) / 44) ** 2)) : 0;
  SKY.sun = cine.t < 12 ? SUN1 : SUN2;
  G.uSunDir.value.lerpVectors(SKY.sun, LOW.sun, w).normalize(); mixC(lights.sun.color, SKY.sunC, LOW.sunC); mixC(lights.hemi.color, SKY.hemS, LOW.hemS); mixC(lights.hemi.groundColor, SKY.hemG, LOW.hemG);
  mixC(G.uFogCol.value, SKY.fog, LOW.fog); mixC(G.uFogSun.value, SKY.fogS, LOW.fogS); const F = G.uFogD.value; F.set(lerp(SKY.D[0], LOW.D[0], w) + bell * .0032, lerp(SKY.D[1], LOW.D[1], w), lerp(SKY.D[2], LOW.D[2], w), lerp(SKY.D[3], LOW.D[3], w)); if (w > 0 && w < 1) F.y *= 1 - Math.sin(w * PI) * .9;
  const vis = 1 - clamp(bell * 1.4); fx.lamps.material.uniforms.uLA.value = vis; fx.shafts.forEach(m => { m.material.uniforms.uSK.value = vis * sstep(560, 430, camY); });
  const U = fx.sky; mixC(U.uZen.value, SKY.zen, LOW.zen); mixC(U.uMid.value, SKY.mid, LOW.mid); mixC(U.uHor.value, SKY.hor, LOW.hor); U.uSunK.value = 1 - w; U.uSkyFog.value = clamp(bell * .8);
  { const k = cine.t < 12 && w < .5 ? 1 : 0; G.uBack.value = k; G.uSunCol.value.copy(SKY.sunC); post.flare = k; if (k) { U.uZen.value.copy(SKY1.zen); U.uMid.value.copy(SKY1.mid); U.uHor.value.copy(SKY1.hor); U.uSunK.value = .5; G.uFogSun.value.setRGB(.95, .98, 1.02); } cine.k1 = k; }
  mixC(fx.cu.uCLit.value, SKY.lit, LOW.lit); mixC(fx.cu.uCShade.value, SKY.sh, LOW.sh); mixC(fx.cu.uCRim.value, SKY.rim, LOW.rim); G.uWorld.value = w;
  fx.dU.uDustLit.value.setRGB(lerp(.35, .034, w), lerp(.4, .036, w), lerp(.45, .036, w));
  scene.environment = w > .5 ? lights.envLow : lights.envSky; scene.environmentIntensity = w > .5 ? 1.7 : .42;
  G.uFill.value.setRGB(.5, .62, .78).multiplyScalar((1 - w) * 1.35);
  post.clouds = w < .5 || (cine.wIn && camY > 392) ? 1 : 0; fx.deck.visible = !post.clouds; fx.puffM.visible = false; cloud.sun.copy(SKY.sunC).multiplyScalar(.62); cloud.amb.setRGB(.19, .35, .68); cloud.amb2.setRGB(.035, .1, .26); cloud.haze.copy(SKY.hor).multiplyScalar(.92); if (w > 0) { const k = 1 - w * .985; cloud.sun.multiplyScalar(k * k); cloud.amb.lerp(_c.setRGB(.04, .13, .165), w); cloud.amb2.lerp(_c.setRGB(.02, .078, .1), w); cloud.haze.lerp(_c.setRGB(.03, .1, .13), w); const L = bolt(cine.t); if (L > .01) { cloud.amb.add(_c.setRGB(.55, .8, 1).multiplyScalar(L)); cloud.amb2.add(_c.setRGB(.3, .5, .7).multiplyScalar(L)); lights.hemi.color.add(_c.setRGB(1.2, 1.7, 2.2).multiplyScalar(L)); lights.hemi.groundColor.add(_c.setRGB(.6, .9, 1.2).multiplyScalar(L)); } } post.cloudM.uniforms.uHoleK.value = cine.t >= 20 && cine.t < 40 ? 95 : -105;
  post.aoR = w < .5 ? 34 : .55; post.aoK = w < .5 ? .95 : .9; post.rays = w < .5 ? .5 : 0; post.raySun.copy(G.uSunDir.value); post.rayC.setRGB(1, .93, .82);
  U.uGlow.value = w > .5 && (cine.t >= 52.2 || play.on) ? 1 : 0;
  fx.cu.uHole.value.set(-50, -60, 74, w > .5 ? .5 : 1);
  city.group.visible = w > .3; uni.group.visible = true;
  // 아래에서 볼 때는 도시 쪽 하늘에 걸리도록 배치한다
  if (w > .5) { uni.group.position.set(-34, 392, -1330); uni.group.rotation.y = .3; G.uBlue.value = 1.8; } else { uni.group.position.set(0, HATCH_Y, 0); uni.group.rotation.y = 0; G.uBlue.value = 1; }
  fx.deckU.uDeckY.value = 520; fx.puffSet = w > .5 ? 0 : 1; fx.cu.uCA.value = w > .5 ? .8 : 1;
  post.exposure = lerp(.8, 1.18, w); post.tintLo.setRGB(lerp(.95, .92, w), lerp(.99, 1.02, w), lerp(1.08, 1.03, w)); post.tintHi.setRGB(lerp(.99, 1.03, w), 1, lerp(1.02, .98, w)); post.sat = lerp(.98, 1.12, w); post.con = lerp(1.1, 1.05, w); post.bloom = lerp(.42, .85, w); post.vig = lerp(.55, 1, w); if (cine.k1) { G.uFill.value.multiplyScalar(.5); lights.hemi.color.multiplyScalar(.6); lights.hemi.groundColor.multiplyScalar(.7); scene.environmentIntensity = .13; F.x *= .35; F.y *= .35; post.exposure = .7; post.con = 1.06; post.rays = kf(cine.t, [[5.3, .36], [6.2, .13], [9.9, .13], [10.5, .32]]); { const k = kf(cine.t, [[5.3, 0], [6.2, 1], [9.9, 1], [10.5, 0]]); F.y *= 1 - .45 * k; G.uFogSun.value.lerp(_c.setRGB(.62, .8, 1.02), k * .7); post.con += (view.aspect < 1 ? .01 : .07) * k; } post.vig = .8; post.rayC.setRGB(.86, .95, 1.05); } post.rayTh.value = cine.k1 ? RAYTH : 0;
  if (w < .5 && cine.t >= 12 && cine.t < 20) { G.uFill.value.multiplyScalar(.55); lights.hemi.color.multiplyScalar(.55); lights.hemi.groundColor.multiplyScalar(.95); scene.environmentIntensity = .26; post.con = 1.14; }
  if (w < .5 && cine.t >= 20 && cine.t < 23) post.exposure *= lerp(.8, 1, sstep(20.8, 23, cine.t)); // 해치 아래: 요철이 살아나게 고른 빛을 줄인다
  const s = lights.sun; s.target.position.copy(focus); const D = Math.max(120, shR * 2); s.position.copy(focus).addScaledVector(G.uSunDir.value, D); const c = s.shadow.camera; if (c.right !== shR) { c.left = c.bottom = -shR; c.right = c.top = shR; c.near = 5; c.far = D * 2 + 20; s.shadow.normalBias = shR > 200 ? 1.2 : .04; c.updateProjectionMatrix(); }
}
const fovFor = (f, wide) => { const k = view.aspect < 1.778 ? Math.pow(1.778 / view.aspect, wide ? .74 : .52) : 1; return Math.atan(Math.tan(f * PI / 360) * k) * 360 / PI; };
function placeCam(c) {
  camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); if (c.roll) camera.rotateZ(c.roll);
  if (cine.shake > .0005) { const t = G.uT.value * 31, k = cine.shake; camera.rotateX((vnoise(t, 1) - .5) * k); camera.rotateY((vnoise(t, 9) - .5) * k); camera.rotateZ((vnoise(t, 17) - .5) * k * .8); }
  camera.fov = fovFor(c.fov, c.wide); camera.near = c.near; camera.far = c.far; camera.aspect = view.aspect; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
// 시간 흐름(슬로 모션)
const timeScale = t => kf(t, [[0, 1], [15.9, 1], [16.4, .62], [19.2, .62], [20, .9], [HIT + .03, 1], [HIT + .06, .16, 'l'], [HIT + .55, .22], [HIT + .85, 1], [60, 1]]);
const doorOpen = t => -kf(t, [[0, 0], [12.75, 0], [13.05, .05, 'o3'], [13.75, .05], [14.7, .34, 'i'], [15.6, .55], [17.6, 1.72], [60, 1.72]]);

// ───── 물리 연출 지시 ─────
const PR = { r: null };
function cineEvents(t, k) { // 물리 틱마다 한 번
  const once = (id, at) => { if (t >= at && !cine.done.has(id)) { cine.done.add(id); return true; } return false; };
  setDoors(doorOpen(t));
  const hop = phys.bodies.filter(b => b.d.grp === 0);
  if (once('unlock', 12.8)) sfx.hatch();
  if (once('klaxon', 12.1)) sfx.alarm(); if (once('lk1', 13.0)) sfx.clunk(.35); if (once('lk2', 13.9)) sfx.clunk(.6);
  if (once('lock', 4.2)) { const R = rng(12), L = hop.map(b => { const p = b.rb.translation(); return [p.y + Math.hypot(p.x, p.z) * .35 + R() * 1.6, b]; }).sort((a, b) => a[0] - b[0]); L.forEach(([, b], i) => { const p = b.rb.translation(); if (p.y < HATCH_Y + .2 || Math.hypot(p.x, p.z) > HATCH_R - .6) { const a = R() * TAU, r = R() * 6; setPV(b, Math.cos(a) * r, HATCH_Y + 27 + R() * 8, Math.sin(a) * r); b.rel = false; b.rb.setLinearDamping(.05); i = L.length - 1; } b.free = 14.75 + 3.7 * Math.pow(i / L.length, .72); b.rb.setBodyType(RAPIER.RigidBodyType.Fixed, true); }); }
  if (t > 14.7 && t < 20) for (const b of hop) if (b.free && t >= b.free) { b.free = 0; b.rb.setBodyType(RAPIER.RigidBodyType.Dynamic, true); const p = b.rb.translation(), a = b.slot * 2.4; setPV(b, p.x, p.y, p.z, Math.cos(a) * .7, -2.2, Math.sin(a) * .7); b.rb.setAngvel({ x: Math.sin(a * 3) * 1.6, y: Math.cos(a * 5) * 1.2, z: Math.sin(a * 7) * 1.6 }, true); }
  if (once('pour', 15.0)) sfx.pour();
  hatchDust(t, once);
  if (once('colB', 20)) { // 컷: 배출구 아래로 이어지는 고철 기둥
    const R = rng(20); hop.forEach((b, i) => { if (b.free) { b.free = 0; b.rb.setBodyType(RAPIER.RigidBodyType.Dynamic, true); } const oa = R() * TAU, or = 4.2 + b.rad * .7 + Math.sqrt(R()) * 17; b.off = [Math.cos(oa) * or, lerp(-34, 46, R()), Math.sin(oa) * or]; const u = i / hop.length, y = HATCH_Y + 32 - Math.pow(u, 1.15) * 120, a = R() * TAU, r = 2.8 + Math.sqrt(R()) * 8.2, fall = Math.max(0, HATCH_Y - y); setPV(b, Math.cos(a) * r, y, Math.sin(a) * r, 0, -Math.sqrt(2 * 9.8 * fall) * .8, 0); b.rb.setAngvel({ x: R.r(-2, 2), y: R.r(-2, 2), z: R.r(-2, 2) }, true); });
    phys.core.setEnabled(true); phys.core.setTranslation({ x: 1.2, y: HATCH_Y + 3, z: 1 }, true); phys.core.setLinvel({ x: 0, y: -1.5, z: 0 }, true); phys.core.setAngvel({ x: .9, y: 1.3, z: .5 }, true); }
  if (t > 20 && t < IMPACT) { // 코어 주변에 흐름을 모아 준다
    const c = phys.core.translation(), cv = phys.core.linvel(); phys.core.applyImpulse({ x: (-c.x * .5 - cv.x) * phys.core.mass() * .02, y: 0, z: (-c.z * .5 - cv.z) * phys.core.mass() * .02 }, true);
    if (t > 20.6 && t < 29.3) hop.forEach((b, i) => { if (!b.off) return; const p = b.rb.translation(); if (p.y > HATCH_Y - 6) return; const v = b.rb.linvel(), k = sstep(20.6, 22.5, t) / 60 * b.rb.mass(), f = (e, u, m) => clamp(e * .42 - u * 1.15, -m, m); b.rb.applyImpulse({ x: f(c.x + b.off[0] - p.x, v.x - cv.x, 9) * k, y: f(c.y + b.off[1] - p.y, v.y - cv.y, 22) * k, z: f(c.z + b.off[2] - p.z, v.z - cv.z, 9) * k }, true); });
    fallCam(t, FE.set(c.x, c.y, c.z), FC); FD.set(c.x, c.y, c.z).sub(FC); const FL = FD.length(); FD.divideScalar(FL);
    for (const b of phys.bodies) { if (b.d.grp !== 0) continue; const p = b.rb.translation(); let x = p.x - FC.x, y = p.y - FC.y, z = p.z - FC.z; const d = Math.hypot(x, y, z), al = clamp(x * FD.x + y * FD.y + z * FD.z, 0, FL); if (d > 16) continue; x -= FD.x * al; y -= FD.y * al; z -= FD.z * al; const e = Math.hypot(x, y, z) + .01, need = lerp(2.6, 1.7, al / FL) + b.rad * 1.5; if (e < need) { const m = b.rb.mass() * Math.min(1.8, (need - e) * .6), cvv = b.rb.linvel(); b.rb.applyImpulse({ x: x / e * m, y: y / e * m * .6, z: z / e * m }, true); } }
    for (const b of hop) { if (!b.rel) continue; const p = b.rb.translation(), r = Math.hypot(p.x, p.z), lim = 26; if (r > lim) { const m = b.rb.mass() * .03; b.rb.applyImpulse({ x: -p.x / r * m * (r - lim), y: 0, z: -p.z / r * m * (r - lim) }, true); } }
  }
  if (once('spread', 29.3)) { // 구름 속(보이지 않을 때) 간격 재정렬
    const R = rng(31), c = phys.core.translation(), v = phys.core.linvel(); hop.forEach((b, i) => { const a = R() * TAU, r = 5.5 + Math.sqrt(R()) * 23, y = c.y + lerp(-34, 92, (i + R()) / hop.length); setPV(b, c.x + Math.cos(a) * r, y, c.z + Math.sin(a) * r, 0, v.y * (1 + R.r(-.012, .012)), 0); b.rb.setAngvel({ x: R.r(-2, 2), y: R.r(-2, 2), z: R.r(-2, 2) }, true); b.rel = true; b.rb.setLinearDamping(.178); }); }
  for (const [id, a, v] of [['bl1', 30.64, .6], ['bl2', 31.1, 1], ['bl3', 31.56, .8]]) if (once(id, a)) { sfx.thunder(v); cine.shake = Math.max(cine.shake, .035 + .035 * v); }
  if (once('impact', IMPACT)) { const g = HERO.y; phys.core.setTranslation({ x: .5, y: g + 8.8, z: .35 }, true); phys.core.setLinvel({ x: -1.6, y: -31, z: -1.2 }, true); phys.core.setLinearDamping(0); phys.core.setAngvel({ x: 5, y: 1, z: -4 }, true); }
  if (once('hit', HIT)) { const g = HERO.y; phys.core.setTranslation({ x: 0, y: g + .5, z: 0 }, true); phys.core.setLinvel({ x: -.9, y: 5.4, z: .5 }, true); phys.core.setLinearDamping(.7); phys.core.setAngvel({ x: 3.4, y: -1.4, z: 4.2 }, true); phys.core.setAngularDamping(.9); sfx.impact(); cine.shake = .2;
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; puffDust(Math.cos(a) * .7, g + .12, Math.sin(a) * .7, 1, { s: .5, vx: Math.cos(a) * 15, vz: Math.sin(a) * 15, sp: 2, up: 1.6, a: .62, life: 2.6, gs: 3.4, spread: .2, c: [.74, .58, .46] }); } puffDust(0, g + .3, 0, 22, { s: .7, sp: 3.4, up: 12, a: .5, life: 2.8, gs: 2.6, spread: .7, c: [.86, .64, .48] });
    { const R = rng(38), g = HERO.y; hop.filter(b => { const p = b.rb.translation(); return p.y > g + 48 || Math.hypot(p.x, p.z) > 15; }).slice(0, 52).forEach((b, i) => { const x = R.r(-9, 2.5), z = R.r(-15, -1.2), h = i < 34 ? 5 + R() * 11 : 14 + R() * 26; setPV(b, x, groundH(x, z) + h, z, R.r(-1, 1), -19, R.r(-1, 1)); b.rel = true; }); } { const R = rng(37); for (const b of phys.bodies) if (b.d.grp === 2) { const a = R() * TAU, v = R.r(3, 10); setPV(b, Math.cos(a) * .8, g + .6 + R(), Math.sin(a) * .8, Math.cos(a) * v, R.r(4, 11), Math.sin(a) * v); } }
    spark(0, g + .16, 0, 120, { sp: 15, up: 8, life: .8, w: .009 }); spark(0, g + .16, 0, 60, { sp: 6, up: 13, life: 1.1, w: .006 }); for (const s of fx.sparks) if (s.life > 0) s.p.addScaledVector(s.v, .02); }
  if (t > IMPACT && t < 40) for (const b of hop) { if (b.hid) continue; const p = b.rb.translation(); if (Math.hypot(p.x - CAMHIT.x, p.z - CAMHIT.z) < 2.3 + b.rad * .6 && p.y < HERO.y + 9 && t < 37.9) { const a = Math.atan2(p.z - CAMHIT.z, p.x - CAMHIT.x), m = b.rb.mass() * 1.6; b.rb.applyImpulse({ x: Math.cos(a) * m, y: 0, z: Math.sin(a) * m }, true); } }
  if (once('stage', 39.95)) stageHero();
  if (t > 45 && t < 49.75) magnetPull(t);
  if (t > 44.55 && t < 52.2) clearView(t, once('cv1', 44.6) || once('cv2', 46.75) || once('cv3', 48.62));
  if (once('clear', 40.75)) { clearStage(); fence(true); }
  if (once('rest', 42.3) || once('rest2', 43.6) || once('rest3', 45.4)) for (const b of phys.bodies) { if (b.d.grp > 1 || b.hid || b === phys.beam) continue; const v = b.rb.linvel(); if (Math.hypot(v.x, v.y, v.z) < .9) b.rb.setBodyType(RAPIER.RigidBodyType.Fixed, false); } // 자리 잡은 고철은 조작이 시작될 때까지 재워 둔다
  if (once('wheelFree', 48.35)) { sfx.scrape(); phys.beam.rb.setBodyType(RAPIER.RigidBodyType.Dynamic, true); phys.beam && phys.beam.rb.applyImpulse({ x: phys.beam.rb.mass() * .8, y: phys.beam.rb.mass() * 2.4, z: -phys.beam.rb.mass() * 1.2 }, true); const p = phys.wheel.rb.translation(), q = phys.wheel.rb.rotation(); cine.w0 = v3(p.x, p.y, p.z); cine.wq0 = new Q4(q.x, q.y, q.z, q.w); hide(phys.wheel, true); puffDust(p.x, p.y, p.z, 7, { s: .25, sp: 1.6, up: .8, a: .4, gs: .7, spread: .2 }); }
  if (once('snap', SNAP)) { sfx.snap(); cine.shake = .05; const a = attachRoot(); spark(a.x, a.y + .2, a.z, 60, { sp: 5.5, up: 2.5, c: [1.4, 3.6, 6], life: .55, w: .006 }); spark(a.x, a.y + .2, a.z, 24, { sp: 4, up: 2, life: .8, w: .006 }); puffDust(a.x, a.y - .1, a.z, 12, { s: .3, sp: 2.4, up: .7, a: .4, gs: 1, spread: .3 }); }
  if (t > SNAP && t < END) for (const b of phys.bodies) if (b.d.grp === 2) { const p = b.rb.translation(), x = p.x - rob.P.x, z = p.z - rob.P.z, d = Math.hypot(x, z) + .01, q = Math.hypot(p.x - C0.x, p.z - C0.z) + .01, m = b.rb.mass(); if (t < SNAP + .05) { b.rb.setLinearDamping(.5); b.rb.applyImpulse({ x: x / d * m * 1.4, y: m * .9, z: z / d * m * 1.4 }, true); } else if (d < 1.05) b.rb.applyImpulse({ x: x / d * m * .14, y: 0, z: z / d * m * .14 }, true); else if (q < .8) b.rb.applyImpulse({ x: (p.x - C0.x) / q * m * .12, y: 0, z: (p.z - C0.z) / q * m * .12 }, true); }
  if (once('spin1', 51.25)) { sfx.servo(.5); const a = attachRoot(); puffDust(a.x + .2, HERO.y + .1, a.z, 6, { s: .16, sp: 1.2, up: .6, a: .32, gs: .6, spread: .1 }); }
  if (once('rise', 52.3)) sfx.servo(1.2);
  if (once('stand', 53.55)) sfx.clunk(.5);
  if (once('hop', 54.42)) { sfx.clunk(.35); puffDust(rob.P.x, HERO.y + .05, rob.P.z, 8, { s: .18, sp: 1.5, up: .4, a: .34, gs: .7, spread: .15 }); }
  if (once('wake1', 41.05)) sfx.flicker(.35); if (once('wake2', 41.55)) sfx.flicker(.6); if (once('wake3', 42.2)) sfx.wake();
  if (once('jolt', 42.64)) { puffDust(C0.x, HERO.y + .05, C0.z, 16, { s: .16, sp: 2.4, up: .5, a: .4, life: 1.6, gs: .9, spread: .3, c: [.8, .55, .34] }); for (const b of phys.bodies) if (b.d.grp === 2) { const p = b.rb.translation(), a = Math.atan2(p.z, p.x), m = b.rb.mass(); b.rb.applyImpulse({ x: Math.cos(a) * m * .5, y: m * 1.9, z: Math.sin(a) * m * .5 }, true); } }
  if (once('rock1', 44.72) || once('rock2', 45.15)) sfx.clunk(.22);
  if (once('mag', 46.35)) sfx.magnet(3.3);
  if (once('titleS', 56.75)) sfx.title();
  if (once('wave', 57.12)) { sfx.magnet(1.4); sfx.wake(); }
  if (t > 57.3 && t < 58.7) for (const b of title.bars) if (!b.rung && t >= b.at) { b.rung = true; sfx.clank(.1, .8); }
  if (once('titleLock', 58.5)) { sfx.snap(); cine.shake = .03; for (const b of title.bars) b.rung = false; }
}
const CAMHIT = v3(1.9, 0, 3), SNAP = 49.72;
const C0 = v3(), W0 = v3(), LIE = 1.42, YAW4 = .38;
const WQ0 = new Q4().setFromEuler(new E3(.4, .72, -.42, 'YZX'));
const attachRoot = () => { const L = LEG + .02, s = Math.sin(LIE) * L; return v3(C0.x + s * Math.cos(YAW4), C0.y - Math.cos(LIE) * L - WR, C0.z - s * Math.sin(YAW4)); }; // 누운 자세에서 바퀴 축 자리
function stageHero() { // 암전 중: 주인공 주변을 손으로 배치
  const g = HERO.y; C0.set(0, groundH(0, 0) + .4, 0); W0.set(2.55, groundH(2.55, -.55) + .43, -.55); phys.core.setEnabled(false);
  const R = rng(40); cine.set = new Set(); cine.away = 0;
  for (const b of phys.bodies) { if (b.d.grp > 1) continue; const p = b.rb.translation(); if (p.y > g + 40 || p.y < -20 || Math.hypot(p.x, p.z) < 13 + b.rad || (Math.abs(p.x) < 9 && p.z < 0 && p.z > -34)) sendAway(b, R); b.rb.setLinearDamping(.12); }
  const put = (type, used, x, z, y, e, s) => { const b = phys.bodies.filter(b => b.d.type === type && b.d.grp === 0 && !used.has(b)).sort((a, b) => Math.abs(a.s - s) - Math.abs(b.s - s))[0]; used.add(b); setPV(b, x, groundH(x, z) + y, z); b.rb.setRotation(new Q4().setFromEuler(new E3(...e, 'YXZ')), true); b.rb.setAngvel({ x: 0, y: 0, z: 0 }, true); return b; };
  const u = new Set();
  phys.beam = put(2, u, 3.45, -1.32, .62, [-.34, -.81, .1], .8); phys.beam.rb.setBodyType(RAPIER.RigidBodyType.Fixed, true); put(4, u, 5.2, -3.6, .8, [0, .4, 0], 1); put(5, u, -3.6, -3.1, .7, [0, .6, 0], .9); put(10, u, -5.2, -1.2, .5, [.35, .9, .1], 1.1); put(1, u, -2.3, -4.1, .8, [.25, .4, .1], .8); put(14, u, 6.6, -1.4, .7, [.2, -.8, .3], .9); put(13, u, 7.2, -4.4, 1, [.1, 1.2, .2], 1); put(8, u, -6.4, -4, .7, [.2, .3, 1.3], 1.1); put(16, u, -7.2, .6, .9, [0, 0, .1], .9);
  u.forEach(b => cine.set.add(b));
  let i = 0; for (const b of phys.bodies) if (b.d.grp === 2) { const a = R() * TAU, d = R.r(.75, 1.9), x = 1.35 + Math.cos(a) * d, z = .1 + Math.sin(a) * d; setPV(b, x, groundH(x, z) + .3 + (i++ % 3) * .2, Math.hypot(x, z) < .8 ? z + 1.1 : z); b.rb.setLinearDamping(.4); b.rb.setAngularDamping(1); }
  phys.wheel.rb.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); phys.wheel.rb.setTranslation({ x: W0.x, y: W0.y, z: W0.z }, true); phys.wheel.rb.setRotation(WQ0, true); hide(phys.wheel, false);
}
function sendAway(b, R) { const s = R.sgn(), a = R.r(-.95, .02), d = R.r(15, 38) + b.rad, x = s * Math.cos(a) * d, z = Math.sin(a) * d - 2; setPV(b, x, groundH(x, z) + b.rad * .8 + (cine.away++ % 3) * .9, z); }
function fence(on) { // 연출 중에는 굴러드는 고철을 막는 보이지 않는 울타리
  if (phys.fence) { phys.world.removeRigidBody(phys.fence); phys.fence = null; } if (!on) return; phys.fence = phys.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, HERO.y, 0)); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; phys.world.createCollider(RAPIER.ColliderDesc.cuboid(1.8, 6, .4).setTranslation(Math.sin(a) * 9.2, 3, Math.cos(a) * 9.2).setRotation(new Q4().setFromAxisAngle(upY, a)), phys.fence); } }
function clearStage() { const R = rng(41); for (const b of phys.bodies) { if (b.d.grp > 1 || cine.set.has(b)) continue; const p = b.rb.translation(); if (Math.hypot(p.x, p.z) < 10.5 + b.rad || (Math.abs(p.x) < 6 + b.rad && p.z < 0 && p.z > -30)) sendAway(b, R); } }
// 카메라와 T BO 사이를 가리는 작은 부품을 치운다(컷이 바뀌는 순간엔 옮기고, 도중엔 옆으로 민다)
const VIEWS = [[44.6, 1.05, .58, 3.25], [46.75, 3.35, .58, 1.05], [48.62, 1.2, .64, 3.1], [50.6, 1.38, .69, 2.55]];
function clearView(t, cut) {
  let k = 0; while (k < 3 && t >= VIEWS[k + 1][0] - .02) k++; const V = VIEWS[k], cx = C0.x + V[1], cy = HERO.y + V[2], cz = C0.z + V[3], dx = C0.x - cx, dy = C0.y - cy, dz = C0.z - cz, L = Math.hypot(dx, dy, dz);
  for (const b of phys.bodies) { if (b.d.grp !== 2) continue; const p = b.rb.translation(), x = p.x - cx, y = p.y - cy, z = p.z - cz, al = clamp((x * dx + y * dy + z * dz) / L, -1.2, L * .78), ex = x - dx / L * al, ez = z - dz / L * al, e = Math.hypot(ex, ez) + .001, need = b.rad + lerp(.95, .42, clamp(al / L)); if (e > need) continue;
    if (cut) { const s = ex * -dz + ez * dx > 0 ? 1 : -1, qx = p.x - dz / L * s * (need - e + .3), qz = p.z + dx / L * s * (need - e + .3); setPV(b, qx, groundH(qx, qz) + b.rad * .6, qz); }
    else { const m = b.rb.mass() * (t > SNAP ? .5 : .12); b.rb.applyImpulse({ x: ex / e * m, y: 0, z: ez / e * m }, true); } }
}
// 자석의 실제 힘: 주변 조각은 끌려오고, 바퀴는 버티다가 떨린다
function magnetPull(t) {
  const on = rob.P.mag; if (on < .05) return; rob.body.updateMatrixWorld(true); const c = _b.setFromMatrixPosition(rob.magTip.matrixWorld);
  for (const b of phys.bodies) { if (b.d.grp !== 2) continue; const p = b.rb.translation(), dx = c.x - p.x, dy = c.y - p.y, dz = c.z - p.z, d = Math.hypot(dx, dy, dz) + .05; if (d > 3.4) continue; const m = b.rb.mass(), f = on * Math.min(26, 13 / (d * d + .25)) / 60 * m; b.rb.applyImpulse({ x: dx / d * f, y: (dy / d + .16) * f, z: dz / d * f }, true); if (d < .4) b.rb.setLinearDamping(6); }
  if (!phys.wheel.hid) { const j = kf(t, [[46.7, 0], [47.4, .35], [48.3, 1]]) * on, rb = phys.wheel.rb; rb.setNextKinematicTranslation({ x: W0.x - j * .07 + Math.sin(t * 47) * .012 * j, y: W0.y + Math.abs(Math.sin(t * 39)) * .025 * j, z: W0.z + j * .03 }); rb.setNextKinematicRotation(_q2.setFromEuler(_e.set(Math.sin(t * 53) * .03 * j, Math.sin(t * 41) * .03 * j + j * .05, j * .08)).multiply(WQ0)); }
}

// ───── 로봇 연기 ─────
const blink = (t, L) => { let v = 1; for (const b of L) { const d = Math.abs(t - b); if (d < .11) v = Math.min(v, d / .11); } return v; };
const wob = (t, a, f, p = 0) => Math.sin(t * f + p) * a;
function actRobot(t) {
  const P = rob.P; Object.assign(P, newPose()); const g = HERO.y;
  if (t < 39.95) { P.y = -80; P.eye = 0; return; }
  if (t < SNAP) { // 바퀴 없는 코어
    P.on = 0; P.x = C0.x; P.y = C0.y; P.z = C0.z; P.yaw = YAW4 + kf(t, [[43.2, .12], [45.8, .12], [46.15, .5], [46.74, .66], [46.75, 1.2, 'l'], [48.36, 1.22], [48.62, .95], [49.2, .72], [49.7, .55]]); P.bYaw = kf(t, [[43.1, 0], [43.28, -.24, 'o'], [43.42, -.24], [43.6, .26, 'o'], [43.74, .24], [43.95, 0]]); P.wet = kf(t, [[43.75, 0], [44, 1], [45.6, 1], [45.95, 0], [46.1, .7], [46.9, .3], [47.3, 0]]);
    P.eye = kf(t, [[41, 0], [41.05, .5, 'l'], [41.12, .05, 'l'], [41.2, .02], [41.55, .02], [41.6, .9, 'l'], [41.72, .1, 'l'], [41.8, .55, 'l'], [41.95, .04, 'l'], [42.2, .04], [42.6, .04], [42.66, 1.5, 'l'], [43.1, 1]]);
    P.lidU = kf(t, [[40, .2], [42.6, .1], [42.75, .34], [42.95, .28], [43.12, 1, 'o3'], [43.74, .98], [43.98, .84], [45.3, .84], [45.62, .6], [45.95, 1, 'o3'], [46.9, .9], [47.5, .68], [48.3, .54], [48.42, 1, 'o3'], [49.5, 1], [49.68, .1, 'i']]) * blink(t, [42.98, 43.46, 46.45]);
    P.lidL = kf(t, [[40, .3], [42.7, .4], [43.1, 1], [43.8, 1], [44, .9], [45.3, .88], [45.95, 1], [46.9, .9], [47.5, .66], [48.3, .52], [48.42, 1], [49.5, 1], [49.68, .1, 'i']]);
    P.lidT = kf(t, [[40, .1], [43.7, .05], [43.98, .34], [45.62, .36], [45.95, 0], [47, -.1], [48.3, -.28], [48.45, 0]]);
    P.iris = kf(t, [[42.6, 1.3], [43.12, .72, 'o3'], [43.7, .85], [44, 1.28], [45.6, 1.25], [45.86, .66, 'o3'], [46.2, 1.4, 'b'], [47, 1], [48.3, .8], [48.5, 1.4, 'b'], [49.6, 1.1]]);
    P.eyeX = kf(t, [[43.12, 0], [43.24, -.85, 'o3'], [43.42, -.85], [43.55, .85, 'o3'], [43.74, .8], [43.92, .05, 'o'], [45.4, -.1], [45.62, -.1], [45.78, .95, 'o3'], [46.1, .7], [46.4, .1]]);
    P.eyeY = kf(t, [[43.12, 0], [43.24, .2, 'o3'], [43.74, .25], [43.94, -.7, 'o'], [45.55, -.75], [45.78, 0, 'o3'], [46.4, .02]]);
    P.bRoll = kf(t, [[40, .34], [42.6, .34], [43.12, .1, 'b'], [43.75, .08], [44.05, .2], [44.62, .2], [44.8, -.2, 'o'], [45, .2], [45.2, -.16], [45.45, .16], [45.9, .06, 'b'], [46.6, .1], [49.6, .05]]) + (t > 42.3 && t < 43 ? wob(t, .02, 60) : 0);
    P.bPitch = kf(t, [[40, .22], [42.6, .24], [43.12, -.08, 'b'], [43.74, -.04], [44, .2], [44.6, .18], [45.5, .24], [45.85, -.06, 'b'], [46.4, .02], [47.2, .12], [48.3, .2], [48.42, -.12, 'o'], [49.6, 0]]);
    const strain = kf(t, [[46.9, 0], [47.6, .5], [48.32, 1], [48.38, 0, 'l']]); P.bRoll += strain * (Math.sin(t * 71) * .018 + Math.sin(t * 43) * .014); P.bPitch += strain * Math.sin(t * 57) * .016; P.x += strain * .07 * Math.sin(YAW4 + .6) + strain * Math.sin(t * 63) * .006; P.bY = strain * Math.abs(Math.sin(t * 31)) * .012;
    P.earL = kf(t, [[40, -.95], [42.62, -.95], [43.1, .75, 'b'], [43.74, .5], [44.05, -.8], [45.5, -.95], [45.85, 1, 'b'], [47, .5], [48.3, -.5], [48.45, .9, 'b'], [49.6, .3]]); P.earR = kf(t, [[40, -1], [42.85, -1], [43.3, .5, 'b'], [43.8, .35], [44.2, -.9], [45.5, -1], [45.9, .85, 'b'], [47, .4], [48.3, -.6], [48.45, .9, 'b'], [49.6, .3]]);
    { const h = kf(t, [[44.7, 0], [44.8, .12, 'o'], [44.92, 0, 'i'], [45.12, 0], [45.22, .09, 'o'], [45.33, 0, 'i'], [45.82, 0], [45.92, .06, 'o'], [46.02, 0, 'i']]); P.bY += h; P.sq = kf(t, [[42.6, 0], [42.72, -.1], [43.1, .07, 'b'], [43.3, 0], [44.6, 0], [44.7, -.12], [44.8, .1, 'o'], [44.95, -.13, 'i'], [45.12, -.05], [45.22, .08, 'o'], [45.36, -.14, 'i'], [45.6, 0], [45.8, -.08], [45.92, .1, 'o'], [46.06, 0], [47.2, 0], [48.3, -.09], [48.42, .1, 'o'], [48.6, 0], [49.6, 0], [49.7, -.08]]); }
    P.arm = kf(t, [[46, 0], [46.7, .75, 'b'], [47.4, .85], [48.3, 1], [49.2, .8], [49.68, .25]]); P.mag = kf(t, [[46.35, 0], [46.6, 1, 'o'], [46.7, .55], [47.2, .8], [48.3, 1.15], [49.6, 1], [49.75, 0]]);
    if (t > 45.95) { rob.body.position.set(P.x, P.y, P.z); rob.body.quaternion.setFromEuler(_e.set(P.bPitch, P.yaw, P.bRoll, 'YXZ')); aimArm(P, cine.wNow || _p.set(W0.x, W0.y + .1, W0.z)); if (t > 46.3) { const k = sstep(46.2, 46.5, t), ex = P.eyeX, ey = P.eyeY; aimEye(P, cine.wNow || _p.set(W0.x, W0.y + .1, W0.z)); P.eyeX = lerp(ex, P.eyeX, k); P.eyeY = lerp(ey, P.eyeY, k); } }
    // 바퀴 비행
    if (cine.w0 && t >= 48.35) { const u = clamp((t - 48.35) / (SNAP - 48.35)), A = attachRoot(); A.y += WR; const e = u < .3 ? u * .35 : .105 + (1 - .105) * ((u - .3) / .7) ** 2.4; P.wq = _q2.copy(cine.wq0); const qf = new Q4().setFromEuler(new E3(0, YAW4, LIE, 'YXZ')), roll = new Q4().setFromAxisAngle(v3(.3, .1, 1).normalize(), -(1 - u) * u * 9); P.wq = new Q4().slerpQuaternions(cine.wq0, qf, sstep(.15, 1, u)).premultiply(roll); P.wx = lerp(cine.w0.x, A.x, e); P.wy = lerp(cine.w0.y, A.y, e) + Math.abs(Math.sin(Math.min(1, u * 1.02) * PI * 2)) * .42 * (1 - u * .5); P.wz = lerp(cine.w0.z, A.z, e) + Math.sin(u * PI) * .35; cine.wNow = (cine.wNow || v3()).set(P.wx, P.wy, P.wz); } else cine.wNow = null;
    return;
  }
  // 결합 이후
  const A = attachRoot(); P.on = 1;
  const rise = kf(t, [[SNAP, 0], [52.25, 0], [52.55, -.06], [53.25, 1.12, 'io'], [53.55, .95], [53.85, 1.02], [54.1, 1]]);
  P.leanR = LIE * (1 - rise) + kf(t, [[53.2, 0], [53.5, .13], [53.8, -.09], [54.05, .04], [54.3, 0]]);
  P.y = lerp(A.y, groundH(A.x, A.z), sstep(0, 1, rise)); P.x = A.x; P.z = A.z;
  P.yaw = YAW4 + kf(t, [[53.9, 0], [54.95, 0], [55.75, PI - YAW4 - .0]]);
  const go = kf(t, [[55.3, 0], [56.9, 1]]); const zEnd = -4.6; P.x = lerp(A.x, .2, go); P.z = lerp(A.z, zEnd, go); if (go > 0) P.y = groundH(P.x, P.z);
  P.spin = kf(t, [[51.2, 0], [51.45, 1.6, 'o'], [51.6, 1.3], [51.9, 6, 'io'], [52.3, 6], [53.3, 9], [54.1, 9.2]]) + go * Math.abs(zEnd - A.z) / WR;
  P.leanP = kf(t, [[53.2, 0], [53.45, .14], [53.75, -.12], [54.05, .05], [54.25, 0], [55.3, 0], [55.7, .13], [56.4, .08], [56.95, -.1], [57.4, .02], [58.2, 0]]);
  P.bY = kf(t, [[SNAP, 0], [SNAP + .12, .1, 'o'], [SNAP + .3, 0, 'i'], [52.3, 0], [52.55, -.05], [53.3, .05], [53.6, 0], [54.15, 0], [54.25, -.09], [54.38, .06, 'o'], [54.52, -.05], [54.7, .015], [54.85, 0]]);
  const hop = kf(t, [[54.24, 0], [54.35, .16, 'o'], [54.46, 0, 'i'], [54.6, 0], [54.7, .1, 'o'], [54.8, 0, 'i'], [58.86, 0], [58.98, .17, 'o'], [59.1, 0, 'i']]); P.y += hop;
  P.joy = kf(t, [[54.12, 0], [54.3, 1, 'o3'], [54.95, 1], [55.1, 0, 'o'], [58.6, 0], [58.85, 1, 'o3'], [59.5, 1], [59.7, 0]]); P.blush = kf(t, [[54.1, 0], [54.4, .9], [55.1, .5], [55.4, 0], [58.6, 0], [58.9, 1], [59.6, 0]]);
  P.sq = kf(t, [[52.3, 0], [52.5, -.12], [53, .12, 'o'], [53.4, -.04], [53.7, 0], [54.12, 0], [54.22, -.13], [54.33, .1, 'o'], [54.47, -.14, 'i'], [54.58, 0], [54.8, 0], [54.85, -.08], [54.98, 0], [58.7, 0], [58.84, -.12], [58.96, .1, 'o'], [59.12, -.12, 'i'], [59.3, 0]]);
  P.bRoll = kf(t, [[SNAP, -1.37], [SNAP + .1, -1.7, 'o'], [50.1, -1.14], [50.4, -1.22], [51, -1.12], [52.2, -1.15], [53.3, -.06], [53.55, .1], [53.8, -.1], [54.1, 0], [54.3, 0], [56.9, 0], [58.4, 0], [58.8, .16], [59.4, .14], [59.9, 0]]);
  P.bPitch = kf(t, [[SNAP, -.05], [50.6, 0], [50.95, .2], [52.2, .15], [52.8, -.1], [53.7, .3], [54.1, .3], [54.3, -.12], [54.9, 0], [55.6, 0], [56.6, .02], [57.1, -.3, 'b'], [58.3, -.26], [58.7, .06], [59.45, .08], [59.9, .0]]);
  P.bYaw = kf(t, [[SNAP, .1], [50.7, .1], [51, -.3], [52, -.3], [52.8, 0], [54.3, 0], [54.62, .3], [54.95, -.1], [55.2, .3], [55.9, 0], [57, 0], [58.3, 0], [58.75, 2.62, 'io'], [59.45, 2.62], [59.92, 0, 'io']]);
  P.lidU = kf(t, [[SNAP, .05], [50.25, .05], [50.4, .84, 'o'], [50.7, .86], [50.95, 1, 'o3'], [51.9, .95], [52.4, .55], [53.2, .7], [53.5, 1], [54, .85], [54.3, .62], [54.9, .62], [55.2, 1], [57.4, .95], [58.4, .78], [60, .85]]) * blink(t, [50.75, 53.95, 55.1, 57.0, 59.3]);
  P.lidL = kf(t, [[SNAP, .05], [50.25, .05], [50.4, .8], [50.95, 1], [52.4, .6], [53.5, 1], [54.1, .7], [54.35, .28], [54.9, .3], [55.2, .9], [60, .85]]);
  P.lidT = kf(t, [[SNAP, 0], [50.4, .22], [50.95, 0], [52.4, -.25], [53.3, -.2], [53.5, .05], [54.9, 0], [57, .1], [58, .26], [59.2, .08], [60, 0]]);
  P.iris = kf(t, [[SNAP, .8], [50.9, .9], [51.05, 1.45, 'b'], [52.3, 1], [53.5, 1.2], [54.3, 1.45], [55, 1.1], [60, 1.05]]);
  P.eyeX = kf(t, [[50.4, 0], [50.55, -.5, 'o3'], [50.8, .8, 'o3'], [52, .8], [52.4, 0], [53.5, 0], [54.9, 0], [55.05, .7, 'o3'], [55.6, .2], [56, 0]]); P.eyeY = kf(t, [[50.5, 0], [50.95, -.9, 'o'], [52, -.85], [52.5, .3], [53.55, 0], [53.75, -.95, 'o'], [54.12, -.95], [54.25, .3, 'o'], [55, .15], [57, .7], [58.2, .8], [59, -.1], [60, 0]]);
  P.earL = kf(t, [[SNAP, -.7], [50.3, -.8], [50.9, .3, 'b'], [51.3, 1, 'b'], [52.3, .2], [53.2, -.4], [53.5, -.6], [53.9, .4], [54.3, 1, 'b'], [54.95, .7], [55.15, 1, 'b'], [56.5, .1], [57.4, .5], [58.4, -.45], [59.5, .55]]);
  P.earR = kf(t, [[SNAP, -.7], [50.3, -.8], [51.05, .9, 'b'], [52.3, .2], [53.2, -.5], [53.5, -.4], [53.9, .3], [54.35, 1, 'b'], [54.95, .7], [55.2, .95, 'b'], [56.5, .1], [57.45, .45], [58.5, -.5], [59.6, .5]]);
  P.arm = kf(t, [[SNAP, .25], [50.3, .1], [52.3, .1], [52.8, .75], [53.35, 1], [53.7, .8], [54.2, .35], [54.45, .7], [55.1, .15], [56, 0], [56.6, 0], [57.05, 1, 'b'], [58.45, 1], [58.8, .1]]); P.aYaw = kf(t, [[52, 1.2], [53.3, 1.45], [53.6, 1.1], [54, 1.4], [54.4, .4], [56.6, .4], [57, .1]]); P.aPitch = kf(t, [[52, .9], [52.7, .7], [53.3, -.3], [53.55, .25], [53.8, -.15], [54.3, -.8], [54.8, .2], [56.6, .2], [57.05, -1.2, 'b'], [58.45, -1.15], [58.8, .2]]); P.mag = kf(t, [[SNAP, .0], [54.3, 0], [54.4, .5], [54.8, 0], [56.95, 0], [57.15, 1, 'o'], [58.3, 1], [58.55, 0]]);
  P.bY += wob(t, .006, 2.4) * sstep(54.8, 55.5, t);
  P.lidU = lerp(P.lidU, 1, Math.min(1, P.joy * 1.6)); P.lidL = lerp(P.lidL, 1, Math.min(1, P.joy * 1.6)); P.eyeX *= 1 - P.joy; P.eyeY *= 1 - P.joy;
  P.rim = kf(t, [[SNAP + .02, 0], [SNAP + .06, 3, 'l'], [SNAP + .16, .4, 'l'], [SNAP + .3, 2.2, 'l'], [50.6, 1]]);
  P.eye = kf(t, [[SNAP, 1], [SNAP + .05, .25, 'l'], [SNAP + .2, 1.3], [50.4, 1]]);
}

// ───── 카메라와 화면 ─────
const PLAY0 = { yaw: PI, pitch: .0, dist: 6, fov: 50 };
const camPlayTarget = (yaw, pitch, dist, P, o) => { const cp = Math.cos(pitch); o.l.set(P.x, P.y + 2.2, P.z); o.p.set(P.x - Math.sin(yaw) * cp * dist + Math.cos(yaw) * -.0, P.y + 2.2 + Math.sin(pitch) * dist, P.z - Math.cos(yaw) * cp * dist); };
const CP = v3(), CQ = v3();
function fallCam(t, core, o) { path(t, [[20, [5.2, -11.5, 6.4]], [21.7, [4, -6.2, 5]], [23.2, [2.7, -2.2, 3.7]], [24.4, [1.9, -.6, 2.95]], [25.6, [1.5, .4, 2.5]], [27.4, [.2, -.75, 2.25]], [29.2, [-.9, -.5, 2.4]], [30.6, [-1.3, 1.1, 2.5]], [32, [.2, 3.2, 2.1]], [33.3, [1.5, 2.6, 1.8]], [34.2, [2.5, -.2, 1.5]], [34.9, [1.7, -2.1, 1.35]], [35.6, [.7, -2.3, 1.7]], [36.3, [1.7, .7, 2.1]], [IMPACT, [1.1, 2, 2]]], o).add(core); return o; }
const FC = v3(), FD = v3(), FE = v3();
function shots(t, dt) {
  const c = cine.cam, corePos = phys.core.translation(); cine.wIn = false; c.roll = 0; c.near = .5; c.far = 9000; c.wide = t > 44.6 && t < 53; post.blur = 0; post.speed = 0; post.dof = null; let w = 0, shR = 60, mote = null, heat = 0; post.fade = 1; const foc = CQ;
  cine.shake = damp(cine.shake, 0, 3.2, dt);
  if (t < 12) { // 1 원테이크: 구름을 뚫고 → 편대와 함께 → 꽃잎 옆을 돌아 → 밑동으로
    path(t, [[0, [330, 512, 2700]], [1.6, [290, 524, 2470]], [3, [235, 566, 2250]], [4.5, [270, 660, 2000]], [6.2, [640, 900, 1560]], [7.8, [930, 1150, 980]], [9.3, [850, 1080, 640]], [10.3, [620, 960, 610]], [11.2, [380, 880, 480]], [12, [210, 808, 330]]], c.p); path(t, [[0, [180, 590, 1500]], [2.4, [90, 700, 900]], [4.4, [0, 1030, 0]], [6.2, [0, 1112, 0]], [7.8, [110, 1172, 0]], [9.4, [100, 1124, 0]], [10.8, [30, 960, 0]], [12, [0, 806, 0]]], c.l); c.fov = kf(t, [[0, 58], [4, 48], [6, 45], [8, 53], [10, 51], [12, 42]]); c.roll = kf(t, [[0, .09], [3.6, 0], [6.6, -.1], [9, -.06], [10.4, .05], [12, 0]]); c.near = 3; foc.set(0, 1080, 0); shR = 900; cine.shake = Math.max(cine.shake, kf(t, [[0, .03], [2.6, .012], [2.8, .022], [3.4, .008], [5, 0]]));
    post.fade = sstep(0, 1.1, t); mote = [90, .028, 0, v3(5, 1, 9), [1, 1, 1], .5 * sstep(1.6, 2.4, t)];
  } else if (t < 13.4) { // 2A 잠금이 풀리는 테두리
    path(t, [[12, [20.5, 751.6, 11]], [13.4, [19.2, 752.4, 12.6]]], c.p); path(t, [[12, [8, 759.6, -8]], [13.4, [7, 759.2, -5]]], c.l); c.fov = kf(t, [[12, 46], [13.4, 43]]); c.roll = kf(t, [[12, -.14], [13.4, -.1]]); foc.set(0, 756, 0); shR = 30; cine.shake = Math.max(cine.shake, kf(t, [[12.7, 0], [12.85, .05], [13.4, .02]]));
  } else if (t < 16.1) { // 2A' 바로 아래에서 올려다본다: 조리개처럼 열리는 문
    path(t, [[13.4, [8.5, 719, 6.5]], [15, [5.2, 722.5, 4]], [16.1, [3.4, 721, 2.8]]], c.p); c.l.set(0, 760, 0); c.fov = kf(t, [[13.4, 50], [15.2, 46], [16.1, 54]]); c.roll = kf(t, [[13.4, .5], [16.1, -.12]]); foc.set(0, 756, 0); shR = 30; cine.shake = Math.max(cine.shake, kf(t, [[12.7, 0], [12.85, .035], [13.5, .008], [15, .02], [16, .03]]));
  } else if (t < 20) { // 2B 옆에서 본 폭포
    path(t, [[16.1, [41.3, 723, 20.2]], [18, [39.5, 712, 22]], [20, [36, 694, 23.5]]], c.p); path(t, [[16.1, [0, 746, 0]], [18, [0, 734, 0]], [20, [0, 712, 0]]], c.l); c.fov = kf(t, [[16.1, 54], [20, 56]]); c.roll = kf(t, [[16.1, .04], [20, -.05]]); foc.set(0, 740, 0); shR = 36; cine.shake = Math.max(cine.shake, .008);
  } else if (t < IMPACT) { // 2C → 3 낙하
    CP.set(corePos.x, corePos.y, corePos.z); fallCam(t, CP, c.p);
    const lk = path(t, [[20, [0, 3, 0]], [22, [0, 1.4, 0]], [23.6, [0, .3, 0]], [25.6, [0, .1, 0]], [27.4, [.2, .62, -.3]], [29.2, [.1, .3, 0]], [30.6, [0, -.5, -.3]], [32.2, [-.2, -1, -.8]], [33.4, [-.1, -.7, -.5]], [34.4, [0, .1, 0]], [35.6, [0, .35, 0]], [36.3, [0, 0, 0]], [IMPACT, [0, -.5, 0]]], v3()); c.l.copy(CP).add(lk);
    c.fov = kf(t, [[20, 66], [23, 58], [25.6, 50], [28, 49], [30.6, 54], [33, 66], [33.7, 64], [35.1, 49, 'io'], [35.85, 47], [IMPACT, 78, 'i']]); c.roll = kf(t, [[20, -.35], [24, .2], [27, -.18], [30, .16], [33, -.24], [36.9, .12]]); c.near = .25; foc.copy(CP); shR = 26; post.speed = kf(t, [[22, 0], [25, .28], [30.6, .28], [33, .5], [IMPACT, .8]]); cine.shake = Math.max(cine.shake, kf(t, [[22, .004], [25, .014], [31, .016], [36, .034]]));
    w = 1 - sstep(405, 560, c.p.y); cine.wIn = true; if (t > 24) post.dof = [c.p.distanceTo(CP) - .3, .9 * sstep(24, 25.4, t), .0065]; mote = w < .5 ? [30, .007, 1.6, v3(0, 52, 0), [.9, .95, 1], .4] : [22, .0065, 2.2, v3(3, 58, 2), [.45, .8, .92], .85];
  } else if (t < 37.95) { // 카메라 자신도 쓰레기 산에 처박힌다
    w = 1; const g = HERO.y, a = t - HIT, k = sstep(-.05, .5, a); CP.set(corePos.x, corePos.y, corePos.z);
    CAMHIT.y = g + .4; c.p.set(CAMHIT.x + k * .25, g + .42 + k * .1, CAMHIT.z + k * .3); c.l.set(lerp(.1, CP.x, .7), a < 0 ? lerp(g + 2.4, g + .7, sstep(-.26, 0, a)) : lerp(g + .7, CP.y + .1, .75), lerp(0, CP.z, .7)); c.roll = a < 0 ? .1 : lerp(-.13, -.05, sstep(0, .5, a)); c.fov = a < 0 ? 58 : kf(a, [[0, 58], [.12, 47, 'o'], [.7, 44]]); c.near = .08; foc.set(0, g, 0); shR = 14; cine.shake = Math.max(cine.shake, .012);
    heat = a < 0 ? 8 : 14 + 150 * Math.exp(-a * 9); post.flash = a < 0 ? 0 : .42 * Math.exp(-a * 26); post.speed = a < 0 ? .5 : .9 * Math.exp(-a * 9); post.dof = [c.p.distanceTo(CP), 1.1, .008]; mote = [12, .01, 0, v3(.4, .5, .2), [.6, .7, .7], .4];
  } else if (t < 39.95) { // 무너져 내리는 산
    w = 1; const g = HERO.y; path(t, [[37.95, [-19, g + 3.5, -24]], [39.95, [-15.5, g + 2.2, -22.5]]], c.p); c.l.set(3, g + 6, 6); c.fov = 52; heat = 150 * kf(t, [[37.95, 1], [39.9, .45]]); foc.set(0, g + 4, 0); shR = 44; cine.shake = Math.max(cine.shake, .02); post.fade = 1 - sstep(39.25, 39.9, t); mote = [40, .03, 0, v3(.6, .3, .3), [.35, .6, .65], .35];
  } else if (t < 44.6) { // 4A 눈을 뜬다
    w = 1; path(t, [[39.95, [1.62, .98, 2.75]], [42, [1.36, .8, 2.3]], [44.6, [.98, .62, 1.74]]], c.p).add(CP.set(C0.x, HERO.y, C0.z)); c.l.set(C0.x + .1, HERO.y + .46, C0.z); c.fov = 34; c.near = .05; c.far = 5000; foc.copy(C0); shR = 9; post.fade = sstep(40.1, 41, t); post.dof = [c.p.distanceTo(CP) - .55, 1, .01]; mote = [6, .006, 0, v3(.05, .05, .02), [.35, .7, .85], .9];
  } else if (t < 46.75) { // 4B 바퀴를 발견
    w = 1; path(t, [[44.6, [.75, .6, 3.35]], [45.6, [1.05, .58, 3.25]], [46.75, [1.7, .56, 3.05]]], c.p).add(CP.set(C0.x, HERO.y, C0.z)); path(t, [[44.6, [.5, .5, 0]], [45.7, [.75, .54, 0]], [46.3, [1.2, .56, -.2]], [46.75, [1.25, .56, -.2]]], c.l).add(CP); if (view.aspect < 1) { const k = kf(t, [[45.6, 0], [46.25, 1]]) * Math.min(1, (1 - view.aspect) / .5); c.l.x -= .16 * k; c.p.x -= .1 * k; c.p.z += 1.15 * k; c.p.y += .1 * k; } c.fov = 41; c.near = .05; foc.copy(C0); shR = 9; post.dof = [lerp(c.p.distanceTo(C0) - .4, c.p.distanceTo(W0), kf(t, [[45.96, 0], [46.12, 1], [46.36, 1], [46.55, 0]])), .85, .008]; mote = [7, .006, 0, v3(.05, .05, .02), [.35, .7, .85], .8];
  } else if (t < 48.62) { // 4C 바퀴 쪽에서 본 안간힘
    w = 1; path(t, [[46.75, [3.55, .62, 1.15]], [48.35, [3.2, .54, .95]], [48.62, [3.1, .54, .9]]], c.p).add(CP.set(C0.x, HERO.y, C0.z)); path(t, [[46.75, [.7, .5, -.5]], [48.35, [.68, .5, -.4]], [48.62, [.5, .55, -.2]]], c.l).add(CP); c.fov = 34; c.near = .05; foc.copy(C0); shR = 9; post.dof = [c.p.distanceTo(C0) - .5, .55, .008]; mote = [7, .006, 0, v3(-.6, .1, .2), [.35, .7, .85], .8]; cine.shake = Math.max(cine.shake, kf(t, [[47, 0], [48.3, .009], [48.4, 0]]));
  } else if (t < 52.2) { // 4D 결합
    w = 1; path(t, [[48.62, [1.1, .7, 4.1]], [49.7, [1.15, .62, 3.4]], [50.5, [1.3, .66, 2.75]], [52.2, [1.45, .72, 2.35]]], c.p).add(CP.set(C0.x, HERO.y, C0.z)); path(t, [[48.62, [1.3, .55, -.2]], [49.7, [.6, .5, 0]], [52.2, [.45, .42, 0]]], c.l).add(CP); c.fov = 40; c.near = .05; foc.copy(C0); shR = 9; post.dof = [c.p.distanceTo(C0) - .35, .9, .008]; if (t > SNAP) post.flash = .34 * Math.exp(-(t - SNAP) * 13); mote = [7, .006, 0, v3(.05, .05, .02), [.35, .7, .85], .8];
  } else if (t < 55.25) { // 5A 일어선다
    w = 1; path(t, [[52.2, [1.85, .34, 3]], [53.5, [1.95, .42, 3.65]], [55.25, [1.55, .62, 3.75]]], c.p).add(CP.set(C0.x, HERO.y, C0.z)); path(t, [[52.2, [.5, .5, 0]], [53.4, [.5, .95, 0]], [55.25, [.45, 1.02, 0]]], c.l).add(CP); c.fov = 42; c.roll = kf(t, [[52.2, .05], [53.5, -.03], [55.25, 0]]); c.near = .05; foc.copy(C0); shR = 11; post.dof = [c.p.distanceTo(rob.body.position), 1, .011]; mote = [10, .008, 0, v3(.1, .05, .05), [.35, .7, .85], .7];
  } else { // 5B 도시를 바라본다 → 조작 시점과 같은 자리
    w = 1; const P = rob.P, k = kf(t, [[55.25, 0], [58.1, 1]]); camPlayTarget(PLAY0.yaw, PLAY0.pitch, PLAY0.dist, P, c); CP.copy(c.p); CQ.copy(c.l); path(t, [[55.25, [2.5, .8, 2.5]], [56.6, [1.8, 1.3, 1.6]], [58.1, [0, 2, 1]]], c.p).add(_p.set(C0.x, HERO.y, C0.z)); c.p.lerp(CP, k); c.l.set(P.x, P.y + 1.5, P.z - 1.5).lerp(CQ, k); c.fov = kf(t, [[55.25, 44], [58.1, PLAY0.fov]]); { const f = 1 - sstep(56, 57.6, t); if (f > .02) post.dof = [c.p.distanceTo(rob.body.position), f, .009]; } c.near = .1; c.far = 7000; foc.set(P.x, P.y, P.z); shR = lerp(12, 22, k); mote = [14, .01, 0, v3(.3, .08, .1), [.35, .7, .85], .6];
  }
  if (t > 39.95 && t < 55.25) { if (t < 48.62 || t > 52.2) { const u = sstep(52.7, 53.5, t); heroFill(lerp(-3.4, -1.9, u), lerp(1.5, .62, u), lerp(-2.6, 2.3, u), lerp(kf(t, [[40, 9], [55.25, 12]]), 8.5, u)); } else heroFill(2.3, 1.4, -2, 13); if (t > 46.75 && t < 48.62) heroFill(3.7, 1.35, .35, 26); } else if (t >= 55.25) heroFill(rob.P.x - 2.6, 2.6, rob.P.z + 3.2, 13); else if (heat) heroFill(-1, heat > 60 ? 3.4 : 1.6, -1.6, heat); else lights.pt.intensity = 0;
  setWorld(w, c.p.y, foc, shR); if (t >= 12 && t < 20) { lights.hemi.groundColor.multiplyScalar(.5); lights.hemi.color.multiplyScalar(.8); scene.environmentIntensity = .28; post.rays = t < 16.1 ? .3 : .12; } if (t >= 13.4 && t < 16.1) { G.uBlue.value = .42; G.uFill.value.multiplyScalar(.45); lights.hemi.groundColor.multiplyScalar(.5); lights.hemi.color.multiplyScalar(.7); scene.environmentIntensity = .15; lights.pt.position.set(0, HATCH_Y - 9, 0); lights.pt.intensity = kf(t, [[13.4, 90], [14.4, 210], [15.6, 460], [16.1, 560]]); post.dof = [HATCH_Y - c.p.y, .8, .006]; } // 문 한가운데로 시선을 모은다
  if (t >= 16.1 && t < 20) { G.uFill.value.multiplyScalar(.5); lights.hemi.groundColor.multiplyScalar(.62); scene.environmentIntensity = .17; } // 양옆 꽃잎을 눌러 폭포가 돋보이게
  if (t >= 20 && t < 25.6) post.rays = lerp(.16, .5, sstep(23, 25.6, t));
  titleSpill(t); updateHatchFX(t); applyMotes(mote); placeCam(c);
}
// 타이틀 불빛이 바닥과 T BO에 번진다: 용접이 진행되며 따뜻해지고, 글자가 켜질 때 환해졌다가, 글자를 훑는 빛이 바닥도 쓸고 간다
function titleSpill(t) {
  if (t < 57.3 || t > 62.3) return; const gone = 1 - sstep(61.2, 62.2, t), lit = sstep(58.46, 58.62, t), all = t > 58.5 ? Math.exp(-(t - 58.5) * 3) : 0, k = gone * (.34 * sstep(57.4, 58.3, t) + .66 * lit);
  lights.sun.color.lerp(_c.setRGB(3.5, 2.25, 1.2), .66 * k).multiplyScalar(1 + all * .8 * gone); lights.hemi.color.lerp(_c.setRGB(.42, .46, .44), .4 * k);
  const w = kf(t, [[58.55, 0], [59.75, 1, 'io']]), P = rob.P; if (t > 58.35 && t < 60) { const s = Math.sin(w * PI); if (w > 0 && w < 1) { const x = P.x + lerp(-8, 8, w), z = P.z + 1.5; lights.pt.position.set(x, groundH(x, z) + 2.5, z); lights.pt.intensity = 40 * s * s; lights.pt.color.setRGB(1, .74, .5); } else lights.pt.intensity *= w <= 0 ? 1 - sstep(58.35, 58.55, t) : sstep(59.75, 60, t); }
}
function heroFill(x, y, z, k) { lights.pt.color.setHex(0xff9a55); lights.pt.position.set(x, groundH(x, z) + y, z); lights.pt.intensity = k * (.9 + .1 * Math.sin(G.uT.value * 9) * Math.sin(G.uT.value * 5.3)); }
function applyMotes(m) { const u = fx.mU; fx.motes.visible = !!m; if (!m) return; u.uBoxS.value = m[0]; u.uSize.value = m[1]; u.uStretch.value = m[2] ? m[2] * .03 : 0; u.uVel.value.copy(m[3]); u.uMCol.value.setRGB(...m[4]); u.uMA.value = m[5]; u.uMinD.value = Math.min(1, m[0] * .03); }

// T BO가 자석을 들어 올리면 빛의 파동이 퍼지며 도시가 켜진다
function cityWave(t) { const W = G.uWave.value, d = Math.max(0, t - 57.12); W.set(rob.P.x, rob.P.z, d > 0 ? 14 * d + 300 * d * d : 0, t < 55.25 || t > 66 ? 0 : 1 - sstep(61, 65.5, t)); if (t > 60) W.z = 2600; }
// 경고등
function beacons(t) { const on = t > 12.2 && t < 21; const im = uni.beacons; for (let i = 0; i < 32; i++) { const k = on ? Math.pow(.5 + .5 * Math.sin(t * 7 - i * TAU / 8), 6) : 0; im.setColorAt(i, on ? _c.setRGB(.3 + 7 * k, .12 + 2.2 * k, .05 + .3 * k) : _c.setRGB(.25, .9, 1.8)); } im.instanceColor.needsUpdate = true; im.visible = t < 24; }

let coreMesh; // 떨어지는 동안의 코어(로봇 몸통을 그대로 쓴다)
const CFq = new Q4(), CFp = v3();
function coreFall(t) {
  if (t < 20 || t >= 39.95) return false; const p = phys.core.translation(), q = phys.core.rotation(), P = Object.assign(rob.P, newPose()); P.on = 0;
  // 버려지는 순간 깨어난다 → 올려다보며 손을 뻗는다 → 구름 아래에서 눈이 꺼진다
  P.eye = kf(t, [[23.6, 0], [24.4, 0], [24.45, .7, 'l'], [24.55, .05, 'l'], [24.7, .05], [24.75, 1, 'l'], [29.2, 1], [30.9, .9], [31.6, .55], [31.65, .15, 'l'], [31.8, .7, 'l'], [33, .72], [33.05, .14, 'l'], [33.25, .95, 'l'], [34.5, .9], [34.56, .3, 'l'], [34.7, .85, 'l'], [35.5, .8], [35.98, .62], [36.03, .16, 'l'], [36.12, .4, 'l'], [36.4, 0]]); // 멀어지는 빛을 끝까지 보다가 스르르 눈을 감고 꺼진다
  P.lidU = kf(t, [[24.4, .1], [24.75, .35], [25.1, .3], [25.35, 1, 'o3'], [27.2, 1], [27.9, .8], [30, .78], [32, .66], [34.4, .62], [34.95, .56], [35.2, .3], [35.36, .4], [35.72, .02]]) * blink(t, [25.75, 26.9, 28.5]);
  P.lidL = kf(t, [[24.4, .3], [25.35, 1, 'o3'], [28, .92], [32, .84], [35.2, .78], [35.8, .6]]); P.lidT = kf(t, [[25.3, 0], [27, .12], [28, .3], [32, .34], [34.4, .4], [35.6, .3]]); P.iris = kf(t, [[24.7, 1], [25.35, .72, 'o3'], [26.4, .8], [27.8, 1.18], [32, 1.1]]);
  P.eyeX = kf(t, [[25.3, 0], [25.45, .8, 'o3'], [25.95, .8], [26.1, -.7, 'o3'], [26.6, -.7], [26.85, .1, 'o'], [30, .1], [31, 0], [33.4, 0], [33.9, .2], [35.4, .12]]); P.eyeY = kf(t, [[25.3, 0], [25.45, -.5, 'o3'], [26.1, -.3], [26.85, .75, 'o'], [30, .85], [31.2, 0], [33.4, .05], [33.9, .62, 'io'], [34.9, .6], [35.5, .1]]);
  const fl = sstep(23.5, 25.5, t); if (t > HIT) { P.eye = .5 * kf(t, [[HIT, 0], [HIT + .1, 0], [HIT + .11, 1, 'l'], [HIT + .16, .1, 'l'], [HIT + .3, .1], [HIT + .31, .8, 'l'], [HIT + .36, 0, 'l']]); P.lidU = .5; P.lidL = .5; } P.earL = kf(t, [[24, -.2], [25.4, .9, 'b'], [27.5, .55], [31, .5], [35.5, .1]]) + wob(t, .1 * fl, 21); P.earR = kf(t, [[24, -.3], [25.45, .8, 'b'], [27.5, .5], [31, .45], [35.5, .1]]) + wob(t, .1 * fl, 24, 1);
  P.arm = kf(t, [[25.2, 0], [25.6, .5, 'b'], [26.8, .4], [27.6, 1, 'io'], [29.8, 1], [31.5, .75], [35, .3]]); P.aPitch = kf(t, [[25.2, .4], [26.6, .2], [27.6, -1.0], [30, -1.05], [31.6, -.2], [35, .1]]) + wob(t, .05, 9); P.aYaw = kf(t, [[25.2, .8], [27.6, .15], [32, .35]]) + wob(t, .05, 7, 2);
  // 번개가 칠 때마다 움찔: 눈이 커지고 동공이 졸아들며 귀가 납작해지고 번개 쪽을 본다
  { let s = 0, lx = 0; for (const [a, x, k] of [[30.62, .55, .8], [31.08, -.9, 1], [31.54, .7, .9]]) { const e = t < a ? 0 : k * sstep(a, a + .07, t) * Math.exp(-Math.max(0, t - a - .16) * 4.2); if (e > s) { s = e; lx = x; } } if (s > .005) { s = Math.min(1, s); P.lidU = lerp(P.lidU, 1.06, s); P.lidL = lerp(P.lidL, 1.05, s); P.lidT = lerp(P.lidT, -.04, s); P.iris = lerp(P.iris, .56, s); P.eyeX = lerp(P.eyeX, lx, s); P.eyeY = lerp(P.eyeY, .1, s); P.eye = Math.max(P.eye, s); P.earL = lerp(P.earL, -.85, s) + Math.sin(t * 73) * .1 * s; P.earR = lerp(P.earR, -.9, s) + Math.sin(t * 67) * .1 * s; P.arm = lerp(P.arm, .45, s * .7); P.sq = (P.sq || 0) - .09 * s; } }
  poseRobot(P); rob.body.position.set(p.x, p.y, p.z); rob.body.quaternion.set(q.x, q.y, q.z, q.w);
  if (t < HIT) { // 구르다가 카메라 쪽으로 얼굴이 돌아온다
    const k = sstep(23.9, 25.2, t) * (1 - sstep(IMPACT - .5, IMPACT, t) * .4); fallCam(t, rob.body.position, CFp).sub(rob.body.position); const sw = kf(t, [[24, 1.6], [25.4, .35], [27.4, -.3], [29.2, .28], [31, .1], [33, -.35], [36.9, .2]]);
    CFq.setFromEuler(_e.set(-Math.atan2(CFp.y, Math.hypot(CFp.x, CFp.z)) * .92 + wob(t, .07, 5), Math.atan2(CFp.x, CFp.z) + sw, kf(t, [[24, 2.4], [25.4, .3, 'o'], [27.4, -.16], [29.4, .22], [31, -.3], [33, .5], [36.9, 1.3]]) + wob(t, .05, 7, 1), 'YXZ')); rob.body.quaternion.slerp(CFq, k); }
  rob.body.updateMatrixWorld(true); rob.light.position.set(0, .02, .85).applyMatrix4(rob.body.matrixWorld); rob.light.intensity = P.eye * 3 + 1.6 * sstep(33, 33.8, t) * (1 - sstep(36, 36.6, t)); return true;
}

// ───── 타이틀: 고철 획이 자석에 끌려와 글자가 된다 ─────
