// ───────────────────────── 재질 ─────────────────────────
const matKeys = {};
function patch(mat, key, edit) {
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, G, mat.userData.u || {}); edit && edit(sh); };
  mat.customProgramCacheKey = () => key; return mat;
}
const rep = (sh, w, a, b) => { sh[w] = sh[w].replace(a, b); };

const WAVE_GLSL = /* glsl */` float waveK(float d){ float e = uWave.z-d; return mix(1., mix(.12, 1.55, smoothstep(0.,30.+d*.06,e)) + 11.*exp(-pow(max(e,0.)/(22.+d*.07),2.))*step(0.,e), uWave.w); }\n`;
const GLOW_GLSL = /* glsl */` uniform vec4 uPulse,uPool; uniform vec3 uPulseC; vec3 heroGlow(vec2 w, float up){ vec3 e = vec3(0.); if(uPulse.w>.001){ float d = length(w-uPulse.xy), q = d-uPulse.z; e += uPulseC*uPulse.w*(exp(-q*q/(.03+uPulse.z*.05))*1.6+.35*exp(-d*.7))*(.45+.55*up); } if(uPool.w>.001){ vec2 q = (w-uPool.xy)/uPool.z; e += vec3(.6,.92,1.)*uPool.w*exp(-dot(q,q)*dot(q,q)*.7)*(.12+.88*max(0.,up)); } return e; }\n`;
// 금속/녹/도장 공용 재질. 정점 속성 aMat = (금속성, 거칠기, 녹, 발광)
function metalEdit(windows) {
  return sh => {
    rep(sh, 'vertexShader', '#include <common>', `#include <common>
      attribute vec4 aMat; varying vec4 vMat; varying vec3 vOP; varying vec3 vON; varying float vSeed;${windows ? ' varying float vCD; uniform vec4 uWave;' : ' varying vec2 vWxz;'}
      #ifdef USE_INSTANCING
      attribute float aSeed;
      #endif`);
    rep(sh, 'vertexShader', '#include <begin_vertex>', `#include <begin_vertex>
      vMat = aMat; vON = normal;
      #ifdef USE_INSTANCING
      ${windows ? 'vCD = length(instanceMatrix[3].xz-uWave.xy);' : ''} vSeed = aSeed; vOP = position * length(instanceMatrix[0].xyz) + aSeed * vec3(7.3, 3.1, 5.7);${windows ? '' : ' vWxz = (modelMatrix*instanceMatrix*vec4(position,1.)).xz;'}
      #else
      vSeed = 0.; vOP = position;${windows ? ' vCD = length(modelMatrix[3].xz-uWave.xy);' : ' vWxz = (modelMatrix*vec4(position,1.)).xz;'}
      #endif`);
    rep(sh, 'fragmentShader', '#include <common>', `#include <common>
      varying vec4 vMat; varying vec3 vOP; varying vec3 vON; varying float vSeed; uniform sampler2D uNoise; uniform float uT; uniform float uEmis; uniform float uRust; uniform vec3 uFill;${windows ? ' varying float vCD; uniform vec4 uWave;' + WAVE_GLSL : ' varying vec2 vWxz; ' + GLOW_GLSL}
      vec4 gN1, gN2; float gRust;`);
    rep(sh, 'fragmentShader', '#include <color_fragment>', `#include <color_fragment>
      { vec3 an = abs(vON); vec2 uvn = an.x>an.y&&an.x>an.z ? vOP.zy : (an.y>an.z ? vOP.xz : vOP.xy);
        gN1 = texture2D(uNoise, uvn*.17); gN2 = texture2D(uNoise, uvn*.83+.37);
        gRust = smoothstep(.0,.17, vMat.z*uRust*.98 - (gN1.r*.5+gN2.r*.32+gN2.b*.18));
        vec3 rc = mix(vec3(.04,.02,.015), vec3(.21,.075,.03), clamp(gN2.g*1.15-.15+gN1.g*.2,0.,1.));
        vec3 base = diffuseColor.rgb*(.7+.55*gN2.r);
        base *= mix(1., .55, smoothstep(.5,.85,gN1.g)*min(1.,vMat.z*1.6));
        diffuseColor.rgb = mix(base, rc, gRust); }`);
    rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', `float roughnessFactor = clamp(mix(vMat.y + (gN2.g-.5)*.3, .93, gRust), .06, 1.);`);
    rep(sh, 'fragmentShader', '#include <metalnessmap_fragment>', `float metalnessFactor = mix(vMat.x, .1, gRust);`);
    rep(sh, 'fragmentShader', '#include <emissivemap_fragment>', windows ? /* glsl */`
      totalEmissiveRadiance += vColor.rgb * vMat.w * uEmis * (vMat.w>2.5 ? 1. : mix(1.,min(3.,waveK(vCD)),uWave.w));
      { float wv = waveK(vCD); vec3 an = abs(vON); if (an.y < .5) { vec2 wuv = (an.x>an.z ? vOP.zy : vOP.xy) * vec2(.36,.42); vec2 id = floor(wuv), f = fract(wuv);
        float h = fract(sin(dot(id, vec2(12.98,78.23))+vSeed*3.1)*43758.5);
        float on = step(.9, h) * step(.22,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.7);
        float fl = .75+.25*sin(uT*(2.+h*9.)+h*90.);
        vec3 wc = fract(h*57.)>.34 ? vec3(.12,.85,.9) : vec3(1.,.42,.1);
        on = max(on, step(.8, h)*step(.22,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.7)*uWave.w*step(vCD,uWave.z)); totalEmissiveRadiance += wv * wc * on * fl * 2.2 * (1.-vMat.w) * step(.3, vMat.z) * uEmis; } }`
      : `totalEmissiveRadiance += vColor.rgb * vMat.w * uEmis + diffuseColor.rgb*(uFill*(.55+.6*max(0.,dot(normal,normalize(vViewPosition))))+heroGlow(vWxz,dot(normal,viewMatrix[1].xyz)));`);
  };
}
// 가까이서 보이는 금속 표면: 벗겨진 칠 경계, 긁힌 맨 금속, 부푼 녹, 하늘빛 테두리
const metalFine = sh => { const F = 'fragmentShader', must = (a, b) => { if (!sh[F].includes(a)) throw new Error('metal: ' + a.slice(0, 40)); rep(sh, F, a, b); };
  must('vec4 gN1, gN2; float gRust;', 'vec4 gN1, gN2; float gRust, gScr, gH; uniform vec3 uSkyR, uSkyRD; uniform float uSkyK;');
  must('gRust = smoothstep(.0,.17, vMat.z*uRust*.98 - (gN1.r*.5+gN2.r*.32+gN2.b*.18));', `vec4 n3 = texture2D(uNoise, uvn*3.7+.21); float rk = vMat.z*uRust*.98 - (gN1.r*.5+gN2.r*.32+gN2.b*.18) + (n3.r-.5)*.12; gRust = smoothstep(.02,.1,rk);
        gScr = smoothstep(.64,.7,texture2D(uNoise, mat2(.8,.6,-.6,.8)*uvn*vec2(6.,.3)).r)*smoothstep(.36,.6,gN2.g)*(1.-gRust)*step(vMat.w,.01); float chip = smoothstep(-.09,-.01,rk)*(1.-gRust);`);
  must('diffuseColor.rgb = mix(base, rc, gRust); }', `rc *= .55+.95*n3.g; base = mix(base, base*.42+vec3(.01,.008,.006), chip*.75); base = mix(base, max(base*1.5, vec3(.2,.21,.215)), gScr*.8); diffuseColor.rgb = mix(base, rc, gRust); float fk = clamp((fwidth(uvn.x)+fwidth(uvn.y))*200.,.1,1.); gH = (gRust*(.35+1.3*mix(gN2.b,n3.b,fk))*.011+chip*.003-gScr*.002)*mix(.45,1.,fk); }`);
  must('.93, gRust), .06, 1.);', '.93, gRust), .06, 1.); roughnessFactor = mix(roughnessFactor, .3, gScr*.7);'); must('float metalnessFactor = mix(vMat.x, .1, gRust);', 'float metalnessFactor = mix(max(vMat.x, gScr*.8), .1, gRust);');
  rep(sh, F, '#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy,normal), r2 = cross(normal,dx); float dt = dot(dx,r1); vec3 g = (dFdx(gH)*r1+dFdy(gH)*r2)*(dt<0. ? -1. : 1.); vec3 nb = abs(dt)*normal-g; float l = length(nb); if (l > 1e-12) normal = normalize(mix(normal, nb/l, .8)); }`);
  must('+heroGlow(vWxz,dot(normal,viewMatrix[1].xyz)));', `+heroGlow(vWxz,dot(normal,viewMatrix[1].xyz))); if (uSkyR.b > .004) { float nv = clamp(dot(normal,normalize(vViewPosition)),0.,1.), up = dot(inverseTransformDirection(normal,viewMatrix),uSkyRD); totalEmissiveRadiance += uSkyR*smoothstep(95.,30.,length(vViewPosition))*(pow(1.-nv,2.4)*smoothstep(-.35,.75,up)*(.3+.7*(1.-gRust)) + max(up,0.)*(diffuseColor.rgb*mix(1.6,.35,uSkyK)+.012*(1.-uSkyK))); }`);
};
const mkMetal = (key, o = {}, windows = false) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, ...o });
  m.userData.u = { uEmis: { value: 1 }, uRust: { value: 1 } }; const base = metalEdit(windows); return patch(m, key, windows ? base : sh => { base(sh); metalFine(sh); });
};
let M = {};
function makeMaterials() {
  M.metal = mkMetal('metal');
  M.metalDS = mkMetal('metal', { side: THREE.DoubleSide });
  M.city = mkMetal('city', {}, true);
  // 눌려 다져진 고철 지면: 크기가 다른 판 조각을 겹쳐 색과 기울기를 흩뜨린다
  M.ground = patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1 }), 'ground', sh => {
    rep(sh, 'vertexShader', '#include <common>', `#include <common>\n varying vec3 vOP;`); rep(sh, 'vertexShader', '#include <begin_vertex>', `#include <begin_vertex>\n vOP = position;`);
    rep(sh, 'fragmentShader', '#include <common>', `#include <common>
      varying vec3 vOP; uniform sampler2D uNoise; uniform vec4 uWave; uniform float uT; vec3 gTilt; float gMet, gRg, gWt; ${GLOW_GLSL} ${COAT_GLSL} ${POOL_GLSL}
      float h21(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
      vec3 pal(float h){ return h<.26 ? vec3(.035,.04,.045) : h<.46 ? vec3(.085,.04,.024) : h<.6 ? vec3(.05,.03,.022) : h<.72 ? vec3(.1,.115,.125) : h<.82 ? vec3(.02,.07,.078) : h<.9 ? vec3(.15,.055,.02) : h<.96 ? vec3(.2,.23,.25) : vec3(.045,.1,.2); }`);
    rep(sh, 'fragmentShader', '#include <color_fragment>', `#include <color_fragment>
      { vec2 g = vOP.xz; vec4 n = texture2D(uNoise, g*.05), n2 = texture2D(uNoise, g*.31); g += (n.rg-.5)*.35; vec3 c = vec3(.03,.024,.021)*(.6+n2.r); gTilt = vec3(0.); gMet = .1; gRg = .9; float sh2 = 1.;
        for (int i=0;i<4;i++){ float fi = float(i), a = 1.1*fi+.35, sc = i==0 ? 1.3 : i==1 ? 2.7 : i==2 ? 5.6 : 11.; vec2 q = mat2(cos(a),sin(a),-sin(a),cos(a))*g*sc*vec2(1.,.36)+fi*17.; vec2 id = floor(q), f = fract(q); float h = h21(id+fi*31.); vec2 fw = fwidth(q); float fd = 1./(1.+dot(fw,fw)*2.5); if (h > (i==3 ? .58 : .4)) { float h2 = h21(id+71.), h3 = h21(id+133.); vec2 m = vec2(.04+.2*h3, .05+.2*h2); vec2 e = min(f-m, 1.-m-f); float in_ = step(0., min(e.x,e.y)); float ed = smoothstep(.0,.06,min(e.x,e.y)); if (in_ > .5) { float ru = smoothstep(.42,.62, n2.r*.6+n.g*.4+(h3-.5)*.5); vec3 pc = mix(pal(h2)*(.36+.4*h3), vec3(.13,.05,.022)*(.35+1.1*n2.g), ru); if (h3 > .62) pc *= .62+.5*smoothstep(-.6,.6,sin(q.x*34.)); c = mix(c, pc*(.55+.7*n2.g)*mix(.25,1.,ed), fd); gTilt = vec3(h3-.5, 0., h2-.5)*.8*fd; { vec2 sd = e.x<e.y ? vec2(cos(a),-sin(a))*(f.x<.5?-1.:1.) : vec2(sin(a),cos(a))*(f.y<.5?-1.:1.); gTilt.xz += sd*1.7*(1.-smoothstep(.015,.07,min(e.x,e.y)))*fd*(1.-smoothstep(.02,.07,max(fw.x,fw.y))); } gMet = mix(.12, .5*step(.45,h3)*(1.-ru), fd); gRg = mix(.9, mix(.55,.92,h21(id+9.)), fd); } else { c *= mix(1.-.6*fd,1.,smoothstep(0.,-.14,min(e.x,e.y))); } } }
        { vec4 d1 = texture2D(uNoise, vOP.xz*1.9), d2 = texture2D(uNoise, vOP.xz*vec2(7.1,2.3)); float nr = 1./(1.+dot(fwidth(vOP.xz),vec2(1.))*30.); c *= mix(1., (.45+.75*d1.g)*(.6+.75*d2.r), nr); c = mix(c, vec3(.16,.06,.025)*d1.r, smoothstep(.58,.78,d1.b*.5+d1.r*.55)*.6*nr); gRg = clamp(gRg+(d2.g-.5)*.4*nr,.3,1.); gTilt.xz += ((d1.rg-.5)*1.5+(d2.gb-.5)*.7)*nr; }
        { vec2 p1 = (vOP.xz-vec2(.5,1.12))/vec2(.5,.52), p2 = (vOP.xz-vec2(1.6,.46))/vec2(.5,.3), p3 = (vOP.xz-vec2(1.35,2.62))/vec2(.55,.4); float pw = .3*(exp(-dot(p1,p1)*dot(p1,p1))+exp(-dot(p2,p2)*dot(p2,p2))+exp(-dot(p3,p3)*dot(p3,p3))); float wt = smoothstep(.5,.56,n.b*.62+n2.g*.38+pw)/(1.+dot(fwidth(vOP.xz),vec2(1.))*14.); c *= 1.-.8*wt; gRg = mix(gRg,.06,wt); gMet *= 1.-wt; gTilt *= 1.-.94*wt; gWt = wt; } // 기름 섞인 물웅덩이
        diffuseColor.rgb = c*vColor.rgb*.95; }`);
    rep(sh, 'fragmentShader', '#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n normal = normalize(normal + (viewMatrix*vec4(gTilt,0.)).xyz*.55);`);
    rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', `float roughnessFactor = gRg;`); rep(sh, 'fragmentShader', '#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.indirectSpecular *= 1.-gWt; reflectedLight.directSpecular *= 1.-.75*gWt; reflectedLight.indirectDiffuse *= 1.-.6*gWt;`); rep(sh, 'fragmentShader', '#include <emissivemap_fragment>', `totalEmissiveRadiance += (diffuseColor.rgb+.03)*heroGlow(vOP.xz,1.); if (gWt > .03) { vec3 V = normalize(cameraPosition-vOP), n1 = texture2D(uNoise, vOP.xz*.33+uT*vec2(.006,.004)).rgb-.5, N = normalize(vec3(n1.r*.05,1.,n1.g*.05)); float fr = .1+.9*pow(1.-max(dot(N,V),0.),2.2); vec3 R = reflect(-V,N); R.y = abs(R.y)+.015; R = normalize(R); totalEmissiveRadiance += tboRefl(vOP,R,coatEnv(R,uSunDir))*fr*gWt; } if (uWave.w > .01) { float wd = length(vOP.xz-uWave.xy)-uWave.z; totalEmissiveRadiance += vec3(.1,.5,.75)*uWave.w*exp(-wd*wd/(uWave.z*uWave.z*.02+.6))*(4./(1.+uWave.z*.02))*(.35+diffuseColor.g*6.); }`); rep(sh, 'fragmentShader', '#include <metalnessmap_fragment>', `float metalnessFactor = gMet;`);
  });
  M.shell = makeShellMat(); M.robot = mkMetal('metal'); M.robot.userData.u.uRust.value = .86;
  // 유니플란트 세라믹 외판: uv 단위로 패널 이음선, aMat = (이음선 밀도, 거칠기, 창문, 발광)
  M.hull = patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .08, roughness: .4, side: THREE.DoubleSide }), 'hull', sh => {
    rep(sh, 'vertexShader', '#include <common>', `#include <common>
      attribute vec4 aMat; attribute vec2 aUv; varying vec4 vMat; varying vec2 vP; varying vec3 vHW;`);
    rep(sh, 'vertexShader', '#include <begin_vertex>', `#include <begin_vertex>
 vMat = aMat; vP = aUv; { vec4 hw = vec4(transformed,1.);
 #ifdef USE_INSTANCING
 hw = instanceMatrix*hw;
 #endif
 vHW = (modelMatrix*hw).xyz; }`);
    rep(sh, 'fragmentShader', '#include <common>', `#include <common>
      varying vec4 vMat; varying vec2 vP; varying vec3 vHW; uniform vec3 uAlarm; uniform sampler2D uNoise; uniform float uT; uniform float uBlue; uniform float uWorld; uniform float uBack; uniform vec3 uSunCol;
      float hsh(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*43758.5453); }
      float gSeam, gWin, gLit, gPan, gGlw; vec2 gPT, gBv;`);
    rep(sh, 'fragmentShader', '#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vP; vec2 id = floor(p); p.x += id.y*.5*step(.7,hsh(vec2(id.y,3.))); id = floor(p); float mg = step(.42, hsh(id+vec2(floor(id.y*.5)*0.,11.)));
        vec2 f = fract(p), w = fwidth(p)*1.1+.012; vec2 e = smoothstep(w, vec2(0.), min(f, 1.-f)); e.y *= mg;
        vec2 p2 = p*vec2(4.,3.); vec2 f2 = fract(p2), w2 = fwidth(p2)*1.2+.02; vec2 e2 = smoothstep(w2, vec2(0.), min(f2,1.-f2));
        float fade = 1./(1.+dot(fwidth(p),vec2(1.))*3.), fade2 = 1./(1.+dot(fwidth(p2),vec2(1.))*4.);
        float big = max(e.x,e.y)*fade, small = max(e2.x,e2.y)*fade2*step(.74,hsh(id+7.));
        gSeam = clamp(big*.42+small*.2,0.,1.)*vMat.x;
        gPan = hsh(id+31.); float h2 = hsh(floor(p2)+id*7.); gPT = (vec2(hsh(id+3.),hsh(id+5.))-.5)*vMat.x*fade;
        float tint = mix(1., .8+.24*hsh(id), vMat.x*fade) * mix(1., .86+.2*h2, vMat.x*fade2*step(.6,gPan));
        vec4 n = texture2D(uNoise, vP*.13), n2 = texture2D(uNoise, vP*vec2(.9,.16)+.4);
        gBv = vec2(0.); gGlw = 1.;
        if (vMat.x > .3) { vec2 fp = fwidth(p), fq2 = fwidth(p2); float k1 = smoothstep(.1,.02,max(fp.x,fp.y)), k2 = smoothstep(.16,.04,max(fq2.x,fq2.y)); vec2 id2 = floor(p2), eg = smoothstep(vec2(.045),vec2(0.),f)-smoothstep(vec2(.955),vec2(1.),f); eg.y *= mg; gBv += eg*k1;
          float hs = hsh(id2+id*7.+2.), up = step(.52,hs); vec2 m2 = vec2(.1,.12), q2 = (f2-m2)/(1.-2.*m2), in2 = step(0.,q2)*step(q2,vec2(1.)); float ins = in2.x*in2.y*up; vec2 e3 = (smoothstep(vec2(.09),vec2(0.),q2)-smoothstep(vec2(.91),vec2(1.),q2))*ins; gBv += e3*k2*(hs>.84 ? -1. : .9);
          float rim = max(smoothstep(.07,.0,min(q2.x,1.-q2.x)),smoothstep(.09,.0,min(q2.y,1.-q2.y)))*ins; tint *= mix(1., (hs>.84 ? .74 : 1.07)*(1.-.34*rim), k2*ins);
          if (hs > .84 && ins > .5) { float lv = q2.y*7., kl = smoothstep(.5,.15,fwidth(lv)); float s = fract(lv); gBv.y += (s<.5 ? 1. : -1.)*.8*kl*step(.12,q2.x)*step(q2.x,.88); tint *= mix(1., .45+.75*s, kl*step(.12,q2.x)*step(q2.x,.88)); }
          vec2 bo = abs(fract(p2*vec2(1.,1.))-.5)-vec2(.44,.42); float bl = length(bo*vec2(1.,1.3)), kb = smoothstep(.05,.015,max(fq2.x,fq2.y)); tint *= 1.-.55*smoothstep(.035,.02,bl)*kb*step(hs,.84);
          tint *= 1.-.2*smoothstep(.3,.75,texture2D(uNoise,p2*vec2(.21,.05)+.7).r)*k2; // 이음새 아래 때 자국
          if (vMat.w > .5) { vec2 g3 = fract(p*vec2(3.,1.)); float kg = smoothstep(.3,.08,fwidth(p.x*3.)); gGlw = mix(.72, (.45+.75*hsh(floor(p*vec2(3.,1.))+4.))*smoothstep(.02,.1,g3.x)*smoothstep(.98,.9,g3.x)*(.35+.65*smoothstep(0.,.35,min(f.y,1.-f.y)*2.)), kg); gBv = vec2(0.); tint = 1.; } }
        // 군데군데 짙은 정비 패널과 빗물 자국
        vec3 dk = mix(vec3(1.), vec3(.5,.6,.74), step(.9,gPan)*vMat.x*fade); float st = smoothstep(.55,.85,n2.g)*.16*vMat.x*fade;
        diffuseColor.rgb *= dk*tint*(1.-gSeam*.85)*(.88+.2*n.r)*(1.-st);
        gWin = 0.; gLit = 0.; if (vMat.z > .01) { vec2 q = vP*vec2(18.,7.); vec2 fw = fwidth(q); vec2 iq = floor(q), fq = fract(q); float h = hsh(iq), blk = hsh(floor(q/vec2(6.,1.))+9.);
          float fd = 1./(1.+dot(fw,fw)*1.6), on = step(1.-vMat.z*.95, blk)*step(.12,h); float bx = smoothstep(.1-fw.x,.1+fw.x,fq.x)*smoothstep(.9+fw.x,.9-fw.x,fq.x)*smoothstep(.26-fw.y,.26+fw.y,fq.y)*smoothstep(.74+fw.y,.74-fw.y,fq.y);
          gWin = mix(vMat.z*.3, on*bx, fd); gLit = mix(.12, step(.8,h), fd); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03,.075,.15), gWin*.92*(1.-uWorld)); } }`);
    rep(sh, 'fragmentShader', '#include <roughnessmap_fragment>', `float roughnessFactor = clamp(mix(vMat.y*(.72+.6*gPan), .5, gSeam*.6), .08, 1.); roughnessFactor = mix(roughnessFactor, .1, gWin);`);
    rep(sh, 'fragmentShader', '#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n { vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); vec3 nn = normal + (dx/(length(dx)+1e-5)*gPT.x + dy/(length(dy)+1e-5)*gPT.y)*.05; float nl = length(nn); normal = nl>1e-4 ? nn/nl : vec3(0.,0.,1.);
 if (dot(gBv,gBv) > 1e-5) { vec2 a = dFdx(vP), b = dFdy(vP); vec3 r1 = cross(-dy,normal), r2 = cross(normal,-dx); float sg = dot(-dx,r1) < 0. ? -1. : 1.; vec3 gu = r1*a.x+r2*b.x, gv = r1*a.y+r2*b.y; gu *= sg/(length(gu)+1e-9); gv *= sg/(length(gv)+1e-9); vec3 nb = normal-(gu*gBv.x+gv*gBv.y)*.62; float lb = length(nb); if (lb > 1e-3) normal = nb/lb; } }`);
    rep(sh, 'fragmentShader', '#include <emissivemap_fragment>', /* glsl */`
      totalEmissiveRadiance += vColor.rgb * vMat.w * uBlue * gGlw;
      if (uBack > .01) { vec3 vw = normalize(cameraPosition-vHW), nw = inverseTransformDirection(normal, viewMatrix); float fr = 1.-abs(dot(nw,vw)), fwd = max(0.,-dot(vw,uSunDir)), pt = step(1.1,vMat.x);
        totalEmissiveRadiance += diffuseColor.rgb*uSunCol*uBack*(pt*max(0.,-dot(nw,uSunDir))*(.06+.94*pow(clamp((vP.y-.8)/5.8,0.,1.),1.5))*(.5+.5*gPan)*(.72+.28*smoothstep(.02,.16,abs(fract(vP.x*.9)-.5)))*vec3(.045,.12,.2) + pow(fr,4.6)*fwd*fwd*vec3(.8,.9,1.)); }
      if (uAlarm.x > .01) { float an = atan(-vHW.z, vHW.x)-uAlarm.y, rr = length(vHW.xz), sw = pow(max(0.,cos(an*2.-.8)),14.); vec3 na = inverseTransformDirection(normal, viewMatrix), ra = normalize(vec3(vHW.x,0.,vHW.z)+1e-4), la = normalize(vec3(-ra.z,-.55,ra.x)-ra*.35); float lm = .12+1.25*pow(max(0.,dot(na,la)*.8+.2),1.4); totalEmissiveRadiance += diffuseColor.rgb*vec3(1.,.3,.035)*uAlarm.x*(sw*3.4+.2)*lm*smoothstep(90.,14.,rr)*step(735.,vHW.y)*step(vHW.y,775.); }
      totalEmissiveRadiance += mix(vec3(.5,.82,1.), vec3(.35,.72,1.), uWorld)*gWin*gLit*mix(1.5, 2.6, uWorld);`);
  });
}

