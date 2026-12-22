// ───────────────────────── 코어 점등 · 바퀴 발견 · 결합의 빛 ─────────────────────────
const cfx = {};
function buildCoreFX() {
  // 스모그 틈으로 떨어지는 빛줄기: 바퀴를 비춘다
  const g = new THREE.CylinderGeometry(1, 1, 1, 36, 10, true); g.translate(0, .5, 0);
  cfx.sm = new THREE.ShaderMaterial({ uniforms: { uT: G.uT, uNoise: G.uNoise, uK: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`varying vec3 vW,vN2; varying float vV,vA2; void main(){ float v = position.y; float r = mix(1.12,.5,v); vec3 p = vec3(position.x*r-v*7.,v*24.,position.z*r-v*5.); vN2 = normalize(vec3(position.x,0.,position.z)); vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; vV = v; vA2 = atan(position.x,position.z); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`uniform float uK,uT; uniform sampler2D uNoise; varying vec3 vW,vN2; varying float vV,vA2; void main(){ vec3 v = normalize(cameraPosition-vW); float f = abs(dot(normalize(vec3(v.x,.001,v.z)),vN2)); float n = texture2D(uNoise, vec2(vA2*.16+uT*.004, vV*.12-uT*.01)).r; float a = pow(f,2.8)*(.45+.9*smoothstep(.25,.75,n))*smoothstep(0.,.02,vV)*pow(1.-vV,1.4); gl_FragColor = vec4(vec3(.5,.88,1.)*a*uK,1.); }` });
  cfx.shaft = new THREE.Mesh(g, cfx.sm); cfx.shaft.frustumCulled = false; cfx.shaft.renderOrder = 10; cfx.shaft.visible = false; scene.add(cfx.shaft);
}
function updateCoreFX(t) {
  const p = G.uPulse.value, c = G.uPulseC.value, l = G.uPool.value; p.w = l.w = 0; cfx.shaft.visible = false; if (t < 42 || t > 53) return;
  if (t < 45) { const d = Math.max(0, t - 42.62); p.set(C0.x, C0.z, .35 + 5.2 * Math.pow(d, .75), kf(t, [[42.62, 0], [42.68, 1.5, 'l'], [44.1, 0, 'o']])); c.setRGB(1, .56, .2); }
  else { const d = Math.max(0, t - SNAP); p.set(C0.x + .45, C0.z - .15, .3 + 8.5 * Math.pow(d, .72), kf(t, [[SNAP, 0], [SNAP + .03, 2.6, 'l'], [SNAP + 1.3, 0, 'o']])); c.setRGB(.5, .85, 1); }
  const k = kf(t, [[45.5, 0], [45.98, 1, 'o3'], [48.3, .85], [49.1, 0]]); l.set(W0.x, W0.z, 1.25, k * 2.1); cfx.sm.uniforms.uK.value = k * .11; cfx.shaft.visible = k > .01 && (t < 46.75 || t > 48.62); cfx.shaft.position.set(W0.x, HERO.y - .05, W0.z);
}
