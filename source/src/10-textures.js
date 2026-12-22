// ───────────────────────── 코드로 만드는 텍스처 ─────────────────────────
function makeNoiseTexture() {
  const N = 256, d = new Uint8Array(N * N * 4);
  const F = (x, y, base, oct, ox) => { let s = 0, a = .5, n = 0, p = base; for (let i = 0; i < oct; i++) { s += a * vnoise(x * p + ox * 17, y * p + ox * 31, p); n += a; p *= 2; a *= .55; } return s / n; };
  // 셀 노이즈(긁힘·녹 반점용)
  const C = 10, pts = []; for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) pts.push([(i + hash2(i, j + 91)) / C, (j + hash2(i + 57, j)) / C]);
  const con = x => clamp((x - .5) * 1.75 + .5);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, k = (y * N + x) * 4;
    const ci = Math.floor(u * C), cj = Math.floor(v * C); let m = 9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const p = pts[((cj + b + C) % C) * C + (ci + a + C) % C]; let dx = Math.abs(u - p[0]), dy = Math.abs(v - p[1]); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy);
      m = Math.min(m, dx * dx + dy * dy);
    }
    d[k] = con(F(u, v, 4, 5, 1)) * 255; d[k + 1] = con(F(u, v, 16, 4, 2)) * 255; d[k + 2] = clamp(Math.sqrt(m) * C) * 255; d[k + 3] = con(F(u, v, 3, 3, 5)) * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// 화면 전체를 덮는 삼각형 패스
const fsGeo = new THREE.BufferGeometry(); fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsScene = new THREE.Scene(), fsMesh = new THREE.Mesh(fsGeo); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
const FS_VERT = `varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }`;
const fsMat = (uniforms, frag, extra = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: FS_VERT, fragmentShader: frag, depthTest: false, depthWrite: false, ...extra });
function fsPass(mat, target) { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }

// 구름 덩어리 4종 아틀라스: RG = 법선, B = 두께, A = 농도
function makeCloudAtlas() {
  const rt = new THREE.WebGLRenderTarget(1024, 1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const m = fsMat({ uNoise: G.uNoise }, /* glsl */`
  varying vec2 vUv; uniform sampler2D uNoise;
  float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
  void main(){
    vec2 cell = floor(vUv*2.), p = fract(vUv*2.)*2.-1.; float id = cell.x+cell.y*2.;
    vec2 q = p + (texture2D(uNoise, p*.22+id*.31).rg-.5)*.34 + (texture2D(uNoise, p*.7+id*.17).gr-.5)*.12;
    float H = 0., A = 0.; vec2 N = vec2(0.); float W = 0.;
    for (int i=0;i<26;i++){
      float f = float(i)+id*40.;
      float an = h1(f)*6.283, rr = sqrt(h1(f+.3))*.52;
      vec2 c = vec2(cos(an)*rr*1.12, sin(an)*rr*.62-.06);
      float r = mix(.36,.15,h1(f+.7))*(1.-.35*length(c));
      vec2 d = q-c; float k = 1.-dot(d,d)/(r*r);
      if(k>0.){ float z = sqrt(k)*r + (h1(f+.9)-.3)*.2; float w = exp(z*16.); N += d/r*w; H += z*w; W += w; A += k*k*1.1; }
    }
    N = W>0. ? N/W : vec2(0.); H = W>0. ? H/W : 0.;
    float er = texture2D(uNoise, p*.9+id*.37).r*.6 + texture2D(uNoise, p*2.1+id*.7).g*.4;
    float a = smoothstep(.08,.85, A*1.05 - er*.72+.16);
    a *= smoothstep(1.,.72, max(abs(p.x),abs(p.y)));
    N += (vec2(texture2D(uNoise,p*1.3+id*.2).g, texture2D(uNoise,p*1.3+id*.2+.37).g)-.5)*.7;
    gl_FragColor = vec4(N*.5+.5, clamp(H*1.6+.15,0.,1.), a);
  }`);
  fsPass(m, rt); renderer.setRenderTarget(null); m.dispose();
  return rt.texture;
}

// 환경맵 2장 (하늘 제국 / 고철 도시)
function makeEnv(below) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: below ? /* glsl */`varying vec3 vD; void main(){ vec3 d = normalize(vD); 
      vec3 c = mix(vec3(.016,.05,.075), vec3(.012,.03,.06), smoothstep(-.1,.7,d.y));
      c += vec3(.05,.17,.2)*exp(-abs(d.y-.03)*7.);
      c = mix(c, vec3(.02,.014,.012), smoothstep(.0,-.25,d.y));
      c += vec3(1.5,3.1,3.8)*smoothstep(.93,.985, dot(d, normalize(vec3(-.35,.8,-.55))));
      c += vec3(.35,.8,1.)*smoothstep(.72,.95, dot(d, normalize(vec3(.1,.35,-1.))))*.7;
      c += vec3(2.2,.75,.2)*smoothstep(.965,.99, dot(d, normalize(vec3(.95,.06,.25))))*.8;
      c += vec3(1.8,.55,.15)*smoothstep(.985,.995, dot(d, normalize(vec3(-.9,.08,.5))));
      gl_FragColor = vec4(c,1.); }`
      : /* glsl */`varying vec3 vD; void main(){ vec3 d = normalize(vD); 
      vec3 c = mix(vec3(.62,.8,1.), vec3(.12,.32,.78), smoothstep(-.02,.75,d.y));
      c = mix(c, vec3(.8,.9,1.)*1.15, smoothstep(.06,-.12,d.y));
      c += vec3(14.,12.5,11.)*smoothstep(.985,.997, dot(d, normalize(vec3(-.55,.42,-.5))));
      c += vec3(1.1,1.1,1.)*smoothstep(.6,1., dot(d, normalize(vec3(-.55,.42,-.5))))*.8;
      gl_FragColor = vec4(c,1.); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m); s.add(mesh);
  const rt = pm.fromScene(s, 0, .1, 100); pm.dispose(); m.dispose(); return rt.texture;
}
