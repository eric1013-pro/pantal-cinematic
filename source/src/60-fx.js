// ───────────────────────── 하늘, 구름, 먼지, 불꽃, 빛줄기 ─────────────────────────
const fx = {};
const BILL_VERT_HEAD = `attribute vec2 corner;`;
function quadGeo(attrs, n) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const k in attrs) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * attrs[k]), attrs[k]); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = n; return g;
}
const PUFF_SHADE = /* glsl */`
  uniform sampler2D uCloudTex; uniform vec3 uCLit, uCShade, uCRim; uniform float uCThru;
  vec4 puff(vec2 uv, float kind, float rot, vec3 vp){
    float c = cos(rot), s = sin(rot);
    vec4 t = texture2D(uCloudTex, clamp(uv*.5+.5,.01,.99)*.5 + vec2(mod(kind,2.), floor(kind*.5))*.5);
    vec2 n2 = (t.rg-.5)*2.; n2 = mat2(c,s,-s,c)*n2;
    vec3 n = normalize(vec3(n2, .55));
    vec3 L = normalize((viewMatrix*vec4(uSunDir,0.)).xyz);
    float up = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz).y;
    float d = dot(n, L)*.5+.5, u = dot(n, normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))*.5+.5;
    vec3 col = mix(uCShade, uCLit, clamp(d*.72+u*.42-.12 + t.b*.12,0.,1.));
    float back = pow(max(0., dot(normalize(vp), L)), 6.);
    col += uCRim*back*(1.-t.a*.75)*uCThru;
    vec2 ed = smoothstep(vec2(1.), vec2(.8), abs(uv)); // 아틀라스 칸 경계가 비치지 않게
    return vec4(col, t.a*ed.x*ed.y);
  }`;
