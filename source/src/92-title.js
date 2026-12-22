// ───────────────────────── 타이틀: 자석에 끌려온 고철이 하늘에서 PANTAL로 결합한다 ─────────────────────────
const title = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(30, 1, .1, 80), bars: [], dim: 0, c: v3(), r: v3() };
// 글자 = 이음선이 보이는 두꺼운 판 조각들. [폭, 조각들], 높이 2
const GL = (() => {
  const S = .46, r = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], A = core => { const o = y => .27 * y, n = y => S + .04 + .27 * y, W = 1.56, m = p => p.map(([x, y]) => [W - x, y]).reverse(), seg = (a, b) => [[o(a), a], [n(a), a], [n(b), b], [o(b), b]]; const L = [seg(0, .56), seg(.6, 1.02)], top = [[o(1.06), 1.06], [W - o(1.06), 1.06], [W - .54, 2], [.54, 2]]; return [W, [...L, ...L.map(m), top, ...(core ? [] : [[[n(.36) + .04, .36], [W - n(.36) - .04, .36], [W - n(.72) - .04, .72], [n(.72) + .04, .72]]])], core]; };
  return [
    [1.42, [r(0, 0, S, .64), r(0, .68, S, 1.32), r(0, 1.36, S, 2), r(.5, 1.58, .92, 2), [[.96, 1.58], [.98, 1.4], [1.42, 1.4], [1.42, 1.78], [1.2, 2], [.96, 2]], [[.96, .74], [1.2, .74], [1.42, .96], [1.42, 1.36], [.98, 1.36], [.96, 1.16]], r(.5, .74, .92, 1.16)]],
    A(true),
    [1.52, [r(0, 0, S, .98), r(0, 1.02, S, 2), r(1.06, 0, 1.52, .98), r(1.06, 1.02, 1.52, 2), [[.5, 1.16], [.74, .6], [.74, 1.4], [.5, 1.96]], [[.78, .5], [1.02, .04], [1.02, .8], [.78, 1.3]]]],
    [1.5, [r(0, 1.56, .5, 2), r(.54, 1.56, .96, 2), r(1, 1.56, 1.5, 2), r(.52, .8, .98, 1.52), r(.52, 0, .98, .76)]],
    A(false),
    [1.26, [r(0, 1.3, S, 2), r(0, .48, S, 1.26), r(0, 0, S, .44), r(.5, 0, .86, .44), r(.9, 0, 1.26, .44)]]
  ];
})();
const TGAP = .22;
function buildTitle() {
  const S = title.scene, R = rng(2133), Q = title.bars; S.environment = lights.envSky; S.environmentIntensity = .3;
  const key = new THREE.DirectionalLight(0xffe9cf, 1.5); key.position.set(-5, 7, 3.4); const rim = new THREE.DirectionalLight(0x35b7ff, 1.3); rim.position.set(5, -5, 2.4); title.sweep = new THREE.PointLight(0xfff1dc, 0, 9, 1.4); S.add(key, rim, title.sweep); title.key = key; title.rim = rim; title.root = new THREE.Group(); S.add(title.root);
  const add = { transparent: true, depthWrite: false, fog: false, blending: 5, blendSrc: 201, blendDst: 201, blendSrcAlpha: 200, blendDstAlpha: 201 }; // 빛은 더하되 배경을 가리지 않는다
  const white = [0xe8e6df, 0xcfd4d4, 0xdcd8cd, 0xaab4b8], acc = [0x1f5fc0, 0xd8501a, 0x1f7d86, 0xd99a1f]; let n = 0;
  const rowW = L => L.reduce((s, l) => s + GL[l][0], 0) + TGAP * (L.length - 1), W1 = rowW([0, 1, 2, 3, 4, 5]), WA = rowW([0, 1, 2]), WB = rowW([3, 4, 5]); title.W1 = W1; title.W2 = Math.max(WA, WB); let x1 = -W1 / 2, xa = -WA / 2, xb = -WB / 2;
  const push = (m, gl, e1, e2, at, o = {}) => { let side = e1.x + R.r(-3, 3); if (Math.abs(side) < 2.4) side = (side < 0 ? -1 : 1) * R.r(2.4, 4); title.root.add(m); Q.push({ m, gl, e1, e2, e: v3(), s: v3(side * 1.25 + R.r(-2.5, 2.5), R.r(-9, -6.5), R.r(-3, 2.5)), sw: R.r(.6, 1.7) * R.sgn(), r: new E3(R.r(-5, 5), R.r(-5, 5), R.r(-6, 6)), at, at0: at, v: v3(R.r(-.8, .8), R.r(.2, 1.4), R.r(-.2, .6)), w: v3(R.r(-3, 3), R.r(-3, 3), R.r(-3, 3)), drop: 61.3 + R() * .5, ...o }); };
  GL.forEach(([w, P, core], li) => {
    const row = li < 3 ? 0 : 1, ox2 = row ? xb : xa, oy2 = row ? -2.36 : 0;
    P.forEach((poly, pi) => {
      const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length, loc = poly.map(([x, y]) => [x - cx, y - cy]), g = new Geo(), hot = (li * 5 + pi * 3) % 7 === 2, c = hot ? acc[(li + pi) % 4] : white[(li + pi * 2) % 4], D = .36 + (n % 3) * .045;
      g.add(extrude(loc, D, [], .035), { c, m: [.4, .42, hot ? .54 : .5 + (n % 4) * .035, 0] });
      const inset = loc.map(([x, y]) => [x * .66, y * .72]); if (n % 3 !== 1) g.add(extrude(inset, .05, [], .012), { p: [0, 0, D / 2 + .012], c: hot ? c : n % 2 ? 0x9ba5a8 : 0x5e6a70, m: [.75, .38, .56, 0] });
      loc.forEach(([x, y]) => g.cyl(.026, .026, .05, 7, { p: [x * .83, y * .86, D / 2 + .01], r: [PI / 2, 0, 0], c: 0x59656c, m: [.9, .35, .35, 0] }));
      const m = new THREE.Mesh(g.build(), M.titleM), gm = new THREE.MeshBasicMaterial({ color: 0, ...add }), gl = new THREE.Mesh(extrude(loc.map(([x, y]) => [x + Math.sign(x) * .035, y + Math.sign(y) * .035]), .04, [], 0), gm); gl.position.z = -.17; m.add(gl);
      push(m, gl, v3(x1 + cx, cy - 1, 0), v3(ox2 + cx, cy - 1 + oy2, 0), 57.42 + li * .13 + pi / P.length * .3 + R.r(-.04, .04)); n++;
    });
    if (core) { // A의 가운데: T BO의 코어와 같은 호박색 등
      const g = new Geo(); g.add(new THREE.TorusGeometry(.225, .05, 10, 28), { c: 0x59656c, m: [.9, .3, .3, 0] }); g.cyl(.2, .2, .2, 24, { r: [PI / 2, 0, 0], p: [0, 0, -.02], c: 0x1a2026, m: [.6, .4, .1, 0] }); g.cyl(.15, .15, .06, 24, { r: [PI / 2, 0, 0], p: [0, 0, .09], c: 0xffb43c, m: [0, .4, 0, 3.2] });
      const m = new THREE.Mesh(g.build(), M.titleM), gm = new THREE.MeshBasicMaterial({ color: 0, ...add }), gl = new THREE.Mesh(new THREE.CircleGeometry(.3, 24), gm); gl.position.z = -.12; m.add(gl); m.scale.setScalar(1.12); push(m, gl, v3(x1 + w / 2, -.5, .27), v3(ox2 + w / 2, -.5 + oy2, .27), 58.5, { core: true }); }
    x1 += w + TGAP; if (row) xb += w + TGAP; else xa += w + TGAP;
  });
  // 함께 끌려오는 잔조각
  { const N = 150, g = scrapGeos()[3], im = title.bits = instanced(g, M.titleM, N); title.bitD = Array.from({ length: N }, (_, i) => { const b = Q[Math.floor(R() * Q.length)]; im.setColorAt(i, tintOf(R, .4)); im.geometry.attributes.aSeed.array[i] = R() * 9; return { b, o: v3(R.r(-.3, .3), R.r(-.3, .3), R.r(-.1, .2)), s: v3(R.r(-9, 9), R.r(-9, -5.5), R.r(-4, 3)), at: b.at0 + R.r(-.35, .2), sw: R.r(1, 3) * R.sgn(), k: R.r(.07, .24), r: R.r(-9, 9) }; }); title.root.add(im); }
  // 판이 맞물릴 때마다 튀는 용접 불꽃
  { const O = [], V = [], T = [], K = [], I = []; let v = 0; for (const b of Q) { const n = b.core ? 34 : 11; for (let i = 0; i < n; i++) { const a = R() * TAU, s = R.r(1.2, b.core ? 5.5 : 4), o = [b, R.r(-.2, .2), R.r(-.24, .24)], vel = [Math.cos(a) * s, Math.sin(a) * s + 1.1, R.r(.2, 2.4)], tm = [b.at0 + R.r(0, .05), R.r(.3, .85), R.r(.006, .012)]; for (const [e, w] of [[0, -1], [0, 1], [1, 1], [1, -1]]) { O.push(o); V.push(...vel); T.push(...tm); K.push(e, w); } I.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; } }
    const g = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); at('position', new Array(v * 3).fill(0), 3); at('aV', V, 3); at('aT', T, 3); at('uv', K, 2); g.setIndex(I); title.spO = O;
    title.spM = new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: { uS: { value: 0 }, uE: { value: 1 } }, vertexShader: `attribute vec3 aV,aT; uniform float uS; varying float vK,vW,vH; vec3 at(float a){ return position+aV*(1.-exp(-a*2.2))/2.2+vec3(0.,-3.4*a*a,0.); } void main(){ float a = uS-aT.x; vK = a<0.||a>aT.y ? 0. : 1.-a/aT.y; vW = uv.y; vH = uv.x; if(vK<=0.){ gl_Position = vec4(2.,2.,2.,1.); return; } vec4 p = modelViewMatrix*vec4(at(a),1.), q = modelViewMatrix*vec4(at(max(0.,a-.05-.09*vK)),1.); vec2 d = normalize(p.xy-q.xy+vec2(1e-5)); vec4 m = mix(q,p,uv.x); m.xy += vec2(-d.y,d.x)*uv.y*aT.z*(1.4+1.2*vK)*(.35+.65*uv.x); gl_Position = projectionMatrix*m; }`, fragmentShader: `varying float vK,vW,vH; uniform float uE; void main(){ float h = vK*vH*vH; vec3 c = mix(vec3(1.,.2,.02),vec3(1.,.66,.26),smoothstep(.05,.7,h)); gl_FragColor = vec4(c*exp(-vW*vW*5.)*vH*vH*(.5+vK)*(1.6+4.2*h)*uE*smoothstep(0.,.25,vK),1.); }` });
    const m = title.sp = new THREE.Mesh(g, title.spM); m.frustumCulled = false; m.renderOrder = 9; title.root.add(m); title.spTwo = null; }
  title.camera.position.z = 11;
}
const _tm = new M4(), _tq = new Q4(), _te = new E3(), _tp = v3(), _ts = v3();
function titlePath(s, e, sw, k, o) { const u = k * k * (1.6 - .6 * k), a = Math.sin(k * PI) * sw; o.lerpVectors(s, e, u); o.x += a * Math.cos(k * 7 + sw); o.z += a * .8 * Math.sin(k * 7 + sw); return o; }
function updateTitle(t) { // 60초 뒤에도 시간이 이어진다
  if (t < 56.6 || t > 64.5) { title.dim = 0; return false; } const c = title.camera; c.aspect = view.aspect; c.updateProjectionMatrix(); const H = 11 * Math.tan(15 * PI / 180), Wd = H * view.aspect, two = view.aspect < 1, s = two ? Math.min(H * .165, Wd * 1.7 / title.W2) : Math.min(.7, Wd * 1.7 / title.W1), ty = two ? H * .77 - s : H * .4;
  title.root.scale.setScalar(s); title.root.position.set(0, ty, 0); title.root.rotation.set(0, Math.sin((t - 58.6) * .5) * .07, 0); const lit = sstep(58.46, 58.62, t), all = t > 58.5 ? Math.exp(-(t - 58.5) * 3.4) : 0, gone = 1 - sstep(61.3, 62, t);
  for (const b of title.bars) { b.e.copy(two ? b.e2 : b.e1); const k = clamp((t - b.at + .95) / .95), hit = t > b.at ? t - b.at : -1; let fl = hit >= 0 ? Math.exp(-hit * 6) : 0; titlePath(b.s, b.e, b.sw, k, b.m.position); const q = 1 - sstep(0, 1, k ** 1.6); b.m.rotation.set(b.r.x * q, b.r.y * q, b.r.z * q); if (hit >= 0) b.m.position.z -= Math.sin(Math.min(1, hit * 5) * PI) * .09; b.m.visible = k > .01;
    if (t > b.drop) { const d = t - b.drop; b.m.position.x += b.v.x * d; b.m.position.y += b.v.y * d - 5.2 * d * d; b.m.position.z += b.v.z * d; b.m.rotation.set(b.w.x * d, b.w.y * d, b.w.z * d); fl = 0; }
    const g = k >= 1 ? (.16 + lit * .62 + fl * 2.6 + all * 1.6) * (t > b.drop ? Math.exp(-(t - b.drop) * 6) : 1) : 0; if (b.core) b.gl.material.color.setRGB(3.2 * g, 1.5 * g, .3 * g); else b.gl.material.color.setRGB(.3 * g, 1.1 * g, 2.2 * g); }
  const bi = title.bits; bi.visible = t < 58.8; if (bi.visible) { title.bitD.forEach((d, i) => { const k = clamp((t - d.at + 1.05) / 1.05); titlePath(d.s, _ts.copy(d.b.e).add(d.o), d.sw, k, _tp); _tq.setFromEuler(_te.set(d.r * (1 - k), d.r * .7 * k, d.r * .4)); bi.setMatrixAt(i, _tm.compose(_tp, _tq, _ts.setScalar(k <= 0 || k >= 1 ? 0 : d.k))); }); bi.instanceMatrix.needsUpdate = true; }
  if (title.spTwo !== two) { title.spTwo = two; const P = title.sp.geometry.attributes.position; title.spO.forEach(([b, x, y], i) => { const e = two ? b.e2 : b.e1; P.setXYZ(i, e.x + x, e.y + y, e.z + .16); }); P.needsUpdate = true; } title.spM.uniforms.uS.value = t; title.sp.visible = t > 57.3 && t < 59.6;
  title.key.intensity = 1.5 + lit * (two ? 1.3 : 1.9) + all * 3; title.rim.intensity = 1.3 + lit * 1.6;
  const w = kf(t, [[58.55, 0], [59.75, 1, 'io']]); title.sweep.position.set(lerp(-1.25, 1.25, w) * (two ? title.W2 : title.W1) * s * .55, ty + .4 * s, 1.5); title.sweep.intensity = (two ? 8 : 17) * Math.sin(w * PI) + all * 7;
  const hh = (two ? 2.5 : 1.35) * s; title.dim = .5 * sstep(57.3, 58.5, t) * gone; title.c.set(.5, .5 + (two ? ty - 1.18 * s : ty) / H * .5, 0); title.r.set((two ? title.W2 : title.W1) * s / Wd * .42, hh / H * .85, 0);
  return true;
}
