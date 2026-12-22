// ───────────────────────── 근접 촬영용 세부: T BO 외장 재질과 발밑 부스러기 ─────────────────────────
const COAT_GLSL = /* glsl */`
  uniform float uWorld, uFlashK;
  vec3 coatEnv(vec3 d, vec3 sd){
    if (uWorld < .5) { vec3 s = mix(vec3(.6,.8,1.),vec3(.1,.3,.76),smoothstep(-.02,.75,d.y)); s = mix(s,vec3(.95,1.,1.05),smoothstep(.06,-.12,d.y)); return s + vec3(9.,8.4,7.4)*smoothstep(.985,.996,dot(d,sd)); }
    float az = atan(d.x,-d.z); vec3 c = mix(vec3(.045,.19,.23),vec3(.012,.04,.065),smoothstep(0.,.7,d.y));
    c += vec3(1.6,3.2,3.8)*smoothstep(.955,.985,dot(d,vec3(-.339,.775,-.533))) + vec3(.2,.5,.6)*smoothstep(.8,.97,dot(d,vec3(.1,.33,-.94)));
    float id = floor(az*9.), h = .05+.17*fract(sin(id*41.7)*917.3)*fract(sin(id*12.3)*311.9), b = smoothstep(h+.012,h-.012,d.y)*step(0.,d.y); c = mix(c,vec3(.006,.014,.02),b*.9);
    vec2 w = fract(vec2(az*63.,d.y*70.)); float on = step(.8,fract(sin(dot(floor(vec2(az*63.,d.y*70.)),vec2(12.9,78.2)))*43758.5)); c += b*on*step(.3,w.x)*step(.35,w.y)*mix(vec3(.2,.9,1.),vec3(1.3,.6,.2),step(.5,fract(id*.37)))*.9;
    c = mix(c,vec3(.034,.02,.014)+vec3(.05,.03,.02)*smoothstep(.4,.9,fract(sin(floor(az*14.)*7.7)*53.3)),smoothstep(.0,-.05,d.y)); if (uFlashK > .01) { float q = az-.42-.05*sin(d.y*19.)-.025*sin(d.y*47.+1.); c += uFlashK*(vec3(.35,.6,1.)*smoothstep(-.1,.7,d.y)*.7+(vec3(6.,8.,11.)*smoothstep(.022,.004,abs(q))+vec3(.5,.9,2.)*exp(-abs(q)*9.))*smoothstep(-.02,.05,d.y)); } return c; }`;
// 물웅덩이에 비치는 T BO: 몸통을 타원체로 보고 바이저와 눈까지 그린다
const POOL_GLSL = /* glsl */`
  uniform mat4 uBI; uniform vec4 uBE, uBL;
  vec3 tboRefl(vec3 p, vec3 d, vec3 bg){
    if (uBE.w < .01) return bg; vec3 K = vec3(.61,.49,.53), o = (uBI*vec4(p,1.)).xyz/K, r = (uBI*vec4(d,0.)).xyz/K; float a = dot(r,r), b = dot(o,r), c = dot(o,o)-1., q = b*b-a*c; if (q < 0. || b > 0.) return bg;
    vec3 h = (o+r*((-b-sqrt(q))/a)), l = h*K; float up = h.y; vec3 s = mix(vec3(.02,.05,.2),vec3(.6,.57,.5),smoothstep(-.38,-.32,up))*(.16+.5*smoothstep(-.4,.9,up)); vec2 f = l.xy/vec2(.45,.3); float v = pow(pow(abs(f.x),3.1)+pow(abs(f.y),3.1),1./3.1);
    if (h.z > .2) { s = mix(s, vec3(.004,.006,.009), smoothstep(1.06,1.,v)); vec2 e = l.xy/.45; for (int i=0;i<2;i++){ float g = i==0 ? -1. : 1.; vec2 u = (e-vec2(g*.43+uBE.x*.12,uBE.y*.1))/vec2(.285,.335); float m = length(u), on = smoothstep(1.1,.9,m)*smoothstep(uBL.x*2.-.95,uBL.x*2.-1.05,u.y)*smoothstep(-(uBL.y*2.-.95),-(uBL.y*2.-1.05),u.y); s += vec3(1.55,.96,.31)*uBE.z*on*mix(1.7,.35,smoothstep(.74,.66,m)); } }
    return mix(bg, s, uBE.w*smoothstep(0.,.06,q/a)); }`;
function makeShellMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1 }), base = metalEdit(false); m.userData.u = { uEmis: { value: 1 }, uRust: { value: .8 } };
  return patch(m, 'shell', sh => { base(sh); const F = 'fragmentShader', must = (a, b) => { if (!sh[F].includes(a)) throw new Error('shell: ' + a.slice(0, 40)); rep(sh, F, a, b); };
    must('vec4 gN1, gN2; float gRust;', `vec4 gN1, gN2; float gRust, gH, gCh, gSh; uniform vec3 uSkyR, uSkyRD;` + COAT_GLSL + `\n float ln(float d, float w){ float f = fwidth(d)+1e-5; return 1.-smoothstep(w,w+f*1.4,d); }`);
    must('diffuseColor.rgb = mix(base, rc, gRust); }', /* glsl */`diffuseColor.rgb = mix(base, rc, gRust*.8);
        gSh = step(vMat.x,.06)*step(vMat.w,.01); vec3 P = vOP; vec4 a1 = texture2D(uNoise, uvn*2.3+.11), a2 = texture2D(uNoise, uvn*7.1);
        // 외장 이음 홈: 앞뒤 껍데기, 뒤통수 가로줄, 정비 뚜껑
        float d1 = abs(P.z+.115), d2 = P.z<-.115 ? abs(P.y-.075) : 1.; vec2 hq = abs(vec2(P.x+.2,P.z+.27))-vec2(.085,.06); float d3 = P.y>.2 ? abs(length(max(hq,0.))+min(max(hq.x,hq.y),0.)-.012) : 1.;
        float sm = max(max(ln(d1,.0032),ln(d2,.0028)),ln(d3,.0022))*gSh*step(vMat.x,.025)*step(-.24,P.y); float sw = max(smoothstep(.03,.0,d1),max(smoothstep(.024,0.,d2),smoothstep(.02,0.,d3)))*step(-.24,P.y);
        // 칠 벗겨짐과 긁힘
        float chn = a1.r*.5+a2.g*.32+gN2.b*.18+sw*.05; gCh = smoothstep(.668,.688,chn)*gSh; float rimc = smoothstep(.643,.668,chn)*(1.-gCh)*gSh;
        float sc1 = texture2D(uNoise, mat2(.81,.59,-.59,.81)*uvn*vec2(11.,.55)).r, sc2 = texture2D(uNoise, mat2(.42,-.91,.91,.42)*uvn*vec2(13.,.7)+.4).g; float scr = (smoothstep(.71,.76,sc1)+smoothstep(.72,.77,sc2))*smoothstep(.38,.62,gN2.r)*gSh;
        vec3 q = diffuseColor.rgb; q *= mix(1.,.9+.2*a2.r,gSh); q = mix(q, q*1.12+.02, rimc*.6); q = mix(q, vec3(.17,.165,.16)*(.6+.7*a2.r), gCh*.9); q *= 1.-.2*min(scr,1.);
        q *= 1.-gSh*(.3*smoothstep(.03,.0,d1)*step(-.24,P.y)*a1.g+.34*smoothstep(-.02,-.26,P.y)*smoothstep(.3,.7,a1.b*.6+gN1.r*.4)); // 틈새 때, 아래쪽 흙먼지
        q *= 1.-sm*.86; diffuseColor.rgb = q; gH = -sm*.0034-gCh*.0011-min(scr,1.)*.0003; }`);
    must('.93, gRust), .06, 1.);', '.93, gRust), .06, 1.); roughnessFactor = mix(roughnessFactor, .72, max(gCh, 0.)*.8);');
    rep(sh, F, '#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy,normal), r2 = cross(normal,dx); float dt = dot(dx,r1); vec3 g = (dFdx(gH)*r1+dFdy(gH)*r2)*(dt<0. ? -1. : 1.); vec3 nb = abs(dt)*normal-g; float l = length(nb); if (l > 1e-12) normal = normalize(mix(normal, nb/l, .85)); }`);
    must('+heroGlow(vWxz,dot(normal,viewMatrix[1].xyz)));', `+heroGlow(vWxz,dot(normal,viewMatrix[1].xyz)));
      { vec3 V = normalize(vViewPosition); float nv = clamp(dot(normal,V),0.,1.), fr = .045+.955*pow(1.-nv,5.); vec3 R = inverseTransformDirection(reflect(-V,normal),viewMatrix); totalEmissiveRadiance += coatEnv(R,uSunDir)*fr*gSh*(1.-gCh)*(1.-gRust)*.85; if (uSkyR.b > .004) totalEmissiveRadiance += uSkyR*2.4*pow(1.-nv,2.6)*smoothstep(-.3,.7,dot(inverseTransformDirection(normal,viewMatrix),uSkyRD)); }`);
  });
}
// 반창고 모양 띠: 머리 곡면을 따라 붙는다
function bandage(g, at, ang, o) {
  const L = .108, W = .034, c = Math.cos(ang), s = Math.sin(ang), strip = (len, wid, off, rnd) => seSurf((u, v) => { const y = v * 2 - 1, e = Math.max(0, (Math.abs(y) - (1 - rnd)) / rnd), w = wid * Math.sqrt(Math.max(0, 1 - e * e)) * (u * 2 - 1), l = len * y; return at(w * c - l * s, w * s + l * c, off); }, 6, 24);
  g.add(strip(L, W, o, .32), { c: 0xf2915c, m: [.07, .62, .1, 0] }); g.add(strip(L * .36, W * .82, o + .0022, .2), { c: 0xffe2c4, m: [.07, .7, .08, 0] });
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) { const l = k * (L * .5 + i * .013), w = j * .013, p = at(w * c - l * s, w * s + l * c, o + .0012); g.add(new THREE.SphereGeometry(.0022, 5, 4), { p: p.slice(0, 3), c: 0xa85a34, m: [.07, .8, .08, 0] }); }
}
// 발밑의 너트, 볼트, 와셔, 전선, 유리 조각
function buildMacro() {
  const R = rng(4242), st = [.92, .34, .42, 0], ru = [.5, .6, .74, 0], G5 = [];
  { const g = new Geo(); g.add(new THREE.TorusGeometry(.7, .34, 4, 6), { r: [PI / 2, 0, 0], c: 0xa3adb3, m: st, flat: true }); G5.push([g, 60, .022, .05]); }
  { const g = new Geo(); g.cyl(.62, .62, .5, 6, { r: [0, 0, PI / 2], p: [-1.3, 0, 0], c: 0x9aa4aa, m: st, flat: true }); g.cyl(.3, .3, 2.2, 8, { r: [0, 0, PI / 2], c: 0x8a949a, m: st }); for (let i = 0; i < 6; i++) g.add(new THREE.TorusGeometry(.31, .05, 4, 8), { r: [0, PI / 2, .1], p: [-.1 + i * .22, 0, 0], c: 0x737d83, m: st }); G5.push([g, 54, .022, .05]); }
  { const g = new Geo(); g.add(new THREE.RingGeometry(.45, 1, 18), { r: [-PI / 2, 0, 0], p: [0, .07, 0], c: 0xb4bcc0, m: st }); g.cyl(1, 1, .13, 18, { open: true, c: 0x8a949a, m: st }); G5.push([g, 46, .02, .045]); }
  { const g = new Geo(), P = []; for (let i = 0; i < 9; i++) P.push(v3(i * .5 - 2, Math.abs(Math.sin(i * 1.1)) * .55, Math.sin(i * 1.7) * .9)); g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 26, .1, 5), { c: 0xc23a1c, m: [.03, .42, .2, 0] }); g.cyl(.05, .05, .5, 5, { p: [2.2, .2, .3], r: [0, 0, 1.3], c: 0xe08a4a, m: st }); G5.push([g, 26, .035, .075]); }
  { const g = new Geo(); g.add(extrude([[-.9, -.5], [.3, -.8], [1, .1], [.2, .8], [-.6, .5]], .1, [], .02), { r: [PI / 2, 0, 0], c: 0x9fd8e0, m: [.3, .12, .05, 0] }); G5.push([g, 40, .025, .06]); }
  { const g = new Geo(); g.box(1.8, .1, 1.1, { r: [.1, 0, .12], c: RUST, m: ru, b: 0 }); g.box(.7, .1, 1.1, { p: [1.05, .22, 0], r: [.1, 0, .7], c: 0x7d3a1c, m: ru, b: 0 }); G5.push([g, 60, .025, .07]); }
  const m = new M4(), q = new Q4(), q2 = new Q4(), n = v3(), up = v3(0, 1, 0);
  for (const [g, c, s0, s1] of G5) { const im = instanced(g.build(), M.metal, c); for (let i = 0; i < c; i++) { let x, z; do { const a = R() * TAU, d = .7 + Math.pow(R(), .8) * 3.3; x = Math.cos(a) * d; z = Math.sin(a) * d; } while (Math.hypot(x - 2.55, z + .55) < .5 || ((x - .5) / .42) ** 2 + ((z - 1.12) / .44) ** 2 < 1 || ((x - 1.6) / .4) ** 2 + ((z - .46) / .24) ** 2 < 1); const s = R.r(s0, s1); groundN(x, z, n); q.setFromUnitVectors(up, n).multiply(q2.setFromEuler(new E3(R.r(-.35, .35), R() * TAU, R.r(-.35, .35)))); im.setMatrixAt(i, m.compose(v3(x, groundH(x, z) + s * .32 + .012, z), q, v3(s, s, s))); im.setColorAt(i, tintOf(R, .3)); im.geometry.attributes.aSeed.array[i] = R() * 9; } im.receiveShadow = true; city.group.add(im); }
}
// 카메라가 실제로 비추는 앞바닥(장면 4)에 까는 알아볼 수 있는 고철
function buildFore() {
  const R = rng(9107), st = [.9, .36, .4, 0], ru = [.5, .62, .76, 0], pl = [.08, .5, .3, 0], G6 = [], pinch = p => { const k = Math.exp(-((p.y - .1) ** 2) * 5), a = Math.atan2(p.z, p.x); p.x *= 1 - .34 * k * (.6 + .4 * Math.sin(a * 3 + 1)); p.z *= 1 - .5 * k * (.6 + .4 * Math.cos(a * 2)); p.x += p.y * .16; };
  { const g = new Geo(), ring = (r, r2, y, h, c, m, seg = 2) => { const q = new THREE.CylinderGeometry(r, r2, h, 18, seg, true); q.translate(0, y, 0); g.add(q, { c, m, warp: pinch }); }; ring(.5, .5, 0, 1.24, 0xc7361d, [.3, .3, .36, 0], 7); ring(.505, .505, .08, .3, 0xe9e2d2, [.3, .34, .3, 0], 3); ring(.4, .5, .72, .2, 0xb9c3c8, st); ring(.5, .4, -.72, .2, 0xb9c3c8, st); const d = new THREE.CircleGeometry(.4, 16); d.rotateX(-PI / 2); d.translate(0, .8, 0); g.add(d, { c: 0xa9b4ba, m: st, warp: pinch }); const d2 = new THREE.CircleGeometry(.4, 16); d2.rotateX(PI / 2); d2.translate(0, -.8, 0); g.add(d2, { c: 0x8d989e, m: st, warp: pinch }); G6.push([g, 11, .07, .092, 1.35, .42]); }
  { const g = new Geo(); g.add(new THREE.SphereGeometry(.62, 16, 12), { s: [1, 1.12, 1], c: 0x8fb4bc, m: [.25, .07, 0, 0] }); g.cyl(.4, .34, .5, 14, { p: [0, -.78, 0], c: 0x8fb4bc, m: [.25, .09, 0, 0] }); for (let i = 0; i < 4; i++) g.add(new THREE.TorusGeometry(.33, .07, 5, 14), { p: [0, -1.02 - i * .13, 0], r: [PI / 2 + .1, 0, 0], c: 0xc9a75c, m: st }); g.cyl(.2, .1, .16, 10, { p: [0, -1.55, 0], c: 0x33383c, m: pl }); G6.push([g, 8, .055, .075, 1.45, .5]); }
  for (const [c, n] of [[0x1d6a44, 8], [0x1c4d86, 6]]) { const g = new Geo(); g.add(extrude([[-1, -.7], [.7, -.7], [1, -.4], [1, .7], [.1, .7], [-.1, .5], [-1, .62]], .07, [[-.82, -.52, .07], [.82, .52, .07]], .01), { r: [-PI / 2, 0, 0], c, m: [.08, .42, .12, 0] }); g.box(.52, .14, .52, { p: [-.25, .1, .05], c: 0x16191c, m: pl, b: 0 }); g.box(.34, .1, .2, { p: [.5, .08, -.3], c: 0x1b1f23, m: pl, b: 0 }); g.box(.3, .1, .2, { p: [.52, .08, .1], c: 0x1b1f23, m: pl, b: 0 }); for (let i = 0; i < 7; i++) { g.box(.03, .05, .1, { p: [-.45 + i * .067, .06, .35], c: 0xe0c274, m: st, b: 0 }); g.box(.09, .03, .16, { p: [-.72 + i * .19, .05, .6], c: 0xe2b64c, m: [.9, .28, .1, 0], b: 0 }); } for (const [x, z, h, k] of [[-.75, -.25, .34, 0x2b5fb0], [-.75, .0, .34, 0x2b5fb0], [.8, .36, .26, 0xb9c3c8], [.1, -.5, .22, 0xd9812e]]) g.cyl(.1, .1, h, 10, { p: [x, h / 2 + .03, z], c: k, m: pl }); g.add(new THREE.SphereGeometry(.05, 8, 6), { p: [.8, .1, -.1], c: 0xff5a2a, m: [0, .4, 0, 2.2] }); G6.push([g, n, .1, .155, .4, .1]); }
  [[0x9a4a22, 1, 26], [0x2a5f68, 2.3, 18], [0x6f7c82, 3.9, 11], [0x55422f, 5.1, 24]].forEach(([c, k, n]) => { const g = new Geo(), wp = p => { const y = p.y; p.y += .34 * p.x * p.x * Math.sin(k) + .16 * Math.sin(p.z * 2.4 + k) * p.x + .1 * Math.cos(p.x * 3 + k); p.x += y * .2; p.z *= 1 + .16 * Math.sin(p.x * 2.2 + k * 2); }, m = k === 3.9 ? [.12, .4, .4, 0] : k === 2.3 ? [.2, .46, .5, 0] : ru; g.add(new THREE.BoxGeometry(2, .075, 1.3, 9, 1, 5), { c, m, warp: wp, flat: true }); for (const [x, z] of [[-.86, -.5], [-.86, 0], [-.86, .5], [.86, -.5], [.86, .5]]) { const q = new THREE.CylinderGeometry(.075, .09, .06, 7); q.translate(x, .06, z); g.add(q, { c: 0x8a949a, m: st, warp: wp }); } G6.push([g, n, .085, .2, .55, .34]); });
  for (const [c, m, n] of [[0x39444a, [.85, .46, .5, 0], 12], [0xb0561f, ru, 12]]) { const P = [], T = 11; for (let i = 0; i < T * 4; i++) { const a = i / (T * 4) * TAU, r = i % 4 < 2 ? .98 : .76; P.push([Math.cos(a) * r, Math.sin(a) * r]); } const g = new Geo(); g.add(extrude(P, .24, [[0, 0, .24], [.48, 0, .12], [-.24, .416, .12], [-.24, -.416, .12]], .03), { r: [-PI / 2, 0, 0], c, m }); g.cyl(.36, .36, .4, 12, { open: true, c, m }); G6.push([g, n, .055, .125, .5, .16]); }
  { const P = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 6; P.push(v3(Math.cos(a) * .32, i / 60 * 1.9 - .95, Math.sin(a) * .32)); } const g = new Geo(); g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 84, .055, 5), { c: 0xaeb8bd, m: st }); G6.push([g, 13, .06, .09, 1.4, .34]); }
  { const g = new Geo(); g.add(new THREE.TorusGeometry(.62, .24, 9, 10, PI / 2), { c: 0x4d7f86, m: [.4, .5, .55, 0] }); g.cyl(.24, .24, .4, 9, { p: [.62, -.2, 0], open: true, c: 0x4d7f86, m: [.4, .5, .55, 0] }); g.cyl(.4, .4, .13, 12, { p: [.62, -.42, 0], c: 0x9aa4aa, m: st }); g.cyl(.4, .4, .13, 12, { p: [-.04, .62, 0], r: [0, 0, PI / 2], c: 0x9aa4aa, m: st }); G6.push([g, 13, .075, .12, 1.5, .24]); }
  { const g = new Geo(); g.add(extrude([[-1, -.28], [-.3, -.4], [.5, -.2], [1.05, -.34], [.8, .22], [.1, .12], [-.5, .42]], .1, [[-.62, 0, .09]], .015), { r: [-PI / 2, 0, 0], c: 0x7d3a1c, m: ru }); G6.push([g, 72, .05, .125, .9, .12]); }
  const m = new M4(), q = new Q4(), q2 = new Q4(), n = v3(), up = v3(0, 1, 0), el = (x, z, a, b, c, d) => ((x - a) / c) ** 2 + ((z - b) / d) ** 2 < 1, bad = (x, z, k = 1) => { if (Math.hypot(x, z) < .84) return true; const u = clamp(((2.5 - x) * 1.5 + (z + .5) * .5) / 2.5), dx = x - (2.5 - 1.5 * u), dz = z - (-.5 + .5 * u); if (Math.hypot(dx, dz) < .42) return true; return R() < (k > 1 ? 1 : .9) && (el(x, z, .5, 1.12, .46 * k, .5 * k) || el(x, z, 1.6, .46, .46 * k, .28 * k) || el(x, z, 1.35, 2.62, .46 * k, .34 * k)); };
  for (const [g, c, s0, s1, tilt, lift] of G6) { const im = instanced(g.build(), M.metal, c); for (let i = 0; i < c; i++) { let x, z; do { if (R() < .66) { x = R.r(-1.5, 3); z = R.r(.55, 3); } else { x = R.r(.85, 3.1); z = R.r(-.9, 1.4); } } while (bad(x, z, s1 > .13 ? 1.32 : 1)); const s = R.r(s0, s1) * (tilt === 1.45 && x > 2 && z < 1.8 ? .001 : 1); groundN(x, z, n); q.setFromUnitVectors(up, n).multiply(q2.setFromEuler(new E3(R.r(-tilt, tilt) * .5 + (tilt > 1.2 ? PI / 2 : 0), R() * TAU, R.r(-tilt, tilt) * .5, 'YXZ'))); im.setMatrixAt(i, m.compose(v3(x, groundH(x, z) + s * lift + .012, z), q, v3(s, s, s))); im.setColorAt(i, tintOf(R, .22)); im.geometry.attributes.aSeed.array[i] = R() * 9; } im.castShadow = im.receiveShadow = true; city.group.add(im); (city.fore = city.fore || []).push(im); }
}

