// ───────────────────────── 왕복선 편대: 카메라 위를 스쳐 유니플란트로 향한다 ─────────────────────────
const fleet = { ships: [] };
function haulerGeo() { // 길이 약 48m, 앞이 +z. 날개 아래 화물칸에 고철 더미를 매달고 간다
  const g = new Geo('hull'), R = rng(77), P = [1, .28, 0, 0], D = [1, .4, 0, 0], K = [0, .5, 0, 0], W = 0xf2f6fa, NAVY = 0x12305c, STL = 0x55677c;
  const both = f => { f(-1); f(1); };
  // 동체: 유선형 몸통 위에 갑판과 볼살을 겹쳐 층을 만든다
  g.add(new THREE.SphereGeometry(1, 40, 22), { warp: w => { const n = Math.max(0, w.z); w.set(w.x * 5.6 * (1 - .4 * n * n), w.y < 0 ? w.y * 2.3 : w.y * 3.1 * (1 - .35 * n * n), w.z * 24); }, c: W, m: P, u: [16, 9] });
  g.add(new THREE.SphereGeometry(1, 28, 12), { warp: w => { w.set(w.x * 6.1 * (1 - .3 * Math.max(0, w.z)), -.55 + Math.max(-.9, Math.min(.9, w.y * 1.5)) * .55, 1 + w.z * 21.4); }, c: NAVY, m: D, u: [16, 2] });
  g.add(extrude([[-2.6, -17], [-3.1, 2], [-1.7, 13], [1.7, 13], [3.1, 2], [2.6, -17]], 1.1, [], .3), { r: [PI / 2, 0, 0], p: [0, 3.35, -1], c: CER2, m: D });
  g.add(new THREE.SphereGeometry(1, 28, 14), { warp: w => { w.set(w.x * 2.7 * (1 - .25 * Math.max(0, w.z)), 1.75 + w.y * 1.75, 14.6 + w.z * 5.2); }, c: 0x071a31, m: [0, .06, 0, 0] }); // 조종석 유리
  for (const z of [12.2, 14.8, 17.2]) g.add(new THREE.TorusGeometry(1, .035, 4, 20, PI), { s: [2.62 - Math.abs(z - 14.2) * .12, 1.78 - Math.abs(z - 14.2) * .1, 2.4], p: [0, 1.8, z], c: W, m: K }); g.box(.16, .2, 9, { p: [0, 3.42, 14.6], r: [.02, 0, 0], c: W, m: K, b: .04 });
  for (let i = 0; i < 7; i++) g.box(3.4, .3, .5, { p: [0, 3.95, -15 + i * 1.15], r: [.5, 0, 0], c: STL, m: K, b: .06 }); // 등쪽 환기 살
  g.box(.42, .42, 15, { p: [0, 4.08, 1.5], c: UGLOW, m: [0, .4, 0, 1.7], b: .1 });
  // 수직 꼬리날개: 두 겹 판과 방향타, 끝등
  g.add(extrude([[-12, 0], [7, 0], [-3.4, 6.2], [-12.4, 8.6], [-15.6, 8.4]], .8, [], .16), { r: [0, -PI / 2, 0], p: [.4, 3.6, -3.5], c: W, m: D });
  both(s => { g.add(extrude([[-9.6, .8], [3.4, .8], [-4.3, 5.2], [-10.8, 6.8]], .16, [], .05), { r: [0, -PI / 2, 0], p: [s * .56 + .08, 3.6, -3.5], c: NAVY, m: D }); });
  g.add(extrude([[-16.6, 1.2], [-13, .6], [-16, 7.8], [-18.4, 7.6]], .5, [], .1), { r: [0, -PI / 2, 0], p: [.25, 3.6, -3.8], c: CER2, m: D }); g.box(.34, .34, 3.2, { p: [0, 12.3, -17.8], c: 0xff5a3c, m: [0, .4, 0, 3], b: .08 });
  both(s => {
    // 주날개: 본판, 겹판, 떨어진 뒷전 플랩, 앞전 파란 띠, 날개 끝 세움판
    g.add(extrude([[4, 10], [25, -8.4], [26, -13], [21, -13.4], [5, -8]].map(p => [p[0] * s, p[1]]), .8, [], .24), { r: [PI / 2, 0, 0], p: [0, .7, 0], c: W, m: D });
    g.add(extrude([[6.4, 5], [20, -7], [20, -10.6], [6.4, -6.4]].map(p => [p[0] * s, p[1]]), .3, [], .08), { r: [PI / 2, 0, 0], p: [0, 1.04, 0], c: CER2, m: D });
    g.add(extrude([[7.4, 1.4], [12, -2.6], [12, -6.4], [7.4, -5.2]].map(p => [p[0] * s, p[1]]), .2, [], .05), { r: [PI / 2, 0, 0], p: [0, 1.26, 0], c: NAVY, m: D });
    for (let i = 0; i < 3; i++) { const x = 7.6 + i * 6, dz = -9.2 - i * 1.75; g.box(5.2, .34, 2.5, { p: [s * x, .28, dz - .4], r: [.2, -s * .285, 0], c: i === 1 ? NAVY : CER2, m: K, b: .1 }); }
    { const a = v3(s * 4.6, .45, 9.9), b = v3(s * 25, .45, -8.2), L = a.distanceTo(b); g.box(.36, .36, L, { p: [(a.x + b.x) / 2, .42, (a.z + b.z) / 2], r: [0, Math.atan2(a.x - b.x, a.z - b.z), 0], c: UGLOW, m: [0, .4, 0, 1.6], b: .08 }); }
    g.add(extrude([[-3, -1.8], [2.4, -1.2], [-1.6, 5.4], [-4.8, 5.8]], .45, [], .12), { mat: new M4().makeTranslation(s * 25.6, .4, -10.4).multiply(new M4().makeRotationZ(-s * .24)).multiply(new M4().makeRotationY(-PI / 2)), c: W, m: D }); g.box(.34, .34, 3.2, { p: [s * 26.9 - .2, 5.98, -13.6], r: [0, 0, -s * .24], c: s > 0 ? 0x54ffc0 : 0xff5a3c, m: [0, .4, 0, 3.4], b: .08 });
    // 엔진: 흡입구 날개, 겹친 덮개, 뒤로 오므린 배기 꽃잎 12장
    const X = s * 14.5, z0 = -8, ty = .1; g.add(lathe([[2.1, 7.6], [2.75, 7.2], [3.05, 5.6], [3.05, 1.4]], 28), { r: [PI / 2, 0, 0], p: [X, ty, z0], c: W, m: P, u: [9, 1] }); g.add(lathe([[2.8, 1.5], [2.8, .9]], 28), { r: [PI / 2, 0, 0], p: [X, ty, z0], c: UGLOW, m: [0, .4, 0, 1.6] });
    g.add(lathe([[3.05, 1], [3.18, -2], [2.95, -5.2]], 28), { r: [PI / 2, 0, 0], p: [X, ty, z0], c: CER2, m: P, u: [9, 1] }); g.add(lathe([[2.95, -5.1], [2.5, -5.3], [2.5, -5.8]], 28), { r: [PI / 2, 0, 0], p: [X, ty, z0], c: STL, m: K });
    g.add(lathe([[2.1, 7.6], [1.9, 6.4], [1.9, 5]], 24), { r: [PI / 2, 0, 0], p: [X, ty, z0], c: STL, m: K }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; g.box(.5, 1.7, .08, { p: [X + Math.cos(a) * 1.05, ty + Math.sin(a) * 1.05, z0 + 5.6], r: [0, .5, a - PI / 2], c: 0x2a3a4c, m: K, b: 0 }); } g.add(new THREE.SphereGeometry(.62, 14, 8), { s: [1, 1, 1.6], p: [X, ty, z0 + 5.6], c: W, m: K }); g.add(new THREE.CircleGeometry(1.95, 20), { p: [X, ty, z0 + 5.2], c: 0x060d18, m: K });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = new M4().makeTranslation(X, ty, z0).multiply(new M4().makeRotationZ(a)).multiply(new M4().makeTranslation(0, 2.32, -7)).multiply(new M4().makeRotationX(-.16)); g.box(1.22, .2, 3, { mat: q, c: i % 2 ? CER2 : STL, m: K, b: .06 }); }
    g.add(lathe([[2.2, -8.2], [1.5, -6.2], [.1, -5.9]], 24), { r: [PI / 2, 0, 0], p: [X, ty, z0], c: 0x6fb4ff, m: [0, .4, 0, 5] }); g.add(new THREE.CircleGeometry(1.05, 20), { r: [0, PI, 0], p: [X, ty, z0 - 6.7], c: 0xe4f3ff, m: [0, .3, 0, 9] });
    g.box(.5, 2.4, 6.4, { p: [X, 3.3, z0 - .6], c: W, m: D, b: .2 }); g.box(7, 1.2, 4.4, { p: [s * 9.2, .5, z0 + .6], c: CER2, m: D, b: .3 });
    // 옆구리: 창문 줄과 겹 장갑판
    g.box(.3, .9, 15, { p: [s * 5.3, 1.25, 1], r: [0, 0, s * -.35], c: 0xa9bccd, m: [0, .3, 1.05, 0], u: [1, 1], k: 3, b: .08 });
    for (let i = 0; i < 4; i++) g.add(new THREE.SphereGeometry(1, 14, 8), { s: [.5, 1.25, 2.9], p: [s * (5.45 - (i === 0 ? .5 : 0)), -.1, 9.4 - i * 5.5], r: [.16, 0, 0], c: i % 2 ? W : CER2, m: K });
  });
  // 화물칸: 뼈대에 눌러 담은 고철 더미 세 뭉치
  const SC = [0xc26a34, 0x97502c, 0xd9803c, 0x76828e, 0xa9b4bc, 0xc8502a, 0x5a6876, 0xe0ac50];
  for (const z of [10, 1, -8]) {
    g.box(7.6, .5, 8, { p: [0, -2.5, z], c: CER2, m: K, b: .12 }); g.box(7.6, .4, 8, { p: [0, -6.5, z], c: STL, m: K, b: .12 });
    for (const x of [-3.6, 3.6]) for (const q of [-3.8, 0, 3.8]) g.box(.42, 4, .42, { p: [x, -4.5, z + q], c: CER2, m: K, b: .08 });
    for (const x of [-3.62, 3.62]) for (const k of [-1, 1]) g.box(.2, 5.2, .2, { p: [x, -4.5, z + k * 1.9], r: [.78 * k, 0, 0], c: STL, m: K, b: 0 });
    for (let i = 0; i < 46; i++) { const sz = R.r(.7, 2.3); g.box(sz * R.r(.5, 1.5), sz * R.r(.25, .9), sz * R.r(.5, 1.5), { p: [R.r(-2.9, 2.9), -4.5 + R.r(-1.5, 1.5), z + R.r(-3.3, 3.3)], r: [R() * 3, R() * 3, R() * 3], c: SC[Math.floor(R() * SC.length)], m: [0, .62, 0, .13], b: 0 }); }
    g.box(7.9, .42, .5, { p: [0, -2.62, z - 4.1], c: 0xffa53c, m: [0, .4, 0, 2.6], b: .08 }); both(s => g.box(.5, .3, 6, { p: [s * 3.95, -2.5, z], c: UGLOW, m: [0, .4, 0, 1.6], b: .06 }));
  }
  // 꼬리: 겹친 테두리, 파란 띠, 가운데 보조 분사구
  for (const [z, r, c, m] of [[-15.5, 1.03, NAVY, K], [-18, 1.05, STL, K], [-20, 1.09, UGLOW, [0, .4, 0, 1.5]]]) { const q = Math.sqrt(1 - (z / 24) ** 2) * r; g.add(new THREE.TorusGeometry(1, .06, 5, 36), { s: [5.6 * q, 2.75 * q, 4], p: [0, .35 * q, z], c, m }); }
  g.add(lathe([[2, 0], [2.15, -1.6], [1.9, -3.4]], 22), { s: [1.35, 1, .82], r: [PI / 2, 0, 0], p: [0, .2, -20.8], c: STL, m: K }); g.add(new THREE.CircleGeometry(1.7, 22), { s: [1.35, .82, 1], r: [0, PI, 0], p: [0, .2, -23.4], c: 0x0a1626, m: K }); both(s => g.add(new THREE.CircleGeometry(.62, 16), { r: [0, PI, 0], p: [s * 1.05, .2, -23.6], c: 0xbfe2ff, m: [0, .3, 0, 7] }));
  for (let i = 0; i < 5; i++) g.cyl(.05, .03, 2.6 + i * .3, 5, { p: [-1.4 + i * .7, 5.2, 6 - i * 1.2], r: [-.25, 0, 0], c: STL, m: K });
  return g.build();
}
// 날개 끝에서 길게 남는 비행운
function buildTrails() {
  const N = 26, C = fleet.ships.length * 2, n = C * N * 2, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), U = new Float32Array(n * 2), I = [];
  for (let c = 0; c < C; c++) for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const v = (c * N + i) * 2 + k; U[v * 2] = k; U[v * 2 + 1] = i / (N - 1); if (k === 0 && i < N - 1) I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uNoise: G.uNoise, uK: { value: 1 } }, vertexShader: `varying vec2 vU; varying float vD; void main(){ vU = uv; vec4 p = viewMatrix*vec4(position,1.); vD = -p.z; gl_Position = projectionMatrix*p; }`,
    fragmentShader: `varying vec2 vU; varying float vD; uniform sampler2D uNoise; uniform float uK; void main(){ float x = abs(vU.x*2.-1.), a = pow(1.-x,1.5); vec4 n = texture2D(uNoise, vec2(vU.x*.18,vU.y*1.7)); a *= smoothstep(0.,.03,vU.y)*pow(1.-vU.y,1.3)*mix(1.,.35+1.3*n.r,smoothstep(.05,.5,vU.y))*smoothstep(70.,300.,vD); gl_FragColor = vec4(vec3(1.,1.03,1.1)*1.5, clamp(a*.8*uK,0.,1.)); }` });
  const M = fleet.trail = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 8; M.visible = false; scene.add(M); fleet.trN = N;
}
const _t0 = v3(), _t1 = v3(), _t2 = v3(), _t3 = v3(), _t4 = v3();
function updateTrails(t) {
  const M = fleet.trail; M.visible = t > 1.9 && t < 11.4; if (!M.visible) return; const P = M.geometry.attributes.position, N = fleet.trN; let v = 0;
  for (const s of fleet.ships) { const o = s.userData.o, u = t - o[0]; for (const side of [-1, 1]) for (let i = 0; i < N; i++) { const k = i / (N - 1), a = Math.max(0, k * k * 2.3), q = u - a;
    if (!s.visible) { P.setXYZ(v++, 0, -9e3, 0); P.setXYZ(v++, 0, -9e3, 0); continue; }
    if (i === 0) { _t0.set(side * 26.6, .6, -14).applyMatrix4(s.matrixWorld); } else { path(q, FLP, _t0); path(q + .05, FLP, _t1); _t1.sub(_t0).normalize(); _t2.set(_t1.z, 0, -_t1.x).normalize(); _t0.addScaledVector(_t2, -o[1] + side * 26.6 * o[4]); _t0.y += o[2] + .6; _t0.addScaledVector(_t1, -14); }
    if (i === 0) { path(u, FLP, _t3); path(u + .05, FLP, _t1); _t1.sub(_t3).normalize(); } _t4.copy(_t0).sub(camera.position).cross(_t1).normalize(); const w = .3 + 4.4 * Math.pow(k, 1.25);
    P.setXYZ(v++, _t0.x + _t4.x * w, _t0.y + _t4.y * w, _t0.z + _t4.z * w); P.setXYZ(v++, _t0.x - _t4.x * w, _t0.y - _t4.y * w, _t0.z - _t4.z * w); } }
  P.needsUpdate = true;
}
function buildFleet() {
  const geo = haulerGeo(), T = []; { const a = new THREE.CylinderGeometry(1.5, .1, 1, 14, 1, true); a.translate(0, -.5, 0); a.rotateX(PI / 2); fleet.tg = a; }
  fleet.tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying float vV,vF; void main(){ vV = -position.z; vec3 n = normalize(normalMatrix*vec3(position.xy,0.)); vF = abs(n.z); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying float vV,vF; void main(){ float k = pow(1.-vV,3.)*vF*vF; gl_FragColor = vec4(mix(vec3(.25,.6,1.),vec3(.85,.95,1.),k)*k*1.7,1.); }` });
  // [시간 어긋남, 옆, 위, 앞뒤, 크기]
  for (const o of [[0, 0, 0, 0, 1], [.16, -78, -14, 0, .94], [.3, 74, 26, 0, 1.06], [.52, -30, 44, 0, .9], [.74, 40, -26, 0, 1]]) { const s = new THREE.Group(), m = new THREE.Mesh(geo, M.hull); m.castShadow = m.receiveShadow = false; s.add(m); for (const x of [-14.5, 14.5]) { const f = new THREE.Mesh(fleet.tg, fleet.tm); f.position.set(x, .2, -16.7); f.scale.set(1, 1, 120); f.renderOrder = 9; s.add(f); } s.scale.setScalar(o[4]); s.visible = false; s.userData.o = o; scene.add(s); fleet.ships.push(s); }
  // 해치로 내려가는 두 번째 편대: [시간 어긋남, 옆, 위, 크기]
  fleet.low = [[0, 0, 0, 1], [.17, 92, 24, .96], [.33, -58, -26, 1.04], [.56, 44, 44, .92]].map(o => { const s = new THREE.Group(), m = new THREE.Mesh(geo, M.hull); m.castShadow = m.receiveShadow = false; s.add(m); for (const x of [-14.5, 14.5]) { const f = new THREE.Mesh(fleet.tg, fleet.tm); f.position.set(x, .2, -16.7); f.scale.set(1, 1, 80); f.renderOrder = 9; s.add(f); } s.scale.setScalar(o[3]); s.visible = false; s.userData.o = o; scene.add(s); return s; });
  // 밑동 경고 불빛 고리: 편대가 다가가면 켜진다
  fleet.ringM = new THREE.MeshBasicMaterial({ color: 0xffffff }); fleet.rings = [[32, 10.5, 1.5], [60.8, 34, 1.25], [94.6, 74, 1.1]].map(([r, y, w]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 6, 72), fleet.ringM); m.rotation.x = PI / 2; m.position.y = y; m.visible = false; uni.group.add(m); return m; });
  buildTrails();
}
const FLP = [[1.9, [352, 676, 2900]], [2.75, [262, 602, 2255]], [3.6, [170, 716, 1840]], [5, [-40, 930, 1300]], [7, [-330, 1080, 860]], [10, [-760, 1090, 240]]], _f0 = v3(), _f1 = v3(), _f2 = v3();
const LOWP = [[9.7, [820, 1000, 790]], [10.1, [611, 955, 652]], [10.6, [414, 898, 513]], [11.2, [218, 844, 314]], [11.8, [88, 772, 128]], [12.2, [44, 728, 60]]];
function updateFleet(t) {
  for (const s of fleet.ships) { const o = s.userData.o, u = t - o[0]; s.visible = t > 1.9 && u < 9.9 && t < 12; if (!s.visible) continue; path(u, FLP, _f0); path(u + .05, FLP, _f1); path(u + .3, FLP, _f2);
    s.position.copy(_f0); s.up.set(0, 1, 0); s.lookAt(_f1); s.rotateZ(clamp(((_f2.x - _f1.x) / .25 - (_f1.x - _f0.x) / .05) * .0012, -.5, .5) + Math.sin(t * 1.1 + o[1]) * .03); s.translateX(-o[1]); s.position.y += o[2] + Math.sin(t * 1.7 + o[2]) * 1.2; s.updateMatrixWorld(true); }
  for (const s of fleet.low) { const o = s.userData.o, u = t - o[0]; s.visible = u > 9.72 && t < 12; if (!s.visible) continue; path(u, LOWP, _f0); path(u + .05, LOWP, _f1); path(u + .3, LOWP, _f2); const k = 1 - .78 * sstep(10.4, 12, u);
    s.position.copy(_f0); s.up.set(0, 1, 0); s.lookAt(_f1); s.rotateZ(Math.sin(t * 1.3 + o[1]) * .05 - .1 * Math.sign(o[1]) * k); s.translateX(-o[1] * k); s.position.y += o[2] * k + Math.sin(t * 1.9 + o[1]) * .8; s.updateMatrixWorld(true); }
  { const on = t > 10.3 && t < 12, k = sstep(10.3, 10.8, t) * (.55 + .45 * Math.sin(t * 9)); for (const m of fleet.rings) m.visible = on; if (on) fleet.ringM.color.setRGB(.5 + 4.2 * k, .17 + 1.35 * k, .03 + .12 * k); }
  updateTrails(t);
}
