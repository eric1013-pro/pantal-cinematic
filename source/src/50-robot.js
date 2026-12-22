// ───────────────────────── 주인공 T BO ─────────────────────────
// 유니플란트가 버린 둥근 코어 + 고철 바퀴. 까만 유리 얼굴에 켜지는 두 눈, 토끼 귀, 말굽자석 팔.
// 감정은 전부 눈 모양·귀·자세로만 보인다.
const WR = .44, LEG = .95;     // 바퀴 반지름, 축에서 머리 중심까지
const rob = { P: null };
const glowMat = (c, k = 1) => new THREE.MeshBasicMaterial({ color: hex(c).multiplyScalar(k), fog: false });
const newPose = () => ({ x: 0, y: 0, z: 0, yaw: 0, leanP: 0, leanR: 0, bYaw: 0, bPitch: 0, bRoll: 0, bY: 0, leg: 1, eyeX: 0, eyeY: 0, lidU: 1, lidL: 1, lidT: 0, joy: 0, blush: 0, earL: 0, earR: 0, arm: 0, aYaw: 0, aPitch: 0, mag: 0, eye: 1, iris: 1, spin: 0, wet: 0, rim: 1, on: 1, sq: 0, wx: 0, wy: 0, wz: 0, wq: null });

// 머리 모양: 살짝 납작하고 볼이 통통한 초타원체
const HA = .56, HB = .465, HC = .5, HN = 2.45;
const sePt = (dx, dy, dz, off = 0) => { const k = Math.pow(Math.pow(Math.abs(dx) / HA, HN) + Math.pow(Math.abs(dy) / HB, HN) + Math.pow(Math.abs(dz) / HC, HN), -1 / HN), x = dx * k, y = dy * k, z = dz * k; const g = (v, h) => Math.sign(v) * Math.pow(Math.abs(v) / h, HN - 1) / h; let nx = g(x, HA), ny = g(y, HB), nz = g(z, HC); const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; return [x + nx * off, y + ny * off, z + nz * off, nx, ny, nz]; };
const seFront = (x, y, off = 0, s = 1) => { const z = HC * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / HA, HN) - Math.pow(Math.abs(y) / HB, HN)), 1 / HN) * s; return sePt(x, y, z, off); };
function seSurf(fn, nu, nv) { const P = [], N = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i / nu, j / nv); P.push(q[0], q[1], q[2]); N.push(q[3], q[4], q[5]); U.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return g; }
class PtCurve extends THREE.Curve { constructor(f) { super(); this.f = f; } getPoint(t, o = v3()) { const p = this.f(t % 1); return o.set(p[0], p[1], p[2]); } }
const seTube = (f, r, seg = 80, rs = 8, closed = true) => new THREE.TubeGeometry(new PtCurve(f), seg, r, rs, closed);
const FX = .435, FY = .285, FCY = .0; // 얼굴 유리 크기
const faceEdge = (t, k = 1, off = 0) => { const a = t * TAU, c = Math.cos(a), s = Math.sin(a), n = 3.1, r = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n) * k; return seFront(c * r * FX, FCY + s * r * FY, off); };

