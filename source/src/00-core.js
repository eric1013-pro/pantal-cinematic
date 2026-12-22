// ───────────────────────── 기본 도구 ─────────────────────────
const { THREE, RAPIER } = window.PANTAL_LIB;
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, E3 = THREE.Euler, Col = THREE.Color;
const PI = Math.PI, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);
const hex = h => new Col(h);           // sRGB 16진수 → 선형
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDelta = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };

function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.pick = a => a[Math.floor(f() * a.length)];
  f.sgn = () => f() < .5 ? -1 : 1;
  f.quat = () => { const u = f(), v = f() * TAU, w = f() * TAU, a = Math.sqrt(1 - u), b = Math.sqrt(u); return new Q4(a * Math.sin(v), a * Math.cos(v), b * Math.sin(w), b * Math.cos(w)); };
  return f;
}

// 값 노이즈
const hash2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y, per = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const w = per ? (a => ((a % per) + per) % per) : (a => a);
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(w(xi), w(yi)), b = hash2(w(xi + 1), w(yi)), c = hash2(w(xi), w(yi + 1)), d = hash2(w(xi + 1), w(yi + 1));
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
const fbm = (x, y, o = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); n += a; x *= 2.03; y *= 2.03; a *= .5; } return s / n; };

// 키프레임: [[시간, 값, 이징], ...]  이징은 "그 키로 들어갈 때" 적용
const EASE = {
  io: x => x * x * (3 - 2 * x), l: x => x, i: x => x * x, o: x => 1 - (1 - x) * (1 - x), o3: x => 1 - (1 - x) ** 3, i3: x => x * x * x,
  s: x => x < 1 ? 0 : 1, b: x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2,
  e: x => x <= 0 ? 0 : x >= 1 ? 1 : 1 + Math.pow(2, -9 * x) * Math.sin((x * 9 - .75) * TAU / 3)
};
function kf(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) {
    const a = K[i - 1], b = K[i]; return lerp(a[1], b[1], EASE[b[2] || 'io']((t - a[0]) / (b[0] - a[0])));
  }
  return K[K.length - 1][1];
}
// 카메라용 부드러운 경로 (비균일 Catmull-Rom)
function path(t, K, out) {
  const n = K.length;
  if (t <= K[0][0]) return out.fromArray(K[0][1]);
  if (t >= K[n - 1][0]) return out.fromArray(K[n - 1][1]);
  let i = 1; while (t >= K[i][0]) i++;
  const p1 = K[i - 1], p2 = K[i], p0 = K[i - 2] || null, p3 = K[i + 1] || null, dt = p2[0] - p1[0], u = (t - p1[0]) / dt;
  const u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = -2 * u3 + 3 * u2, h4 = u3 - u2;
  const c = k => {
    const m1 = p0 ? (p2[1][k] - p0[1][k]) / (p2[0] - p0[0]) * dt : (p2[1][k] - p1[1][k]) * .6;
    const m2 = p3 ? (p3[1][k] - p1[1][k]) / (p3[0] - p1[0]) * dt : (p2[1][k] - p1[1][k]) * .6;
    return h1 * p1[1][k] + h2 * m1 + h3 * p2[1][k] + h4 * m2;
  };
  return out.set(c(0), c(1), c(2));
}

// ───────────────────────── 렌더러 ─────────────────────────
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.info.autoReset = false;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xffffff, .001);
const camera = new THREE.PerspectiveCamera(45, 1, .1, 6000);

// 모든 재질이 함께 쓰는 유니폼
const G = {
  uT: { value: 0 }, uNoise: { value: null }, uCloudTex: { value: null },
  uFogCol: { value: new Col() }, uFogSun: { value: new Col() },
  uFogD: { value: new THREE.Vector4(.0002, .001, .01, 0) },   // 균일 밀도, 높이 밀도, 감쇠, 기준 높이
  uSunDir: { value: v3(0, 1, 0) }, uSunCol: { value: new Col() },
  uFill: { value: new THREE.Color(0, 0, 0) },                 // 하늘 장면에서 고철 그늘을 받쳐 주는 산란광
  uWave: { value: new THREE.Vector4(0, 0, 0, 0) },            // 도시 점등 파동 (중심 x, z, 반지름, 세기)
  uPulse: { value: new THREE.Vector4(0, 0, 0, 0) }, uPulseC: { value: new Col() }, // 바닥으로 퍼지는 빛의 고리 (중심 x, z, 반지름, 세기)
  uPool: { value: new THREE.Vector4(0, 0, 1, 0) },            // 빛줄기가 떨어지는 자리
  uBack: { value: 0 },                                        // 역광: 꽃잎을 뚫고 나오는 빛과 윤곽의 은빛
  uAlarm: { value: v3() },                                    // 경고등 (세기, 회전각)
  uBlue: { value: 1 },                                        // 유니플란트 푸른 빛 세기
  uSkyR: { value: v3() }, uSkyRD: { value: v3(0, 1, 0) }, uFlashK: { value: 0 }, uSkyK: { value: 0 }, uBI: { value: new THREE.Matrix4() }, uBE: { value: new THREE.Vector4() }, uBL: { value: new THREE.Vector4(1, 1, 0, 0) }, // 낙하 때 고철 테두리에 걸리는 하늘빛과 번개
  uWorld: { value: 0 }                                        // 0 = 하늘, 1 = 판탈
};
const FOG_GLSL = /* glsl */`
uniform vec3 uFogCol; uniform vec3 uFogSun; uniform vec4 uFogD; uniform vec3 uSunDir;
vec3 applyFog(vec3 c, vec3 wp){
  vec3 d = wp - cameraPosition; float L = max(length(d), .001); vec3 rd = d / L;
  float ky = d.y * uFogD.z; ky = abs(ky) < .001 ? .001 : ky;
  float hf = uFogD.y * exp(clamp(-(cameraPosition.y - uFogD.w) * uFogD.z, -30., 4.)) * (1. - exp(-clamp(ky, -30., 30.))) / ky;
  float a = 1. - exp(-(uFogD.x + hf) * L);
  float s = pow(max(dot(rd, uSunDir), 0.), 5.);
  return mix(c, mix(uFogCol, uFogSun, s), a);
}`;
THREE.ShaderChunk.fog_pars_vertex = `varying vec3 vFogW;`;
THREE.ShaderChunk.fog_vertex = `vFogW = transpose(mat3(viewMatrix)) * mvPosition.xyz + cameraPosition;`;
THREE.ShaderChunk.fog_pars_fragment = `varying vec3 vFogW;\n${FOG_GLSL}`;
THREE.ShaderChunk.fog_fragment = `gl_FragColor.rgb = applyFog(gl_FragColor.rgb, vFogW);`;