// ── 자석에 끌려가는 나사 · 너트 · 쇳조각: 바닥에서 떨며 일어섰다가 줄지어 빨려 든다 ──
const fil = { P: [], M: [] };
function buildFilings() {
  const R = rng(4707), st = [.92, .3, .3, 0], G3 = [];
  { const g = new Geo(); g.cyl(.17, .17, 1.5, 7, { p: [0, 0, 0], c: 0xb4bec4, m: st }); g.cyl(.4, .4, .22, 6, { p: [0, .82, 0], c: 0xc6cfd4, m: st }); for (let i = 0; i < 4; i++) g.cyl(.22, .22, .07, 7, { p: [0, -.6 + i * .28, 0], c: 0x6d777d, m: st }); G3.push([g, 84, .034, .056]); }
  { const g = new Geo(), P = []; for (let i = 0; i < 6; i++) P.push([Math.cos(i / 6 * TAU) * .62, Math.sin(i / 6 * TAU) * .62]); g.add(extrude(P, .36, [[0, 0, .3]], .04), { c: 0xa39a86, m: [.9, .36, .42, 0] }); G3.push([g, 66, .028, .05]); }
  { const g = new Geo(); g.add(new THREE.BoxGeometry(.34, 1.9, .06, 1, 5, 1), { c: 0x9c5a30, m: [.6, .5, .5, 0], warp: p => { p.z += .34 * Math.sin(p.y * 2.1); p.x += .12 * p.y; }, flat: true }); G3.push([g, 92, .032, .062]); }
  for (const [g, n, s0, s1] of G3) { const im = instanced(g.build(), M.metal, n), L = [];
    for (let i = 0; i < n; i++) { let x, z, k = 0; do { if (R() < .6) { x = 1.45 + (R() + R() + R() - 1.5) * 1.15; z = .62 + (R() + R() + R() - 1.5) * 1.05; } else { const a = R() * TAU, d = R.r(.5, 2.3); x = 1.3 + Math.cos(a) * d; z = -.2 + Math.sin(a) * d; } } while (Math.hypot(x, z) < .86 && k++ < 30);
      const d = Math.hypot(x - 1.25, z + .1), go = R() < .8 && d < 2.6; L.push({ x, z, y: groundH(x, z), s: R.r(s0, s1), yaw: R() * TAU, ph: R() * 9, at: go ? 46.98 + d * .42 + R() * .5 : 99, d: .34 + d * .13, o: v3(R.r(-1, 1), R.r(-1, 1), R.r(-1, 1)).normalize().multiplyScalar(R.r(.05, .15)), side: R.r(-.16, .16), spin: R.r(5, 14) * R.sgn() });
      im.setColorAt(i, tintOf(R, .2)); im.geometry.attributes.aSeed.array[i] = R() * 9; }
    im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.visible = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im); fil.M.push(im); /* 매 순간 움직이므로 고정 물체용 솎아내기에 넣지 않는다 */ fil.P.push(L); }
}
const _fa = v3(), _fb = v3(), _fu = v3(0, 1, 0), _fq = new Q4(), _fr = new Q4(), _fm = new M4(), _fs = v3(), _fe = new E3();
function updateFilings(t) {
  const on = t > 39.95 && t < 52.2; for (const m of fil.M) m.visible = on; if (!on) return; const mag = rob.P.mag, fell = t - 49.76; rob.body.updateMatrixWorld(true); const T = _fa.setFromMatrixPosition(rob.magTip.matrixWorld);
  if (fell < 0 || !fil.last) fil.last = T.clone();
  fil.M.forEach((im, j) => { fil.P[j].forEach((p, i) => { const u = clamp((t - p.at) / p.d), dx = T.x - p.x, dz = T.z - p.z, D = Math.hypot(dx, dz) + .01;
    // 자기장을 따라 고개를 들고 바르르 떤다
    const lift = clamp(mag * 1.5 / (D * D * .55 + .5)) * sstep(46.4, 46.95, t) * (t < 49.76 ? 1 : 0), tr = lift * (Math.sin(t * 61 + p.ph * 5) * .16 + Math.sin(t * 83 + p.ph) * .1), a = Math.atan2(dx, dz);
    _fq.setFromEuler(_fe.set(PI / 2, p.yaw, 0, 'YXZ')); _fr.setFromEuler(_fe.set(lerp(PI / 2, .75, lift) + tr, a, 0, 'YXZ')); _fq.slerp(_fr, sstep(0, .35, lift));
    _fb.set(p.x, p.y + p.s * (.25 + .55 * lift) + .006, p.z);
    if (u > 0 && fell < 0) { const k = Math.pow(u, 2.1), h = Math.pow(u, 3.2), w = Math.sin(u * PI) * p.side; _fb.set(lerp(p.x, T.x + p.o.x, k) + dz / D * w, lerp(_fb.y, T.y + p.o.y, h) + Math.sin(u * PI) * .035, lerp(p.z, T.z + p.o.z, k) - dx / D * w); if (u < 1) { _fr.setFromAxisAngle(_fs.set(1, .3, .2).normalize(), p.spin * u); _fq.multiply(_fr); } else _fq.setFromUnitVectors(_fu, _fs.copy(p.o).normalize()); }
    else if (u > 0) { const L = fil.last, vx = p.o.x * 17 + p.side * 3, vz = p.o.z * 17 + Math.abs(p.side) * 4, vy = 2.7 + p.o.y * 13, f = Math.max(0, fell), gx = L.x + p.o.x, gz = L.z + p.o.z, y = L.y + p.o.y + vy * f - 4.9 * f * f, tf = Math.min(f, (vy + Math.sqrt(vy * vy + 19.6 * Math.max(.05, L.y + p.o.y - p.y))) / 9.8); _fb.set(gx + vx * tf, 0, gz + vz * tf); _fb.y = Math.max(y, groundH(_fb.x, _fb.z) + p.s * .3); _fq.setFromEuler(_fe.set(PI / 2 + p.spin * (f - tf < .001 ? f : 0), p.yaw, 0, 'YXZ')); }
    im.setMatrixAt(i, _fm.compose(_fb, _fq, _fs.setScalar(p.s))); }); im.instanceMatrix.needsUpdate = true; });
}
