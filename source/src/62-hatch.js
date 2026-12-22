// ───────────────────────── 해치 연출: 잔조각 폭포, 경고등 빛줄기, 문틈 빛 ─────────────────────────
// 물리 고철 300개 사이를 채우는 잔조각. 물리와 같은 낙하식(중력 9.81, 감쇠 .178)을 정점 셰이더에서 푼다.
const SIM = { T: null };
function simTime(t) { if (!SIM.T) { SIM.T = [0]; for (let i = 0, s = 0; i < 40 * 60; i++) { s += timeScale(i / 60) / 60; SIM.T.push(s); } } const x = clamp(t * 60, 0, SIM.T.length - 1.001), i = Math.floor(x); return lerp(SIM.T[i], SIM.T[i + 1], x - i); }
function scrapGeos() {
  const R = rng(515), rust = [.5, .6, .8, 0], worn = [.55, .45, .38, 0], pal = [RUST, 0x7d3a1c, 0x55636b, 0x8b98a0, TEAL, 0xa8741e, 0x39464c, 0x9fb4c0], out = [];
  { const g = new Geo(); g.box(.9, .05, .6, { r: [0, 0, .25], p: [-.4, .1, 0], c: 0xd4dde4, m: worn, b: 0 }); g.box(.7, .05, .6, { r: [.1, 0, -.45], p: [.35, .05, 0], c: 0xb9c6d0, m: worn, b: 0 }); g.box(.12, .06, .6, { r: [0, 0, .25], p: [-.55, .1, 0], c: 0x2b5fae, m: worn, b: 0 }); out.push(g.build()); }                       // 꺾인 판
  { const g = new Geo(); g.box(1.9, .07, .3, { c: RUST, m: rust, b: 0 }); g.box(1.9, .3, .07, { p: [0, .15, .12], c: 0x7d3a1c, m: rust, b: 0 }); out.push(g.build()); }                                                               // 앵글
  { const g = new Geo(); g.cyl(.13, .13, 1.5, 7, { r: [0, 0, PI / 2], c: TEAL, m: worn }); g.cyl(.19, .19, .12, 7, { r: [0, 0, PI / 2], p: [.7, 0, 0], c: 0x39464c, m: rust }); out.push(g.build()); }                           // 관
  { const g = new Geo(); for (let i = 0; i < 4; i++) g.box(R.r(.25, .6), R.r(.2, .5), R.r(.25, .6), { p: [R.r(-.28, .28), R.r(-.2, .2), R.r(-.28, .28)], r: [R() * 3, R() * 3, 0], c: R.pick(pal), m: i % 2 ? rust : worn, b: 0 }); out.push(g.build()); } // 뭉치
  return out;
}
function buildHatchFX() {
  const R = rng(616), geos = scrapGeos(), per = 900, U = fx.scU = { uST: { value: -1 }, uLine: { value: v3(0, 0, 0) }, uLineOn: { value: 0 }, uBR: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1 }); mat.userData.u = { uEmis: { value: 1 }, uRust: { value: 1 }, ...U };
  const base = metalEdit(false);
  patch(mat, 'scrap', sh => {
    base(sh);
    rep(sh, 'vertexShader', '#include <common>', `#include <common>
      attribute vec4 aDrop; attribute vec4 aSpin; uniform float uST, uLineOn; uniform vec3 uLine;
      vec3 rotA(vec3 p, vec3 a, float w){ float c = cos(w), s = sin(w); return p*c + cross(a,p)*s + a*dot(a,p)*(1.-c); }`);
    rep(sh, 'fragmentShader', '#include <common>', '#include <common>\nuniform float uBR;'); rep(sh, 'fragmentShader', '#include <opaque_fragment>', `if (uBR > .01) { vec3 V = normalize(vViewPosition), Nw = inverseTransformDirection(normal,viewMatrix); float nv = clamp(dot(normal,V),0.,1.); outgoingLight += uBR*(vec3(1.25,1.02,.74)*pow(1.-nv,2.6)*smoothstep(-.25,.7,dot(Nw,uSunDir)) + diffuseColor.rgb*vec3(.5,.66,.9)*(.5+.5*Nw.y)*.55 + diffuseColor.rgb*vec3(1.,.72,.42)*max(0.,-Nw.y)*.5); }\n#include <opaque_fragment>`);
    rep(sh, 'vertexShader', '#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float sAge = uST - aDrop.x, sAng = aSpin.w*sAge + aDrop.x*7.; objectNormal = rotA(objectNormal, aSpin.xyz, sAng);`);
    rep(sh, 'vertexShader', '#include <begin_vertex>', `#include <begin_vertex>
      { float sc = length(instanceMatrix[0].xyz), e = 1.-exp(-.178*sAge); vec3 W = vec3(aDrop.y*(1.+.07*sAge), ${(HATCH_Y + 4).toFixed(1)} - 55.11*sAge + (309.6-11.2*(1.+aDrop.w))*e, aDrop.z*(1.+.07*sAge));
        float k = step(0.,sAge)*step(sAge,9.); if (uLineOn > .5) { vec3 ab = uLine-cameraPosition, ap = W-cameraPosition; float h = clamp(dot(ap,ab)/dot(ab,ab),0.,1.); k *= smoothstep(1.3,2.8,length(ap-ab*h)); } k *= smoothstep(1.5,5.,distance(W,cameraPosition));
        transformed = rotA(transformed, aSpin.xyz, sAng)*k + W/sc; }`);
  });
  fx.scrap = geos.map((g, gi) => {
    const im = instanced(g, mat, per), A = new Float32Array(per * 4), S = new Float32Array(per * 4), m = new M4(), a0 = simTime(15.1), a1 = simTime(23.4), am = simTime(20);
    for (let i = 0; i < per; i++) { const u = (i + R()) / per, a = R() * TAU, r = Math.sqrt(R()) * 10.4, s = .22 + .62 * Math.pow(R(), 2.4); im.setMatrixAt(i, m.makeScale(s, s, s)); im.setColorAt(i, tintOf(R, .35)); im.geometry.attributes.aSeed.array[i] = R() * 9; A.set([u < .66 ? lerp(a0, am, Math.pow(u / .66, .8)) : lerp(am, a1, (u - .66) / .34), Math.cos(a) * r, Math.sin(a) * r, R.r(-.4, .8)], i * 4); _a.set(R.r(-1, 1), R.r(-1, 1), R.r(-1, 1)).normalize(); S.set([_a.x, _a.y, _a.z, R.r(1, 5.5) * R.sgn()], i * 4); }
    im.geometry.setAttribute('aDrop', new THREE.InstancedBufferAttribute(A, 4)); im.geometry.setAttribute('aSpin', new THREE.InstancedBufferAttribute(S, 4)); im.receiveShadow = true; im.visible = false; scene.add(im); return im;
  });
  // 문이 열리는 순간 압력에 밀려 터져 나오는 고철: 옆에서 본 폭포(2B)에서만 보인다. 큰 것은 실제 파츠 11종
  { const RB = rng(1515), m = new M4(), WA = Array.from({ length: 12 }, () => RB() * TAU), fallY = (a, v) => 764 - 55.11 * a + (309.6 - v * 5.618) * (1 - Math.exp(-.178 * a)), set = [...[2, 4, 5, 6, 7, 8, 10, 13, 14, 15, 17].map(k => [PARTS[k].geo, 24, 1.05, 2.3]), ...geos.map(g => [g, 430, .4, 1.55])];
    fx.burst = set.map(([g, n, s0, s1], gi) => { const im = instanced(g, mat, n), A = new Float32Array(n * 4), S = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { let tr = 15.5 + 4 * Math.pow(RB(), .92); const w = Math.floor((tr - 15.5) / .36); tr = lerp(tr, 15.68 + w * .36, .5); const big = gi < 11, near = big && i < 1 && gi % 3 === 0, a = WA[w % 12] + (RB() + RB() - 1) * 2.3, r = Math.sqrt(RB()) * lerp(3.4, big ? 8.4 : 10, sstep(15.4, 17.3, tr)); let v = lerp(19, 9, clamp((tr - 15.5) / 3)) + RB() * 6, x = Math.cos(a) * r, z = Math.sin(a) * r, T0 = simTime(tr), s = s0 + (s1 - s0) * Math.pow(RB(), big ? 1.4 : 2.2);
        if (near) { v = 15; const tp = 18.8 + gi / 9 * .95, q0 = gi / 9; x = 7.6 + RB.r(-1, 1) + q0; z = 4.6 + RB.r(-3, 3); let q = 0; while (fallY(q, v) > 712 && q < 8) q += .02; T0 = simTime(tp) - q; s = 1.75; }
        im.setMatrixAt(i, m.makeScale(s, s, s)); im.setColorAt(i, tintOf(RB, .3)); im.geometry.attributes.aSeed.array[i] = RB() * 9; A.set([T0, x, z, v / 2 - 1], i * 4); _a.set(RB.r(-1, 1), RB.r(-1, 1), RB.r(-1, 1)).normalize(); S.set([_a.x, _a.y, _a.z, RB.r(.8, big ? 3.2 : 6) * RB.sgn()], i * 4); }
      im.geometry.setAttribute('aDrop', new THREE.InstancedBufferAttribute(A, 4)); im.geometry.setAttribute('aSpin', new THREE.InstancedBufferAttribute(S, 4)); im.receiveShadow = true; im.visible = false; scene.add(im); return im; }); }
  // 회전 경고등: 테두리 네 곳에서 도는 주황 빛기둥
  { const P = [], N = [], B = [], V = [], n = 20; for (let b = 0; b < 4; b++) for (let i = 0; i < n; i++) { const q = [[i, 0], [i + 1, 0], [i + 1, 1], [i, 0], [i + 1, 1], [i, 1]]; for (const [j, v] of q) { const a = j / n * TAU, r = lerp(.35, 6.5, v); P.push(v * 34, Math.sin(a) * r - v * 5, Math.cos(a) * r); N.push(0, Math.sin(a), Math.cos(a)); B.push(b / 4 * TAU + .4); V.push(v); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 1)); g.setAttribute('aV', new THREE.BufferAttribute(new Float32Array(V), 1));
    const m = new THREE.ShaderMaterial({ uniforms: G, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: /* glsl */`attribute float aB,aV; uniform vec3 uAlarm; varying vec3 vN,vW; varying float vV; vec3 ry(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); }
      void main(){ float a = uAlarm.y + aB*2.; vec3 p = ry(position,a)+vec3(cos(aB)*19.6,-1.6,sin(aB)*19.6); vN = ry(normal,a); vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; vV = aV; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`uniform vec3 uAlarm; varying vec3 vN,vW; varying float vV; void main(){ float f = abs(dot(normalize(cameraPosition-vW),normalize(vN))); gl_FragColor = vec4(vec3(1.,.36,.05)*pow(f,2.2)*pow(1.-vV,1.8)*uAlarm.x*.85,1.); }` });
    fx.alarm = new THREE.Mesh(g, m); fx.alarm.frustumCulled = false; fx.alarm.renderOrder = 10; uni.group.add(fx.alarm); }
  // 잠금 해제 증기: 테두리를 따라 아래로 뿜는 24갈래
  { const P = [], N = [], B = [], V = [], n = 10; for (let b = 0; b < 24; b++) for (let i = 0; i < n; i++) for (let l = 0; l < 4; l++) { const v0 = l / 4, v1 = (l + 1) / 4; for (const [j, v] of [[i, v0], [i + 1, v0], [i + 1, v1], [i, v0], [i + 1, v1], [i, v1]]) { const a = j / n * TAU, r = lerp(.12, 1.7, Math.pow(v, .8)), th = b / 24 * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, R1 = 13.05 + v * 2.2 + x; P.push(Math.sin(th) * R1 + Math.cos(th) * z, -1 - v * 9.5, Math.cos(th) * R1 - Math.sin(th) * z); N.push(Math.sin(th) * Math.cos(a) + Math.cos(th) * Math.sin(a), 0, Math.cos(th) * Math.cos(a) - Math.sin(th) * Math.sin(a)); B.push(b); V.push(a / TAU, v); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 1)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(V), 2));
    fx.steamU = { ...G, uSt: { value: 0 } }; const m = new THREE.ShaderMaterial({ uniforms: fx.steamU, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute float aB; varying float vB; varying vec2 vUv; varying vec3 vN,vW; void main(){ vUv = uv; vB = aB; vN = normal; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`uniform float uSt; uniform sampler2D uNoise; varying float vB; varying vec2 vUv; varying vec3 vN,vW; void main(){ float id = floor(vB+.5), t = uSt-12.82-mod(id*7.+.5,5.)*.02, d = .55+mod(id*5.+.5,7.)*.2, front = clamp(t*3.4,0.,1.), v = vUv.y; float env = smoothstep(0.,.05,t)*(1.-smoothstep(d*.6,d+.35,t-v*.35));
        float n = texture2D(uNoise, vec2(vUv.x*.25+vB*.137, v*.16-t*.62+vB*.31)).r*.62+texture2D(uNoise, vec2(vUv.x*.25+vB*.31, v*.42-t*1.3)).g*.38; float f = abs(dot(normalize(cameraPosition-vW),normalize(vN)));
        float a = env*pow(f,2.4)*smoothstep(front,front-.4,v)*pow(1.-v,1.2)*smoothstep(.2+v*.42,.95,n+.3*(1.-v)); gl_FragColor = vec4(vec3(.86,.93,1.)*(.62+.4*n), min(1.,a*1.25)); }` });
    fx.steam = new THREE.Mesh(g, m); fx.steam.frustumCulled = false; fx.steam.renderOrder = 9; fx.steam.visible = false; uni.group.add(fx.steam); }
  // 폭포를 감싸는 먼지 기둥
  { const g = new THREE.CylinderGeometry(1, 1, 1, 32, 10, true); g.translate(0, -.5, 0); fx.plumeU = { ...G, uSt: { value: 0 }, uPl: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: fx.plumeU, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying vec2 vUv; varying vec3 vN,vW; void main(){ float v = -position.y; vUv = vec2(uv.x,v); float r = 8.+v*13.; vN = normalize(vec3(position.x,.0,position.z)); vec4 w = modelMatrix*vec4(position.x*r, position.y*78.-2., position.z*r, 1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`uniform float uSt,uPl; uniform sampler2D uNoise; uniform vec3 uSunDir; varying vec2 vUv; varying vec3 vN,vW; void main(){ float v = vUv.y, s = uSt; vec2 q = vec2(vUv.x*2., v*1.1-s*.34); float n = texture2D(uNoise,q).r*.55+texture2D(uNoise,q*vec2(2.,1.9)-vec2(0.,s*.3)).b*.3+texture2D(uNoise,q*vec2(5.,4.)-vec2(0.,s*.8)).g*.15; vec3 e = normalize(cameraPosition-vW); float f = abs(dot(normalize(vec3(e.x,.001,e.z)),vN));
        float front = clamp((s-uPl)*.42,0.,1.); float a = pow(f,1.6)*smoothstep(.3,.72,n)*smoothstep(0.,.08,v)*smoothstep(front,front-.35,v)*(1.-v*.55); float lit = .5+.5*dot(vN,normalize(vec3(uSunDir.x,0.,uSunDir.z))); gl_FragColor = vec4(mix(vec3(.2,.17,.16),vec3(1.,.87,.72),lit*lit*.8+n*.2), a*.74); }` });
    fx.plume = new THREE.Mesh(g, m); fx.plume.frustumCulled = false; fx.plume.renderOrder = 8; fx.plume.visible = false; uni.group.add(fx.plume); }
  // 문틈으로 새는 빛
  { const P = [], V = []; for (let i = 0; i < NDOOR; i++) { const a = (i + .5) / NDOOR * TAU, s = Math.sin(a), c = Math.cos(a); for (let j = 0; j < 6; j++) { const r0 = j * 2, r1 = r0 + 2; for (const [r, v] of [[r0, 0], [r1, 0], [r1, 1], [r0, 0], [r1, 1], [r0, 1]]) { const k = 1 + v * .55; P.push(s * r * k, -v * 30, c * r * k); V.push(r / 12, v); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(V), 2));
    fx.slitU = { ...G, uSL: { value: 0 } }; const m = new THREE.ShaderMaterial({ uniforms: fx.slitU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uSL,uT; uniform sampler2D uNoise; varying vec2 vUv; varying vec3 vW; void main(){ float n = texture2D(uNoise, vec2(vUv.x*.6+vW.x*.03, uT*.05+vUv.y*.04)).g; float a = smoothstep(.3,.75,n)*pow(1.-vUv.y,1.6)*smoothstep(1.,.75,vUv.x)*smoothstep(0.,.05,vUv.y); gl_FragColor = vec4(vec3(1.,.86,.62)*a*uSL,1.); }` });
    fx.slit = new THREE.Mesh(g, m); fx.slit.frustumCulled = false; fx.slit.renderOrder = 10; fx.slit.visible = false; uni.group.add(fx.slit); }
}
function updateHatchFX(t) {
  const on = t > 15 && t < 29.4; for (const m of fx.scrap) m.visible = on; for (const m of fx.burst) m.visible = t > 15.4 && t < 20; fx.scU.uBR.value = t < 20 ? 1.45 : 0; fx.scU.uST.value = simTime(t); const line = t >= 20 && on; fx.scU.uLineOn.value = line ? 1 : 0; if (line) { const c = phys.core.translation(); fx.scU.uLine.value.set(c.x, c.y, c.z); }
  const k = kf(t, [[12.05, 0], [12.2, 1], [19, 1], [21, 0]]); G.uAlarm.value.set(k, t * 3.4, 0); fx.alarm.visible = k > .01;
  const s = kf(t, [[13.55, 0], [13.9, .16], [14.45, .22], [14.8, .55, 'l'], [15.3, .9], [16.1, 1.1], [17.6, 0]]); fx.slitU.uSL.value = s; fx.slit.visible = s > .01;
  fx.steamU.uSt.value = t; fx.steam.visible = t > 12.8 && t < 15; fx.plumeU.uSt.value = simTime(t); fx.plumeU.uPl.value = simTime(15.4); fx.plume.visible = t > 15.4 && t < 20;
}
// 물리 틱마다: 문이 갈라질 때 새어 나오는 먼지
function hatchDust(t, once) {
  if (t > 15.6 && t < 20 && phys.tick % 6 === 0) { const a = FR() * TAU, r = 2 + FR() * 6; puffDust(Math.sin(a) * r, HATCH_Y - 12 - FR() * 18, Math.cos(a) * r, 1, { s: 5, sp: 1.6, up: -17, a: .15, life: 3, gs: .8, spread: 1, c: [.62, .56, .52] }); }
}