// ───────────────────────── 지오메트리 조립기 ─────────────────────────
class Geo {
  constructor(space) { this.p = []; this.n = []; this.c = []; this.m = []; this.u = []; this.hull = space === 'hull'; }
  // o: p 위치, r 회전, s 배율, c 색, m [금속,거칠기,녹,발광], flat 각진 면
  add(g, o = {}) {
    let ng = g.index ? g.toNonIndexed() : g.clone();
    if (o.warp) { const a = ng.attributes.position, w = v3(); for (let i = 0; i < a.count; i++) { w.fromBufferAttribute(a, i); o.warp(w); a.setXYZ(i, w.x, w.y, w.z); } ng.computeVertexNormals(); }
    else if (o.flat) ng.computeVertexNormals();
    const mt = new M4().compose(v3(...(o.p || [0, 0, 0])), new Q4().setFromEuler(new E3(...(o.r || [0, 0, 0]))), Array.isArray(o.s) ? v3(...o.s) : v3(1, 1, 1).multiplyScalar(o.s || 1));
    ng.applyMatrix4(mt); if (o.mat) ng.applyMatrix4(o.mat);
    const P = ng.attributes.position, N = ng.attributes.normal, U = ng.attributes.aUv || ng.attributes.uv, c = o.c instanceof Col ? o.c : hex(o.c ?? 0x888888), m = o.m || [.9, .5, .5, 0], us = o.u || [1, 1];
    for (let i = 0; i < P.count; i++) {
      const k = i;
      this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); this.c.push(c.r, c.g, c.b); this.m.push(m[0], m[1], m[2], m[3]);
      if (this.hull) this.u.push(U ? U.getX(k) * us[0] : 0, U ? U.getY(k) * us[1] : 0);
    }
    return this;
  }
  box(w, h, d, o = {}) { const g = o.b === 0 ? new THREE.BoxGeometry(w, h, d) : cbox(w, h, d, o.b || Math.min(w, h, d) * .12);
    if (this.hull && o.k) { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal, U = q.attributes.uv; for (let i = 0; i < P.count; i++) { const x = Math.abs(N.getX(i)), y = Math.abs(N.getY(i)), z = Math.abs(N.getZ(i)); if (x > y && x > z) U.setXY(i, P.getZ(i) * o.k + .13, P.getY(i) * o.k + .37); else if (y > z) U.setXY(i, P.getX(i) * o.k + .13, P.getZ(i) * o.k + .37); else U.setXY(i, P.getX(i) * o.k + .13, P.getY(i) * o.k + .37); } return this.add(q, o); }
    return this.add(g, o); }
  cyl(r1, r2, h, seg, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg, 1, !!o.open), o); }
  build() {
    // 면 방향을 법선에 맞춘다
    const P = this.p, N = this.n, sw = (a, s, i, j) => { for (let k = 0; k < s; k++) { const t = a[i * s + k]; a[i * s + k] = a[j * s + k]; a[j * s + k] = t; } };
    for (let i = 0; i < P.length / 9; i++) {
      const o = i * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2];
      const d = (ay * bz - az * by) * (N[o] + N[o + 3] + N[o + 6]) + (az * bx - ax * bz) * (N[o + 1] + N[o + 4] + N[o + 7]) + (ax * by - ay * bx) * (N[o + 2] + N[o + 5] + N[o + 8]);
      if (d < 0) { const a = i * 3 + 1, b = i * 3 + 2; sw(P, 3, a, b); sw(N, 3, a, b); sw(this.c, 3, a, b); sw(this.m, 4, a, b); if (this.hull) sw(this.u, 2, a, b); }
    }
    const g = new THREE.BufferGeometry(), A = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', A(this.p, 3)); g.setAttribute('normal', A(this.n, 3)); g.setAttribute('color', A(this.c, 3)); g.setAttribute('aMat', A(this.m, 4));
    if (this.hull) g.setAttribute('aUv', A(this.u, 2));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