const HGLOW = ` uniform float uGlow; vec3 hGlow(vec3 d){ if(uGlow<.01) return vec3(0.); float y = max(d.y,0.), az = max(0.,dot(normalize(d.xz+1e-4),vec2(-.6,-.8))); float n = texture2D(uNoise, vec2(atan(d.x,d.z)*.5,y*.9)).r; return vec3(.15,.036,.006)*uGlow*exp(-y*7.)*(.12+.88*pow(az,6.))*(.4+n); }\n`;
function buildFX() {
  // 하늘 돔
  const U = fx.sky = { ...G, uZen: { value: new Col() }, uMid: { value: new Col() }, uHor: { value: new Col() }, uSunK: { value: 1 }, uSkyFog: { value: 0 }, uGlow: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`varying vec3 vD; uniform vec3 uZen,uMid,uHor,uFogCol,uFogSun,uSunDir; uniform float uSunK,uSkyFog,uWorld; uniform sampler2D uNoise;` + HGLOW + /* glsl */`
    void main(){ vec3 d = normalize(vD); float y = d.y; float s = max(dot(d,uSunDir),0.);
      vec3 c = mix(uHor, uMid, smoothstep(0.,.22,y)); c = mix(c, uZen, smoothstep(.15,.85,y));
      if(uWorld<.5){ vec2 q = d.xz/(abs(d.y)+.22); float ci = texture2D(uNoise, q*vec2(.09,.03)+.1).r*.6+texture2D(uNoise, q*vec2(.3,.07)).g*.4; c = mix(c, vec3(1.), smoothstep(.52,.95,ci)*.4*smoothstep(.04,.4,y)); }
      c += uFogSun*(pow(s,8.)*.18 + pow(s,60.)*.5)*uSunK + vec3(1.,.95,.86)*smoothstep(.9994,.9998,s)*40.*uSunK + vec3(1.,.95,.88)*pow(s,900.)*4.*uSunK;
      vec3 f = mix(uFogCol,uFogSun,pow(s,5.)); c = mix(c, f, max(uSkyFog, smoothstep(.05,-.04,y)*(.999)));
      c += hGlow(d);
      gl_FragColor = vec4(c,1.); }` })); dome.frustumCulled = false; dome.renderOrder = -100; scene.add(dome);
  const CU = fx.cu = { ...G, uCLit: { value: new Col() }, uCShade: { value: new Col() }, uCRim: { value: new Col() }, uCThru: { value: 1 }, uCA: { value: 1 }, uHole: { value: new THREE.Vector4(0, 0, 0, 1) } };
  // 구름 바다 표면 (방사형 격자)
  { const nr = 90, na = 128, pos = [], idx = []; for (let j = 0; j <= nr; j++) { const r = 6 + Math.pow(j / nr, 2.4) * 9000; for (let i = 0; i <= na; i++) { const a = i / na * TAU; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } } for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i; idx.push(a, a + na + 1, a + 1, a + 1, a + na + 1, a + na + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
    fx.deckU = { ...CU, uDeckY: { value: 520 }, uAmp: { value: 62 }, uDA: { value: 1 }, uHor: U.uHor, uGlow: U.uGlow };
    const m = new THREE.ShaderMaterial({ uniforms: fx.deckU, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: /* glsl */`uniform sampler2D uNoise; uniform float uDeckY,uAmp,uT; varying vec3 vW; varying float vH;
      float hh(vec2 p){ vec2 d = vec2(uT*.0012,uT*.0007); return texture2D(uNoise,p*.00042+d).r*.62+texture2D(uNoise,p*.0016+d*2.).r*.28+texture2D(uNoise,p*.0052-d).g*.1; }
      void main(){ vec3 w = position; w.xz += cameraPosition.xz; float h = hh(w.xz); vH = h; w.y = uDeckY + (h-.5)*2.*uAmp*(1.+smoothstep(600.,3500.,length(position))*1.6); vW = w; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: FOG_GLSL + /* glsl */`varying vec3 vW; varying float vH; uniform sampler2D uNoise; uniform vec3 uCLit,uCShade,uCRim,uHor; uniform float uT,uDA,uWorld,uAmp; uniform vec4 uHole;` + HGLOW + /* glsl */`
      float hh(vec2 p){ vec2 d = vec2(uT*.0012,uT*.0007); return texture2D(uNoise,p*.00042+d).r*.62+texture2D(uNoise,p*.0016+d*2.).r*.28+texture2D(uNoise,p*.0052-d).g*.1+texture2D(uNoise,p*.017).r*.03; }
      void main(){ float L = length(vW-cameraPosition); float e = 26.+L*.012; float h = hh(vW.xz), hx = hh(vW.xz+vec2(e,0.)), hz = hh(vW.xz+vec2(0.,e));
        vec3 n = normalize(vec3((h-hx)/e*uAmp*4.2, 1., (h-hz)/e*uAmp*4.2)); float under = step(cameraPosition.y, vW.y); if(under>.5) n.y = -n.y;
        float d = smoothstep(.2,1.02, dot(n,uSunDir)*.66+.34 + (h-.5)*1.5); vec3 c = mix(uCShade, uCLit, d);
        float hole = 0.; if(uHole.w<1.){ float q = length((vW.xz-uHole.xy)/uHole.z) + (h-.5)*.9; hole = smoothstep(1.,.35,q); c += uCRim*smoothstep(1.6,.5,q)*.8; }
        if(under>.5) c = mix(uCShade*.75, uCLit*.8, smoothstep(.62,.3,h)) + uCRim*(uHole.w<1. ? smoothstep(3.2,.4,length((vW.xz-uHole.xy)/uHole.z))*.7 : 0.);
        c = applyFog(c, vW); c = mix(c, uHor, smoothstep(900.,4200.,L)*uWorld); c += hGlow((vW-cameraPosition)/L); float a = uDA*(1.-hole*.96)*smoothstep(3.,38.,L);
        gl_FragColor = vec4(c, a); }` });
    fx.deck = new THREE.Mesh(g, m); fx.deck.frustumCulled = false; fx.deck.renderOrder = 5; scene.add(fx.deck); }
  // 구름 덩어리
  { const N = 300, g = quadGeo({ iPos: 3, iDat: 4 }, N + 60), R = rng(808); fx.puffs = [];
    for (let i = 0; i < N; i++) { let x, y, z, s; if (i < 190) { const a = R() * TAU, r = 260 + Math.pow(R(), 1.4) * 3600; x = Math.cos(a) * r; z = Math.sin(a) * r; s = R.r(90, 210) * (1 + r / 2600); y = 512 + R.r(-8, 34) + s * .1; } else if (i < 250) { const a = R() * TAU, r = R.r(30, 420); x = Math.cos(a) * r; z = Math.sin(a) * r; s = R.r(50, 120); y = 505 + R.r(-30, 30); } else { const a = R() * TAU, r = R.r(520, 1500); x = Math.cos(a) * r; z = Math.sin(a) * r; s = R.r(40, 130); y = R.r(640, 1050); }
      fx.puffs.push({ x, y, z, s, k: Math.floor(R() * 4), r: R.r(-.35, .35) + (R() < .5 ? 0 : 0), a: i >= 250 ? R.r(.35, .75) : R.r(.7, 1), fl: R() < .5 ? -1 : 1, set: i >= 250 ? 1 : 0, d: 0 }); }
    { const K = [[330, 512, 2700], [290, 524, 2470], [235, 566, 2250]]; for (let i = 0; i < 54; i++) { const u = i / 54 * 2, a = K[Math.floor(u)], b = K[Math.min(2, Math.floor(u) + 1)], f = u % 1, s = R.r(16, 52), an = R() * TAU, r = s * .55 + R.r(4, 46); fx.puffs.push({ x: lerp(a[0], b[0], f) - 30 * u + Math.cos(an) * r, y: lerp(a[1], b[1], f) + Math.sin(an) * r * .7, z: lerp(a[2], b[2], f) - 60, s, k: i % 4, r: R.r(-.6, .6), a: R.r(.5, .95), set: 2, d: 0 }); } }
    const m = new THREE.ShaderMaterial({ uniforms: CU, transparent: true, depthWrite: false, vertexShader: /* glsl */`attribute vec3 iPos; attribute vec4 iDat; varying vec2 vUv; varying vec4 vD2; varying vec3 vVP; varying vec3 vW; uniform float uT;
      void main(){ vUv = position.xy; vD2 = iDat; vec3 wp = iPos; vec4 mv = viewMatrix*vec4(wp,1.); float c = cos(iDat.z), s = sin(iDat.z); vec2 o = mat2(c,s,-s,c)*(position.xy*vec2(1.35,.9)); mv.xy += o*iDat.x; vVP = mv.xyz; vW = wp; vW.y += o.y*iDat.x*.6; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: FOG_GLSL + PUFF_SHADE + /* glsl */`varying vec2 vUv; varying vec4 vD2; varying vec3 vVP; varying vec3 vW; uniform float uCA;
      void main(){ vec4 p = puff(vUv, vD2.y, vD2.z, vVP); float L = length(vVP); float a = p.a*vD2.w*uCA*smoothstep(4.,vD2.x*.75+6.,L); if(a<.004) discard; vec3 c = applyFog(p.rgb, vW); gl_FragColor = vec4(c,a); }` });
    fx.puffM = new THREE.Mesh(g, m); fx.puffM.frustumCulled = false; fx.puffM.renderOrder = 6; scene.add(fx.puffM); }
  // 먼지·연기 입자 (CPU 풀)
  { const N = fx.ND = 340, g = quadGeo({ iPos: 3, iDat: 4, iCol: 4 }, N); fx.dust = Array.from({ length: N }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, gs: 1, k: 0, r: 0, vr: 0, a: 0, c: [1, 1, 1] })); fx.dn = 0;
    fx.dU = { ...CU, uDustLit: { value: new Col() }, uRobL: { value: v3() }, uRobC: { value: new Col() } };
    const m = new THREE.ShaderMaterial({ uniforms: fx.dU, transparent: true, depthWrite: false, vertexShader: /* glsl */`attribute vec3 iPos; attribute vec4 iDat; attribute vec4 iCol; varying vec2 vUv; varying vec4 vD2; varying vec4 vC; varying vec3 vVP; varying vec3 vW;
      void main(){ vUv = position.xy; vD2 = iDat; vC = iCol; vec4 mv = viewMatrix*vec4(iPos,1.); float c = cos(iDat.z), s = sin(iDat.z); vec2 o = mat2(c,s,-s,c)*position.xy; mv.xy += o*iDat.x; vVP = mv.xyz; vW = iPos; gl_Position = iCol.a<=0. ? vec4(2.,2.,2.,1.) : projectionMatrix*mv; }`,
      fragmentShader: FOG_GLSL + PUFF_SHADE + /* glsl */`varying vec2 vUv; varying vec4 vD2; varying vec4 vC; varying vec3 vVP; varying vec3 vW; uniform vec3 uDustLit,uRobL,uRobC;
      void main(){ vec4 p = puff(vUv, vD2.y, vD2.z, vVP); vec3 pl = mix(p.rgb, vec3(dot(p.rgb,vec3(.25,.5,.25))), .8); vec3 c = vC.rgb*(pl*1.35+uDustLit); float dr = length(vW-uRobL); c += vC.rgb*uRobC/(1.+dr*dr*.5); float a = p.a*vC.a*smoothstep(.2,vD2.x*.6+.3,length(vVP)); if(a<.004) discard; gl_FragColor = vec4(applyFog(c,vW),a); }` });
    fx.dustM = new THREE.Mesh(g, m); fx.dustM.frustumCulled = false; fx.dustM.renderOrder = 8; scene.add(fx.dustM); }
  // 불꽃
  { const N = fx.NS = 420, g = quadGeo({ iPos: 3, iVel: 3, iC: 4 }, N); fx.sparks = Array.from({ length: N }, () => ({ life: 0, max: 1, p: v3(), v: v3(), c: [1, .6, .2], w: .01 })); fx.sn = 0;
    const m = new THREE.ShaderMaterial({ uniforms: G, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 iPos; attribute vec3 iVel; attribute vec4 iC; varying vec4 vC; varying vec2 vUv; void main(){ vC = iC; vUv = position.xy; vec4 a = viewMatrix*vec4(iPos,1.), b = viewMatrix*vec4(iPos-iVel*.028,1.); vec2 d = a.xy-b.xy; float l = length(d); d = l>1e-4 ? d/l : vec2(1.,0.); vec4 mv = mix(b,a,position.y*.5+.5); float w = iC.a; mv.xy += vec2(-d.y,d.x)*position.x*w + d*position.y*w; gl_Position = w<=0. ? vec4(2.,2.,2.,1.) : projectionMatrix*mv; }`, fragmentShader: `varying vec4 vC; varying vec2 vUv; void main(){ float k = (1.-abs(vUv.x))*(.35+.65*(vUv.y*.5+.5)); gl_FragColor = vec4(vC.rgb*k*k, 1.); }` });
    fx.sparkM = new THREE.Mesh(g, m); fx.sparkM.frustumCulled = false; fx.sparkM.renderOrder = 12; scene.add(fx.sparkM); }
  // 카메라 주변 부유 입자 (공기 중 먼지 / 낙하 바람 줄기)
  { const N = 520, g = quadGeo({ iPos: 3, iR: 2 }, N), R = rng(3); for (let i = 0; i < N; i++) { g.attributes.iPos.setXYZ(i, R(), R(), R()); g.attributes.iR.setXY(i, R(), R()); }
    fx.mU = { ...G, uBoxS: { value: 24 }, uVel: { value: v3(0, .2, 0) }, uOff: { value: v3() }, uMCol: { value: new Col(1, 1, 1) }, uMA: { value: 0 }, uSize: { value: .02 }, uStretch: { value: 0 }, uMinD: { value: .6 } };
    const m = new THREE.ShaderMaterial({ uniforms: fx.mU, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: /* glsl */`attribute vec3 iPos; attribute vec2 iR; uniform float uBoxS,uSize,uStretch,uT,uMA,uMinD; uniform vec3 uOff,uVel; varying vec2 vUv; varying float vA;
      void main(){ vUv = position.xy; vec3 w = iPos*uBoxS + uOff + vec3(sin(uT*.6+iR.x*40.),cos(uT*.5+iR.y*40.),sin(uT*.4+iR.x*20.))*.02*uBoxS*(1.-step(.01,uStretch)); vec3 d = mod(w-cameraPosition, uBoxS)-uBoxS*.5; w = cameraPosition+d;
        vec4 a = viewMatrix*vec4(w,1.), b = viewMatrix*vec4(w+uVel*uStretch,1.); float sz = uSize*(.4+iR.x*iR.x*1.8); vec2 dir = a.xy-b.xy; float l = length(dir); dir = l>1e-3 ? dir/l : vec2(0.,1.); vec4 mv = mix(b,a,position.y*.5+.5); mv.xy += vec2(-dir.y,dir.x)*position.x*sz + dir*position.y*sz;
        float L = length(d); vA = uMA*smoothstep(uBoxS*.5,uBoxS*.25,L)*smoothstep(uMinD,uMinD*3.,-a.z)*(.3+.7*iR.y); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec2 vUv; varying float vA; uniform vec3 uMCol; uniform float uStretch; void main(){ float k = uStretch>.0 ? (1.-abs(vUv.x))*(1.-vUv.y*vUv.y) : max(0.,1.-dot(vUv,vUv)); gl_FragColor = vec4(uMCol*k*vA,1.); }` });
    fx.motes = new THREE.Mesh(g, m); fx.motes.frustumCulled = false; fx.motes.renderOrder = 11; scene.add(fx.motes); }
  // 등불·신호등 (가산 빌보드)
  { const L = city.lamps, g = quadGeo({ iPos: 3, iD: 3 }, L.length); L.forEach((l, i) => { g.attributes.iPos.setXYZ(i, l[0], l[1], l[2]); g.attributes.iD.setXYZ(i, l[3], l[4], (i * .618) % 1); });
    const m = new THREE.ShaderMaterial({ uniforms: { ...G, uLA: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: /* glsl */`attribute vec3 iPos; attribute vec3 iD; uniform float uT; uniform vec4 uFogD; uniform vec4 uWave; varying vec2 vUv; varying vec3 vC;` + WAVE_GLSL + /* glsl */`
      void main(){ vUv = position.xy; vec4 mv = viewMatrix*vec4(iPos,1.); float L = -mv.z; float sz = iD.x*(1.+L*.0014); mv.xy += position.xy*sz*1.5; mv.z += sz; vec3 c = iD.y<.5 ? vec3(1.,.13,.06)*(.12+1.6*pow(.5+.5*sin(uT*2.1+iD.z*6.28),8.)) : iD.y<1.5 ? vec3(.16,.75,.85)*.8 : vec3(1.,.42,.12)*(.75+.2*sin(uT*(5.+iD.z*7.)+iD.z*50.)); vC = c*exp(-L*.0011)*waveK(length(iPos.xz-uWave.xy)); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vC; uniform float uLA; void main(){ float d = dot(vUv,vUv); float k = max(0.,1.-d); gl_FragColor = vec4(vC*uLA*(k*k*.22 + exp(-d*70.)*2.6),1.); }` });
    fx.lamps = new THREE.Mesh(g, m); fx.lamps.frustumCulled = false; fx.lamps.renderOrder = 9; city.group.add(fx.lamps); }
  // 굴뚝 연기
  { const C = city.chim, per = 7, n = C.length * per, g = quadGeo({ iPos: 3, iD: 3 }, n); C.forEach((c, i) => { for (let j = 0; j < per; j++) { g.attributes.iPos.setXYZ(i * per + j, c[0], c[1], c[2]); g.attributes.iD.setXYZ(i * per + j, j / per, c[3], i * .37 % 1); } });
    const m = new THREE.ShaderMaterial({ uniforms: fx.dU, transparent: true, depthWrite: false, vertexShader: /* glsl */`attribute vec3 iPos; attribute vec3 iD; uniform float uT; varying vec2 vUv; varying vec2 vK; varying vec3 vVP; varying vec3 vW; varying float vR;
      void main(){ vUv = position.xy; float k = fract(iD.x+uT*.022+iD.z); vec3 w = iPos+vec3(k*70.+sin(k*9.+iD.z*9.)*6., k*85., k*24.)*iD.y; vec4 mv = viewMatrix*vec4(w,1.); vR = iD.x*9.+uT*.03; float c = cos(vR), s = sin(vR); mv.xy += mat2(c,s,-s,c)*position.xy*(5.+k*34.)*iD.y; vVP = mv.xyz; vW = w; vK = vec2(k, floor(fract(iD.x*7.3+iD.z)*4.)); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: FOG_GLSL + PUFF_SHADE + /* glsl */`varying vec2 vUv; varying vec2 vK; varying vec3 vVP; varying vec3 vW; varying float vR; void main(){ vec4 p = puff(vUv, vK.y, vR, vVP); float a = p.a*smoothstep(0.,.08,vK.x)*(1.-vK.x)*.5; vec3 c = p.rgb*.55 + vec3(.5,.17,.04)*pow(1.-vK.x,14.); gl_FragColor = vec4(applyFog(c,vW),a); }` });
    fx.smoke = new THREE.Mesh(g, m); fx.smoke.frustumCulled = false; fx.smoke.renderOrder = 7; city.group.add(fx.smoke); }
  // 빛줄기: 구름 틈에서 내려오는 기둥
  { fx.shafts = []; const g = new THREE.CylinderGeometry(1, 1, 1, 40, 12, true); g.translate(0, -.5, 0);
    const mk = (x, y, z, r0, r1, h, dx, dz, k) => { const u = { ...G, uSC: { value: new Col(.45, .85, 1).multiplyScalar(k) }, uSR: { value: new THREE.Vector4(r0, r1, h, 0) }, uSD: { value: new THREE.Vector2(dx, dz) }, uSK: { value: 1 } };
      const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: /* glsl */`uniform vec4 uSR; uniform vec2 uSD; varying vec3 vW; varying vec3 vN2; varying float vV; varying float vA2; void main(){ float v = -position.y; float r = mix(uSR.x,uSR.y,v); vec3 p = vec3(position.x*r, position.y*uSR.z, position.z*r); p.xz += uSD*v; vN2 = normalize(vec3(position.x,0.,position.z)); vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; vV = v; vA2 = atan(position.x,position.z); gl_Position = projectionMatrix*viewMatrix*w; }`,
        fragmentShader: /* glsl */`uniform vec3 uSC; uniform float uSK,uT; uniform sampler2D uNoise; varying vec3 vW; varying vec3 vN2; varying float vV; varying float vA2; void main(){ vec3 v = normalize(cameraPosition-vW); float f = abs(dot(normalize(vec3(v.x,0.001,v.z)),vN2)); float n = texture2D(uNoise, vec2(vA2*.16, uT*.004)).a*.75+texture2D(uNoise, vec2(vA2*.32+uT*.003, vV*.05)).r*.25; float a = pow(f,2.6)*smoothstep(.25,.8,n)*pow(1.-vV,1.15)*smoothstep(0.,.03,vV); a *= smoothstep(1.,26.,length(cameraPosition-vW)); gl_FragColor = vec4(uSC*a*uSK,1.); }` });
      const s = new THREE.Mesh(g, m); s.position.set(x, y, z); s.frustumCulled = false; s.renderOrder = 10; city.group.add(s); fx.shafts.push(s); return s; };
    mk(-50, 500, -60, 26, 62, 460, 46, 62, .2); mk(-330, 500, -900, 60, 130, 520, 60, 30, .17); mk(330, 500, -640, 30, 78, 520, -40, 20, .13); mk(60, 500, -1500, 90, 170, 520, 0, 0, .16); }
  // 자석 고리
  { fx.magRings = []; const g = new THREE.TorusGeometry(1, .03, 6, 40); fx.magMat = new THREE.MeshBasicMaterial({ color: 0x5cc4ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(g, fx.magMat.clone()); m.frustumCulled = false; m.renderOrder = 13; m.visible = false; scene.add(m); fx.magRings.push(m); } }
}
// 입자 생성
const FR = rng(99);
function puffDust(x, y, z, n, o = {}) {
  const { s = 1, sp = 2, up = 1, a = .5, life = 2.4, c = [.42, .33, .27], gs = 1.6, spread = .5, vx = 0, vz = 0 } = o;
  for (let i = 0; i < n; i++) { const d = fx.dust[fx.dn++ % fx.ND], an = FR() * TAU, v = sp * FR.r(.3, 1); d.life = d.max = life * FR.r(.6, 1.3); d.x = x + FR.r(-spread, spread); d.y = y + FR.r(0, spread * .6); d.z = z + FR.r(-spread, spread); d.vx = Math.cos(an) * v + vx; d.vz = Math.sin(an) * v + vz; d.vy = up * FR.r(.2, 1); d.s = s * FR.r(.6, 1.3); d.gs = gs * d.s; d.k = Math.floor(FR() * 4); d.r = FR() * TAU; d.vr = FR.r(-.3, .3); d.a = a * FR.r(.6, 1); const t = FR.r(.8, 1.15); d.c = [c[0] * t, c[1] * t, c[2] * t]; }
}
function spark(x, y, z, n, o = {}) {
  const { sp = 5, up = 2, life = .7, c = [6, 2.4, .6], w = .008, dir = null } = o;
  for (let i = 0; i < n; i++) { const s = fx.sparks[fx.sn++ % fx.NS]; s.life = s.max = life * FR.r(.4, 1.3); s.p.set(x, y, z); s.v.set(FR.r(-1, 1), FR.r(-.4, 1), FR.r(-1, 1)).normalize().multiplyScalar(sp * FR.r(.3, 1)); s.v.y += up * FR(); if (dir) s.v.addScaledVector(dir, sp); s.c = c; s.w = w * FR.r(.6, 1.4); }
}
const _depth = [];
function updateFX(dt) {
  // 구름 정렬(뒤→앞)
  if (fx.puffM.visible) { const f = camera.getWorldDirection(_a), P = fx.puffs, g = fx.puffM.geometry.attributes; for (const p of P) p.d = (p.x - camera.position.x) * f.x + (p.y - camera.position.y) * f.y + (p.z - camera.position.z) * f.z; P.sort((a, b) => b.d - a.d); let n = 0; for (const p of P) { if (p.d < -p.s * .2 || (fx.puffSet === 0 && p.set) || (p.set === 2 && cine.t > 5)) continue; g.iPos.setXYZ(n, p.x, p.y, p.z); g.iDat.setXYZW(n, p.s, p.k, p.r, p.a); n++; } fx.puffM.geometry.instanceCount = n; g.iPos.needsUpdate = g.iDat.needsUpdate = true; }
  { const g = fx.dustM.geometry.attributes, drag = Math.exp(-dt * 1.5), L = fx.dust; let n = 0; _depth.length = 0; for (const d of L) { if (d.life <= 0) continue; d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vx *= drag; d.vz *= drag; d.vy = d.vy * drag; d.s += d.gs * dt * (d.life / d.max); d.r += d.vr * dt; if (d.life > 0) { d.q = (d.x - camera.position.x) ** 2 + (d.y - camera.position.y) ** 2 + (d.z - camera.position.z) ** 2; _depth.push(d); } } _depth.sort((a, b) => b.q - a.q);
    for (const d of _depth) { const k = d.life / d.max, a = d.a * Math.min(1, (1 - k) * 9) * k * k * (3 - 2 * k); g.iPos.setXYZ(n, d.x, d.y, d.z); g.iDat.setXYZW(n, d.s, d.k, d.r, 1); g.iCol.setXYZW(n, d.c[0], d.c[1], d.c[2], a); n++; } fx.dustM.geometry.instanceCount = n; fx.dustM.visible = n > 0; g.iPos.needsUpdate = g.iDat.needsUpdate = g.iCol.needsUpdate = true; }
  { const g = fx.sparkM.geometry.attributes; let n = 0; for (const s of fx.sparks) { if (s.life <= 0) continue; s.life -= dt; s.v.y -= 9.8 * dt; s.v.multiplyScalar(Math.exp(-dt * .9)); s.p.addScaledVector(s.v, dt); if (s.p.y < 200) { const gy = groundH(s.p.x, s.p.z); if (s.p.y < gy + .02 && s.v.y < 0) { s.p.y = gy + .02; s.v.y *= -.45; s.v.x *= .7; s.v.z *= .7; } } const k = clamp(s.life / s.max); g.iPos.setXYZ(n, s.p.x, s.p.y, s.p.z); g.iVel.setXYZ(n, s.v.x, s.v.y, s.v.z); g.iC.setXYZW(n, s.c[0] * k, s.c[1] * k * k, s.c[2] * k * k, s.w); n++; } fx.sparkM.geometry.instanceCount = n; fx.sparkM.visible = n > 0; g.iPos.needsUpdate = g.iVel.needsUpdate = g.iC.needsUpdate = true; }
  fx.mU.uOff.value.addScaledVector(fx.mU.uVel.value, dt); const B = fx.mU.uBoxS.value; for (const k of ['x', 'y', 'z']) fx.mU.uOff.value[k] %= B;
  fx.dU.uRobL.value.copy(rob.light.position); fx.dU.uRobC.value.copy(rob.light.color).multiplyScalar(rob.light.intensity * .12);
}
// 자석이 켜지면 표적에서 자석으로 고리가 모인다
function magnetFX(on, from, to, t) {
  fx.magRings.forEach((m, i) => { if (on < .02) { m.visible = false; return; } const k = (t * 1.1 + i / 4) % 1; m.visible = true; m.position.lerpVectors(to, from, k * k * (3 - 2 * k)); m.lookAt(from); const s = lerp(.36, .1, k); m.scale.setScalar(s); m.material.color.setRGB(.2, .75, 1.3).multiplyScalar(on * Math.sin(k * PI) * .8 * sstep(.8, 2.4, m.position.distanceTo(camera.position))); });
}
