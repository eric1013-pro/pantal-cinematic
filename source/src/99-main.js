// ───────────────────────── 진행 ─────────────────────────
const TICK = 1 / 60; let started = false, acc = 0, last = 0, busy = true;
function onImpact(p, dv, b) {
  const d = Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z), k = clamp((dv - 3) / 28); phys.impacts++;
  if (p.y < 300) { const s = b.rad; if (dv > 5) puffDust(p.x, groundH(p.x, p.z) + .2, p.z, dv > 15 ? 3 : 1, { s: s * .8, sp: 1.5 + k * 7, up: 1 + k * 3, a: .3 + k * .35, life: 1.5 + k * 1.4, gs: 1.8, spread: s * .6, c: [.46, .37, .3] }); if (dv > 7 && FR() < .7) spark(p.x, p.y - s * .4, p.z, 3 + k * 12 | 0, { sp: 3 + k * 9, up: 3, w: .007 + k * .008 }); }
  else if (cine.t > 14 && dv > 6 && FR() < .4) spark(p.x, p.y, p.z, 3, { sp: 4, up: 1, w: .01 });
  if (d < 70 && cine.t > 13) sfx.clank((.03 + k * .14) * clamp(1.3 - d / 60), b.rad * .8);
}
function resetAll() {
  stopPending(); padI = 0; cine.t = 0; cine.tick = 0; cine.shake = 0; cine.done.clear(); cine.w0 = null; cine.wNow = null; play.on = false; input.mag = false; input.mx = input.my = 0; for (const d of fx.dust) d.life = 0; for (const s of fx.sparks) s.life = 0; fx.dn = fx.sn = 0; buildWorld(); phys.bodies.forEach(b => { b.synced = false; }); post.fade = 0; post.flash = 0; ui.enterCine(); acc = 0; G.uT.value = 0; hide(phys.wheel, false);
}
// 한 틱(1/60초) 전진. 카메라·물리·연기가 모두 같은 시각을 쓴다
function tick() {
  const t = cine.t; G.uT.value += TICK; let k = 1;
  if (!play.on) { k = timeScale(t); cineEvents(t, k); if (t >= 4.2) stepPhysics(TICK * k, onImpact); else if (cine.tick++ & 1) stepPhysics(TICK * 2, null); } // 해치 안에서 고철이 자리 잡는 동안은 반만 계산
  else { playTick(TICK); setDoors(-1.72); stepPhysics(TICK, onImpact); if (play.t < 2.5 && play.mag < .02) calmScrap(1.5 + play.t * 2.5); } // 조작 직후 잠깐은 겹쳐 있던 고철이 튀지 않게 누른다
  cine.t += TICK; cine.dt = TICK * k;
  if (!play.on && cine.t >= END) { actRobot(END); poseRobot(rob.P); startPlay(); }
}
// 화면에 그릴 상태 계산
function present(dt) {
  const t = cine.t; let title3d = null;
  if (play.on) { playPose(dt); poseRobot(rob.P); playCamera(dt); }
  else { if (!coreFall(t)) { actRobot(t); poseRobot(rob.P); } shots(t, dt); }
  rob.group.visible = t > 20; rob.fu.uCrk.value = play.on || t > HIT ? 1 : 0; const P = rob.P; rob.lightK = 1;
  if (t > 46 && P.mag > .02) { rob.body.updateMatrixWorld(true); _b.setFromMatrixPosition(rob.magTip.matrixWorld); const from = _b.clone(); let to = t < 55 ? cine.wNow : null; if (!to) { if (play.on) { if (play.target) { const q = play.target.rb.translation(); to = v3(q.x, q.y, q.z); } else to = play.hold; } else if (t > 55) to = from.clone().add(_a.set(0, 7, -5)); else { const q = phys.wheel.rb.translation(); to = v3(q.x, q.y, q.z); } } magnetFX(P.mag, from, to, t); } else magnetFX(0);
  cityWave(t); updateCoreFX(t); updateFallFX(play.on ? 99 : t); updateUniplant(t); updateFleet(play.on ? 99 : t); updateLandmarks(t); beacons(t); syncPhysics(); updateFX(play.on ? dt : dt * timeScale(t)); if (updateTitle(t)) title3d = title;
  { const s = !(t > 16.1 && t < 30); if (phys.shS !== s) { phys.shS = s; for (const m of phys.meshes) m.castShadow = s; } } // 공중에서 쏟아지는 동안의 고철 그림자는 보이지 않는다
  updateFilings(play.on ? 99 : t);
  { const s = t > 39 && t < 56; if (city.foreS !== s) { city.foreS = s; for (const m of city.fore) m.castShadow = s; } }
  { const s = t < 20; if (uni.sh !== s) { uni.sh = s; uni.group.traverse(o => { if (o.isMesh) { if (o.userData.cs === undefined) o.userData.cs = o.castShadow; o.castShadow = s && o.userData.cs; } }); } } // 멀어진 유니플란트는 그림자 계산에서 뺀다
  cullAll(t); $('cap').classList.toggle('on', !play.on && t > 4.1 && t < 6.7); 
  document.body.classList.toggle('bars', !play.on && started);
  renderFrame(title3d); return title3d;
}
// 프레임 시간이 길어지면 해상도를 낮추고, 여유가 있으면 되돌린다
const perf = { avg: 16, n: 0, hold: 0, lvl: 0, lim: 27, ref: 0, tries: 0 };
// 장면별 실제 프레임 간격 기록 (0~4: 시네마틱 다섯 장면, 5: 조작)
const flog = { last: 0, s: Array.from({ length: 6 }, () => []), end: null };
function logFrame(now) { const d = now - flog.last, t = cine.t; flog.last = now; if (d > 1000) return; const L = flog.s[play.on ? 5 : t < 12 ? 0 : t < 25 ? 1 : t < 40 ? 2 : t < 52 ? 3 : 4]; if (L.length < 5000) L.push(d); }
// 프레임이 밀리면 해상도 → 그림자 → 먼 고철 순으로 부담을 줄여 30fps 이상을 지킨다
function adapt(ms) {
  if (ms > 250) return; perf.avg = lerp(perf.avg, ms, .06); perf.n++; if (perf.n < 50 || (perf.hold -= ms) > 0) return; const a = perf.avg, next = h => { perf.hold = h; perf.n = 0; };
  if (a > perf.lim) {
    if (perf.tries === 2 && a > 31.5 && a < 35 && a > perf.ref * .95) { post.rs = perf.rs0; sizeTargets(); perf.lim = 38; return next(1500); } // 저전력 모드처럼 화면 자체가 30fps로 고정된 경우
    if (!perf.tries++) { perf.ref = a; perf.rs0 = post.rs; }
    if (post.rs > (perf.lvl ? .56 : .76)) { post.rs = Math.max(.55, post.rs * (a > 36 ? .8 : .88)); sizeTargets(); }
    else if (perf.lvl === 0) { perf.lvl = 1; post.cs = .36; post.cloudM.uniforms.uSteps.value = 40; sizeTargets(); const s = lights.sun.shadow; s.mapSize.set(1024, 1024); if (s.map) { s.map.dispose(); s.map = null; } fx.smoke.visible = false; }
    else if (perf.lvl === 1) { perf.lvl = 2; post.aoOff = true; city.clumps.forEach(m => { m.userData.frac = .6; }); [...fx.scrap, ...fx.burst].forEach(m => { m.count = Math.ceil(m.count * .5); }); }
    else if (perf.lvl === 2) { perf.lvl = 3; lights.sun.castShadow = false; }
    next(1400);
  } else if (a < 17.6 && post.rs < 1 && !perf.lvl) { post.rs = Math.min(1, post.rs * 1.06); sizeTargets(); next(4000); }
}
function frame(now) {
  requestAnimationFrame(frame); if (busy) return; const ms = Math.min(400, now - last); last = now; if (document.hidden) return;
  if (!started) { G.uT.value += ms / 1000; idleView(ms / 1000); return; }
  acc += Math.min(ms, 100) / 1000; let n = 0; while (acc >= TICK * .98 && n < 4) { tick(); acc -= TICK; n++; } if (n === 4) acc = 0; if (!n) return;
  if (!play.on) { music(cine.t); } ambience(cine.t); if (A.ctx) { const s = play.on ? play.speed || 0 : 0; setG(A.motG.gain, s * .006, .06); setG(A.mot.frequency, 55 + s * 16, .06); }
  present(n * TICK); adapt(ms); logFrame(now);
}
// 시작 화면: 구름 바다 위의 유니플란트
function idleView(dt) { cine.t = 0; const c = cine.cam, a = G.uT.value * .02; c.p.set(150 + Math.sin(a) * 60, 655, 2060); c.l.set(0, 985, 0); c.fov = 42; c.roll = 0; c.near = 4; c.far = 9000; rob.group.visible = false; setWorld(0, c.p.y, CQ.set(0, 1000, 0), 60); applyMotes(null); post.fade = 1; post.blur = 0; post.speed = 0; updateUniplant(G.uT.value); beacons(0); syncPhysics(); updateFX(dt); placeCam(c); renderFrame(null); }
function begin() { if (started) return; audioStart(); started = true; document.body.classList.add('started'); resetAll(); last = performance.now(); $('skip').focus({ preventScroll: true }); $('skip').blur(); }
const wait = ms => new Promise(r => setTimeout(r, ms));
async function veil(fn) { const v = $('veil'); v.classList.add('on'); await wait(320); busy = true; await fn(); busy = false; last = performance.now(); acc = 0; await wait(60); v.classList.remove('on'); }
let veiling = false;
// 겹쳐 놓인 고철이 서로 튕겨 날아가지 않게 속도를 눌러 준다
function calmScrap(lim = 1.5) { for (const b of phys.bodies) { if (b.hid || b.rb.bodyType() !== RAPIER.RigidBodyType.Dynamic) continue; const v = b.rb.linvel(), h = Math.hypot(v.x, v.z), k = h > lim ? lim / h : 1; if (k < 1 || v.y > lim * .33) b.rb.setLinvel({ x: v.x * k, y: Math.min(v.y, lim * .33), z: v.z * k }, true); } }
function skip() { // 60초 상태를 바로 만든다: 남은 고철은 산 위에서 마저 떨어진다
  if (!started || play.on || veiling) return; veiling = true; stopPending();
  veil(async () => { const R = rng(60), t = cine.t; if (t < 39.95) { phys.core.setEnabled(false); const put = []; phys.bodies.forEach(b => { if (b.d.grp !== 0) return; let x, z, up = 0; for (let k = 0; k < 60; k++) { const a = R() * TAU, d = 11 + b.rad + Math.sqrt(R()) * 40; x = Math.cos(a) * d; z = Math.sin(a) * d + 2; up = k > 40 ? 2.2 : 0; if (Math.abs(x) < 7 + b.rad && z > 0 && z < 20) continue; if (!put.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < ((q[2] + b.rad) * (k > 40 ? .6 : .92)) ** 2)) break; } put.push([x, z, b.rad]); b.rel = true; b.free = 0; b.rb.setBodyType(RAPIER.RigidBodyType.Dynamic, true); setPV(b, x, groundH(x, z) + b.rad + .3 + up, z, 0, -1, 0); b.rb.setLinearDamping(.12); }); stageHero(); }
    cine.t = 60 - TICK; for (const id of ['unlock', 'klaxon', 'lk1', 'lk2', 'bl1', 'bl2', 'bl3', 'lock', 'pour', 'colB', 'spread', 'impact', 'hit', 'stage', 'cv1', 'cv2', 'cv3', 'clear', 'rest', 'rest2', 'rest3', 'wheelFree', 'snap', 'spin1', 'rise', 'stand', 'hop', 'wake1', 'wake2', 'wake3', 'jolt', 'rock1', 'rock2', 'mag', 'titleS', 'wave', 'titleLock']) cine.done.add(id);
    hide(phys.wheel, true); if (phys.beam) phys.beam.rb.setBodyType(RAPIER.RigidBodyType.Dynamic, true); setDoors(-1.72); for (let i = 0; i < 130; i++) { stepPhysics(TICK, null); calmScrap(); if (i === 45) clearStage(); if (i % 25 === 24) await wait(0); } for (const b of title.bars) b.at = 57; padI = PADS.length; post.fade = 1; fence(false); actRobot(60); shots(60, 1); tick(); cine.t = 64.6; }).then(() => { veiling = false; });
}
function replay() { if (!started || veiling) return; veiling = true; veil(async () => { audioStart(); resetAll(); restoreTitle(); }).then(() => { veiling = false; }); }
const restoreTitle = () => title.bars.forEach(b => { b.at = b.at0; });
async function boot() {
  const bar = $('bar'), say = k => { bar.style.transform = `scaleX(${k})`; return wait(16); };
  try {
    await say(.08); await RAPIER.init(); await say(.25); G.uNoise.value = makeNoiseTexture(); initPost(); if (/iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 1100)) post.maxPx = 1.35e6; resize();
    G.uCloudTex.value = makeCloudAtlas(); makeMaterials(); M.titleM = mkMetal('metal'); M.titleM.userData.u.uRust.value = .74; await say(.4); defineParts(); buildUniplant(); buildFleet(); await say(.55); buildGround(); buildLandmarks(); buildMacro(); buildFore(); buildFilings(); await say(.7); buildRobot(); buildFX(); buildHatchFX(); buildCoreFX(); buildFallFX(); initLights(); definePhysBodies(); await say(.8); buildWorld(); city.group.traverse(cullReg); phys.meshes.forEach(cullReg); buildTitle(); title.bars.forEach(b => { b.at0 = b.at; }); initInput(); await say(.88);
    // 셰이더를 미리 만들어 재생 중 멈칫하지 않게 한다
    post.fade = 1; rob.group.visible = true; actRobot(60); poseRobot(rob.P); setWorld(1, 70, CQ.set(0, 68, 0), 20); city.group.visible = true; camera.position.set(0, 75, 9); camera.lookAt(0, 69, 0); camera.updateProjectionMatrix(); puffDust(0, 70, 0, 2); spark(0, 70, 0, 2); updateFX(.01); fx.motes.visible = true; magnetFX(1, v3(0, 70, 0), v3(1, 70, 0), 0); updateTitle(58); renderFrame(title); await say(.96); magnetFX(0); for (const d of fx.dust) d.life = 0; for (const s of fx.sparks) s.life = 0;
    addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); $('play').onclick = begin; $('skip').onclick = skip; $('again').onclick = replay; $('snd').onclick = () => { muteAudio(!A.on); $('snd').setAttribute('aria-pressed', String(A.on)); $('snd').textContent = A.on ? '소리 켜짐' : '소리 꺼짐'; };
    document.addEventListener('visibilitychange', () => { if (A.ctx) document.hidden ? A.ctx.suspend() : A.ctx.resume(); last = performance.now(); });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); $('msg').textContent = '그래픽 메모리가 부족해 멈췄어요. 페이지를 새로고침해 주세요.'; document.body.classList.add('err'); });
    await say(1); document.body.classList.add('ready'); busy = false; last = performance.now(); idleView(.016); requestAnimationFrame(frame);
  } catch (e) { console.error(e); $('msg').textContent = '이 브라우저에서는 3D 화면을 열 수 없어요. 최신 Safari나 Chrome에서 다시 열어 주세요.'; document.body.classList.add('err'); }
}
if (location.hash === '#dev') window.DEV = { cine, play, phys, post, perf, rob, input, camera, renderer, scene, THREE, PARTS, fx, lights, G, title, uni, city, groundH, HERO, begin() { started = true; document.body.classList.add('started', 'ready'); resetAll(); busy = true; }, to(t) { while (cine.t < t - .0001) { tick(); if (!play.on) { if (!coreFall(cine.t)) { actRobot(cine.t); poseRobot(rob.P); } cine.shake = damp(cine.shake, 0, 3.2, TICK); updateFX(TICK * timeScale(cine.t)); } else { playPose(TICK); poseRobot(rob.P); playCamera(TICK); updateFX(TICK); } } return cine.t; }, draw() { return present(0.0001), [post.calls, post.tris]; }, present, tick, placeCam, renderFrame, setWorld, robotView(a, o) { const P = rob.P, g = HERO.y; Object.assign(P, newPose(), { x: 0, y: g, z: 0 }, o); poseRobot(P); rob.lightK = 1; setWorld(1, g + 1, v3(0, g, 0), 9); applyMotes(null); fx.magRings.forEach(m => { m.visible = false; }); post.fade = 1; const c = cine.cam; c.p.set(Math.sin(a) * 3.2, g + 1.5, Math.cos(a) * 3.2); c.l.set(0, g + .95, 0); c.fov = 38; c.near = .1; c.roll = 0; placeCam(c); updateFX(0); renderFrame(null); }, resume() { busy = false; last = performance.now(); } };
if (window.DEV) DEV.tri = () => PARTS.map((p, i) => [p.name, p.geo.attributes.position.count / 3, phys.meshes[i].count]);
boot();
