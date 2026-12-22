// ───────────────────────── 고철 파츠 18종 ─────────────────────────
// 각 파츠: geo(보이는 모양) + col(충돌체 목록) — 실루엣이 서로 다르다
const RUST = 0x5b3a2a, STEEL = 0x8d979c, DARK = 0x23282c, WHITE = 0xdfe8ee, BLUE = 0x1f6fd6, TEAL = 0x1f6f74, ORANGE = 0xb5561d, YELLOW = 0xb98a1e, RUBBER = 0x15171a, COPPER = 0xa0583a, GLOW = 0x49b4ff;
const mSteel = [.95, .42, .62, 0], mRust = [.6, .7, .95, 0], mPaint = [.15, .5, .62, 0], mPaintClean = [.05, .38, .42, 0], mRub = [0, .88, .12, 0], mDark = [.8, .55, .5, 0];
const box = (x, y, z, p, r) => ({ k: 'b', x, y, z, p, r }), cylc = (h, r, p, rt) => ({ k: 'c', h, r, p, r2: rt }), ball = (r, p) => ({ k: 's', r, p });

function tireGeo() { // 바퀴 (주인공의 바퀴와 같은 모양) — 축은 x
  const g = new Geo();
  const prof = [[.27, -.12], [.33, -.15], [.41, -.145], [.435, -.1], [.44, 0], [.435, .1], [.41, .145], [.33, .15], [.27, .12]];
  g.add(lathe(prof, 28), { r: [0, 0, PI / 2], c: RUBBER, m: mRub });
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, s = i % 2 ? 1 : -1; g.box(.15, .03, .055, { mat: new M4().makeRotationX(a).multiply(new M4().makeTranslation(s * .068, .441, 0)).multiply(new M4().makeRotationY(s * .5)), c: 0x1a1c1f, m: mRub, b: .008 }); }
  g.add(lathe([[.275, -.115], [.255, -.09], [.245, 0], [.255, .09], [.275, .115]], 24), { r: [0, 0, PI / 2], c: STEEL, m: [.9, .35, .5, 0], s: [1, 1, 1] });
  g.add(lathe([[.275, .115], [.255, .09], [.245, 0], [.255, -.09], [.275, -.115]], 24), { r: [0, 0, PI / 2], c: STEEL, m: [.9, .35, .5, 0] });
  for (const s of [-1, 1]) g.add(new THREE.TorusGeometry(.352, .014, 5, 34), { p: [s * .147, 0, 0], r: [0, PI / 2, 0], c: 0xe0a02c, m: [.05, .55, .35, 0] });
  g.cyl(.075, .075, .24, 12, { r: [0, 0, PI / 2], c: ORANGE, m: mPaint });
  g.cyl(.04, .04, .29, 6, { r: [0, 0, PI / 2], c: STEEL, m: mSteel });
  for (let i = 0; i < 5; i++) g.box(.09, .2, .055, { mat: new M4().makeRotationX(i / 5 * TAU).multiply(new M4().makeTranslation(0, .165, 0)), c: STEEL, m: [.9, .38, .5, 0] });
  return g.build();
}
const PARTS = [];
function defineParts() {
  const def = (name, size, geo, col, dens = 1) => PARTS.push({ name, size, geo, col, dens, id: PARTS.length });
  // 1 바퀴
  def('바퀴', [.9, 2.6], tireGeo(), [cylc(.15, .44, [0, 0, 0], [0, 0, PI / 2])], .6);
  // 2 톱니바퀴
  { const p = []; const n = 14; for (let i = 0; i < n; i++) { const a = i / n * TAU, w = TAU / n; for (const [f, r] of [[0, .78], [.2, .98], [.45, .98], [.65, .78]]) p.push([Math.cos(a + f * w) * r, Math.sin(a + f * w) * r]); }
    const holes = [[0, 0, .16]]; for (let i = 0; i < 6; i++) holes.push([Math.cos(i / 6 * TAU) * .48, Math.sin(i / 6 * TAU) * .48, .15]);
    const g = new Geo(); g.add(extrude(p, .2, holes, .03), { c: STEEL, m: mSteel }); g.cyl(.26, .26, .36, 14, { r: [PI / 2, 0, 0], c: DARK, m: mDark });
    def('톱니바퀴', [.7, 1.7], g.build(), [cylc(.13, .94, [0, 0, 0], [PI / 2, 0, 0])]); }
  // 3 I빔
  { const g = new Geo(); g.box(.62, .09, 3, { p: [0, .31, 0], c: RUST, m: mRust, b: .02 }); g.box(.62, .09, 3, { p: [0, -.31, 0], c: RUST, m: mRust, b: .02 }); g.box(.09, .6, 3, { c: RUST, m: mRust, b: 0 });
    for (const z of [-1.1, 0, 1.1]) for (const s of [-1, 1]) g.box(.24, .56, .06, { p: [s * .16, 0, z], c: RUST, m: mRust, b: 0 });
    def('I빔', [.8, 1.6], g.build(), [box(.31, .36, 1.5)], 1.3); }
  // 4 꺾인 배관
  { const g = new Geo(); const cu = new THREE.CatmullRomCurve3([v3(-1, -.7, 0), v3(-.35, -.7, 0), v3(.18, -.55, 0), v3(.38, 0, 0), v3(.38, .9, 0)]);
    g.add(new THREE.TubeGeometry(cu, 18, .24, 12), { c: TEAL, m: mPaint }); g.cyl(.36, .36, .1, 14, { p: [-1, -.7, 0], r: [0, 0, PI / 2], c: STEEL, m: mSteel }); g.cyl(.36, .36, .1, 14, { p: [.38, .92, 0], c: STEEL, m: mSteel });
    g.cyl(.2, .2, .11, 12, { p: [-1.003, -.7, 0], r: [0, 0, PI / 2], c: 0x050608, m: [0, 1, 0, 0] }); g.cyl(.2, .2, .11, 12, { p: [.38, .923, 0], c: 0x050608, m: [0, 1, 0, 0] }); g.cyl(.28, .28, .08, 14, { p: [.38, .3, 0], c: STEEL, m: mSteel });
    def('배관', [.8, 1.7], g.build(), [cylc(.45, .26, [-.6, -.7, 0], [0, 0, PI / 2]), cylc(.65, .26, [.38, .3, 0]), ball(.3, [.2, -.5, 0])], .7); }
  // 5 드럼통
  { const g = new Geo(); const r = .46; const pr = [[0, -.68], [r, -.68], [r + .03, -.65], [r, -.6], [r, -.26], [r + .035, -.22], [r, -.18], [r - .02, 0], [r, .18], [r + .035, .22], [r, .26], [r, .6], [r + .03, .65], [r, .68], [r - .05, .62], [0, .62]];
    g.add(lathe(pr, 20), { flat: true, c: ORANGE, m: mPaint, warp: p => { const k = Math.max(0, 1 - Math.hypot(p.x - .46, p.y - .05) * 1.8); p.x -= k * .22; } }); g.cyl(.07, .07, .06, 8, { p: [.2, .64, .1], c: STEEL, m: mSteel });
    def('드럼통', [.8, 1.5], g.build(), [cylc(.67, .46)], .5); }
  // 6 엔진 블록
  { const g = new Geo(); g.box(.9, .7, 1.3, { c: DARK, m: mDark, b: .06 }); for (const s of [-1, 1]) { g.box(.42, .5, 1.2, { p: [s * .42, .48, 0], r: [0, 0, -s * .6], c: STEEL, m: mSteel, b: .05 }); for (let i = 0; i < 4; i++) { g.cyl(.09, .11, .4, 8, { p: [s * .72, .72, -.45 + i * .3], r: [0, 0, -s * .9], c: COPPER, m: mSteel }); } g.box(.34, .12, 1.1, { p: [s * .58, .72, 0], r: [0, 0, -s * .6], c: 0x9c2d1f, m: mPaint, b: .03 }); }
    g.cyl(.3, .3, .1, 16, { p: [0, 0, .72], r: [PI / 2, 0, 0], c: STEEL, m: mSteel }); g.cyl(.17, .17, .12, 12, { p: [.28, .3, .72], r: [PI / 2, 0, 0], c: STEEL, m: mSteel }); g.cyl(.12, .12, .7, 10, { p: [0, .85, 0], r: [PI / 2, 0, 0], c: DARK, m: mDark });
    def('엔진', [.8, 1.5], g.build(), [box(.45, .35, .7), box(.72, .32, .6, [0, .5, 0])], 1.6); }
  // 7 프로펠러
  { const g = new Geo(); g.cyl(.2, .26, .4, 14, { c: DARK, m: mDark }); g.add(new THREE.SphereGeometry(.2, 12, 6, 0, TAU, 0, PI / 2), { p: [0, .2, 0], c: YELLOW, m: mPaint });
    for (let i = 0; i < 3; i++) g.add(new THREE.BoxGeometry(1.35, .05, .42, 8, 1, 2), { c: i === 1 ? WHITE : STEEL, m: i === 1 ? mPaint : mSteel, mat: new M4().makeRotationY(i / 3 * TAU), warp: p => { const u = (p.x + .675) / 1.35; p.z *= .5 + Math.sin(u * PI * .85 + .3) * .8; const a = .75 - u * .55, y = p.y, z = p.z; p.y = y * Math.cos(a) - z * Math.sin(a); p.z = y * Math.sin(a) + z * Math.cos(a); p.x += .85; if (i === 2 && u > .55) p.y += (u - .55) * .9; } });
    def('프로펠러', [.8, 1.9], g.build(), [cylc(.22, .24), box(.7, .1, .16, [.85, 0, 0]), box(.7, .1, .16, [-.42, 0, -.74], [0, TAU / 3, 0]), box(.7, .1, .16, [-.42, 0, .74], [0, -TAU / 3, 0])], .6); }
  // 8 위성 접시
  { const g = new Geo(); const pr = [], pi = []; for (let i = 0; i <= 7; i++) { const x = i / 7 * 1.15; pr.push([x, x * x * .42]); pi.unshift([x, x * x * .42 + .05]); } const w = p => { if (p.x > .6) p.y += (p.x - .6) * (p.z > 0 ? .5 : .1); };
    g.add(lathe(pr, 24), { c: 0x6f7d84, m: mPaint, warp: w }); g.add(lathe(pi, 24), { c: WHITE, m: mPaint, warp: w }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.cyl(.022, .022, 1, 5, { p: [Math.cos(a) * .38, .62, Math.sin(a) * .38], r: [Math.sin(a) * .85, 0, Math.cos(a) * .85], c: DARK, m: mDark }); } g.cyl(.11, .07, .2, 10, { p: [0, .95, 0], c: BLUE, m: mPaint }); g.cyl(.13, .13, .5, 10, { p: [0, -.22, 0], c: DARK, m: mDark });
    def('접시 안테나', [.8, 2.0], g.build(), [cylc(.14, .75, [0, .14, 0]), cylc(.08, 1.12, [0, .45, 0]), cylc(.25, .13, [0, -.22, 0])], .4); }
  // 9 집게 팔
  { const g = new Geo(); g.box(.34, 1.1, .34, { p: [0, -.45, 0], c: YELLOW, m: mPaint, b: .05 }); g.cyl(.24, .24, .42, 14, { p: [0, .16, 0], r: [PI / 2, 0, 0], c: DARK, m: mDark }); g.cyl(.24, .24, .42, 14, { p: [0, -1.05, 0], r: [PI / 2, 0, 0], c: DARK, m: mDark });
    for (const s of [-1, 1]) { g.box(.16, .55, .2, { p: [s * .28, .42, 0], r: [0, 0, -s * .7], c: STEEL, m: mSteel, b: .03 }); g.box(.14, .55, .18, { p: [s * .34, .86, 0], r: [0, 0, s * .45], c: STEEL, m: mSteel, b: .03 }); g.add(new THREE.ConeGeometry(.09, .3, 5), { p: [s * .2, 1.2, 0], r: [0, 0, s * .6], c: DARK, m: mDark }); } g.cyl(.05, .05, .9, 8, { p: [.24, -.45, 0], c: STEEL, m: [1, .2, .2, 0] });
    def('집게 팔', [.8, 1.6], g.build(), [box(.2, .75, .2, [0, -.4, 0]), box(.45, .42, .12, [0, .78, 0])], .9); }
  // 10 서스펜션 스프링
  { const g = new Geo(); class H extends THREE.Curve { getPoint(t, o = v3()) { const a = t * TAU * 5.5; return o.set(Math.cos(a) * .32, (t - .5) * 1.25, Math.sin(a) * .32); } } g.add(new THREE.TubeGeometry(new H(), 84, .06, 6), { c: 0x2a72b8, m: mPaint }); g.cyl(.13, .13, 1, 10, { p: [0, -.2, 0], c: DARK, m: mDark }); g.cyl(.07, .07, 1.5, 8, { p: [0, .1, 0], c: STEEL, m: [1, .18, .15, 0] }); for (const s of [-1, 1]) { g.cyl(.4, .4, .07, 16, { p: [0, s * .66, 0], c: STEEL, m: mSteel }); g.add(new THREE.TorusGeometry(.13, .05, 6, 12), { p: [0, s * .88, 0], c: STEEL, m: mSteel }); }
    def('스프링', [.8, 1.6], g.build(), [cylc(.7, .37)], .7); }
  // 11 제국 외장판 (휘고 찢어진 흰 세라믹)
  { const g = new Geo(); const bend = p => { p.y += -(p.x * p.x) * .28 + p.z * p.z * .06; if (p.x > .5 && p.z > .4) p.y += (p.x - .5) * (p.z - .4) * 1.6; }; g.add(new THREE.BoxGeometry(2, .1, 1.5, 10, 1, 8), { c: WHITE, m: mPaintClean, warp: bend }); g.add(new THREE.BoxGeometry(1.7, .03, .09, 10, 1, 1), { p: [0, .06, .35], c: BLUE, m: mPaintClean, warp: p => { p.z += .35; bend(p); p.z -= .35; } }); g.add(new THREE.BoxGeometry(1.7, .03, .03, 10, 1, 1), { p: [0, .06, .24], c: BLUE, m: mPaintClean, warp: p => { p.z += .24; bend(p); p.z -= .24; } }); for (const x of [-.7, 0, .7]) g.box(.08, .16, 1.35, { p: [x, -.13 - x * x * .28, 0], c: DARK, m: mDark, b: 0 });
    def('제국 외장판', [.9, 2.1], g.build(), [box(.5, .1, .74, [0, -.02, 0]), box(.28, .1, .74, [.76, -.14, 0], [0, 0, -.42]), box(.28, .1, .74, [-.76, -.14, 0], [0, 0, .42])], .4); }
  // 12 드론 잔해 (깨진 구체)
  { const g = new Geo(); g.add(new THREE.SphereGeometry(.7, 20, 12, .4, TAU - 1.5), { c: WHITE, m: mPaintClean }); g.add(new THREE.SphereGeometry(.62, 16, 10), { c: DARK, m: mDark, flat: true }); g.add(new THREE.TorusGeometry(.72, .05, 6, 28), { r: [PI / 2, 0, 0], c: BLUE, m: mPaintClean }); g.cyl(.2, .24, .16, 14, { p: [0, 0, .66], r: [PI / 2, 0, 0], c: 0x07090b, m: [.2, .1, 0, 0] }); for (const s of [-1, 1]) g.box(.7, .05, .32, { p: [s * 1, .12, -.1], r: [0, s * .4, s * .5], c: WHITE, m: mPaintClean }); g.box(.05, .5, .05, { p: [.2, .85, 0], r: [0, 0, -.4], c: DARK, m: mDark });
    def('드론 잔해', [.7, 1.5], g.build(), [ball(.7), box(.35, .06, .16, [1, .14, -.1], [0, .4, .5]), box(.35, .06, .16, [-1, .14, -.1], [0, -.4, -.5])], .6); }
  // 13 왕볼트와 너트
  { const g = new Geo(); g.cyl(.42, .42, .3, 6, { p: [0, .75, 0], c: STEEL, m: mSteel, flat: true }); g.cyl(.2, .2, 1.4, 12, { p: [0, 0, 0], c: STEEL, m: mSteel }); for (let i = 0; i < 9; i++) g.add(new THREE.TorusGeometry(.2, .028, 4, 12), { p: [0, -.62 + i * .1, 0], r: [PI / 2 + .1, 0, 0], c: STEEL, m: mSteel }); g.cyl(.4, .4, .26, 6, { p: [0, -.2, 0], r: [0, .4, 0], c: RUST, m: mRust, flat: true });
    def('볼트', [.6, 1.5], g.build(), [cylc(.7, .21), cylc(.16, .4, [0, .75, 0]), cylc(.14, .38, [0, -.2, 0])], 1.2); }
  // 14 트러스 (철골)
  { const g = new Geo(); const w = .34, L = 2.8; for (const x of [-1, 1]) for (const y of [-1, 1]) g.box(.09, .09, L, { p: [x * w, y * w, 0], c: YELLOW, m: mPaint, b: 0 }); for (let i = 0; i < 6; i++) { const z = -L / 2 + (i + .5) * L / 6, s = i % 2 ? 1 : -1, l = Math.hypot(2 * w, L / 6), a = Math.atan2(2 * w, L / 6); for (const k of [-1, 1]) { g.box(.05, .05, l, { p: [k * w, 0, z], r: [s * a, 0, 0], c: YELLOW, m: mPaint, b: 0 }); g.box(.05, .05, l, { p: [0, k * w, z], r: [0, s * a, 0], c: YELLOW, m: mPaint, b: 0 }); } }
    def('철골', [.8, 1.7], g.build(), [box(.38, .38, 1.4)], .5); }
  // 15 방열판
  { const g = new Geo(); for (let i = 0; i < 11; i++) g.box(1.3, .9, .035, { p: [0, 0, -.5 + i * .1], c: COPPER, m: [.95, .4, .5, 0], b: 0 }); for (const x of [-.45, 0, .45]) g.cyl(.07, .07, 1.25, 8, { p: [x, x ? .2 : -.2, 0], r: [PI / 2, 0, 0], c: STEEL, m: mSteel }); g.box(1.42, .12, 1.15, { p: [0, -.5, 0], c: DARK, m: mDark, b: .02 });
    def('방열판', [.7, 1.4], g.build(), [box(.7, .52, .56)], .9); }
  // 16 터빈 링
  { const g = new Geo(); g.add(lathe([[.92, -.2], [1.05, -.22], [1.08, 0], [1.05, .22], [.92, .2], [.9, 0], [.92, -.2]], 30), { c: STEEL, m: mSteel }); g.cyl(.22, .3, .4, 14, { c: DARK, m: mDark }); for (let i = 0; i < 12; i++) if (i % 5 !== 3) g.box(.66, .03, .2, { mat: new M4().makeRotationY(i / 12 * TAU).multiply(new M4().makeTranslation(.6, 0, 0)).multiply(new M4().makeRotationX(.7)), c: 0x9fb0ba, m: [.95, .3, .35, 0], b: 0 });
    def('터빈', [.7, 1.8], g.build(), [cylc(.21, 1.05)], .5); }
  // 17 케이블 릴
  { const g = new Geo(); for (const s of [-1, 1]) { g.cyl(.85, .85, .09, 22, { p: [0, s * .46, 0], c: TEAL, m: mPaint }); g.cyl(.2, .2, .1, 10, { p: [0, s * .47, 0], c: DARK, m: mDark }); } for (let i = 0; i < 7; i++) g.add(new THREE.TorusGeometry(.5 + (i % 2) * .03, .075, 6, 20), { p: [0, -.36 + i * .12, 0], r: [PI / 2, 0, 0], c: i % 3 ? 0x1b1d20 : ORANGE, m: mRub }); g.cyl(.48, .48, .8, 16, { c: 0x1b1d20, m: mRub });
    def('케이블 릴', [.7, 1.4], g.build(), [cylc(.05, .85, [0, .46, 0]), cylc(.05, .85, [0, -.46, 0]), cylc(.45, .55)], .7); }
  // 18 부유정 껍데기
  { const g = new Geo(); g.add(new THREE.BoxGeometry(1.5, .55, 3, 6, 3, 10), { c: WHITE, m: mPaint, warp: p => { const z = p.z / 1.5; const k = 1 - Math.max(0, Math.abs(z) - .35) ** 2 * 1.4; p.x *= k; if (p.y > 0) p.y += .28 * Math.max(0, 1 - (z + .1) ** 2 * 3.2) - Math.max(0, z - .3) * .25; p.x *= p.y > .2 ? .82 : 1; if (z > .5) p.y += (z - .5) * .3 * p.x; } }); g.box(.9, .26, 1, { p: [0, .47, -.15], c: 0x0a1216, m: [.3, .12, 0, 0], b: .1 }); g.box(1.56, .1, 2.2, { p: [0, -.08, 0], c: BLUE, m: mPaint, b: .03 }); for (const s of [-1, 1]) { g.cyl(.24, .3, .5, 12, { p: [s * .55, -.12, -1.4], r: [PI / 2, 0, 0], c: DARK, m: mDark }); g.box(.5, .06, .7, { p: [s * .92, .02, -.9], r: [0, s * .3, s * .15], c: WHITE, m: mPaint }); }
    def('부유정', [.9, 1.5], g.build(), [box(.72, .3, 1.4), box(.45, .15, .55, [0, .45, -.15])], .35); }
}

