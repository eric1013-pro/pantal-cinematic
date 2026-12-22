// ───────────────────────── 배출구 기계 장치: 테두리와 문 ─────────────────────────
const H_NAVY = 0x1d3f86, H_STEEL = 0x8fa0b2, H_DARK = 0x3c4a5a;
function hatchRing(g) {
  const at = (a, r, y) => new M4().makeRotationY(a).multiply(new M4().makeTranslation(0, y, r)), P = [1, .38, 0, 0], S = [0, .3, 0, 0];
  // 단이 진 테두리: 안쪽 경사 → 턱 → 배관 홈 → 장비 띠 → 바깥 경사
  hullLathe(g, [[HATCH_R + 1.4, -1.5], [14.9, -1.5], [15.1, -.75], [16.35, -.75], [16.55, -1.45], [19.5, -1.45], [19.75, -.95], [21.3, -.95], [22.6, .9], [21, 3.4]], 72, i => [CER, H_DARK, H_DARK, H_DARK, CER, CER2, CER3, CER2, CER2][i], P, 8);
  hullLathe(g, [[HATCH_R + .6, 3], [HATCH_R + .6, -.6]], 48, 0x5d6e7e, [1, .5, 0, 0], 6);
  // 안쪽 경사면의 사선 경고 띠
  { const n = 72, p = [], q = [], lk = new Geo('hull'); const arc = (i, arr) => { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, sk = .055, r0 = HATCH_R + .6, r1 = HATCH_R + 1.4, V = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], A = V(a0, r0, -.6), B = V(a1, r0, -.6), C = V(a1 + sk, r1, -1.5), D = V(a0 + sk, r1, -1.5); arr.push(...A, ...B, ...C, ...A, ...C, ...D); };
    for (let i = 0; i < n; i++) arc(i, i % 2 ? p : q); for (const [arr, c] of [[p, H_NAVY], [q, 0xf4f8fb]]) { const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(new Float32Array(arr), 3)); e.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(arr.length / 3 * 2), 2)); e.computeVertexNormals(); lk.add(e, { c, m: [0, .42, 0, 0] }); }
    uni.lockRing = new THREE.Mesh(lk.build(), M.hull); uni.lockRing.receiveShadow = true; uni.group.add(uni.lockRing); }
  // 문을 물고 있는 잠금쇠 16개: 풀릴 때 바깥으로 물러난다
  { const c = new Geo('hull'); c.box(1.15, .62, 1.7, { p: [0, 0, 0], c: 0xe9eff4, m: S, b: .14 }); c.box(.7, .3, 1.2, { p: [0, -.4, .1], c: H_NAVY, m: S, b: .08 }); c.box(.9, .5, .5, { p: [0, .1, -1], c: H_DARK, m: S, b: .08 }); c.box(.34, .06, .5, { p: [0, -.57, .1], c: 0xffb45a, m: [0, .4, 0, 2], b: 0 }); uni.claws = new THREE.InstancedMesh(c.build(), M.hull, 16); uni.claws.frustumCulled = false; uni.claws.castShadow = uni.claws.receiveShadow = true; uni.group.add(uni.claws); lockAt = -9; updateLock(0); }
  // 홈 속 배관과 푸른 도관, 고정쇠
  for (const [r, w, c, e] of [[15.45, .13, H_STEEL, 0], [15.78, .09, UGLOW, 1.5], [16.08, .13, H_STEEL, 0]]) g.add(new THREE.TorusGeometry(r, w, 6, 96), { p: [0, -.92, 0], r: [PI / 2, 0, 0], c, m: [0, .3, 0, e] });
  for (let i = 0; i < 48; i++) g.box(.2, .34, 1.15, { mat: at((i + .5) / 48 * TAU, 15.77, -1.02), c: H_DARK, m: S, b: .04 });
  // 장비 띠: 유압 장치, 환기구, 제어 상자가 번갈아 놓인다
  for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU, B = (x, y, z) => at(a, 18.02 + z, -1.45 + y).multiply(new M4().makeTranslation(x, 0, 0)), k = i % 3;
    if (k === 0) { // 유압 실린더 한 쌍
      g.box(3.3, .3, 2.5, { mat: B(0, -.12, 0), c: CER3, m: [1, .4, 0, 0], k: .45, b: .1 });
      for (const s of [-1, 1]) { g.cyl(.36, .36, 1.5, 10, { mat: B(s * .82, -.52, -.35).multiply(new M4().makeRotationX(PI / 2)), c: 0xe9eff4, m: S }); g.cyl(.17, .17, 2.3, 8, { mat: B(s * .82, -.52, .25).multiply(new M4().makeRotationX(PI / 2)), c: H_STEEL, m: S }); g.cyl(.41, .41, .16, 10, { mat: B(s * .82, -.52, .36).multiply(new M4().makeRotationX(PI / 2)), c: H_NAVY, m: S }); g.cyl(.41, .41, .16, 10, { mat: B(s * .82, -.52, -1.05).multiply(new M4().makeRotationX(PI / 2)), c: H_NAVY, m: S }); }
      g.box(2.6, .7, .3, { mat: B(0, -.5, 1.12), c: CER2, m: S, b: .08 });
    } else if (k === 1) { // 환기구: 틀과 기울어진 살
      for (const s of [-1, 1]) { g.box(.24, .5, 2.4, { mat: B(s * 1.5, -.2, 0), c: 0xe9eff4, m: S, b: .06 }); g.box(3.2, .5, .24, { mat: B(0, -.2, s * 1.14), c: 0xe9eff4, m: S, b: .06 }); }
      g.box(2.8, .06, 2.1, { mat: B(0, -.03, 0), c: 0x18222e, m: [0, .7, 0, 0], b: 0 }); for (let j = 0; j < 7; j++) g.box(2.8, .05, .34, { mat: B(0, -.22, -.9 + j * .3).multiply(new M4().makeRotationX(.75)), c: CER2, m: S, b: 0 });
    } else { // 남색 제어 상자
      g.box(2.9, .46, 2.1, { mat: B(0, -.2, 0), c: H_NAVY, m: [1, .34, 0, 0], k: .5, b: .14 }); g.box(1.5, .2, .9, { mat: B(-.4, -.5, -.3), c: CER, m: [1, .36, 0, 0], k: .8, b: .06 }); g.cyl(.3, .34, .26, 12, { mat: B(.95, -.52, .45), c: H_STEEL, m: S }); g.box(.9, .06, .1, { mat: B(-.3, -.46, .55), c: UGLOW, m: [0, .4, 0, 1.6], b: 0 }); g.box(.5, .06, .1, { mat: B(-.5, -.46, .78), c: 0xffffff, m: [0, .4, 0, .8], b: 0 });
    }
    for (const s of [-1, 1]) for (const z of [-1.25, 1.25]) g.cyl(.09, .09, .12, 6, { mat: B(s * 1.95, -.06, z), c: H_STEEL, m: S }); }
  // 바깥 턱의 지느러미와 경고등 받침
  for (let i = 0; i < 72; i++) g.box(.16, .5, 1.5, { mat: at(i / 72 * TAU, 20.55, -1.1), c: i % 6 ? CER2 : H_NAVY, m: S, b: .04 });
  for (let b = 0; b < 4; b++) { const a = PI / 2 - (b / 4 * TAU + .4); g.cyl(.75, .9, .5, 14, { mat: at(a, 19.6, -1.25), c: H_DARK, m: S }); g.cyl(.42, .55, .5, 14, { mat: at(a, 19.6, -1.68), c: 0xff9a2e, m: [0, .3, 0, 2.2] }); }
}
let lockAt = -9;
function updateLock(t) { // 12.8초: 잠금쇠가 차례로 물러나고, 고리가 한 칸 돌아 풀린다
  const x = clamp(t, 12.7, 14.6); if (x === lockAt) return; lockAt = x; const m = new M4();
  for (let i = 0; i < 16; i++) { const k = EASE.o3(clamp((x - 12.8 - i * .028) / .3)); uni.claws.setMatrixAt(i, m.makeRotationY((i * 2 + .5) / 32 * TAU).multiply(new M4().makeTranslation(0, -1.15 - .42 * Math.sin(k * PI * .5), 12.55 + 1.7 * k))); } uni.claws.instanceMatrix.needsUpdate = true;
  uni.lockRing.rotation.y = -kf(x, [[13.25, 0], [13.9, .3, 'io'], [14.05, .285, 'o']]);
}
function doorDetail(d, half, R0) { // 문 한 장: 뾰족한 끝이 z=0, 바깥 변이 z=R0
  const T = Math.tan(half), S = [0, .32, 0, 0], wedge = (z0, z1, ins, y, th, c, m, k) => { const w0 = Math.max(.02, z0 * T - ins), w1 = z1 * T - ins, e = extrude([[-w0, z0], [w0, z0], [w1, z1], [-w1, z1]], th, [], .05), u = e.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * k + .2, u.getY(j) * k); d.add(e, { r: [PI / 2, 0, 0], p: [0, y, 0], c, m }); };
  wedge(2.2, 11.7, .62, -.36, .28, CER2, [1, .36, 0, 0], .42); wedge(3.4, 6.3, .98, -.56, .22, CER, [1, .32, 0, 0], .6); wedge(8.9, 11.2, 1.35, -.56, .2, 0x4a78b8, [1, .34, 0, 0], .5);
  for (const s of [-1, 1]) { const E = z => new M4().makeRotationY(s * half * .965).multiply(new M4().makeTranslation(0, 0, z));
    for (let i = 0; i < 11; i++) d.box(.34, .36, .92, { mat: E(1.75 + i * .96).multiply(new M4().makeTranslation(-s * .2, -.36, 0)), c: i % 2 ? H_NAVY : 0xf4f8fb, m: S, b: .05 });               // 맞물리는 가장자리 경고 띠
    for (let i = 0; i < 6; i++) d.cyl(.09, .09, .12, 6, { mat: E(3 + i * 1.65).multiply(new M4().makeTranslation(-s * .62, -.54, 0)), c: H_STEEL, m: S });
    d.box(.26, .26, 7.6, { p: [s * .46, -.6, 7], c: 0xe9eff4, m: S, b: .04 });                                                                                                                      // 가운데 홈
    d.cyl(.24, .24, 1.7, 10, { p: [s * 1.75, -.78, 7.5], r: [PI / 2, 0, 0], c: 0xe9eff4, m: S }); d.cyl(.11, .11, 2.9, 8, { p: [s * 1.75, -.78, 8.6], r: [PI / 2, 0, 0], c: H_STEEL, m: S }); d.box(.5, .4, .4, { p: [s * 1.75, -.7, 10], c: CER2, m: S, b: .06 }); d.box(.7, .5, .3, { p: [s * 1.75, -.7, 6.6], c: H_DARK, m: S, b: .06 }); // 유압 팔
  }
  d.box(.3, .1, 7.2, { p: [0, -.6, 7], c: UGLOW, m: [0, .4, 0, 1.1], b: 0 }); for (let i = 0; i < 5; i++) d.box(1.1, .16, .22, { p: [0, -.68, 3.9 + i * 1.55], c: H_DARK, m: S, b: .04 });
  d.box(.5, .4, 1.1, { p: [0, -.44, 1.5], c: H_DARK, m: S, b: .08 }); d.box(.2, .1, .5, { p: [0, -.67, 1.5], c: 0xffb45a, m: [0, .4, 0, 1.8], b: 0 });                                                 // 잠금쇠
  for (let i = 0; i < 4; i++) { const z = 3.4 + i * 2.4; d.box(z * T * 1.7, .34, .26, { p: [0, .4, z], c: CER3, m: S, b: .05 }); } d.box(.34, .4, 9, { p: [0, .42, 6.8], c: CER3, m: S, b: .05 });         // 안쪽 뼈대
}
