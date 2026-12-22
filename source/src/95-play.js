// ───────────────────────── 3인칭 조작 ─────────────────────────
const play = { on: false, t: 0, yaw: PI, vx: 0, vz: 0, spin: 0, leanP: 0, leanR: 0, camYaw: PI, camPitch: PLAY0.pitch, dist: PLAY0.dist, mag: 0, held: [], ear: 0, look: v3(), nextBlink: 1.5, bl: 9, moved: 0, idle: 0, cam: { p: v3(), l: v3() }, air: 0, bump: 0, camUser: 0 };
const input = { mx: 0, my: 0, keys: new Set(), mag: false, dyaw: 0, dpitch: 0 };
function startPlay() {
  play.on = true; play.t = 0; fence(false); const P = rob.P; play.yaw = PI; play.camYaw = PLAY0.yaw; play.camPitch = PLAY0.pitch; play.dist = PLAY0.dist; play.vx = play.vz = play.leanP = play.leanR = play.mag = play.bump = 0; play.spin = P.spin; play.held = []; play.idle = 0; play.moved = 0; play.ear = .5;
  const rb = phys.player; rb.setBodyType(RAPIER.RigidBodyType.Dynamic, true); rb.lockRotations(true, true); rb.setTranslation({ x: P.x, y: P.y + WR + .01, z: P.z }, true); rb.setLinvel({ x: 0, y: 0, z: 0 }, true); rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); rb.setLinearDamping(.05); rb.enableCcd(true); rb.setEnabled(true); phys.pc.forEach(c => c.setEnabled(true));
  for (const b of phys.bodies) if (b.d.grp < 3 && !b.hid && b.rb.bodyType() === 1) { b.rb.setBodyType(RAPIER.RigidBodyType.Dynamic, false); b.rb.setLinearDamping(.12); }
  play.rest = 3; post.fade = 1; cine.cam.wide = false;
  phys.core.setEnabled(false); play.cam.p.copy(cine.cam.p); play.cam.l.copy(cine.cam.l); ui.enterPlay();
}
const MAGR = 15;
function playTick(dt) { // 60Hz
  if (play.rest && --play.rest === 0) for (const b of phys.bodies) { if (b.hid) continue; const v = b.rb.linvel(); if (Math.hypot(v.x, v.y, v.z) < .6) b.rb.sleep(); } // 쌓인 고철은 건드릴 때까지 쉰다
  play.t += dt; const rb = phys.player, p = rb.translation(), v = rb.linvel(); let ix = input.mx, iy = input.my; const K = input.keys;
  if (K.has('KeyA') || K.has('ArrowLeft')) ix -= 1; if (K.has('KeyD') || K.has('ArrowRight')) ix += 1; if (K.has('KeyW') || K.has('ArrowUp')) iy += 1; if (K.has('KeyS') || K.has('ArrowDown')) iy -= 1;
  const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; } const mag = Math.min(1, il);
  const cy = play.camYaw, fx_ = Math.sin(cy), fz_ = Math.cos(cy), dx = fx_ * iy - fz_ * ix, dz = fz_ * iy + fx_ * ix; const top = 8.2;
  const gy = groundH(p.x, p.z), onG = p.y - WR < gy + .5; play.air = onG ? 0 : play.air + dt;
  let tx = dx * top, tz = dz * top; const R = Math.hypot(p.x, p.z); if (R > 158) { const out = (tx * p.x + tz * p.z) / R; if (out > 0) { const k = clamp((R - 158) / 8); tx -= p.x / R * out * k; tz -= p.z / R * out * k; } }
  const acc = (mag > .02 ? 3.4 : 5) * (onG ? 1 : .35), nvx = damp(v.x, tx, acc, dt), nvz = damp(v.z, tz, acc, dt); const ax = (nvx - play.vx) / dt, az = (nvz - play.vz) / dt; play.vx = nvx; play.vz = nvz;
  rb.setLinvel({ x: nvx, y: Math.max(-24, v.y) - (onG && v.y > -3 ? .18 : 0), z: nvz }, true);
  if (p.y < gy - .4) rb.setTranslation({ x: p.x, y: gy + WR + .2, z: p.z }, true);
  const sp = Math.hypot(nvx, nvz), yaw0 = play.yaw; if (mag > .05) { play.yaw += angDelta(play.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-7 * dt)); play.moved += dt; play.idle = 0; } else play.idle += dt;
  const fwd = nvx * Math.sin(play.yaw) + nvz * Math.cos(play.yaw), af = ax * Math.sin(play.yaw) + az * Math.cos(play.yaw), tr = angDelta(yaw0, play.yaw) / dt; play.spin += fwd / WR * dt;
  play.leanP = damp(play.leanP, clamp(af * .017, -.35, .35) + fwd * .012, 7, dt); play.leanR = damp(play.leanR, clamp(-tr * fwd * .018, -.42, .42), 6, dt); play.speed = sp; play.fwd = fwd;
  // 자석: 앞쪽 고철을 실제 힘으로 끌어와 들고, 놓으면 던진다
  const on = input.mag || K.has('Space') || K.has('KeyE'); play.mag = damp(play.mag, on ? 1 : 0, on ? 9 : 14, dt); const s = Math.sin(play.yaw), c = Math.cos(play.yaw), H = play.hold = (play.hold || v3()).set(p.x + s * 2.7, p.y + 1.75, p.z + c * 2.7);
  if (on) { let L = []; for (const b of phys.bodies) { if (b.hid) continue; const q = b.rb.translation(), d = Math.hypot(q.x - H.x, q.y - H.y, q.z - H.z); if (d < MAGR) L.push([d, b]); } L.sort((a, b) => a[0] - b[0]); play.held.length = 0;
    L.slice(0, 9).forEach(([d, b], i) => { const rb = b.rb, q = rb.translation(), u = rb.linvel(), m = rb.mass(), r = .35 + b.rad * .45 + i * .12, a = i * 2.4 + play.t * .6; const X = H.x + Math.cos(a) * r * (i ? 1 : 0) + s * b.rad * .6, Y = H.y + Math.sin(a) * r * (i ? .7 : 0) + b.rad * .25, Z = H.z - Math.sin(a) * r * .5 * (i ? 1 : 0) + c * b.rad * .6; const k = d < 3 ? 34 : 10 + 30 / (1 + d * .3), ex = X - q.x, ey = Y - q.y, ez = Z - q.z, el = Math.hypot(ex, ey, ez) + .01, vmax = Math.min(15, 2 + el * 5), n = Math.min(1, k * dt * .5); rb.applyImpulse({ x: (ex / el * vmax + nvx - u.x) * m * n * .5, y: (ey / el * vmax - u.y) * m * n * .5 + m * 9.81 * dt * .8, z: (ez / el * vmax + nvz - u.z) * m * n * .5 }, true); if (d < 4) play.held.push(b); });
    play.target = L.length ? L[0][1] : null;
  } else { if (play.held.length) { for (const b of play.held) { const m = b.rb.mass(); b.rb.applyImpulse({ x: s * 8.5 * m, y: 3.2 * m, z: c * 8.5 * m }, true); } sfx.clunk(.6); play.held.length = 0; play.bump = -.12; } play.target = null; }
  if (sp > 3 && onG && FR() < sp * .035) puffDust(p.x - nvx * .05, p.y - WR + .05, p.z - nvz * .05, 1, { s: .2, sp: .8, up: .7, a: .3, gs: .8, spread: .12 });
  if (play.wasAir && !play.air) { play.bump = -.16; puffDust(p.x, p.y - WR, p.z, 7, { s: .24, sp: 2.2, up: .5, a: .35, gs: .8, spread: .2 }); sfx.clunk(.35); } play.wasAir = play.air > .18; play.bump = damp(play.bump, 0, 9, dt);
}
function playPose(dt) {
  const P = rob.P, q = phys.player.translation(), t = play.t; Object.assign(P, newPose()); P.x = q.x; P.y = q.y - WR; P.z = q.z; P.yaw = play.yaw; P.spin = play.spin; P.leanP = play.leanP + wob(t, .012, 1.9); P.leanR = play.leanR + wob(t, .016, 1.3); const sp = clamp((play.speed || 0) / 8), M1 = play.mag;
  P.bPitch = -play.leanP * .75 + wob(t, .015, 2.2) + (play.idle > 3 ? kf(play.idle % 9, [[3, 0], [3.6, -.22], [5, -.22], [5.6, .05], [7, 0]]) : 0); P.bRoll = -play.leanR * .6; P.bY = play.bump + wob(t, .007, 2.4) + wob(play.spin, .012, 2) * sp;
  P.bYaw = play.idle > 2.2 ? kf(play.idle % 9, [[2.2, 0], [2.7, .55], [4.2, .55], [4.7, -.5], [6.2, -.5], [6.8, 0]]) * (1 - M1) : 0;
  if ((play.nextBlink -= dt) < 0) { play.nextBlink = 1.6 + FR() * 3.4; play.bl = 0; } play.bl += dt; const bl = play.bl < .22 ? Math.abs(play.bl - .11) / .11 : 1; P.lidU = lerp(lerp(.85, .7, sp), .55, M1) * bl; P.lidL = lerp(.85, .55, M1); P.lidT = lerp(0, -.16, Math.max(M1, sp * .6)); P.iris = 1.05 + M1 * .15;
  P.earL = lerp(lerp(.45, -.35, sp), .95, M1) + wob(t, .06 + sp * .05, 3 + sp * 14); P.earR = lerp(lerp(.45, -.35, sp), .95, M1) + wob(t, .06 + sp * .05, 3.3 + sp * 13, 1);
  P.arm = sstep(0, 1, M1) * .72; P.mag = M1; P.eyeX = clamp(angDelta(play.yaw, play.camYaw) * .5, -.6, .6) * .5;
  if (M1 > .03) { rob.body.position.set(P.x, P.y + WR + LEG, P.z); rob.body.quaternion.setFromEuler(_e.set(0, P.yaw, 0)); rob.body.updateMatrixWorld(); _p.copy(play.hold); if (play.target) { const b = play.target.rb.translation(); _p.set(b.x, b.y, b.z); } const tg = _p.clone(); aimArm(P, tg); aimEye(P, tg, M1); }
}
function playCamera(dt) {
  const P = rob.P, c = cine.cam; play.camYaw += input.dyaw; play.camPitch = clamp(play.camPitch + input.dpitch, -.32, 1.15); if (input.dyaw || input.dpitch) play.camUser = 1.6; input.dyaw = input.dpitch = 0; play.camUser -= dt;
  if (play.camUser < 0 && (play.speed || 0) > 1.5) { const d = angDelta(play.camYaw, play.yaw); if (Math.abs(d) < 2.4) play.camYaw += d * (1 - Math.exp(-1.1 * dt)); play.camPitch = damp(play.camPitch, .14, .8, dt); }
  const o = play.want = play.want || { p: v3(), l: v3() }; camPlayTarget(play.camYaw, play.camPitch, play.dist, P, o); let gy = groundH(o.p.x, o.p.z) + 1; for (const s of [.3, .5, .75, 1]) gy = Math.max(gy, o.l.y - .9 + (groundH(lerp(o.l.x, o.p.x, s), lerp(o.l.z, o.p.z, s)) + .9 - (o.l.y - .9)) / s); if (o.p.y < gy) o.p.y = Math.min(gy, o.l.y + play.dist * 1.1); // 비탈이 로봇을 가리지 않게
  const k = 1 - Math.exp(-(9 + play.t * 2) * dt); play.cam.l.lerp(o.l, k); play.cam.p.lerp(o.p, k); c.p.copy(play.cam.p); c.l.copy(play.cam.l); c.roll = 0; c.fov = damp(c.fov, PLAY0.fov + (play.speed || 0) * .8, 3, dt); c.near = .1; c.far = 7000; post.blur = 0; post.speed = damp(post.speed, clamp(((play.speed || 0) - 5) * .09), 4, dt); post.flash = 0; cine.shake = damp(cine.shake, 0, 4, dt);
  heroFill(P.x - Math.sin(play.camYaw) * 3.4 - Math.cos(play.camYaw) * -2.4, 2.6, P.z - Math.cos(play.camYaw) * 3.4 + Math.sin(play.camYaw) * -2.4, 13); setWorld(1, c.p.y, CQ.set(P.x, P.y, P.z), 22); titleSpill(cine.t); applyMotes([14, .01, 0, v3(.3, .08, .1), [.35, .7, .85], .6]); placeCam(c);
}