const FACE_GLSL = /* glsl */`
  uniform vec4 uLk, uLid, uFx; uniform vec3 uEcol; uniform float uCrk; varying vec3 vFp;` + COAT_GLSL + /* glsl */`
  float sg(vec2 p, vec2 a, vec2 b){ vec2 q = p-a, d = b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
  float crack(vec2 p){ float d = min(min(sg(p,vec2(.96,.43),vec2(.86,.45)),sg(p,vec2(.86,.45),vec2(.78,.41))),min(sg(p,vec2(.78,.41),vec2(.7,.46)),sg(p,vec2(.86,.45),vec2(.82,.55)))); return min(d,min(min(sg(p,vec2(.78,.41),vec2(.77,.3)),sg(p,vec2(.77,.3),vec2(.81,.22))),sg(p,vec2(.7,.46),vec2(.62,.47)))); }
  float mk(float d){ float w = fwidth(d)+1e-5; return clamp(.5-d/w,0.,1.); }
  vec3 faceGlow(){
    vec2 p = vFp.xy/${FX.toFixed(3)}; vec3 e = vec3(0.); float lidU = uLid.x, lidL = uLid.y, tl = uLid.z, joy = uLid.w, on = uFx.x, pu = uFx.y;
    for(int i=0;i<2;i++){ float s = i==0 ? -1. : 1.; vec2 r = vec2(.285,.335)*(1.+.05*(pu-1.)); r.x *= 1.-.13*s*uLk.x; r.y *= 1.+.03*s*uLk.x;
      vec2 q = p-vec2(s*.43+uLk.x*.12, -.005+uLk.y*.1); vec2 u = q/r; float d = (length(u)-1.)*r.x;
      float yU = mix(-1.05,1.15,lidU)-s*u.x*tl*1.5-.12*u.x*u.x*(1.-lidU), yL = mix(-.12,-1.15,lidL)+.1*u.x*u.x*(1.-lidL);
      float m = mk(d)*mk((u.y-yU)*r.y)*mk((yL-u.y)*r.y);
      vec2 jq = (u-vec2(0.,mix(-2.5,-.62,joy)))/vec2(1.12,1.02); m *= mk((1.-length(jq))*r.x);
      float ring = length(u); vec3 c = uEcol*(1.0+.5*smoothstep(.5,1.,ring))*mix(.82,1.35,smoothstep(.7,-.9,u.y));
      vec2 pc = u-vec2(uLk.x*.2,uLk.y*.18); float pr = .64*pu; float pup = mk((length(pc)-pr)*r.x)*(1.-smoothstep(.45,.8,joy));
      c = mix(c, uEcol*.035+vec3(.004,.006,.012)+uEcol*.3*smoothstep(-.1,-.62,pc.y)*smoothstep(1.,.5,length(pc)/pr), pup);
      float wt = uFx.w; float h1 = mk((length(pc-vec2(-.2,.25)*pu-uLk.zw)-(.2+.05*wt)*pu)*r.x), h2 = mk((length(pc-vec2(.2,-.2)*pu+uLk.zw*1.4)-(.095+.05*wt)*pu)*r.x); h2 = max(h2, wt*mk((length(pc-vec2(-.16,-.3)*pu-uLk.wz)-.055*pu)*r.x)); c += uEcol*wt*.75*smoothstep(-.12,-.62,pc.y+uLk.z)*pup;
      c = mix(c, vec3(1.05,1.1,1.15)*1.7, max(h1,h2*.85)*pup);
      e += c*m;
      // 감은 눈: 부드러운 곡선 한 줄
      float cl = smoothstep(.2,.02,lidU)*(1.-joy); vec2 a = u-vec2(0.,-.28); float arc = abs(length(a*vec2(1.,1.)-vec2(0.,1.25))-1.35)*r.x-.02; e += uEcol*1.1*mk(arc)*mk((abs(u.x)-.82)*r.x)*step(a.y,.6)*cl;
      e += uFx.z*vec3(1.,.26,.14)*exp(-dot((p-vec2(s*.72,-.42))/vec2(.13,.075),(p-vec2(s*.72,-.42))/vec2(.13,.075)))*.9; }
    vec2 lq = p*62.; float lk = smoothstep(.42,.16,fwidth(lq.x)), ld = smoothstep(.56,.3,length(fract(lq)-.5)); return e*on*mix(1.,.74+.42*ld,lk); }`;