// 멀리 깔리는 고철 덩어리 3종 (저폴리)
function clumpGeo(seed, low) {
  const R = rng(seed), g = new Geo(), cols = [RUST, RUST, 0x47321f, DARK, 0x39464c, TEAL, ORANGE, 0x59656b, 0x3a2a22, 0x557480, 0x274b52];
  for (let i = 0; i < (low ? 14 : 24); i++) {
    const a = R() * TAU, d = Math.sqrt(R()) * 3.4, y = (1 - d / 3.6) * 1.3 * R() - .25, c = R.pick(cols), m = R() < .34 ? mRust : [.5, .6, .8, 0], e = [R() * PI, R() * PI, R() * PI], p = [Math.cos(a) * d, y, Math.sin(a) * d], k = low ? R() * .5 + (R() < .3 ? .42 : 0) : R();
    if (k < .3) g.box(R.r(.8, 2.2), R.r(.06, .2), R.r(.7, 1.7), { p, r: [R.r(-.5, .5), e[1], R.r(-.5, .5)], c, m, b: 0 });
    else if (k < .52) g.cyl(R.r(.14, .3), R.r(.14, .3), R.r(1, 3.4), low ? 3 : 6, { p, r: e, c, m });
    else if (k < .72) g.box(R.r(.4, 1), R.r(.4, .9), R.r(.4, 1.2), { p, r: e, c, m, b: 0 });
    else if (k < .84) g.add(new THREE.TorusGeometry(R.r(.35, .8), .13, low ? 3 : 4, low ? 6 : 9), { p, r: e, c: R() < .5 ? RUBBER : c, m });
    else if (k < .93) g.box(.16, .16, R.r(2, 4), { p, r: [R.r(-1.1, .2), e[1], 0], c, m, b: 0 });
    else g.cyl(R.r(.6, 1), R.r(.6, 1), .16, 8, { p, r: e, c, m });
  }
  return g.build();
}

