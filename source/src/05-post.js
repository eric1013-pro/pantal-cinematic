// ───────────────────────── 후처리: HDR → 부피 구름·음영·빛줄기 합성 → 피사계 심도 → 블룸 → 색보정 ─────────────────────────
const post = { rs: 1, bloom: .55, blur: 0, speed: 0, focus: [.5, .5, 1], exposure: 1, fade: 1, flash: 0, vig: 1, tintLo: new Col(1, 1, 1), tintHi: new Col(1, 1, 1), sat: 1, con: 1, samples: 4, px: 0, aoR: 0, aoK: 1, rays: 0, raySun: v3(0, 1, 0), rayC: new Col(1, 1, 1), rayTh: { value: 0 }, clouds: 0, cs: .5, dof: null, flare: 0 };
const view = { w: 1, h: 1, aspect: 1, dpr: 1 };
const GL_DEPTH = /* glsl */`uniform sampler2D tD; uniform vec2 uNF; float lz(vec2 uv){ float d = texture2D(tD,uv).r; return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
  float b2(vec2 a){ a = floor(a); return fract(a.x/2.+a.y*a.y*.75); } float b4(vec2 a){ return b2(.5*a)*.25+b2(a); }`;
const camU = { tD: { value: null }, uNF: { value: new THREE.Vector2(.1, 100) }, uTan: { value: new THREE.Vector2(1, 1) }, uCamP: { value: v3() }, uCamR: { value: new THREE.Matrix3() } };
function initPost() {
  const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false, ...o });
  post.opt = opt; const dt = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); dt.minFilter = dt.magFilter = THREE.NearestFilter;
  post.main = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: post.samples, depthTexture: dt }); camU.tD.value = dt;
  post.hdr = rt(); post.ao = rt(); post.cloud = rt(); post.ray = rt(); post.rayB = rt(); post.cloudB = rt(); post.dofT = rt();
  post.mips = Array.from({ length: 6 }, () => rt()); post.ups = Array.from({ length: 5 }, () => rt());
  // 구석과 틈의 음영
  post.aoM = fsMat({ ...camU, uR: { value: 1 }, uPx: { value: new THREE.Vector2() } }, GL_DEPTH + /* glsl */`varying vec2 vUv; uniform vec2 uTan,uPx; uniform float uR;
    vec3 vp(vec2 u){ u = (floor(u/uPx)+.5)*uPx; float z = lz(u); return vec3((u*2.-1.)*uTan*z,-z); } // 깊이는 항상 화소 한가운데에서 읽는다
    void main(){ vec2 u0 = (floor(vUv/uPx+.01)+.5)*uPx; vec3 P = vp(u0); float z = -P.z; if(z>uNF.y*.9){ gl_FragColor = vec4(1.,z,0.,1.); return; }
      vec3 a = vp(u0+vec2(uPx.x,0.))-P, b = P-vp(u0-vec2(uPx.x,0.)), c = vp(u0+vec2(0.,uPx.y))-P, d = P-vp(u0-vec2(0.,uPx.y));
      vec3 n = normalize(cross(abs(a.z)<abs(b.z)?a:b, abs(c.z)<abs(d.z)?c:d)); float r = min(uR/(z*uTan.y)*.5,.16), asp = uTan.y/uTan.x, j = b4(gl_FragCoord.xy), o = 0.;
      for(int i=0;i<11;i++){ float k = (float(i)+j)/11., an = (float(i)+j)*2.4+j*6.283; vec2 q = u0+vec2(cos(an)*asp,sin(an))*r*mix(.06,1.,k*k); vec3 v = vp(q)-P; float dd = dot(v,v), f = max(0.,1.-dd/(uR*uR)); o += max(0.,dot(v,n)-z*.0012)/(sqrt(dd)+uR*.02)*f; }
      gl_FragColor = vec4(clamp(1.-o/11.*2.3,0.,1.), z, 0., 1.); }`);
  // 태양 쪽에서 번지는 빛줄기
  post.rayM = fsMat({ ...camU, tA: { value: null }, tC: { value: null }, uC: { value: 0 }, uS: { value: v3() }, uTh: post.rayTh }, GL_DEPTH + /* glsl */`varying vec2 vUv; uniform sampler2D tA,tC; uniform vec3 uS; uniform float uC,uTh;
    void main(){ vec2 d = (uS.xy-vUv)/22.; vec2 p = vUv+d*b4(gl_FragCoord.xy); float s = 0., w = 1.; for(int i=0;i<22;i++){ vec2 q = clamp(p,.002,.998); float far = step(uNF.y*.9, lz(q)); float T = mix(1., texture2D(tC,q).a, uC); vec3 c = texture2D(tA,q).rgb; vec2 e = (q-uS.xy); float L = min(dot(c,vec3(.33)),6.); if(uTh>0.) L = L*smoothstep(uTh*.55,uTh*2.6,L); s += far*T*w*L*exp(-dot(e,e)*5.); w *= .955; p += d; } s = s/22.*uS.z; gl_FragColor = vec4(vec3(s<.002 ? 0. : s-.002),1.); }`); // 아주 작은 값은 버린다(반정밀도 비정규수 방지)
  // 디더 무늬를 정확히 한 주기만큼 평균 내어 지운다
  post.box4 = fsMat({ tA: { value: null }, uPx: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx; void main(){ vec2 c = vUv+.5*uPx; gl_FragColor = (texture2D(tA,c+uPx*vec2(-1.,-1.))+texture2D(tA,c+uPx*vec2(1.,-1.))+texture2D(tA,c+uPx*vec2(-1.,1.))+texture2D(tA,c+uPx*vec2(1.,1.)))*.25; }`);
  post.box3 = fsMat({ ...camU, tA: { value: null }, uPx: { value: new THREE.Vector2() } }, GL_DEPTH + `varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx; void main(){ float z = lz(vUv); vec4 s = vec4(0.); float w = 0.; for(int i=0;i<16;i++){ vec2 q = vUv+uPx*vec2(float(i%4)-1.5,float(i/4)-1.5)*.999; float k = .002+exp(-abs(lz(q)-z)/(z*.05+1.)*3.); s += texture2D(tA,q)*k; w += k; } gl_FragColor = s/w; }`);
  post.merge = fsMat({ ...camU, tA: { value: null }, tO: { value: null }, tC: { value: null }, tR: { value: null }, uAO: { value: 0 }, uC: { value: 0 }, uAOz: { value: 1e4 }, uOPx: { value: new THREE.Vector2() }, uCPx: { value: new THREE.Vector2() }, uRPx: { value: new THREE.Vector2() }, uRayC: { value: new Col() } }, GL_DEPTH + /* glsl */`varying vec2 vUv; uniform sampler2D tA,tO,tC,tR; uniform float uAO,uC,uAOz; uniform vec2 uOPx,uCPx,uRPx; uniform vec3 uRayC;
    void main(){ vec3 c = texture2D(tA,vUv).rgb; if(any(isnan(c))||any(isinf(c))) c = vec3(0.); c = min(c, vec3(60.)); float z = lz(vUv);
      if(uAO>.01){ float s = 0., w = 1e-4; for(int i=0;i<4;i++){ vec2 o = vec2(i<2?-1.:1., (i==0||i==2)?-1.:1.); vec4 t = texture2D(tO, vUv+o*uOPx); float k = exp(-abs(t.g-z)/(z*.04+.02)*2.); s += t.r*k; w += k; } float a = w<.01 ? 1. : s/w; a = mix(1., a, uAO*exp(-z/uAOz)); c *= mix(vec3(a), vec3(1.), min(.6,dot(c,vec3(.12)))) * mix(vec3(.92,.97,1.1),vec3(1.),a); }
      if(uC>.5){ vec4 s = vec4(0.); float w = 1e-4; for(int i=0;i<4;i++){ vec2 o = vec2(i<2?-.6:.6, (i==0||i==2)?-.6:.6), q = vUv+o*uCPx; float k = .004+exp(-abs(lz(q)-z)/(z*.05+1.)*3.); s += texture2D(tC,q)*k; w += k; } s /= w; c = c*s.a+s.rgb; }
      vec3 r = vec3(0.); for(int i=0;i<4;i++) r += texture2D(tR, vUv+vec2(i<2?-1.:1., (i==0||i==2)?-1.:1.)*uRPx).rgb*.25; c += r*uRayC;
      gl_FragColor = vec4(c,1.); }`);
  // 렌즈 초점: 초점에서 벗어난 만큼 둥글게 번진다
  post.dofM = fsMat({ ...camU, tA: { value: null }, uF: { value: new V3() }, uAsp: { value: 1 } }, GL_DEPTH + /* glsl */`varying vec2 vUv; uniform sampler2D tA; uniform vec3 uF; uniform float uAsp;
    float coc(float z){ float k = (z-uF.x)/z*uF.y; return clamp(sign(k)*max(0.,abs(k)-.06),-1.,1.)*uF.z; }
    void main(){ float z0 = lz(vUv), c0 = coc(z0); vec3 s = texture2D(tA,vUv).rgb; float w = 1., fg = 0.; s = min(s,vec3(4.5)); float j = b4(gl_FragCoord.xy)*.5;
      for(int i=0;i<30;i++){ float k = sqrt((float(i)+.5+j)/30.5), an = float(i)*2.39996+j*1.5; vec2 o = vec2(cos(an)/uAsp,sin(an))*k*uF.z; vec2 q = vUv+o; float z = lz(q), c = coc(z), r = k*uF.z; float a = z<z0-.02*z0 ? abs(c) : min(abs(c),abs(c0)); float m = smoothstep(r*.75,r*1.05+1e-5,a); vec3 t = min(texture2D(tA,q).rgb,vec3(4.5)); m *= 1.+min(4.,dot(t,vec3(.25)))*.35; s += t*m; w += m; if(c<0.) fg += smoothstep(r*.8,r*1.1+1e-5,-c); }
      gl_FragColor = vec4(s/w, clamp(max(abs(c0)/uF.z*3.2, fg/30.*2.6),0.,1.)); }`);
  post.titleB = fsMat({ tT: { value: null }, uC: { value: v3() }, uR: { value: v3() }, uD: { value: 0 } }, `varying vec2 vUv; uniform sampler2D tT; uniform vec3 uC,uR; uniform float uD; void main(){ vec4 t = texture2D(tT,vUv); vec2 d = (vUv-uC.xy)/uR.xy; float k = uD*exp(-dot(d*d,d*d)*.5); gl_FragColor = vec4(t.rgb, max(t.a,k)); }`);
  Object.assign(post.titleB, { transparent: true, blending: 5, blendSrc: 201, blendDst: 205, blendSrcAlpha: 200, blendDstAlpha: 201 });
  post.down = fsMat({ tA: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } }, /* glsl */`varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx; uniform float uFirst;
    vec3 s(vec2 o){ vec3 c = texture2D(tA, vUv+o*uPx).rgb; c = min(c, vec3(40.)); if(uFirst>.5) c *= 1./(1.+max(c.r,max(c.g,c.b))*.12); return c; }
    void main(){ vec3 c = s(vec2(0.))*4. + s(vec2(-1.,-1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,1.)) + s(vec2(1.,1.)); gl_FragColor = vec4(c/8.,1.); }`);
  post.up = fsMat({ tA: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: .7 } }, /* glsl */`varying vec2 vUv; uniform sampler2D tA,tB; uniform vec2 uPx; uniform float uK;
    void main(){ vec3 c = vec3(0.); vec2 p = uPx; c += texture2D(tA,vUv+vec2(-2.*p.x,0.)).rgb+texture2D(tA,vUv+vec2(2.*p.x,0.)).rgb+texture2D(tA,vUv+vec2(0.,2.*p.y)).rgb+texture2D(tA,vUv+vec2(0.,-2.*p.y)).rgb; c += 2.*(texture2D(tA,vUv+vec2(-p.x,p.y)).rgb+texture2D(tA,vUv+vec2(p.x,p.y)).rgb+texture2D(tA,vUv+vec2(-p.x,-p.y)).rgb+texture2D(tA,vUv+vec2(p.x,-p.y)).rgb); gl_FragColor = vec4(mix(texture2D(tB,vUv).rgb, c/12., uK),1.); }`);
  post.comp = fsMat({ tA: { value: null }, tB: { value: null }, tS: { value: null }, tF: { value: null }, tRay: { value: null }, uSunS: { value: v3() }, uDof: { value: 0 }, uBloom: { value: 0 }, uBlur: { value: 0 }, uSpeed: { value: 0 }, uFocus: { value: new V3() }, uExp: { value: 1 }, uFade: { value: 1 }, uFlash: { value: 0 }, uVig: { value: 1 }, uLo: { value: new Col() }, uHi: { value: new Col() }, uSat: { value: 1 }, uCon: { value: 1 }, uAsp: { value: 1 }, uT: G.uT, uPx: { value: new THREE.Vector2() } }, /* glsl */`
    varying vec2 vUv; uniform sampler2D tA,tB,tS,tF,tRay; uniform vec3 uSunS; uniform float uBloom,uBlur,uSpeed,uExp,uFade,uFlash,uVig,uSat,uCon,uAsp,uT,uDof; uniform vec3 uFocus,uLo,uHi; uniform vec2 uPx;
    vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    float lu(vec2 o){ vec3 c = texture2D(tA,vUv+o*uPx).rgb*uExp; float l = dot(c,vec3(.3,.59,.11)); return sqrt(l/(1.+l)); }
    // 계단 현상 완화: 밝기 경계의 방향을 따라 살짝 섞는다
    vec2 edge(){ float a = lu(vec2(-1.,-1.)), b = lu(vec2(1.,-1.)), d = lu(vec2(-1.,1.)), e = lu(vec2(1.,1.)), m = lu(vec2(0.)); float hi = max(m,max(max(a,b),max(d,e))), lo = min(m,min(min(a,b),min(d,e))); if(hi-lo<max(.035,hi*.1)) return vec2(0.);
      vec2 g = vec2(-((a+b)-(d+e)), (a+d)-(b+e)); float r = max((a+b+d+e)*.03,.008); return clamp(g/(min(abs(g.x),abs(g.y))+r),-6.,6.)*uPx; }
    // 렌즈 플레어: 해가 가려진 만큼 함께 약해진다
    vec3 flare(){ float vis = uSunS.z*smoothstep(.02,.5,texture2D(tRay,clamp(uSunS.xy,.01,.99)).r); if(vis<.004) return vec3(0.); vec2 a = vec2(uAsp,1.), p = (vUv-.5)*a, s = (uSunS.xy-.5)*a, d = p-s; float r = length(d); vec3 e = vec3(.42,.68,1.)*(.1*exp(-abs(d.y)*70.)*exp(-abs(d.x)*1.1)+.05*exp(-abs(d.y)*260.)*exp(-abs(d.x)*.7)) + vec3(.8,.9,1.)*(.02/(.045+r*r*46.)+.012*exp(-r*2.2));
      float an = atan(d.y,d.x); e += vec3(.8,.9,1.)*.12*pow(abs(cos(an*3.+.5)),60.)*exp(-r*6.);
      for(int i=0;i<5;i++){ float fi = float(i), g = fi<1. ? -.32 : fi<2. ? -.62 : fi<3. ? .46 : fi<4. ? -1.05 : -1.5, R = fi<1. ? .045 : fi<2. ? .085 : fi<3. ? .03 : fi<4. ? .15 : .06; float q = length(p-s*g); e += mix(vec3(.3,.7,1.),vec3(.75,.6,1.),fract(fi*.618))*(smoothstep(R,R*.86,q)*(.35+.65*smoothstep(R*.4,R,q)))*.016; }
      return e*vis*2.2; }
    void main(){
      vec2 q = vUv-.5, ed = edge(); vec3 c;
      if(uSpeed>.01){ c = vec3(0.); float j = h(vUv*917.+fract(uT)); for(int i=0;i<6;i++){ float k = (float(i)+j)/6.*uSpeed*dot(q,q)*.32; c += texture2D(tA, vUv-q*k+ed*(mod(float(i),2.)*.34-.17)).rgb; } c /= 6.; }
      else { vec2 ca = q*dot(q,q)*.004; vec2 e1 = ed*.17; c = .5*(vec3(texture2D(tA,vUv+ca+e1).r, texture2D(tA,vUv+e1).g, texture2D(tA,vUv-ca+e1).b)+vec3(texture2D(tA,vUv+ca-e1).r, texture2D(tA,vUv-e1).g, texture2D(tA,vUv-ca-e1).b)); }
      if(uDof>.5){ vec4 f = texture2D(tF,vUv); c = mix(c, f.rgb, f.a); }
      if(uBlur>.01){ vec2 d = (vUv-uFocus.xy)*vec2(max(1.,uAsp),max(1.,1./uAsp)); float k = smoothstep(uFocus.z*.55,uFocus.z*1.7,length(d))*uBlur; c = mix(c, texture2D(tS,vUv).rgb, k); }
      vec3 b = texture2D(tB,vUv).rgb; c = mix(c, b, uBloom);
      if(uSunS.z>.001) c += flare();
      c *= uExp; c += (c*3.+vec3(.55,.42,.3)*(b*1.5+.25))*uFlash;
      float v = 1.-dot(q*vec2(1.05,.95),q*vec2(1.05,.95))*uVig*1.25; c *= max(0.,v);
      c = film(c);
      float l = dot(c,vec3(.2126,.7152,.0722)); c = mix(vec3(l),c,uSat); c = mix(c*uLo, c*uHi, smoothstep(.0,.75,l)); c = clamp((c-.5)*uCon+.5,0.,1.);
      c *= uFade;
      c = mix(12.92*c, 1.055*pow(max(c,1e-5),vec3(1./2.4))-.055, step(.0031308,c));
      c += (h(gl_FragCoord.xy+fract(uT*7.)*91.)-.5)*(.022+.01*(1.-l));
      gl_FragColor = vec4(c,1.); }`);
  initClouds();
}
function resize() {
  const w = view.w = window.innerWidth || 1, h = view.h = window.innerHeight || 1; view.aspect = w / h;
  const cap = post.maxPx || 2.1e6; let d = Math.min(window.devicePixelRatio || 1, 2); d = Math.min(d, Math.sqrt(cap / (w * h))); view.dpr = d;
  renderer.setPixelRatio(d); renderer.setSize(w, h, false); sizeTargets();
}
function sizeTargets() {
  const W = Math.max(8, Math.round(view.w * view.dpr * post.rs)), H = Math.max(8, Math.round(view.h * view.dpr * post.rs)), sz = (t, k) => t.setSize(Math.max(2, Math.round(W * k)), Math.max(2, Math.round(H * k)));
  sz(post.main, 1); sz(post.hdr, 1); sz(post.ao, .5); sz(post.cloud, post.cs); sz(post.ray, .25); sz(post.rayB, .25); sz(post.cloudB, post.cs); sz(post.dofT, .5); if (post.titleT) sz(post.titleT, 1);
  let a = W, b = H; post.mips.forEach((m, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); if (i < 5) post.ups[i].setSize(a, b); });
}
const _sv = v3();
function renderFrame(overlay) {
  renderer.info.reset();
  renderer.setRenderTarget(post.main); renderer.autoClear = true; renderer.setClearColor(0x000000, 1); renderer.render(scene, camera);
  post.calls = renderer.info.render.calls; post.tris = renderer.info.render.triangles;
  if (overlay) { if (!post.titleT) { post.titleT = new THREE.WebGLRenderTarget(4, 4, { ...post.opt, samples: post.samples }); post.titleT.setSize(post.main.width, post.main.height); } renderer.setRenderTarget(post.titleT); renderer.setClearColor(0x000000, 0); renderer.render(overlay.scene, overlay.camera); }
  const px = (u, t, k = 1) => u.value.set(k / t.width, k / t.height), tn = Math.tan(camera.fov * PI / 360); camU.uNF.value.set(camera.near, camera.far); camU.uTan.value.set(tn * camera.aspect, tn); camU.uCamP.value.copy(camera.position); camU.uCamR.value.setFromMatrix4(camera.matrixWorld);
  const cl = post.clouds > .01; if (cl) { cloudFrame(); fsPass(post.cloudM, post.cloud); const B = post.box3.uniforms; B.tA.value = post.cloud.texture; px(B.uPx, post.cloud); fsPass(post.box3, post.cloudB); }
  if (post.aoOff) post.aoR = 0; if (post.aoR > 0) { const U = post.aoM.uniforms; U.uR.value = post.aoR; px(U.uPx, post.main); fsPass(post.aoM, post.ao); }
  { _sv.copy(post.raySun).multiplyScalar(1000).add(camera.position).project(camera); const f = camera.getWorldDirection(_a).dot(post.raySun), U = post.rayM.uniforms, k = f > .05 ? sstep(.05, .5, f) * (1 - sstep(1.15, 1.9, Math.max(Math.abs(_sv.x), Math.abs(_sv.y)))) * post.rays : 0; U.uS.value.set(_sv.x * .5 + .5, _sv.y * .5 + .5, k); post.rayOn = k > .005; if (post.rayOn) { U.tA.value = post.main.texture; U.tC.value = post.cloud.texture; U.uC.value = cl ? 1 : 0; fsPass(post.rayM, post.ray); const B = post.box4.uniforms; B.tA.value = post.ray.texture; px(B.uPx, post.ray); fsPass(post.box4, post.rayB); } }
  { const U = post.merge.uniforms; U.tA.value = post.main.texture; U.tO.value = post.ao.texture; U.tC.value = post.cloudB.texture; U.tR.value = post.rayB.texture; U.uAO.value = post.aoR > 0 ? post.aoK : 0; U.uAOz.value = post.aoR * 60; U.uC.value = cl ? 1 : 0; px(U.uOPx, post.ao); px(U.uCPx, post.cloud); px(U.uRPx, post.ray); U.uRayC.value.copy(post.rayC).multiplyScalar(post.rayOn ? 1 : 0); fsPass(post.merge, post.hdr); }
  if (overlay) { const U = post.titleB.uniforms; U.tT.value = post.titleT.texture; U.uC.value.copy(overlay.c); U.uR.value.copy(overlay.r); U.uD.value = overlay.dim; renderer.autoClear = false; fsPass(post.titleB, post.hdr); renderer.autoClear = true; }
  const C = post.comp.uniforms; C.uDof.value = 0; C.tRay.value = post.rayB.texture; { const s = post.rayM.uniforms.uS.value; C.uSunS.value.set(s.x, s.y, post.rayOn && Math.abs(s.x - .5) < .75 && Math.abs(s.y - .5) < .75 ? post.flare : 0); }
  if (post.dof) { const U = post.dofM.uniforms; U.tA.value = post.hdr.texture; U.uF.value.fromArray(post.dof); U.uAsp.value = view.aspect; fsPass(post.dofM, post.dofT); C.uDof.value = 1; C.tF.value = post.dofT.texture; }
  let src = post.hdr; const D = post.down.uniforms; post.mips.forEach((m, i) => { D.tA.value = src.texture; D.uPx.value.set(1 / src.width, 1 / src.height); D.uFirst.value = i ? 0 : 1; fsPass(post.down, m); src = m; });
  const U = post.up.uniforms; let lo = post.mips[5]; for (let i = 4; i >= 0; i--) { U.tA.value = lo.texture; U.tB.value = post.mips[i].texture; U.uPx.value.set(1 / lo.width, 1 / lo.height); U.uK.value = i ? .62 : .72; fsPass(post.up, post.ups[i]); lo = post.ups[i]; }
  C.tA.value = post.hdr.texture; C.tB.value = post.ups[0].texture; C.tS.value = post.ups[1].texture; C.uBloom.value = post.bloom * .22; C.uBlur.value = post.blur; C.uSpeed.value = post.speed; C.uFocus.value.fromArray(post.focus); C.uExp.value = post.exposure; C.uFade.value = post.fade; C.uFlash.value = post.flash; C.uVig.value = post.vig; C.uLo.value.copy(post.tintLo); C.uHi.value.copy(post.tintHi); C.uSat.value = post.sat; C.uCon.value = post.con; C.uAsp.value = view.aspect; C.uPx.value.set(1 / post.main.width, 1 / post.main.height);
  fsPass(post.comp, null);
}