function buildRobot() {
  const CREAM = 0xf0eadc, BLU = 0x1f62b6, CORAL = 0xe5532b, DK = 0x1b2126, shell = [.02, .36, .43, 0], blue = [.05, .36, .46, 0], coral = [.03, .34, .36, 0], dark = [.7, .45, .25, 0], st = [.95, .28, .3, 0];
  rob.mats = { eye: glowMat(0xffc774, 1), core: glowMat(0xffb45a, 2.6), trim: glowMat(0xffb868, 2.2), mag: glowMat(0x5cc4ff, 1) };
  rob.base = { eye: rob.mats.eye.color.clone(), core: rob.mats.core.color.clone(), trim: rob.mats.trim.color.clone(), mag: rob.mats.mag.color.clone() };
  const mk = (geo, mat, par, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = cast; par.add(m); return m; };
  const body = rob.body = new THREE.Group(), lean = rob.lean = new THREE.Group(); rob.group = new THREE.Group(); scene.add(rob.group); rob.group.add(body, lean);
  { const g = new Geo();
    const dir = (a, b) => [Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)], ring = (y, off) => t => { const a = t * TAU, f = Math.pow(1 - Math.pow(Math.abs(y) / HB, HN), 1 / HN), c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), HN) + Math.pow(Math.abs(s), HN), -1 / HN) * f; return sePt(c * k * HA, y, s * k * HC, off); };
    g.add(seSurf((u, v) => sePt(...dir(u * TAU, lerp(.0005, PI - .0005, v))), 56, 32), { c: CREAM, m: shell });
    // 아래쪽 파란 그릇과 이음 홈
    g.add(seSurf((u, v) => { const p = ring(lerp(-.262, -.455, v), .012)(u); return p; }, 56, 9), { c: BLU, m: blue });
    g.add(seTube(ring(-.252, .004), .013, 72, 6), { c: DK, m: dark });
    // 정수리를 넘어가는 주황 줄무늬
    g.add(seSurf((u, v) => { const a = lerp(-.62, 1.95, v), x = lerp(-.075, .075, u); return sePt(x, Math.cos(a) * .47, -Math.sin(a) * .5, .006); }, 4, 26), { c: CORAL, m: coral });
    for (const s of [-1, 1]) g.add(seTube(t => { const a = lerp(-.62, 1.95, t); return sePt(s * .09, Math.cos(a) * .47, -Math.sin(a) * .5, .001); }, .005, 30, 5, false), { c: DK, m: dark });
    // 얼굴 테두리
    g.add(seTube(t => faceEdge(t, 1.045, .004), .034, 96, 10), { c: DK, m: [.5, .34, .1, 0] }); g.add(seTube(t => faceEdge(t, 1.125, .0), .012, 96, 6), { c: 0x9fb2bf, m: [.6, .3, .3, 0] });
    // 귀마개 모양 옆 마개
    for (const s of [-1, 1]) { g.cyl(.175, .19, .05, 28, { p: [s * .565, -.02, -.02], r: [0, 0, PI / 2], c: DK, m: dark }); g.cyl(.15, .165, .06, 28, { p: [s * .59, -.02, -.02], r: [0, 0, s > 0 ? -PI / 2 : PI / 2], c: BLU, m: blue }); g.add(new THREE.SphereGeometry(.075, 16, 8, 0, TAU, 0, PI / 2), { p: [s * .615, -.02, -.02], r: [0, 0, -s * PI / 2], s: [1, .4, 1], c: CREAM, m: shell }); }
    // 오른쪽 이마에 덧댄 수리판
    { const c0 = [.33, .3, .27]; const e1 = v3(...c0).normalize(), e2 = v3(0, 1, 0).cross(e1).normalize(), e3 = e1.clone().cross(e2), at = (a, b, o) => { const p = e1.clone().multiplyScalar(.5).addScaledVector(e2, a).addScaledVector(e3, b); return sePt(p.x, p.y, p.z, o); }; g.add(seSurf((u, v) => at(lerp(-.085, .085, u) + (v - .5) * .02, lerp(-.06, .06, v), .009), 5, 4), { c: 0x3f7f86, m: [.5, .5, .72, 0] }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = at(a * .068, b * .045, .012); g.add(new THREE.SphereGeometry(.0095, 6, 5), { p: p.slice(0, 3), c: 0xb8c2c6, m: st }); } }
    // 왼쪽 이마에 엇갈려 붙인 반창고
    { const e1 = v3(-.285, .355, .25).normalize(), e2 = v3(0, 1, 0).cross(e1).normalize(), e3 = e1.clone().cross(e2), at = (a, b, o) => { const p = e1.clone().multiplyScalar(.5).addScaledVector(e2, a).addScaledVector(e3, b); return sePt(p.x, p.y, p.z, o); }; bandage(g, at, .5, .0045); bandage(g, at, -.75, .0085); }
    for (let i = 0; i < 7; i++) { const p = ring(-.225, .002)(.53 + i * .07); g.add(new THREE.SphereGeometry(.0105, 6, 5), { p: p.slice(0, 3), c: 0xaab4b9, m: st }); }
    // 등: 코어 창과 이름판
    g.cyl(.165, .185, .07, 30, { p: [0, -.09, -.49], r: [PI / 2, 0, 0], c: DK, m: dark }); g.add(new THREE.TorusGeometry(.165, .017, 8, 40), { p: [0, -.09, -.53], c: 0x9fb2bf, m: st }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.cyl(.012, .012, .02, 6, { p: [Math.cos(a) * .165, -.09 + Math.sin(a) * .165, -.545], r: [PI / 2, 0, 0], c: DK, m: st }); }
    g.box(.37, .135, .03, { p: [0, .175, -.475], r: [.2, 0, 0], c: DK, m: dark, b: .012 });
    g.cyl(.13, .2, .1, 22, { p: [0, -.47, 0], c: DK, m: dark });
    rob.shell = mk(g.build(), M.shell, body); }
  // 등의 코어 불빛과 이름
  { const m = mk(new THREE.CircleGeometry(.075, 24), rob.mats.core, body, false); m.rotation.y = PI; m.position.set(0, -.09, -.532); const r = mk(new THREE.TorusGeometry(.115, .012, 6, 32), rob.mats.trim, body, false); r.position.set(0, -.09, -.532);
    const g = new Geo(), L = (x, y, w, h) => g.box(w, h, .01, { p: [x, y, 0], c: 0xffffff, b: 0 }), t = .017; // T BO
    L(-.115, .034, .085, t); L(-.115, -.004, t, .085); L(-.003, 0, t, .085); L(.022, .034, .05, t); L(.022, 0, .05, t); L(.022, -.034, .05, t); L(.05, .018, t, .022); L(.052, -.017, t, .022); L(.093, 0, t, .056); L(.153, 0, t, .056); L(.123, .034, .05, t); L(.123, -.034, .05, t);
    const n = mk(g.build(), rob.mats.trim, body, false); n.rotation.set(.2, PI, 0, 'YXZ'); n.position.set(.02, .175, -.492); n.rotation.set(-.2, PI, 0, 'YXZ'); }
  // 얼굴 유리: 눈은 셰이더가 그린다
  rob.fu = { uLk: { value: new THREE.Vector4() }, uLid: { value: new THREE.Vector4(1, 1, 0, 0) }, uFx: { value: new THREE.Vector4(1, 1, 0, 0) }, uEcol: { value: new Col(1, .62, .2).multiplyScalar(1.55) }, uCrk: { value: 0 } };
  { const f = new THREE.MeshStandardMaterial({ color: 0x05080d, roughness: .13, metalness: .0, envMapIntensity: .12 }); f.userData.u = rob.fu; patch(f, 'face', sh => { rep(sh, 'vertexShader', '#include <common>', '#include <common>\nvarying vec3 vFp;'); rep(sh, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvFp = position;'); rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nuniform sampler2D uNoise;\n' + FACE_GLSL); rep(sh, 'fragmentShader', '#include <emissivemap_fragment>', 'totalEmissiveRadiance += faceGlow();'); rep(sh, 'fragmentShader', '#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.; { vec2 g = vFp.xy/${FX.toFixed(3)}; float b = smoothstep(.0,.05,g.y-.34-.12*g.x*g.x)*smoothstep(.62,.5,g.y+.35*g.x*g.x)*smoothstep(.95,.2,abs(g.x+.3)); totalEmissiveRadiance += vec3(.5,.75,.9)*b*.03;
      vec3 V = normalize(vViewPosition); float nv = clamp(dot(normal,V),0.,1.); vec3 R = inverseTransformDirection(reflect(-V,normal),viewMatrix); vec4 sn = texture2D(uNoise, g*vec2(.9,1.3)), sr = texture2D(uNoise, mat2(.8,.6,-.6,.8)*g*vec2(4.2,.22)); float sm2 = smoothstep(.5,.75,sn.r*.6+sn.g*.4);
      vec3 rf = coatEnv(normalize(R+vec3(0.,.06,0.)),uSunDir); float lo = step(.5,uWorld); totalEmissiveRadiance += rf*(mix(.012,.1,lo)+mix(.42,.75,lo)*pow(1.-nv,3.))*(1.-.35*sm2*lo) + vec3(.03,.055,.065)*smoothstep(.7,.78,sr.r)*sm2*.35;
      if (uCrk > .5) { vec2 gj = g+(texture2D(uNoise,g*1.7).rg-.5)*.075+(texture2D(uNoise,g*6.).gb-.5)*.018; float cd = crack(gj), w = fwidth(cd)+1e-5, k = (1.-smoothstep(.0008,.0008+w*1.1,cd))*(.45+.8*sn.b), hz = exp(-cd*70.); totalEmissiveRadiance += (vec3(.35,.6,.68)*.34+uEcol*uFx.x*.12)*k + (vec3(.02,.04,.045)+uEcol*uFx.x*.02)*hz; } }`); });
    rob.face = mk(seSurf((u, v) => { return faceEdge(1 - u, Math.max(.001, v * 1.02), .008); }, 72, 14), f, body, false); rob.face.receiveShadow = true; }
  rob.eye = new THREE.Object3D(); rob.eye.position.set(0, 0, .2); body.add(rob.eye);
  // 귀: 끝이 둥근 토끼 귀. 왼쪽 끝은 한 번 이어 붙였다
  const earG = bent => { const g = new Geo(), sh = [], w = .078, L = .4; for (let i = 0; i <= 28; i++) { const a = i / 28 * PI, c = Math.cos(a), s = Math.sin(a); sh.push([c * w * (1 + .1 * s), L - .078 + s * .09]); } sh.push([-w * .92, .16], [-.045, .03], [.045, .03], [w * .92, .16]); g.add(extrude(sh, .035, [], .014), { c: CREAM, m: shell }); const inn = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * PI; inn.push([Math.cos(a) * w * .56, L - .1 + Math.sin(a) * .055]); } inn.push([-.03, .1], [.03, .1]); g.add(extrude(inn, .012, [], .004), { p: [0, 0, .026], c: CORAL, m: coral }); g.cyl(.045, .05, .09, 16, { r: [0, 0, PI / 2], c: DK, m: dark }); g.cyl(.026, .03, .08, 10, { p: [0, .05, 0], c: DK, m: dark }); if (bent) { g.box(.185, .035, .058, { p: [0, .255, 0], r: [0, 0, .1], c: 0x3f7f86, m: [.5, .5, .7, 0], b: .008 }); for (const s of [-1, 1]) g.add(new THREE.SphereGeometry(.009, 6, 5), { p: [s * .06, .255 + s * .006, .031], c: 0xb8c2c6, m: st }); } return g.build(); };
  rob.ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * .29, .365, -.06); mk(earG(s < 0), M.shell, e); body.add(e); return e; });
  // 안테나: 움직임을 따라 휘청인다
  { const a = rob.ant = new THREE.Group(); a.position.set(.12, .42, -.2); body.add(a); const g = new Geo(); g.cyl(.022, .028, .04, 10, { c: DK, m: dark }); for (let i = 0; i < 5; i++) g.add(new THREE.TorusGeometry(.017, .005, 5, 10), { p: [0, .03 + i * .012, 0], r: [PI / 2, 0, 0], c: 0x9fb2bf, m: st }); g.cyl(.005, .007, .24, 6, { p: [0, .19, 0], c: 0x9fb2bf, m: st }); mk(g.build(), M.shell, a); const b = mk(new THREE.SphereGeometry(.027, 12, 8), rob.mats.trim, a, false); b.position.y = .32; rob.av = [0, 0, 0, 0, 0, 0]; }
  // 자석 팔
  const sh = rob.shoulder = new THREE.Group(); sh.position.set(.65, -.02, -.02); sh.rotation.order = 'YXZ'; body.add(sh);
  const L = rob.armL = .4, seg = (w, c) => { const g = new Geo(); g.cyl(w * .42, w * .42, L, 12, { p: [0, 0, L / 2], r: [PI / 2, 0, 0], c: 0x59656c, m: st }); g.cyl(w * .72, w * .6, L * .56, 16, { p: [0, 0, L * .5], r: [PI / 2, 0, 0], c, m: shell }); g.cyl(w * .74, w * .74, .02, 16, { p: [0, 0, L * .68], r: [PI / 2, 0, 0], c: BLU, m: blue }); g.add(new THREE.SphereGeometry(w * .78, 14, 10), { c: DK, m: dark }); return g.build(); };
  const up = rob.upper = new THREE.Group(); sh.add(up); mk(seg(.085, CREAM), M.shell, up);
  const fo = rob.fore = new THREE.Group(); fo.position.z = L; up.add(fo); mk(seg(.075, CREAM), M.shell, fo);
  const wr = rob.wrist = new THREE.Group(); wr.position.z = L; fo.add(wr);
  { const g = new Geo(), R = .125, r = .046; g.add(new THREE.SphereGeometry(.055, 14, 10), { c: DK, m: dark }); g.cyl(.05, .04, .05, 14, { p: [0, 0, .045], r: [PI / 2, 0, 0], c: 0x9fb2bf, m: st }); g.add(new THREE.TorusGeometry(R, r, 12, 26, PI), { p: [0, 0, .06 + R + r * .6], r: [-PI / 2, 0, 0], c: CORAL, m: coral }); for (const s of [-1, 1]) { g.cyl(r, r, .06, 16, { p: [s * R, 0, .06 + R + r * .6 + .03], r: [PI / 2, 0, 0], c: CORAL, m: coral }); g.cyl(r * 1.02, r * 1.02, .065, 16, { p: [s * R, 0, .06 + R + r * .6 + .092], r: [PI / 2, 0, 0], c: 0xe8edf0, m: [.9, .22, .12, 0] }); } mk(g.build(), M.shell, wr);
    for (const s of [-1, 1]) { const t = mk(new THREE.CylinderGeometry(r * .92, r * .92, .012, 16), rob.mats.mag, wr, false); t.rotation.x = PI / 2; t.position.set(s * R, 0, .06 + R + r * .6 + .13); } }
  rob.magTip = new THREE.Object3D(); rob.magTip.position.z = .42; wr.add(rob.magTip);
  // 바퀴를 감싸는 짧은 다리
  { const g = new Geo(); for (const s of [-1, 1]) { g.box(.05, .47, .1, { p: [s * .212, .25, 0], c: 0x59656c, m: st, b: .014 }); g.box(.035, .3, .15, { p: [s * .242, .25, 0], c: CREAM, m: shell, b: .014 }); g.box(.012, .1, .1, { p: [s * .262, .3, 0], c: BLU, m: blue, b: .004 }); g.cyl(.085, .095, .06, 22, { p: [s * .235, 0, 0], r: [0, 0, s > 0 ? -PI / 2 : PI / 2], c: CORAL, m: coral }); g.cyl(.035, .035, .03, 6, { p: [s * .272, 0, 0], r: [0, 0, PI / 2], c: 0xb8c2c6, m: st }); } g.box(.52, .055, .2, { p: [0, .495, 0], c: DK, m: dark, b: .015 }); rob.fork = mk(g.build(), M.shell, lean); }
  rob.wheel = new THREE.Mesh(PARTS[0].geo, M.robot); rob.wheel.castShadow = rob.wheel.receiveShadow = true; rob.group.add(rob.wheel); { rob.mats.rim = glowMat(0xffb04a, 2.4); rob.base.rim = rob.mats.rim.color.clone(); const g = new THREE.TorusGeometry(.352, .0175, 6, 44); g.rotateY(PI / 2); rob.rims = [-1, 1].map(s => { const m = new THREE.Mesh(g, rob.mats.rim); m.position.x = s * .149; rob.wheel.add(m); return m; }); }
  rob.light = new THREE.PointLight(0xffb35c, 0, 14, 1.7); scene.add(rob.light); rob.lc = [new Col(1, .55, .2), new Col(.25, .62, 1)];
  rob.P = newPose();
}

const _a = v3(), _b = v3(), _q1 = new Q4(), _q2 = new Q4(), _q3 = new Q4();
function poseRobot(P) {
  const m = rob.mats, b = rob.base;
  m.core.color.copy(b.core).multiplyScalar(P.eye); m.trim.color.copy(b.trim).multiplyScalar(P.eye * .6 + .012); m.mag.color.copy(b.mag).multiplyScalar(.05 + P.mag * 3.4);
  _q1.setFromEuler(_e.set(P.leanP, P.yaw, P.leanR, 'YXZ'));
  m.rim.color.copy(b.rim).multiplyScalar(P.rim); for (const r of rob.rims) r.visible = P.on > .5 && P.rim > .01;
  rob.lean.visible = P.on > .5;
  if (P.on > .5) {
    _a.set(P.x, P.y + WR, P.z); rob.lean.position.copy(_a); rob.lean.quaternion.copy(_q1); rob.lean.scale.set(1, Math.max(.12, P.leg), 1);
    _b.set(0, LEG * P.leg + P.bY + .02, 0).applyQuaternion(_q1).add(_a); rob.body.position.copy(_b);
    rob.wheel.position.copy(_a); rob.wheel.quaternion.copy(_q1).multiply(_q2.setFromAxisAngle(_s.set(1, 0, 0), P.spin)); rob.wheel.visible = true;
  } else { rob.body.position.set(P.x, P.y + P.bY, P.z); rob.wheel.visible = !!P.wq; if (P.wq) { rob.wheel.position.set(P.wx, P.wy, P.wz); rob.wheel.quaternion.copy(P.wq); } }
  rob.body.quaternion.copy(_q1).multiply(_q3.setFromEuler(_e.set(P.bPitch, P.bYaw, P.bRoll, 'YXZ')));
  { const s = clamp(P.sq, -.3, .3); rob.body.scale.set(1 - s * .5, 1 + s, 1 - s * .5); } // 찌그러짐과 늘어남
  // 눈: 1 = 활짝, 0 = 감김. lidT = 기울기(+ 슬픔, - 결의), joy = 웃는 눈
  const F = rob.fu; { const q = G.uT.value; F.uLk.value.set(P.eyeX, P.eyeY, P.wet * Math.sin(q * 9.1) * .028, P.wet * Math.sin(q * 7.3 + 1) * .022); } F.uLid.value.set(clamp(P.lidU, 0, 1), clamp(P.lidL, 0, 1), P.lidT, P.joy); F.uFx.value.set(P.eye, clamp(P.iris, .55, 1.3), P.blush, P.wet); rob.body.updateMatrixWorld(true); G.uBI.value.copy(rob.body.matrixWorld).invert(); G.uBE.value.set(P.eyeX, P.eyeY, P.eye * (1 - .55 * P.joy), 1); G.uBL.value.set(clamp(P.lidU, 0, 1), clamp(P.lidL, 0, 1), 0, 0);
  const ear = v => v > 0 ? lerp(.62, .1, v) : lerp(.62, 2.2, -v);
  rob.ears[0].rotation.set(-.12 - .2 * P.earL, .25, ear(P.earL)); rob.ears[1].rotation.set(-.12 - .2 * P.earR, -.25, -ear(P.earR));
  // 안테나 스프링
  { const A = rob.av, now = G.uT.value, dt = clamp(now - A[4], 0, .05); A[4] = now; if (dt > 0) { const n = Math.ceil(dt / .017), h = dt / n; _a.set(0, 1, 0).applyQuaternion(rob.body.quaternion); const tx = rob.body.position.x + _a.x * .5, tz = rob.body.position.z + _a.z * .5; const vx = A[5] === 0 ? 0 : (tx - A[6]) / dt, vz = A[5] === 0 ? 0 : (tz - A[7]) / dt; const ax = clamp((vx - (A[8] || 0)) / dt, -60, 60), az = clamp((vz - (A[9] || 0)) / dt, -60, 60); A[5] = 1; A[6] = tx; A[7] = tz; A[8] = vx; A[9] = vz; for (let i = 0; i < n; i++) { A[2] += (-A[0] * 260 - A[2] * 7 - ax * 2.2) * h; A[3] += (-A[1] * 260 - A[3] * 7 - az * 2.2) * h; A[0] = clamp(A[0] + A[2] * h, -.7, .7); A[1] = clamp(A[1] + A[3] * h, -.7, .7); } } _a.set(A[0], 0, A[1]).applyQuaternion(_q3.copy(rob.body.quaternion).invert()); rob.ant.rotation.set(-.25 + _a.z, 0, -.12 - _a.x); }
  // 팔: 0 = 접힘, 1 = 뻗음
  const al = lerp(1.42, .32, P.arm); rob.shoulder.rotation.set(lerp(1.25, P.aPitch, sstep(0, .5, P.arm)), lerp(-.12, P.aYaw, sstep(0, .5, P.arm)), 0); rob.upper.rotation.x = -al; rob.fore.rotation.x = al * 2; rob.wrist.rotation.x = -al;
  rob.body.updateMatrixWorld(true);
  { const e = P.eye * 2.6 * clamp(P.lidU * 1.4, .25, 1), g = P.mag * 3; rob.light.color.copy(rob.lc[0]).lerp(rob.lc[1], g / (e + g + .001)); rob.light.position.set(0, .02, .85).applyMatrix4(rob.body.matrixWorld); rob.light.intensity = (e + g) * rob.lightK; }
}
rob.lightK = 1;
// 팔이 월드 좌표를 겨누는 각도
function aimArm(P, target) { rob.body.updateMatrixWorld(true); _a.copy(target); rob.body.worldToLocal(_a).sub(rob.shoulder.position); P.aYaw = clamp(Math.atan2(_a.x, _a.z), -1.2, 2.2); P.aPitch = clamp(-Math.atan2(_a.y, Math.hypot(_a.x, _a.z)), -1.2, 1); }
function aimEye(P, target, k = 1) { rob.body.updateMatrixWorld(true); _a.copy(target); rob.body.worldToLocal(_a).sub(rob.eye.position); P.eyeX = clamp(Math.atan2(_a.x, _a.z) / .62, -1, 1) * k; P.eyeY = clamp(Math.atan2(_a.y, Math.hypot(_a.x, _a.z)) / .55, -1, 1) * k; }
