// ───────────────────────── 부피 구름: 광선을 따라 밀도를 쌓고 태양까지의 그늘을 계산한다 ─────────────────────────
function makeNoise3D(N = 64) {
  const d = new Uint8Array(N * N * N * 4), h3 = (x, y, z, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const wor = (F, s) => { const P = new Float32Array(F * F * F * 3); for (let z = 0, i = 0; z < F; z++) for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) { P[i++] = x + h3(x, y, z, s); P[i++] = y + h3(x, y, z, s + 1); P[i++] = z + h3(x, y, z, s + 2); }
    return (u, v, w) => { u *= F; v *= F; w *= F; const X = Math.floor(u), Y = Math.floor(v), Z = Math.floor(w); let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const x = X + a, y = Y + b, z = Z + c, xi = (x + F) % F, yi = (y + F) % F, zi = (z + F) % F, i = ((zi * F + yi) * F + xi) * 3, dx = P[i] - xi + x - u, dy = P[i + 1] - yi + y - v, dz = P[i + 2] - zi + z - w, e = dx * dx + dy * dy + dz * dz; if (e < m) m = e; } return 1 - Math.min(1, Math.sqrt(m)); }; };
  const val = (F, s) => { const w = a => (a % F + F) % F, q = t => t * t * (3 - 2 * t); return (u, v, k) => { u *= F; v *= F; k *= F; const X = Math.floor(u), Y = Math.floor(v), Z = Math.floor(k), a = q(u - X), b = q(v - Y), c = q(k - Z), H = (i, j, l) => h3(w(X + i), w(Y + j), w(Z + l), s); return lerp(lerp(lerp(H(0, 0, 0), H(1, 0, 0), a), lerp(H(0, 1, 0), H(1, 1, 0), a), b), lerp(lerp(H(0, 0, 1), H(1, 0, 1), a), lerp(H(0, 1, 1), H(1, 1, 1), a), b), c); }; };
  const w4 = wor(4, 1), w8 = wor(8, 11), w16 = wor(16, 21), v4 = val(4, 31), v8 = val(8, 41);
  for (let z = 0, k = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, k += 4) { const u = x / N, v = y / N, w = z / N, a = w4(u, v, w), b = w8(u, v, w), c = w16(u, v, w), p = v4(u, v, w) * .65 + v8(u, v, w) * .35; d[k] = clamp((a * .55 + b * .28 + c * .17) * .72 + p * .28) * 255; d[k + 1] = b * 255; d[k + 2] = c * 255; d[k + 3] = p * 255; }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const cloud = { sun: new Col(), amb: new Col(), amb2: new Col(), haze: new Col() };