// 발밑을 메우는 잔 조각: 휘어진 철판, 막대, 앵글, 너트, 전선 토막
function litterGeo(seed) {
  const R = rng(seed + 50), g = new Geo(), cols = [RUST, RUST, 0x3a2a22, 0x47321f, DARK, DARK, 0x39464c, 0x55636b, TEAL, 0x7d3a1c, 0x66727a, 0x5f7f8c, 0x274b52, 0x2a4a86, 0xa8741e];
  for (let i = 0; i < 17; i++) {
    const a = R() * TAU, d = Math.sqrt(R()) * 1.15, c = R.pick(cols), m = R() < .3 ? mRust : [.55, .5, R.r(.4, .85), 0], y = R.r(-.01, .05), p = [Math.cos(a) * d, y, Math.sin(a) * d], k = R(), yaw = R() * PI;
    if (k < .34) { const w = R.r(.1, .34), l = R.r(.12, .42), b = R.r(-.5, .5); g.box(w, .012, l, { p, r: [R.r(-.3, .3), yaw, R.r(-.35, .35)], c, m, b: 0 }); if (R() < .5) g.box(w * .8, .012, l, { p: [p[0] + Math.cos(yaw) * w * .8, y + b * w * .3, p[2] - Math.sin(yaw) * w * .8], r: [R.r(-.2, .2), yaw, b], c, m, b: 0 }); }
    else if (k < .56) g.cyl(R.r(.012, .03), R.r(.012, .03), R.r(.25, .8), 3, { p, r: [PI / 2 + R.r(-.35, .35), 0, yaw * 2], c, m });
    else if (k < .7) { const l = R.r(.3, .75); g.box(.055, .01, l, { p, r: [0, yaw, .2], c, m, b: 0 }); g.box(.01, .055, l, { p: [p[0], y + .03, p[2]], r: [0, yaw, .2], c, m, b: 0 }); }
    else if (k < .84) g.cyl(R.r(.03, .065), R.r(.03, .065), R.r(.03, .06), 6, { p: [p[0], y + .015, p[2]], r: [R.r(-.5, .5), yaw, R.r(-.5, .5)], c, m });
    else if (k < .93) g.box(R.r(.06, .15), R.r(.05, .11), R.r(.07, .2), { p, r: [R.r(-.5, .5), yaw, R.r(-.5, .5)], c, m, b: 0 });
    else g.add(new THREE.TorusGeometry(R.r(.05, .13), .013, 3, 8), { p: [p[0], y + .02, p[2]], r: [PI / 2 + R.r(-.4, .4), 0, 0], c: R() < .5 ? RUBBER : c, m });
  }
  return g.build();
}
