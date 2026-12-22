// ───────────────────────── 판탈: 쓰레기 산과 고철 도시 ─────────────────────────
const HERO = v3(0, 0, 0), GRID = 360, CELLS = 144;
const roadX = z => Math.sin(z * .006 + .4) * 34 - Math.sin(.4 - 150 * .006) * 34 * sstep(-900, -150, z);
function rawH(x, z) {
  const r = Math.hypot(x * .92 - 4, z - 55), r2 = Math.hypot(x, z);
  let h = 88 * Math.exp(-Math.pow(r / 130, 1.7));
  h += (fbm(x * .021 + 3, z * .021 + 8, 3) - .5) * 17 * Math.exp(-((r / 170) ** 2)) + (fbm(x * .1 + 30, z * .1, 3) - .5) * 4.2 * Math.exp(-((r / 210) ** 2));
  h += (fbm(x * .007 + 40, z * .007, 3) - .5) * 14 * sstep(170, 330, r2) + 26 * sstep(500, 1200, r2) * fbm(x * .003, z * .003, 2);
  return h;
}
const HERO_H = 68;
function terrainH(x, z) {
  let h = rawH(x, z); const r = Math.hypot(x, z * (z < 0 ? 1.15 : .8));
  const flat = HERO_H + (fbm(x * .3 + 5, z * .3, 2) - .5) * .35 + Math.max(0, -z - 6.5) * -.05;
  h = lerp(flat, h, sstep(6.5, 17, r));
  if (z < -120) { const d = Math.abs(x - roadX(z)); h = lerp(1.5 + (h - 1.5) * .25, h, sstep(9, 30, d) * .9 + .1 * (1 - sstep(-170, -120, z) * 0)); }
  return h;
}
const hGrid = new Float32Array((CELLS + 1) * (CELLS + 1));
function groundH(x, z) { // 물리·시각이 같은 격자를 쓰도록 보간
  const fx = clamp((x / GRID + .5) * CELLS, 0, CELLS - .001), fz = clamp((z / GRID + .5) * CELLS, 0, CELLS - .001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, W = CELLS + 1;
  return lerp(lerp(hGrid[j * W + i], hGrid[j * W + i + 1], u), lerp(hGrid[(j + 1) * W + i], hGrid[(j + 1) * W + i + 1], u), v);
}
const groundN = (x, z, o = v3()) => o.set(groundH(x - .8, z) - groundH(x + .8, z), 1.6, groundH(x, z - .8) - groundH(x, z + .8)).normalize();

const city = { group: new THREE.Group() };
function terrainMesh(size, n, fn, lower) {
  const pos = new Float32Array((n + 1) * (n + 1) * 3), col = new Float32Array(pos.length), mat = new Float32Array((n + 1) * (n + 1) * 4), idx = [];
  const c1 = new Col(1, .9, .85), c2 = new Col(1.5, 1.2, 1), c3 = new Col(.7, .85, .95), c = new Col();
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const k = j * (n + 1) + i, x = (i / n - .5) * size, z = (j / n - .5) * size; let y = fn(x, z, i, j); if (lower && Math.max(Math.abs(x), Math.abs(z)) < GRID / 2 - 14) y -= 14;
    pos.set([x, y, z], k * 3); const a = fbm(x * .05, z * .05, 3), b = fbm(x * .013 + 9, z * .013, 2); c.copy(c1).lerp(c2, a).lerp(c3, sstep(.35, .7, b)); col.set([c.r, c.g, c.b], k * 3); mat.set([.35, .8, .75, 0], k * 4);
    if (i < n && j < n) idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const tintOf = (R, k = .3) => { const v = R.r(1 - k, 1 + k * .5), w = R.r(-.08, .08); return new Col(v * (1 + w), v, v * (1 - w)); };
function instanced(geo, mat, n) { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.boundingSphere = geo.boundingSphere; g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; return m; }

function buildingGeos() {
  const R = rng(404), out = [], P = [RUST, 0x3d4b52, TEAL, 0x2b3d47, ORANGE, 0x5b3a2a, 0x46545b, 0x24393f], mw = [.3, .7, .8, 0], mn = [.3, .7, .25, 0];
  // 컨테이너 탑
  for (let k = 0; k < 2; k++) { const g = new Geo(); let y = 0; for (let i = 0; i < 7; i++) { const w = R.r(10, 14), d = R.r(6, 8), h = 5; g.box(w, h, d, { p: [R.r(-2.5, 2.5), y + h / 2, R.r(-2, 2)], r: [0, R.r(-.25, .25) + (R() < .3 ? PI / 2 : 0), 0], c: R.pick(P), m: mw, b: .15 }); if (R() < .6) g.box(.4, 6, .4, { p: [R.r(-6, 6), y + 2, 4.4], c: DARK, m: mn, b: 0 }); y += h; } g.box(.3, 14, .3, { p: [2, y + 6, 0], c: DARK, m: mn, b: 0 }); g.box(3, .2, .2, { p: [2, y + 9, 0], c: DARK, m: mn, b: 0 }); out.push(g.build()); }
  // 판자 슬럼
  { const g = new Geo(); for (let i = 0; i < 14; i++) { const w = R.r(5, 9), h = R.r(4, 14), d = R.r(5, 9), p = [R.r(-12, 12), h / 2, R.r(-10, 10)]; g.box(w, h, d, { p, c: R.pick(P), m: mw, b: 0 }); g.box(w + 1.4, .3, d + 1.6, { p: [p[0], h + .3, p[2]], r: [R.r(-.18, .18), 0, R.r(-.18, .18)], c: R.pick(P), m: mn, b: 0 }); if (R() < .4) g.cyl(.4, .4, 5, 6, { p: [p[0] + 1, h + 2, p[2]], c: DARK, m: mn }); } out.push(g.build()); }
  // 굴뚝 공장
  { const g = new Geo(); g.box(26, 12, 16, { p: [0, 6, 0], c: 0x2b3d47, m: mw, b: 0 }); for (let i = 0; i < 4; i++) g.box(6.2, 4, 16.2, { p: [-9.4 + i * 6.3, 13, 0], r: [0, 0, .35], c: P[i], m: mn, b: 0 }); for (const [x, h, r] of [[-8, 58, 2.6], [0, 44, 2.1], [9, 66, 3]]) { g.cyl(r * .72, r, h, 12, { p: [x, h / 2, -9], c: RUST, m: mn }); for (let j = 1; j < 5; j++) g.cyl(r * 1.02, r * 1.02, .8, 12, { p: [x, h * j / 5, -9], c: DARK, m: mn }); g.cyl(r * .6, r * .6, .3, 12, { p: [x, h, -9], c: 0xff7a2a, m: [0, 1, 0, 3] }); } out.push(g.build()); }
  // 기중기
  { const g = new Geo(); g.box(3, 62, 3, { p: [0, 31, 0], c: 0x8a6518, m: mn, b: 0 }); g.box(3, 3, 60, { p: [0, 63, -18], c: 0x8a6518, m: mn, b: 0 }); g.box(5, 6, 7, { p: [0, 61, 6], c: DARK, m: mw, b: 0 }); g.box(6, 6, 5, { p: [0, 61, 12], c: 0x3d4b52, m: mn, b: 0 }); g.box(.3, 30, .3, { p: [0, 47, -40], c: DARK, m: mn, b: 0 }); g.add(new THREE.TorusGeometry(2, .6, 5, 10, 4.4), { p: [0, 30, -40], c: DARK, m: mn }); g.box(9, 3, 9, { p: [0, 1.5, 0], c: DARK, m: mn, b: 0 }); g.box(.25, .25, 34, { p: [0, 71, -9], r: [-.42, 0, 0], c: DARK, m: mn, b: 0 }); out.push(g.build()); }
  // 탱크 탑
  { const g = new Geo(); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .78; g.box(.7, 24, .7, { p: [Math.cos(a) * 5, 12, Math.sin(a) * 5], c: DARK, m: mn, b: 0 }); } g.cyl(7, 7, 13, 16, { p: [0, 30, 0], c: TEAL, m: [.3, .6, .7, 0] }); g.add(new THREE.ConeGeometry(7.6, 4, 16), { p: [0, 38.4, 0], c: RUST, m: mn }); g.cyl(7.3, 7.3, .7, 16, { p: [0, 28, 0], c: DARK, m: mn }); g.cyl(.5, .5, 24, 6, { p: [0, 12, 0], c: RUST, m: mn }); out.push(g.build()); }
  // 배 잔해: 갈비뼈
  { const g = new Geo(); for (let i = 0; i < 9; i++) { const z = -28 + i * 7, s = 1 - Math.abs(i - 4) * .1; g.add(new THREE.TorusGeometry(15 * s, 1.1, 5, 12, PI), { p: [0, 1, z], c: i % 3 ? RUST : 0x3d4b52, m: mn }); } g.box(1.6, 1.6, 62, { p: [0, 15, 0], c: RUST, m: mn, b: 0 }); g.box(12, 9, 30, { p: [0, 4.5, 8], c: 0x46545b, m: mw, b: 0 }); g.box(13, .6, 16, { p: [-9, 9, -12], r: [0, 0, 1], c: 0x5b3a2a, m: mn, b: 0 }); out.push(g.build()); }
  // 송신탑
  { const g = new Geo(); for (let i = 0; i < 7; i++) { const w = 8 - i, y = i * 11; for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .78; g.box(.5, 11.4, .5, { p: [Math.cos(a) * w * .7, y + 5.5, Math.sin(a) * w * .7], r: [Math.sin(a) * -.06, 0, Math.cos(a) * .06], c: RUST, m: mn, b: 0 }); g.box(w, .35, .35, { p: [Math.cos(a + .78) * w * .5, y + 11, Math.sin(a + .78) * w * .5], r: [0, -a - .78 + PI / 2, 0], c: RUST, m: mn, b: 0 }); } } g.cyl(5, 3, 2, 14, { p: [0, 60, 4], r: [1.1, 0, 0], c: 0x9fb4c0, m: mn }); g.box(.4, 20, .4, { p: [0, 86, 0], c: DARK, m: mn, b: 0 }); out.push(g.build()); }
  return out;
}
function buildGround() {
  const Gp = city.group; scene.add(Gp);
  for (let j = 0; j <= CELLS; j++) for (let i = 0; i <= CELLS; i++) hGrid[j * (CELLS + 1) + i] = terrainH((i / CELLS - .5) * GRID, (j / CELLS - .5) * GRID);
  HERO.y = groundH(0, 0);
  const near = new THREE.Mesh(terrainMesh(GRID, CELLS, (x, z, i, j) => hGrid[j * (CELLS + 1) + i]), M.ground), far = new THREE.Mesh(terrainMesh(3000, 90, terrainH, true), M.ground);
  near.receiveShadow = true; Gp.add(near, far); near.frustumCulled = far.frustumCulled = false;
  const up = v3(0, 1, 0), n = v3(), m = new M4(), q = new Q4(), q2 = new Q4();
  // 산을 뒤덮는 고철 덩어리
  const R = rng(11), clumps = [clumpGeo(1, 1), clumpGeo(2, 1), clumpGeo(3, 1)], fine = [clumpGeo(1), clumpGeo(2), clumpGeo(3)], lists = [[], [], []], nearL = [[], [], []];
  for (let i = 0, c = 0; c < 1500 && i < 19000; i++) {
    const a = R() * TAU, d = Math.pow(R(), .62) * 235, x = Math.cos(a) * d, z = 40 + Math.sin(a) * d, r0 = Math.hypot(x, z);
    if (r0 < 9.5 || (z < 0 && Math.abs(x) < 6 && z > -30) || (z < -115 && Math.abs(x - roadX(z)) < 13)) continue;
    const h = terrainH(x, z), k = c % 3, s = r0 < 24 ? R.r(.55, .95) : r0 < 46 ? R.r(.8, 1.4) : R.r(1.1, 2.5); (r0 < 46 ? nearL : lists)[k].push([x, h, z, s, R() * TAU]); c++;
  }
  city.clumps = [];
  for (const [L, near] of [[lists, 0], [nearL, 1]]) L.forEach((list, k) => {
    const im = instanced((near ? fine : clumps)[k], M.metal, list.length); list.forEach(([x, h, z, s, a], i) => { n.set(terrainH(x - 2, z) - terrainH(x + 2, z), 4, terrainH(x, z - 2) - terrainH(x, z + 2)).normalize(); q.setFromUnitVectors(up, n).multiply(q2.setFromAxisAngle(up, a)); im.setMatrixAt(i, m.compose(v3(x, h, z), q, v3(s, s, s))); im.setColorAt(i, tintOf(R).multiplyScalar(near ? 1 : 1.5)); im.geometry.attributes.aSeed.array[i] = R() * 9; });
    im.castShadow = !!near; im.receiveShadow = !!near; Gp.add(im); city.clumps.push(im);
  });
  // 주인공이 떨어지는 자리의 잔 고철(보이는 용도)
  { const RL = rng(71), pick = [12, 1, 3, 10, 6, 2], per = pick.map(() => []); for (let i = 0; i < 150; i++) { const a = RL() * TAU, d = 1.1 + Math.sqrt(RL()) * 15, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - .45, z) < 1.25) continue; per[i % pick.length].push([x, z, RL.r(.09, .3) * (d > 7 ? 1.5 : 1)]); }
    per.forEach((L, k) => { const im = instanced(PARTS[pick[k]].geo, M.metal, L.length); L.forEach(([x, z, s], i) => { im.setMatrixAt(i, m.compose(v3(x, groundH(x, z) + s * .12, z), RL.quat(), v3(s, s, s))); im.setColorAt(i, tintOf(RL)); im.geometry.attributes.aSeed.array[i] = RL() * 9; }); im.receiveShadow = true; Gp.add(im); });
    const L = []; for (let i = 0; i < 46; i++) { const a = RL() * TAU, d = 3.4 + Math.sqrt(RL()) * 8, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 1.6 && z < 2) continue; L.push([x, z]); } const im = instanced(fine[1], M.metal, L.length); L.forEach(([x, z], i) => { const s = RL.r(.28, .5); im.setMatrixAt(i, m.compose(v3(x, groundH(x, z) - .02, z), q.setFromAxisAngle(up, RL() * TAU), v3(s, s * .32, s))); im.setColorAt(i, tintOf(RL)); im.geometry.attributes.aSeed.array[i] = RL() * 9; }); im.receiveShadow = true; Gp.add(im); }
  // 바닥을 빈틈없이 덮는 잔 조각
  { const RL = rng(83), Ls = [[], [], [], []]; for (let i = 0, c = 0; c < 620 && i < 5000; i++) { const u = RL(), d = c < 400 ? Math.sqrt(u) * 13 : 12 + u * 30, a = RL() * TAU, x = Math.cos(a) * d, z = Math.sin(a) * d; if (d > 30 && z < 0 && Math.abs(x) < 5) continue; Ls[c % 4].push([x, z, d < 13 ? RL.r(.8, 1.25) : RL.r(1.5, 2.6)]); c++; }
    Ls.forEach((L, k) => { const im = instanced(litterGeo(k), M.metal, L.length); L.forEach(([x, z, s], i) => { n.set(terrainH(x - .8, z) - terrainH(x + .8, z), 1.6, terrainH(x, z - .8) - terrainH(x, z + .8)).normalize(); q.setFromUnitVectors(up, n).multiply(q2.setFromAxisAngle(up, RL() * TAU)); im.setMatrixAt(i, m.compose(v3(x, groundH(x, z) + .012, z), q, v3(s, s, s))); im.setColorAt(i, tintOf(RL, .35)); im.geometry.attributes.aSeed.array[i] = RL() * 9; }); im.receiveShadow = true; Gp.add(im); city.clumps.push(im); }); }
  // 도시
  const B = buildingGeos(), BL = B.map(() => []), RB = rng(2133); city.lamps = []; city.solids = []; city.chim = [];
  for (let i = 0, c = 0; c < 430 && i < 6000; i++) {
    const front = RB() < .72, a = front ? -PI / 2 + (RB() - .5) * 2.5 : RB() * TAU, d = 205 + Math.pow(RB(), 1.25) * 900, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z < -100 && Math.abs(x - roadX(z)) < 24) continue; if (LMK.some(l => (l[0] - x) ** 2 + (l[1] - z) ** 2 < l[2] ** 2)) continue;
    if (city.solids.some(s => (s[0] - x) ** 2 + (s[1] - z) ** 2 < 24 ** 2 && d < 420)) continue;
    let k = Math.floor(RB() * 8); if (k > 7) k = 0; if ((k === 4 || k === 6) && RB() < .5) k = 2; if (d > 600 && RB() < .4) k = RB() < .5 ? 0 : 3;
    const s = RB.r(.7, 1.25) * (1 + sstep(350, 950, d) * RB.r(.3, 1.7)), y = terrainH(x, z) - 1.5; BL[k].push([x, y, z, s, RB() * TAU]); city.solids.push([x, z, 9 * s]); c++;
    if (k === 7) city.lamps.push([x, y + 96 * s, z, 3.5, 0]); if (k === 4) city.lamps.push([x, y + 66 * s, z, 3, 0]);
    if (k === 3) city.chim.push([x, y + 60 * s, z, s]);
    if (RB() < .8) city.lamps.push([x + RB.r(-9, 9) * s, y + RB.r(3, 26) * s, z + RB.r(6, 10) * s, RB.r(2, 5), RB() < .34 ? 2 : 1]);
  }
  city.bld = []; BL.forEach((list, k) => { if (!list.length) return; const im = instanced(B[k], M.city, list.length); list.forEach(([x, y, z, s, a], i) => { im.setMatrixAt(i, m.compose(v3(x, y, z), q.setFromAxisAngle(up, a), v3(s, s, s))); im.setColorAt(i, tintOf(RB, .35)); im.geometry.attributes.aSeed.array[i] = RB() * 9; }); Gp.add(im); city.bld.push(im); });
  // 대로의 등불
  for (let z = -128; z > -1000; z -= 17) for (const s of [-1, 1]) { const x = roadX(z) + s * 13; city.lamps.push([x, terrainH(x, z) + 6, z, 2.6, 1]); }
  for (let i = 0; i < 90; i++) { const a = -PI / 2 + RB.r(-1.3, 1.3), d = RB.r(230, 1100), x = Math.cos(a) * d, z = Math.sin(a) * d; city.lamps.push([x, terrainH(x, z) + RB.r(2, 30), z, RB.r(2, 7), RB() < .4 ? 2 : 1]); }
}