function initClouds() {
  post.cloudM = fsMat({ ...camU, uNoise: G.uNoise, uT: G.uT, uSunDir: G.uSunDir, uN3: { value: makeNoise3D() }, uCS: { value: cloud.sun }, uCA: { value: cloud.amb }, uCB: { value: cloud.amb2 }, uCH: { value: cloud.haze }, uSteps: { value: 60 }, uLow: { value: 0 }, uHoleK: { value: -105 }, uTun: { value: v3() }, uBolt: { value: new THREE.Vector4() } }, 'precision highp sampler3D;\n' + GL_DEPTH + /* glsl */`
    varying vec2 vUv; uniform vec2 uTan; uniform vec3 uCamP,uSunDir,uCS,uCA,uCB,uCH; uniform mat3 uCamR; uniform float uT,uSteps,uLow,uHoleK; uniform vec3 uTun; uniform vec4 uBolt; uniform sampler2D uNoise; uniform sampler3D uN3;
    const float YB = 400., YT = 1040.;
    float twr(vec2 p, vec3 c, float h){ vec2 d = p-c.xy; return h*exp(-dot(d,d)/(c.z*c.z)); }
    // 부호가 있는 밀도: 음수면 구름 밖(대략의 거리 = 값 x 45m)
    float dn(vec3 p, float fine){
      vec2 q = p.xz+vec2(uT*3.,uT*1.4); float a = texture2D(uNoise,q*.000235).r, b = texture2D(uNoise,q*.00091+.3).a;
      float r = length(p.xz), top = mix(478., 700., smoothstep(.36,.92,a*.66+b*.36)); top += twr(p.xz,vec3(-1080.,520.,330.),330.)+twr(p.xz,vec3(1250.,-160.,420.),400.)+twr(p.xz,vec3(-1900.,-1500.,760.),470.)+twr(p.xz,vec3(900.,-2600.,900.),380.)+twr(p.xz,vec3(560.,1500.,190.),110.); top += uHoleK*exp(-r*r/(uHoleK>0. ? 60000. : 230000.))-uLow*40.;
      float v = (top-p.y)/62.; if(v<-2.2) return v+1.; vec4 s = texture(uN3, (p+vec3(uT*3.,0.,uT*1.4))*vec3(.0033,.0042,.0033)); v += (s.r-.47)*3.4;
      if(fine>.02 && v<1.6){ vec4 e = texture(uN3, p*.0137+vec3(uT*.004)); float bl = (1.-e.g)*.7+(1.-e.b)*.42; v -= (bl*bl*1.9+bl*.25)*fine; }
      if(uTun.z>.01){ float tr = length(p.xz-uTun.xy); if(tr<150.){ vec4 g = texture(uN3, p*vec3(.021,.012,.021)); float wl = tr+(g.g-.5)*46.+(g.b-.5)*22.; v = mix(v, min(v, (wl-34.)*.11), uTun.z); } }
      return v; }
    float hg(float c, float g){ float g2 = g*g; return (1.-g2)/pow(1.+g2-2.*g*c,1.5)*.0796; }
    void main(){
      vec3 vr = vec3((vUv*2.-1.)*uTan,-1.); float vl = length(vr); vec3 rd = uCamR*(vr/vl), ro = uCamP; float tz = lz(vUv)*vl; if(tz>uNF.y*.9) tz = 1e5;
      float t0 = 0., t1 = min(tz,11000.); if(abs(rd.y)<1e-4) rd.y = 1e-4; float a = (YB-ro.y)/rd.y, b = (YT-ro.y)/rd.y; t0 = max(0.,min(a,b)); t1 = min(t1,max(a,b)); if(t1<=t0){ gl_FragColor = vec4(0.,0.,0.,1.); return; }
      float mu = dot(rd,uSunDir), ph = hg(mu,.62)*.75+hg(mu,-.18)*.6, ph2 = hg(mu,.3)*.9+.035, jt = b4(gl_FragCoord.xy); float t = t0+jt*max(5.,t0*.03), T = 1.; vec3 L = vec3(0.); float dm = 0., dw = 0.;
      for(int i=0;i<72;i++){ if(float(i)>uSteps||t>t1||T<.015) break; vec3 p = ro+rd*t; float fine = 1.-smoothstep(500.,2600.,t), v = dn(p,fine), st = max(6.5,t*.034);
        if(v>0.){ float d = min(v*1.7,1.)*.055; float tau = 0., s1 = 13.; for(int k=0;k<4;k++){ vec3 lp = p+uSunDir*s1; tau += clamp(dn(lp,k<1?fine*.6:0.),0.,1.)*.034*s1*.9; s1 *= 2.15; }
          vec3 u = p+uSunDir*((1075.-p.y)/max(.08,uSunDir.y)); float sh = smoothstep(300.,560.,length(u.xz)); // 유니플란트가 구름에 드리우는 그늘
          float lt = exp(-tau)*ph*5.2+exp(-tau*.28)*ph2*3.1+exp(-tau*.07)*.115; lt *= 1.-exp(-v*4.-.25)*.55; float hh = clamp((p.y-430.)/330.,0.,1.);
          vec3 c = uCS*lt*mix(.22,1.,sh)+mix(uCB,uCA,hh*hh*(3.-2.*hh))*(.55+.45*exp(-v*1.4)); if(uTun.z>.01){ float q = exp(-v*2.2); c = mix(c, c*mix(.35,1.5,q)+vec3(.42,.62,.85)*q*smoothstep(455.,680.,p.y)*.38, uTun.z*exp(-dot(p.xz-uTun.xy,p.xz-uTun.xy)*.00006)); } if(uBolt.w>.01){ vec3 bd = p-uBolt.xyz; bd.y *= .35; c += vec3(.55,.75,1.)*uBolt.w*7.*exp(-length(bd)*.045); } float e = exp(-d*st); L += T*(1.-e)*c; dm += T*(1.-e)*t; dw += T*(1.-e); T *= e; }
        else st = max(st, -v*36.); t += st; }
      if(T<.03) { L /= max(.5,1.-T); T = 0.; } float dist = dw>0. ? dm/dw : 0.; float hz = 1.-exp(-dist*.00023-pow(dist*.00016,2.)); L = mix(L, uCH*(1.-T), hz); gl_FragColor = vec4(L,T); }`);
}
function cloudFrame() { }