// 모따기 상자
function cbox(w, h, d, b) {
  const W = w / 2, H = h / 2, D = d / 2, pos = [], uv = [];
  const vx = (x, y, z) => [x * W, y * (H - b), z * (D - b)], vy = (x, y, z) => [x * (W - b), y * H, z * (D - b)], vz = (x, y, z) => [x * (W - b), y * (H - b), z * D];
  const tri = (a, b2, c) => { const n = v3(...b2).sub(v3(...a)).cross(v3(...c).sub(v3(...a))), m = v3((a[0] + b2[0] + c[0]) / W, (a[1] + b2[1] + c[1]) / H, (a[2] + b2[2] + c[2]) / D); if (n.dot(m) < 0) [b2, c] = [c, b2]; pos.push(...a, ...b2, ...c); uv.push(0, 0, 0, 0, 0, 0); };
  const quad = (a, b2, c, e) => { tri(a, b2, c); tri(a, c, e); };
  for (const s of [-1, 1]) {
    quad(vx(s, -1, -1), vx(s, 1, -1), vx(s, 1, 1), vx(s, -1, 1)); quad(vy(-1, s, -1), vy(1, s, -1), vy(1, s, 1), vy(-1, s, 1)); quad(vz(-1, -1, s), vz(1, -1, s), vz(1, 1, s), vz(-1, 1, s));
    for (const t of [-1, 1]) {
      quad(vx(s, t, -1), vy(s, t, -1), vy(s, t, 1), vx(s, t, 1)); quad(vx(s, -1, t), vz(s, -1, t), vz(s, 1, t), vx(s, 1, t)); quad(vy(-1, s, t), vz(-1, s, t), vz(1, s, t), vy(1, s, t));
      for (const q of [-1, 1]) tri(vx(s, t, q), vy(s, t, q), vz(s, t, q));
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.computeVertexNormals(); return g;
}
const extrude = (pts, depth, holes = [], bev = .02) => {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  for (const h of holes) { const q = new THREE.Path(); q.absarc(h[0], h[1], h[2], 0, TAU, true); s.holes.push(q); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, -depth / 2); return g;
};
const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