// ───────────────────────── 화면 UI와 입력 ─────────────────────────
const $ = id => document.getElementById(id);
const ui = {
  enterPlay() { document.body.dataset.mode = 'play'; $('hint').textContent = matchMedia('(pointer:coarse)').matches ? '왼쪽을 끌면 이동, 오른쪽을 끌면 시점. 자석을 누르고 있으면 고철이 끌려와요.' : 'WASD 이동, 마우스로 끌어 시점, 스페이스바를 누르고 있으면 자석이 켜져요.'; $('hint').classList.add('on'); clearTimeout(ui.h); ui.h = setTimeout(() => $('hint').classList.remove('on'), 9000); },
  enterCine() { document.body.dataset.mode = 'cine'; $('hint').classList.remove('on'); clearTimeout(ui.h); }
};
function initInput() {
  const ptr = new Map(), joy = $('joy'), knob = $('knob'); let jid = null, jx = 0, jy = 0; const coarse = () => matchMedia('(pointer:coarse)').matches;
  const down = e => { if (!play.on) return; if (e.pointerType !== 'mouse' && jid === null && e.clientX < innerWidth * .46) { jid = e.pointerId; jx = e.clientX; jy = e.clientY; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; joy.style.bottom = 'auto'; joy.classList.add('act'); knob.style.transform = ''; } else ptr.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (x) { } };
  const move = e => { if (e.pointerId === jid) { let dx = e.clientX - jx, dy = e.clientY - jy; const l = Math.hypot(dx, dy), m = 52; if (l > m) { dx *= m / l; dy *= m / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; const k = Math.max(0, Math.hypot(dx, dy) / m - .12) / .88, a = Math.atan2(dy, dx); input.mx = Math.cos(a) * k; input.my = -Math.sin(a) * k; return; } const p = ptr.get(e.pointerId); if (!p) return; const s = e.pointerType === 'mouse' ? .0042 : .0062; input.dyaw -= (e.clientX - p[0]) * s; input.dpitch += (e.clientY - p[1]) * s * .8; p[0] = e.clientX; p[1] = e.clientY; };
  const up = e => { if (e.pointerId === jid) { jid = null; input.mx = input.my = 0; joy.classList.remove('act'); joy.style.cssText = ''; knob.style.transform = ''; } ptr.delete(e.pointerId); };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(k, up);
  const mb = $('mag'); mb.addEventListener('pointerdown', e => { e.preventDefault(); input.mag = true; try { mb.setPointerCapture(e.pointerId); } catch (x) { } }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) mb.addEventListener(k, () => { input.mag = false; });
  addEventListener('keydown', e => { if (e.code === 'Escape' && !play.on && started) return skip(); if (play.on && /^(Arrow|Space)/.test(e.code) && document.activeElement?.tagName !== 'BUTTON') e.preventDefault(); if (play.on && e.code === 'Space') { document.activeElement?.blur?.(); e.preventDefault(); } input.keys.add(e.code); });
  addEventListener('keyup', e => input.keys.delete(e.code)); addEventListener('blur', () => { input.keys.clear(); input.mag = false; input.mx = input.my = 0; });
  for (const ev of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
}
