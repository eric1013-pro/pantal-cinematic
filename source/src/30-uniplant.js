// ───────────────────────── 유니플란트: 구름 위에 떠 있는 기계 연꽃 ─────────────────────────
const HATCH_Y = 760, HATCH_R = 12.2, NDOOR = 8;
const uni = { group: new THREE.Group(), rings: [], coils: [], doors: [], ships: null };
const CER = 0xe9eff4, CER2 = 0xb9c8d6, CER3 = 0x7f93a8, UGLOW = 0x2f8dff;

function bez(p, t) { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]]; }
// 꽃잎 외판: 곡선을 따라 폭이 변하는 두께 있는 껍질
function petalSurf(curve, W, { u0 = -1, u1 = 1, v0 = 0, v1 = 1, off = 0, nu = 10, nv = 22, cup = .18 } = {}) {
  const pos = [], uv = [], idx = [];
  const width = v => W * Math.pow(Math.sin(PI * Math.pow(clamp(v * .93 + .07), .8)), .62) * (1 - .15 * v);
  for (let j = 0; j <= nv; j++) {
    const v = lerp(v0, v1, j / nv), a = bez(curve, v), b = bez(curve, Math.min(1, v + .01)), c = bez(curve, Math.max(0, v - .01));
    const tx = b[0] - c[0], ty = b[1] - c[1], tl = Math.hypot(tx, ty), nx = ty / tl, ny = -tx / tl; // 바깥쪽 법선
    for (let i = 0; i <= nu; i++) {
      const u = lerp(u0, u1, i / nu), w = width(v) * u, r = a[0], th = w / (r * .75 + 90), k = -cup * w * w / (W * 1.0) + off;
      const R2 = r + nx * k; pos.push(Math.sin(th) * R2, a[1] + ny * k, Math.cos(th) * R2); uv.push(u * W / 34, v * 7);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const petalW = (W, v) => W * Math.pow(Math.sin(PI * Math.pow(clamp(v * .93 + .07), .8)), .62) * (1 - .15 * v);
function petalPt(curve, W, u, v, off, cup = .18) { const a = bez(curve, v), b = bez(curve, Math.min(1, v + .01)), c = bez(curve, Math.max(0, v - .01)), tx = b[0] - c[0], ty = b[1] - c[1], tl = Math.hypot(tx, ty), nx = ty / tl, ny = -tx / tl, w = petalW(W, v) * u, r = a[0], th = w / (r * .75 + 90), k = -cup * w * w / W + off, R2 = r + nx * k; return [Math.sin(th) * R2, a[1] + ny * k, Math.cos(th) * R2]; }
// 외판 위로 솟은 골조: 두 가장자리 곡선 사이를 윗면과 옆벽으로 잇는다
function petalBeam(curve, W, A, B, n, o0, o1) {
  const pos = [], uv = [], q = (a, b, c, d, u) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(...u[0], ...u[1], ...u[2], ...u[0], ...u[2], ...u[3]); };
  for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n, a0 = A(k0), a1 = A(k1), b0 = B(k0), b1 = B(k1), P = (s, o) => petalPt(curve, W, s[0], s[1], o), v0 = i * .5, v1 = v0 + .5;
    q(P(a0, o1), P(b0, o1), P(b1, o1), P(a1, o1), [[.1, v0], [.9, v0], [.9, v1], [.1, v1]]); const X = (s, o, d) => { const w = [(s === 0 ? a0 : a1)[0], (s === 0 ? a0 : a1)[1]], z = s === 0 ? b0 : b1; const e = d < 0 ? w : z, f = d < 0 ? z : w; return petalPt(curve, W, e[0] + (e[0] - f[0]) * .45, e[1] + (e[1] - f[1]) * .45, o); };
    q(X(0, o0, -1), P(a0, o1), P(a1, o1), X(1, o0, -1), [[0, v0], [.1, v0], [.1, v1], [0, v1]]); q(P(b0, o1), X(0, o0, 1), X(1, o0, 1), P(b1, o1), [[.9, v0], [1, v0], [1, v1], [.9, v1]]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.computeVertexNormals(); return g;
}
function petalGeo(curve, W, th = 5) {
  const g = new Geo('hull');
  g.add(petalSurf(curve, W, { off: th }), { c: CER, m: [1.2, .34, 0, 0] });
  g.add(petalSurf(curve, W * .985, { off: -th }), { c: CER2, m: [1.2, .45, .16, 0] });
  for (const s of [-1, 1]) { g.add(petalSurf(curve, W, { u0: s * .975, u1: s * 1.0, off: th + .5, nu: 1 }), { c: UGLOW, m: [0, .4, 0, .9] }); g.add(petalSurf(curve, W, { u0: s * .72, u1: s * .74, v0: .1, v1: .82, off: th + 1.4, nu: 1 }), { c: 0x2a64b8, m: [0, .4, 0, .12] }); }
  g.add(petalSurf(curve, W, { u0: -.02, u1: .02, v0: .06, v1: .93, off: th + 2, nu: 1, nv: 30 }), { c: UGLOW, m: [0, .4, 0, 1.5] });
  const beam = (A, B, n, h, c, m) => { g.add(petalBeam(curve, W, A, B, n, th - .5, th + h), { c, m }); };
  for (const s of [-1, 1]) {
    beam(k => [s * .05, .05 + k * .88], k => [s * .1, .05 + k * .88], 16, 3.2, 0xf1f5f9, [1.2, .32, 0, 0]);                       // 가운데 등뼈 두 줄
    for (let i = 0; i < 6; i++) { const v0 = .1 + i * .125, w = .011 + .004 * (6 - i) / 6; beam(k => [s * (.1 + k * .8), v0 + .15 * k * k + .03 * k], k => [s * (.1 + k * .8), v0 + w * 2 * (1 - .6 * k) + .15 * k * k + .03 * k], 6, 2.5, i % 2 ? CER2 : 0xf1f5f9, [1.2, .34, 0, 0]); } // 잎맥
    g.add(petalSurf(curve, W, { u0: s > 0 ? .88 : -.965, u1: s > 0 ? .965 : -.88, v0: .02, v1: .97, off: th + .9, nu: 1 }), { c: CER3, m: [1.2, .5, 0, 0] });                          // 가장자리 테
    for (let i = 0; i < 5; i++) g.add(petalSurf(curve, W, { u0: s > 0 ? .15 : -.52, u1: s > 0 ? .52 : -.15, v0: .185 + i * .125, v1: .235 + i * .125, off: th + .8, nu: 3, nv: 2 }), { c: 0xb4c2d0, m: [1.2, .3, 1.05, 0], u: [2.3, 2.6] }); // 거주 구역 창문
  }
  return g.build();
}
function hullLathe(g, pts, seg, c, m, uk = 60) { // 각 단을 따로 만들어 모서리가 살아 있게
  let acc = 0; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); const q = lathe([a, b], seg), U = q.attributes.uv; const k = Math.max(4, Math.round(Math.max(a[0], b[0]) * TAU / uk)); for (let j = 0; j < U.count; j++) U.setXY(j, U.getX(j) * k, acc + U.getY(j) * l / 22); acc += l / 22; const mm = typeof m === 'function' ? m(i) : m, cc = typeof c === 'function' ? c(i) : c; g.add(q, { c: cc, m: mm }); }
}
function buildUniplant() {
  const U = uni.group; U.position.set(0, HATCH_Y, 0); scene.add(U);
  const mesh = (geo, par = U) => { const m = new THREE.Mesh(geo, M.hull); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  // 몸통
  { const g = new Geo('hull');
    const low = [[21, 1], [27, 4], [31, 12], [27, 22], [29, 40], [44, 70], [47, 78], [72, 116], [78, 122], [118, 160], [126, 164], [210, 206], [220, 208], [318, 238], [326, 242], [408, 264], [432, 282], [432, 300], [414, 309], [330, 314], [322, 322], [236, 326], [228, 338], [150, 344], [138, 372], [96, 384], [84, 430], [62, 446], [54, 560], [60, 572], [60, 590], [44, 602], [36, 760], [42, 768], [42, 784], [26, 800], [18, 940], [22, 946], [22, 956], [9, 968], [4, 1130], [.5, 1190]];
    const glow = new Set([5, 7, 9, 11, 13, 29, 33, 37]);
    hullLathe(g, low, 96, i => glow.has(i) ? UGLOW : i < 5 ? CER3 : i < 16 ? CER2 : CER, i => glow.has(i) ? [.5, .4, 0, 1.3] : [1, .38, i === 16 ? .95 : i > 12 ? .45 : i > 4 ? .3 : 0, 0]);
    mesh(g.build()); }
  // 밑동 지느러미
  { const g = new Geo('hull'); for (let i = 0; i < 16; i++) { const rt = new M4().makeRotationY(i / 16 * TAU); const s = [[30, 12], [60, 40], [150, 128], [300, 205], [330, 228], [260, 224], [120, 158], [70, 112], [40, 66]]; const e = extrude(s.map(p => [p[0], p[1]]), 3.2, [], .8); const uvs = e.attributes.uv; for (let j = 0; j < uvs.count; j++) uvs.setXY(j, uvs.getX(j) / 18, uvs.getY(j) / 18); g.add(e, { c: i % 2 ? CER : CER2, m: [1, .36, 0, 0], mat: rt }); g.box(.7, .7, 190, { c: UGLOW, m: [0, .4, 0, 1.2], b: 0, mat: rt.clone().multiply(new M4().makeRotationY(PI / 2)).multiply(new M4().makeTranslation(0, 100, 128)).multiply(new M4().makeRotationX(-.74)) }); } mesh(g.build()); }
  // 꽃잎 네 겹
  const tier = (n, curve, W, th, a0) => { const geo = petalGeo(curve, W, th), im = new THREE.InstancedMesh(geo, M.hull, n), m = new M4(); for (let i = 0; i < n; i++) im.setMatrixAt(i, m.makeRotationY((i + a0) / n * TAU)); U.add(im); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; return im; };
  uni.petals = [
    tier(10, [[300, 312], [480, 296], [640, 372], [668, 560]], 128, 5, 0),
    tier(10, [[232, 330], [372, 330], [470, 470], [440, 700]], 100, 4.5, .5),
    tier(8, [[140, 352], [240, 372], [292, 560], [226, 860]], 74, 4, 0),
    tier(12, [[300, 238], [430, 206], [540, 180], [590, 70]], 62, 4, .5)];
  // 떠 있는 바깥 고리
  for (const [r, y, n, span, h, w, sp] of [[790, 330, 14, .34, 16, 34, .006], [860, 300, 9, .3, 9, 18, -.01]]) {
    const g = new Geo('hull'); for (let i = 0; i < n; i++) { const a0 = i / n * TAU; const ring = (R1, R2, y1, y2, c, m) => { const q = lathe([[R1, y1], [R2, y2]], 10); const p = q.attributes.position, u = q.attributes.uv; for (let j = 0; j < p.count; j++) { const t = u.getX(j) * span * TAU / n * 2 + a0, R = lerp(R1, R2, u.getY(j)); p.setXYZ(j, Math.sin(t) * R, p.getY(j), Math.cos(t) * R); u.setXY(j, u.getX(j) * 9, u.getY(j) * 1.5); } q.computeVertexNormals(); g.add(q, { c, m }); };
      ring(r - w, r - w, -h, -h * .25, CER2, [1, .4, .5, 0]); ring(r - w, r - w, -h * .25, h * .25, UGLOW, [.5, .4, 0, 1.1]); ring(r - w, r - w, h * .25, h, CER2, [1, .4, .5, 0]); ring(r - w, r - w + 1, h, h, CER, [1, .3, 0, 0]); ring(r - w, r + w * .3, h, h, CER, [1, .3, .2, 0]); ring(r + w * .3, r + w, h, 0, CER, [1, .3, .5, 0]); ring(r + w, r + w * .3, 0, -h, CER2, [1, .4, .2, 0]); ring(r + w * .3, r - w, -h, -h, CER2, [1, .4, 0, 0]); }
    const m = mesh(g.build()); m.position.y = y; m.userData.sp = sp; uni.rings.push(m);
  }
  // 반중력 코일
  for (const [r, y, w] of [[58, 34, 2.2], [92, 74, 2.8], [142, 112, 3.4]]) { const g = new Geo('hull'); g.add(new THREE.TorusGeometry(r, w, 6, 90), { r: [PI / 2, 0, 0], c: CER, m: [0, .3, 0, 0], s: [1, 1, 1] }); g.add(new THREE.TorusGeometry(r, w * .5, 6, 90), { p: [0, -w * .9, 0], r: [PI / 2, 0, 0], c: UGLOW, m: [.5, .3, 0, 1.3], u: [30, 1] }); for (let i = 0; i < 12; i++) g.box(w * 3, w * 3, w * 5, { mat: new M4().makeRotationY(i / 12 * TAU).multiply(new M4().makeTranslation(r, 0, 0)), c: CER2, m: [0, .4, 0, 0], b: w * .4 }); const m = mesh(g.build()); m.position.y = y; uni.coils.push(m); }
  // 도시 첨탑
  { const g = new Geo('hull'); g.add(new THREE.CylinderGeometry(.34, .5, 1, 6, 1), { p: [0, .5, 0], c: CER, m: [.6, .32, .85, 0], u: [3, 3], flat: true }); g.add(new THREE.CylinderGeometry(.05, .34, .35, 6, 1), { p: [0, 1.17, 0], c: CER, m: [0, .32, 0, 0], flat: true }); g.cyl(.36, .36, .03, 6, { p: [0, .86, 0], c: UGLOW, m: [0, .3, 0, 2] }); const R = rng(77), n = 190, im = new THREE.InstancedMesh(g.build(), M.hull, n), m = new M4(), q = new Q4();
    for (let i = 0; i < n; i++) { const r = Math.sqrt(R.r(.13, .98)) * 398, a = R() * TAU, h = R.r(18, 60) + 95 * Math.exp(-(((r - 180) / 70) ** 2)) * R(), w = R.r(9, 20), y = r > 326 ? 306 : r > 232 ? 318 : 334; im.setMatrixAt(i, m.compose(v3(Math.cos(a) * r, y, Math.sin(a) * r), q.setFromAxisAngle(v3(0, 1, 0), R() * TAU), v3(w, h, w))); } U.add(im); im.frustumCulled = false; }
  // 배출구: 테두리, 8장 문, 내부 통로
  { const g = new Geo('hull');
    hatchRing(g);
    // 내부
    for (let i = 0; i < 7; i++) hullLathe(g, [[HATCH_R + .5, 3 + i * 5 + 4.2], [HATCH_R + .5, 3 + i * 5]], 40, i % 2 ? 0x33414f : 0x46586a, [1, .55, 0, 0], 5);
    for (let i = 0; i < 6; i++) hullLathe(g, [[HATCH_R + .42, 7.9 + i * 5], [HATCH_R + .42, 7.25 + i * 5]], 40, UGLOW, [0, .4, 0, 1.4], 5);
    g.add(new THREE.CircleGeometry(HATCH_R + 1, 40), { p: [0, 38, 0], r: [PI / 2, 0, 0], c: 0xbfe2ff, m: [0, .5, 0, 1.1] });
    mesh(g.build());
    const a = new Geo('hull'); a.box(1.1, .5, .5, { c: 0xffffff, m: [0, .4, 0, 1], b: .1 }); const n = 32, im = uni.beacons = new THREE.InstancedMesh(a.build(), new THREE.MeshBasicMaterial({ color: 0xffffff }), n), m = new M4(); for (let i = 0; i < n; i++) { im.setMatrixAt(i, m.makeRotationY(i / n * TAU).multiply(new M4().makeTranslation(0, -1.62, 14.25))); im.setColorAt(i, new Col(1, 1, 1)); } U.add(im); im.frustumCulled = false;
    // 문: 바깥 변을 축으로 아래로 열리는 부채꼴
    const half = PI / NDOOR, R0 = HATCH_R + .3, d = new Geo('hull');
    const sh = [[0, .0], [Math.sin(half) * R0 * .985, Math.cos(half) * R0], [0, R0 * 1.0], [-Math.sin(half) * R0 * .985, Math.cos(half) * R0]];
    const e = extrude(sh, .5, [], .06); const uvs = e.attributes.uv; for (let j = 0; j < uvs.count; j++) uvs.setXY(j, uvs.getX(j) / 3, uvs.getY(j) / 3);
    d.add(e, { r: [PI / 2, 0, 0], p: [0, 0, 0], c: CER, m: [1, .36, 0, 0] });
    doorDetail(d, half, R0);
    const dg = d.build(); dg.translate(0, 0, -R0 * Math.cos(half));
    for (let i = 0; i < NDOOR; i++) { const pv = new THREE.Group(), m2 = new THREE.Mesh(dg, M.hull); pv.add(m2); const th = i / NDOOR * TAU; pv.position.set(Math.sin(th) * R0 * Math.cos(half), 0, Math.cos(th) * R0 * Math.cos(half)); pv.rotation.y = th; pv.rotation.order = 'YXZ'; U.add(pv); uni.doors.push(pv); m2.castShadow = true; }
    uni.doorHinge = R0 * Math.cos(half); }
  // 왕복선
  { const g = new Geo('hull'); g.add(new THREE.SphereGeometry(1, 12, 8), { s: [1.2, .7, 4.2], c: CER, m: [0, .3, 0, 0] }); g.box(4.4, .14, 1.6, { p: [0, 0, -1.4], c: CER2, m: [0, .3, 0, 0], b: .04 }); g.box(.6, .2, 2.2, { p: [0, 0, -5], c: UGLOW, m: [0, .3, 0, 9], b: 0 }); uni.ships = new THREE.InstancedMesh(g.build(), M.hull, 26); uni.ships.frustumCulled = false; U.add(uni.ships); const R = rng(5); uni.shipD = Array.from({ length: 26 }, (_, i) => ({ r: R.r(520, 1050), y: R.r(180, 620), a: R() * TAU, s: R.r(.02, .05) * R.sgn(), k: R.r(1.6, 3.4) })); }
}
const _m = new M4(), _q = new Q4(), _p = v3(), _s = v3(), _e = new E3();
let doorA = 0;
function updateUniplant(t) {
  for (const r of uni.rings) r.rotation.y = t * r.userData.sp;
  uni.coils.forEach((c, i) => { c.rotation.y = t * (i % 2 ? -.12 : .09); c.position.y = [34, 74, 112][i] + Math.sin(t * .7 + i * 2) * 1.6; });
  uni.shipD.forEach((s, i) => { const a = s.a + t * s.s; _p.set(Math.cos(a) * s.r, s.y + Math.sin(t * .3 + i) * 8, Math.sin(a) * s.r); _q.setFromEuler(_e.set(0, -a + (s.s > 0 ? 0 : PI), .25 * Math.sign(s.s), 'YXZ')); uni.ships.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(s.k))); });
  uni.ships.instanceMatrix.needsUpdate = true;
  uni.doors.forEach((d, i) => { d.rotation.x = doorA; }); updateLock(t);
}
