// ───────────────────────── 물리 (Rapier): 모든 고철은 실제 강체 ─────────────────────────
const phys = { world: null, bodies: [], meshes: [], tick: 0, impacts: 0 };
const N_HOP = 300, N_PILE = 110, N_BIT = 22;
const upY = new V3(0, 1, 0);
function definePhysBodies() {
  const R = rng(2133), L = []; const T = PARTS.length;
  const layer = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = i * 3.15 + (j % 2 ? 1.4 : 0), z = j * 2.9; if (Math.hypot(x, z) < 9.9) layer.push([x, z]); }
  for (let i = 0; i < N_HOP; i++) { const p = PARTS[(i * 7 + (i / T | 0)) % T], c = layer[i % layer.length], big = R() < .12; L.push({ grp: 0, type: p.id, s: R.r(p.size[0], p.size[1]) * (big ? 1.12 : .92), init: [c[0] + R.r(-.3, .3), HATCH_Y + 2.2 + Math.floor(i / layer.length) * 2.7, c[1] + R.r(-.3, .3)], q: R.quat() }); }
  for (let i = 0; i < N_PILE; i++) { const p = PARTS[(i * 5 + 3) % T], a = R() * TAU, d = 9 + Math.pow(R(), .8) * 34, x = Math.cos(a) * d, z = Math.sin(a) * d + 3; L.push({ grp: 1, type: p.id, s: R.r(p.size[0], lerp(p.size[0], p.size[1], .75)), init: [x, groundH(x, z) + 1.6 + R() * 2.5, z], q: R.quat() }); }
  const bt = [12, 9, 12, 3, 12, 6, 12, 14, 12, 4, 9, 12]; for (let i = 0; i < N_BIT; i++) L.push({ grp: 2, type: bt[i % bt.length], s: R.r(.12, .24), init: [40 + i * 1.5, groundH(40 + i * 1.5, 40) + 2, 40], q: R.quat() });
  L.push({ grp: 3, type: 0, s: 1, init: [44, groundH(44, 44) + 2, 44], q: new Q4(), hero: 'wheel' });
  phys.defs = L;
  const cnt = PARTS.map(() => 0); L.forEach(b => { b.slot = cnt[b.type]++; });
  const CR = rng(6);
  phys.meshes = PARTS.map((p, k) => { const m = instanced(p.geo, M.metal, Math.max(1, cnt[k])); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.count = cnt[k]; scene.add(m); return m; });
  L.forEach(b => { const m = phys.meshes[b.type]; m.setColorAt(b.slot, b.hero ? new Col(1, 1, 1) : tintOf(CR, .28)); m.geometry.attributes.aSeed.array[b.slot] = b.hero ? 0 : CR() * 9; });
}
function colliderDescs(part, s) {
  const D = RAPIER.ColliderDesc; return part.col.map(c => {
    let d; if (c.k === 'b') d = D.cuboid(c.x * s, c.y * s, c.z * s); else if (c.k === 'c') d = D.cylinder(c.h * s, c.r * s); else d = D.ball(c.r * s);
    if (c.p) d.setTranslation(c.p[0] * s, c.p[1] * s, c.p[2] * s); const r = c.r2 || (c.k === 'b' && c.r); if (r) { const q = new Q4().setFromEuler(new E3(...r)); d.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }); }
    return d.setDensity(part.dens).setFriction(.62).setRestitution(.12);
  });
}
const PB = [];
function buildWorld() {
  if (phys.world) phys.world.free();
  const w = phys.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); w.timestep = 1 / 60; w.integrationParameters.numSolverIterations = 3; phys.tick = 0; phys.fence = null;
  const D = RAPIER.ColliderDesc, B = RAPIER.RigidBodyDesc;
  // 지형
  const hf = new Float32Array((CELLS + 1) * (CELLS + 1)); for (let i = 0; i <= CELLS; i++) for (let j = 0; j <= CELLS; j++) hf[i * (CELLS + 1) + j] = hGrid[j * (CELLS + 1) + i];
  w.createCollider(D.heightfield(CELLS, CELLS, hf, { x: GRID, y: 1, z: GRID }).setFriction(.9).setRestitution(.05));
  // 배출구 통로 벽
  phys.hop = w.createRigidBody(B.fixed().setTranslation(0, HATCH_Y, 0)); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, q = new Q4().setFromEuler(new E3(-.045, a, 0, 'YXZ')); w.createCollider(D.cuboid(2.2, 24, .5).setTranslation(Math.sin(a) * (HATCH_R - .45), 23.5, Math.cos(a) * (HATCH_R - .45)).setRotation(q).setFriction(0), phys.hop); }
  // 문
  phys.doors = uni.doors.map((d, i) => { const th = i / NDOOR * TAU, h = uni.doorHinge, half = PI / NDOOR, R0 = HATCH_R + .3; const rb = w.createRigidBody(B.kinematicPositionBased().setTranslation(Math.sin(th) * h, HATCH_Y, Math.cos(th) * h).setRotation(new Q4().setFromAxisAngle(upY, th))); const p = []; for (const y of [-.25, .25]) p.push(0, y, -h, Math.sin(half) * R0, y, 0, -Math.sin(half) * R0, y, 0); w.createCollider(D.convexHull(new Float32Array(p)).setFriction(.3), rb); return rb; });
  phys.bodies = phys.defs.map(d => {
    const part = PARTS[d.type], rb = w.createRigidBody(B.dynamic().setTranslation(...d.init).setRotation(d.q).setLinearDamping(.05).setAngularDamping(.25)); for (const c of colliderDescs(part, d.s)) w.createCollider(c, rb);
    if (d.grp >= 2) rb.enableCcd(true);
    return { rb, d, s: d.s, m: phys.meshes[d.type], slot: d.slot, rel: d.grp !== 0, vy: 0, vx: 0, vz: 0, rad: part.geo.boundingSphere.radius * d.s, hid: false, was: false };
  });
  phys.wheel = phys.bodies[phys.bodies.length - 1];
  phys.wheel.rb.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
  phys.core = w.createRigidBody(B.dynamic().setTranslation(0, HATCH_Y + 34, 0).setLinearDamping(.178).setAngularDamping(.4)); w.createCollider(D.ball(.47).setDensity(1.0).setFriction(.7).setRestitution(.2), phys.core); phys.core.setEnabled(false); phys.core.enableCcd(true);
  phys.player = w.createRigidBody(B.kinematicPositionBased().setTranslation(0, -50, 0).lockRotations()); phys.pc = [w.createCollider(D.ball(WR).setFriction(0).setRestitution(0).setDensity(3), phys.player), w.createCollider(D.ball(.44).setTranslation(0, LEG, 0).setFriction(.1).setRestitution(.1).setDensity(.6), phys.player)]; phys.player.setEnabled(false);
}
const qs = new Q4();
function setDoors(a) { doorA = a; for (let i = 0; i < NDOOR; i++) { const th = i / NDOOR * TAU; qs.setFromEuler(_e.set(a, th, 0, 'YXZ')); phys.doors[i].setNextKinematicRotation(qs); } }
const setPV = (b, x, y, z, vx = 0, vy = 0, vz = 0) => { const rb = b.rb || b; rb.setTranslation({ x, y, z }, true); rb.setLinvel({ x: vx, y: vy, z: vz }, true); if (b.rb) { b.vx = vx; b.vy = vy; b.vz = vz; b.skip = 2; } };
function stepPhysics(dt, hooks) {
  const w = phys.world; w.timestep = dt; w.step(); phys.tick++;
  for (const b of phys.bodies) {
    const rb = b.rb; if (!rb.isEnabled() || rb.isSleeping()) { b.zz = true; continue; } b.zz = false; const v = rb.linvel(), p = rb.translation();
    if (!b.rel && p.y < HATCH_Y - 3) { b.rel = true; b.vt = .178 * (1 + (((b.slot * 37 + b.d.type * 11) % 17) / 17 - .5) * .09); rb.setLinearDamping(b.vt); }
    const dv = Math.hypot(v.x - b.vx, v.y - b.vy + 9.81 * dt, v.z - b.vz);
    if (b.skip) b.skip--; else if (dv > 3.2 && hooks) hooks(p, dv, b);
    b.vx = v.x; b.vy = v.y; b.vz = v.z;
    if (p.y < 300 && p.y > -40) { const g = groundH(p.x, p.z); if (p.y < g - .9) { rb.setTranslation({ x: p.x, y: g + b.rad * .6 + .2, z: p.z }, true); rb.setLinvel({ x: v.x * .3, y: 0, z: v.z * .3 }, true); b.skip = 2; } else if (p.y < g + 30 && v.y < -36) rb.setLinearDamping(1.1); else if (b.rel && v.y > -20) rb.setLinearDamping(.12); }
  }
}
function syncPhysics() {
  for (const b of phys.bodies) { if (b.zz && b.synced) continue; const p = b.rb.translation(), q = b.rb.rotation(); _p.set(p.x, p.y, p.z); _q.set(q.x, q.y, q.z, q.w); const F = b.m.userData.full; _m.compose(_p, _q, _s.setScalar(b.hid ? 0 : b.s)).toArray(F.M, b.slot * 16); cullSphere(F, b.m.geometry.boundingSphere, b.slot); F.dirty = true; b.synced = b.zz; }
}
const hide = (b, h) => { b.hid = h; b.synced = false; b.rb.setEnabled(!h); };
